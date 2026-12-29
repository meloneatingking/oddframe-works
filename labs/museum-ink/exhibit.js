'use strict'
const $=q=>document.querySelector(q)
const $$=q=>document.querySelectorAll(q)
const screenBox=$('.screen'), trial=$('.try'), clip=$('video'), phone=$('iframe')
const titles={
 journey:['Through the Frame','What would you bring back from inside a painting?','Explore the art','explore'],
 tour:['A Little Wind','Now it’s your turn to walk through the wheat.','Start the tour','guide'],
 spot:['The White Iris','Can you find that flower again at the Getty?','Find the flower','getty']
}
const hints={
 explore:'Try searching for “Van Gogh” or pick a painting that catches your eye.',
 search:'Choose a work to take a closer look.',
 detail:'Tap the painting to see more detail, then plan your visit.',
 plan:'Change the time and watch the route change with it.',
 guide:'Try Ink’s clue. Tap the heart or write down what you saw.',
 write:'One sentence is enough. Save it to see your page.',
 entry:'Open My World to see the museum stamp in your passport.',
 journal:'Read the sample page from the Getty, or write your own.',
 world:'Open a museum stamp to revisit the page you saved.'
}
let now='',discard=false
function setChap(k){
 const active=['journal','entry','write'].includes(k)?'journal':k==='world'?k:'explore'
 for(const b of $$('[data-chapter]'))b.setAttribute('aria-pressed',String(b.dataset.chapter===active))
 $('#hint').textContent=hints[k]||hints.explore
}
function openChapter(name){
 if(!trial.open)trial.showModal()
 if(name)phone.contentWindow.postMessage({type:'museum-ink:open',screen:name},'*')
}
function film(id){
 now=id
 const [name,label,cta]=titles[id]
 $('#filmtitle').textContent=name
 $('#logline').textContent=label
 $('#continue').firstChild.nodeValue=cta+' '
 clip.poster='films/'+id+'.jpg'
 clip.src='films/'+id+'.mp4'
 screenBox.showModal()
 clip.play().catch(()=>{})
}
function resetLabel(){discard=false;$('#restore').textContent='Reset'}
window.addEventListener('message',ev=>{
 if(ev.source!==phone.contentWindow||ev.data?.type!=='museum-ink:screen')return
 resetLabel();setChap(ev.data.screen)
})
for(const el of $$('[data-open]'))el.onclick=()=>openChapter()
for(const el of $$('[data-chapter]'))el.onclick=()=>openChapter(el.dataset.chapter)
for(const el of $$('[data-film]'))el.onclick=()=>film(el.dataset.film)
for(const el of $$('[data-close]'))el.onclick=()=>el.closest('dialog').close()
for(const el of $$('dialog'))el.addEventListener('click',ev=>{
 if(ev.target!==el)return
 let r=el.getBoundingClientRect()
 if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)el.close()
})
$('#restore').onclick=()=>{
 if(!discard){discard=true;$('#restore').textContent='Reset demo?';setTimeout(resetLabel,3400);return}
 phone.src='demo/index.html';resetLabel()
}
$('#continue').onclick=()=>{screenBox.close();if(now==='spot')startHunt();else openChapter(titles[now][3])}
screenBox.onclose=()=>{clip.pause();clip.removeAttribute('src');clip.load()}
$('#sources').onclick=()=>$('.credits').showModal()
setChap('explore')
if(location.protocol==='file:')$('.return').href='https://oddframeworks.com/labs'
// A visitor can play the third film's final beat instead of replaying the answer.
const look=$('.look'), hunt=$('.hunt'), answer=$('#answer'), reveal=$('#reveal')
let cx,cy
function mark(x,y){
 cx=Math.max(0,Math.min(1,x));cy=Math.max(0,Math.min(1,y))
 hunt.style.setProperty('--x',cx*100+'%')
 hunt.style.setProperty('--y',cy*100+'%')
}
function startHunt(){
 mark(.5,.5);look.classList.remove('found','aim')
 answer.textContent='Tap the white flower in Van Gogh’s garden.'
 reveal.firstChild.nodeValue='Show me '
 look.showModal()
}
function found(hint){
 mark(.162,.275);look.classList.add('found')
 answer.textContent=hint?'Here it is, nestled under the orange flowers.':'You found it! One white iris in a sea of blue.'
 reveal.firstChild.nodeValue='See in demo '
}
reveal.onclick=()=>{
 if(look.classList.contains('found')){look.close();openChapter('getty')}
 else found(true)
}
hunt.onkeydown=e=>{
 const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
 if(!d||look.classList.contains('found'))return
 e.preventDefault();look.classList.add('aim');mark(cx+.04*d[0],cy+.05*d[1])
}
hunt.onclick=e=>{
 if(look.classList.contains('found'))return
 if(e.detail){let box=hunt.getBoundingClientRect();mark((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height)}
 if(((cx-.162)/.074)**2+((cy-.275)/.111)**2<=1){found(false);return}
 look.classList.add('aim')
 answer.textContent=cx>.31?'Look a little farther left.':cy>.37?'Follow the green leaves upward.':cy<.18?'Just below the orange flowers.':'Look for a pale bloom among the blues.'
}
