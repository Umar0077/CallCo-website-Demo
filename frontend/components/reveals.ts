// Observe once, before content enters the viewport. Never hide an item that
// is already readable, or replay the reveal when scrolling back up.
export function revealSections() {
  const animations = new Set<Animation>()
  const counters = new Map<Element, { frame: number; text: string }>()
  function count(el: Element) {
    const text = el.textContent ?? ''
    const value = Number(text)
    if (!Number.isFinite(value)) return
    const start = performance.now()
    const state = { frame: 0, text }
    counters.set(el, state)
    function tick(now: number) {
      const progress = Math.min(1, (now - start) / 850)
      el.textContent = String(Math.round(value * (1 - (1 - progress) ** 3)))
      if (progress < 1) state.frame = requestAnimationFrame(tick)
      else counters.delete(el)
    }
    state.frame = requestAnimationFrame(tick)
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting) continue
        observer.unobserve(target)
        if (target.hasAttribute('data-counter')) {
          count(target)
          continue
        }
        if (boundingClientRect.top < innerHeight * 0.84 || target.matches(':focus-within')) continue
        if (target.getAttribute('data-reveal') === 'sequence') {
          // Leave the link hit area stationary while the copy settles above it.
          Array.from(target.children).forEach((child, index) => {
            const enter = child.animate(
              [
                { opacity: 0.72, transform: child.matches('a') ? 'none' : 'translateY(10px)' },
                { opacity: 1, transform: 'none' },
              ],
              { duration: 260, delay: Math.min(index, 3) * 22, fill: 'backwards', easing: 'cubic-bezier(.2,.75,.25,1)' },
            )
            animations.add(enter)
            enter.onfinish = () => animations.delete(enter)
          })
          continue
        }
        const photo = target.hasAttribute('data-photo')
        const tile = target.hasAttribute('data-stagger')
        const art = target.classList.contains('service-visual')
        // Stagger only cards that share a row. On phones each enters on its own.
        const delay = tile && innerWidth > 760 ? Number(target.getAttribute('data-stagger')) * 30 : 0
        const animation = target.animate(
          [
            {
              opacity: photo ? 0.72 : 0.55,
              transform: art || tile ? 'translate3d(0,10px,0) scale(.972)' : 'translate3d(0,10px,0)',
            },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: art || tile ? 280 : photo ? 250 : 220,
            delay,
            fill: 'backwards',
            easing: 'cubic-bezier(.2,.75,.25,1)',
          },
        )
        animations.add(animation)
        animation.onfinish = () => animations.delete(animation)
      }
    },
    { rootMargin: '0px 0px 36px' },
  )
  document
    .querySelectorAll('[data-reveal],[data-photo],[data-counter]')
    .forEach((el) => observer.observe(el))
  return () => {
    observer.disconnect()
    animations.forEach((a) => a.cancel())
    for (const [el, state] of counters) {
      cancelAnimationFrame(state.frame)
      el.textContent = state.text
    }
  }
}
