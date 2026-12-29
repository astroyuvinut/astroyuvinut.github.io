import { useEffect, useRef, useState } from 'react'
import { MINILLM } from '../data/site'
import { lendCursor } from '../crew/handle'
import { cue } from '../sound/sound'
import { sim } from '../world/handle'

const RUNS = [
  { mode: 'continuous', name: 'My engine', note: 'Requests join and leave at every step' },
  { mode: 'static', name: 'Static batching', note: 'Everyone waits for the longest request' },
]

export default function MiniLLM() {
  const root = useRef(null)
  const first = useRef(null)
  const used = useRef(false)
  const [now, setNow] = useState(null)
  const [best, setBest] = useState({})

  const send = (mode) => { cue('press'); sim.send(128, mode); setNow(sim.read()) }

  useEffect(() => {
    let was = false
    const id = setInterval(() => {
      const r = sim.read()
      if (r.live || was) setNow(r)
      if (was && !r.live && r.finished) cue('done')
      if (was && !r.live && r.finished) setBest((b) => ({ ...b, [r.mode]: r.time }))
      was = r.live
    }, 80)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const el = root.current
    const demo = (e) => {
      if (!e.detail.live || used.current) return
      lendCursor(first.current, async () => { if (!used.current) send('continuous'); await new Promise((r) => setTimeout(r, 500)) })
    }
    el.addEventListener('built', demo)
    return () => el.removeEventListener('built', demo)
  }, [])

  return (
    <section className="mini" id="work" aria-labelledby="mini-h">
      <div className="mini__pin wrap" data-build ref={root}>
        <div className="mini__text">
          <h2 id="mini-h" data-l="type">MiniLLM</h2>
          <p data-l="type">An LLM inference engine I wrote from scratch. Every tower out there is one block of its memory, and every floor is one token being written.</p>

          <div className="runs">
            {RUNS.map((r, i) => {
              const on = now?.mode === r.mode && now.count > 1
              const rate = on && now.time > 0.15 ? Math.round(now.tokens / now.time) : null
              const time = on && now.live ? now.time : best[r.mode]
              return (
                <button
                  key={r.mode} type="button" ref={i ? null : first} data-l="box"
                  className={`run ${on && now.live ? 'is-live' : ''}`}
                  onClick={() => { used.current = true; send(r.mode) }}
                >
                  <i style={{ transform: `scaleX(${on ? now.finished / now.count : best[r.mode] ? 1 : 0})` }} aria-hidden="true" />
                  <span className="run__name"><strong>{r.name}</strong><small>{r.note}</small></span>
                  <span className="run__num">
                    <strong>{rate ? rate.toLocaleString('en') : MINILLM.measured[r.mode]}</strong>
                    <small>{time ? `tokens/s, ${time.toFixed(1)} s` : 'tokens/s'}</small>
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mini__how" data-l="type">Press one to send 128 requests, 64 at a time. It’s a simulation paced to the speeds I measured on my 8 GB laptop GPU.</p>
          <p className="project__links">
            {MINILLM.links.map(([t, href]) => <a className="link" key={href} href={href} target="_blank" rel="noreferrer" data-l="type" aria-label={`MiniLLM: ${t}`}>{t}</a>)}
          </p>
        </div>
      </div>
    </section>
  )
}
