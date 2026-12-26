import {search} from './engine.mjs'
self.onmessage=({data})=>{
  try{self.postMessage({result:search(data.rows,data.hours)})}
  catch(e){self.postMessage({error:e.message})}
}
