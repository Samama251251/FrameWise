const $=s=>document.querySelector(s)
const slides=Array.from(document.querySelectorAll('#stage section'))
const count=slides.length
const grid=$('#grid'),live=$('#live'),black=$('#black')
let current=-1,step=0,timer
function resize(){
 document.documentElement.style.setProperty('--scale',Math.min(innerWidth/1920,innerHeight/1080))
 if(!grid.hidden)for(const thumb of grid.children)thumb.style.setProperty('--mini',thumb.clientWidth/1920)
}
window.onresize=resize
resize()
slides.forEach((s,i)=>{s.dataset.page=String(i+1).padStart(2,'0');s.inert=true})
// Paint the first slide after the display font is available.
document.fonts.load('800 112px Montserrat').catch(()=>{}).finally(()=>{
 document.documentElement.classList.add('ready')
})
document.querySelectorAll('.mini').forEach(el=>el.innerHTML='<div><i></i><b></b></div>'.repeat(3))
$('#nodes').innerHTML=[15,0,15,0,4,0].map((n,i)=>{
 const x=255+i%3*340,y=i<3?177:407
 return '<circle cx="'+x+'" cy="'+y+'" r="60" fill="white" stroke="#01012c" stroke-width="3"/><text x="'+x+'" y="'+(y+15)+'" font-size="46" font-weight="700">'+n+'</text>'
}).join('')
const stability=[0,5,10,20,40,60,80,100],moves=[6,2,1,1,1,1,0,0],overlaps=[.25,.25,.36,.36,.36,.36,1.35,1.35]
$('#bars').innerHTML=stability.map((s,i)=>'<button aria-label="'+s+' percent, '+moves[i]+' moves" onclick="measure('+i+')"><b>'+moves[i]+'</b><i style="height:'+moves[i]*46+'px"></i>'+s+'</button>').join('')
function measure(i){
 $('#slider').value=i;$('#slider').setAttribute('aria-valuetext',stability[i]+' percent')
 $('#pct').textContent=stability[i]+'%';$('#moves').textContent=moves[i];$('#overlap').textContent=overlaps[i].toFixed(2)+'%'
 Array.from($('#bars').children).forEach((el,j)=>el.classList.toggle('selected',j===i))
}
$('#slider').oninput=e=>measure(+e.target.value)
measure(5)
function setStep(el,value){
 el.classList.toggle('advanced',!!value)
 const b=el.querySelector('.switch')
 if(b)b.textContent=el.classList.contains('example')?(value?'Show greedy path':'Show the optimal path →'):(value?'Restore fixed captions ↓':'Move the captions ↑')
}
function go(i,n=0){
 if(!live.hidden)closeStudio()
 grid.hidden=true;grid.replaceChildren()
 const dest=Math.max(0,Math.min(count-1,i))
 if(current!==dest){
 if(current>=0)slides[current].inert=true
 slides[dest].inert=false
 slides[current]?.classList.remove('on')
 current=dest;slides[current].classList.add('on')
 }
 const s=slides[current]
 step=n&&s.dataset.steps?1:0;setStep(s,step)
 $('#counter').textContent=(current+1)+' / '+count
 $('#number').textContent=s.dataset.page
 $('#progress').style.transform='scaleX('+((current+1)/count)+')'
 history.replaceState(null,'','#'+(current+1)+(step?'.1':''))
 document.title='FrameWise | '+s.dataset.title
 if(document.activeElement!==document.body)document.activeElement.blur()
}
function hash(){
 const a=location.hash.match(/^#(\d+)(?:\.(1))?$/)
 go(a?Number(a[1])-1:0,!!a?.[2])
}
onhashchange=hash;hash()
function next(){if(slides[current].dataset.steps&&!step)go(current,1);else go(current+1)}
function back(){if(step)go(current);else go(current-1,1)}
function toggleStep(){go(current,!step)}
function full(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
function openStudio(){live.hidden=false;live.querySelector('iframe').src='studio.html'}
function closeStudio(){live.hidden=true;live.querySelector('iframe').src='about:blank'}
function help(){$('#help').showModal()}
function overview(){
 if(!grid.hidden){grid.hidden=true;return}
 grid.replaceChildren()
 slides.forEach((s,i)=>{
 const thumb=document.createElement('div')
 thumb.className='thumb'+(i===current?' chosen':'');thumb.tabIndex=0;thumb.role='button'
 const copy=s.cloneNode(true);copy.classList.add('on');copy.inert=true
 copy.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'))
 const label=document.createElement('span');label.textContent=s.dataset.page+'  '+s.dataset.title
 thumb.append(copy,label);thumb.onclick=()=>go(i)
 thumb.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(i)}}
 grid.append(thumb)
 })
 grid.hidden=false;resize();grid.children[current].focus()
}
function wake(){document.body.classList.remove('idle');clearTimeout(timer);timer=setTimeout(()=>document.body.classList.add('idle'),2300)}
window.addEventListener('pointermove',wake);window.addEventListener('pointerdown',wake);wake()
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||$('#help').open)return
 const k=e.key.toLowerCase()
 if(!live.hidden){if(k==='escape')closeStudio();return}
 if(!black.hidden){black.hidden=true;return}
 if(k==='escape'){grid.hidden=true;grid.replaceChildren();document.activeElement.blur();return}
 if(k==='o'||k==='g'){overview();return}
 if(!grid.hidden)return
 if(e.target.matches('input')&&k.startsWith('arrow'))return
 if(e.target.matches('button,a')&&(k==='enter'||k===' '))return
 if(['arrowright','arrowdown',' ','pagedown','enter','n'].includes(k))next()
 else if(['arrowleft','arrowup','pageup','p'].includes(k))back()
 else if(k==='home')go(0)
 else if(k==='end')go(count-1)
 else if(k==='f')full()
 else if(k==='b'||k==='.')black.hidden=false
 else if(k==='?')help()
 else return
 e.preventDefault()
})
black.onclick=()=>black.hidden=true
let touch=null,swiped=0
const interactive=e=>e.target.closest('button,a,input,label')
$('#stage').addEventListener('touchstart',e=>{touch=interactive(e)?null:e.touches[0].clientX},{passive:true})
$('#stage').addEventListener('touchend',e=>{
 if(touch===null)return
 const dx=e.changedTouches[0].clientX-touch
 if(Math.abs(dx)>50){swiped=Date.now();dx<0?next():back()}
 touch=null
})
$('#stage').onclick=e=>{if(!interactive(e)&&Date.now()-swiped>500)e.clientX<innerWidth*.32?back():next()}
window.onbeforeprint=()=>slides.forEach(s=>{if(s.dataset.steps)setStep(s,true)})
window.onafterprint=()=>setStep(slides[current],step)
