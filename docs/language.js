function say(english, translated) {
  return LocaleUI.text(english, translated)
}

const LocaleUI = (() => {
  // Capture the original interface before app.js reads files or builds tables.
  // Never search through transcripts, file names, imported rows or editor text.
  const labels = {
    'Local processing · No uploads': '本机处理 · 文件不上传',
    Documentation: '使用说明',
    'Report an issue': '反馈问题',
    Example: '示例',
    'Slowest first': '耗时最长优先',
    'Filter requests': '筛选请求',
    'Share a waterfall without the URLs.': '分享请求瀑布图，隐去网址。',
    'Drop a HAR file. Rebuild the timing chart from an allowlist and leave out headers, credentials, bodies and hostnames.':
      '拖入 HAR 文件，只用允许保留的字段重建耗时图，去掉请求头、凭据、正文和主机名。',
    'Open HAR': '打开 HAR',
    'All requests': '全部请求',
    '4xx and 5xx': '4xx 和 5xx',
    'Longest wait': '等待最长优先',
    'Round to 50 ms + hide exact codes': '按 50 毫秒取整并隐藏精确状态码',
    'Timing JSON': '耗时 JSON',
    'Download SVG': '下载 SVG',
    'Timing and request order can still be distinctive.': '时间特征和请求顺序仍可能具有辨识度。',
    'In this view': '当前视图',
    'Last response': '最后响应时间',
    'Longest request': '最慢请求',
    'Sum of wait phases': '等待时间之和',
    'Kept in the export': '导出保留哪些内容？',
    'Relative start, phase lengths, fixed resource type, status, row number and local host alias.':
      '相对开始时间、各阶段耗时、固定资源类型、状态码、行号和文件内的主机代号。',
    'SVG includes up to 60 rows. JSON includes every row in the current view. Neither is a HAR file.':
      'SVG 最多显示 60 行。JSON 包含当前视图全部记录。两种输出均无法作为 HAR 文件导入。',
    'Hosts receive sequential labels per file. Never share the original HAR.':
      '每个文件按顺序给主机编号。请勿分享原始 HAR。',
    'Inspect the first three exported rows': '预览导出的前 3 条记录',
    'How timings are interpreted': '耗时如何计算？',
    'Unavailable phases are zero. TLS is already counted in connect. If phases exceed a reported duration they shrink proportionally. Unexplained time is gray. Requests start relative to the earliest valid entry. Peak counts overlapping half-open intervals. Summed wait can exceed elapsed time.':
      '未记录的阶段按 0 计算。TLS 已包含在连接时间中。若各阶段总和超出报告时长，将按比例缩短。灰色表示未归属时间。所有时间相对首个有效请求。并发峰值按左闭右开区间计算。等待时间之和可以超过总时长。',
    'HAR Postcard · MIT · No telemetry': 'HAR Postcard · MIT · 无遥测',
    'Synthetic example': '合成示例',
    'Local capture': '本机记录',
    'No matching requests.': '没有符合条件的请求。',
    'Not valid HAR JSON. Use an uncompressed UTF-8 file.':
      '无效的 HAR JSON。请使用未压缩的 UTF-8 文件。',
  }
  const toggle = document.getElementById('language')
  const url = new URL(location.href)
  const preference = url.searchParams.get('lang')
  let chinese =
    preference === 'zh' || (!preference && navigator.language?.toLowerCase().startsWith('zh'))
  const text = (en, zh) => (chinese ? (zh ?? (Object.hasOwn(labels, en) ? labels[en] : en)) : en)
  const slots = []
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    if (node.parentElement.closest('script,textarea,style,code,pre,noscript,svg')) continue
    const original = node.data
    const key = original.trim().replace(/\s+/g, ' ')
    if (!Object.hasOwn(labels, key)) continue
    // Preserve whitespace around inline code, labels and buttons.
    const zh =
      original.slice(0, original.indexOf(original.trim())) +
      labels[key] +
      original.slice(original.trimEnd().length)
    const target = node
    slots.push(() => {
      if (target.isConnected) target.data = chinese ? zh : original
    })
  }
  for (const el of document.querySelectorAll('[placeholder],[aria-label]')) {
    for (const attr of ['placeholder', 'aria-label']) {
      const original = el.getAttribute(attr)
      if (original && Object.hasOwn(labels, original))
        slots.push(() => el.setAttribute(attr, text(original)))
    }
  }
  function apply() {
    document.documentElement.lang = chinese ? 'zh-CN' : 'en'
    toggle.textContent = chinese ? 'English' : '中文'
    toggle.lang = chinese ? 'en' : 'zh-CN'
    for (const change of slots) change()
  }
  let refresh = () => {}
  toggle.onclick = () => {
    chinese = !chinese
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      url.searchParams.set('lang', chinese ? 'zh' : 'en')
      try {
        history.replaceState(null, '', url)
      } catch {}
    }
    apply()
    refresh()
  }
  apply()
  return {
    text,
    onChange(handler) {
      refresh = handler
    },
  }
})()
