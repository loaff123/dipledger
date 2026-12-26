// Reader restricted to four exact MAST products. No generic FITS assumptions.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const bytes=readFileSync(process.argv[2])
const known=[
  '10bfca91bdd928deda2e638de7a27cdc940b879452408a96b5be6146944639e9',
  '884874deb4f64de1ec885187ee81a786ef071ffcf958f9925055f6f7ce26a6ab',
  '9fa1cfd9ec06c1640dd622cbcc68808219d6d7af8630798d2402e97509d1d615',
  '33f6d14d7400de3846b3209af61b95236ebdf653f159d19e801fa1c5379f59ab'
]
assert(known.includes(createHash('sha256').update(bytes).digest('hex')))
const header=bytes.indexOf('XTENSION')
const end=bytes.indexOf('END     ',header)
const start=Math.ceil((end+80)/2880)*2880
assert(header>0&&end>header)
const rows=[]
for(let i=0;i<1639;i++){
  const k=start+100*i
  const t=bytes.readDoubleBE(k),flux=bytes.readFloatBE(k+32),quality=bytes.readInt32BE(k+40)
  if(quality===0 && Number.isFinite(t) && Number.isFinite(flux) && flux>0)rows.push([t,flux])
}
assert(rows.length>1200)
const v=rows.map(x=>x[1]).sort((a,b)=>a-b)
const median=(v[Math.floor(v.length/2)]+v[Math.floor((v.length-1)/2)])/2
console.error({header,end,start,n:rows.length,median})
console.log('day,ppt')
for(const [t,y] of rows)console.log(t.toFixed(8)+','+((y/median-1)*1000).toFixed(6))
