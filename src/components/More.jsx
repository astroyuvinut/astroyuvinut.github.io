import { GITHUB, HEART, MORE } from '../data/site'

export default function More() {
  return (
    <section className="wrap more" id="more" aria-labelledby="more-h">
      <div className="more__lead">
        <h2 id="more-h" data-build data-l="type">More that I’ve built</h2>
        <article className="heart" data-build>
          <a href={HEART.links[0][1]} target="_blank" rel="noreferrer" data-l="image" tabIndex={-1} aria-hidden="true"><img src={HEART.image} alt="" width="1440" height="810" loading="lazy" /></a>
          <h3 data-l="type">{HEART.title}</h3>
          <p data-l="type">{HEART.text}</p>
          <p className="project__links">
            {HEART.links.map(([t, href]) => <a className="link" key={href} href={href} target="_blank" rel="noreferrer" data-l="type" aria-label={`${HEART.title}: ${t}`}>{t}</a>)}
          </p>
        </article>
      </div>
      <div>
        <ul className="more__list">
          {MORE.map((m) => (
            <li key={m.title} data-build>
              <a href={m.href} target="_blank" rel="noreferrer">
                <strong data-l="type">{m.title}</strong>
                <span data-l="type">{m.text}</span>
                <small data-l="type">{m.stack}</small>
              </a>
            </li>
          ))}
        </ul>
        <a className="link more__all" href={GITHUB} target="_blank" rel="noreferrer">Everything on GitHub</a>
      </div>
    </section>
  )
}
