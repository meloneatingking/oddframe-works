const projects = [
  {
    id: 'kill-line', cover: 'railway', sketch: 'rail',
    name: ['KILL Line · One More Day', '又要到饭了：斩杀线'],
    heading: ['KILL Line <em>One More Day</em>', '又要到饭了<em>斩杀线</em>'],
    status: ['Released', '已发布'],
    description: ['Survive another day on the<br> streets of Los Angeles.', '在洛杉矶的街头，再活一天。'],
    detail: '<span class="lab-beacon"></span><span class="lab-headlamp"></span>'
  },
  {
    id: 'garage-sale', cover: 'garage', sketch: 'garage',
    name: ['Garage Sale: Treasure Match', '车库寻宝'],
    page: './labs/garage-sale/',
    heading: ['Garage <em>Sale</em>', 'Garage <em>Sale</em>'],
    description: ['Match three treasures at a time<br> in a garage full of memories.', '在装满回忆的车库里，把旧物三三配对。'],
    detail: '<span class="lab-lens"></span><span class="lab-price"></span><span class="lab-price"></span><span class="lab-price"></span>'
  },
  {
    id: 'museum-project', cover: 'museum', sketch: 'museum',
    name: ['Museum Ink', '艺游记'],
    demo: './labs/museum-ink/',
    heading: ['Museum <em>Ink</em>', '艺游记'],
    status: ['In development', '开发中'],
    description: ['One art journal for every<br> museum you visit.', '走过不同的美术馆，把回忆留在同一本手账里。'],
    detail: '<span class="lab-ink"></span>'
  }
]

// Draw the slanted pencil numerals without downloading a handwriting font.
function folio(position) {
  const digits = [
    'M14 7C7 9 -2 28 4 28C12 29 24 7 17 6Q13 5 10 10',
    'M4 14L18 6L6 27M1 28L16 25',
    'M7 11C13 4 27 2 20 12Q18 15 1 27Q9 23 20 24',
    'M4 11C19 1 32 5 10 16C36 11 11 34 2 26Q0 25 4 23'
  ]
  const text = '0' + position + ' / 03'
  return `<span class="lab-folio">${text}
    <svg viewBox="0 0 126 34" aria-hidden="true" fill="none" stroke="currentColor"
      stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
      <path d="${digits[0]}"/>
      <path transform="translate(21 -1)" d="${digits[position]}"/>
      <path d="M53 32L73 2"/>
      <path transform="translate(80 -1)" d="${digits[0]}"/>
      <path transform="translate(102 -1)" d="${digits[3]}"/>
    </svg></span>`
}

function projectCard(project, index) {
  const {id, cover, sketch, status, detail} = project
  const src = './art/sections/'
  const href = project.demo || project.page
  const action = href ? 'a' : 'button'
  const attributes = href ? 'href="'+href+'"' : 'type="button" aria-haspopup="dialog"'
  return `<article class="lab-project" data-project="${id}" aria-labelledby="lab-${id}">
    <button class="lab-poster" type="button" ${id === 'museum-project' ? '' : 'aria-haspopup="dialog"'}>
      <span class="lab-scrap" aria-hidden="true"></span>
      <img alt="" class="lab-study lab-top" src="${src}${sketch}-a.webp">
      <img alt="" class="lab-study lab-bottom" src="${src}${sketch}-b.webp">
      <span class="lab-lift">
        <span class="lab-print">
          <img src="${src}${cover}.webp" alt="" ${index === 0 ? 'data-shared="railway" fetchpriority="high"' : ''}>
          ${detail}
        </span>
      </span>
    </button>
    <div class="lab-copy">
      <div class="lab-meta">
        ${folio(index + 1)}
        ${status ? '<span class="lab-status"></span>' : ''}
      </div>
      <div class="lab-info">
        <h2 class="lab-title" id="lab-${id}"></h2>
        <p class="lab-description"></p>
        <${action} class="lab-action" ${attributes}>
          <span></span><svg aria-hidden="true" viewBox="0 0 32 32"><use href="#arrow"/></svg>
        </${action}>
      </div>
    </div>
  </article>`
}

