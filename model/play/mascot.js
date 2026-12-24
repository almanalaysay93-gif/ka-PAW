// The Maltese follows the mouse, at a little distance, and runs to clicks and taps. It only listens: every click still does its normal job.
import * as T from 'three'
import { makeDog, pose } from './dog.js'

const box = document.querySelector('.maltese'), still = box?.querySelector('img')
const form = document.getElementById('req-form'), header = document.querySelector('.nav')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const HALF = 1.9, FEET = .8, TALL = 2.75 // canvas half width, room under the feet and dog height, in model units
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))

function start() {
  if (navigator.connection?.saveData) return
  const probe = document.createElement('canvas').getContext('webgl2')
  if (!probe) return
  probe.getExtension('WEBGL_lose_context')?.loseContext()

  const phone = innerWidth <= 820
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  let ratio = 2 // also on 1x screens: smooths the fur
  const scene = new T.Scene(), dog = makeDog(phone ? 12 : 18)
  scene.add(dog.root)
  scene.add(new T.HemisphereLight(0xffffff, 0xe9d3bd, 2.1))
  const sun = new T.DirectionalLight(0xfff0dc, 1.9); sun.position.set(-3, 5, 5); scene.add(sun)
  const tilt = .2, cam = new T.OrthographicCamera(-HALF, HALF, HALF * 2 - FEET, -FEET, -20, 20)
  cam.position.set(0, Math.sin(tilt), Math.cos(tilt)); cam.lookAt(0, 0, 0)

  const runner = document.createElement('div'), shadow = document.createElement('i'), canvas = renderer.domElement
  const layer = document.createElement('div')
  runner.className = 'runner'; layer.className = 'play'; layer.setAttribute('aria-hidden', 'true')
  runner.append(shadow, canvas); document.body.append(layer)

  // Page position of the feet, px per model unit, velocity, facing
  const s = { x: 0, y: 0, u: 60, vx: 0, vy: 0, yaw: .25, phase: 0, run: 0, sit: 1, bow: 0, happy: 0, look: 0, lift: 0, pet: 0 }
  let home = !!box, goal = null, on = false, broken = false, frame = 0, last = 0, t = 0, arrived = -9, side = 1, buffer = 0, slow = 0, away = 0, down = null
  let trick = null, nextTrick = 7, petUntil = -9, hearts = 0, spin = 0
  let mouse = null, chase = false, nextChase = 0, nextArrival = 0 // where the mouse is in the window; when to look at it again

  const homeSpot = () => { // only the home page has a podium
    if (!box) return null
    const b = box.getBoundingClientRect()
    return { x: b.left + scrollX + b.width * .5, y: b.top + scrollY + b.height * .925, u: b.height * .92 / TALL, home: true }
  }
  const smallU = () => (innerWidth <= 820 ? 130 : 230) / TALL
  const view = () => ({ top: scrollY + (header?.offsetHeight || 0), bottom: scrollY + innerHeight - (innerWidth <= 820 ? 78 : 0) })
  const formBusy = () => form?.contains(document.activeElement)

  // Lines of text and controls the dog must not sit on, in page coordinates
  function obstacles() {
    const list = [], push = (r, w, up = 0) => r.width && r.bottom > up && r.top - up < innerHeight && list.push([r.left + scrollX, r.top + scrollY - up, r.right + scrollX, r.bottom + scrollY - up, w])
    // Cards slide up as they appear: use the place where they will end up
    const sliding = e => { const c = e.closest('.reveal'); return c ? new DOMMatrix(getComputedStyle(c).transform).m42 : 0 }
    const range = document.createRange(), words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n; (n = words.nextNode());) {
      const e = n.parentElement
      if (!n.data.trim() || !e.closest('main,.foot') || e.closest('script,style,.sr,option')) continue
      range.selectNodeContents(n); for (const r of range.getClientRects()) push(r, 1, sliding(e))
    }
    // (the home tiles are larger than the dog, so it may stand on their empty parts)
    document.querySelectorAll('main a,main button,main input,main select,.foot a').forEach(e => push(e.getBoundingClientRect(), e.matches('.tile') ? .15 : 4, sliding(e)))
    // The step numbers are drawn by CSS, in the top right corner of each card
    document.querySelectorAll('.steps li').forEach(e => {
      const r = e.getBoundingClientRect(), c = getComputedStyle(e), size = parseFloat(getComputedStyle(e, '::before').width)
      if (size) push(new DOMRect(r.right - parseFloat(c.paddingRight) - size, r.top + parseFloat(c.paddingTop), size, size), 4, sliding(e))
    })
    if (form) push(form.getBoundingClientRect(), formBusy() ? 40 : .15)
    return list
  }
  // Would a dog at p hide words or controls? Limits: FR013. spare: px to stay inside them
  const hides = (p, blocks, spare = 0) => blocks.some(([l, top, r, b, weight]) => {
    const dx = Math.min(p.x + p.u * .62, r) - Math.max(p.x - p.u * .62, l) + spare, dy = Math.min(p.y, b) - Math.max(p.y - p.u * TALL * .95, top) + spare
    if (dx <= spare || dy <= spare) return false
    return weight === 40 || (weight === 1 ? dx > 20 && dy > .4 * (b - top) : dx * dy > .5 * (r - l) * (b - top))
  })
  // The nearest spot to (x, y) that hides nothing. If no spot in view is free: out of sight
  function settle(x, y, care = 1500, keep) { // care: how far it goes to avoid even slight touches. keep: space to leave free
    const u = smallU(), w = u * .98, h = u * TALL, v = view(), blocks = obstacles()
    if (keep) blocks.push(keep)
    const left = w + 4, right = document.documentElement.clientWidth - w - 4, high = v.top + h + 6, low = Math.max(high, v.bottom - 12)
    let best = null
    const consider = (px, py, spare) => {
      const far = Math.hypot(px - x, py - y)
      if (best && far >= best.cost || hides({ x: px, y: py, u }, blocks, spare)) return
      let cover = 0
      for (const [l, top, r, b, weight] of blocks) cover += weight * Math.max(0, Math.min(px + w, r) - Math.max(px - w, l)) * Math.max(0, Math.min(py + 6, b) - Math.max(py - h, top))
      const cost = far + cover / (w * h * 2) * care
      if (!best || cost < best.cost) best = { cost, x: px, y: py, u }
    }
    consider(clamp(x, left, right), clamp(y, high, low), 1)
    for (const gap of [12, 4]) if (gap > 4 || !best) for (let py = high; py <= low; py += gap) for (let px = left; px <= right; px += gap) consider(px, py, gap > 4 ? 1 : 0)
    return best || { x: -u * 2.5, y: clamp(y, high, low), u, hide: true }
  }

  // Tricks: a bow, a jump, a spin after its own tail
  const play = (kinds = ['bow', 'jump', 'spin', 'spin2']) => {
    const kind = kinds[Math.floor(Math.random() * kinds.length)]
    trick = { kind, from: t, long: { bow: .95, jump: .95, spin: .7, spin2: 1.25 }[kind] }
  }
  const over = e => { // is the pointer on the dog?
    if (!on || goal || away) return false
    const p = home ? homeSpot() : s, x = e.clientX + scrollX - p.x, y = p.y - e.clientY - scrollY
    return Math.abs(x) < p.u * .72 && y > -p.u * .1 && y < p.u * TALL
  }
  function pet(e) {
    petUntil = t + 2.2; trick = null; nextTrick = t + 9
    if (t - hearts > .28) {
      hearts = t
      const h = document.createElement('span'), p = home ? homeSpot() : s
      h.className = 'heart'; h.textContent = '\u2665'
      h.style.cssText = `left:${(e.clientX + scrollX - p.x).toFixed()}px;top:${(e.clientY + scrollY - p.y - 24).toFixed()}px;--dx:${(Math.random() * 50 - 25).toFixed()}px`
      h.addEventListener('animationend', () => h.remove()); runner.append(h)
    }
    wake()
  }

  function put(spot) { s.x = spot.x; s.y = spot.y; s.u = spot.u; goal = null; away = spot.hide ? 1 : 0 }
  function go(spot) {
    if (away && !goal && spot.hide) { put(spot); return } // still no free spot
    goal = spot; trick = null; petUntil = -9
    if (home) { // leave the hero: from the arch to the page-wide layer
      if (spot.home) { arrived = t; return }
      if (spot.hide) { goal = null; return } // the podium is free
      const h = homeSpot(); s.x = h.x; s.y = h.y; home = false; layer.append(runner)
    }
    wake()
  }
  // The mouse holds a treat: go near it, never on it. False: ask again later
  const SPACE = 64 // px between the dog and the mouse
  const around = (x, y) => [x - SPACE, y - SPACE, x + SPACE, y + SPACE, 40]
  const inBox = (x, y) => { const b = box?.getBoundingClientRect(); return !!b && x > b.left && x < b.right && y > b.top && y < b.bottom }
  function follow() {
    if (trick || t < petUntil) return false
    if (!mouse || formBusy() || document.querySelector('dialog[open]')) return true
    if (inBox(mouse.x, mouse.y)) { if (!home && !goal?.home) go(homeSpot()); return true }
    const x = mouse.x + scrollX, y = mouse.y + scrollY, u = smallU(), p = goal || s, moved = home || away || goal?.home
    // Close enough: stay, so that the mouse can come and pet it
    if (!moved && Math.abs(x - p.x) < u * .62 + SPACE * 2 && y > p.y - u * TALL - SPACE * 1.5 && y < p.y + SPACE * 1.5) return true
    const from = home ? homeSpot().x : s.x, spot = settle(x + (x < from ? 1 : -1) * (u * .62 + SPACE + 6), y + u * TALL * .5, 1500, around(x, y))
    if (spot.hide || !moved && Math.hypot(spot.x - p.x, spot.y - p.y) < 30) return true
    go(Object.assign(spot, { quiet: true }))
    return true
  }
  const visible = p => { const v = view(); return p.y > v.top + 20 && p.y - s.u * TALL < v.bottom - 20 }

  // Back to the hero if it is on screen, or run to a free spot in view: after scrolling away, after
  // waiting out of sight, or when the page has changed shape under the dog
  function comeAlong() {
    if (!on || home) return
    const p = goal || s, here = visible(p) && !(goal ? goal.hide : away), busy = formBusy()
    if (here && !(busy && !goal) && (p.home || !hides(p, obstacles()))) return
    const h = homeSpot(), v = view()
    if (!visible(s)) s.y = clamp(s.y, v.top - 40, v.bottom + s.u * TALL + 40)
    if (h && h.y < v.bottom && h.y - h.u * TALL > v.top - 60) go(h)
    else if (here && !busy) go(settle(p.x, p.y, 9000))
    else go(settle(s.x < innerWidth / 2 ? innerWidth * .12 : innerWidth * .88, (v.top + v.bottom) / 2 + 80, 9000))
  }

  function draw() {
    const w = HALF * 2 * s.u, bufferNow = Math.round((box && s.u > smallU() * 1.25 ? homeSpot().u : smallU() * 1.25) * HALF * 2)
    if (Math.abs(bufferNow - buffer) > 2) { buffer = bufferNow; renderer.setPixelRatio(ratio); renderer.setSize(buffer, buffer, false) }
    let x = s.x, y = s.y
    if (home) { x = box.clientWidth * .5; y = box.clientHeight * .925; s.u = homeSpot().u }
    runner.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
    runner.dataset.state = home ? 'home' : goal ? 'run' : 'sit'
    canvas.style.cssText = `width:${w}px;height:${w}px;left:${-w / 2}px;top:${-w + FEET * s.u}px`
    const hop = pose(dog, { ...s, t, tilt: .07 * Math.sin(t * .8) + .16 * s.bow, blink: t % 3.7 < .12 ? .12 : 1 })
    const long = Math.abs(Math.sin(s.yaw)) * .5 + 1.05, sw = s.u * long * 2 * (1 - hop * .22), sh = s.u * .62
    shadow.style.cssText = `width:${sw}px;height:${sh}px;left:${-sw / 2}px;top:${-sh * .55}px`
    dog.root.rotation.y = s.yaw + spin
    renderer.render(scene, cam)
  }

  function step(now) {
    frame = 0
    const raw = (now - last) / 1000, dt = clamp(raw, 0, .05); last = now; t += dt
    if (chase && t > nextChase) { nextChase = t + .15; chase = !follow() }
    // (raw can be negative: a frame's timestamp may predate a slow first draw)
    // Too slow for this device: draw fewer pixels
    if (raw < .3) slow = raw > .034 ? slow + 1 : Math.max(0, slow - 1)
    if (slow > 25 && ratio > .75) { ratio = Math.max(.75, ratio * .7); buffer = 0; slow = 0 }

    let speed = 0, face = home ? .22 : side * .3
    if (goal && !home) {
      if (goal.home) Object.assign(goal, homeSpot())
      const dx = goal.x - s.x, dy = goal.y - s.y, d = Math.hypot(dx, dy), top = clamp(d * 2.2, s.u * 5, s.u * 17)
      s.vx = damp(s.vx, dx / (d || 1) * top, 7, dt); s.vy = damp(s.vy, dy / (d || 1) * top, 7, dt)
      speed = Math.hypot(s.vx, s.vy)
      s.u = damp(s.u, goal.u, 3.5, dt)
      if (d < Math.max(5, speed * dt * 1.2)) {
        s.x = goal.x; s.y = goal.y; s.vx = s.vy = 0; s.u = goal.u; arrived = t; side = dx < 0 ? -1 : 1; away = goal.hide ? 1 : 0
        if (goal.home) { home = true; box.append(runner) }
        const quiet = goal.quiet && t < nextArrival // no trick at every stop while the mouse wanders
        goal = null; nextTrick = t + 7
        if (!away && !quiet) { play(); nextArrival = t + 5 }
      } else { s.x += s.vx * dt; s.y += s.vy * dt; face = Math.atan2(s.vx, s.vy * .75) }
    }
    const since = t - arrived, petted = t < petUntil
    if (petted) face = 0
    // Left alone for a while: another trick, but not while someone fills in the form
    if (!goal && !trick && !petted && t > nextTrick) { nextTrick = t + 6 + Math.random() * 5; if (!formBusy()) play(home ? ['jump', 'spin'] : undefined) }
    let p = 0
    if (trick) { p = (t - trick.from) / trick.long; if (p >= 1) trick = null }
    const turning = trick?.kind.startsWith('spin')
    spin = turning ? (p * p * (3 - 2 * p)) * Math.PI * 2 * (trick.kind === 'spin2' ? 2 : 1) * side : 0
    s.lift = trick?.kind === 'jump' ? Math.abs(Math.sin(p * Math.PI * 2)) * .42 : 0
    s.pet = damp(s.pet, petted ? 1 : 0, 9, dt)
    s.yaw += Math.atan2(Math.sin(face - s.yaw), Math.cos(face - s.yaw)) * (1 - Math.exp(-11 * dt))
    s.run = damp(s.run, goal ? clamp(speed / (s.u * 6), .35, 1) : turning ? .5 : 0, 12, dt)
    s.phase += dt * clamp(speed / s.u * 1.05, 4, 10.5)
    s.bow = damp(s.bow, trick?.kind === 'bow' ? 1 : 0, 10, dt)
    s.happy = damp(s.happy, trick || since < 2.6 ? 1 : 0, 5, dt)
    s.sit = damp(s.sit, !goal && !trick ? 1 : 0, 8, dt)
    s.look = damp(s.look, goal ? 0 : since < 1.2 ? 0 : petted ? 0 : mouse ? clamp((mouse.x - (home ? homeSpot().x : s.x) + scrollX) / 500, -.6, .6) : .45 * Math.sin(t * .7) * Math.sin(t * .23 + 1), 5, dt)
    draw()
    if (on && (goal || (!away && !document.hidden && (home ? visible(homeSpot()) : visible(s))))) wake()
  }
  function wake() {
    if (frame || !on || document.hidden) return
    if (performance.now() - last > 100) last = performance.now()
    frame = requestAnimationFrame(safe)
  }
  // At most 60 draws a second on any screen, evenly spread
  let due = 0
  const safe = now => {
    if (now < due - 3) { frame = requestAnimationFrame(safe); return }
    due = (now - due > 17 ? now : due) + 1000 / 60
    try { step(now) } catch (e) { fail(e) }
  }

  function show() {
    if (broken) return
    on = !reduce.matches
    if (still) still.hidden = on
    if (!on) document.documentElement.classList.remove('treat', 'can-pet')
    if (on) {
      home = !!box; goal = null; away = 0; s.sit = 1; s.run = s.bow = 0; s.yaw = .22; (box || layer).append(runner)
      if (!box) { // other pages: run in from the left
        const v = view(), spot = settle(innerWidth * .85, v.top + (v.bottom - v.top) * .8, 9000)
        put(spot)
        if (!away) { s.x = -spot.u * 2; s.sit = 0; goal = spot }
      }
      draw(); wake()
    }
    else { cancelAnimationFrame(frame); frame = 0; runner.remove() }
  }
  function fail() {
    broken = true; on = false; cancelAnimationFrame(frame)
    runner.remove(); layer.remove(); if (still) still.hidden = false
    document.documentElement.classList.remove('treat', 'can-pet')
  }
  canvas.addEventListener('webglcontextlost', fail)
  reduce.addEventListener('change', show)



  // pointerup instead of click: iPhones send no click for taps on plain page areas
  addEventListener('pointerdown', e => { down = e.isPrimary && !e.button ? [e.clientX, e.clientY] : null }, { passive: true })
  addEventListener('pointermove', e => {
    if (on && e.pointerType === 'mouse') { mouse = { x: e.clientX, y: e.clientY }; chase = true; document.documentElement.classList.add('treat'); wake() }
    const hit = over(e)
    document.documentElement.classList.toggle('can-pet', hit && !e.target.closest?.('a,button,input,select,label'))
    if (hit && e.buttons) pet(e) // stroking
  }, { passive: true })
  // The mouse left the window: back to the podium if it is in view
  document.documentElement.addEventListener('mouseleave', () => { mouse = null; chase = false; const h = homeSpot(); if (on && !home && h && visible(h) && !formBusy()) go(h) })
  // Stroking must not drag a picture or select text
  addEventListener('mousedown', e => { if (over(e) && !e.target.closest?.('a,button,input,select,label')) e.preventDefault() })
  addEventListener('pointercancel', () => { down = null }, { passive: true })
  addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return
    down = null
    if (!on) return
    // A click on the dog is a pat; a link or field under it still wins
    if (over(e) && !e.target.closest?.('a,button,input,select,label')) { pet(e); return }
    const h = homeSpot(), x = e.clientX + scrollX, y = e.clientY + scrollY
    try {
      if (inBox(e.clientX, e.clientY)) go(h)
      else if (e.pointerType !== 'mouse') go(settle(x, y + smallU() * .4))
      else go(settle(x + (x < (home ? h.x : s.x) ? 1 : -1) * (smallU() * .62 + SPACE + 6), y + smallU() * TALL * .5, 1500, around(x, y)))
    } catch (err) { fail(err) }
  }, { passive: true })

  let timer
  const later = () => { wake(); clearTimeout(timer); timer = setTimeout(() => {
    comeAlong()
  }, 260) }
  const reshaped = () => { later() } // the page changed shape
  addEventListener('scroll', () => { chase = !!mouse; later() }, { passive: true })
  addEventListener('resize', () => { if (!home && !goal && !away) s.x = clamp(s.x, 40, innerWidth - 40); reshaped() })
  if (window.ResizeObserver) new ResizeObserver(reshaped).observe(document.body) // text added or removed, such as the form's message
  document.addEventListener('visibilitychange', wake)
  form?.addEventListener('focusin', () => { if (on && !home) setTimeout(() => go(settle(s.x, s.y)), 60) })
  form?.addEventListener('focusout', () => setTimeout(() => { if (!formBusy()) comeAlong() }, 200))
  show()
}
const begin = () => { try { start() } catch (e) { still && (still.hidden = false) } }
document.readyState === 'complete' ? begin() : addEventListener('load', begin)
