import { createEye } from './eye.js'

// Copy from the desktop and mobile reading studies. The two layouts share one document.
const frame = {
  title: ['Inside <em>the frame</em>', '画框里的<em>眼睛</em>'],
  note: ['December 2026', '2026 年 12 月'],
  cover: ['A pencil study of the Oddframe portrait in an open sketchbook.', '摊开的速写本上，铅笔勾出了 Oddframe 的拼贴头像。'],
  first: [
    'The first eye took a few strokes of pencil. A circle, a dot of <span>black, then</span> short lines around the rim, like the marks on a clock.',
    '第一只眼睛，铅笔几下就画好了。画个圆，点上一笔黑，再沿边缘添几道短线，像钟面上的刻度。'
  ],
  second: [
    'For the other eye, I drew a window. <span>I left</span> a gap in one corner <span>and tucked</span> <span>a small</span> square of yellow into the dark.',
    '到了另一只眼睛的位置，我画了一扇窗。我在窗角留了个缺口，把一小块黄色方片塞进暗处。'
  ],
  pencil: ['Pencil on paper', '纸上铅笔稿'],
  paint: ['The painted eye', '上了色的眼睛'],
  later: ['Half a beat <em>later</em>', '慢<em>半拍</em>'],
  last: [
    'The last piece drops into place. For <span>a moment,</span> that little <span>window is</span> still. <span>Give it</span> half a beat.',
    '最后一块拼片落下。那扇小窗静了一会儿。再等半拍。'
  ],
  detail: ['An eye opens in the little window of the painted face.', '画中人脸上的小窗里，一只眼睛缓缓睁开。'],
  ending: ['Then someone looks back.', '有人也在看着你。']
}

const museum = {
  title: ['Museum <em>Ink</em>', '艺游记'],
  note: ['Project preview', '项目预览'],
  cover: ['Ink looks through a great clock face at the lights of Paris.', '黑猫 Ink 隔着巨大的钟面望向巴黎的灯火。'],
  first: [
    'Which museum will you visit next? In Museum Ink, a black cat named Ink keeps you company as you explore a city through its art museums.',
    '下一站，去哪座美术馆？在《艺游记》里，跟着黑猫 Ink 逛逛美术馆，慢慢认识一座城市。'
  ],
  panorama: ['Museum façades and a bridge across the water.', '水岸边的美术馆与跨过河面的石桥。'],
  last: [
    'Each visit gets a place in your art passport. Record the museum, the works you stopped to look at, and the stamps you picked up along the way.',
    '每次参观，都能在艺术护照里留下一页。记下去过的美术馆、让你驻足的藏品，还有一路收集的印章。'
  ],
  stamps: ['A page of illustrated museum stamps.', '一页美术馆纪念印章。']
}

const frameEssay = `
  <p data-copy="first"></p>
  <p data-copy="second"></p>
  <div class="reader-studies">
    <figure>
      <div class="reader-crop reader-pencil"><img src="./art/sections/frame.webp" alt=""></div>
      <figcaption data-copy="pencil"></figcaption>
    </figure>
    <figure>
      <div class="reader-crop reader-painted"><img src="./art/portrait.webp" alt=""></div>
      <figcaption data-copy="paint"></figcaption>
    </figure>
  </div>
  <hr>
  <h2 data-copy="later"></h2>
  <p data-copy="last"></p>
  <div class="reader-detail" role="img">
    <div class="reader-print">
      <img src="./art/portrait.webp" width="1254" height="1254" alt="">
      <canvas width="152" height="245" aria-hidden="true"></canvas>
    </div>
  </div>
  <p class="reader-last" data-copy="ending"></p>`

const museumEssay = `
  <p data-copy="first"></p>
  <img class="reader-panorama" src="./art/sections/panorama.webp" data-alt="panorama" width="960" height="355">
  <div class="reader-passport">
    <div><p data-copy="last"></p><img src="./art/sections/ink-peek.webp" alt="" width="440" height="293"></div>
    <img class="reader-stamps" src="./art/sections/stamps.webp" data-alt="stamps" width="790" height="790">
  </div>`

