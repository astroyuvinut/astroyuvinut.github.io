import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import Crew from './crew/Crew'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Sign from './components/Sign'
import MiniLLM from './components/MiniLLM'
import Warehouse from './components/Warehouse'
import Draft from './components/Draft'
import Expo from './components/Expo'
import More from './components/More'
import World from './world/World'
import Akasha from './components/Akasha'
import Superposed from './components/Superposed'
import About from './components/About'
import Contact from './components/Contact'

export default function App() {
  const lenis = useRef(null)

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const made = new Lenis({ duration: 1, anchors: true, autoRaf: true })
    lenis.current = made
    return () => { made.destroy(); lenis.current = null }
  }, [])

  return (
    <>
      <World />
      <Nav />
      <main>
        <Hero />
        <Sign />
        <MiniLLM />
        <div className="wrap projects" id="projects"><Warehouse /></div>
        <Draft />
        <Expo />
        <More />
        <Akasha />
        <Superposed />
        <About />
      </main>
      <Contact />
      <Crew lenis={lenis} />
    </>
  )
}
