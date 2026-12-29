import { useEffect, useRef, useState } from 'react'
import { REELS } from '../data/site'

const STEPS = [
  'It looks unbreakable, like the maths behind today’s encryption.',
  'A quantum computer finds the crack.',
  'So we build a new lock out of lattices, a problem with no known quantum shortcut.',
]

function Reel({ r }) {
  const video = useRef(null)
  const item = useRef(null)
  const play = () => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.current?.play().catch(() => {}) }
  const stop = () => { video.current?.pause() }

  useEffect(() => {
    if (matchMedia('(hover: hover)').matches) return
    const seen = new IntersectionObserver(([e]) => (e.intersectionRatio > 0.7 ? play() : stop()), { threshold: [0, 0.7] })
    seen.observe(item.current)
    return () => seen.disconnect()
  }, [])

  return (
    <li ref={item} data-l="image">
      <a href={r.href} target="_blank" rel="noreferrer" onPointerEnter={play} onPointerLeave={stop} onFocus={play} onBlur={stop}>
        <video ref={video} src={r.clip} poster={r.image} width="540" height="960" muted loop playsInline preload="none" aria-hidden="true" />
        <strong>{r.title}</strong>
      </a>
    </li>
  )
}

export default function Superposed() {
  const root = useRef(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const read = () => {
      const r = root.current.getBoundingClientRect()
      const p = -r.top / Math.max(1, r.height - innerHeight)
      setStep(p < 0.2 ? 0 : p < 0.52 ? 1 : 2)
    }
    addEventListener('scroll', read, { passive: true })
    return () => removeEventListener('scroll', read)
  }, [])

  return (
    <section className="superposed" id="superposed" aria-labelledby="superposed-h">
      <div className="lockup" id="lockup" ref={root}>
        <div className="lockup__pin wrap" data-build>
          <div className="lockup__text">
            <h2 id="superposed-h" data-l="type">Superposed</h2>
            <p className="lockup__lead" data-l="type">Our page about AI, quantum and space, explained in 3D. No hype, and the sources are on screen.</p>
            <ol className="lockup__steps" data-l="box">
              {STEPS.map((s, i) => <li key={s} aria-current={step === i ? 'step' : undefined}>{s}</li>)}
            </ol>
            <p className="project__stack" data-l="type">My Blender model from our first reel, running live.</p>
            <a className="link" href="https://www.instagram.com/superposed.hq/" target="_blank" rel="noreferrer" data-l="type">Follow superposed.hq</a>
          </div>
          <div className="lockup__view" id="lock-view" role="img" aria-label="A steel padlock that cracks, shatters and rebuilds itself as a glowing lattice" />
        </div>
      </div>
      <ul className="reels wrap" data-build>{REELS.map((r) => <Reel key={r.href} r={r} />)}</ul>
    </section>
  )
}
