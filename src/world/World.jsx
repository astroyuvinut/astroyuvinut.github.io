import { useEffect, useRef, useState } from 'react'
import { arrive, arriveAll } from './dawn'
import { setWorld, sim } from './handle'

export default function World() {
  const canvas = useRef(null)
  const tip = useRef(null)
  const [where, setWhere] = useState(null)

  useEffect(() => {
    let made = null
    let dead = false
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const root = document.documentElement
    import('./scene').then(({ createWorld }) => {
      if (dead) return
      arrive('scene')
      made = createWorld({
        canvas: canvas.current, sim, still,
        onAltitude: setWhere,
        onHover: (r, m) => {
          const el = tip.current
          if (!el) return
          el.hidden = !r
          if (!r) return
          el.style.transform = `translate(${Math.min(m.px + 18, innerWidth - 200)}px, ${m.py + 14}px)`
          const text = `One request: ${r.tokens} tokens in ${r.blocks} blocks`
          if (el.textContent !== text) el.textContent = text
        },
      })
      setWorld(made)
      root.classList.add('has-world')
    }).catch(() => { arriveAll(); root.classList.add('no-world') })
    return () => { dead = true; setWorld(null); made?.destroy(); root.classList.remove('has-world') }
  }, [])

  return (
    <>
      <canvas className="world" ref={canvas} aria-hidden="true" />
      <div className="tip" ref={tip} hidden aria-hidden="true" />
      {where && (
        <p className="alt" aria-hidden="true">
          <strong>{where[0]}</strong><span>{where[1]}</span>
        </p>
      )}
    </>
  )
}
