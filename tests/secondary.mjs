import {readFileSync} from 'node:fs'
import {parse,search} from '../engine.mjs'
const targets=[['k4',3.21366],['k6',3.234699],['k7',4.885489]]
const output=[]
for(const [name,catalogue] of targets){
  const rows=parse(readFileSync(new URL('../'+name+'.csv',import.meta.url),'utf8'))
  const result=search(rows,2)
  const report={name,n:rows.length,catalogue}
  for(const method of ['ordinary','robust','pair']){
    const period=result[method]?.period??null
    report[method]={period,hit:period!==null&&Math.abs(period-catalogue)<.01}
  }
  output.push(report)
}
console.log(JSON.stringify(output,null,2))
import assert from 'node:assert/strict'
assert.deepEqual(output,JSON.parse(readFileSync(new URL('../secondary.json',import.meta.url))))
