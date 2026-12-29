import { EMAIL, LINKS, RESUME } from '../data/site'

export default function Contact() {
  return (
    <footer className="contact" id="contact" data-build>
      <div className="wrap">
        <h2 data-l="type">Got something worth launching?</h2>
        <div className="contact__cols">
          <div>
            <p data-l="type">I’m looking for AI research internships and engineering roles, and I take on freelance projects.</p>
            <a className="contact__mail" href={`mailto:${EMAIL}`} data-l="type">{EMAIL}</a>
          </div>
          <ul>
            {LINKS.map(([site, name, href]) => (
              <li key={site} data-l="box"><a href={href} target="_blank" rel="noreferrer"><span>{site}</span><strong>{name}</strong><i aria-hidden="true">↗</i></a></li>
            ))}
          </ul>
        </div>
        <p className="contact__end">
          <span>© {new Date().getFullYear()} Yuvaraju Bondada, Visakhapatnam</span>
          <a href={RESUME} download="Yuvaraju-Bondada-Resume.pdf">Download résumé</a>
          <a href="#top">Back to top</a>
        </p>
      </div>
    </footer>
  )
}
