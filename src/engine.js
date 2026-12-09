import {makeNextTrack,transitionPlan,crossfade,BAR} from './music.js';
import {renderTrack} from './render.js';
 export class DJEngine {
 constructor(onChange=()=>{}){this.onChange=onChange;this.active=0;this.decks=[null,null];this.bias='balanced';this.bars=64;this.imports=[];this.unlocked=false;}
 init(){
 if(this.ctx)return;
 const AudioCtx=globalThis.AudioContext||globalThis.webkitAudioContext;
 this.ctx=new AudioCtx();this.filter=this.ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=20000;
 const limiter=this.ctx.createDynamicsCompressor();limiter.threshold.value=-6;limiter.ratio.value=12;
 this.masterGain=this.ctx.createGain();this.masterGain.gain.value=1;
 this.analyser=this.ctx.createAnalyser();this.analyser.fftSize=2048;
 this.filter.connect(limiter);
 limiter.connect(this.masterGain);
 this.masterGain.connect(this.analyser);
 this.analyser.connect(this.ctx.destination);
 this.timer=setInterval(()=>this.tick(),100);
 }
 unlock(){
 if(!this.ctx||this.unlocked)return;
 this.unlocked=true;
 try{if(globalThis.navigator?.audioSession)globalThis.navigator.audioSession.type='playback';}catch{}
 try{
  const b=this.ctx.createBuffer(1,1,this.ctx.sampleRate||44100);
  const s=this.ctx.createBufferSource();s.buffer=b;s.connect(this.ctx.destination);s.start(0);
 }catch{}
 try{
  if(typeof Audio!=='undefined'){
   // Tiny silent 44-byte WAV unlocks iOS Safari playback category past the ringer switch.
   const a=new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA');
   a.playsInline=true;a.play()?.catch?.(()=>{});
  }
 }catch{}
 }
 async prepare(){
 this.onChange('Rendering next track…');
 if(this.imports.length){const item=this.imports.shift();return item;}
 const seed=crypto.randomUUID(),track=makeNextTrack(seed,{bias:this.bias,bars:this.bars,previous:this.lastGenerated});
 const buffer=await renderTrack(track,this.ctx);this.lastGenerated=track;
 return {track,buffer};
 }
 queue(){
 if(!this.preparing)this.preparing=this.prepare().then(item=>{this.ready=item;this.onChange('Next deck ready');}).catch(e=>{this.onChange(e.message);}).finally(()=>{this.preparing=null;});
 return this.preparing;
 }
 async play(){
 this.init();
 if(this.ctx.state==='running'&&this.decks[this.active]){await this.ctx.suspend();return;}
 // Unlock and resume synchronously inside the user gesture for Safari/iOS/Chrome.
 this.unlock();
 const resumePromise=this.ctx.resume();
 await resumePromise;
 if(!this.decks[this.active]){
 if(this.starting)return;this.starting=true;
 try{
  if(!this.ready&&this.preparing)await this.preparing;
  const item=this.ready||await this.prepare();
  this.ready=null;
  if(this.ctx.state!=='running')await this.ctx.resume();
  this.decks[this.active]=this.start(item,this.ctx.currentTime+.1);
  this.queue();
 }finally{this.starting=false;}
 }
 }
 start(item,time,muted=false,offset=0){
 if(item.track.archetype)this.lastGenerated=item.track;
 const source=this.ctx.createBufferSource();source.buffer=item.buffer;
 const gains={};
 const hpf=this.ctx.createBiquadFilter();hpf.type='highpass';hpf.frequency.value=20;hpf.Q.value=.707;source.connect(hpf);
 // Fourth-order Linkwitz–Riley-style complementary crossover bands.
 const chain=(type,freq,input)=>{let node=input;for(let n=0;n<2;n++){const f=this.ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=Math.SQRT1_2;node.connect(f);node=f;}return node;};
 for(const band of ['bass','mid','high']){
 let node=hpf;
 if(band!=='high')node=chain('lowpass',band==='bass'?220:2600,node);
 if(band!=='bass')node=chain('highpass',band==='high'?2600:220,node);
 const g=this.ctx.createGain();g.gain.value=muted?0:1;node.connect(g).connect(this.filter);gains[band]=g;
 }
 source.onended=()=>{source.disconnect();hpf.disconnect();for(const gain of Object.values(gains))gain.disconnect();};
 source.start(time,offset);
 return {...item,source,gains,hpf,start:time-offset,cueTime:time};
 }
 async skip(automatic=false){
 if(!this.ctx||!this.decks[this.active]||this.transition||this.skipping)return;
 this.skipping=true;
 try{
 if(!this.ready)await this.queue();
 if(!this.ready)return;
 const outgoing=this.decks[this.active],plan=transitionPlan(automatic?outgoing.start+Math.floor((outgoing.track.bars-8)/16)*16*BAR-.2:this.ctx.currentTime,outgoing.start,automatic?64:16);
 // Start the intro on the shared phrase downbeat.
 const drop=this.ready.track.sections.find(s=>s.name==='drop');
 const offset=drop?Math.max(0,drop.start-BAR*4):0;
 const incoming=this.start(this.ready,plan.start,true,offset);this.ready=null;
 const next=1-this.active;this.decks[next]=incoming;
 for(const band of ['high','mid']){
 const outCurve=new Float32Array(129),inCurve=new Float32Array(129);
 for(let i=0;i<129;i++){const g=crossfade(i/128);outCurve[i]=g.out[band];inCurve[i]=g.in[band];}
 outgoing.gains[band].gain.setValueCurveAtTime(outCurve,plan.start,plan.end-plan.start);
 incoming.gains[band].gain.setValueCurveAtTime(inCurve,plan.start,plan.end-plan.start);
 }
 // A 6 ms de-click ending/starting at the phrase downbeat.
 outgoing.gains.bass.gain.setValueAtTime(1,plan.swap-.006);
 outgoing.gains.bass.gain.linearRampToValueAtTime(0,plan.swap);
 incoming.gains.bass.gain.setValueAtTime(0,plan.swap);
 incoming.gains.bass.gain.linearRampToValueAtTime(1,plan.swap+.006);
 outgoing.hpf.frequency.setValueAtTime(20,plan.start);
 outgoing.hpf.frequency.exponentialRampToValueAtTime(3200,plan.end);
 outgoing.source.stop(plan.end);
 this.transition={...plan,next,harmonic:`${outgoing.track.camelot||'?'} → ${incoming.track.camelot||'?'}`};this.onChange(this.transition.harmonic+' · Phrase-locked transition queued');
 }finally{this.skipping=false;}
 }
 tick(){
 if(!this.ctx||this.ctx.state!=='running')return;
 const now=this.ctx.currentTime;
 if(this.transition&&now>=this.transition.end){this.decks[this.active]=null;this.active=this.transition.next;this.transition=null;this.queue();}
 const d=this.decks[this.active];
 if(d&&!this.transition&&now>=d.start+Math.floor((d.track.bars-8)/16)*16*BAR-.3)this.skip(true).catch(e=>this.onChange(e.message));
 }
 setFilter(value){
 if(!this.ctx)return;
 this.filter.type=value<0?'lowpass':'highpass';
 const freq=value<0?20000*Math.pow(80/20000,-value):20*Math.pow(8000/20,value);
 this.filter.frequency.setTargetAtTime(freq,this.ctx.currentTime,.04);this.filter.Q.value=.7;
 }
 async addFiles(files){
 this.init();
 for(const file of files){
 try{
 const buffer=await this.ctx.decodeAudioData(await file.arrayBuffer());
 if(buffer.duration<BAR*16)throw new Error('Imported tracks need at least 16 bars');
 this.imports.push({buffer,track:{seed:file.name,bpm:174,key:'User audio',energy:1,vibe:'Imported · assumes 174 BPM, downbeat at 0',duration:buffer.duration,sections:[{name:'imported',start:0,end:buffer.duration}]}});
 }catch(e){this.onChange(file.name+': '+e.message);}
 }
 this.onChange(this.imports.length+' imported track(s) queued after the ready deck');
 }
}
