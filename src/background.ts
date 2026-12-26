type Dot = { x: number, y: number, radius: number }

// Cache the curves at each viewport size. Pointer movement only changes their projection.
function ribbon(width: number, height: number, near: boolean) {
  const dots: Dot[] = []
  const spacing = Math.max(near ? 16 : 12, width / 145)
  const rows = near ? 22 : 28
  for (let row = 0; row < rows; row++) {
    const t = row / (rows - 1)
    const radius = (.4 + .7*Math.sin(Math.PI*t)) * (near ? 1.35 : .85)
    const drift = (near ? 1 : -1) * t * t * Math.min(90, width * .12)
    for (let x = -160 + drift; x <= width + 80; x += spacing) {
      const u = x / width
      const y = near
        ? .42 + .36*t + .17*Math.sin(5*u + 1.6*t - .6)
        : .15 + .35*t + .15*Math.sin(6*u - 1.7*t + 2.9)
      dots.push({ x, y: y*height, radius })
    }
  }
  return dots
}

export function mountBackground(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let width = 0, height = 0
  let far: Dot[] = [], near: Dot[] = []
  let dark = false, frame = 0
  let x = 0, y = 0, strength = 0
  let targetX = 0, targetY = 0, targetStrength = 0

  const drawLayer = (dots: Dot[], depth: number, color: string) => {
    const offsetX = -x * depth
    const offsetY = -y * depth
    const pointerX = (x + 1) * width / 2
    const pointerY = (y + 1) * height / 2
    const reachSquared = Math.min(230, width * .38) ** 2
    ctx.beginPath()
    for (const dot of dots) {
      const dx = dot.x + offsetX - pointerX
      const dy = dot.y + offsetY - pointerY
      const proximity = Math.max(0, 1 - (dx*dx + dy*dy) / reachSquared)
      const lift = strength * proximity * proximity
      const cx = dot.x + offsetX + dx * lift * .45
      const cy = dot.y + offsetY + (dy * .45 - depth) * lift
      const radius = dot.radius * (1 + lift)
      ctx.moveTo(cx + radius, cy)
      ctx.arc(cx, cy, radius, 0, 2*Math.PI)
    }
    ctx.fillStyle = color
    ctx.fill()
  }

  const paint = () => {
    if (!width || !height || document.hidden) return
    ctx.clearRect(0, 0, width, height)
    drawLayer(far, 15, dark ? '#ffffff29' : '#6087bf38')
    drawLayer(near, 48, dark ? '#ffffff3d' : '#fa824734')
  }

  let lastFrame = 0
  function animate(now: number) {
    const elapsed = lastFrame ? now - lastFrame : 16
    const ease = 1 - Math.exp(-elapsed / 85)
    lastFrame = now
    const dx = targetX - x, dy = targetY - y
    const ds = targetStrength - strength
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(ds) < .001) {
      x = targetX
      y = targetY
      strength = targetStrength
      frame = lastFrame = 0
    } else {
      x += dx * ease
      y += dy * ease
      strength += ds * ease
      frame = requestAnimationFrame(animate)
    }
    paint()
  }

  function move(event?: PointerEvent) {
    if (reduced.matches || document.hidden || !width || !height) return
    targetX = event ? 2*event.clientX / width - 1 : 0
    targetY = event ? 2*event.clientY / height - 1 : 0
    targetStrength = event ? 1 : 0
    if (!frame) frame = requestAnimationFrame(animate)
  }

  function reset() {
    cancelAnimationFrame(frame)
    frame = lastFrame = 0
    x = y = strength = 0
    paint()
  }

  new ResizeObserver(([entry]) => {
    width = entry.contentRect.width
    height = entry.contentRect.height
    if (!width || !height) return
    const scale = Math.min(devicePixelRatio, 1.5)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    far = ribbon(width, height, false)
    near = ribbon(width, height, true)
    paint()
  }).observe(canvas)
  window.addEventListener('pointermove', move, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => move())
  window.addEventListener('blur', () => move())
  reduced.addEventListener('change', () => {
    if (reduced.matches) reset()
  })
  document.addEventListener('visibilitychange', reset)
  return (isDark: boolean) => {
    dark = isDark
    paint()
  }
}
