import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CERTS, PATH, SKILLS } from '../data/site'

export default function About() {
  const [open, setOpen] = useState(0)
  return (
    <section className="wrap about" id="about">
      <div className="about__head" data-build>
        <h2 data-l="type">Student by day. Shipping all the time.</h2>
        <p data-l="type">I’m in my third year of computer science and AI at KIET, based in Visakhapatnam. I like the parts most people skip: writing the inference engine instead of calling an API, or doing the maths behind the encryption. I want to bring that to space, with ISRO as the long-term goal.</p>
      </div>

      <div className="about__cols">
        <ol className="path" data-build>
          {PATH.map((p, i) => (
            <li key={p.what} data-l="box">
              <h3>
                <button type="button" aria-expanded={open === i} aria-controls={`path-${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
                  <span>{p.when}</span><strong>{p.what}</strong><i aria-hidden="true" />
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div id={`path-${i}`} initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                    <p><b>{p.where}.</b> {p.more}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ol>

        <div className="about__side" data-build>
          <dl className="skills">
            {SKILLS.map(([k, v]) => <div key={k} data-l="box"><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <h3 data-l="type">Certificates</h3>
          <ul className="certs">
            {CERTS.map(([n, by, y]) => <li key={n} data-l="box"><strong>{n}</strong><span>{by}, {y}</span></li>)}
          </ul>
        </div>
      </div>
    </section>
  )
}
