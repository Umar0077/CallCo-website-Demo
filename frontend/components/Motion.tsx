'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'
import { Pause, Play } from 'lucide-react'
import { revealSections } from './reveals'
import './motion.css'

const flag = 'data-paused'
export function PauseControl() {
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    setPaused(document.documentElement.hasAttribute(flag))
  }, [])
  function toggle() {
    document.documentElement.toggleAttribute(flag, !paused)
    try {
      localStorage.setItem('callco-motion', paused ? 'on' : 'off')
    } catch {}
    document.dispatchEvent(new Event('callco-motion'))
    setPaused(!paused)
  }
  return (
    <button
      type="button"
      onClick={toggle}
      className="motion-toggle micro"
      aria-label={paused ? 'Play motion' : 'Pause motion'}
    >
      {paused ? <Play size={14} /> : <Pause size={14} />}
      <span>{paused ? 'Play motion' : 'Pause motion'}</span>
    </button>
  )
}

export function Motion() {
  const path = usePathname(),
    cursor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const desktop = matchMedia('(pointer:fine) and (hover:hover) and (min-width:981px)')
    let stopDesktop: (() => void) | undefined
    let stopReveals: (() => void) | undefined
    let revision = 0
    // Cache visible loops at intersection boundaries. No DOM reads or scroll position
    // writes on wheel/touch input, and no per-frame work to drive scrolling.
    const visible = new Map<Element, Animation[]>()
    let resumeTimer: number | undefined
    function sync(loops: Animation[], running: boolean) {
      for (const loop of loops) {
        if (running && loop.playState === 'paused') loop.play()
        else if (!running && loop.playState === 'running') loop.pause()
      }
    }
    function resume() {
      resumeTimer = undefined
      visible.forEach(loops => sync(loops, true))
    }
    function onScroll() {
      if (!visible.size && resumeTimer === undefined) return
      if (resumeTimer === undefined) visible.forEach(loops => sync(loops, false))
      clearTimeout(resumeTimer)
      resumeTimer = window.setTimeout(resume, 140)
    }
    const backgrounds = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const loops = target.getAnimations({ subtree: true })
          .filter(loop => loop.effect?.getTiming().iterations === Infinity)
        if (isIntersecting && loops.length) visible.set(target, loops)
        else visible.delete(target)
        sync(loops, isIntersecting && resumeTimer === undefined)
      }
    })
    function setup() {
      const id = ++revision
      stopDesktop?.()
      stopDesktop = undefined
      backgrounds.disconnect()
      visible.clear()
      if (media.matches || document.documentElement.hasAttribute(flag)) {
        stopReveals?.()
        stopReveals = undefined
        return
      }
      document
        .querySelectorAll('footer, .hero, .closer, .service-intro, .service-visual, .campaign-art, .career-stage, [data-cover]')
        .forEach((section) => backgrounds.observe(section))
      stopReveals ??= revealSections()
      if (desktop.matches) {
        void import('./animate').then(({ animateDesktop }) => {
          if (id === revision && cursor.current) stopDesktop = animateDesktop(cursor.current)
        })
      }
    }
    const frame = requestAnimationFrame(setup)
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('callco-motion', setup)
    media.addEventListener('change', setup)
    desktop.addEventListener('change', setup)
    return () => {
      ++revision
      backgrounds.disconnect()
      window.removeEventListener('scroll', onScroll)
      clearTimeout(resumeTimer)
      cancelAnimationFrame(frame)
      stopDesktop?.()
      stopReveals?.()
      document.removeEventListener('callco-motion', setup)
      media.removeEventListener('change', setup)
      desktop.removeEventListener('change', setup)
    }
  }, [path])
  return <div className="follower" aria-hidden ref={cursor} />
}
