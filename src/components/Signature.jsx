import data from '../data/signature.json'

export default function Signature({ className = '', ...rest }) {
  return (
    <svg className={`sig ${className}`} viewBox={data.box} aria-hidden="true" {...rest}>
      {data.strokes.map((s) => <path key={s.d} d={s.d} pathLength="1" style={{ '--from': s.from, '--span': s.span }} />)}
    </svg>
  )
}
