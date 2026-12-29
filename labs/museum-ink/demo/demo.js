'use strict';
// A small, self-contained slice of Museum Ink. No connection to a private passport.
(() => {
const $ = s => document.querySelector(s)
const main = $('main'), nav = $('nav'), dialog = $('dialog')
const film = new URLSearchParams(location.search).has('film')
if (film) document.documentElement.classList.add('film')
const places = {
  met: {city:'New York', name:'The Met', full:'The Metropolitan Museum of Art', keywords:'NYC metropolitan 大都会 大都會'},
  getty: {city:'Los Angeles', name:'Getty Center', full:'The J. Paul Getty Museum', keywords:'LA Getty Center 盖蒂 蓋蒂'}
}
const vincent = 'Vincent van Gogh'
const works = {
  wheat:{title:'Wheat Field with Cypresses',artist:vincent,year:1889,place:'met',img:'met-436535',prompt:'Follow the cypress on the right. Can you find a cloud that curls the same way?',detail:'The clouds seem to move. But look down at the wheat. The wind is there, too.',keywords:'麦田 柏树 梵高 van gogh cypress wind'},
  boating:{title:'Boating',artist:'Édouard Manet',year:1874,place:'met',img:'met-436947',prompt:'Look past the boat. Can you tell where the water meets the sky?',detail:'The whole upper edge is water. The horizon sits somewhere outside the frame.',keywords:'泛舟 马奈 water river sky boat'},
  roses:{title:'Roses',artist:vincent,year:1890,place:'met',img:'met-436534',prompt:'The vase and the wall are both green. Which brushstroke makes the vase look round?',detail:'Those pale blooms once looked pinker. Imagine the green next to a blush of pink.',keywords:'玫瑰 花 梵高 flowers vase'},
  irises:{title:'Irises',artist:vincent,year:1890,place:'met',img:'met-436528',prompt:'On the right, how many leaves reach farther than the flowers?',detail:'Start at the mouth of the vase. Follow a single stem until you lose it.',keywords:'鸢尾花 花 梵高 flowers vase'},
  getty:{title:'Irises',artist:vincent,year:1889,place:'getty',img:'getty-90.PA.20',prompt:'Cover the white iris with your finger. Where does your eye land now?',detail:'A single white flower holds its own in a sea of blue. What color do you notice next?',keywords:'鸢尾花 花 梵高 flowers blue'}
}
const ids = Object.keys(works)
const entries = [{id:'getty',text:'One white iris. I spotted it from the other side of the room.',sample:true}]
const likes = new Set(['getty']), drafts = new Map(), stack = []
let area = 'met', query = '', current = 'explore', picked = 'wheat', duration = 60, route = [], stop = 0, edit = null, active = entries[0]
let toastStamp = false, focusReady = false
const escape = s => s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(name,size=21)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${GLYPHS[name]}</svg>`
const pic=(src,alt='',cls='')=>`<img src="art/${src}.webp" alt="${alt}" class="${cls}" draggable="false">`
const cat=(pose='curious')=>pic(pose,'Ink, a black cat with a red collar')
const stamp=key=>pic('stamp-'+key,places[key].name+' stamp')
const art=id=>`<div class="art">${pic(works[id].img,works[id].title)}</div>`
const button=(key,html,cls='',id='',attrs='')=>`<button type="button" data-a="${key}" class="${cls}" ${id?'id="'+id+'"':''} ${attrs}>${html}</button>`
const tool=(action,glyph,alt)=>button(action,icon(glyph),'tool','',`aria-label="${alt}"`)
const bar=(title,exit='back')=>`<header class="bar">${tool(exit,'ArrowLeft','Go back')}<b>${title}</b>${tool('credits','Info','About this demo and artwork')}</header>`
const label=(text,extra='')=>`<div class="section"><h2>${text}</h2>${extra}</div>`
const mini=(a,t)=>button(a,t+icon('ChevronRight',15),'link')
const notelet=(text,pose='curious',title='Ink’s clue')=>`<div class="notelet">${cat(pose)}<div><span class="tag">${title}</span><p>${text}</p></div></div>`
const sig=key=>places[works[key].place]
const row=(id,act='pick:'+id,extra='',ident='')=>button(act,`${art(id)}<span><strong>${works[id].title}</strong><small>${extra||works[id].artist+' · '+sig(id).name}</small></span>${icon('ChevronRight',17)}`,'row',ident)
const heart=id=>button('like:'+id,icon('Heart',21),'heart','heart',`aria-pressed="${likes.has(id)}" aria-label="Favorite ${works[id].title}"`)
const credit=()=>button('credits','About this demo & art credits','credit')
const full=id=>`<div class="hero">${button('zoom',art(id)+'<span class="mag">'+icon('Search',17)+'</span>','full','zoom','aria-label="Look closer" aria-pressed="false"')}${heart(id)}</div>`
const raw=()=>works[picked]
const heroCard=id=>{
  const w=works[id]
  return `<div class="hero">${button('pick:'+id,art(id)+'<h2>'+w.title+'</h2><div class="meta"><span>'+w.artist+' · '+w.year+'</span><span class="line">'+icon('MapPin',14)+sig(id).name+'</span></div>','lead','featured')}${heart(id)}</div>`
}
function card(id){
  return button('pick:'+id,art(id)+'<h3>'+works[id].title+'</h3><small>'+works[id].artist+'</small>','card')
}
const norm=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]+/g,'')
function results(){
  if(!query.trim()) {
    const ny = area==='met'
    return label('Nearby picks',mini('browse:'+area,ny?'View all 4':'View all'))+
      heroCard(ny?'wheat':'getty')+
      (!ny?'<div class="rule"></div>'+label('In New York'):'')+
      '<div class="pair">'+(ny?['boating','roses']:['wheat','irises']).map(card).join('')+'</div>'+
      '<div class="rule"></div>'+label(ny?'Across the country':'More to discover')+(ny?row('getty'):row('boating'))+credit()
  }
  const term=norm(query)
  const matched=s=>term&&norm(s).includes(term)
  const museumMatch=k=>matched(Object.values(places[k]).join(' '))
  const museums=Object.keys(places).filter(museumMatch)
  const hits=ids.filter(id=>{const w=works[id];return matched(w.title+w.artist+w.keywords+w.year)||museumMatch(w.place)})
  return museums.map(key=>button('browse:'+key,stamp(key)+'<span><strong>'+places[key].name+'</strong><small>'+places[key].full+'</small></span>'+icon('ChevronRight',17),'row')).join('')+
    (hits.length?label('Artworks','<small>'+hits.length+' found</small>')+hits.map(id=>row(id,'pick:'+id,works[id].artist+' · '+sig(id).name,'hit-'+id)).join(''):
     '<div class="empty">'+cat()+'<h2>No match in this demo</h2><p>Try these five works from two museums.</p>'+button('example','Search for Van Gogh','action')+'</div>')
}
function updateHits(){
  $('#hits').innerHTML=results()
  $('#clear').hidden=!query.length
  main.scrollTop=0
  tell(query?'search':'explore')
}
function home(){
  return `<div class="pad">
  <header class="mast"><div class="line"><h1>Museum <i>Ink</i></h1>${button('meet',cat('walking'),'cat','','aria-label="Meet Ink"')}</div>
  ${button('city',icon('MapPin',15)+places[area].city+icon('ChevronDown',14),'place','','aria-label="Choose a sample city"')}</header>
  <div class="find">${icon('Search',20)}<input id="search" type="search" aria-label="Search museums, art and artists" placeholder="Search museums, art, artists" autocomplete="off" spellcheck="false" value="${escape(query)}">${button('clear',icon('X',17),'tool','clear',(!query?'hidden ':'')+'aria-label="Clear search"')}</div>
  <div id="hits">${results()}</div></div>`
}
function detail(){
  const w=raw()
  return bar(sig(picked).name)+'<div class="pad">'+full(picked)+'<h1>'+w.title+'</h1><p class="subtitle">'+w.artist+' · '+w.year+'</p>'+notelet(w.detail,'seated','A closer look')+button('plan',icon('CalendarDays')+'Plan a visit','action','plan')+'</div>'
}
function plan(){
  const place=sig(picked), solo=raw().place==='getty'
  route=[picked,...ids.filter(k=>k!==picked&&works[k].place===raw().place)].slice(0,solo?1:(duration/30+1))
  return bar('Plan a visit')+`<div class="pad">
  <div class="ribbon"><span class="tag">${place.city} · Sample visit</span><h1>${place.name}</h1></div>
  <strong>How long do you have?</strong>
  <div class="steps">${(solo?[5,10,15]:[30,60,90]).map(n=>button('time:'+n,n+' min','choice','', 'aria-pressed="'+(n===duration)+'"')).join('')}</div>
  ${label(solo?'One slow look':duration===30?'A quick detour':duration===60?'A study in color':'A morning in paint','<small>'+route.length+(solo?' stop':' stops')+'</small>')}
  <div class="stops">${route.map((k,i)=>'<div class="row"><div class="num">'+String(i+1).padStart(2,'0')+'</div>'+art(k)+'<span><strong>'+works[k].title+'</strong><small>'+works[k].artist+'</small></span></div>').join('')}</div>
  ${button('start',icon('Compass')+'Start the tour','action','start')}
  <p class="fine" style="text-align:center;margin-top:8px">Sample route · Display locations may change.</p></div>`
}
function guide(){
  const id=route[stop],w=works[id]
  const next=stop+1<route.length
  const prompt=w.place==='getty'?(duration===15?'Trace the curling leaves. Can you find two that bend exactly the same way?':duration===10?'Follow a blue flower down to the red earth. How many greens do you pass?':w.prompt):w.prompt
  return bar(sig(id).name)+`<div class="pad guide">
  <div class="meta"><span class="tag">Stop ${stop+1} of ${route.length}</span><span class="line">${icon('Clock',15)} ${duration} min tour</span></div>
  ${full(id)}<h2>${w.title}</h2><p class="subtitle">${w.artist} · ${w.year}</p>
  ${notelet(prompt)}
  ${button('write:'+id,icon('Feather',20)+'Write a note','action','write')}
  ${button(next?'next':'journal',next?'Next artwork'+icon('ChevronRight',18):'Open journal'+icon('ChevronRight',18),'link','next')}</div>`
}
function write(){
  const id=active.id
  const words=drafts.get(textKey())??(edit===null?'':active.text)
  return bar(edit===null?'New journal entry':'Edit entry')+`<div class="pad editor">
  <div class="meta"><span class="tag">${sig(id).name}</span><span>${sig(id).city}</span></div>
  <div class="paper">${art(id)}${pic('peek','Ink peeking over the page','ink')}</div>
  <h3 style="margin-top:12px">${works[id].title}</h3>
  <label for="note">What stayed with you?</label>
  <textarea id="note" maxlength="280" placeholder="A color, a sound, a feeling…" spellcheck="false" autocomplete="off">${escape(words)}</textarea>
  ${button('save',icon('Check')+'Save to journal','action','save',!words.trim()?'disabled':'')}
  <p class="fine">Demo only · Reloading clears your notes.</p></div>`
}
function page(e){
  const w=works[e.id]
  return bar('Journal','journal')+`<div class="pad editor">
  <div class="entry-meta"><div class="place-name">${sig(e.id).name} · ${sig(e.id).city}</div><h2>${w.title}</h2><small>${w.artist} · ${w.year}</small></div>
  <div class="paper">${art(e.id)}<div class="stamp">${stamp(w.place)}</div></div>
  <blockquote>${escape(e.text)}</blockquote>
  <div class="between">${button('edit',icon('Pencil',16)+'Edit entry','link')}${mini('world','My passport')}</div>
  ${route[stop]===e.id && stop+1<route.length ? button('next','Continue tour'+icon('ChevronRight',18),'action'):''}
  </div>`
}
const cardEntry=(e,i)=>button('entry:'+i,art(e.id)+'<div class="between"><span class="tag">'+sig(e.id).name+' · '+(e.sample?'Sample page':'Your page')+'</span>'+icon('ChevronRight',16)+'</div><h3>'+works[e.id].title+'</h3><p>'+escape(e.text)+'</p>','jpage')
function journal(){
  return '<div class="pad"><div class="worldHead"><div><div class="tag">My notebook</div><h1>Journal</h1></div>'+button('select',icon('Plus',19)+'New entry','link')+'</div>'+entries.map(cardEntry).join('')+credit()+'</div>'
}
function world(){
  const keys=[...new Set(entries.map(e=>works[e.id].place))]
  const last=entries[0]
  const items=keys.map((k,i)=>button('museum:'+k,stamp(k)+'<small>'+places[k].city+'</small>',toastStamp&&i===0?'recent':'')).join('')
  toastStamp=false
  return `<div class="pad"><div class="worldHead"><div><div class="tag">My World</div><h1>Art passport</h1></div>${cat('curious')}</div>
  <div class="figures">${[[keys.length,'Museum'],[likes.size,'Favorite'],[entries.length,'Page']].map(([num,name])=>'<span><strong>'+num+'</strong><small>'+name+(num!==1?'s':'')+'</small></span>').join('')}</div>
  ${label('Museum stamps')}<div class="stamps">${items}</div>
  <div class="rule"></div>${label('Last visit',mini('journal','Journal'))}${cardEntry(last,0)}
  ${label('Favorites')}${[...likes].reverse().map(id=>row(id)).join('')||'<small>Tap a heart on an artwork to keep it here.</small>'}
  ${credit()}</div>`
}
function show(head,body){
  dialog.innerHTML='<div class="between"><h2>'+head+'</h2>'+tool('close','X','Close')+'</div>'+body
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
}
function tell(screen){
  if(parent!==window)parent.postMessage({type:'museum-ink:screen',screen},'*')
}
const tabs=[['explore','Compass','Explore'],['world','BookOpen','My World'],['journal','NotebookPen','Journal']]
function draw(name,remember=true){
  if(dialog.open)dialog.close()
  if(remember && current!==name)stack.push({current,y:main.scrollTop})
  current=name
  const index=['journal','entry','write'].includes(current)?'journal':current==='world'?'world':'explore'
  nav.innerHTML=tabs.map(([id,glyph,t])=>button(id,icon(glyph,21)+t,'',id,index===id?'aria-current="page"':'')).join('')
  const render={explore:home,detail,plan,guide,write,journal,entry:()=>page(active),world}
  main.innerHTML='<div class="reveal">'+render[name]()+'</div>'
  main.scrollTop=0
  if(!film && focusReady)main.focus({preventScroll:true})
  tell(name)
}
function tab(name){
  stack.length=0
  query=''
  draw(name,false)
}
function choose(id){
  picked=id
  duration=id==='getty'?5:60
  draw('detail')
}
const textKey=()=>edit===null?active.id:active
function act(a,el){
  const [type,val]=a.split(':')
  switch(type){
    case 'close':dialog.close();break
    case 'explore':case 'world':case 'journal':tab(type);break
    case 'clear':case 'example':
      query=type==='clear'?'':'Van Gogh';$('#search').value=query;updateHits();$('#search').focus();break
    case 'meet':show('Meet Ink',notelet('Choose a painting. I’ll lead you to one tiny detail worth writing down.','curious','Your gallery companion')+button('pick:wheat','Follow Ink'+icon('ChevronRight',18),'action'));break
    case 'credits':show('About the demo','<p>Five works, two museums and one sample journal page. Trips are illustrative. No live gallery or exhibition data.</p><p>Notes and favorites stay in this preview until you reload it.</p><div class="tag">Artwork credits</div><p class="fine">The Metropolitan Museum of Art, Open Access. Wheat Field with Cypresses (436535), Roses (436534), Boating (436947) and Irises (436528). Collection records checked December 18–27, 2026.</p><p class="fine">Irises, 1889. The J. Paul Getty Museum, Los Angeles, 90.PA.20. Getty Open Content. Checked December 18, 2026.</p><p class="fine">Museum Ink created the keepsake stamps and the tour. This independent demo is unaffiliated with the museums.</p>');break
    case 'city':show('Choose a city',Object.keys(places).map(k=>button('area:'+k,stamp(k)+'<span><strong>'+places[k].city+'</strong><small>'+places[k].name+'</small></span>'+icon(k===area?'Check':'ChevronRight',18),'row')).join(''));break
    case 'area':area=val;tab('explore');break
    case 'browse':show(places[val].name,'<p class="fine">'+places[val].full+' · '+places[val].city+'</p>'+ids.filter(k=>works[k].place===val).map(k=>row(k)).join(''));break
    case 'pick':choose(val);break
    case 'select':show('Choose an artwork',ids.map(k=>row(k,'write:'+k)).join(''));break
    case 'zoom':{
      const zoom=el.querySelector('.art').classList.toggle('zoom')
      el.setAttribute('aria-pressed',zoom)
      el.setAttribute('aria-label',zoom?'Show full painting':'Look closer')
      break
    }
    case 'back':{
      const last=stack.pop()
      draw(last?.current||'explore',false)
      main.scrollTop=last?.y||0
      break
    }
    case 'like':
      if(likes.has(val))likes.delete(val)
      else likes.add(val)
      el.setAttribute('aria-pressed',likes.has(val));break
    case 'plan':draw('plan');break
    case 'time':duration=Number(val);draw('plan',false);break
    case 'start':stop=0;draw('guide');break
    case 'next':if(stop+1<route.length)stop++;draw('guide',false);break
    case 'write':edit=null;active={id:val};draw('write');if(!film)$('#note').focus({preventScroll:true});break
    case 'save':{
      const text=$('#note').value.trim()
      if(!text)return
      drafts.delete(textKey())
      const id=active.id
      toastStamp=!entries.some(e=>works[e.id].place===works[id].place)
      active={id,text}
      if(edit!==null) entries[edit]=active
      else entries.unshift(active)
      edit=null
      stack.length=0
      draw('entry',false);break
    }
    case 'edit':edit=entries.indexOf(active);draw('write');if(!film)$('#note').focus({preventScroll:true});break
    case 'entry':active=entries[Number(val)];draw('entry');break
    case 'museum':show(places[val].name,entries.map((e,i)=>works[e.id].place===val?row(e.id,'entry:'+i,escape(e.text.slice(0,42))):'').join('')+button('browse:'+val,'View artworks','action'));break
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]')
  if(el) act(el.dataset.a,el)
  else if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
})
document.addEventListener('input',e=>{
  if(e.target.id==='search'){query=e.target.value;updateHits()}
  if(e.target.id==='note'){drafts.set(textKey(),e.target.value);$('#save').disabled=!e.target.value.trim()}
})
document.addEventListener('keydown',e=>{
  if(e.target.id==='search'&&!e.isComposing&&e.key==='Enter'&&query.trim())$('#hits .row')?.click()
})
function openScreen(s){
  if(Object.hasOwn(works,s)){stack.length=0;choose(s);return}
  if(['plan','guide'].includes(s)){stack.length=0;picked='wheat';duration=60;draw('plan',false);if(s==='guide')act('start');return}
  if(s==='search'){tab('explore');$('#search').focus({preventScroll:true});return}
  tab(['world','journal'].includes(s)?s:'explore')
}
window.addEventListener('message',e=>{
  if(e.source===parent&&e.data?.type==='museum-ink:open'&&typeof e.data.screen==='string')openScreen(e.data.screen)
})
openScreen(location.hash.slice(1))
focusReady=true
})()
