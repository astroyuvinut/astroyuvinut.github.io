import { useEffect, useRef, useState } from 'react'
import { createCrew } from './engine'
import Dawn from '../components/Dawn'
import { replay, setCrew } from './handle'

export default function Crew({ lenis }) {
  const stage = useRef(null)
  const blueprint = useRef(null)
  const crew = useRef(null)
  const [state, setState] = useState(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const made = createCrew({ stage: stage.current, blueprint: blueprint.current, onChange: setState })
    crew.current = made
    setCrew({ ...made, start: () => { lenis.current?.scrollTo(0, { immediate: true, force: true }); scrollTo(0, 0); made.start() } })
    made.start()
    return () => { setCrew(null); made.destroy() }
  }, [lenis])

  const orbit = state?.phase === 'orbit'
  const done = state?.phase === 'done'
  return (
    <>
      <div className="blueprint" ref={blueprint} aria-hidden="true" />
      <Dawn on={orbit} />
      <div className="stage" ref={stage} aria-hidden="true" />
      {state && (
        <div className={`bar ${done ? 'is-done' : ''}`}>
          <span className="bar__text">
            {orbit && `${state.size} cursors, seven letters`}
            {state.phase === 'build' && `${state.size} cursors, ${state.done} of ${state.total} layers`}
          </span>
          <span className="bar__track" aria-hidden="true"><i style={{ transform: `scaleX(${state.done / state.total})` }} /></span>
          <button type="button" onClick={() => (done ? replay() : crew.current.skip())}>{done ? 'Replay' : 'Skip'}</button>
        </div>
      )}
    </>
  )
}
