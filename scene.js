import { createEye } from './eye.js'
import { cuts } from './cuts.js'

const $ = s => document.querySelector(s)
const {min, max, sin, cos, PI} = Math
export const lerp = (a,b,p) => a+(b-a)*p
export const ramp = (a,b,t) => max(0,min(1,(t-a)/(b-a)))
export const smooth = (a,b,t) => { const x=ramp(a,b,t); return x*x*(3-2*x) }
function dolly(a,b,t){
  const x=ramp(a,b,t)
  const q=.37*x + .63*(1-(1-x)**2*(1-.30*x))
  return q**3*(10+q*(-15+6*q))
}
export const narrow = matchMedia($('picture source').media)

function canvas(w,h){
  const node=document.createElement('canvas')
  node.width=w; node.height=h
  return node
}
function load(src){
  const img=new Image()
  img.src=src
  return img.decode().then(()=>img)
}

// Split one decoded illustration, once per showing, with a lossless index map.
// Overlap adjacent edges by a pixel, so rotation never leaves a light seam.
function buildLayers(face,map) {
  const size=1254
  const source=canvas(size,size).getContext('2d',{willReadFrequently:true})
  source.drawImage(map,0,0)
  const mask=source.getImageData(0,0,size,size).data
  source.clearRect(0,0,size,size)
  source.drawImage(face,0,0)
  const pixels=new Uint32Array(source.getImageData(0,0,size,size).data.buffer)
  source.canvas.width=1
  return cuts.map((cut,index)=>{
    const [end,duration,x,y,spin,rx,ry,bow,cx,cy,l,t,w,h]=cut
    const node=canvas(w+2,h+2),ctx=node.getContext('2d')
    const image=ctx.createImageData(w+2,h+2),out=new Uint32Array(image.data.buffer)
    const tag=index*12
    for(let row=0;row<h+2;++row){
      const y=t+row-1
      if(y<=0||y>=size-1) continue
      let j=row*(w+2)
      for(let col=0;col<w+2;++col,j++){
        const i=y*size+l+col-1, m=i*4
        if(!pixels[i]) continue
        if(mask[m]===tag||mask[m-4]===tag||mask[m+4]===tag||
           mask[m-5016]===tag||mask[m+5016]===tag||mask[m-5020]===tag||
           mask[m+5020]===tag||mask[m-5012]===tag||mask[m+5012]===tag) out[j]=pixels[i]
      }
    }
    ctx.putImageData(image,0,0)
    node.style.opacity=0
    return {node,end,duration,x,y,spin,rx,ry,bow,cx,cy,l:l-1,t:t-1}
  })
}

// A CSS perspective projection of rigid paper planes. The pivot of each is
// fixed in the coordinates of the source print, including the last yellow tile.
function fly(layer,time,phone){
  const {node,end,duration,x,y,spin,rx,ry,bow,cx,cy,l,t}=layer
  const u=ramp(end-duration,end,time),v=1-u
  if(u===0) return
  const q=end===1.9 ? v*v*(.83+.17*v)+.046*v*u :
    (1+.8*u)*v**3 - .013*Math.exp(-(((u-.822)/.086)**2))*smooth(1,.9,u)
  const b=sin(PI*(1-q)),turn=q+.105*b
  const fx=phone?x*.74:x, fy=phone?y*1.15:y
  const dx=cx-622+fx*q-bow*fy*b/780
  const dy=cy-632+fy*q+bow*fx*b/780-74*b
  const z=240*q+145*b
  const tilt=rx*turn*PI/180, tiltY=ry*turn*PI/180
  const light=1-.23*(1-cos(tilt)*cos(tiltY))+.12*(-sin(tiltY)+sin(tilt))-.08*q
  node.style.opacity=smooth(0,.24,u)
  node.style.filter=u<.85?'brightness('+light+') drop-shadow(6px 10px 8px rgba(0,0,0,'+(.68*smooth(1,.56,u))+'))':''
  node.style.transform='perspective(2160px) translate3d('+dx+'px,'+dy+'px,'+z+'px) '+
    'rotateZ('+spin*turn+'deg) rotateY('+ry*turn+'deg) rotateX('+rx*turn+'deg) translate('+(l-cx)+'px,'+(t-cy)+'px)'
}

const desktop = {
  lines:[[[-720,344],[-553,102],[-625,28],[-310,-116]],[[360,-171],[697,-307],[568,-13]]],
  // Landing coordinates are relative to the final portrait centre.
  endLines:[[[-363,240],[-310,158],[-356,77],[-183,0]],[[198,-138],[400,-162],[291,37]]],
  shards:[[-733,-434,133,37,.45,-1.2,.32],[-792,125,75,27,-.17,1,.40],[-660,383,120,39,-.59,1.2,.71],
    [712,-224,87,28,-.65,-1,.7],[820,125,125,40,-.36,-1,.3],[567,387,44,20,.84,2,.6]],
  endShards:[[-788,-323],[-489,391],[-425,227],[367,17],[407,167],[153,207]]
}
const mobile = {
  lines:[[[-262,508],[-390,277],[-409,128],[-277,83]],[[211,-385],[386,-452],[405,-174]]],
  endLines:[[[-291.5,223],[-250.5,150],[-295.5,62],[-219.5,33]],[[212.5,-113],[335.5,-148],[254.5,45]]],
  shards:[[-251,-540,104,32,.4,-1.2,.32],[-375,-228,56,18,-.17,1,.4],[-343,495,96,31,-.59,1.2,.71],
    [332,-499,74,25,-.65,-1,.7],[325,414,98,38,-.36,-1,.3],[90,610,43,16,.84,2,.6]],
  endShards:[[-253.5,-236],[-305.5,-83],[-324.5,197],[310.5,6],[323.5,155],[111.5,74]]
}

