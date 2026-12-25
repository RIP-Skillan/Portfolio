// Cross-sections of a trefoil curve project to ellipses. Cache the centre and
// unit tangent of each ring, so the drag handler only needs a rotation matrix.
const { sin, cos, PI, hypot, abs, min, max, atan2 } = Math
const count = 288
const loop = 1.12
const rings = Array.from({ length: count }, (_, i) => {
  const t = 2 * PI * i / count
  const dx = loop * cos(t) + 4 * cos(2 * t)
  const dy = -loop * sin(t) + 4 * sin(2 * t)
  const dz = -3.96 * cos(3 * t)
  const len = hypot(dx, dy, dz)
  return {
    x: loop * sin(t) + 2 * sin(2*t), y: loop * cos(t) - 2 * cos(2*t), z: -1.32 * sin(3*t),
    dx: dx/len, dy: dy/len, dz: dz/len,
    left: 0, top: 0, depth: 0, angle: 0, tilt: 0,
  }
})

export function mountKnot(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const stage = canvas.parentElement!
  stage.hidden = false
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const startYaw = 0.05, startPitch = -0.06
  let yaw = startYaw, pitch = startPitch
  let angleX = yaw + (motion.matches ? 0 : 0.38), angleY = pitch
  let lookX = 0, lookY = 0
  let onScreen = false, frame = 0
  const radius = 39
  // Reuse the same lighting in each ring's local coordinates.
  const light = ctx.createLinearGradient(-20, -40, 20, 40)
  light.addColorStop(0, '#ff7237')
  light.addColorStop(.19, '#ff9858')
  light.addColorStop(.46, '#ff4b0b')
  light.addColorStop(.76, '#c92800')
  light.addColorStop(1, '#761100')

  function paint(g: CanvasRenderingContext2D) {
    const u = cos(angleX), v = sin(angleX), a = cos(angleY), b = sin(angleY)
    const c = cos(.34), s = sin(.34)
    let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity
    for (const p of rings) {
      const x = u*p.x - v*p.z, y = a*p.y - b*(v*p.x + u*p.z)
      const tx = u*p.dx - v*p.dz, ty = a*p.dy - b*(v*p.dx + u*p.dz)
      p.left = 58 * (c*x - s*y)
      p.top = 48 * (s*x + c*y)
      p.depth = b*p.y + a*(v*p.x + u*p.z)
      p.angle = atan2(s*tx + c*ty, c*tx - s*ty)
      // Give the ribs enough thickness to touch even when seen edge-on.
      const tz = b*p.dy + a*(v*p.dx + u*p.dz)
      p.tilt = Math.sqrt(tz*tz + .018)
      x1 = min(x1,p.left); x2 = max(x2,p.left)
      y1 = min(y1,p.top); y2 = max(y2,p.top)
    }
    rings.sort((p,q) => p.depth-q.depth)
    const centerX = 250 - (x1+x2)/2, centerY = 205 - (y1+y2)/2
    const scale = canvas.width / 500
    g.resetTransform()
    g.clearRect(0, 0, canvas.width, canvas.height)
    g.fillStyle = light
    g.lineWidth = 1.1
    g.strokeStyle = '#5b160b99'
    for (const p of rings) {
      // Slide the light up on distant rings so the front loops cast a shadow.
      const shade = min(26, max(-4, 6 - 10*p.depth))
      g.setTransform(scale, 0, 0, scale, (centerX+p.left)*scale, (centerY+p.top-shade)*scale)
      g.beginPath()
      g.ellipse(0, shade, p.tilt*radius, radius, p.angle, 0, 2*PI)
      g.fill()
      g.stroke()
    }
  }

  let lastTime = 0
  const tick = (now: number) => {
    frame = 0
    if (!onScreen || document.hidden) return
    const delta = lastTime ? min(50, now-lastTime) : 16
    const alpha = motion.matches ? 1 : 1-Math.exp(-delta/(drag ? 32 : 90))
    const x = yaw+lookX, y = pitch+lookY
    angleX += (x-angleX)*alpha
    angleY += (y-angleY)*alpha
    paint(ctx)
    lastTime = now
    if (abs(x-angleX)+abs(y-angleY) > .0009) requestDraw()
    else lastTime = 0
  }
  function requestDraw() {
    if (onScreen && !frame && !document.hidden) frame = requestAnimationFrame(tick)
  }
  let drag: { id: number, x: number, y: number, yaw: number, pitch: number } | undefined
  canvas.addEventListener('pointerdown', e => {
    if (drag || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    yaw += lookX; pitch += lookY
    lookX = lookY = 0
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch }
  })
  canvas.addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) {
      yaw = drag.yaw + (e.clientX-drag.x)*5 / canvas.clientWidth
      pitch = drag.pitch + (e.clientY-drag.y)*5 / canvas.clientWidth
    } else if (!drag && !motion.matches && e.pointerType === 'mouse') {
      lookX = (e.offsetX / canvas.clientWidth - .5)*.55
      lookY = (e.offsetY / canvas.clientHeight - .5)*.45
    } else return
    requestDraw()
  })
  canvas.addEventListener('pointerleave', () => {
    if (lookX || lookY) { lookX = lookY = 0; requestDraw() }
  })
  canvas.addEventListener('lostpointercapture', () => { drag = undefined })
  canvas.addEventListener('keydown', e => {
    switch (e.key) {
      case 'ArrowLeft': yaw -= .28; break
      case 'ArrowRight': yaw += .28; break
      case 'ArrowUp': pitch -= .28; break
      case 'ArrowDown': pitch += .28; break
      case 'Home': yaw = startYaw; pitch = startPitch; break
      default: return
    }
    e.preventDefault()
    lookX = lookY = 0
    requestDraw()
  })
  new ResizeObserver(() => {
    // Supersample thin lines on low-DPI screens and cap the pixel count on phones.
    const width = min(1100, Math.round(canvas.clientWidth*2))
    canvas.width = width
    canvas.height = Math.round(width*.82)
    requestDraw()
  }).observe(canvas)
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    requestDraw()
  }).observe(canvas)
  document.addEventListener('visibilitychange', requestDraw)
}
