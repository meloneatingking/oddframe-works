// One modal for a single print or a sequence. The caller owns the history entry.
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
const padded=n=>String(n).padStart(2,'0')
const ease='cubic-bezier(.22,.76,.24,1)'
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

export function openGallery(options) {
  const {local,sound,close,narrow,source}=options
  const count=options.images.length
  const album=count>1
  // Window light is the untrimmed 1254px square painting. Its margins
  // belong to the source image, not the visible bounds of the frame.
  const framed=!album && !!source?.closest('[data-post="window-light"]')
  let current=clamp(options.index ?? 0,0,count-1)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const events=new AbortController()
  const on=(target,name,fn)=>target.addEventListener(name,fn,{signal:events.signal})
  const dialog=document.createElement('dialog')
  dialog.className='og-gallery'
  dialog.classList.toggle('og-album',album)
  dialog.classList.toggle('og-window',framed)
  dialog.setAttribute('aria-modal','true')
  dialog.innerHTML=`
    <div class="og-veil"></div>
    <button type="button" class="og-close" autofocus><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M2 2L26 26 M26 2L2 26"/></svg></button>
    <div class="og-stage" role="button" tabindex="0"><div class="og-track"></div></div>
    <div class="og-info" aria-live="polite" aria-atomic="true">
      <div class="og-title"></div><p class="og-caption"></p>
    </div>
    <button type="button" class="og-prev"><svg viewBox="0 0 20 36" aria-hidden="true"><path d="M18 2L2 18L18 34"/></svg></button>
    <button type="button" class="og-next"><svg viewBox="0 0 20 36" aria-hidden="true"><path d="M2 2L18 18L2 34"/></svg></button>
    <div class="og-count"><b></b> / <span></span></div>
    <div class="og-thumbs" role="group"></div>`
  const find=name=>dialog.querySelector('.og-'+name)
  const stage=find('stage'),track=find('track'),veil=find('veil'),strip=find('thumbs')
  const prev=find('prev'),next=find('next'),exit=find('close')
  const title=find('title'),caption=find('caption'),number=find('count')
  const slides=[],thumbs=[]
  let requested=false,exiting=false,flight,finished,sourceMask,resetTimer
  const held=new Map()
  let drag,tap,scale=1,x=0,y=0
  const css=(key,value)=>dialog.style.setProperty('--og-'+key,value)

  for(const [i,item] of options.images.entries()) {
    const photo=new Image()
    photo.draggable=false
    photo.fetchPriority=i===current?'high':'low'
    photo.src=item.src
    slides.push(photo)
    track.append(photo)
    if(album) {
      const thumb=document.createElement('button')
      thumb.type='button'
      const miniature=photo.cloneNode()
      miniature.alt=''
      thumb.append(miniature)
      strip.append(thumb)
      thumbs.push(thumb)
      on(thumb,'click',()=>go(i))
    }
  }

  function label(node,value){node.setAttribute('aria-label',value)}
  function zoomLabel(){
    const action=scale>1?local('Zoom out','缩小'):local('Zoom in','放大')
    label(stage,[slides[current].alt,action].filter(Boolean).join(' · '))
    stage.setAttribute('aria-pressed',String(scale>1))
  }
  function refresh(update) {
    if(exiting)return
    if(update)options={...options,...update}
    const name=options.title||''
    const [first,...rest]=name.split('·')
    title.textContent=first.trim()
    if(rest.length){
      const dot=document.createElement('span'),sub=document.createElement('em')
      dot.textContent=' · '
      sub.textContent=rest.join('·').trim()
      title.append(dot,sub)
    }
    label(dialog,name||local('Image viewer','看图'))
    label(exit,local('Close','关闭'))
    label(prev,local('Previous image','上一张'))
    label(next,local('Next image','下一张'))
    label(strip,local('Choose an image','选择图片'))
    for(const [i,img] of slides.entries()) {
      img.alt=options.images[i].alt||''
      img.setAttribute('aria-hidden',String(i!==current))
      if(!album)continue
      label(thumbs[i],local(`Image ${i+1} of ${count}`,`第 ${i+1} 张，共 ${count} 张`))
      thumbs[i].setAttribute('aria-current',String(i===current))
    }
    zoomLabel()
    if(!album)return
    const item=options.images[current]
    caption.textContent=item.caption??item.alt
    number.firstElementChild.textContent=padded(current+1)
    number.lastElementChild.textContent=padded(count)
    prev.setAttribute('aria-disabled',String(current===0))
    next.setAttribute('aria-disabled',String(current===count-1))
    const btn=thumbs[current]
    if(btn.offsetLeft<strip.scrollLeft||btn.offsetLeft+btn.offsetWidth>strip.scrollLeft+strip.clientWidth)
      strip.scrollLeft=btn.offsetLeft-(strip.clientWidth-btn.offsetWidth)/2
  }

  // Match the grid crop with a clipped, uniformly scaled print. For an album
  // closing on a later slide, dissolve into its original cover on the way in.
  function fly(inward) {
    const duration=reduced.matches?0:inward?565:410
    const timing={duration,easing:inward?ease:'cubic-bezier(.39,.02,.27,1)',fill:'backwards'}
    const rect=source?.isConnected&&source.getBoundingClientRect()
    const frame={transform:getComputedStyle(stage).transform,clipPath:scale>1?'inset(-250%)':'inset(0%)'}
    let origin={opacity:0}
    if(duration&&rect?.width&&rect.height&&rect.bottom>0&&rect.top<innerHeight) {
      const w=stage.offsetWidth,h=stage.offsetHeight
      const crop=framed&&source.querySelector('img')?.getBoundingClientRect()
      const k=crop?.width ? crop.width/slides[0].offsetWidth : Math.max(rect.width/w,rect.height/h)
      const dx=rect.left+rect.width/2-dialog.clientWidth/2
      const dy=rect.top+rect.height/2-(stage.offsetTop+h/2)
      const cx=Math.max(0,(w-rect.width/k)/2),cy=Math.max(0,(h-rect.height/k)/2)
      origin={transform:`translate(${dx}px,${dy}px) scale(${k})`,clipPath:`inset(${cy}px ${cx}px)`}
      // Keep its layout box for the return flight, without a second copy visible below.
      if(inward)sourceMask=source.animate({opacity:[0,0]},{duration:1,fill:'both'})
      if(source.currentSrc&&source.currentSrc!==slides[current].currentSrc) {
        const cover=new Image()
        cover.src=source.currentSrc
        cover.className='og-cover'
        cover.alt=''
        Object.assign(cover.style,{left:cx+'px',top:cy+'px',width:w-2*cx+'px',height:h-2*cy+'px'})
        stage.append(cover)
        const fade=cover.animate(inward?[{opacity:1},{opacity:0,offset:.55},{opacity:0}]:
          [{opacity:0},{opacity:0,offset:.44},{opacity:1}],timing)
        fade.finished.then(()=>cover.remove(),()=>cover.remove())
      }
    }
    const opacity=getComputedStyle(veil).opacity
    veil.animate({opacity:inward?[0,opacity]:[opacity,0]},timing)
    return stage.animate(inward?[origin,frame]:[frame,origin],timing)
  }

  function dismiss(){
    if(requested||exiting)return
    requested=true
    close()
  }
  function destroy(){
    if(exiting)return finished
    exiting=true
    sound('close')
    held.clear()
    clearTimeout(resetTimer)
    dialog.classList.remove('og-dragging','og-shown')
    flight?.finish()
    slides[current].style.transform=''
    const end=()=>{
      events.abort()
      sourceMask?.cancel()
      dialog.close()
      dialog.remove()
    }
    if(reduced.matches||!dialog.open)end()
    else finished=fly(false).finished.then(end,end)
    return finished
  }

  // Gestures use coordinates relative to the centre of the untransformed print.
  // Limit travel to its own bounds, even if it has a different aspect ratio.
  function setView(z,tx,ty){
    const wasZoomed=scale>1
    scale=clamp(z,1,5)
    const img=slides[current]
    const fit=Math.min(stage.clientWidth/(img.naturalWidth||1),stage.clientHeight/(img.naturalHeight||1))
    const mx=fit*(img.naturalWidth||1)*(scale-1)/2
    const my=fit*(img.naturalHeight||1)*(scale-1)/2
    x=clamp(tx,-mx,mx)
    y=clamp(ty,-my,my)
    img.style.transform=scale===1?'':`translate3d(${x}px,${y}px,0) scale(${scale})`
    if(wasZoomed!==(scale>1)){
      // Let the print shrink in full view before clipping it back to the rail.
      clearTimeout(resetTimer)
      const reset=!reduced.matches&&scale===1&&!held.size
      dialog.classList.toggle('og-resetting',reset)
      if(reset)resetTimer=setTimeout(()=>dialog.classList.remove('og-resetting'),460)
      dialog.classList.toggle('og-zoomed',scale>1)
      zoomLabel()
    }
  }
  function toggleZoom(point={x:0,y:0}) {
    if(exiting)return
    flight?.finish()
    if(scale>1)setView(1,0,0)
    else setView(2.25,-point.x*1.53,-point.y*1.53)
    sound('zoom')
  }
  function straighten(){
    track.style.transform=`translate3d(calc(${-current*100}% - ${current} * var(--og-gap)),0,0)`
    stage.style.transform=''
    veil.style.opacity=''
    dialog.classList.remove('og-pulling')
  }
  function go(index){
    if(exiting||requested||!album)return
    flight?.finish()
    const before=current
    tap=null
    setView(1,0,0)
    current=clamp(index,0,count-1)
    if(current!==before)dialog.classList.remove('og-resetting')
    straighten()
    if(before===current)return
    refresh()
    sound('swipe')
    if(!reduced.matches) {
      const dir=Math.sign(current-before)
      caption.animate([{transform:`translateX(${dir*16}px)`,opacity:0},{transform:'none',opacity:1}],{duration:365,easing:ease})
      number.firstElementChild.animate([{transform:`translateY(${dir*9}px)`,opacity:0},{transform:'none',opacity:1}],{duration:325,easing:ease})
    }
  }
  function layout(){
    if(exiting)return
    dialog.classList.toggle('og-phone',narrow.matches&&innerHeight>innerWidth)
    const art=slides[0]
    css('ratio',art.naturalWidth?art.naturalWidth/art.naturalHeight:album?1.5:.9)
    if(held.size)cancelDrag()
    if(scale>1)setView(scale,x,y)
  }

  function point(e){
    return {x:e.clientX-dialog.clientWidth/2,y:e.clientY-(stage.offsetTop+stage.clientHeight/2)}
  }
  function pinch(){
    const [a,b]=held.values()
    return {span:Math.max(1,distance(a,b)),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
  }
  function down(e) {
    if(exiting||requested||e.button!==0||held.size>=2||e.target.closest('button,.og-thumbs'))return
    flight?.finish()
    const p=point(e)
    held.set(e.pointerId,p)
    if(e.isTrusted)dialog.setPointerCapture(e.pointerId)
    dialog.classList.add('og-dragging')
    if(held.size===2){
      tap=null
      straighten()
      drag={mode:'pinch',...pinch(),scale,x0:x,y0:y}
    }else{
      drag={mode:'wait',...p,x0:x,y0:y,time:e.timeStamp,art:stage.contains(e.target),bg:e.target===veil||e.target===dialog}
    }
  }
  function move(e) {
    if(!held.has(e.pointerId))return
    const p=point(e)
    held.set(e.pointerId,p)
    if(drag.mode==='pinch'){
      const pair=pinch(),z=clamp(drag.scale*pair.span/drag.span,1,5)
      if(!drag.sounded&&Math.abs(z-drag.scale)>.12){
        sound('zoom')
        drag.sounded=true
      }
      setView(z,pair.x-(drag.x-drag.x0)*z/drag.scale,pair.y-(drag.y-drag.y0)*z/drag.scale)
      return
    }
    const dx=p.x-drag.x,dy=p.y-drag.y
    if(drag.mode==='wait'&&Math.hypot(dx,dy)>6){
      tap=null
      if(scale>1)drag.mode='pan'
      else if(Math.abs(dx)>Math.abs(dy))drag.mode=album?'slide':'ignore'
      else drag.mode=dy>0?'pull':'ignore'
    }
    if(drag.mode==='pan')setView(scale,drag.x0+dx,drag.y0+dy)
    if(drag.mode==='slide'){
      const edge=(current===0&&dx>0)||(current===count-1&&dx<0)
      const travel=clamp(dx,-stage.clientWidth,stage.clientWidth)*(edge ? .17 : 1)
      track.style.transform=`translate3d(calc(${-current*100}% - ${current} * var(--og-gap) + ${travel}px),0,0)`
    }
    if(drag.mode==='pull'){
      const d=clamp(dy/(innerHeight*.2),0,1)
      dialog.classList.toggle('og-pulling',d>.14)
      stage.style.transform=`translate(${dx*.18}px,${Math.max(0,dy)}px) scale(${1-.19*d})`
      veil.style.opacity=1-.35*d
    }
  }
  function up(e){
    if(!held.has(e.pointerId))return
    const p=point(e),dx=p.x-drag.x,dy=p.y-drag.y
    const ms=Math.max(1,e.timeStamp-drag.time)
    held.delete(e.pointerId)
    if(held.size){
      drag={mode:'pan',...held.values().next().value,x0:x,y0:y}
      return
    }
    dialog.classList.remove('og-dragging')
    if(drag.mode==='wait'&&ms<500){
      if(drag.bg&&e.pointerType==='mouse')dismiss()
      else if(drag.art&&e.pointerType==='mouse')toggleZoom(p)
      else if(tap&&e.timeStamp-tap.time<340&&distance(p,tap)<38){
        tap=null
        toggleZoom(p)
      }else tap={...p,time:e.timeStamp}
    }else if(drag.mode==='slide'){
      const flip=Math.abs(dx)>stage.clientWidth*.18||Math.abs(dx)>24&&Math.abs(dx/ms)>.4
      go(flip?current-Math.sign(dx):current)
    }else if(drag.mode==='pull'){
      if(dy>Math.min(innerHeight*.13,110)||dy>36&&dy/ms>.52)dismiss()
      else straighten()
    }else if(scale<1.04)setView(1,0,0)
  }
  function cancelDrag(){
    held.clear()
    tap=null
    dialog.classList.remove('og-dragging')
    straighten()
  }
  function key(e) {
    if(e.ctrlKey||e.altKey||e.metaKey||requested||exiting)return
    if(e.key==='Escape')dismiss()
    else if(e.key==='ArrowRight'&&album)go(current+1)
    else if(e.key==='ArrowLeft'&&album)go(current-1)
    else if(e.key==='Home'&&album)go(0)
    else if(e.key==='End'&&album)go(count-1)
    else if(e.key==='+'||e.key==='=')setView(scale*1.35,x,y)
    else if(e.key==='-')setView(scale/1.35,x,y)
    else if(e.key==='0')setView(1,0,0)
    else if((e.key===' '||e.key==='Enter')&&e.target===stage)toggleZoom()
    else return
    e.preventDefault()
    e.stopPropagation()
  }
  on(dialog,'cancel',e=>{e.preventDefault();dismiss()})
  on(dialog,'keydown',key)
  on(dialog,'pointerdown',down)
  on(dialog,'pointermove',move)
  on(dialog,'pointerup',up)
  on(dialog,'pointercancel',cancelDrag)
  on(dialog,'lostpointercapture',e=>{if(held.has(e.pointerId))cancelDrag()})
  on(stage,'click',e=>{if(e.detail===0)toggleZoom()})
  on(prev,'click',()=>go(current-1))
  on(next,'click',()=>go(current+1))
  on(exit,'click',dismiss)
  on(window,'resize',layout)
  on(narrow,'change',layout)
  on(slides[0],'load',layout)
  document.body.append(dialog)
  layout()
  straighten()
  dialog.showModal()
  refresh()
  sound('open')
  flight=fly(true)
  dialog.classList.add('og-shown')
  return {destroy,refresh}
}
