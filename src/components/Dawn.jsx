import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { dawn } from '../world/dawn'
import { REST, clock } from '../world/dial'
import SoundToggle from './SoundToggle'

export default function Dawn({ on }) {
  const digits = useRef(null)

  useEffect(() => {
    if (!on) return
    const show = () => {
      const now = clock(REST - (1 - dawn.p) * 74)
      const spans = digits.current.children
      ;[...now].forEach((c, i) => { if (spans[i].textContent !== c) spans[i].textContent = c })
    }
    show()
    gsap.ticker.add(show)
    return () => gsap.ticker.remove(show)
  }, [on])

  return (
    <div className={`dawn ${on ? 'is-on' : ''}`} role={on ? 'status' : undefined} aria-label={on ? 'Loading' : undefined} aria-hidden={on ? undefined : true}>
      <div className="dawn__foot">
        <p className="dawn__clock" ref={digits} aria-hidden="true">{[...'00:00'].map((c, i) => <span key={i}>{c}</span>)}</p>
        <p className="dawn__note" aria-hidden="true">Bringing up the sun in Visakhapatnam. Sunrise there today is at {clock(0)}.</p>
        {on && <SoundToggle words />}
      </div>
    </div>
  )
}
