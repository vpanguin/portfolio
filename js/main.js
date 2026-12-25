/* Portfolio: sidebar + envelope intro.
   The page in index.html works by itself. The intro sits on top of it, plays once, then deletes itself. */

const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]
const root = document.documentElement
const page = $('#page')
const sidebar = $('#sidebar')

/* ===== sidebar: hover, keyboard and tap ===== */

let sidebarReady = !root.classList.contains('intro-on')
const toggle = $('#sidebar-toggle')

function openSidebar(open) {
  if (!sidebarReady) return
  sidebar.classList.toggle('open', open)
  toggle.setAttribute('aria-expanded', open)
}
sidebar.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') openSidebar(true) })
sidebar.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') openSidebar(false) })
sidebar.addEventListener('focusout', (e) => { if (e.relatedTarget && !sidebar.contains(e.relatedTarget)) openSidebar(false) })
toggle.addEventListener('click', () => openSidebar(true))
// after tapping an entry on a phone, get out of the way of the section it jumps to
$('.toc', sidebar).addEventListener('click', (e) => {
  if (e.target.closest('a') && !matchMedia('(hover: hover)').matches) openSidebar(false)
})
document.addEventListener('pointerdown', (e) => { if (!sidebar.contains(e.target)) openSidebar(false) })
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openSidebar(false) })

/* ===== envelope intro ===== */

// All the timing you might want to tweak, in seconds
const TIMING = {
  pause: 0.5,         // rest after the envelope has emptied
  morph: 1.3,         // envelope layout -> page layout
  circles: 0.55,      // when circles start, counted from the start of the morph
  circleFloat: 1.1,   // how long each circle takes
  circleStagger: 0.06,
}

/* The Figma keyframes. start/peak are offsets from where the piece lands (in Figma pixels),
   at = [leaves, reaches peak, starts falling, lands]. rest and spin are degrees. */
const PIECES = [
  { id: 'paper',  at: [0.3, 1.1, 1.3, 2.2],    start: [3.1, 50.5],      peak: [-22.2, -352.7],  rest: 3.6,   spin: -97.2 },
  { id: 'coral',  at: [0.38, 1.18, 1.38, 2.28], start: [-310.8, 133.7],  peak: [-290.2, -175.2], rest: 7.1,   spin: -100.7 },
  { id: 'photo',  at: [0.42, 1.22, 1.42, 2.32], start: [177.4, 273.7],   peak: [137.6, -199.7],  rest: -13.8, spin: 50 },
  { id: 'stamp',  at: [0.44, 1.24, 1.44, 2.34], start: [275, 88],        peak: [245, -342],      rest: 11,    spin: -50 },
  { id: 'flower', at: [0.46, 1.26, 1.46, 2.36], start: [542.1, 347.4],   peak: [165.2, -69.7],   rest: -8,    spin: 150 },
  { id: 'lilac',  at: [0.48, 1.28, 1.5, 2.4],   start: [-417.9, 223.5],  peak: [-216, -230.1],   rest: 10,    spin: -160 },
]
const COVER_HIDES = 1.3
const LANDED = 2.4

const REST = Object.fromEntries(PIECES.map((p) => [p.id, p.rest]))

if (root.classList.contains('intro-on')) {
  if (window.gsap && window.CustomEase) startIntro()
  else endIntro()
} else {
  $('#intro')?.remove() // the misc pages have no intro
}

// no scrolling until the page has settled
function holdScroll(e) {
  if (e.type === 'scroll') { if (scrollY) scrollTo({ top: 0, behavior: 'instant' }) }
  else if (e.cancelable) e.preventDefault()
}

