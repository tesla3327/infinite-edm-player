import {SAMPLE_RATE,renderStem,masterTrack} from './dsp.js';
export const VOICES={liquid:{bass:'warm-sub',pad:'velvet'},neuro:{bass:'resonant-reese',pad:'stab'},anthem:{bass:'reese',lead:'supersaw'},jungle:{bass:'808-slide',lead:'dub'}};
function job(worker,data,transfer=[]){return new Promise((resolve,reject)=>{worker.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data.result);worker.onerror=e=>reject(new Error(e.message||'DSP worker failed'));worker.onmessageerror=()=>reject(new Error('DSP worker transfer failed'));worker.postMessage(data,transfer);});}
export async function renderTrack(track,context){
 let channels;
 const workers=[];
 try{
 if(typeof Worker!=='undefined'){
 try{for(let i=0;i<4;i++)workers.push(new Worker(new URL('./worker.js',import.meta.url),{type:'module'}));}
 catch{for(const w of workers)w.terminate();workers.length=0;}
 }
 if(workers.length){
 const stems=await Promise.all(['drums','bass','pad','lead'].map((stem,i)=>job(workers[i],{track,stem})));
 const transfer=stems.flatMap(s=>[...s.channels,...s.send].map(a=>a.buffer));
 channels=await job(workers[0],{action:'master',track,stems},transfer);
 }else channels=masterTrack(['drums','bass','pad','lead'].map(stem=>renderStem(track,stem)),track);
 }finally{for(const w of workers)w.terminate();}
 const length=channels[0].length;
 // AudioBuffer is only a final playback container, never a synthesis graph.
 const buffer=context?.createBuffer?context.createBuffer(2,length,SAMPLE_RATE):typeof AudioBuffer!=='undefined'?new AudioBuffer({length,numberOfChannels:2,sampleRate:SAMPLE_RATE}):null;
 if(buffer?.copyToChannel){channels.forEach((data,c)=>buffer.copyToChannel(data,c));return buffer;}
 return {sampleRate:SAMPLE_RATE,numberOfChannels:2,length,duration:length/SAMPLE_RATE,getChannelData(c){if(c!==0&&c!==1)throw new RangeError('Invalid channel');return channels[c];}};
}
