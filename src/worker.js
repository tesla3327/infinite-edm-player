import {renderStem,masterTrack} from './dsp.js';
self.onmessage=({data})=>{
 try{
 const result=data.action==='master'?masterTrack(data.stems,data.track):renderStem(data.track,data.stem);
 const arrays=Array.isArray(result)?result:[...result.channels,...result.send];
 self.postMessage({result},arrays.map(a=>a.buffer));
 }catch(error){self.postMessage({error:error.message});}
};
