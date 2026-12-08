import {random} from './music.js';
// Voice settings drive actual oscillator, envelope and filter differences.
export const VOICES={
 liquid:{bass:'sine',lead:'sine',pad:'triangle',cutoff:1800,attack:.08,release:1,detune:3},
 neuro:{bass:'sawtooth',lead:'square',pad:'sawtooth',cutoff:800,attack:.003,release:.25,detune:22},
 anthem:{bass:'sawtooth',lead:'sawtooth',pad:'sawtooth',cutoff:6500,attack:.012,release:.6,detune:14},
 jungle:{bass:'sine',lead:'square',pad:'square',cutoff:1400,attack:.004,release:.4,detune:0}
};
export async function renderTrack(track){
 const rate=22050,ctx=new OfflineAudioContext(2,Math.ceil(track.duration*rate),rate),voice=VOICES[track.archetype]||VOICES.liquid;
 const master=ctx.createGain(),comp=ctx.createDynamicsCompressor();master.gain.value=.65;comp.threshold.value=-12;comp.ratio.value=6;master.connect(comp);comp.connect(ctx.destination);
 const rng=random(track.seed+'noise'),noise=ctx.createBuffer(1,rate,rate),data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=rng()*2-1;
 for(const e of track.events){
 const gain=ctx.createGain(),end=Math.min(track.duration,e.time+e.duration);
 if(end<=e.time+.002)continue;
 const attack=Math.min((end-e.time)*.25,e.type==='pad'?voice.attack*3:e.type==='lead'?voice.attack:.003);
 gain.gain.setValueAtTime(.0001,e.time);gain.gain.exponentialRampToValueAtTime(Math.max(.001,e.level),e.time+attack);gain.gain.exponentialRampToValueAtTime(.0001,end);gain.connect(master);
 if(e.type==='snare'||e.type==='hat'||e.type==='crash'){
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter();src.buffer=noise;src.loop=true;src.playbackRate.value=track.archetype==='jungle'?1+(e.time%1)*.25:1;f.type='highpass';f.frequency.value=e.type==='hat'?7000:e.type==='crash'?3500:track.archetype==='neuro'?1900:1000;src.connect(f).connect(gain);src.start(e.time);src.stop(end);
 if(e.type!=='snare')continue;
 // Tonal snare body underneath the break's noise transient.
 const body=ctx.createOscillator(),bodyGain=ctx.createGain();body.frequency.setValueAtTime(190,e.time);body.frequency.exponentialRampToValueAtTime(110,end);bodyGain.gain.value=.35;body.connect(bodyGain).connect(gain);body.start(e.time);body.stop(end);
 }else{
 const freq=440*2**((e.note-69)/12),count=e.type==='lead'&&track.archetype==='anthem'?5:e.type==='pad'||(e.type==='bass'&&track.archetype==='neuro')?2:1;
 for(let i=0;i<count;i++){
 const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),level=ctx.createGain();level.gain.value=1/count;
 o.type=e.type==='kick'?'sine':voice[e.type];o.frequency.setValueAtTime(e.type==='kick'?155:freq,e.time);
 if(e.type==='kick')o.frequency.exponentialRampToValueAtTime(43,e.time+.1);
 if(e.slide!=null)o.frequency.exponentialRampToValueAtTime(440*2**((e.slide-69)/12),end);
 o.detune.value=(i-(count-1)/2)*voice.detune;f.type='lowpass';f.Q.value=track.archetype==='neuro'?5:.7;
 const cutoff=e.type==='bass'?(track.archetype==='liquid'?180:track.archetype==='jungle'?240:voice.cutoff):voice.cutoff;
 f.frequency.setValueAtTime(cutoff,e.time);f.frequency.exponentialRampToValueAtTime(Math.max(80,cutoff*voice.release),end);
 o.connect(f).connect(level).connect(gain);
 if(track.archetype==='neuro'&&e.type==='bass'){
 const mod=ctx.createOscillator(),depth=ctx.createGain();mod.frequency.value=freq*2;depth.gain.value=freq*1.8;mod.connect(depth).connect(o.frequency);mod.start(e.time);mod.stop(end);
 const lfo=ctx.createOscillator(),sweep=ctx.createGain();lfo.frequency.value=6; sweep.gain.value=450;lfo.connect(sweep).connect(f.frequency);lfo.start(e.time);lfo.stop(end);
 }
 o.start(e.time);o.stop(end);
 }
 }}
 const rendered=await ctx.startRendering();
 let peak=0;
 for(let c=0;c<rendered.numberOfChannels;c++){const d=rendered.getChannelData(c);for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>peak)peak=a;}}
 if(peak>1e-4){const scale=.89/peak;for(let c=0;c<rendered.numberOfChannels;c++){const d=rendered.getChannelData(c);for(let i=0;i<d.length;i++)d[i]*=scale;}}
 return rendered;
}
