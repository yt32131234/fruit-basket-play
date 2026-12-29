import {ORCHARDS as orchards} from './data.js'
import {createRound,applyAction,nextRound,initialSave,reward} from './logic.js'
import * as audio from './audio.js'

const app=document.querySelector('#app')
const key='fruit-basket.save.v1'
const orderKey='fruit-basket.first-task.v1'
let firstTasks={}
try{firstTasks=JSON.parse(localStorage.getItem(orderKey))||{}}catch{}
function startGroup(id,group='base'){
  const name=id+'-'+group
  const round=createRound(id,group,firstTasks[name],Math.random())
  const source=orchards.find(o=>o.id===id)[group]
  firstTasks={...firstTasks,[name]:source.indexOf(round.tasks[0])}
  try{localStorage.setItem(orderKey,JSON.stringify(firstTasks))}catch{}
  return round
}
const languages=['zh-CN','en']
const dict=Object.fromEntries(await Promise.all(languages.map(async lang=>
  [lang,await (await fetch('./i18n/'+lang+'.json')).json()])))
let save=initialSave()
try{
  const s=JSON.parse(localStorage.getItem(key))
  if(s?.version===1&&languages.includes(s.lang)&&typeof s.soundOn==='boolean'&&
    ['unlocked','badges','plusDone'].every(k=>Array.isArray(s[k]))) save=s
}catch{}
const override=new URLSearchParams(location.search).get('lang')
if(languages.includes(override))save.lang=override
const persist=()=>{try{localStorage.setItem(key,JSON.stringify(save))}catch{}}
audio.setLanguage(save.lang)
audio.setMuted(!save.soundOn)
let screen='welcome',r=null,feedbackKey=null,advanceTimer,idleTimer,frame=false,dialog='',voiceFailed=false
const t=(name,args={})=>dict[save.lang][name].replace(/\{(\w+)\}/g,(_,k)=>args[k])
const orchard=()=>orchards.find(o=>o.id===r.orchardId)
const current=()=>r.tasks[r.index]
const more=()=>current().left>current().right?'left':'right'
const silent=()=>!save.soundOn||voiceFailed||document.querySelector('#voiceAudio').muted
const feedback=()=>feedbackKey?t(feedbackKey,{a:current().left,b:current().right,side:t(more())}):null
const nextOrchard=()=>orchards[orchards.indexOf(orchard())+1]
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${{
  volume:'M3 9v6h4l5 4V5L7 9H3 M16 8q4 4 0 8 M19 5q7 7 0 14',
  mute:'M3 9v6h4l5 4V5L7 9H3 M16 9l6 6m0 -6l-6 6',
  gear:'M9 4l1-2h4l1 2 2 1 2-.3 2 3.5-1.5 2v3.6l1.5 2-2 3.5-2-.3-2 1-1 2h-4l-1-2-2-1-2 .3-2-3.5 1.5-2v-3.6L3 8.2l2-3.5L7 5Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  back:'M11 5l-7 7 7 7M4 12h16',lock:'M5 11h14v10H5z M8 11V7a4 4 0 1 1 8 0v4 M12 15v2',
  close:'M6 6l12 12M6 18L18 6',ok:'M4 13l5 5L20 6',again:'M4 11a8 8 0 1 1 2 7M4 4v7h7',minus:'M4 12h16',
  sprout:'M12 22V11Q3 12 2 4Q11 3 12 11Q13 2 22 2Q22 11 12 11'
}[name]}"/></svg>`
function btn(id,content,cls='',label='',disabled=false,extra=''){
  return `<button id="${id}" class="${cls}" aria-label="${label||content}" ${disabled?'disabled':''} ${extra}>${content}</button>`
}
const img=(id,alt,cls='')=>`<img class="${cls}" src="./assets/images/${id}.png" alt="${alt}" draggable="false">`
const fruit=(o=orchard())=>img(o.id,t('fruit-'+o.id),'fruit')
const host=(o=orchard())=>img(o.hostKey,t('host-'+o.id),'host')
const leaves=n=>`<span class="leaves" aria-hidden="true">${repeat(5,i=>`<i class="${i<n?'lit':''}"></i>`)}</span>`
const dots=(n,total=10)=>`<span class="dots">${repeat(total,i=>`<i class="${i<n?'dot':''}"></i>`)}</span>`
const basket=n=>`<span class="basket"><span class="contents">${repeat(n,()=>fruit())}</span></span>`
const pile=n=>`<span class="pile">${repeat(n,()=>fruit())}</span>`
const shower=()=>`<span class="shower" aria-hidden="true">${repeat(14,()=>'<i></i>')}</span>`
function badge(o){
  const gold=save.plusDone.includes(o.id),got=save.badges.includes(o.id)
  return `<span class="badge ${got?'got':''}" aria-label="${got?t('badge-'+o.id):t('empty')}">${got?fruit(o):t('empty')}${gold?`<i class="gold" aria-label="${t('leaf')}"></i>`:''}</span>`
}
function soundButton(parent=false){
  const label=t(save.soundOn?'soundOn':'soundOff')
  return btn(parent?'parentSound':'soundBtn',icon(save.soundOn?'volume':'mute')+(parent?label:''),'tool',label,false,`aria-pressed="${save.soundOn}"`)
}
function header(){
  const left=screen==='welcome'?`<div class="brand">${icon('sprout')}${t('series')}</div>`:
    btn('backBtn',icon('back'),'tool',t(screen==='map'?'home':'garden'))
  return `<header>${left}<nav>${soundButton()}${btn('langBtn',t('language'),'tool')}${btn('parentBtn',icon('gear'),'tool',t('parent'))}</nav></header>`
}
const primary=(id,key)=>btn(id,t(key),'primary')
function welcome(){
  return `<section class="hero"><div><h1>${t('title')}</h1><p>${t('subtitle')}</p>${primary('startBtn','start')}</div><img class="pip" src="./assets/images/pip.svg" alt="${t('pip')}"></section>`
}
function map(){
  const cards=orchards.map((o,i)=>{
    const name=t('names').split(',')[i],won=save.badges.includes(o.id),locked=!save.unlocked.includes(o.id)
    const label=t('short').split(',')[i]
    const inner=`<span class="pair">${fruit(o)}${host(o)}</span><strong>${name}</strong><span>${label}</span>
      ${leaves(won?5:0)}${badge(o)}${locked?`<small>${icon('lock')}${t('locked')}</small>`:''}`
    return `<article>${btn('orchard-'+o.id,inner,'orchard',name+' '+label,locked)}
      ${won?btn('orchard-'+o.id+'-plus',t('plus'),'plus',name+' '+t('plus')):''}</article>`
  }).join('')
  return `<section class="map"><h1>${t('mapTitle')}</h1><p>${t('mapSub')}</p><div class="grid">${cards}</div>
    <aside><div><h2>${t('shelf')}</h2>${t('shelfCount',{n:save.badges.length})}</div><div class="rack">${orchards.map(badge).join('')}</div></aside></section>`
}
function demo(){
  const m=r.mode
  const first={listen:icon('volume'),numeral:'3',dots:dots(3),fill:dots(2,5),compare:basket(1),share:pile(2)}[m]
  const examples=[first,m==='compare'?basket(3):fruit(),m==='share'?basket(1)+basket(1):m==='compare'?basket(3):icon('ok')]
  return `<section class="panel demo">${host()}<h1>${t('title-'+r.orchardId)}</h1><p>${t('demo-'+m)}</p>
   <div class="steps">${t(m+'Steps').split(',').map((s,i)=>`<div><div class="example">${examples[i]}</div>${s}</div>`).join('')}</div>
   ${primary('demoDoneBtn','demoDone')}</section>`
}
function choices(){
  return ['left','right'].map(side=>{
    const n=(r.share||r.compare)[side]
    const cls=r.hint===side?'glow':r.side===side?(r.completed?'bounce':feedbackKey?'shake':''):''
    const body=r.share?host()+basket(n)+`<span id="share-${side}-count">${t('units',{k:n})}</span>`:basket(n)
    return btn(r.mode+'-'+side,body,'choice '+cls,t(side+'Basket'),r.completed)
  }).join('')
}
function play(){
  const {mode:m,placed,completed}=r,{target}=current()
  let cue=''
  if(m==='numeral')cue=`<b class="number">${target}</b>`
  if(m==='dots'||(m==='listen'&&silent()))cue=dots(target)
  if(m==='fill')cue=dots(placed,target)
  if(r.share)cue=`<span id="sharePile">${pile(r.share.remaining)}</span>`
  const counting=!r.compare&&!r.share
  const items=!counting?choices():
    `<div class="tray">${basket(placed)}<p id="basketCount">${t('count',{k:placed})}</p></div>
     ${btn('fruitButton',pile(3)+(completed?'':`<span>${t('add')}</span>`),'pick',t('add'),completed)}`
  return `<section class="play ${m==='dots'?'dot-game':m}">
    <div class="progress">${t('progress',{n:r.index+1})}${leaves(r.index+Number(completed))}</div>
    <div class="prompt">${host()}<h1>${completed?t('title-'+r.orchardId):t(m)}</h1>${btn('promptAudioBtn',icon(silent()?'mute':'volume'),'tool',t('repeat'),completed)}</div>
    <div class="panel board ${counting?'counting':''} ${completed?'success':''}">${cue?`<div class="cue">${cue}</div>`:''}
      <div class="actions">${items}</div>
      ${counting?`<div class="check-row">
        ${btn('removeBtn',icon('minus')+t('remove'),'take-out',t('remove'),completed||placed<=(current().start??0))}
        ${btn('submitBtn',icon('ok')+t('submit'),'confirm-count',t('submit'),completed)}
      </div>`:''}
      <div id="feedback" aria-live="polite">${feedbackKey?icon(completed?'ok':'again')+feedback():''}</div>${completed?shower():''}</div></section>`
}
function result(){
  const plus=r.group==='plus'
  return `<section class="panel result">${shower()}${badge(orchard())}<h1>${t(plus?'plusResultTitle':'resultTitle')}</h1>
   <p>${plus?t('gold'):t('won',{badge:t('badge-'+r.orchardId)})}</p>
   ${!plus&&nextOrchard()?primary('nextOrchardBtn','nextOrchard'):primary('gardenBtn','garden')}
   <div>${btn('retryBtn',t('retry'),'sub')}${btn('homeBtn',t('home'),'sub')}</div></section>`
}
function parent(){
  const content=dialog==='confirm'?`<h2>${t('confirm')}</h2>${btn('cancelBtn',t('cancel'),'sub')}${btn('clearBtn',t('clear'),'sub danger')}`:
    `<h2>${t('parent')}</h2><div class="options">${soundButton(true)}${btn('parentLang',t('language'),'tool')}</div>
    <h3>${t('tips')}</h3><ul>${repeat(3,i=>'<li>'+t('tip'+(i+1))+'</li>')}</ul>${btn('resetBtn',t('restart'),'sub danger')}`
  return `<dialog aria-label="${t('parent')}">${btn('closeBtn',icon('close'),'tool',t('close'))}${content}</dialog>`
}
function render(){
  const focus=document.activeElement?.id
  document.title=t('pageTitle')
  document.documentElement.lang=save.lang
  app.dataset.screen=screen
  app.innerHTML=header()+({welcome,map,demo,play,result})[screen]()+(dialog?parent():'')
  if(dialog)app.querySelector('dialog').showModal()
  if(focus)document.getElementById(focus)?.focus({preventScroll:true})
}
function prompt(){
  if(screen!=='play'||r.completed||dialog)return
  const {target,start,total}=current()
  audio.playPrompt(r.mode+({compare:'',dots:'',fill:start+'-'+target}[r.mode]??target??total))
}
function idle(){
  clearTimeout(idleTimer)
  if(screen!=='play'||r.completed||dialog)return
  idleTimer=setTimeout(()=>{
    if(r.hint&&r.compare)audio.playFeedback('hint')
    else if(r.hint&&r.share)audio.playFeedback('rejected')
    else if(!r.compare&&!r.share&&r.placed>(current().start??0))audio.playFeedback('checkHint')
    else prompt()
    app.querySelector(r.hint?'.glow':'.actions')?.classList.add('pulse')
  },10000)
}
function go(to,round=null){
  clearTimeout(advanceTimer)
  clearTimeout(idleTimer)
  audio.stop()
  r=round
  screen=to
  dialog=''
  feedbackKey=null
  render()
  window.scrollTo(0,0)
  if(to==='demo')audio.playPrompt('demo-'+r.mode)
  if(to==='play'){prompt();idle()}
  if(to==='result')audio.playFeedback(r.group==='base'?'resultTitle':'plusVoice')
}
function advance(){
  const next=nextRound(r)
  if(next)return go('play',next)
  save=reward(save,r)
  persist()
  go('result',r)
}
function respond(){
  const {placed,side,completed,share,compare}=r
  const {left,right}=current()
  if(compare){
    audio.playFeedback(r.hint?'hint':(completed?'correct':'wrong')+left+'-'+right)
  }else if(share){
    if(feedbackKey==='rejected')audio.playFeedback('rejected')
    else if(completed)audio.playFeedback('shared'+share.left)
    else audio.playFeedback(side+share[side])
  }else if(feedbackKey){
    audio.playFeedback(feedbackKey)
  }else audio.speakNumber(placed)
  if(!feedbackKey||completed)audio.sound(completed?'success':'tap')
}
function act(id){
  if(frame||r.completed)return
  frame=true
  requestAnimationFrame(()=>{frame=false})
  const side=id.split('-')[1]
  const type=r.share?'share':r.compare?'choose':({fruitButton:'add',removeBtn:'remove',submitBtn:'submit'})[id]
  const result=applyAction(r,current(),{type,side})
  r=result.round
  feedbackKey=result.feedbackKey
  render()
  respond()
  if(r.share&&result.outcome!=='rejected'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const item=document.querySelector('#'+id+' .contents img:last-child')
    const from=document.querySelector('#sharePile').getBoundingClientRect(),to=item.getBoundingClientRect()
    item.animate([{transform:`translate(${from.x+from.width/2-to.x}px,${from.y-to.y}px)`},{transform:'none'}],{duration:310,easing:'ease-out'})
  }
  idle()
  if(r.completed)advanceTimer=setTimeout(advance,1400)
}
function settings(which){
  if(which==='sound'){
    save.soundOn=!save.soundOn
    voiceFailed=false
    audio.setMuted(!save.soundOn)
    if(save.soundOn){audio.unlock();prompt()}
  }else{
    save.lang=save.lang==='en'?'zh-CN':'en'
    audio.setLanguage(save.lang)
  }
  persist()
  render()
}
function modal(value){
  dialog=value
  audio.stop()
  render()
  if(!dialog)document.querySelector('#parentBtn').focus()
  idle()
}
app.addEventListener('cancel',e=>{e.preventDefault();modal('')},true)
app.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b||b.disabled)return
  audio.unlock()
  const id=b.id
  if(id.startsWith('orchard-')){
    const [,fruit,extra]=id.split('-')
    return go('demo',startGroup(fruit,extra||'base'))
  }
  switch(id){
    case 'startBtn':case 'gardenBtn':return go('map')
    case 'backBtn':return go(screen==='map'?'welcome':'map')
    case 'homeBtn':return go('welcome')
    case 'nextOrchardBtn':return go('demo',startGroup(nextOrchard().id))
    case 'retryBtn':return go('play',startGroup(r.orchardId,r.group))
    case 'demoDoneBtn':return go('play',r)
    case 'promptAudioBtn':prompt();idle();return
    case 'parentBtn':case 'cancelBtn':return modal('parent')
    case 'closeBtn':return modal('')
    case 'resetBtn':return modal('confirm')
    case 'clearBtn':
      firstTasks={}
      try{localStorage.removeItem(key);localStorage.removeItem(orderKey)}catch{}
      save=initialSave()
      audio.setLanguage(save.lang)
      audio.setMuted(false)
      return go('welcome')
    case 'soundBtn':case 'parentSound':return settings('sound')
    case 'langBtn':case 'parentLang':return settings('language')
    default:if(screen==='play')act(id)
  }
})
document.addEventListener('voicefailed',()=>{voiceFailed=true;render()})
document.querySelector('#voiceAudio').addEventListener('volumechange',()=>{if(screen==='play')render()})
window.__fruitBasketState=()=>structuredClone({screen,orchardId:r?.orchardId??null,group:r?.group??'base',
  mode:r?.mode??null,questionIndex:r?.index??0,placed:r?.placed??0,
  target:r&&(r.mode!=='listen'||silent())?current().target??null:null,
  compare:r?.compare??null,share:r?.share??null,locked:r?.completed??false,
  feedback:feedback(),...save})
render()
