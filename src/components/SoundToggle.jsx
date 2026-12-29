import { useEffect, useState } from 'react'
import { isOn, listen, toggle } from '../sound/sound'

export default function SoundToggle({ words = false }) {
  const [on, setOn] = useState(isOn)
  useEffect(() => listen(setOn), [])
  return (
    <button type="button" className={`sound ${on ? 'is-on' : ''}`} aria-pressed={on} aria-label="Sound" title={on ? 'Turn sound off' : 'Turn sound on'} onClick={toggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12v0M7.5 12v0M12 12v0M16.5 12v0M21 12v0" /></svg>
      {words && <span>{on ? 'Sound is on' : 'Turn sound on'}</span>}
    </button>
  )
}