function startIntro() {
  gsap.registerPlugin(CustomEase)
  const ease = {
    rise: CustomEase.create('rise', '0.3,0,0.2,1'),
    fall: CustomEase.create('fall', '0.4,0,0.2,1'),
    spin: CustomEase.create('spin', '0.45,0,0.25,1.12'),
  }
  const scene = $('#scene')
  const button = $('#open-envelope')
  page.inert = sidebar.inert = true
  history.scrollRestoration = 'manual' // the page always starts at the top after the envelope
  scrollTo({ top: 0, behavior: 'instant' })
  for (const type of ['wheel', 'touchmove', 'scroll']) addEventListener(type, holdScroll, { passive: false })

  const contents = $('.toc', sidebar).cloneNode(true)
  contents.removeAttribute('id')
  contents.classList.add('centered')
  contents.inert = true // just a picture here: its links shouldn't take keyboard focus
  $('.i-coral').append(contents)

  // fit the 1440 x 1024 scene to the window; phones zoom in on the envelope
  let k = 1
  function fit() {
    const phone = innerWidth <= 700
    k = Math.min(innerWidth / (phone ? 1000 : 1440), innerHeight / 1024)
    gsap.set(scene, { scale: k })
    Object.assign(button.style, {
      width: 690 * k + 'px', height: 770 * k + 'px',
      left: innerWidth / 2 + (725.9 - 720 - 345) * k + 'px',
      top: innerHeight / 2 + (526.3 - 512 - 385) * k + 'px',
    })
  }
  fit()

  const opening = gsap.timeline({ paused: true })
  for (const { id, at, start, peak, rest, spin } of PIECES) {
    const piece = $('#piece-' + id)
    const art = $('.art', piece)
    gsap.set(piece, { x: start[0], y: start[1] })
    gsap.set(art, { rotation: rest + spin, scale: 0.82 })
    opening
      .to(piece, { x: peak[0], y: peak[1], duration: at[1] - at[0], ease: ease.rise }, at[0])
      .to(piece, { x: 0, y: 0, duration: at[3] - at[2], ease: ease.fall }, at[2])
      .to(art, { rotation: rest, duration: at[3] - at[2], ease: ease.spin }, at[2])
      .to(art, { scale: 1, duration: at[3] - at[2], ease: ease.fall }, at[2])
  }
  opening.set('#envelope-cover', { autoAlpha: 0 }, COVER_HIDES)

  let morph = null
  const onResize = () => (morph ? morph.progress(1) : fit())
  addEventListener('resize', onResize)

  // a small bob so the envelope looks clickable
  const bob = gsap.to(scene, { y: -8, duration: 1.4, ease: 'sine.inOut', repeat: -1, yoyo: true })

  button.addEventListener('click', () => {
    button.remove()
    bob.kill()
    gsap.to(scene, { y: 0, duration: 0.25 })
    opening.play()
    gsap.delayedCall(LANDED + TIMING.pause, () => {
      morph = morphToPage(k, () => {
        removeEventListener('resize', onResize)
        endIntro()
      })
    })
  }, { once: true })
}

/* Each envelope piece is swapped for the real page element, which starts exactly where the piece was
   and then travels to its own place on the page. */
