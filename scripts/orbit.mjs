import { readFileSync, writeFileSync } from 'node:fs'

const SOURCE = 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE'
const DAY = 864e5

const checksum = (line) => [...line.slice(0, 68)].reduce((sum, c) => sum + (c === '-' ? 1 : Number(c) || 0), 0) % 10
const measured = (line) => Date.UTC(2000 + Number(line.slice(18, 20)), 0, 1) + (Number(line.slice(20, 32)) - 1) * DAY

export function parse(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter((l) => /^[12] /.test(l))
  if (lines.length !== 2) throw new Error('Expected two orbit lines')
  lines.forEach((l, i) => {
    if (l.length !== 69 || !l.startsWith(`${i + 1} 25544`) || checksum(l) !== Number(l[68])) throw new Error(`Orbit line ${i + 1} is damaged`)
  })
  return { text: `ISS (ZARYA)\n${lines.join('\n')}\n`, at: measured(lines[0]) }
}

async function refresh(file) {
  const res = await fetch(SOURCE, { signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`CelesTrak answered ${res.status}`)
  const next = parse(await res.text())
  if (Math.abs(Date.now() - next.at) > 7 * DAY) throw new Error('Downloaded orbit data is out of date')
  if (next.at <= parse(readFileSync(file, 'utf8')).at) { console.log('Already up to date'); return }
  writeFileSync(file, next.text)
  console.log(`Saved orbit data measured ${new Date(next.at).toISOString()}`)
}

if (process.argv[1]?.endsWith('orbit.mjs') && process.argv[2]) await refresh(process.argv[2])
