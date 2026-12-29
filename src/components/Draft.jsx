import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { REELRAG } from '../data/site'
import { lendCursor } from '../crew/handle'

function Wireframe() {
  return (
    <svg className="wire" viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M0 80H1440M40 40h12v12H40zM68 46h260M1160 46h60M1246 46h60" />
        <rect x="1310" y="20" width="90" height="40" />
        <rect x="40" y="236" width="640" height="120" />
        <path d="M40 236l640 120M680 236L40 356" opacity=".45" />
        <path d="M40 412h640M40 440h610M40 468h360" strokeWidth="8" opacity=".5" />
        <rect x="40" y="532" width="212" height="48" />
        <path d="M276 556h180" />
        <path d="M812 178l330-152 330 300-140 240-390-14z" />
        <circle cx="1090" cy="360" r="262" />
        <path d="M0 675H1440M0 758H1440M328 675v83M616 675v83M904 675v83" />
      </g>
      <g fill="currentColor" fontSize="22" fontFamily="inherit">
        <text x="56" y="222">title, as big as it goes</text>
        <text x="700" y="450">what it does, in two lines</text>
        <text x="60" y="622">start comparing</text>
        <text x="1000" y="370">3D shape</text>
        <text x="60" y="724">model</text><text x="350" y="724">embeddings</text><text x="640" y="724">store</text>
      </g>
    </svg>
  )
}

export default function Draft() {
  const [at, setAt] = useState(62)
  const root = useRef(null)
  const knob = useRef(null)
  const sweep = useRef(null)

  useEffect(() => {
    const el = root.current
    const show = (e) => {
      if (!e.detail.live) return
      lendCursor(knob.current, (follow) => {
        const s = { v: 62 }
        sweep.current = gsap.timeline({ onUpdate: () => { setAt(s.v); follow() } })
          .to(s, { v: 88, duration: 0.8, ease: 'power2.inOut' })
          .to(s, { v: 12, duration: 1.4, ease: 'power2.inOut' })
          .to(s, { v: 46, duration: 0.9, ease: 'power2.inOut' })
        return sweep.current.then()
      })
    }
    el.addEventListener('built', show)
    return () => { el.removeEventListener('built', show); sweep.current?.kill() }
  }, [])

  return (
    <section className="wrap draft" id="reelrag" data-build ref={root} aria-labelledby="draft-h">
      <div className="draft__text">
        <h2 id="draft-h" data-l="type">ReelRAG, draft to live</h2>
        <p data-l="type">Paste two YouTube or Instagram links and ask why one did better. Every answer cites the exact video and transcript chunk it came from.</p>
        <p className="project__stack" data-l="type">FastAPI, React, ChromaDB, LangChain, Gemini</p>
        <a className="link" href={REELRAG.href} target="_blank" rel="noreferrer" data-l="type">Read the source</a>
      </div>
      <div className="compare" style={{ '--at': `${at}%` }} data-l="image">
        <img src={REELRAG.image} alt="ReelRAG home page" width="1440" height="810" loading="lazy" />
        <div className="compare__draft"><Wireframe /></div>
        <span className="compare__line" aria-hidden="true"><b ref={knob} /></span>
        <input
          type="range" min="0" max="100" value={at} aria-label="Compare the draft with the live page"
          onPointerDown={() => sweep.current?.kill()}
          onChange={(e) => { sweep.current?.kill(); setAt(Number(e.target.value)) }}
        />
      </div>
    </section>
  )
}