export function mountLabs(host, {open, sound, local, narrow, intro}) {
  const cleanup = new AbortController()
  const {signal} = cleanup
  const passive = {passive:true, signal}
  const coarse = matchMedia('(pointer: coarse)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const auto = () => narrow.matches || coarse.matches
  let raised, touching = false, settle, land, frame
  host.innerHTML = projects.map(projectCard).join('')
  const cards = [...host.querySelectorAll('.lab-project')]
  const posters = cards.map(card => card.querySelector('.lab-poster'))

  function refresh() {
    cards.forEach((card, i) => {
      const project = projects[i]
      const name = local(...project.name)
      if (project.status) card.querySelector('.lab-status').textContent = local(...project.status)
      card.querySelector('.lab-title').innerHTML = local(...project.heading)
      card.querySelector('.lab-description').innerHTML = local(...project.description)
      posters[i].setAttribute('aria-label', project.page
        ? local(name + ' cover and sketches', name + '封面与手稿')
        : local('View ' + name, '查看' + name))
      const button = card.querySelector('.lab-action')
      if (button) {
        const label = project.demo ? local('Try the demo', '体验演示')
          : project.page ? local('Explore & play', '介绍与试玩') : local('Explore', '查看项目')
        button.querySelector('span').textContent = label
        button.setAttribute('aria-label', label + ' · ' + name)
        if (project.page) {
          // Respect an explicit choice on the main site. Otherwise let the
          // game's own eleven-language browser detection handle this visit.
          const link = new URL(project.page, import.meta.url)
          try {
            const choice = localStorage.getItem('of.lang')
            if (choice === 'zh' || choice === 'en') link.searchParams.set('lang', choice)
          } catch {}
          button.href = link.href
        }
      }
    })
  }

  function raise(poster) {
    if (raised === poster || (poster && reduced.matches)) return
    cancelAnimationFrame(frame)
    clearTimeout(settle)
    clearTimeout(land)
    if (raised) {
      raised.classList.remove('lab-raised')
      raised.querySelector('.lab-print').removeAttribute('style')
    }
    raised = poster
    if (poster) {
      poster.classList.add('lab-raised')
      if (!reduced.matches) sound('lift')
    } else if (!reduced.matches) {
      land = setTimeout(() => sound('land'), auto() ? 480 : 535)
    }
  }

  // Keep hit testing on the flat button while its print moves towards the pointer.
  function tilt(event) {
    if (event.pointerType === 'touch' || reduced.matches) return
    const {currentTarget:poster, clientX, clientY} = event
    clearTimeout(settle)
    raise(poster)
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      const {left, top, width, height} = poster.getBoundingClientRect()
      const x = 2 * (clientX - left) / width - 1
      const y = 2 * (clientY - top) / height - 1
      const {style} = poster.querySelector('.lab-print')
      style.setProperty('--pitch', (y * 1.95 - .8) + 'deg')
      style.setProperty('--roll', (-x * 1.3) + 'deg')
      style.setProperty('--spin', (x * .49 + y * .17) + 'deg')
      style.setProperty('--gloss', (50 + x * 25) + '%')
    })
  }

  // The small exit margin prevents the papers fluttering at a scroll boundary.
  function inView(poster, margin = 0) {
    const {top, height} = poster.getBoundingClientRect()
    const h = window.innerHeight
    const sticky = narrow.matches && h > 490 ? host.clientWidth * .38 : Math.max(48, host.clientWidth * .055)
    const center = top + height / 2
    const min = Math.min(sticky + height / 2, (h + sticky) / 2)
    // Some landscape touchscreens run out of scroll before the last piece
    // can reach mid-screen. It must still be possible to see its studies.
    if (top >= sticky && top + height <= h) {
      if (poster === posters[0] && scrollY <= 1) return true
      if (poster === posters.at(-1) && scrollY + h >= document.documentElement.scrollHeight - 1) return true
    }
    return center >= Math.max(min, h * .34) - margin * h &&
           center <= Math.max(min + h * .09, h * .51) + margin * h
  }
  function watch(delay = 320) {
    clearTimeout(settle)
    if (!auto() || reduced.matches) return
    if (raised && !inView(raised, .07)) raise(null)
    if (touching || raised) return
    settle = setTimeout(() => {
      if (!host.isConnected || document.hidden || document.querySelector('dialog[open]')) return
      const target = posters.find(poster => inView(poster))
      if (target) raise(target)
    }, delay)
  }
  function reset() {
    const target = !auto() && !reduced.matches && posters.find(button => button.matches(':hover, :focus-visible'))
    raise(target || null)
    watch()
  }
  posters.forEach((poster, i) => {
    poster.addEventListener('pointerenter', tilt, passive)
    poster.addEventListener('pointermove', tilt, passive)
    poster.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch' && raised === poster) raise(null)
    }, passive)
    cards[i].addEventListener('focusin', event => {
      if (event.target.matches(':focus-visible')) raise(poster)
    }, {signal})
    cards[i].addEventListener('focusout', event => {
      if (!auto() && raised === poster && !cards[i].contains(event.relatedTarget)) raise(null)
    }, {signal})
    cards[i].querySelectorAll('button').forEach(button => {
      button.addEventListener('click', () => open(projects[i].id), {signal})
    })
  })
  window.addEventListener('touchstart', () => {
    touching = true
    clearTimeout(settle)
  }, passive)
  function release(event) {
    touching = event.touches.length > 0
    watch()
  }
  for (const event of ['touchend','touchcancel']) window.addEventListener(event, release, passive)
  for (const event of ['scroll','resize']) window.addEventListener(event, () => watch(), passive)
  for (const query of [coarse, narrow, reduced]) query.addEventListener('change', reset, {signal})
  // The pointer can already be over the destination after clicking the home
  // heading. Wait for the moving cover to land before lifting it again.
  let arrival
  if (intro && !auto() && !reduced.matches) {
    const first = posters[0]
    first.style.pointerEvents = 'none'
    arrival = setTimeout(() => {
      first.style.removeProperty('pointer-events')
      if (first.matches(':hover')) raise(first)
    }, 886)
  }
  refresh()
  watch(1220)
  return {
    refresh,
    destroy() {
      cleanup.abort()
      clearTimeout(arrival)
      cancelAnimationFrame(frame)
      clearTimeout(settle)
      clearTimeout(land)
      host.replaceChildren()
    }
  }
}