function hash(n){
  let i=Math.imul(n^(n>>>16),0x7feb352d)
  i=Math.imul(i^(i>>>15),0x846ca68b)
  return ((i^(i>>>16))&65535)/65535
}

// Small, paper-textured fragments around the frame.
function makeShards(phone){
  const colors=phone?['#1c5b5f','#b13419','#24619a','#ed4921','#317c83','#832819']:
    ['#1c5b5f','#b13419','#1c4b78','#e0441e','#1b656f','#832819']
  return colors.map(color=>{
    const sheet=canvas(270,100),pen=sheet.getContext('2d')
    pen.fillStyle=color
    pen.beginPath();pen.moveTo(0,0);pen.lineTo(270,75);pen.lineTo(93,100);pen.closePath();pen.fill()
    const img=pen.getImageData(0,0,270,100)
    for(let i=0;i<27000;i++){
      const m=.79+.52*(hash(i)-.5)+.18*sin(i/370+hash(i%270))
      for(let k=0;k<3;k++) img.data[4*i+k]*=m
    }
    pen.putImageData(img,0,0)
    return sheet
  })
}

function surround(ctx,g,t,clock,shards){
  const {phone,w,h,x,y,scale,start}=g
  const {lines,endLines,endShards}=phone?mobile:desktop
  const from=phone?start*1080/887:start, to=scale/(phone?.473:.483)
  const inhale=smooth(2.29,4.3,clock)
  const p=phone?dolly(3.01,4.17,t):dolly(3.06,4.43,t)
  ctx.clearRect(0,0,w,g.canvasHeight)
  ctx.lineWidth=max(.72,lerp(from,to,p)*1.62)
  ctx.globalAlpha=smooth(.11,.47,clock)*(1-.35*smooth(1.31,2.31,clock))*(.85+(phone?.63:.26)*p)
  ctx.strokeStyle='#e9a633'
  lines.forEach((points,i)=>{
    let prevX,prevY
    points.forEach(([xx,yy],j)=>{
      const [ex,ey]=endLines[i][j]
      const px=lerp(w/2+from*xx*(1+.045*inhale),x+to*ex,p)
      const py=lerp(h/2+from*yy,y+to*ey,p)
      if(j){
        const a=(i?.30:.38)+.226*(j-1),r=smooth(a,a+.247,clock)
        ctx.beginPath();ctx.moveTo(prevX,prevY)
        ctx.lineTo(lerp(prevX,px,r),lerp(prevY,py,r));ctx.stroke()
      }
      prevX=px;prevY=py
    })
  })
  const shapes=(phone?mobile:desktop).shards
  shapes.forEach(([sx,sy,len,wid,spin,turn,z],j)=>{
    const r=smooth(.13+j*.045,.98+j*.084,clock)
    const k=phone?dolly(2.98+.009*j,4.118+.012*j,t):dolly(3.004+.024*j,4.49+.037*j,t)
    let alpha=smooth(0,.30,r)*(.97-.25*smooth(1.6,2.8,clock))
    if(j===1||j===5||(phone&&j===0))alpha*=1-smooth(3.03,3.59,t)
    if(alpha<=0)return
    let angle=spin+turn*(1-r)+.06*cos(clock*1.67+j)*r*(1-.71*k)+k*([.39,-.4,-.58,-.60,-.38,.7][j]-spin)
    if(phone&&(j===3||j===4))angle+=PI
    const [endX,endY]=endShards[j]
    const a=w/2+from*(sx*(.23+.77*r+.079*z*inhale)+6*cos(clock+j))
    const b=h/2+from*(sy*(.52+.48*r)+sin(PI*r)*turn*118+7*sin(clock+j*2))
    const sc=lerp(from,to,k)
    const margin=phone?0:Math.max(0,x+to*463-w+8)
    const px=lerp(a,x+to*(endX+2.7*cos(1.4*clock+j))-(j===4?margin:0),k)+sc*(phone?(j===3?48:j===2?-23:0):0)*sin(PI*k)
    const py=lerp(b,y+to*(endY+2.2*sin(1.4*clock+2*j)),k)-sc*36*sin(PI*k)
    const reduction=[1.45,.6,.83,.78,.85,.5][j]
    const d=len*sc*(.33+.67*r)*lerp(1,reduction,k)
    const hh=wid*sc*(.4+.6*r)*lerp(1,.78*reduction,k)
    ctx.save();ctx.globalAlpha=min(1,alpha+(phone?.26:.12)*k)
    ctx.translate(px,py);ctx.rotate(angle)
    ctx.drawImage(shards[j],-d/2,-.75*hh,d,hh);ctx.restore()
  })
  for(let j=0;j<75;j++){
    const a=j*2.39996,dist=255+hash(j+361)*678
    const age=ramp(.23+hash(j+7)*.84,1.95,clock),tr=1-(1-age)**3
    const px=lerp(w/2+from*(cos(a)*dist*tr*(phone?.51:1)+6*sin(j+2*clock)),x+to*cos(a)*dist*(phone?.405:.63),p)
    const py=lerp(h/2+from*(sin(a)*dist*tr*(phone?.76:.71)+10*sin(clock+j*.9)-3*clock),y+to*sin(a)*dist*(phone?.282:.34),p)
    ctx.globalAlpha=smooth(.02,.27,age)*(.60-.34*tr)*(1-.57*p)
    ctx.fillStyle=j%4===0?'#268182':'#f89322';ctx.beginPath()
    ctx.arc(px,py,(.48+hash(j+23)*1.8)*lerp(from,to,p),0,2*PI);ctx.fill()
  }
  ctx.globalAlpha=1
}

