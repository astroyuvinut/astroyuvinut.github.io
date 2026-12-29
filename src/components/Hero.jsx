import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { dial, setDial, toMinutes } from '../world/dial'
import { dawn } from '../world/dawn'
import { pokeName } from '../world/handle'
import SunPath from './SunPath'

export default function Hero() {
  const grip = useRef(null)
  const drag = useRef(null)
  const [used, setUsed] = useState(false)

  useEffect(() => {
    const follow = () => {
      const el = grip.current
      const show = Boolean(dawn.sun) && scrollY < innerHeight * 0.6
      el.hidden = !show
      if (show) el.style.transform = `translate(${dawn.sun.x}px, ${dawn.sun.y + scrollY}px)`
    }
    gsap.ticker.add(follow)
    return () => gsap.ticker.remove(follow)
  }, [])

  const hold = (e) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setUsed(true)
    drag.current = { y: e.clientY, from: dial.at }
  }
  const move = (e) => {
    if (drag.current) setDial(drag.current.from + toMinutes((drag.current.y - e.clientY) / dawn.degree))
  }
  const drop = () => { drag.current = null }

  return (
    <section className="hero" id="top" data-build onPointerDown={(e) => { if (!e.target.closest('a, input, label')) pokeName(e.clientX, e.clientY) }}>
      <p className="hero__name" aria-hidden="true">YUVARAJ</p>
      <span className={`grip ${used ? 'is-used' : ''}`} ref={grip} hidden onPointerDown={hold} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} aria-hidden="true"><i>Drag the sun</i></span>

      <div className="hero__strip">
        <h1 data-l="type">I build intelligent systems for Earth and space.</h1>
        <div className="hero__who">
          <p data-l="type">Yuvaraju Bondada. AI engineer and researcher, computer science student at KIET, and founder of Akasha.</p>
          <div className="hero__go">
            <a className="btn" href="#work" data-l="box">See my work</a>
            <a className="link" href="#contact" data-l="type">Get in touch</a>
          </div>
        </div>
        <SunPath data-l="box" />
      </div>
    </section>
  )
}
