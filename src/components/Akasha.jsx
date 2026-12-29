import { useEffect, useRef, useState } from 'react'
import { cue } from '../sound/sound'
import { setLinks } from '../world/handle'

const PLAIN = 'SAT-4 ALT 547.2 KM  BATT 81%  NEXT PASS 05:42'
const GLYPHS = '0123456789abcdef'
const scramble = () => [...PLAIN].map((c) => (c === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * 16)])).join('')

const STATES = {
  today: { say: 'Today’s encryption holds. Someone listening only gets noise.', next: 'attacked', act: 'Attack with a quantum computer' },
  attacked: { say: 'The keys are broken. The listener reads every message.', next: 'safe', act: 'Switch to post-quantum keys' },
  safe: { say: 'New maths, same satellites. The listener is back to noise.', next: 'today', act: 'Start again' },
}

export default function Akasha() {
  const [state, setState] = useState('today')
  const [heard, setHeard] = useState(scramble)
  const n = useRef(0)

  useEffect(() => {
    setLinks(state)
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    n.current = 0
    const id = setInterval(() => {
      if (state === 'attacked') {
        n.current = still ? PLAIN.length : n.current + 1
        const k = n.current
        const noise = scramble()
        setHeard(PLAIN.slice(0, k) + noise.slice(k))
        if (k >= PLAIN.length) clearInterval(id)
      } else {
        setHeard(scramble())
        if (still) clearInterval(id)
      }
    }, 70)
    return () => clearInterval(id)
  }, [state])

  const s = STATES[state]
  return (
    <section className="akasha" id="akasha" aria-labelledby="akasha-h">
      <div className="akasha__pin wrap" data-build>
        <div className="akasha__text">
          <p className="now" data-l="type">In development, 2026</p>
          <h2 id="akasha-h" data-l="type">Akasha</h2>
          <p className="akasha__lead" data-l="type">Satellites launched today could still be flying when quantum computers can break today’s encryption.</p>
          <p data-l="type">Akasha is my startup. We are designing post-quantum protocols to keep satellite links secure. I lead the cryptography and the maths, and we are in the research and architecture phase.</p>
          <div className={`wiretap is-${state}`} data-l="box">
            <p className="wiretap__label">What the listener hears</p>
            <p className="wiretap__line" aria-hidden="true">{heard}</p>
            <p aria-live="polite">{s.say}</p>
            <button type="button" className="btn" onClick={() => { cue({ attacked: 'attack', safe: 'safe', today: 'press' }[s.next]); setState(s.next) }}>{s.act}</button>
          </div>
        </div>
      </div>
    </section>
  )
}
