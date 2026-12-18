import {narrow, smooth, ramp} from './scene.js'

// The approved wordmark has irregular character spacing. Keep each glyph's
// original position and make the parts of the inscription travel separately.
export function createReveal() {
  const $=s=>document.querySelector(s)
  const title=$('.oddframe')
  const edges=[0,124,220,313,369,424,505,624,715]
  const glyphs=edges.slice(1).map((edge,i)=>{
    const node=document.createElement('span'),width=edge-edges[i]
    node.className='glyph'
    node.style.left=100*edges[i]/715+'%'
    node.style.width=width*100/715+'%'
    node.style.backgroundSize=(715*100/width)+'% 100%'
    node.style.backgroundPosition=(100*edges[i]/(715-width))+'% 0'
    node.setAttribute('aria-hidden','true')
    title.append(node)
    return node
  })
  title.firstElementChild.style.visibility='hidden'

  const nodes=new Map([...document.querySelectorAll('.enter,.stroke,.rule,.cover,.glyph')].map(node=>[node,node.style.cssText]))
  const scale=()=>$('.page').offsetWidth/(narrow.matches?819:1664)
  let unit=scale()
  const [labs,articles,language]=document.querySelectorAll('nav .enter')
  const [game,study,sun]=document.querySelectorAll('.cover')
  const sections=[...document.querySelectorAll('.collection')].map(n=>[n.querySelector('.label'),n.querySelector('.rule'),n.querySelector('.arrow')])
  const brand=$('.replay'),works=$('.works'),red=$('.red'),teal=$('.teal'),byline=$('.byline')
  let t
  function rise(node,start,duration,height){
    const p=ramp(start,start+duration,t)
    const f=1-(1-p)**3.5
    node.style.transform='translateY('+(unit*height*(1-f*f*(3-2*f)))+'px)'
    node.style.opacity=smooth(start,start+.52*duration,t)
  }
  function brush(node,a,b){
    const x=-8+116*smooth(a,b,t)
    node.style.clipPath='polygon(0 0,'+x+'% 0,'+(x-1)+'% 45%,'+(x-3)+'% 100%,0 100%)'
  }
  function uncover(node,start,duration){
    const k=ramp(start,start+duration,t)
    const f=1-(1-k)**3,reveal=f*f*(3-2*f)
    const lag=ramp(start+.018,start+duration+.13,t)
    const depart=1-(1-lag)**3.5
    const settle=1-depart*depart*(3-2*depart)
    node.style.clipPath='polygon(0 0,100% 0,100% '+reveal*100+'%,0 '+(100*reveal+24*reveal*(1-reveal))+'%)'
    node.style.opacity=.82+.18*smooth(.02,.78,k)
    node.firstElementChild.style.transform='scale('+(1+.043*settle)+')'
  }
  function draw(time) {
    t=time
    const phone=narrow.matches
    rise(brand,...(phone?[3.16,.68,-17]:[3.21,.715,-14]))
    ;[labs,articles,language].forEach((n,i)=>rise(n,(phone?3.275:3.54)+(phone?.048:.043)*i,phone?.61:.7,-15))
    glyphs.forEach((n,i)=>rise(n,...(phone?[3.764,.65,50]:[3.279+.037*i,.69,41])))
    rise(works,...(phone?[3.84,.63,48]:[3.551,.79,38]))
    brush(red,...(phone?[4,4.276]:[3.829,4.204]))
    rise(byline,...(phone?[3.944,.62,34]:[3.89,.72,15]))
    brush(teal,...(phone?[4.199,4.453]:[4.104,4.407]))
    sections.forEach(([heading,rule,arrow],i)=>{
      const start=phone?(i?4.27:4.046):3.674+i*.102
      rise(heading,start,phone?.61:.70,phone?30:23)
      const f=phone?smooth(i?4.32:4.065,i?4.76:4.49,t):smooth(start+.093,start+.63,t)
      rule.style.transform='scaleX('+f+')'
      rise(arrow,phone?(i?4.54:4.28):start+.369,.50,phone?17:11)
    })
    uncover(game,...(phone?[4.165,.84]:[3.89,.757]))
    uncover(study,...(phone?[4.435,.75]:[3.999,.762]))
    uncover(sun,...(phone?[4.525,.75]:[4.109,.757]))
  }
  function clear(){
    for (const [node,css] of nodes) node.style.cssText=css
    for (const node of [game,study,sun]) node.firstElementChild.style.removeProperty('transform')
    title.firstElementChild.style.visibility=''
    for (const n of glyphs) n.hidden=true
  }
  function start(){
    title.firstElementChild.style.visibility='hidden'
    for (const node of glyphs) node.hidden=false
    unit=scale()
    draw(0)
  }
  clear()
  return {draw,start,clear,resize:()=>{ unit=scale() }}
}