// The page can be taller than a screen even on a landscape phone. Wait until
// the little window itself is on screen and pause for the original half beat.
function endIllustration(detail, sound, narrow, signal) {
  const canvas = detail.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const source = new Image()
  let drawEye, start, timer, raf, played = false
  ctx.translate(-735, -493)
  function draw(t) {
    ctx.clearRect(735, 493, 152, 245)
    drawEye(ctx, 1.875 + t, 0, 0, 0, narrow.matches)
  }
  function step(now) {
    const elapsed = Math.min(1.1, (now - start) / 1000)
    draw(elapsed)
    if (elapsed < 1.1) raf = requestAnimationFrame(step)
  }
  function visible() {
    const rect = canvas.getBoundingClientRect()
    return rect.height > 0 && rect.top > innerHeight * 0.08 && rect.bottom < innerHeight * 0.94
  }
  function check() {
    if (played || !drawEye) return
    if (!visible() || document.hidden) {
      clearTimeout(timer)
      timer = null
    } else if (!timer) {
      timer = setTimeout(() => {
        timer = null
        if (signal.aborted || !visible() || document.hidden) return
        played = true
        if (reduce.matches) return draw(1.1)
        sound('eye')
        start = performance.now()
        raf = requestAnimationFrame(step)
      }, reduce.matches ? 0 : 375)
    }
  }
  source.onload = () => {
    if (signal.aborted) return
    drawEye = createEye(source)
    check()
  }
  source.src = './art/eye.png'
  document.addEventListener('visibilitychange', check, { signal })
  signal.addEventListener('abort', () => {
    clearTimeout(timer)
    cancelAnimationFrame(raf)
  })
  return check
}

// Passive listeners let an OS edge gesture or vertical scrolling take priority.
function edgeSwipe(root, back, narrow, signal, underlay) {
  const options = { signal, passive: true }
  let touch, returning = false, timer, cleanup, wall
  function revealWall() {
    if (!underlay?.page) return
    clearTimeout(cleanup)
    if (!wall) {
      wall = document.createElement('div')
      wall.className = 'reader-underlay'
      wall.inert = true
      wall.setAttribute('aria-hidden', 'true')
      wall.append(underlay.page)
    }
    // A separate scroll container keeps both sticky headers in their original positions.
    root.prepend(wall)
    wall.scrollTop = underlay.y
  }
  function release(goBack) {
    touch = null
    root.classList.remove('reader-dragging')
    if (!goBack) {
      root.style.removeProperty('--drag')
      if (wall) {
        wall.style.removeProperty('opacity')
        cleanup = setTimeout(() => wall.remove(), 240)
      }
      return
    }
    returning = true
    root.classList.add('reader-leaving')
    root.style.setProperty('--drag', '100%')
    if (wall) wall.style.opacity = 1
    timer = setTimeout(back, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 225)
  }
  root.addEventListener('touchstart', event => {
    if (!narrow.matches || returning) return
    if (event.touches.length !== 1) return release(false)
    const { clientX: x, clientY: y } = event.touches[0]
    if (x <= Math.min(48, innerWidth * 0.11)) touch = { x, y, at: event.timeStamp }
  }, options)
  root.addEventListener('touchmove', event => {
    if (!touch) return
    if (event.touches.length !== 1) return release(false)
    const dx = event.touches[0].clientX - touch.x
    const dy = Math.abs(event.touches[0].clientY - touch.y)
    if (!touch.locked) {
      if (Math.max(Math.abs(dx), dy) < 9) return
      if (dx < dy * 1.35) return release(false)
      touch.locked = true
      root.classList.add('reader-dragging')
      revealWall()
    }
    root.style.setProperty('--drag', Math.max(0, dx) + 'px')
    if (wall) wall.style.opacity = 0.53 + 0.47 * Math.max(0, dx) / innerWidth
  }, options)
  root.addEventListener('touchend', event => {
    if (!touch) return
    const dx = event.changedTouches[0].clientX - touch.x
    const speed = dx / Math.max(1, event.timeStamp - touch.at)
    release(touch.locked && (dx > innerWidth * 0.28 || (dx > 46 && speed > 0.55)))
  }, options)
  root.addEventListener('touchcancel', () => { if (touch) release(false) }, options)
  signal.addEventListener('abort', () => {
    clearTimeout(timer)
    clearTimeout(cleanup)
  })
}

