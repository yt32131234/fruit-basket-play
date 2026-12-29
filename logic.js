import {ORCHARDS, GROUP_SIZE, GROUPS} from './data.js'

const ids=ORCHARDS.map(o=>o.id)
export function validateContent(list=ORCHARDS){
  const valid=(x,max=10)=>Number.isInteger(x)&&x>=1&&x<=max
  if(list.length!==6 || new Set(list.map(o=>o.id)).size!==6) return false
  return list.every(({mode,...o},i)=>o.id===ids[i] && mode===ORCHARDS[i].mode && GROUPS.every(group=>{
    const tasks=o[group], base=group==='base'
    return tasks.length===GROUP_SIZE && tasks.every(({target,start,total,left,right},j)=>{
      switch(mode){
        case 'listen': case 'numeral': return target===j+(base?1:6)
        case 'dots': return valid(target)
        case 'fill': return target===(base?5:10)&&Number.isInteger(start)&&start>=0&&start<target
        case 'compare': return valid(left)&&valid(right)&&left!==right
        case 'share': return valid(total,base?10:12)&&total%2===0
        default: return false
      }
    })
  }))
}

// Five items have only 120 permutations. Exclude runs like 1,2,3 or 5,4,3.
function mixedOrders(prefix,remaining){
  if(!remaining.length)return [prefix]
  return remaining.flatMap(i=>{
    const last=prefix.at(-1),prev=prefix.at(-2)
    if(Math.abs(i-last)===1 && i-last===last-prev)return []
    return mixedOrders([...prefix,i],remaining.filter(n=>n!==i))
  })
}
const orders=mixedOrders([],Array.from({length:GROUP_SIZE},(_,i)=>i))
export const CAPACITY=10
function begin(orchardId,group,index,tasks){
  const orchard=ORCHARDS.find(o=>o.id===orchardId),task=tasks[index]
  return {orchardId,group,index,tasks,mode:orchard.mode,placed:task.start??0,completed:false,
    compare:task.left?{...task,attempts:0,firstCorrect:null}:null,
    share:task.total?{left:0,right:0,remaining:task.total,rejected:0}:null,hint:null,side:null}
}
export function createRound(id,group='base',previousFirst,draw=0){
  const source=ORCHARDS.find(o=>o.id===id)[group]
  const choices=orders.filter(order=>order[0]!==previousFirst)
  // The introductory apple set has a reproducible, mixed difficulty curve.
  const order=id==='apple'&&group==='base'&&previousFirst===undefined
    ? [1,3,2,4,0] : choices[Math.floor(draw*choices.length)]
  return begin(id,group,0,order.map(i=>source[i]))
}
export function nextRound(r){
  if(!r.completed) return r
  return r.index+1===GROUP_SIZE?null:begin(r.orchardId,r.group,r.index+1,r.tasks)
}

export function applyAction(round,task,{type,side}){
  const ignore={round,outcome:'rejected',feedbackKey:null}
  if(round.completed) return ignore
  const validSide=['left','right'].includes(side)
  const done=(changes,completed,key)=>({round:{...round,hint:null,...changes,completed},
    outcome:completed?'completed':'progress',feedbackKey:completed?key:null})
  if(round.compare){
    if(type!=='choose'||!validSide) return ignore
    const answer=task.left>task.right?'left':'right'
    const compare={...round.compare,attempts:round.compare.attempts+1,
      firstCorrect:round.compare.firstCorrect??(side===answer)}
    if(side===answer) return done({compare,side},true,'correct')
    return {round:{...round,compare,side,hint:compare.attempts>=2?answer:null},outcome:'wrong',feedbackKey:'wrong'}
  }
  if(round.share){
    if(type!=='share'||!validSide) return ignore
    const share={...round.share},other=side==='left'?'right':'left'
    if(share[side]>share[other]){
      share.rejected++
      return {round:{...round,share,side,hint:share.rejected>=2?other:null},outcome:'rejected',feedbackKey:'rejected'}
    }
    share[side]++
    share.remaining--
    share.rejected=0
    return done({share,side},!share.remaining&&share.left===share.right,'shareDone')
  }
  if(type==='submit'){
    if(round.placed===task.target)return done({},true,'full')
    return {round,outcome:'wrong',feedbackKey:round.placed<task.target?'tooFew':'tooMany'}
  }
  if(type==='remove'&&round.placed>(task.start??0))return done({placed:round.placed-1},false)
  if(type!=='add')return ignore
  if(round.placed>=CAPACITY)return {...ignore,feedbackKey:'capacity'}
  return done({placed:round.placed+1},false)
}

export const initialSave=()=>({version:1,lang:'zh-CN',soundOn:true,unlocked:['apple'],badges:[],plusDone:[]})
export function reward(save,r){
  const id=r.orchardId,next=ids[ids.indexOf(id)+1]
  if(!r.completed||r.index!==GROUP_SIZE-1||!save.unlocked.includes(id)) return save
  const add=(arr,v)=>v&&!arr.includes(v)?[...arr,v]:arr
  if(r.group==='plus') return save.badges.includes(id)?{...save,plusDone:add(save.plusDone,id)}:save
  return {...save,badges:add(save.badges,id),unlocked:add(save.unlocked,next)}
}
