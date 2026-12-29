import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { cue } from '../sound/sound'
import { holdPen, onScreen } from './pen'
import Signature from './Signature'

export default function Sign() {
  const root = useRef(null)
  const tip = useRef(null)

  useEffect(() => {
    const svg = root.current.querySelector('.sig')
    const move = holdPen(svg)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { move(1); return }
    let pen = 0
    let stroke = -1
    let pan = 0.5
    let last = ''
    move(0)
    const tick = (time, delta) => {
      const r = root.current.getBoundingClientRect()
      if (r.top > innerHeight || r.bottom < 0) return
      const goal = Math.min(1, Math.max(0, (innerHeight * 0.45 - r.top) / (r.height - innerHeight * 0.75)))
      pen = Math.abs(goal - pen) < 0.0006 ? goal : pen + (goal - pen) * (1 - Math.exp(-delta / 110))
      const key = `${pen}|${Math.round(r.top)}`
      if (key === last && innerWidth > 900) return
      last = key
      const at = move(pen)
      if (innerWidth < 760) {
        const wide = Math.min(1, Math.max(0, (1 - pen) / 0.2))
        const zoom = 1 + wide * wide * (3 - 2 * wide) * 1.25
        pan += ((at ? at.u : 0.5) - pan) * (1 - Math.exp(-delta / 260))
        svg.style.transform = `translateX(${(0.5 - pan) * svg.clientWidth * (zoom - 1) * 1.5}px) scale(${zoom})`
      }
      const el = tip.current
      el.style.opacity = at ? 1 : 0
      if (!at) return
      const q = onScreen(svg, at)
      el.style.transform = `translate(${q.x}px, ${q.y}px)`
      if (at.stroke > stroke) cue('tick', { pan: (q.x / innerWidth) * 2 - 1 })
      stroke = at.stroke
    }
    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [])

  return (
    <section className="sign" id="sign" ref={root} aria-label="Yuvaraju Bondada’s signature">
      <div className="sign__pin"><Signature /></div>
      <i className="sign__tip" ref={tip} aria-hidden="true"><svg viewBox="0 0 16 18"><path d="M1 1l13 8.2-6 1.2-3.4 5.6z" /></svg></i>
    </section>
  )
}
