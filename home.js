import { createSections } from './sections.js'
import { createScene, narrow, smooth } from './scene.js'
import { createReveal } from './reveal.js'

const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const root=document.documentElement
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const remember=(key,value)=>{try{localStorage.setItem('of.'+key,value)}catch{}}
const recall=key=>{try{return localStorage.getItem('of.'+key)}catch{return null}}
const cover=all('.cover'), skip=$('.skip'), audio=$('.audio')
const replay=$('.replay'), language=$('.language'), wink=$('.wink')
let chinese=root.lang==='zh-Hans'
let enabled=recall('sound')==='on'
let active=root.classList.contains('opening')
let site,scene,started=0,playFrame=0,run=0
const reveal=createReveal()
const soundtrack=new Audio()
soundtrack.preload='none'

const titles=[
  ['KILL Line · One More Day','又要到饭了：斩杀线'],
  ['Inside the frame','画框里的眼睛'],
  ['Los Angeles · Afterglow','洛杉矶 · 落日余晖']
]
function local(en,zh){return chinese?zh:en}
function label(node,value,tooltip=false){
  node.setAttribute('aria-label',value)
  if(tooltip)node.title=value
}
function soundLabel(){
  audio.setAttribute('aria-pressed',String(enabled))
  label(audio,enabled?local('Mute','关闭声音'):local('Turn on sound','开启声音'),true)
}
function translate(){
  root.lang=chinese?'zh-Hans':'en'
  document.title=local('Oddframe Works · Halfbeat','Oddframe Works · Halfbeat 的独立创作')
  label(language,local('切换到中文','Switch to English'),true)
  label(replay,local('Replay opening','重播开场'),true)
  label(wink,local('Make Halfbeat blink','让 Halfbeat 眨眨眼'))
  label($('nav'),local('Main','主导航'))
  cover.forEach((node,i)=>label(node,local(...titles[i])))
  soundLabel()
  site?.refresh()
}
translate()
language.onclick=()=>{
  chinese=!chinese
  remember('lang',chinese?'zh':'en')
  translate()
}

// Only ask the browser for audio after opt-in. Seek to the same point if
// enabled in the middle of the opening. Replays are genuine user gestures.
let soundId=0
function stopSound(){
  ++soundId
  soundtrack.pause()
  site?.mute()
}
function playSound(at=0){
  if(!enabled)return
  const id=++soundId
  const src=narrow.matches?'art/mobile.m4a':'art/desktop.m4a'
  if(soundtrack.getAttribute('src')!==src)soundtrack.src=src
  soundtrack.volume=.86
  soundtrack.currentTime=at
  soundtrack.play().catch(()=>{
    if(id!==soundId)return
    enabled=false; soundLabel()
  })
}
audio.onclick=()=>{
  enabled=!enabled
  remember('sound',enabled?'on':'off')
  soundLabel()
  if(!enabled)stopSound()
  else if(site?.away)site.sound('eye')
  else if(!active||!started)playSound(narrow.matches?4.78:4.44)
  else playSound(Math.min(6.3,(performance.now()-started)/1000))
}

// Pointer-driven gaze and occasional blinks. A resting page needs no frame loop.
let gazeX=0,gazeY=0,toX=0,toY=0,eyeFrame=0,blinkAt=null,blinkTimer,returnTimer
let lastEye=0,homeTime=0
function eyeTick(now){
  eyeFrame=0
  if(!scene||active||document.hidden||site?.away)return
  const t=blinkAt===null?10:(now-blinkAt)/1000
  const blink=smooth(0,.078,t)*(1-smooth(.097,.248,t))
  const factor=1-Math.exp(-Math.min(45,now-lastEye)/74)
  lastEye=now
  gazeX+=(toX-gazeX)*factor
  gazeY+=(toY-gazeY)*factor
  scene.gaze(6.5+(now-homeTime)/1000,gazeX,gazeY,blink)
  if(t>.25)blinkAt=null
  if(blinkAt!==null || Math.abs(toX-gazeX)+Math.abs(toY-gazeY)>.004)wake()
}
function wake(){if(!eyeFrame)eyeFrame=requestAnimationFrame(eyeTick)}
function scheduleBlink(){
  clearTimeout(blinkTimer)
  if(!reduced.matches&&!active&&!document.hidden&&!site?.away)
    blinkTimer=setTimeout(blink,4300+Math.random()*4600)
}
function blink(){
  if(!scene)return
  if(active){
    if(!root.classList.contains('arriving'))return
    finish(true)
  }
  blinkAt=performance.now()
  wake()
  scheduleBlink()
}
function recenter(){toX=toY=0;wake()}
function follow(e){
  if(!scene||reduced.matches||site?.away)return
  if(active){
    if(!started||performance.now()-started<5450)return
    finish()
  }
  const position=scene.lookAt(e.clientX,e.clientY)
  toX=position[0];toY=position[1]
  wake()
  clearTimeout(returnTimer)
  returnTimer=setTimeout(recenter,e.pointerType==='touch'?1050:2400)
}
wink.onclick=()=>{blink();if(enabled&&soundtrack.paused)playSound(narrow.matches?4.78:4.44)}
window.addEventListener('pointermove',follow,{passive:true})
window.addEventListener('pointerdown',follow,{passive:true})
document.documentElement.addEventListener('pointerleave',recenter)

