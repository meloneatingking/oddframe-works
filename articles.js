// Only the first two stories have captions on the original wall. The other
// prints have accessible titles without adding a second line under each one.
const cards = [
  ['inside-the-frame', 'frame', 'Inside the frame', '画框里的眼睛', 'story'],
  ['los-angeles-afterglow', 'sky-0', 'Los Angeles · Afterglow', '洛杉矶 · 落日余晖', 'series'],
  ['window-light', 'window', 'Window light', '窗边的光', 'single'],
  ['tram', 'tram', 'Angels Flight', '天使铁路', 'series'],
  ['instant-camera', 'camera', 'Instant camera', '拍立得', 'series'],
  ['street-at-dusk', 'street', 'Street at dusk', '暮色街角', 'single'],
  ['museum-intro', 'clock', 'Museum Ink', '艺游记', 'story']
]
const editions = {
  'los-angeles-afterglow': [
    ['sky-0','The palms caught the last of the sun.','最后一缕阳光落在棕榈树上。'],
    ['sky-1','Brake lights glowed all the way down the hill.','一串尾灯，沿着坡道亮到山脚。'],
    ['sky-2','One more light came on at the corner.','转角又亮起了一盏灯。']
  ],
  'tram': [
    ['tram-print','The climb through downtown.','沿着市中心的斜坡向上。'],
    ['rail-a','Cable car study','缆车手稿'],
    ['rail-b','Los Angeles street study','洛杉矶街景手稿']
  ],
  'instant-camera': [
    ['camera-print','A photograph among old toys.','旧玩具中间的一张照片。'],
    ['garage-a','Camera study','相机手稿'],
    ['garage-b','Toy car study','玩具车手稿']
  ],
  'kill-line': [
    ['railway','Los Angeles · Cover study','洛杉矶 · 封面设计'],
    ['rail-a','Cable car study','缆车手稿'],
    ['rail-b','Los Angeles street study','洛杉矶街景手稿']
  ],
  'garage-sale': [
    ['garage','The treasures on the cover','封面上的旧物'],
    ['garage-a','Camera study','相机手稿'],
    ['garage-b','Toy car study','玩具车手稿']
  ]
}
export const asset = name => './art/sections/'+name+'.webp'
export const isStory = id => cards.some(card=>card[0]===id && card[4]==='story')
export const isItem = (section,id) => section==='labs'
  ? ['kill-line','garage-sale'].includes(id) : cards.some(card=>card[0]===id)

export function collection(id,local) {
  const card=cards.find(c=>c[0]===id)
  const [en,zh]=card?card.slice(2,4):id==='garage-sale'?['Garage Sale','Garage Sale']:['KILL Line · One More Day','又要到饭了：斩杀线']
  const pages=editions[id]||[[card[1],en,zh]]
  return {
    get title(){return local(en,zh)},
    images:pages.map(([name,en,zh])=>({src:asset(name),get alt(){return local(en,zh)}}))
  }
}

const stack = `<svg class="wall-stack" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
  <path d="M10 10V3h34v26h-7M3 11h33v25H3zM9 31l7-8 6 5 5-4 6 7"/>
  <circle cx="26" cy="18" r="2.5" fill="currentColor" stroke="none"/>
</svg>`

export function mountArticles(host,{open,local}){
  const buttons=cards.map(([id,name,en,zh,type],i)=>{
    const button=document.createElement('button')
    button.className='wall-tile'
    button.dataset.post=id
    if(type!=='story')button.setAttribute('aria-haspopup','dialog')
    const showTitle=i<2||id==='museum-intro'
    button.innerHTML=`<span class="wall-print">
      <img src="${asset(name)}" alt="" ${i<2?'fetchpriority="high" data-shared="'+name+'"':''} ${i>2?'loading="lazy"':''}>
      ${i===1?stack:''}
    </span>`+(showTitle?'<span class="wall-caption"></span>':'')
    button.onclick=()=>open(id)
    return button
  })
  function refresh(){
    buttons.forEach((button,i)=>{
      const [,,en,zh,type]=cards[i]
      const label=local(en,zh)
      const kinds={story:local('Read','阅读'),series:local('Gallery','组图'),single:local('Image','单图')}
      button.setAttribute('aria-label',label+' · '+kinds[type])
      const caption=button.querySelector('.wall-caption')
      if(caption)caption.textContent=label
    })
  }
  host.replaceChildren(...buttons)
  refresh()
  return {refresh,destroy(){host.replaceChildren()}}
}
