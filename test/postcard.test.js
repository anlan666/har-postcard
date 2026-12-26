const test = require('node:test')
const assert = require('node:assert/strict')
const { project, stats, svg, example } = require('..')
function row(start = 0, time = 10) {
  return {
    startedDateTime: new Date(1700000000000 + start).toISOString(),
    time,
    timings: { wait: time },
    request: { url: 'https://alpha.example/x' },
    response: { status: 204 },
  }
}
const wrap = (...entries) => ({ log: { entries } })
test('export is an allowlist, including nested and vendor data', () => {
  const marker = 'EXAMPLE-SENSITIVE'
  const x = row()
  x.request = {
    url: 'https://user:pass@private.example/a?token=' + marker,
    method: marker,
    headers: [{ value: marker }],
    cookies: [{ value: marker }],
    postData: { text: marker },
  }
  x.response = { status: marker, content: { text: marker, mimeType: 'image/' + marker } }
  x._initiator = marker
  x.comment = marker
  x.serverIPAddress = '192.0.2.12'
  const r = project(wrap(x))
  for (const text of [JSON.stringify(r), svg(r.rows)])
    assert.doesNotMatch(
      text,
      /EXAMPLE-SENSITIVE|private\.example|192\.0\.2\.12|2023-|1700000000000|token=|user:pass/,
    )
})
test('status must be a numeric HTTP code', () => {
  const x = row()
  x.response.status = '<svg/onload=x>'
  const r = project(wrap(x))
  assert.equal(r.rows[0].status, 0)
  assert.doesNotMatch(svg(r.rows), /onload/)
})
test('host aliases are per host, never userinfo or port', () => {
  const a = row(),
    b = row(4),
    c = row(8)
  b.request.url = 'https://alpha.example:8070/c'
  c.request.url = 'https://beta.example/c'
  assert.deepEqual(
    project(wrap(a, b, c)).rows.map((x) => x.host),
    [1, 1, 2],
  )
})
test('do not double-count TLS and ignore negative phases', () => {
  const a = row()
  a.timings = { dns: -1, connect: 7, ssl: 5, send: 1, wait: 2 }
  assert.deepEqual(project(wrap(a)).rows[0].parts, [0, 0, 7, 1, 2, 0, 0])
})
test('gaps and over-reported phases', () => {
  const a = row(),
    b = row()
  a.timings.wait = 2
  b.timings.wait = 50
  const r = project(wrap(a, b))
  assert.equal(r.adjusted, 2)
  assert.equal(r.rows[0].parts[6], 8)
  assert.equal(r.rows[1].parts[4], 10)
})
test('sort and rebase on first valid request', () => {
  const r = project(wrap(row(400), row(250), {}))
  assert.equal(r.skipped, 1)
  assert.deepEqual(
    r.rows.map((x) => x.start),
    [0, 150],
  )
})
test('coarse rounding on cumulative boundaries preserves duration', () => {
  const r = project(example(), { coarse: true })
  for (const x of r.rows) {
    assert.equal(
      x.parts.reduce((a, b) => a + b, 0),
      x.duration,
    )
    assert.equal(x.start % 50, 0)
  }
  assert.equal(stats(r.rows).errors, 1)
  assert.ok(!JSON.stringify(r.rows.map((x) => x.status)).includes('503'))
})
test('concurrency uses end-exclusive intervals', () => {
  assert.equal(stats(project(wrap(row(), row(10), row(7), row(8, 0))).rows).peak, 2)
})
test('missing duration may use known timings', () => {
  const a = row()
  delete a.time
  assert.equal(project(wrap(a)).rows[0].duration, 10)
})
test('chart is bounded and export has all requests', () => {
  const r = project(wrap(...Array.from({ length: 119 }, (_, i) => row(i))))
  assert.match(svg(r.rows), /60 of 119 shown/)
  assert.equal(r.rows.length, 119)
})
test('invalid sources are rejected', () => {
  assert.throws(() => project([]), /HAR/)
  assert.throws(() => project(wrap({})), /timed/)
})
test('stable phase sums for fractional HAR data', () => {
  for (let i = 1; i <= 75; i++) {
    const a = row(0, i / 7)
    a.timings = { blocked: 2.182, send: 1.22, wait: 1.94999, receive: 0.019 }
    const x = project(wrap(a)).rows[0]
    assert.ok(Math.abs(x.parts.reduce((a, b) => a + b) - x.duration) < 0.0001)
  }
})
