export const BPM=174, BEAT=60/BPM, BAR=BEAT*4;
export function random(seed) {
 if(typeof seed!=='string'||!seed.trim()||seed.length>128) throw new TypeError('Invalid seed');
 let a=2166136261; for(const c of seed) a=Math.imul(a^c.charCodeAt(0),16777619);
 return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
}
export const ARCHETYPES = {
 liquid:{name:'Liquid',mode:'Dorian',scale:[0,2,3,5,7,9,10],bassStyle:'warm-sub',timbre:'Rhodes / velvet pad',kick:[0,2.5],snare:[1,2.75,3],bass:[0,1.75,2.5],phrase:[0,2,4,5,4,2,1,0],progression:[0,3,1,4]},
 neuro:{name:'Dark Neurofunk',mode:'Phrygian',scale:[0,1,3,5,7,8,10],bassStyle:'FM-Reese',timbre:'metallic stab',kick:[0,.75,2,2.75],snare:[1,3],bass:[0,.75,1.5,2,2.75,3.5],phrase:[0,1,0,4,1,0,6,1],progression:[0,1,0,5]},
 anthem:{name:'Dancefloor Anthem',mode:'Aeolian',scale:[0,2,3,5,7,8,10],bassStyle:'punch-saw',timbre:'supersaw / arpeggio',kick:[0,1.75,2.5],snare:[1,3],bass:[0,.5,1.5,2,2.5,3.5],phrase:[0,4,7,6,4,2,4,7],progression:[0,5,2,6]},
 jungle:{name:'Jungle / Breakbeat',mode:'Aeolian',scale:[0,2,3,5,7,8,10],bassStyle:'808-slide',timbre:'dub square stab',kick:[0,1.5,2.75],snare:[1,1.75,2.5,3,3.5,3.75],bass:[0,1.5,3.25],phrase:[0,4,2,0,6,4,1,0],progression:[0,0,3,6]}
};
const KEYS=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
export function makeTrack(seed,{bars=64,bias='balanced',archetype}={}) {
 const rng=random(seed);
 if(!Number.isInteger(bars)||bars<32||bars>128) throw new RangeError('Use 32–128 bars');
 const ids=Object.keys(ARCHETYPES),roll=rng();
 archetype??=ids[Math.floor(roll*4)];
 if(!ARCHETYPES[archetype])throw new TypeError('Unknown archetype');
 const profile=ARCHETYPES[archetype],root=28+Math.floor(rng()*12),key=KEYS[root%12];
 const energy=bias==='heavy'?.95:bias==='liquid'?.45:archetype==='liquid'?.55:.8+rng()*.15;
 const edges=[0,.125,.25,.5,.625,.875,1].map(x=>Math.round(x*bars)*BAR);
 const sections=['intro','build','drop','breakdown','drop','outro'].map((name,i)=>({name,start:edges[i],end:edges[i+1]}));
 const events=[];
 const add=(type,beat,note,duration,level,extra={})=>events.push({type,time:beat*BEAT,note,duration:Math.min(duration*BEAT,bars*BAR-beat*BEAT),level,...extra});
 const tone=degree=>root+profile.scale[((degree%7)+7)%7]+12*Math.floor(degree/7);
 for(let bar=0;bar<bars;bar++){
 const section=sections.find(s=>bar*BAR>=s.start&&bar*BAR<s.end).name,drop=section==='drop',quiet=section==='intro'||section==='breakdown';
 const chord=profile.progression[Math.floor(bar/4)%4];
 if(bar%2===0)for(const degree of [chord,chord+2,chord+4,chord+6])add('pad',bar*4,tone(degree)+12,archetype==='neuro'?.35:archetype==='jungle'?.65:8,.025);
 if(!quiet){
 for(const b of profile.kick)add('kick',bar*4+b,0,.4,.6);
 for(const b of profile.snare)add('snare',bar*4+b,0,archetype==='jungle'?.22:.4,b===1||b===3?.32:.1);
 if(archetype==='liquid')add('snare',bar*4+3.75,0,.15,.065);
 if(archetype==='jungle'&&bar%4===3)for(const b of [3.125,3.375,3.625,3.875])add('snare',bar*4+b,0,.1,.12);
 if(archetype==='anthem'&&bar%8===0)add('crash',bar*4,0,3,.12);
 }
 for(let s=0;s<(archetype==='neuro'?16:8);s++)if(rng()>.12)add('hat',bar*4+s*(archetype==='neuro'?.25:.5),0,.12,quiet?.025:.055);
 if(drop||section==='build'){
 for(const [i,b] of profile.bass.entries())add('bass',bar*4+b,tone(chord+(i%3===2?4:0)),archetype==='jungle'?.7:archetype==='liquid'?1.1:.32,.13,{slide:archetype==='jungle'?tone(chord+4):null});
 const steps=archetype==='anthem'?8:archetype==='liquid'?2:archetype==='jungle'?2:4;
 for(let i=0;i<steps;i++){
 const degree=profile.phrase[(bar*steps+i)%8];
 add('lead',bar*4+i*4/steps+(archetype==='jungle'?.25:0),tone(degree)+24,archetype==='liquid'?1.6:archetype==='anthem'?.4:.18,.035);
 }
 }
 }
 return {seed,bpm:BPM,key,mode:profile.mode,archetype,archetypeName:profile.name,bassStyle:profile.bassStyle,timbre:profile.timbre,energy,vibe:profile.name,bars,duration:bars*BAR,sections,events};
}
// Search canonical seeds so saving the returned seed reproduces the exact track,
// without needing playback history. Compare tonic, irrespective of mode.
export function makeNextTrack(seed,{previous,...options}={}){
 random(seed);
 for(let attempt=0;attempt<10000;attempt++){
 const track=makeTrack(attempt?seed.slice(0,110)+'~'+attempt:seed,options);
 if(!previous||(track.archetype!==previous.archetype&&track.key!==previous.key))return track;
 }
 throw new Error('Unable to select a diverse track');
}
export function nextBoundary(time,origin=0,beats=16){const span=BEAT*beats;return origin+Math.ceil((time-origin-1e-9)/span)*span;}
export function transitionPlan(now,origin){const start=nextBoundary(now+.15,origin);return {start,swap:start+BAR*4,end:start+BAR*8};}
export function crossfade(p){if(!Number.isFinite(p)||p<0||p>1)throw new RangeError('Invalid progress');return {out:{high:Math.cos(p*Math.PI/2),mid:Math.cos(p*Math.PI/2),bass:p<.5?1:0},in:{high:Math.sin(p*Math.PI/2),mid:Math.sin(p*Math.PI/2),bass:p<.5?0:1}};}
