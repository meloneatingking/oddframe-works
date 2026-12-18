import { mountLabs } from './labs.js'
import { asset, collection, isItem, isStory, mountArticles } from './articles.js'
import { openGallery } from './gallery.js'
import { mountReader } from './reader.js'

const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const root=document.documentElement
const ease='cubic-bezier(.2,.75,.17,1)'
const travel='cubic-bezier(.48,.02,.17,1)'
const base=new URL('./',import.meta.url)
const px=n=>n+'px'
const box=node=>node.getBoundingClientRect()

// Keep the site in its own directory, including in the optional Wi-Fi preview.
function route(){
  const name=location.pathname.slice(base.pathname.length)
  const section=['labs','articles'].includes(name)?name:''
  const param=new URLSearchParams(location.search).get(section==='articles'?'post':'project')
  const item=section&&isItem(section,param)?param:''
  return {section,item,reading:isStory(item)}
}

function createMotion(reduced) {
  const animations=new Set()
  function animate(node,frames,duration,delay=0,easing=ease,cleanup=()=>{}){
    if(!node)return
    const motion=node.animate(frames,{duration,delay,easing,fill:'backwards'})
    animations.add(motion)
    const end=()=>{animations.delete(motion);cleanup()}
    motion.finished.then(end,end)
    return motion
  }
  const rise=(node,delay=0,y=28)=>animate(node,
    [{opacity:0,translate:'0 '+px(y)},{opacity:1,translate:'0 0'}],510,delay)
  function clear(){
    for(const animation of animations)animation.cancel()
    animations.clear()
    for(const node of all('.paper-flight,.paper-flight-rule'))node.remove()
  }
  function capture(img,frame=img){
    if(!img||reduced.matches)return
    const rect=box(frame)
    if(!rect.width||rect.bottom<=0||rect.top>=innerHeight)return
    return {rect,src:img.currentSrc||img.src}
  }
  // Clip each print to a moving rectangle so a square thumbnail can unfold
  // into the landscape image without ever stretching the artwork.
  function fly(origin,img,duration,delay=0,reverse=false){
    if(!origin||!img||reduced.matches)return
    const a=origin.rect,b=box(img)
    if(!b.width||b.bottom<=0||b.top>=innerHeight)return
    const layer=document.createElement('div')
    layer.className='paper-flight'
    layer.setAttribute('aria-hidden','true')
    const position=r=>({left:px(r.left+scrollX),top:px(r.top+scrollY),width:px(r.width),height:px(r.height)})
    const first=position(a),last=position(b)
    Object.assign(layer.style,last)
    const old=new Image(),next=new Image()
    old.src=origin.src
    next.src=img.currentSrc||img.src
    next.style.objectPosition=getComputedStyle(img).objectPosition
    layer.append(old,next)
    document.body.append(layer)
    animate(next,[{opacity:0},{opacity:1}],duration*.42,delay+duration*.24)
    const target=img.closest('.wall-print,.lab-poster')||img
    animate(target,[{opacity:0},{opacity:0,offset:.89},{opacity:1}],duration,delay,'linear')
    animate(layer,[first,last],duration,delay,reverse?ease:travel,()=>layer.remove())
  }
  function take(section){
    if(reduced.matches)return
    const source=$('main .'+section)
    return {
      scroll:scrollY, title:box(source.querySelector('.label')), rule:box(source.querySelector('.rule')),
      prints:[...source.querySelectorAll('.cover img')].map(img=>capture(img))
    }
  }
  function enter(origin){
    if(reduced.matches)return
    const title=$('#shelf-name'),ink=$('.shelf-ink')
    const target=box(title)
    if(origin){
      const a=origin.title
      animate(title,[
        {transformOrigin:'0 0',transform:'translate('+px(a.left-target.left)+','+px(a.top-target.top)+') scale('+a.width/target.width+','+a.height/target.height+')'},
        {transformOrigin:'0 0',transform:'none'}
      ],786,20,travel)
      const line=document.createElement('div'),start=origin.rule
      line.className='paper-flight-rule'
      document.body.append(line)
      const end=box(ink)
      // Follow the moving baseline, then exchange the fine line for brushwork.
      const hue=getComputedStyle($('.page')).getPropertyValue('--shelf-tone')
      animate(line,[
        {left:px(start.left),top:px(start.top),width:px(start.width),background:'var(--ivory)',opacity:1},
        {left:px(end.left),top:px(end.top),width:px(end.width),background:hue,opacity:.58,offset:.95},
        {left:px(end.left),top:px(end.top+3),width:px(end.width),opacity:0}
      ],825,20,travel,()=>line.remove())
      all('[data-shared]').forEach((img,i)=>fly(origin.prints[i],img,850,30+57*i))
    }else rise(title,0,18)
    const wait=origin?505:55
    animate(ink,[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}],500,wait)
    animate($('.shelf-path path'),[{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],551,wait-45)
    animate($('.shelf-bits'),[{opacity:0,translate:'35% 0'},{opacity:1,translate:'0 0'}],463,wait+55)
    rise($('.shelf-note'),wait+63)
    all('.wall-tile').forEach((button,i)=>{
      if(i<2&&origin) {
        rise(button.querySelector('.wall-caption'),wait+184+i*60,13)
        rise(button.querySelector('.wall-stack'),wait+161,10)
      }else rise(button,wait+48*i,innerWidth*.033)
    })
    if(!origin)rise($('.lab-poster'),100)
    all('.lab-project:first-child :is(.lab-meta,.lab-title,.lab-description,.lab-action)').forEach((node,i)=>rise(node,wait+49*i,22))
    all('.lab-project:not(:first-child)').forEach((node,i)=>rise(node,wait+152+60*i))
    all('.lab-project:first-child :is(.lab-study,.lab-scrap)').forEach(node=>rise(node,wait+236,8))
  }
  return {animate,rise,clear,capture,fly,take,enter}
}

