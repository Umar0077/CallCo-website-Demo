'use client'
import { usePathname } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'
import { Pause, Play } from 'lucide-react'
import { BrandMark } from './BrandMark'
import { revealSections } from './reveals'
import './motion.css'

const flag = 'data-paused'
function endIntro() {
  document.documentElement.removeAttribute('data-intro')
  try {
    localStorage.setItem('callco-intro', 'seen')
  } catch {}
}
export function Intro() {
  useEffect(() => {
    if (!document.documentElement.hasAttribute('data-intro')) return
    function skip(e: KeyboardEvent) {
      if (e.key === 'Escape' || e.key === 'Tab') endIntro()
    }
    const id = window.setTimeout(() => {
      endIntro()
      detach()
    }, 2350)
    window.addEventListener('keydown', skip)
    window.addEventListener('wheel', endIntro, { passive: true, once: true })
    function detach() {
      clearTimeout(id)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', endIntro)
    }
    return detach
  }, [])
  return (
    <div className="intro" onTouchMove={endIntro}>
      <div className="intro-rings" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <div className="intro-logo">
        <BrandMark />
      </div>
      <button type="button" onClick={endIntro}>
        Skip intro
      </button>
    </div>
  )
}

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
    // A route can still be hydrating when the layout becomes interactive.
    // Pause the actual loops without mutating attributes on server-rendered nodes.
    const backgrounds = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        for (const loop of target.getAnimations({ subtree: true })) {
          if (loop.effect?.getTiming().iterations !== Infinity) continue
          if (isIntersecting && loop.playState === 'paused') loop.play()
          else if (!isIntersecting && loop.playState === 'running') loop.pause()
        }
      }
    })
    function setup() {
      const id = ++revision
      stopDesktop?.()
      stopDesktop = undefined
      backgrounds.disconnect()
      if (media.matches || document.documentElement.hasAttribute(flag)) {
        stopReveals?.()
        stopReveals = undefined
        return
      }
      document
        .querySelectorAll('footer, .hero, .closer, .service-intro, .service-list article, .career-stage, [data-cover]')
        .forEach((section) => backgrounds.observe(section))
      stopReveals ??= revealSections()
      if (desktop.matches) {
        void import('./animate').then(({ animateDesktop }) => {
          if (id === revision && cursor.current) stopDesktop = animateDesktop(cursor.current)
        })
      }
    }
    const frame = requestAnimationFrame(setup)
    document.addEventListener('callco-motion', setup)
    media.addEventListener('change', setup)
    desktop.addEventListener('change', setup)
    return () => {
      ++revision
      backgrounds.disconnect()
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
