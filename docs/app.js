'use strict'
const $ = (selector, root = document) => root.querySelector(selector)
function notice(message = '', bad = false) {
  const banner = $('#notice')
  banner.textContent = say(message)
  banner.classList.toggle('bad', bad)
}
function save(name, data, mime = 'application/json') {
  const href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime }))
  const a = document.createElement('a')
  a.href = href
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 60000)
}
function pick(id, accept, handler, multiple = false) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = accept
  input.multiple = multiple
  input.hidden = true
  document.body.append(input)
  $(id).onclick = () => input.click()
  input.onchange = async () => {
    const files = Array.from(input.files)
    input.value = ''
    if (!files.length) return
    try {
      await handler(multiple ? files : files[0])
    } catch (error) {
      notice(error.message, true)
    }
  }
}
function drop(zone, handler, multiple = false) {
  const target = $(zone)
  target.addEventListener('dragover', (e) => {
    e.preventDefault()
    target.classList.add('drag')
  })
  target.addEventListener('dragleave', () => target.classList.remove('drag'))
  target.addEventListener('drop', async (e) => {
    e.preventDefault()
    target.classList.remove('drag')
    const files = Array.from(e.dataTransfer.files)
    if (!files.length) return
    try {
      await handler(multiple ? files : files[0])
    } catch (error) {
      notice(error.message, true)
    }
  })
}
async function readText(file, maxMiB = 32) {
  if (file.size > maxMiB * 1048576) throw Error(`Choose a file under ${maxMiB} MiB.`)
  return new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
}

const { project, stats, ms, svg, example } = Postcard
let projected, rounded, items, isDemo
function use(har, demo = false) {
  const full = project(har),
    coarse = project(har, { coarse: true })
  projected = full
  rounded = coarse
  isDemo = demo
  $('#view').value = 'all'
  notice()
  render()
}
function render() {
  $('#mode').textContent = isDemo ? say('Synthetic example') : say('Local capture')
  const masked = $('#coarse').checked,
    r = masked ? rounded : projected
  items = [...r.rows]
  const mode = $('#view').value
  if (mode === 'bad') items = items.filter((x) => /^[45]/.test(x.status))
  if (mode === 'slow') items.sort((a, b) => b.duration - a.duration)
  if (mode === 'wait') items.sort((a, b) => b.parts[4] - a.parts[4])
  const s = stats(items)
  $('#chart').innerHTML = items.length
    ? svg(items, masked)
    : `<p>${say('No matching requests.')}</p>`
  $('#json').disabled = $('#svg').disabled = !items.length
  $('#stats').textContent = say(
    `${items.length} in view · ${r.skipped} skipped · ${r.adjusted} adjusted`,
    `显示 ${items.length} 条 · 跳过 ${r.skipped} 条 · 已调整 ${r.adjusted} 条`,
  )
  $('#end').textContent = ms(s.end)
  $('#slow').textContent = items.length
    ? '#' + s.slowest + ' · ' + ms(items.find((x) => x.n === s.slowest).duration)
    : '—'
  $('#waitTime').textContent = ms(s.wait)
  $('#preview').textContent = JSON.stringify(bundle(items.slice(0, 3)), null, 2)
}
const bundle = (rows) => ({
  coarse: $('#coarse').checked,
  phases: [...Postcard.phases, 'unknown'],
  rows,
})
async function load(f) {
  const text = await readText(f, 64)
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw Error('Not valid HAR JSON. Use an uncompressed UTF-8 file.')
  }
  use(data)
}
pick('#open', '.har,.json', load)
drop('main', load)
$('#view').onchange = $('#coarse').onchange = render
$('#example').onclick = () => use(example(), true)
$('#svg').onclick = () => save('waterfall.svg', svg(items, $('#coarse').checked), 'image/svg+xml')
$('#json').onclick = () => save('timings.json', JSON.stringify(bundle(items), null, 2))
$('#example').click()

LocaleUI.onChange(render)