export function createSections({local,narrow,reduced,enabled,leave,landed}){
  const page=$('.page'),header=$('.page>header'),homePage=$('main'),stage=$('.stage')
  const shelf=$('.shelf'),body=$('.shelf-body'),reading=$('#reading')
  const replay=$('.replay'),title=$('#shelf-name')
  const motion=createMotion(reduced)
  const effects=new Map()
  const positions=new Map()
  let current,listing,reader,gallery,exitTimer
  const mute=()=>effects.forEach(track=>track.pause())
  function sound(name){
    if(!enabled()||document.hidden)return
    if(!effects.has(name))effects.set(name,new Audio('./art/sections/'+name+'.m4a'))
    const track=effects.get(name)
    track.volume=.74
    track.currentTime=0
    track.play().catch(()=>{})
  }
  function refresh(){
    if(!current)return
    const {section,item}=current
    const label=section?local('Back to home','回到首页'):local('Replay opening','重播开场')
    replay.title=label
    replay.setAttribute('aria-label',label)
    const name=section==='labs'?local('Labs','作品'):local('Articles','图文')
    if(section)document.title=(item?collection(item,local).title+' · ':'')+name+' · Oddframe Works'
    else document.title=local('Oddframe Works · Halfbeat','Oddframe Works · Halfbeat 的独立创作')
    listing?.refresh()
    reader?.refresh()
    gallery?.refresh()
  }
  function close(){
    if(history.state?.parent)history.back()
    else go(current.section,'',true)
  }
  const home=()=>go('')
  const open=id=>id==='museum-project'?go('articles','museum-intro'):go(current.section,id)
  const source=id=>id&&($('[data-post="'+id+'"] img')||$('[data-project="'+id+'"] .lab-print>img'))
  function go(section,item='',replace=false){
    if(current.section===section&&current.item===item){
      if(section)window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})
      return
    }
    const url=new URL(section,base)
    if(item)url.searchParams.set(section==='labs'?'project':'post',item)
    const state={key:Date.now()+Math.random(),parent:item?current.section:''}
    positions.set(current.key,scrollY)
    history.replaceState({...history.state,y:scrollY},'')
    history[replace?'replaceState':'pushState'](state,'',url)
    render(false)
  }
  function tidyHome(){
    clearTimeout(exitTimer)
    homePage.classList.remove('home-out')
    for(const el of homePage.querySelectorAll('.departing'))el.classList.remove('departing')
    homePage.hidden=stage.hidden=Boolean(current.section)
    homePage.inert=Boolean(current.section)
  }
  function depart(section,origin){
    homePage.inert=true
    homePage.classList.add('home-out')
    homePage.querySelector('.'+section).classList.add('departing')
    for(const el of [homePage,stage]){
      motion.animate(el,[
        {opacity:1,transform:'translateY('+px(-origin.scroll)+')'},
        {opacity:0,transform:'translateY('+px(-origin.scroll-innerHeight*.14)+') scale(.92)'}
      ],400,0,'cubic-bezier(.3,.02,.5,1)')
    }
    exitTimer=setTimeout(tidyHome,390)
  }
  function mount(section,intro){
    page.dataset.section=section
    title.innerHTML='<img lang="en" width="'+(section==='labs'?308:420)+'" height="'+(section==='labs'?109:90)+'" src="'+asset(section)+'" alt="'+(section==='labs'?'Labs':'Articles')+'">'+
      '<span lang="zh-Hans">'+(section==='labs'?'作品':'图文')+'</span>'
    $('.shelf-ink').src=asset(section==='labs'?'gold':'aqua')
    $('.shelf-bits').src=asset('paper-bits')
    listing=(section==='labs'?mountLabs:mountArticles)(body,{open,sound,local,narrow,intro})
  }
  function snapshot(){
    const clone=page.cloneNode(false)
    clone.append(header.cloneNode(true),shelf.cloneNode(true))
    clone.inert=true
    clone.setAttribute('aria-hidden','true')
    for(const node of clone.querySelectorAll('[id]'))node.removeAttribute('id')
    return {page:clone,y:scrollY}
  }
  function render(pop,initial=false){
    motion.clear()
    const prev=current
    const {section,item,reading:story}=route()
    const key=history.state?.key
    const y=positions.get(key)??history.state?.y??0
    const fromHome=prev&&!prev.section&&section
    if(fromHome)leave()
    const origin=fromHome&&!pop&&!story?motion.take(section):null
    const closing=gallery
    if(gallery){gallery.destroy();gallery=null}
    const returning=prev?.reading&&!story&&section
    const articleOrigin=returning&&!$('.reader-leaving')?motion.capture($('.reader-hero')):null
    const tile=story&&prev&&!prev.reading?source(prev.section==='labs'?'museum-project':item):null
    const underlay=tile&&narrow.matches&&!reduced.matches?snapshot():null
    const print=tile?motion.capture(tile):null
    if(reader){reader.destroy();reader=null}
    current={section,item,reading:story,key}
    if(!origin)tidyHome()
    if(listing&&(story||section!==prev?.section)){listing.destroy();listing=null}
    page.hidden=story
    reading.hidden=!story
    shelf.hidden=!section||story
    root.classList.remove('entering-section')
    for(const button of header.querySelectorAll('.nav-link')){
      if(button.dataset.collection===section)button.setAttribute('aria-current','page')
      else button.removeAttribute('aria-current')
    }
    if(story){
      window.scrollTo(0,0)
      reader=mountReader(reading,{
        id:item==='museum-intro'?'museum-ink':item,
        back:close,local,sound,narrow,home,underlay,fromLabs:history.state?.parent==='labs',
        labs:()=>go('labs'),articles:()=>go('articles'),
        language:()=>$('.language').click(),audio:()=>$('.audio').click()
      })
      window.scrollTo(0,y)
      if(!initial&&!reduced.matches&&!y){
        motion.fly(print,$('.reader-hero'),625)
        motion.rise($('.reader-opening'),60)
        motion.rise($('.reader-body'),170)
      }
      if(!initial)sound('open')
      $('.reader-sheet').focus({preventScroll:true})
    }else if(section){
      if(origin)depart(section,origin)
      if(!listing)mount(section,Boolean(origin))
      if(!item||initial||prev?.section!==section||prev?.reading)window.scrollTo(0,y)
      if(item){
        const content=collection(item,local)
        // Use the visible crop, not the oversized portrait behind its mask.
        const img=source(item)
        gallery=openGallery({
          get title(){return content.title},images:content.images,
          source:item==='window-light'?img.parentElement:img,local,sound,close,narrow
        })
      }else if(returning){
        const dest=source(section==='labs'?'museum-project':prev.item)
        if(dest){
          motion.fly(articleOrigin,dest,460,0,true)
          dest.closest('button')?.focus({preventScroll:true})
        }
        sound('close')
      }else if(!closing&&!initial&&!pop){
        motion.enter(origin)
        sound('turn')
        title.focus({preventScroll:true})
      }
    }else{
      delete page.dataset.section
      window.scrollTo(0,y)
      if(!initial){
        landed()
        if(!reduced.matches){motion.rise(homePage);motion.rise(stage)}
        replay.focus({preventScroll:true})
      }
    }
    refresh()
  }

  history.scrollRestoration='manual'
  if(!history.state?.key)history.replaceState({key:Date.now()},'')
  window.addEventListener('popstate',()=>render(true))
  window.addEventListener('scroll',()=>positions.set(current.key,scrollY),{passive:true})
  window.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||e.defaultPrevented||gallery||!current.section)return
    if(current.item)close()
    else home()
  })
  for(const btn of all('[data-collection],[data-art]')){
    const dest=btn.dataset.collection||(btn.dataset.art==='0'?'labs':'articles')
    btn.onclick=()=>go(dest)
  }
  render(false,true)
  return {get away(){return Boolean(current.section)},home,refresh,sound,mute}
}
