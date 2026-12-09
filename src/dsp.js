import {random,ARCHETYPES} from './music.js';
export const SAMPLE_RATE=44100;
const TAU=2*Math.PI;
export const saturate=(x,drive=1)=>Math.tanh(x*drive);
// Topology-preserving state variable filter; stable even during cutoff sweeps.
export class SVF {
 constructor(cutoff=1000,q=.707){this.s1=0;this.s2=0;this.set(cutoff,q);}
 set(cutoff,q=.707){this.g=Math.tan(Math.PI*Math.max(10,Math.min(18000,cutoff))/SAMPLE_RATE);this.k=1/q;this.a=1/(1+this.g*(this.g+this.k));}
 process(x){const v1=(this.s1+this.g*(x-this.s2))*this.a,v2=this.s2+this.g*v1;this.s1=2*v1-this.s1;this.s2=2*v2-this.s2;return v2;}
}
export function sidechainEnvelope(track,n=Math.ceil(track.duration*SAMPLE_RATE)){
 const env=new Float32Array(n);
 for(const e of track.events){if(e.type!=='kick'&&e.type!=='snare')continue;
 const start=Math.round(e.time*SAMPLE_RATE),len=Math.min(n-start,Math.ceil(.24*SAMPLE_RATE)),strength=e.type==='kick'?.8:Math.min(.55,e.level*1.6);
 for(let j=0;j<len;j++){const v=strength*Math.exp(-j/(SAMPLE_RATE*.055));if(v>env[start+j])env[start+j]=v;}}
 return env;
}
export function duck(channels,env){for(const data of channels)for(let i=0;i<data.length;i++)data[i]*=1-env[i];return channels;}
const cache=new Map();
export function drumShot(type,variant=0){
 const key=type+variant;if(cache.has(key))return cache.get(key);
 const length={kick:.45,snare:.38,hat:.09,crash:2}[type],n=Math.ceil(length*SAMPLE_RATE),out=[new Float32Array(n),new Float32Array(n)],rng=random('kit-'+key);
 for(let c=0;c<2;c++){let phase=0,low=0,prev=0;
 for(let i=0;i<n;i++){const t=i/SAMPLE_RATE,noise=rng()*2-1;low+=.24*(noise-low);let x;
 if(type==='kick'){phase+=TAU*(49+235*Math.exp(-t/.025))/SAMPLE_RATE;x=.85*Math.sin(phase)*Math.exp(-t/.11)+.24*Math.sin(TAU*155*t)*Math.exp(-t/.025)+.22*(noise-low)*Math.exp(-t/.002);}
 else if(type==='snare')x=.65*Math.sin(TAU*(200+variant*3)*t)*Math.exp(-t/.055)+.25*Math.sin(TAU*345*t)*Math.exp(-t/.035)+1.2*(noise-low)*Math.exp(-t/(.075+variant*.008))+.35*(noise-prev)*Math.exp(-t/.005);
 else x=(noise-prev)*.55*Math.exp(-t/(type==='hat'?.018:.45));
 prev=noise;out[c][i]=Math.tanh(x*1.3)*Math.min(1,i/32,(n-i)/220);
 }}
 // Low end stays centered.
 if(type==='kick')out[1].set(out[0]);cache.set(key,out);return out;
}
// PolyBLEP removes discontinuity aliasing from saw voices.
function saw(p,dt){let b=0;if(p<dt){const t=p/dt;b=t+t-t*t-1;}else if(p>1-dt){const t=(p-1)/dt;b=t*t+t+t+1;}return 2*p-1-b;}
export function renderStem(track,stem){
 const voice=track.voice||ARCHETYPES[track.archetype]?.voice||ARCHETYPES.neuro.voice;
 const n=Math.ceil(track.duration*SAMPLE_RATE),out=[new Float32Array(n),new Float32Array(n)],send=[new Float32Array(n),new Float32Array(n)];
 for(const e of track.events){const drum=['kick','snare','hat','crash'].includes(e.type);if(stem==='drums'?!drum:e.type!==stem)continue;
 const start=Math.round(e.time*SAMPLE_RATE);
 if(drum){const variant=voice.kit*.3+(track.family==='jungle'?Math.floor(e.time*8)%3:0),shot=drumShot(e.type,variant),len=Math.min(shot[0].length,n-start,['jungle','drumfunk','minimal'].includes(track.archetype)&&e.type==='snare'?Math.ceil(e.duration*SAMPLE_RATE):n);
 for(let c=0;c<2;c++)for(let j=0;j<len;j++){const x=shot[c][j]*Math.min(1,(len-j)/88)*e.level*(e.type==='snare'?1.65:1);out[c][start+j]+=x;if(e.type==='snare')send[c][start+j]+=x*(track.archetype==='dubjungle'?.6:.16);}
 continue;}
 const bass=stem==='bass',pad=stem==='pad',neuro=track.archetype==='neuro',sub=bass&&['warm-sub','round-sub','sine-air','808-slide','dub-808','deep-sub','pure-sub','distorted-808'].includes(voice.bass);
 const melodic=['rhodes','piano-saw','fm-bell','wood-fm','cinema','click'].includes(voice.lead),square=['dub-square','skank','square-screech'].includes(voice.lead),crunchy=['warehouse','grit','rock-saw'].includes(voice.lead);
 const len=Math.min(n-start,Math.ceil(e.duration*SAMPLE_RATE)),freq=440*2**((e.note-69)/12),target=e.slide==null?freq:440*2**((e.slide-69)/12),voices=sub||(pad&&voice.pad==='velvet')?1:!bass&&!pad&&['supersaw','rock-saw'].includes(voice.lead)?5:3;
 const phases=new Float64Array(voices),steps=Array.from({length:voices},(_,v)=>2**(((v-(voices-1)/2)*(neuro?12:3+voice.kit*.6))/1200));
 const fl=new SVF(pad?1000+voice.kit*100:1800,neuro?1.8:.707),fr=new SVF(pad?1100+voice.kit*100:1900,neuro?1.8:.707);let subphase=0;
 for(let j=0;j<len;j++){
 const t=j/SAMPLE_RATE,f=freq+(target-freq)*Math.min(1,t/.12),dt=f/SAMPLE_RATE;subphase+=TAU*dt;
 let l=0,r=0;
 for(let v=0;v<voices;v++){const step=dt*steps[v];phases[v]+=step;if(phases[v]>=1)phases[v]-=1;let x=sub?Math.sin(subphase)+(.04+voice.kit*.012)*Math.sin(subphase*3):saw(phases[v],step);
 if(bass&&voice.bass==='distorted-808')x=Math.tanh(x*4)*Math.exp(-t*1.5);
 if(bass&&!sub){
 const wobble=Math.sin(TAU*t*(voice.bass==='frog'?8:3));
 if(voice.bass==='fm-reese'||voice.bass==='frog')x=Math.sin(TAU*phases[v]+(voice.bass==='frog'?5:3)*Math.sin(subphase*2)*(1+wobble*.5));
 else x=Math.tanh(x*(voice.bass==='crunch'?5:2))+ .2*Math.sin(subphase*(voice.bass==='industrial'?1.01:2));
 }
 if(pad&&voice.pad==='velvet')x=Math.sin(TAU*phases[v]+.45*Math.sin(TAU*phases[v]*2)*Math.exp(-t*3))*Math.exp(-t*.65);
 if(!bass&&!pad){
 if(melodic){
 const index=voice.lead==='fm-bell'?3:voice.lead==='wood-fm'?1.7:.5;
 x=Math.sin(TAU*phases[v]+index*Math.sin(TAU*phases[v]* (voice.lead==='fm-bell'?3.5:2))*Math.exp(-t*5))*Math.exp(-t*(voice.lead==='click'?30:2));
  if(voice.lead==='piano-saw')x=.65*x+.35*saw(phases[v],step);
 }else if(square)x=Math.tanh(Math.sin(TAU*phases[v])*5)*Math.exp(-t*4);
 else if(voice.lead==='metal')x=Math.sin(TAU*phases[v]+2*Math.sin(subphase*3.14))*Math.exp(-t*8);
 else if(crunchy)x=Math.tanh(x*3)*Math.exp(-t*2);
 }
 const pan=voices===1?.5:v/(voices-1);l+=x*(1-.6*pan)/voices;r+=x*(.4+.6*pan)/voices;}
 if(e.sweep&&j%256===0){const cut=300+7000*j/len;fl.set(cut);fr.set(cut*1.03);}
 if(neuro&&bass&&j%64===0){const cut=450+1400*(.5+.5*Math.sin(TAU*(e.time+t)*track.bpm/120));fl.set(cut,1.8);fr.set(cut*1.03,1.8);}
 if(!sub){l=fl.process(l);r=fr.process(r);if(bass){l=Math.tanh(l*2.5)*.65+Math.sin(subphase)*.35;r=Math.tanh(r*2.5)*.65+Math.sin(subphase)*.35;}}
 const attack=pad?.09:.004,release=pad?.25:.025,env=Math.min(1,t/attack,(len-j)/(SAMPLE_RATE*release)),gain=e.level*(bass?2.5:pad?2.5:2)*env;
 l*=gain;r*=gain;out[0][start+j]+=l;out[1][start+j]+=r;
 if(!bass){send[0][start+j]+=l*(pad?.45:.3);send[1][start+j]+=r*(pad?.45:.3);}
 }
 }
 if(stem==='bass'||stem==='pad'){const env=sidechainEnvelope(track,n);duck(out,env);duck(send,env);}
 return {channels:out,send};
}
// Four parallel damped combs per side, followed by two serial allpasses.
export function reverbDelay(input,bpm=174){
 const n=input[0].length,out=[new Float32Array(n),new Float32Array(n)],delays=[1557,1617,1491,1422],beat=Math.round(SAMPLE_RATE*60/bpm*.75),dl=new Float32Array(beat),dr=new Float32Array(beat);
 for(let c=0;c<2;c++){
 const combs=delays.map(d=>new Float32Array(d+c*37)),pos=new Int32Array(4),damp=new Float64Array(4),aps=[new Float32Array(225+c*17),new Float32Array(556+c*23)],apPos=[0,0];
 for(let i=0;i<n;i++){let wet=0;for(let k=0;k<4;k++){const b=combs[k],p=pos[k],v=b[p];damp[k]+=.3*(v-damp[k]);b[p]=input[c][i]+damp[k]*.77;pos[k]=(p+1)%b.length;wet+=v*.18;}
 for(let k=0;k<2;k++){const b=aps[k],p=apPos[k],v=b[p];b[p]=wet+v*.5;wet=v-wet*.5;apPos[k]=(p+1)%b.length;}out[c][i]=wet;}
 }
 for(let i=0;i<n;i++){const p=i%beat,l=dl[p],r=dr[p];dl[p]=input[0][i]+r*.42;dr[p]=input[1][i]+l*.42;out[0][i]+=r*.38;out[1][i]+=l*.38;}
 return out;
}
export function masterTrack(stems,track){
 const n=stems[0].channels[0].length,out=stems[0].channels,send=stems[0].send;
 for(let s=1;s<stems.length;s++)for(let c=0;c<2;c++)for(let i=0;i<n;i++){out[c][i]+=stems[s].channels[c][i];send[c][i]+=stems[s].send[c][i];}
 const wet=reverbDelay(send,track.bpm);let env=0,sum=0;
 for(let i=0;i<n;i++){let l=out[0][i]+wet[0][i],r=out[1][i]+wet[1][i];const peak=Math.max(Math.abs(l),Math.abs(r));env+=(peak>env?.008:.00015)*(peak-env);const gain=env>.24?(.24+(env-.24)/3)/env:1;l=Math.tanh(l*gain*2);r=Math.tanh(r*gain*2);out[0][i]=l;out[1][i]=r;sum+=l*l+r*r;}
 const rms=Math.sqrt(sum/(2*n)),gain=Math.min(8,.23/Math.max(.000001,rms));
 for(let c=0;c<2;c++)for(let i=0;i<n;i++){const fade=Math.min(1,i/220,(n-1-i)/220);out[c][i]=Math.max(-.891,Math.min(.891,out[c][i]*gain))*fade;}
 for(const breath of track.breaths||[]){const start=Math.round(breath.start*SAMPLE_RATE),end=Math.round(breath.end*SAMPLE_RATE);for(let c=0;c<2;c++)for(let i=start;i<end;i++)out[c][i]*=Math.max(0,1-(i-start)/220);}
 return out;
}
