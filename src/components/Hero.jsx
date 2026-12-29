import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import signature from '../assets/signature.webp'

const NAME = [...'YUVARAJ']

export default function Hero() {
  const name = useRef(null)
  const reduce = useReducedMotion()
  const mx = useSpring(useMotionValue(0), { stiffness: 60, damping: 18 })
  const nx = useTransform(mx, [-1, 1], [-22, 22])

  useEffect(() => {
    if (reduce || !matchMedia('(hover: hover)').matches) return
    const letters = [...name.current.querySelectorAll('span')]
    const move = (e) => {
      if (scrollY > innerHeight) return
      mx.set((e.clientX / innerWidth) * 2 - 1)
      letters.forEach((l) => {
        const r = l.parentElement.getBoundingClientRect()
        const near = Math.max(0, 1 - Math.abs(e.clientX - (r.left + r.width / 2)) / (innerWidth * 0.28))
        l.style.transform = `scaleY(${1 + near * 0.12})`
      })
    }
    addEventListener('pointermove', move, { passive: true })
    return () => removeEventListener('pointermove', move)
  }, [mx, reduce])

  return (
    <section className="hero" id="top" data-build>
      <motion.p className="hero__name" ref={name} style={{ x: nx }} aria-hidden="true">
        {NAME.map((c, i) => <b key={i} data-l="box"><span>{c}</span></b>)}
      </motion.p>

      <div className="hero__intro">
        <h1 data-l="type">I build intelligent systems for Earth and space.</h1>
        <p data-l="type">Yuvaraju Bondada. AI engineer, computer science student at KIET, and founder of Akasha.</p>
        <div className="hero__go">
          <a className="btn" href="#work" data-l="box">See my work</a>
          <a className="link" href="#contact" data-l="type">Get in touch</a>
        </div>
      </div>

      <div className="hero__side">
        <img className="hero__sign" src={signature} alt="" data-l="sign" />
        <dl>
          <div><dt data-l="type">Building</dt><dd data-l="type">Akasha, quantum-safe satellite links</dd></div>
          <div><dt data-l="type">Latest</dt><dd data-l="type">MiniLLM, 6,512 tokens/s on a laptop</dd></div>
        </dl>
      </div>
    </section>
  )
}
