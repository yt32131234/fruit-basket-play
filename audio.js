const voice=document.querySelector('#voiceAudio')
const url=id=>'./assets/audio/'+id+'.mp3'
const fx=new Audio()
fx.volume=.18
let muted=false,lang='zh-CN',queue=[],gap,unlocked=false
export function unlock(){
  if(unlocked||muted)return
  unlocked=true
  voice.src=url('tap')
  voice.play().catch(()=>{})
  voice.pause()
}
function next(){
  if(!queue.length||muted)return
  voice.src=url(lang+'-'+queue.shift())
  voice.play().catch(e=>{if(e.name!=='AbortError') document.dispatchEvent(new Event('voicefailed'))})
}
voice.onended=()=>{if(queue.length) gap=setTimeout(next,160)}
export function stop(){
  clearTimeout(gap)
  queue=[]
  voice.pause()
  fx.pause()
  if(voice.hasAttribute('src')){
    voice.removeAttribute('src')
    voice.load()
  }
}
export function setMuted(value){ muted=value; if(value) stop() }
export function setLanguage(value){stop();lang=value}
export function playPrompt(...clips){
  stop()
  if(!muted){queue=clips;next()}
}
export const speakNumber=n=>playPrompt('n'+n)
export const playFeedback=playPrompt
export function sound(id){
  if(muted)return
  fx.src=url(id)
  fx.play().catch(()=>{})
}
window.addEventListener('pagehide',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