function lock(value){
  for(const node of all('main,.replay,.nav-link,.language'))node.inert=value
}
function finish(interrupted=false){
  if(interrupted)stopSound()
  if(active)remember('intro.v2','seen')
  ++run
  active=false;started=0
  cancelAnimationFrame(playFrame)
  reveal.clear()
  lock(false)
  const focusWasSkip=document.activeElement===skip
  root.classList.remove('opening','arriving','playing')
  if(scene){
    if(!site?.away){
      scene.resize(false)
      scene.draw(6.5)
    }
    root.classList.add('ready')
  }
  clearTimeout(window.firstPaintGuard)
  if(focusWasSkip)replay.focus({preventScroll:true})
  homeTime=performance.now()
  scheduleBlink()
}
async function begin(){
  if(!scene)return
  const id=++run
  active=true;started=0
  clearTimeout(blinkTimer);clearTimeout(returnTimer)
  gazeX=gazeY=toX=toY=0;blinkAt=null
  window.scrollTo(0,0)
  lock(true)
  root.classList.remove('arriving','playing')
  root.classList.add('opening')
  scene.resize(true)
  scene.draw(0)
  reveal.start()
  root.classList.add('ready','playing')
  clearTimeout(window.firstPaintGuard)
  // On replay, keep audio in the click gesture while the paper layers decode.
  if(enabled)playSound()
  try {await scene.assemble()}
  catch(err){console.error(err); if(id===run)finish(true);return}
  if(id!==run){if(!active)scene.draw(6.5);return}
  started=performance.now()
  if(enabled&&!soundtrack.paused)soundtrack.currentTime=0
  function tick(now){
    if(id!==run)return
    const time=Math.max(0,(now-started)/1000)
    if(time>=6.5){finish();return}
    scene.draw(time)
    if(time>=3.12)reveal.draw(time)
    if(time>=3.88&&!root.classList.contains('arriving')){
      root.classList.add('arriving')
      lock(false)
    }
    playFrame=requestAnimationFrame(tick)
  }
  playFrame=requestAnimationFrame(tick)
}
replay.onclick=()=>{
  if(site?.away){site.home();return}
  if(!scene)return
  if(active)finish(true)
  begin()
}
skip.onclick=()=>finish(true)
window.addEventListener('keydown',e=>{
  if(active&&['Escape','Enter',' '].includes(e.key)&&
    (e.key==='Escape'||e.target===document.body)){e.preventDefault();finish(true)}
})
window.addEventListener('wheel',e=>{if(active&&Math.abs(e.deltaY)>3)finish(true)},{passive:true})
window.addEventListener('touchmove',()=>{if(active)finish(true)},{passive:true})
function measure(){
  if(!scene||site?.away)return
  reveal.resize()
  scene.resize(active)
  if(!active){scene.draw(6.5);wake()}
}
window.addEventListener('resize',measure)
reduced.addEventListener('change',()=>{
  if(reduced.matches&&active)finish(true)
  recenter();scheduleBlink()
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopSound();clearTimeout(blinkTimer)}
  else {
    if(active&&started){
      const t=(performance.now()-started)/1000
      if(t>=6.5)finish()
      else if(enabled)playSound(t)
    }
    scheduleBlink()
  }
})
window.addEventListener('pagehide',stopSound)
site=createSections({
  local,narrow,reduced,enabled:()=>enabled,
  leave(){
    if(active)finish(true)
    stopSound()
    clearTimeout(blinkTimer)
    clearTimeout(returnTimer)
  },
  landed(){measure();recenter();scheduleBlink()}
})
if(active)lock(true)
try{
  scene=await createScene()
  if(active)await begin()
  else finish()
}catch(error){
  console.error('Portrait unavailable',error)
  scene=null
  root.classList.remove('ready')
  finish(true)
}
