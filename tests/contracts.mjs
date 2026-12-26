import {parse,trial,search} from '../engine.mjs'
import {simulate} from '../scenarios.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

for(const text of ['','day,mag\n1,1','day,ppt\n1,0x10','day,ppt\n1,NaN','day,ppt\n1,2\n0,2',
  'day,ppt\n2,','day,ppt\n1,2,3','day,ppt\n1,1e100','day,ppt\n1,Infinity','day,ppt\n1,2\n1,2'])assert.throws(()=>parse(text))
const bad=spawnSync(process.execPath,[fileURLToPath(new URL('../cli.mjs',import.meta.url)),fileURLToPath(new URL('broken.csv',import.meta.url))])
assert.equal(bad.status,1);assert.match(bad.stderr.toString(),/order/)
assert.throws(()=>search([[1,0],[2,0]]),/span/)
assert.throws(()=>search(Array.from({length:50},(_,i)=>[i*3,0])),/budget/)
assert.throws(()=>search(Array.from({length:20001},(_,i)=>[i*.001,0])),/size/)
assert.throws(()=>search([[1,0]],NaN),/hours/)
assert.throws(()=>trial([[0,0]],1,0,1),/trial/)

const rows=Array.from({length:73},(_,i)=>[22+i*.091,Math.sin(i/6)+.17*Math.cos(i)])
const duration=4/24
const fast=search(rows,4)
let comparisons=0
for(const bin of fast.profile){
  const p=bin.period, n=Math.ceil(p*4/duration)
  let best=0,floor=0,pair=0
  for(let j=0;j<n;j++){
    const t=trial(rows,p,rows[0][0]+p*j/n,duration)
    best=Math.max(best,t.ordinary);floor=Math.max(floor,t.robust)
    pair=Math.max(pair,t.pair);comparisons++
  }
  assert(Math.abs(bin.pair-pair)<1e-9 && Math.abs(bin.ordinary-best)<1e-9 && Math.abs(bin.robust-floor)<1e-9)
}
assert.equal(comparisons,fast.cells)
const reference=parse(readFileSync(new URL('../tres.csv',import.meta.url),'utf8'))
const real=search(reference)
assert(Math.abs(real.robust.period-2.47063)<.01)
const chosen=real.robust
assert.equal(chosen.events.length,14)
for(const e of chosen.events){
  const fresh=reference.filter((_,i)=>i<e.first||i>=e.end)
  const test=trial(fresh,chosen.period,chosen.epoch,chosen.duration)
  assert(Math.abs(test.ordinary-e.after)<1e-7)
}
const {rows:dirty,period}=simulate(7)
const forecast=search(dirty)
assert(Math.abs(forecast.robust.period-period)<.015)
assert(Math.abs(forecast.ordinary.period-period)>.015)
console.log(JSON.stringify({comparisons,realRefits:chosen.events.length,duplicateRejected:true,simulation:period}))
const single=search(Array.from({length:70},(_,i)=>[2454000+5*i/69,i===0?-56.6:0]),5)
assert.equal(single.robust,null);assert.equal(single.pair,null)
const realPair=real.pair
let worst=Infinity,pairs=0
for(const [i,a] of realPair.events.entries())for(const b of realPair.events.slice(i+1)){
  const rest=reference.filter((_,j)=>(j<a.first||j>=a.end)&&(j<b.first||j>=b.end))
  worst=Math.min(worst,trial(rest,realPair.period,realPair.epoch,realPair.duration).ordinary)
  pairs++
}
assert(Math.abs(worst-realPair.pair)<1e-7)
console.log({realPairs:pairs,worst})
