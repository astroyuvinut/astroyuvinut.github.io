import { useEffect, useState } from 'react'
import SoundToggle from './SoundToggle'
import { NAV, RESUME } from '../data/site'

export default function Nav() {
  const [active, setActive] = useState('')
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const seen = new IntersectionObserver(
      (list) => list.forEach((e) => { if (e.isIntersecting) setActive(e.target.id) }),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    ;['top', ...NAV.map((n) => n.id)].forEach((id) => { const el = document.getElementById(id); if (el) seen.observe(el) })
    return () => seen.disconnect()
  }, [])

  return (
    <header className="nav" data-build>
      <a href="#top" className="nav__name" data-l="type">Yuvaraju<em>.</em></a>
      <nav id="sections" aria-label="Sections" className={open ? 'is-open' : ''}>
        {NAV.map((n) => (
          <a key={n.id} href={`#${n.id}`} onClick={() => setOpen(false)} data-l="type" aria-current={active === n.id ? 'location' : undefined}>{n.label}</a>
        ))}
      </nav>
      <SoundToggle />
      <button className="nav__menu" type="button" aria-expanded={open} aria-controls="sections" onClick={() => setOpen(!open)} data-l="box">{open ? 'Close' : 'Menu'}</button>
      <a className="nav__cv" href={RESUME} download="Yuvaraju-Bondada-Resume.pdf" data-l="box">Résumé</a>
    </header>
  )
}
