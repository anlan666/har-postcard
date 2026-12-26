#!/usr/bin/env node
const fs = require('node:fs')
const { parseArgs } = require('node:util')
const { project, svg, phases } = require('./docs/core')
try {
  const { values: v, positionals: args } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean' },
      json: { type: 'boolean' },
      coarse: { type: 'boolean' },
      slowest: { type: 'boolean' },
      errors: { type: 'boolean' },
    },
  })
  const help = 'node cli.js <recording.har|-> [--coarse] [--json] [--slowest] [--errors]'
  if (v.help) console.log(help)
  else {
    if (args.length !== 1) throw Error(help)
    let data
    try {
      data = JSON.parse(
        fs.readFileSync(args[0] === '-' ? 0 : args[0], 'utf8').replace(/^\uFEFF/, ''),
      )
    } catch {
      throw Error('Could not read HAR JSON. Check the input file.')
    }
    const { rows, coarse, skipped, adjusted } = project(data, { coarse: v.coarse })
    const selected = v.errors ? rows.filter((r) => /^[45]/.test(r.status)) : rows
    if (v.slowest) selected.sort((a, b) => b.duration - a.duration)
    if (skipped || adjusted)
      console.error(`${skipped} entries skipped, ${adjusted} timings adjusted`)
    const out = { coarse, phases: [...phases, 'unknown'], rows: selected }
    console.log(v.json ? JSON.stringify(out, null, 2) : svg(selected, coarse))
  }
} catch (e) {
  console.error(e.message)
  process.exitCode = 2
}
