import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { buildHeadset } from './headset'

function batch(source: T.Group) {
  const result = new T.Group(),
    groups = new Map<T.Material, T.BufferGeometry[]>()
  source.updateMatrixWorld()
  source.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const g: T.BufferGeometry = obj.geometry
    g.applyMatrix4(obj.matrixWorld)
    g.deleteAttribute('uv')
    if (!groups.has(obj.material)) groups.set(obj.material, [])
    groups.get(obj.material)!.push(g)
  })
  for (const [material, list] of groups) {
    result.add(new T.Mesh(mergeGeometries(list), material))
    list.forEach((g) => g.dispose())
  }
  return result
}
function spriteMap() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  ;[
    [0, 1],
    [0.06, 0.91],
    [0.16, 0.38],
    [0.38, 0.12],
    [1, 0],
  ].forEach(([x, a]) => g.addColorStop(x, 'rgba(255,255,255,' + a + ')'))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
export function startScene(el: HTMLDivElement, context: WebGL2RenderingContext, fallback: () => void) {
  const canvas = context.canvas as HTMLCanvasElement
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  renderer.setClearColor(0, 0)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.1, 60)
  camera.position.set(0, 0, 9.15)
  const model = batch(buildHeadset())
  const reflections = model.children.flatMap((part) =>
    part instanceof T.Mesh && part.material instanceof T.ShaderMaterial
      ? [part.material.uniforms.ripple]
      : [],
  )
  scene.add(model)
  const routes = new T.Group(),
    glow = spriteMap()
  scene.add(routes)
  const tracks: { dot: T.Group; curve: T.CatmullRomCurve3; speed: number; phase: number }[] = []
  function flare(parent: T.Object3D, size: number, x: number, y: number, z: number, opacity: number) {
    const spr = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        blending: T.AdditiveBlending,
        color: 0x008aff,
        opacity,
        transparent: true,
        depthWrite: false,
      }),
    )
    spr.position.set(x, y, z)
    spr.scale.setScalar(size)
    parent.add(spr)
  }
  flare(model, 1.9, 1.8, -0.58, 0, 0.64)
  flare(model, 0.6, 0.48, -1.54, 2.04, 0.88)
  for (const [i, angle] of [-0.37, 0.23].entries()) {
    const pts = []
    for (let j = 0; j < 144; j++) {
      const a = (j * Math.PI) / 72
      const x = (i ? 2.74 : 2.61) * Math.cos(a),
        y = (i ? 0.74 : 0.88) * Math.sin(a)
      pts.push(
        new T.Vector3(
          x * Math.cos(angle) + y * Math.sin(angle),
          y * Math.cos(angle) - x * Math.sin(angle) - 0.12,
          2.61 * Math.sin(a),
        ),
      )
    }
    const curve = new T.CatmullRomCurve3(pts, true)
    const path = new T.Mesh(
      new T.TubeGeometry(curve, 192, 0.004, 4, true),
      new T.MeshBasicMaterial({
        color: i ? 0x178cff : 0x3cddff,
        transparent: true,
        opacity: i ? 0.29 : 0.53,
        depthWrite: false,
      }),
    )
    routes.add(path)
    for (const phase of i ? [0.49, 0.93] : [0.585, 0.065, 0.38]) {
      const dot = new T.Group()
      dot.add(new T.Mesh(new T.SphereGeometry(0.029, 16, 12), new T.MeshBasicMaterial({ color: 0xceffff })))
      flare(dot, 0.44, 0, 0, 0, 1)
      tracks.push({ dot, curve, speed: i ? -0.042 : 0.052, phase })
      routes.add(dot)
    }
  }
  const space = new T.BufferGeometry(),
    points = []
  let seed = 312
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < (innerWidth < 760 ? 300 : 1050); i++)
    points.push(10 * rand() - 5, 6 * rand() - 3, 1 - 4 * rand())
  space.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const particles = new T.Points(
    space,
    new T.PointsMaterial({
      color: 0x449dff,
      opacity: 0.65,
      transparent: true,
      size: 0.014,
      depthWrite: false,
    }),
  )
  scene.add(particles)
  let needsResize = true,
    quality = 1
  function resize() {
    const w = el.clientWidth,
      h = el.clientHeight
    if (!w || !h) return
    // Budget actual pixels, including on very wide and high-density displays.
    const budget = innerWidth < 981 ? 550_000 : 1_350_000
    const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(budget / (w * h))) * quality
    renderer.setDrawingBufferSize(w, h, ratio)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    needsResize = false
  }
  // Resizing the drawing buffer clears it. Always do that in the next render,
  // never in a ResizeObserver while scrolling, paused or in a background tab.
  const observer = new ResizeObserver(() => {
    needsResize = true
  })
  observer.observe(el)
  let x = 0,
    y = 0,
    targetX = 0,
    targetY = 0,
    t = 0,
    last = 0,
    frame = 0,
    running = true,
    activeUntil = 0,
    sampleCount = 0,
    lateFrames = 0,
    veryLateFrames = 0,
    progress = Math.min(1, Math.max(0, scrollY / innerHeight)),
    targetProgress = progress,
    turn = 1,
    ripple = 0,
    targetRipple = 0
  const pointer = (e: PointerEvent) => {
    if (!running || e.pointerType === 'touch') return
    targetX = (e.clientX / innerWidth - 0.58) * 0.68
    targetY = (e.clientY / innerHeight - 0.5) * 0.48
    activeUntil = performance.now() + 640
    if (e.clientX > innerWidth * 0.55)
      targetRipple = Math.min(0.032, Math.hypot(e.movementX, e.movementY) * 0.002)
  }
  function spin() {
    if (turn < 1) return
    turn = 0
    activeUntil = performance.now() + 1800
  }
  function draw(now: number) {
    if (!running) return
    // The slow ambient drift only needs 30 fps. Use up to 60 for interaction.
    const active = now < activeUntil
    const elapsed = now - last
    if (last && elapsed < (active ? 15 : 31)) {
      frame = requestAnimationFrame(draw)
      return
    }
    // Ignore isolated hiccups. Persistent slow presentation first lowers DPR,
    // then hands off to the matching image if the device still struggles.
    if (last) {
      if (elapsed > (active ? 30 : 49)) lateFrames++
      if (elapsed > 49) veryLateFrames++
      if (++sampleCount >= 24) {
        if (quality < 1 && veryLateFrames >= 14) return fallback()
        if (lateFrames >= 14) {
          if (quality === 1) {
            quality = 0.75
            needsResize = true
          }
        }
        sampleCount = lateFrames = veryLateFrames = 0
      }
    }
    if (needsResize) resize()
    const dt = last ? Math.min(0.05, elapsed / 1000) : 0
    t += dt
    last = now
    const ease = 1 - Math.exp(-4 * dt)
    x += (targetX - x) * ease
    y += (targetY - y) * ease
    ripple += (targetRipple - ripple) * (1 - Math.exp(-12 * dt))
    targetRipple *= Math.exp(-7 * dt)
    for (const uniform of reflections) uniform.value = ripple
    progress += (targetProgress - progress) * (1 - Math.exp(-7 * dt))
    // Pull the camera back as the microphone swings toward the viewer.
    turn = Math.min(1, turn + dt / 1.7)
    const orbit = turn * turn * (3 - 2 * turn)
    const lift = Math.sin(Math.PI * orbit)
    model.rotation.set(
      0.12 + y + Math.sin(t * 0.58) * 0.065 - lift * 0.18,
      -0.935 + x + 0.16 * Math.sin(t * 0.56) + progress * 0.57 + Math.PI * 2 * orbit,
      -0.24 + 0.042 * Math.sin(t * 0.72) - progress * 0.26 + lift * 0.31,
      'YXZ',
    )
    model.position.set(0.05, 0.08 + 0.064 * Math.sin(0.87 * t) + progress * 0.38, 0)
    routes.rotation.set(0.08 + y * 0.7, x * 0.7, 0.1 * Math.sin(t * 0.6) + progress * 0.51 - lift * 0.4)
    for (const { dot, curve, speed, phase } of tracks)
      curve.getPointAt((((phase + t * speed) % 1) + 1) % 1, dot.position)
    particles.rotation.z = t * 0.006
    camera.position.z = 9.15 + progress * 1.45 + lift * 1.55
    renderer.render(scene, camera)
    frame = requestAnimationFrame(draw)
  }
  function setRunning(next: boolean) {
    if (next === running) return
    running = next
    cancelAnimationFrame(frame)
    if (running) {
      last = 0
      targetProgress = Math.min(1, Math.max(0, scrollY / innerHeight))
      activeUntil = performance.now() + 440
      frame = requestAnimationFrame(draw)
    }
  }
  function dispose() {
    running = false
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('pointermove', pointer)
    scene.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
    glow.dispose()
    renderer.dispose()
    canvas.remove()
  }
  try {
    draw(performance.now())
    if (context.isContextLost() || !canvas.width || !canvas.height) throw new Error('No WebGL frame')
    // Keep the poster visible until the first real frame has been drawn.
    el.appendChild(canvas)
    window.addEventListener('pointermove', pointer, { passive: true })
    return { setRunning, dispose, spin }
  } catch (error) {
    dispose()
    throw error
  }
}
