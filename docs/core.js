'use strict'
const Postcard = (() => {
  const phases = ['blocked', 'dns', 'connect', 'send', 'wait', 'receive']
  const colors = ['#a5b0bf', '#9766d9', '#478cee', '#c69135', '#eb8058', '#008775']
  const valid = (n) => Number.isFinite(n) && n >= 0 && n <= 86400000
  function kind(value) {
    if (typeof value !== 'string') return 'other'
    const m = value.split(';')[0].trim().toLowerCase()
    if (m === 'text/html') return 'html'
    if (m === 'text/css') return 'css'
    if (m.includes('javascript') || m.includes('ecmascript')) return 'js'
    if (m.includes('json')) return 'json'
    if (m.startsWith('image/')) return 'image'
    if (m.startsWith('font/') || m.includes('woff')) return 'font'
    if (m.startsWith('audio/') || m.startsWith('video/')) return 'media'
    return 'other'
  }
  function project(har, { coarse = false } = {}) {
    const entries = har?.log?.entries
    if (!Array.isArray(entries)) throw Error('Expected a HAR object with log.entries')
    const rows = [],
      hosts = new Map()
    let skipped = 0,
      adjusted = 0,
      min = Infinity
    for (const e of entries) {
      const start = typeof e?.startedDateTime === 'string' ? Date.parse(e.startedDateTime) : NaN
      if (!Number.isFinite(start)) {
        skipped++
        continue
      }
      const ts = e.timings || {}
      const raw = phases.map((p) => (valid(ts[p]) ? ts[p] : 0))
      const sum = raw.reduce((a, b) => a + b, 0)
      const total = valid(e.time) ? e.time : sum
      if (total > 86400000 || (!valid(e.time) && !phases.some((p) => valid(ts[p])))) {
        skipped++
        continue
      }
      let host = 'unparsed'
      try {
        const url = new URL(e.request?.url)
        if (['https:', 'http:'].includes(url.protocol)) host = url.hostname
      } catch {}
      if (!hosts.has(host)) hosts.set(host, hosts.size + 1)
      if (Math.abs(total - sum) > 1) adjusted++
      // SSL is already in connect. Preserve unmeasured time as a separate gap.
      const parts = raw.map((v) => (sum > total ? v * (total / sum) : v))
      parts.push(Math.max(0, total - sum))
      const status = e.response?.status,
        code = Number.isInteger(status) && status >= 100 && status <= 599 ? status : 0
      min = Math.min(min, start)
      rows.push({
        host: hosts.get(host),
        start,
        duration: total,
        status: coarse && code ? Math.floor(code / 100) + 'xx' : code,
        kind: kind(e.response?.content?.mimeType),
        parts,
      })
    }
    if (!rows.length) throw Error('No timed requests. Check startedDateTime, time and timings.')
    rows.sort((a, b) => a.start - b.start)
    const bucket = (n) => (coarse ? Math.round(n / 50) * 50 : Math.round(n * 1000) / 1000)
    for (const [i, r] of rows.entries()) {
      r.n = i + 1
      r.start = bucket(r.start - min)
      r.duration = bucket(r.duration)
      let cursor = 0
      r.parts = r.parts.map((d) => {
        const at = cursor
        cursor += d
        return Math.round((bucket(cursor) - bucket(at)) * 1000) / 1000
      })
    }
    return { coarse, rows, skipped, adjusted }
  }
  function stats(rows) {
    let end = 0,
      bad = 0,
      wait = 0,
      max = 0,
      slowest = null
    const edges = []
    for (const r of rows) {
      end = Math.max(end, r.start + r.duration)
      if (/^[45]/.test(r.status)) bad++
      wait += r.parts[4]
      if (!slowest || r.duration > slowest.duration) slowest = r
      if (r.duration > 0) edges.push([r.start, 1], [r.start + r.duration, -1])
    }
    edges.sort(([a, x], [b, y]) => a - b || x - y)
    let count = 0
    for (const [, delta] of edges) max = Math.max(max, (count += delta))
    return { requests: rows.length, end, errors: bad, wait, peak: max, slowest: slowest?.n ?? null }
  }
  const ms = (n) => (n < 1000 ? +n.toFixed(1) + ' ms' : +(n / 1000).toFixed(2) + ' s')
  function svg(rows, coarse = false) {
    const show = rows.slice(0, 60),
      s = stats(rows)
    const height = 256 + show.length * 35,
      scale = 650 / Math.max(1, s.end)
    let out = `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="HAR request timing waterfall" width="1080" height="${height}" viewBox="0 0 1080 ${height}"><rect width="1080" height="${height}" rx="18" fill="#ffffff"/><g font-family="ui-monospace,monospace" fill="#183c3b"><text x="34" y="46" font-size="20" font-weight="bold">HAR POSTCARD / ${coarse ? '50 MS BUCKETS' : 'RELATIVE TIME'}</text><text x="1046" y="46" font-size="17" text-anchor="end">${s.requests} requests · ${s.errors} HTTP errors · peak ${s.peak}</text>`
    const legend = [...phases, 'unknown']
    legend.forEach((v, i) => {
      const x = 34 + i * 146
      out += `<rect x="${x}" y="77" width="14" height="14" rx="3" fill="${colors[i] || '#d4dadd'}"/><text x="${x + 21}" y="89" font-size="16">${v}</text>`
    })
    out += '<text x="34" y="137" font-size="15" fill="#486966">#    HOST   TYPE   CODE</text>'
    for (let i = 0; i <= 4; i++) {
      const x = 295 + i * 162.5
      out += `<path d="M${x} 150v${show.length * 35}" stroke="#dfe9e6"/><text x="${x}" y="137" font-size="14" text-anchor="middle">${ms((s.end * i) / 4)}</text>`
    }
    show.forEach((r, i) => {
      const y = 158 + 35 * i
      const color = /^[45]/.test(r.status) ? '#b42f29' : '#305856'
      out += `<g font-size="15"><text x="34" y="${y + 15}">${r.n}</text><text x="83" y="${y + 15}">H${r.host}</text><text x="151" y="${y + 15}">${r.kind}</text><text x="222" y="${y + 15}" fill="${color}">${r.status || '—'}</text><text x="1048" y="${y + 15}" text-anchor="end">${ms(r.duration)}</text></g>`
      let x = 295 + r.start * scale
      if (!r.duration) out += `<path d="M${x} ${y}v18" stroke="#78918c" stroke-width="2"/>`
      r.parts.forEach((part, j) => {
        if (part > 0)
          out += `<rect x="${x.toFixed(2)}" y="${y}" width="${Math.max(0.75, scale * part).toFixed(2)}" height="18" rx="2" fill="${colors[j] || '#d4dadd'}"/>`
        x += part * scale
      })
    })
    return (
      out +
      `<path d="M34 ${height - 70}h1012" stroke="#dfe9e6"/><text x="34" y="${height - 32}" font-size="15" fill="#486966">${show.length} of ${rows.length} shown · Relative to capture start · Host aliases only</text><text x="1046" y="${height - 32}" text-anchor="end" font-size="15" fill="#006c62">anlan666 / har-postcard</text></g></svg>`
    )
  }
  function example() {
    const fixture = [
      [0, 0, 'text/html', 200, 220, 134, 62],
      [390, 1, 'text/css', 200, 80, 91, 34],
      [394, 1, 'text/javascript', 200, 0, 109, 268],
      [441, 2, 'image/webp', 200, 140, 122, 330],
      [520, 1, 'font/woff2', 200, 0, 83, 248],
      [630, 2, 'image/avif', 200, 0, 102, 191],
      [774, 3, 'application/json', 503, 104, 602, 25],
      [860, 1, 'application/javascript', 200, 0, 85, 152],
      [1540, 3, 'application/json', 200, 0, 244, 32],
      [1825, 2, 'image/png', 200, 0, 106, 423],
    ]
    return {
      log: {
        version: '1.2',
        creator: { name: 'Postcard', version: '1' },
        entries: fixture.map(([start, h, mimeType, status, c, w, r], i) => ({
          startedDateTime: new Date(Date.UTC(2026, 0, 1) + start).toISOString(),
          time: c + w + r + 8,
          request: { method: 'GET', url: `https://host${h}.example/item/${i}?demo=true` },
          response: { status, content: { mimeType } },
          timings: {
            blocked: 4,
            dns: c / 4,
            connect: (3 * c) / 4,
            ssl: c / 2,
            send: 4,
            wait: w,
            receive: r,
          },
        })),
      },
    }
  }
  return { project, stats, ms, svg, phases, example }
})()
if (typeof module !== 'undefined') module.exports = Postcard