export async function createScene(){
  const stage=$('.stage'), head=$('.portrait'),print=$('.print'),pieces=$('.pieces')
  const air=$('.air'),ctx=air.getContext('2d')
  const seal=$('.seal'),face=$('.print img')
  const eye=$('.eye').getContext('2d')
  eye.translate(-735,-493)
  const [plate]=await Promise.all([load('art/eye.png'),face.decode(),seal.decode()])
  const renderEye=createEye(plate)
  let layers=[],g,shards

  function resize(opening){
    const spot=$('#landing').getBoundingClientRect()
    const hero=$('.hero').getBoundingClientRect()
    const w=document.documentElement.clientWidth,h=window.innerHeight
    const phone=narrow.matches
    const scale=spot.width/1254
    const x=spot.left+window.scrollX+622*scale, y=spot.top+window.scrollY+632*scale
    const start=phone?min(w/1080,h/1240):min(h/1080,w/1200)
    if(!g||g.phone!==phone)shards=makeShards(phone)
    const canvasHeight=Math.ceil(max(opening?h:0,hero.bottom+window.scrollY))
    g={phone,w,h,x,y,start,scale,canvasHeight}
    const ratio=min(2,window.devicePixelRatio||1,Math.sqrt(5000000/(w*canvasHeight)))
    stage.style.height=canvasHeight+'px'
    air.width=Math.round(w*ratio);air.height=Math.round(canvasHeight*ratio)
    ctx.setTransform(air.width/w,0,0,air.height/canvasHeight,0,0)
  }
  async function assemble(){
    const map=await load('art/cuts.png')
    layers=buildLayers(face,map)
    pieces.replaceChildren(...layers.map(l=>l.node))
  }
  function gaze(t,x=0,y=0,blink=0){
    eye.clearRect(735,493,152,245)
    renderEye(eye,t,x,y,blink,g.phone)
  }
  function draw(t){
    const {phone,w,h,x,y,scale,start}=g
    const clock=t<1.5?t*1.9/1.5:t+.4
    const progress=smooth(2.25,3.68,clock)
    const z=phone?dolly(2.955,4.12,t):dolly(2.997,4.32,t)
    const dx=phone?dolly(3.02,4.18,t):dolly(3.035,4.319,t)
    const dy=phone?dolly(3.02,4.17,t):dolly(3.025,4.455,t)
    const forward=(phone?.745:.789)+.035*smooth(.25,1.87,clock)+(phone?.095:.089)*smooth(2.28,3.70,clock)
    const scl=lerp(start*forward,scale,z)
    const px=lerp(w/2-(phone?6.09:12)*start*progress,x,dx)
    const py=lerp(h/2,y,dy)+(phone?0:43*dy*(1-dy)*start)
    head.style.transform='translate3d('+px+'px,'+py+'px,0) scale('+scl+')'
    seal.hidden=clock>.58
    if(!seal.hidden){
      const d=smooth(.305,.667,clock)
      const sw=210*start*((phone?.86:.74)+.085*smooth(-.17,.47,clock)-.055*d)
      seal.style.width=sw+'px'
      seal.style.transform='translate('+(w/2-sw/2)+'px,'+(h/2-sw*60/210)+'px) rotate('+d*.1+'rad)'
      seal.style.opacity=1-smooth(.361,.576,clock)
    }
    surround(ctx,g,t,clock,shards)
    print.hidden=t<1.5
    if(t<1.5) layers.forEach(layer=>fly(layer,clock,phone))
    else if(layers.length){
      pieces.replaceChildren()
      layers.forEach(({node})=>{node.width=1})
      layers=[]
    }
    gaze(t)
  }
  function lookAt(clientX,clientY){
    const {x,y,scale}=g
    const dx=clientX+window.scrollX-x-186*scale
    const dy=clientY+window.scrollY-y+15*scale
    const d=Math.hypot(dx,dy,70*scale)
    return [dx/d,dy/d]
  }
  return {resize,assemble,draw,gaze,lookAt}
}
