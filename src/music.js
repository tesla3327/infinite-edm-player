export const BPM=174, BEAT=60/BPM, BAR=BEAT*4;
export function random(seed) {
 if(typeof seed!=='string'||!seed.trim()||seed.length>128) throw new TypeError('Invalid seed');
 let a=2166136261; for(const c of seed) a=Math.imul(a^c.charCodeAt(0),16777619);
 return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};
}
// Canonical IDs retain the original four saved archetype names.
export const ARCHETYPES = {
 liquid:{"name":"Liquid Soul","family":"liquid","influence":"Calibre vibe","mode":"Dorian","scale":[0,2,3,5,7,9,10],"bassStyle":"warm-sub","timbre":"rhodes","voice":{"bass":"warm-sub","lead":"rhodes","pad":"velvet","kit":0},"kick":[0,2.5],"snare":[1,3],"bass":[0,1.75,2.5],"progression":[0,3,1,4],"bassDuration":1.1,"leadDuration":0.8,"hats":8,"quirk":"liquid"},
 euphoric:{"name":"Euphoric Liquid","family":"liquid","influence":"Netsky / Hybrid Minds vibe","mode":"Dorian","scale":[0,2,3,5,7,9,10],"bassStyle":"round-sub","timbre":"piano-saw","voice":{"bass":"round-sub","lead":"piano-saw","pad":"lush","kit":1},"kick":[0,1.75,2.5],"snare":[1,3],"bass":[0,0.75,2,3],"progression":[0,5,3,4],"bassDuration":0.8,"leadDuration":1.2,"hats":8,"quirk":"euphoric"},
 atmospheric:{"name":"Atmospheric / Intelligent","family":"liquid","influence":"LTJ Bukem vibe","mode":"Dorian","scale":[0,2,3,5,7,9,10],"bassStyle":"sine-air","timbre":"fm-bell","voice":{"bass":"sine-air","lead":"fm-bell","pad":"space","kit":2},"kick":[0,1.5,2.75],"snare":[1,2.75,3],"bass":[0,2.25],"progression":[0,1,3,5],"bassDuration":1.4,"leadDuration":0.6,"hats":16,"quirk":"atmospheric"},
 neuro:{"name":"Dark Neurofunk","family":"dark","influence":"Noisia / Mefjus vibe","mode":"Phrygian","scale":[0,1,3,5,7,8,10],"bassStyle":"fm-reese","timbre":"metal","voice":{"bass":"fm-reese","lead":"metal","pad":"tension","kit":3},"kick":[0,0.75,2,2.75],"snare":[1,3],"bass":[0,0.75,1.5,2,2.75,3.5],"progression":[0,1,0,5],"bassDuration":0.32,"leadDuration":0.25,"hats":16,"quirk":"neuro"},
 techstep:{"name":"Techstep","family":"dark","influence":"Ed Rush & Optical vibe","mode":"Phrygian","scale":[0,1,3,5,7,8,10],"bassStyle":"industrial","timbre":"warehouse","voice":{"bass":"industrial","lead":"warehouse","pad":"rust","kit":4},"kick":[0,1.5,2.5],"snare":[1,1.75,2.25,3,3.75],"bass":[0,0.5,1.25,2,3.25],"progression":[0,0,1,5],"bassDuration":0.4,"leadDuration":0.22,"hats":16,"quirk":"techstep"},
 halftime:{"name":"Halftime DnB","family":"dark","influence":"Ivy Lab / Shades vibe","mode":"Phrygian","scale":[0,1,3,5,7,8,10],"bassStyle":"distorted-808","timbre":"cinema","voice":{"bass":"distorted-808","lead":"cinema","pad":"cinematic","kit":5},"kick":[0],"snare":[2],"bass":[0,2.75],"progression":[0,5,1,0],"bassDuration":1.8,"leadDuration":1.1,"hats":8,"quirk":"halftime"},
 darkroller:{"name":"Dark Rollers","family":"dark","influence":"Break / DLR vibe","mode":"Aeolian","scale":[0,2,3,5,7,8,10],"bassStyle":"funk-reese","timbre":"grit","voice":{"bass":"funk-reese","lead":"grit","pad":"smoke","kit":6},"kick":[0,0.75,2.5],"snare":[1,2.875,3],"bass":[0,0.75,1.5,2.25,3,3.5],"progression":[0,3,0,6],"bassDuration":0.38,"leadDuration":0.32,"hats":16,"quirk":"darkroller"},
 jungle:{"name":"Old-School Jungle","family":"jungle","influence":"Goldie / Photek vibe","mode":"Aeolian","scale":[0,2,3,5,7,8,10],"bassStyle":"808-slide","timbre":"dub-square","voice":{"bass":"808-slide","lead":"dub-square","pad":"mist","kit":7},"kick":[0,1.5,2.75],"snare":[1,1.75,2.5,3,3.5,3.75],"bass":[0,1.5,3.25],"progression":[0,0,3,6],"bassDuration":0.7,"leadDuration":0.35,"hats":16,"quirk":"jungle"},
 dubjungle:{"name":"Dub Jungle","family":"jungle","influence":"Congo Natty vibe","mode":"Dorian","scale":[0,2,3,5,7,9,10],"bassStyle":"dub-808","timbre":"skank","voice":{"bass":"dub-808","lead":"skank","pad":"dub-cloud","kit":8},"kick":[0,2,2.75],"snare":[1,2.5,3],"bass":[0,2.5],"progression":[0,3,0,4],"bassDuration":1.2,"leadDuration":0.18,"hats":8,"quirk":"dubjungle"},
 minimal:{"name":"Minimal / Deep Rollers","family":"jungle","influence":"Alix Perez / Skeptical vibe","mode":"Phrygian","scale":[0,1,3,5,7,8,10],"bassStyle":"deep-sub","timbre":"click","voice":{"bass":"deep-sub","lead":"click","pad":"negative-space","kit":9},"kick":[0,2.75],"snare":[1,3],"bass":[0,2.25,3.5],"progression":[0,0,5,1],"bassDuration":0.9,"leadDuration":0.12,"hats":8,"quirk":"minimal"},
 drumfunk:{"name":"Drumfunk","family":"jungle","influence":"Paradox vibe","mode":"Dorian","scale":[0,2,3,5,7,9,10],"bassStyle":"pure-sub","timbre":"wood-fm","voice":{"bass":"pure-sub","lead":"wood-fm","pad":"haze","kit":10},"kick":[0,0.625,1.5,2.75],"snare":[1,1.375,2.25,3,3.625],"bass":[0,1.75,3],"progression":[0,2,3,1],"bassDuration":1.3,"leadDuration":0.28,"hats":16,"quirk":"drumfunk"},
 anthem:{"name":"Dancefloor Anthem","family":"dancefloor","influence":"Sub Focus / Dimension vibe","mode":"Aeolian","scale":[0,2,3,5,7,8,10],"bassStyle":"punch-saw","timbre":"supersaw","voice":{"bass":"punch-saw","lead":"supersaw","pad":"wide","kit":11},"kick":[0,1.75,2.5],"snare":[1,3],"bass":[0,0.5,1.5,2,2.5,3.5],"progression":[0,5,2,6],"bassDuration":0.32,"leadDuration":0.5,"hats":16,"quirk":"anthem"},
 jumpup:{"name":"Jump-Up","family":"dancefloor","influence":"Hedex / Macky Gee vibe","mode":"Phrygian","scale":[0,1,3,5,7,8,10],"bassStyle":"frog","timbre":"square-screech","voice":{"bass":"frog","lead":"square-screech","pad":"arcade","kit":12},"kick":[0,0.75,2.5],"snare":[1,3,3.75],"bass":[0,0.75,1.75,2.5,3.25],"progression":[0,1,4,0],"bassDuration":0.22,"leadDuration":0.2,"hats":8,"quirk":"jumpup"},
 cyberpunk:{"name":"Cyberpunk / Rock DnB","family":"dancefloor","influence":"Pendulum vibe","mode":"Aeolian","scale":[0,2,3,5,7,8,10],"bassStyle":"crunch","timbre":"rock-saw","voice":{"bass":"crunch","lead":"rock-saw","pad":"anthem-stab","kit":13},"kick":[0,0.5,2,2.5],"snare":[1,2.75,3],"bass":[0,0.5,1,2,2.5,3],"progression":[0,5,3,6],"bassDuration":0.45,"leadDuration":0.65,"hats":16,"quirk":"cyberpunk"}
};
const KEYS=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
// Standard Camelot pitch classes, indexed clockwise from 1.
const MINOR=[8,3,10,5,0,7,2,9,4,11,6,1];
const MAJOR=[11,6,1,8,3,10,5,0,7,2,9,4];
export function isCamelotCompatible(a,b){
 const parse=c=>/^(?:[1-9]|1[0-2])[AB]$/.test(c)?[Number(c.slice(0,-1)),c.slice(-1)]:null;
 const x=parse(a),y=parse(b);if(!x||!y)return false;
 return x[0]===y[0]||(x[1]===y[1]&&[1,11].includes(Math.abs(x[0]-y[0])));
}
// Enumerate octave placements and retain the least moving ordered voicing.
export function voiceLead(notes,previous){
 let best,score=Infinity;
 for(let inversion=0;inversion<notes.length;inversion++)for(const octave of [-12,0,12]){
 const candidate=notes.slice(inversion).concat(notes.slice(0,inversion).map(n=>n+12)).map(n=>n+octave);
 const cost=candidate.reduce((sum,n,i)=>sum+Math.abs(n-(previous?.[i]??notes[i])),0);
 if(cost<score){best=candidate;score=cost;}
 }return best;
}
export function makeTrack(seed,{bars=64,bias='all',archetype}={}) {
 const rng=random(seed);
 if(!Number.isInteger(bars)||bars<32||bars>128) throw new RangeError('Use 32–128 bars');
 bias=({balanced:'all',heavy:'dark'})[bias]||bias;
 if(!['all','liquid','dark','jungle','dancefloor'].includes(bias))throw new TypeError('Unknown vibe family');
 const ids=Object.keys(ARCHETYPES).filter(id=>bias==='all'||ARCHETYPES[id].family===bias),roll=rng();
 archetype??=ids[Math.floor(roll*ids.length)];
 if(!ARCHETYPES[archetype])throw new TypeError('Unknown archetype');
 const profile=ARCHETYPES[archetype],wheel=1+Math.floor(rng()*12),major=rng()>.65,camelot=wheel+(major?'B':'A'),root=24+(major?MAJOR:MINOR)[wheel-1],key=KEYS[root%12]+(major?'':'m');
 const scale=major?profile.scale.map(n=>n===3?4:n===10?11:n):profile.scale;
 const energy=profile.family==='dark'?.95:profile.family==='liquid'?.45:.8+rng()*.15;
 const edges=[0,.125,.25,.5,.625,.875,1].map(x=>Math.round(x*bars)*BAR);
 const sections=['intro','build','drop','breakdown','drop','outro'].map((name,i)=>({name,start:edges[i],end:edges[i+1]}));
 const events=[];
 const add=(type,beat,note,duration,level,extra={})=>events.push({type,time:beat*BEAT,note,duration:Math.min(duration*BEAT,bars*BAR-beat*BEAT),level,...extra});
 const tone=degree=>root+scale[((degree%7)+7)%7]+12*Math.floor(degree/7);
 const hook=(archetype==='atmospheric'?[0,.5,1.5,2.5,4,4.5,6,7]:archetype==='halftime'?[0,1.5,4,6.5]:archetype==='jumpup'?[0,.75,1.5,3,4,4.75,5.5,7]:[0,.75,2,3.5,4,5.5,6,7.5]).map((beat,i)=>({beat,voice:i%3,variation:Math.floor(rng()*3)}));
 const chords=[];let previousVoicing;
 for(let bar=0;bar<bars;bar++){
 const section=sections.find(s=>bar*BAR>=s.start&&bar*BAR<s.end).name,drop=section==='drop',quiet=section==='intro'||section==='breakdown';
 const chord=profile.progression[Math.floor(bar/4)%4];
 const chordTones=[chord,chord+2,chord+4].map(d=>tone(d)%12);
 chords.push({bar,tones:chordTones});
 if(bar%2===0){
 const degrees=[chord,chord+2,chord+4,chord+6,...(tone(chord+2)-tone(chord)===3?[chord+8,chord+10]:[])];
 const voicing=voiceLead(degrees.map(d=>tone(d)+12),previousVoicing);previousVoicing=voicing;
 for(const note of voicing){
 if(archetype==='dubjungle'&&!quiet){for(const off of [.5,1.5,2.5,3.5])add('pad',bar*4+off,note,.2,.025);}
 else add('pad',bar*4,note,quiet?6:archetype==='cyberpunk'?.6:4,quiet?.012:.022);
 }
 // Suspended dominant resolves its fourth to the third.
 if(chord===4){add('pad',bar*4,tone(chord+3)+12,1,.018);add('pad',bar*4+1,tone(chord+2)+12,3,.018);}
 }
 if(!quiet){
 for(const b of profile.kick)add('kick',bar*4+b,0,.4,.6);
 for(const b of profile.snare)add('snare',bar*4+b,0,archetype==='jungle'?.22:archetype==='neuro'?.18:.4,(archetype==='halftime'||b===1||b===3)?.32:.1);
 if(archetype==='liquid')add('snare',bar*4+3.75,0,.15,.065);
 if(['jungle','drumfunk'].includes(archetype)&&bar%4===3)for(const b of [3.125,3.375,3.625,3.875])add('snare',bar*4+b,0,.1,.12);
 if(['anthem','cyberpunk','euphoric'].includes(archetype)&&bar%8===0)add('crash',bar*4,0,3,.12);
 }
 for(let s=0;s<profile.hats;s++)if(rng()>.12)add('hat',bar*4+s*(4/profile.hats),0,.12,quiet?.008:.055);
 if(drop||section==='build'){
 for(const [i,b] of profile.bass.entries())add('bass',bar*4+b,tone(chord+(i%3===2?4:archetype==='darkroller'&&i%2?2:0)),profile.bassDuration,.13,{slide:['jungle','dubjungle','halftime'].includes(archetype)?tone(chord+4):null});
 const phrase=Math.floor(bar/4)%4,secondDrop=drop&&bar*BAR>=sections[4].start;
 for(const h of hook){if(Math.floor(h.beat/4)!==bar%2)continue;
 if(archetype==='minimal'&&h.voice!==0)continue;
 const beat=archetype==='dubjungle'?(h.beat%4+.5)%4:h.beat%4,strong=Number.isInteger(beat),response=phrase===2;
 let degree=chord+2*((h.voice+(response?1:0))%3);
 if(!strong)degree+=h.variation+(phrase===1?1:phrase===3?-1:0);
 if(bar%8===7&&beat>=3)degree=chord; // cadence home
 add('lead',bar*4+beat,tone(degree)+24+(secondDrop?12:0),profile.leadDuration,.042,{strong,chordTones,phrase:['A',"A'",'B',"A''"][phrase]});
 }
 if(section==='build'&&archetype!=='halftime'){
 const progress=(bar*BAR-sections[1].start)/(sections[1].end-sections[1].start),step=progress<.5?1:progress<.75?.5:.25;
 for(let beat=0;beat<4;beat+=step)add('snare',bar*4+beat,0,.12,.07+progress*.09);
 add('lead',bar*4,tone(chord)+36,4,.018,{sweep:true});
 }
 if(archetype!=='halftime'&&bar%8===7)for(const beat of [2.5,3,3.5,3.75])add('snare',bar*4+beat,0,.12,.14);
 if(bar%8===7)add('bass',bar*4+3,tone(chord+4),.8,.13,{slide:tone(profile.progression[Math.floor((bar+1)/4)%4])});
 }
 if(archetype!=='halftime'&&section==='breakdown'&&bar*BAR>=sections[4].start-2*BAR){
 const finalBar=bar*BAR>=sections[4].start-BAR,step=finalBar?.25:.5;
 for(let beat=0;beat<4;beat+=step)add('snare',bar*4+beat,0,.1,finalBar?.13:.08);
 add('lead',bar*4,tone(chord)+36,4,.015,{sweep:true});
 }
 }
 // Cut every source at the breath, including sustained pads and drum tails in DSP.
 const breaths=sections.filter(s=>s.name==='drop').map(s=>({start:s.start-2*BEAT,end:s.start}));
 const arranged=events.filter(e=>!breaths.some(b=>e.time>=b.start&&e.time<b.end));
 for(const e of arranged)for(const b of breaths)if(e.time<b.start&&e.time+e.duration>b.start)e.duration=b.start-e.time;
 return {seed,bpm:BPM,key,camelot,root,scale,chords,hook,breaths,mode:major?'Ionian':profile.mode,archetype,archetypeName:profile.name,family:profile.family,influence:profile.influence,voice:profile.voice,bassStyle:profile.bassStyle,timbre:profile.timbre,energy,vibe:profile.name,bars,duration:bars*BAR,sections,events:arranged};
}
// Search canonical seeds so saving the returned seed reproduces the exact track,
// without needing playback history. Compare tonic, irrespective of mode.
export function makeNextTrack(seed,{previous,...options}={}){
 random(seed);
 for(let attempt=0;attempt<10000;attempt++){
 const track=makeTrack(attempt?seed.slice(0,110)+'~'+attempt:seed,options);
 if(!previous||(track.archetype!==previous.archetype&&track.key!==previous.key&&track.camelot!==previous.camelot&&isCamelotCompatible(track.camelot,previous.camelot)))return track;
 }
 throw new Error('Unable to select a diverse track');
}
export function nextBoundary(time,origin=0,beats=16){const span=BEAT*beats;return origin+Math.ceil((time-origin-1e-9)/span)*span;}
export function transitionPlan(now,origin,beats=64){const start=nextBoundary(now+.15,origin,beats);return {start,swap:start+BAR*4,end:start+BAR*8};}
export function crossfade(p){if(!Number.isFinite(p)||p<0||p>1)throw new RangeError('Invalid progress');return {out:{high:Math.cos(p*Math.PI/2),mid:Math.cos(p*Math.PI/2),bass:p<.5?1:0},in:{high:Math.sin(p*Math.PI/2),mid:Math.sin(p*Math.PI/2),bass:p<.5?0:1}};}
