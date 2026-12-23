'use client'
import { useEffect, useRef } from 'react'
import Image from 'next/image'
import poster from '@/public/images/core.webp'
import { Rotate3d } from 'lucide-react'
import { voiceWave } from './voiceWave'
export default function Core() {
  const ref = useRef<HTMLDivElement>(null)
  const waveRef = useRef<HTMLCanvasElement>(null)
  const spinRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const el = ref.current!
    const spinButton = spinRef.current!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const desktop = matchMedia('(min-width:981px) and (pointer:fine) and (hover:hover)')
    const device = navigator as Navigator & {
      deviceMemory?: number
      connection?: { saveData?: boolean; effectiveType?: string }
    }
    const constrained =
      (device.deviceMemory ?? 8) <= 2 ||
      (device.hardwareConcurrency || 8) <= 2 ||
      !!device.connection?.saveData ||
      /2g/.test(device.connection?.effectiveType ?? '')
    const hero = el.closest<HTMLElement>('.hero')
    const wave = hero && !constrained ? voiceWave(waveRef.current!, hero) : undefined
    let unavailable = constrained
    let alive = true,
      visible = false,
      scrolling = false,
      loading = false,
      tapped = false
    let startTimer = 0,
      settleTimer = 0
    let gl: WebGL2RenderingContext | undefined
    let scene: ReturnType<typeof import('./scene').startScene> | undefined

    function allowed() {
      return (
        alive &&
        !unavailable &&
        (desktop.matches || tapped) &&
        !reduced.matches &&
        !document.documentElement.hasAttribute('data-paused')
      )
    }
    function canRun() {
      return allowed() && visible && !document.hidden && !scrolling
    }
    function release() {
      scene?.dispose()
      scene = undefined
      if (gl) {
        gl.canvas.removeEventListener('webglcontextlost', fallback)
        gl.getExtension('WEBGL_lose_context')?.loseContext()
        gl = undefined
      }
      el.dataset.renderer = 'poster'
    }
    function spin() {
      scene?.spin()
    }
    function fallback() {
      unavailable = true
      release()
    }
    function activate(event: MouseEvent) {
      // A normal tap resolves to a click, whereas a swipe cancels the gesture.
      // Never allocate GL from pointerdown, touchmove or a CTA click.
      if (
        desktop.matches ||
        tapped ||
        scrolling ||
        !visible ||
        unavailable ||
        reduced.matches ||
        document.documentElement.hasAttribute('data-paused') ||
        event.defaultPrevented ||
        !(event.target instanceof Element) ||
        event.target.closest('a,button')
      )
        return
      const { left, right, top, bottom } = el.getBoundingClientRect()
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)
        return
      tapped = true
      update()
    }
    async function start() {
      startTimer = 0
      if (!canRun() || loading || scene) return
      loading = true
      try {
        if (!gl) {
          const canvas = document.createElement('canvas')
          gl =
            canvas.getContext('webgl2', {
              antialias: true,
              alpha: true,
              powerPreference: 'low-power',
              failIfMajorPerformanceCaveat: true,
            }) ?? undefined
          if (!gl) return fallback()
          const info = gl.getExtension('WEBGL_debug_renderer_info')
          const renderer = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
          if (/swiftshader|llvmpipe|softpipe|software|basic render driver|lavapipe/i.test(renderer))
            return fallback()
          canvas.addEventListener('webglcontextlost', fallback, { once: true })
        }
        // Only fetch Three after the cheap device and hardware checks pass.
        const { startScene } = await import('./scene')
        const poster = el.querySelector('img')
        if (poster && !poster.complete) await poster.decode().catch(() => {})
        if (!canRun() || !gl) return
        scene = startScene(el, gl, fallback)
        el.dataset.renderer = 'webgl'
      } catch {
        fallback()
      } finally {
        loading = false
        if (!scene && canRun()) update()
      }
    }
    function update() {
      clearTimeout(startTimer)
      if (reduced.matches || document.documentElement.hasAttribute('data-paused')) {
        waveRef.current?.removeAttribute('data-ready')
      }
      wave?.setRunning(
        visible && !scrolling && !document.hidden && !reduced.matches &&
          !document.documentElement.hasAttribute('data-paused'),
      )
      if (!allowed()) return release()
      if (scene) scene.setRunning(canRun())
      else {
        delete el.dataset.renderer
        if (canRun() && !loading) startTimer = window.setTimeout(start, 420)
      }
    }
    function scroll() {
      if ((!wave && unavailable) || (!visible && !scrolling)) return
      if (!scrolling) {
        scrolling = true
        clearTimeout(startTimer)
        scene?.setRunning(false)
        wave?.setRunning(false)
      }
      clearTimeout(settleTimer)
      settleTimer = window.setTimeout(() => {
        scrolling = false
        update()
      }, 150)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    observer.observe(el)
    update()
    hero?.addEventListener('click', activate)
    spinButton.addEventListener('click', spin)
    reduced.addEventListener('change', update)
    desktop.addEventListener('change', update)
    document.addEventListener('callco-motion', update)
    document.addEventListener('visibilitychange', update)
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('wheel', scroll, { passive: true })
    return () => {
      alive = false
      clearTimeout(startTimer)
      clearTimeout(settleTimer)
      observer.disconnect()
      wave?.dispose()
      hero?.removeEventListener('click', activate)
      spinButton.removeEventListener('click', spin)
      reduced.removeEventListener('change', update)
      desktop.removeEventListener('change', update)
      document.removeEventListener('callco-motion', update)
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('wheel', scroll)
      release()
    }
  }, [])
  return (
    <>
      <canvas ref={waveRef} className="voice-wave" aria-hidden="true" />
      <div className="core" ref={ref} aria-hidden="true">
        <Image
          src={poster}
          alt=""
          fetchPriority="high"
          loading="eager"
          fill
          sizes="(max-width:760px) 110vw, (min-width:1940px) 1140px, 61vw"
        />
      </div>
      <button className="spin-headset" ref={spinRef} type="button" aria-label="Spin headset">
        <Rotate3d size={21} aria-hidden />
      </button>
    </>
  )
}