function morphToPage(k, done) {
  const { morph: time } = TIMING
  const move = CustomEase.create('move', '0.6,0,0.15,1')
  const center = (el) => {
    const r = el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  const tl = gsap.timeline({ onComplete: done })

  // 1. measure everything before changing anything
  const starts = new Map($$('[data-from]').map((from) => [from.dataset.from, { from, a: center(from) }]))
  const paper = { ...center($('.i-paper')), w: 461 * k, h: 696 * k }
  const coral = { ...center($('.i-coral')), w: 199 * k, h: 610 * k }
  const ghosts = document.createElement('div')
  ghosts.className = 'ghosts'
  for (const el of $$('[data-ghost]')) {
    const c = center(el), w = el.offsetWidth, h = el.offsetHeight
    const copy = el.cloneNode(true)
    const piece = el.closest('.piece').id.replace('piece-', '')
    copy.removeAttribute('style')
    if (el.matches('.i-bio')) Object.assign(copy.style, { fontSize: '24px', lineHeight: '26px', textAlign: 'center' })
    else copy.style.whiteSpace = 'nowrap'
    ghosts.append(copy)
    gsap.set(copy, { left: c.x - w / 2, top: c.y - h / 2, width: w, height: h, rotation: REST[piece], scale: k })
  }
  // The page may scroll again from here, so its scrollbar shows up now instead of as a jump at the end
  const intro = $('#intro')
  Object.assign(intro.style, { width: intro.offsetWidth + 'px', right: 'auto' })
  root.classList.add('intro-morph')
  const moves = $$('[data-move]').map((el) => {
    const { from, a } = starts.get(el.dataset.move)
    const b = center(el)
    const text = !['photo', 'stamp'].includes(el.dataset.move)
    const px = (node) => parseFloat(getComputedStyle(node).fontSize)
    const isText = text && el.tagName !== 'HR'
    return {
      el, from,
      x: a.x - b.x, y: a.y - b.y,
      scale: (isText ? px(from) / px(el) : from.offsetWidth / el.offsetWidth) * k,
      rotation: text ? REST.paper : REST[el.dataset.move],
    }
  })

  // 2. swap the envelope's paper, strip and pictures for the real ones
  const sheet = document.createElement('div')
  sheet.className = 'paper-morph'
  document.body.append(sheet, ghosts)
  gsap.set([page, sidebar], { visibility: 'visible' })
  gsap.set(['.i-paper', '.i-coral', '#piece-photo', '#piece-stamp', '#piece-flower', '#piece-lilac'], { visibility: 'hidden' })

  // green paper -> whole window
  tl.fromTo(sheet,
    { left: 0, top: 0, x: paper.x - paper.w / 2, y: paper.y - paper.h / 2, width: paper.w, height: paper.h, rotation: REST.paper },
    { x: 0, y: 0, width: innerWidth, height: innerHeight, rotation: 0, duration: time, ease: move }, 0)

  // name, tagline, rules, links, photo, stamp
  for (const { el, x, y, scale, rotation } of moves) {
    tl.fromTo(el, { x, y, scale, rotation }, { x: 0, y: 0, scale: 1, rotation: 0, duration: time, ease: move, clearProps: 'transform' }, 0)
  }
  // the photo's frame and buttons have slightly different proportions in the two designs
  for (const name of ['photo-img', 'photo-stitched', 'photo-star', 'photo-heart']) {
    const from = $(`.i-photo .${name}`), to = $(`.photo .${name}`)
    const share = (el) => {
      const size = el.parentElement.offsetWidth
      return { x: (el.offsetLeft + el.offsetWidth / 2) / size, y: (el.offsetTop + el.offsetHeight / 2) / size, w: el.offsetWidth / size }
    }
    const a = share(from), b = share(to), size = to.parentElement.offsetWidth
    tl.fromTo(to, { x: (a.x - b.x) * size, y: (a.y - b.y) * size, scale: a.w / b.w },
      { x: 0, y: 0, scale: 1, duration: time, ease: move, clearProps: 'transform' }, 0)
  }
  tl.fromTo('.photo', { boxShadow: '0 6px 18px rgba(0,0,0,0.22)' }, { boxShadow: '0 6px 18px rgba(0,0,0,0)', duration: time, clearProps: 'boxShadow' }, 0)
  tl.fromTo('.stamp', { filter: 'drop-shadow(0px 6px 9px rgba(0,0,0,0.22))' }, { filter: 'drop-shadow(0px 6px 9px rgba(0,0,0,0))', duration: time, clearProps: 'filter' }, 0)

  // the bio wraps differently in the two designs, so it crossfades
  tl.to(ghosts.children, { autoAlpha: 0, duration: 0.35, ease: 'power1.in' }, 0)
  tl.from('.bio', { autoAlpha: 0, y: 24, duration: 0.6, ease: 'power2.out', clearProps: 'all' }, time - 0.85)

  // coral strip -> collapsed sidebar
  const strip = $('.i-coral .toc').cloneNode(true)
  sidebar.append(strip)
  sidebar.classList.add('morphing')
  gsap.set(strip, { position: 'absolute', left: '50%', top: 0, x: 0, y: 0, xPercent: -50, width: 199, height: 610, scale: k, transformOrigin: '50% 0', opacity: 1, visibility: 'visible', translate: 'none', transition: 'none' })
  tl.to(strip, { opacity: 0, duration: 0.4, ease: 'power1.in' }, 0.05)
  tl.fromTo(sidebar,
    { right: 'auto', bottom: 'auto', x: coral.x - coral.w / 2, y: coral.y - coral.h / 2, width: coral.w, height: coral.h, rotation: REST.coral },
    { x: 0, y: 0, width: 48, height: innerHeight, rotation: 0, duration: time, ease: move }, 0)
  tl.set(sidebar, { zIndex: 35 }, time * 0.8) // it slides under the text, then sits on top of the circles
  tl.from(toggle, { opacity: 0, duration: 0.3 }, time - 0.2)
  tl.call(() => strip.remove(), null, time)

  // circles float in from the edge named in their data-float
  $$('.hero .circle').forEach((circle, i) => {
    const down = circle.dataset.float === 'top'
    tl.from(circle, {
      y: (down ? -1 : 1) * innerHeight * 0.3, autoAlpha: 0,
      duration: TIMING.circleFloat, ease: 'power3.out',
    }, TIMING.circles + (i % 7) * TIMING.circleStagger)
  })
  return tl
}

/* Remove every trace of the intro. Nothing is left to scroll or go back to. */
function endIntro() {
  for (const type of ['wheel', 'touchmove', 'scroll']) removeEventListener(type, holdScroll)
  history.scrollRestoration = 'auto'
  $('#intro')?.remove()
  $('.paper-morph')?.remove()
  $('.ghosts')?.remove()
  if (window.gsap) gsap.set([page, sidebar, toggle, '.circle'], { clearProps: 'transform,visibility,opacity,width,height,right,bottom,zIndex' })
  sidebar.classList.remove('morphing')
  root.classList.remove('intro-on', 'intro-morph')
  page.inert = sidebar.inert = false
  sidebarReady = true
  try { sessionStorage.setItem('envelope-opened', '1') } catch (e) {}
  page.focus({ preventScroll: true })
}
