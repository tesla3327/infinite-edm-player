import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SVF,saturate,sidechainEnvelope,duck,reverbDelay,renderStem,SAMPLE_RATE} from '../src/dsp.js';
import {renderTrack} from '../src/render.js';
import {makeTrack,ARCHETYPES} from '../src/music.js';
test('SVF rejects high frequencies and stays stable during resonant sweeps',()=>{
 const energy=f=>{const filter=new SVF(600);let sum=0;for(let i=0;i<44100;i++){const x=filter.process(Math.sin(2*Math.PI*f*i/SAMPLE_RATE));assert.ok(Number.isFinite(x));sum+=x*x;}return sum;};
 assert.ok(energy(80)>energy(8000)*100);
 const f=new SVF();for(let i=0;i<44100;i++){if(i%64===0)f.set(50+i%17000,2);assert.ok(Math.abs(f.process(i===0?1:0))<4);}
});
test('tanh saturation is bounded, symmetric and monotonic',()=>{for(let x=0;x<10;x+=.1){assert.ok(saturate(x)<=1);assert.equal(saturate(-x),-saturate(x));assert.ok(saturate(x+.1)>=saturate(x));}});
test('kick/snare envelope ducks transients and recovers',()=>{
 const track={duration:1,events:[{type:'kick',time:.1,level:.6},{type:'snare',time:.5,level:.32}]},env=sidechainEnvelope(track),out=duck([new Float32Array(44100).fill(1)],env)[0];
 assert.equal(out[0],1);assert.ok(out[4410]<.25);assert.ok(out[22050]<.6);assert.ok(out[18000]>.99);
});
test('comb/allpass reverb and ping-pong delay create a finite stereo tail',()=>{
 const l=new Float32Array(44100),r=new Float32Array(44100);l[0]=r[0]=1;
 const wet=reverbDelay([l,r]);let width=0,tail=0;for(let i=1000;i<44100;i++){assert.ok(Number.isFinite(wet[0][i])&&Number.isFinite(wet[1][i]));width+=Math.abs(wet[0][i]-wet[1][i]);tail+=Math.abs(wet[0][i]);}assert.ok(width>1&&tail>1);
});
for(const archetype of Object.keys(ARCHETYPES))test(`64-bar ${archetype}: stereo 44.1 kHz, loudness, finite samples and render budget`,async()=>{
 const track=makeTrack('studio-validation',{archetype,bars:64}),start=performance.now(),buffer=await renderTrack(track),elapsed=performance.now()-start;
 assert.equal(buffer.sampleRate,44100);assert.equal(buffer.numberOfChannels,2);assert.equal(buffer.length,Math.ceil(track.duration*44100));
 let peak=0,sum=0,width=0;const l=buffer.getChannelData(0),r=buffer.getChannelData(1);
 for(let i=0;i<l.length;i++){assert.ok(Number.isFinite(l[i])&&Number.isFinite(r[i]));peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));sum+=l[i]*l[i]+r[i]*r[i];width+=Math.abs(l[i]-r[i]);}
 const rms=Math.sqrt(sum/(2*l.length));assert.ok(peak<=.90);assert.ok(rms>.18&&rms<.28,`RMS ${rms}`);assert.ok(width/l.length>.001);assert.ok(elapsed<1500,`Render took ${elapsed}ms`);
 const rmsSection=s=>{let sum=0,count=0;for(let i=Math.ceil(s.start*44100);i<Math.floor(s.end*44100);i++){sum+=l[i]*l[i]+r[i]*r[i];count+=2;}return Math.sqrt(sum/count);};
 const breakdown=rmsSection(track.sections.find(s=>s.name==='breakdown'));
 for(const drop of track.sections.filter(s=>s.name==='drop'))assert.ok(20*Math.log10(rmsSection(drop)/breakdown)>=2.5);
 console.log(`${archetype}: ${elapsed.toFixed(0)}ms, RMS ${rms.toFixed(3)}, peak ${peak.toFixed(3)}`);
});
test('unavailable Workers use deterministic in-process DSP and playback context receives stereo PCM',async()=>{
 const full=makeTrack('fallback',{archetype:'neuro',bars:32}),track={...full,duration:.5,events:[{type:'kick',time:0,level:.6,duration:.1},{type:'bass',time:0,note:36,level:.13,duration:.45}]};
 const threaded=await renderTrack(track),previous=globalThis.Worker;
 try{
 globalThis.Worker=undefined;
 const fallback=await renderTrack(track);for(let c=0;c<2;c++)assert.deepEqual(fallback.getChannelData(c),threaded.getChannelData(c));
 let copied=0;const expected={copyToChannel(data,c){assert.equal(data.length,22050);assert.ok(c===0||c===1);copied++;}};
 const context={createBuffer(channels,length,rate){assert.equal(channels,2);assert.equal(length,22050);assert.equal(rate,44100);return expected;}};
 assert.equal(await renderTrack(track,context),expected);assert.equal(copied,2);
 // Construction failure (blocked module workers, for example) also falls back.
 globalThis.Worker=class {constructor(){throw new Error('Worker unavailable');}};
 const blocked=await renderTrack(track);assert.deepEqual(blocked.getChannelData(0),fallback.getChannelData(0));
 }finally{globalThis.Worker=previous;}
});

test('all 14 patches produce distinct drum, bass, pad and lead PCM',()=>{
 for(const stem of ['drums','bass','pad','lead']){
 const signatures=Object.keys(ARCHETYPES).map(archetype=>{
 const track=makeTrack('patch-test',{archetype,bars:32});
 const event={type:stem==='drums'?'snare':stem,time:0,note:stem==='bass'?36:60,duration:.2,level:.1};
 const {channels}=renderStem({...track,duration:.25,events:[event]},stem);
 return JSON.stringify(Array.from(channels[0].subarray(100,300)));
 });
 assert.equal(new Set(signatures).size,14,`${stem} patches must sound distinct`);
 }
});
