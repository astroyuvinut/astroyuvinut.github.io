import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { dawn, sunrise } from '../world/dawn'
import { holdPen, onScreen } from './pen'
import Signature from './Signature'
import SoundToggle from './SoundToggle'

const RISE = sunrise()
const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`

export default function Dawn({ on }) {
  const root = useRef(null)
  const digits = useRef(null)

  useEffect(() => {
    if (!on) return
    const svg = root.current.querySelector('.sig')
    const move = holdPen(svg)
    const show = () => {
      const at = move(Math.min(1, dawn.p * 1.2))
      dawn.pen = at && onScreen(svg, at)
      const now = clock(RISE - (1 - dawn.p) * 74)
      const spans = digits.current.children
      ;[...now].forEach((c, i) => { if (spans[i].textContent !== c) spans[i].textContent = c })
    }
    show()
    gsap.ticker.add(show)
    return () => { gsap.ticker.remove(show); dawn.pen = null }
  }, [on])

  return (
    <div ref={root} className={`dawn ${on ? 'is-on' : ''}`} role={on ? 'status' : undefined} aria-label={on ? 'Loading' : undefined} aria-hidden={on ? undefined : true}>
      <Signature />
      <div className="dawn__foot">
        <p className="dawn__clock" ref={digits} aria-hidden="true">{[...'00:00'].map((c, i) => <span key={i}>{c}</span>)}</p>
        <p className="dawn__note" aria-hidden="true">Bringing up the sun in Visakhapatnam. Today it rises at {clock(RISE)}.</p>
        {on && <SoundToggle words />}
      </div>
    </div>
  )
}
