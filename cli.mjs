import {readFileSync,statSync} from 'node:fs'
import {parse,search} from './engine.mjs'
import {simulate} from './scenarios.mjs'
try{
  const [input='demo',hours='2',mode]=process.argv.slice(2)
  if(mode!==undefined&&mode!=='--full')throw Error('usage')
  const file=input==='demo'?new URL('./tres.csv',import.meta.url):input
  if(input!=='injected'&&statSync(file).size>1500000)throw Error('size')
  const rows=input==='injected'?simulate(7).rows:parse(readFileSync(file,'utf8'))
  const res=search(rows,Number(hours))
  const brief=x=>x&&({period:x.period,depth:x.depth,events:x.events.length,ordinary:x.ordinary,robust:x.robust,pair:x.pair})
  console.log(JSON.stringify({source:input==='demo'?'Kepler Q1 TrES-2':input==='injected'?'simulation 7':'user CSV',
    n:rows.length,...(mode?res:{cells:res.cells,shortSpan:res.shortSpan,ordinary:brief(res.ordinary),robust:brief(res.robust),pair:brief(res.pair)})},null,2))
}catch(e){
  console.error('Input rejected:',e.code||e.message)
  process.exitCode=1
}
