// Two traveling waves share a displacement field. Sample pointer attraction and
// the expanding tap impulse once per column, then weave both ribbons through it.
export function voiceWave(canvas: HTMLCanvasElement, hero: HTMLElement) {
  const pen = canvas.getContext('2d')
  if (!pen) return
  let bounds: DOMRect | undefined
  let time = 0, last = 0, frame = 0
  let targetX = 0.5, targetY = 0, x = targetX, y = targetY
  let tapX = 0, tapTime = -2
  const columns = 96
  const offset = new Float32Array(columns + 1)
  const resize = new ResizeObserver(() => { bounds = undefined })
  resize.observe(canvas)

  function reset() {
    targetY = 0
  }
  function move(e: PointerEvent) {
    if (e.pointerType === 'touch' || !frame || !bounds) return
    if (e.target instanceof Element && e.target.closest('a,button')) return reset()
    const u = (e.clientX - bounds.left) / bounds.width
    if (u < 0 || u > 1) return reset()
    targetX = u
    targetY = Math.max(-0.24, Math.min(0.24, (e.clientY - bounds.top) / bounds.height - 0.5))
  }
  function tap(e: MouseEvent) {
    if (!frame || !bounds || (e.target instanceof Element && e.target.closest('a,button'))) return
    const u = (e.clientX - bounds.left) / bounds.width
    if (u < 0 || u > 1 || e.clientY < bounds.top || e.clientY > bounds.bottom) return
    tapX = u
    tapTime = time
  }

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw)
    const age = time - tapTime
    const active = Math.abs(y - targetY) > 0.005 || Math.abs(x - targetX) > 0.01 || age < 1.4
    if (last && now - last < (active ? 15 : 31)) return
    if (!bounds) {
      bounds = canvas.getBoundingClientRect()
      // The scroll transform changes the hit rectangle, not the texture size.
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      if (!width || !height) {
        bounds = undefined
        return
      }
      const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(720000 / (width * height)))
      if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio)
      if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio)
      pen.setTransform(canvas.width / bounds.width, 0, 0, canvas.height / bounds.height, 0, 0)
    }
    const dt = last ? Math.min(0.06, (now - last) / 1000) : 0
    last = now
    time += dt
    const follow = 1 - Math.exp(-8 * dt)
    x += (targetX - x) * follow
    y += (targetY - y) * follow
    const { width, height } = bounds
    pen.clearRect(0, 0, width, height)
    for (let i = 0; i <= columns; i++) {
      const u = i / columns
      const front = Math.abs(u - tapX) - age * 0.72
      const echo = age < 1.4 ? Math.cos(front * 38) * Math.exp(-115 * front * front - age * 1.6) : 0
      offset[i] = y * Math.exp(-24 * (u - x) ** 2) + echo * 0.19
    }
    const compact = width < 620
    for (const secondary of [false, true]) {
      const layers = (secondary ? 4 : 8) - (compact ? 2 : 0)
      const phase = secondary ? -time * 0.91 + 4.2 : time * 1.18
      const color = secondary ? '#ffefdc' : '#ff9223'
      const pulse = (time * (secondary ? 0.14 : 0.19) + (secondary ? 0.78 : 0.24)) % 1
      const column = Math.floor(pulse * columns)
      pen.strokeStyle = color
      for (let j = -layers; j <= layers; j++) {
        const strand = j / layers
        let pulseY = 0
        pen.beginPath()
        for (let i = 0; i <= columns; i++) {
          const u = i / columns
          const bend = Math.sin(9 * u - phase + strand * 0.95)
          const twist = Math.cos(14 * u + phase * 0.72 - strand * 0.85)
          const v = 0.54 + (0.5 - u) * 0.19 + offset[i] +
            (bend * 0.155 + twist * 0.085) * (secondary ? 0.74 : 1)
          pen.lineTo(u * width, v * height)
          if (!j && i === column) pulseY = v * height
          if (!j && i === column + 1) pulseY += (v * height - pulseY) * (pulse * columns - column)
        }
        pen.globalAlpha = j ? (secondary ? 0.12 : 0.22) : (secondary ? 0.58 : 0.87)
        pen.lineWidth = j ? 0.8 : 1.35
        pen.stroke()
        if (!j) {
          const px = pulse * width
          const glow = pen.createRadialGradient(px, pulseY, 0, px, pulseY, 20)
          glow.addColorStop(0, 'white')
          glow.addColorStop(0.13, color)
          glow.addColorStop(1, color + '00')
          pen.fillStyle = glow
          pen.fillRect(px - 20, pulseY - 20, 40, 40)
        }
      }
    }
    if (!canvas.hasAttribute('data-ready')) canvas.setAttribute('data-ready', '')
  }
  function setRunning(run: boolean) {
    if (run === !!frame) return
    if (run) {
      bounds = undefined
      last = 0
      frame = requestAnimationFrame(draw)
    } else {
      cancelAnimationFrame(frame)
      frame = 0
      reset()
    }
  }
  hero.addEventListener('pointermove', move, { passive: true })
  hero.addEventListener('pointerleave', reset)
  hero.addEventListener('click', tap)
  return {
    setRunning,
    dispose() {
      setRunning(false)
      resize.disconnect()
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerleave', reset)
      hero.removeEventListener('click', tap)
    },
  }
}