export function mountReader(host, { id, back, local, sound, narrow, home, labs, articles, language, audio, fromLabs = false, underlay }) {
  const controller = new AbortController()
  const { signal } = controller
  const project = id === 'museum-ink'
  const copy = project ? museum : frame
  const root = document.createElement('div')
  root.className = 'reader'
  root.innerHTML = `
    <div class="reader-tools">
      <div class="reader-bar">
        <div class="reader-top">
          <button class="reader-home"><img src="./art/of.webp" width="210" height="122" alt="OF"></button>
          <nav>
            <button class="reader-labs"></button>
            <button class="reader-articles" aria-current="true"></button>
            <button class="reader-language">EN / 中</button>
            <button class="reader-sound"></button>
          </nav>
        </div>
        <button class="reader-back"><svg viewBox="0 0 32 26" aria-hidden="true">
          <path d="M30 13H2m11-11L2 13l11 11" stroke="currentColor" fill="none" stroke-width="2.4"/>
        </svg><span></span></button>
        <div class="reader-progress" aria-hidden="true"></div>
      </div>
    </div>
    <div class="reader-paper" role="main">
      <article class="reader-sheet" aria-labelledby="reader-title" tabindex="-1">
        <div class="reader-opening">
          <h1 id="reader-title" data-copy="title"></h1>
          <div class="reader-by"><b>Halfbeat</b><span data-copy="note"></span></div>
        </div>
        <img class="reader-hero" data-alt="cover" fetchpriority="high"
          ${project ? 'src="./art/sections/clock.webp" width="1747" height="900"' : 'src="./art/sections/frame.webp" width="1774" height="887"'}>
        <div class="reader-body">${project ? museumEssay : frameEssay}</div>
      </article>
    </div>`
  host.replaceChildren(root)
  const $ = selector => root.querySelector(selector)
  const speaker = document.querySelector('.page .audio')
  const mute = $('.reader-sound')
  if (speaker) mute.innerHTML = speaker.innerHTML
  const detail = $('.reader-detail')
  const checkEye = detail && endIllustration(detail, sound, narrow, signal)
  const progress = $('.reader-progress')
  let raf
  function update() {
    raf = 0
    const distance = document.documentElement.scrollHeight - innerHeight
    const ratio = distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 1
    progress.style.transform = 'scaleX(' + ratio + ')'
    checkEye?.()
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(update)
  }
  function refresh() {
    root.classList.toggle('reader-narrow', narrow.matches)
    const lang = local('en', 'zh-Hans')
    if (root.lang !== lang) {
      root.lang = lang
      for (const node of root.querySelectorAll('[data-copy]')) node.innerHTML = local(...copy[node.dataset.copy])
      for (const img of root.querySelectorAll('[data-alt]')) img.alt = local(...copy[img.dataset.alt])
      detail?.setAttribute('aria-label', local(...frame.detail))
      $('.reader-home').setAttribute('aria-label', local('Home', '首页'))
      $('.reader-top nav').setAttribute('aria-label', local('Main', '主导航'))
      $('.reader-labs').textContent = local('Labs', '作品')
      $('.reader-articles').textContent = local('Articles', '图文')
      $('.reader-back span').textContent = fromLabs ? local('Labs', '作品') : local('Articles', '图文')
      $('.reader-back').setAttribute('aria-label', fromLabs ? local('Back to Labs', '返回作品') : local('Back to Articles', '返回图文'))
      $('.reader-language').setAttribute('aria-label', local('切换到中文', 'Switch to English'))
    }
    const enabled = speaker?.getAttribute('aria-pressed') === 'true'
    mute.setAttribute('aria-pressed', String(enabled))
    mute.setAttribute('aria-label', enabled ? local('Mute', '关闭声音') : local('Turn on sound', '开启声音'))
    schedule()
  }
  $('.reader-back').onclick = () => back()
  $('.reader-articles').onclick = () => (fromLabs && articles ? articles : back)()
  $('.reader-home').onclick = () => home?.()
  $('.reader-labs').onclick = () => labs?.()
  $('.reader-language').onclick = () => { language?.(); refresh() }
  mute.onclick = () => { audio?.(); refresh() }
  window.addEventListener('scroll', schedule, { passive: true, signal })
  window.addEventListener('resize', schedule, { signal })
  narrow.addEventListener('change', refresh, { signal })
  edgeSwipe(root, back, narrow, signal, underlay)
  refresh()
  return {
    refresh,
    destroy() {
      controller.abort()
      cancelAnimationFrame(raf)
      root.remove()
    }
  }
}
