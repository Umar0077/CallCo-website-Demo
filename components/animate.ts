import Lenis from 'lenis'

// A wheel with distinct notches benefits from a short glide. Let the browser
// handle precision gestures (which already have inertia), zoom and horizontal pans.
function smoothWheel() {
  let precisionUntil = 0
  const lenis = new Lenis({
    autoRaf: true,
    lerp: 0.135,
    stopInertiaOnNavigate: true,
    prevent: (el) => el.matches('dialog, textarea, select, [contenteditable]'),
    virtualScroll: ({ event }) => {
      if (!(event instanceof WheelEvent) || event.ctrlKey || event.shiftKey || event.defaultPrevented)
        return false
      if (
        event.deltaMode === WheelEvent.DOM_DELTA_PIXEL &&
        (event.deltaX !== 0 || Math.abs(event.deltaY) < 25 || !Number.isInteger(event.deltaY))
      ) {
        precisionUntil = event.timeStamp + 160
      }
      if (event.timeStamp < precisionUntil) {
        interrupt()
        return false
      }
      return true
    },
  })
  function interrupt() {
    if (lenis.isScrolling === 'smooth') lenis.reset()
  }
  // Stop gliding before a keyboard command, link, scrollbar drag or modal.
  window.addEventListener('keydown', interrupt, true)
  window.addEventListener('pointerdown', interrupt, true)
  return () => {
    window.removeEventListener('keydown', interrupt, true)
    window.removeEventListener('pointerdown', interrupt, true)
    lenis.destroy()
  }
}

// Read the stationary hit area only on entry. Move a child, never the surface
// that the pointer position is measured against.
function pointerMotion(cursor: HTMLDivElement) {
  const poster = document.querySelector<HTMLElement>('.hero .core img')
  const movers = new Map<HTMLElement, { x: number; y: number; tilt: boolean }>()
  let item: HTMLElement | null = null
  let content: HTMLElement | null = null
  let rect: DOMRect | undefined
  let event: PointerEvent | undefined
  let frame = 0,
    last = 0,
    strength = 0
  let tx = 0,
    ty = 0
  const clamp = (n: number) => Math.min(0.5, Math.max(-0.5, n))
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }
  function update(now: number) {
    frame = 0
    const dt = Math.min(48, now - last)
    last = now
    if (event && event.target instanceof Element) {
      const { target, clientX, clientY, movementX, movementY } = event
      const next = target.closest<HTMLElement>('.action,[data-tilt]')
      if (item !== next) {
        item = next
        rect = item?.getBoundingClientRect()
        content = item?.querySelector<HTMLElement>(':scope > span, :scope > a') ?? null
        strength = 0
      }
      if (content && item && rect && rect.width && rect.height) {
        const tilt = item.hasAttribute('data-tilt')
        strength += (Math.min(1, Math.hypot(movementX, movementY) / 20) - strength) * 0.24
        tx = clamp((clientX - rect.left) / rect.width - 0.5) * (tilt ? 3 + strength : 8)
        ty = clamp((clientY - rect.top) / rect.height - 0.5) * (tilt ? 2 + strength : 6)
        if (!movers.has(content)) movers.set(content, { x: 0, y: 0, tilt })
      }
      if (poster && poster.parentElement?.dataset.renderer === 'poster') {
        // Only shift the software-rendered headset when the pointer is over its side.
        const over = clientX > innerWidth * 0.52 && target.closest('.hero') && !target.closest('a,button')
        poster.style.translate = over
          ? (clientX / innerWidth - 0.5) * 14 + 'px ' + (clientY / innerHeight - 0.5) * 10 + 'px'
          : ''
      }
      cursor.style.opacity = target.closest('input,textarea,select,label,dialog') ? '0' : '1'
      cursor.style.transform = 'translate3d(' + clientX + 'px,' + clientY + 'px,0)'
      cursor.classList.toggle('over', !!target.closest('a, button, summary'))
      event = undefined
    }
    const factor = 1 - Math.exp(-dt / 58)
    for (const [node, pos] of movers) {
      const x = node === content ? tx : 0,
        y = node === content ? ty : 0
      pos.x += (x - pos.x) * factor
      pos.y += (y - pos.y) * factor
      const settled = Math.abs(x - pos.x) + Math.abs(y - pos.y) < 0.015
      if (settled && node !== content) {
        node.style.transform = ''
        movers.delete(node)
        continue
      }
      node.style.transform = pos.tilt
        ? 'perspective(1100px) rotateX(' + -pos.y + 'deg) rotateY(' + pos.x + 'deg)'
        : 'translate3d(' + pos.x + 'px,' + pos.y + 'px,0)'
      if (!settled) schedule()
    }
  }
  function move(e: PointerEvent) {
    if (e.pointerType === 'touch') return
    event = e
    schedule()
  }
  function leave() {
    if (!item && !event && cursor.style.opacity !== '1') return
    cursor.style.opacity = '0'
    item = content = null
    event = undefined
    if (poster) poster.style.translate = ''
    if (movers.size) schedule()
  }
  document.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('pointerleave', leave)
  window.addEventListener('blur', leave)
  window.addEventListener('resize', leave)
  window.addEventListener('scroll', leave, { passive: true })
  return () => {
    document.removeEventListener('pointermove', move)
    document.removeEventListener('pointerleave', leave)
    window.removeEventListener('blur', leave)
    window.removeEventListener('resize', leave)
    window.removeEventListener('scroll', leave)
    leave()
    cancelAnimationFrame(frame)
    for (const node of movers.keys()) node.style.transform = ''
    if (poster) poster.style.translate = ''
  }
}

export function animateDesktop(cursor: HTMLDivElement) {
  const stopWheel = smoothWheel()
  const stopPointer = pointerMotion(cursor)
  return () => {
    stopPointer()
    stopWheel()
  }
}
