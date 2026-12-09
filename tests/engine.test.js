import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeTrack,random,BEAT,BAR,nextBoundary,transitionPlan,crossfade} from '../src/music.js';
import {parseLibrary,saveSeed,exportJSONL} from '../src/library.js';
test('same seed gives identical arrangement and notes',()=>{assert.deepEqual(makeTrack('liquid-1'),makeTrack('liquid-1'));});
test('different seeds produce distinct music',()=>{assert.notDeepEqual(makeTrack('a').events,makeTrack('b').events);});
test('complete sectioned arrangements stay inside configured duration',()=>{for(const bars of [32,64,128]){const t=makeTrack('test',{bars});assert.equal(t.duration,bars*BAR);assert.deepEqual(t.sections.map(s=>s.name),['intro','build','drop','breakdown','drop','outro']);assert.ok(t.events.every(e=>e.time>=0&&e.time+e.duration<=t.duration+1e-9));assert.ok(['kick','snare','hat','bass','pad','lead'].every(type=>t.events.some(e=>e.type===type)));}});
test('vibe controls energy',()=>{assert.ok(makeTrack('x',{bias:'heavy'}).energy>makeTrack('x',{bias:'liquid'}).energy);});
test('incoming starts on outgoing phrase grid and bass swaps four bars later',()=>{const origin=3.14159,p=transitionPlan(12,origin);assert.ok(p.start>12);assert.ok(Math.abs((p.start-origin)/(64*BEAT)-Math.round((p.start-origin)/(64*BEAT)))<1e-10);assert.equal(p.swap,p.start+4*BAR);assert.equal(p.end,p.start+8*BAR);assert.equal(nextBoundary(origin,origin),origin);});
test('equal power highs/mids and clean exclusive bass ownership',()=>{for(let i=0;i<=100;i++){const p=i/100,g=crossfade(p);for(const b of ['high','mid'])assert.ok(Math.abs(g.in[b]**2+g.out[b]**2-1)<1e-12);assert.equal(g.in.bass+g.out.bass,1);}assert.equal(crossfade(.49999).out.bass,1);assert.equal(crossfade(.5).in.bass,1);assert.equal(crossfade(0).in.high,0);assert.ok(crossfade(1).out.high<1e-10);});
test('seed saves deduplicate and serialize as JSONL',()=>{let rows=saveSeed([],'a','2026-12-08');rows=saveSeed(rows,'a');rows=saveSeed(rows,'b','2026-12-08');assert.equal(rows.length,2);assert.deepEqual(parseLibrary(JSON.stringify(rows)),rows);assert.deepEqual(exportJSONL(rows).trim().split('\n').map(JSON.parse),rows);assert.equal(exportJSONL([]),'');});
test('negative controls reject seeds, bounds and handle corrupt persisted state',()=>{for(const seed of ['',null,12,' '.repeat(2)])assert.throws(()=>random(seed));for(const p of [-.1,1.1,NaN,Infinity])assert.throws(()=>crossfade(p));assert.throws(()=>makeTrack('a',{bars:1}));assert.deepEqual(parseLibrary('{broken'),[]);assert.deepEqual(parseLibrary('{}'),[]);assert.deepEqual(parseLibrary('[{"seed":null,"savedAt":"x"}]'),[]);assert.equal(parseLibrary('[{"seed":"a","savedAt":"x"},{"seed":"a","savedAt":"x"}]').length,1);});

test('14 styles have distinct arrangements and playable synth voices',async()=>{
 const {ARCHETYPES}=await import('../src/music.js');
 const {VOICES}=await import('../src/render.js');
 assert.equal(Object.keys(ARCHETYPES).length,14);
 for(const p of Object.values(ARCHETYPES)){assert.ok(['liquid','dark','jungle','dancefloor'].includes(p.family));assert.ok(p.influence.endsWith('vibe'));}
 assert.equal(new Set(Object.values(ARCHETYPES).map(p=>JSON.stringify([p.kick,p.snare,p.hats]))).size,14);
 assert.equal(new Set(Object.values(ARCHETYPES).map(p=>p.voice.bass)).size,14);
 assert.equal(new Set(Object.values(ARCHETYPES).map(p=>p.voice.lead)).size,14);
 const tracks=Object.keys(ARCHETYPES).map(archetype=>makeTrack('ear-test',{archetype,bars:32}));
 assert.equal(new Set(tracks.map(t=>t.bassStyle)).size,14);
 assert.equal(new Set(tracks.map(t=>t.timbre)).size,14);
 assert.ok(tracks.every(t=>['Dorian','Phrygian','Aeolian','Ionian'].includes(t.mode)));
 const signature=types=>tracks.map(t=>JSON.stringify(t.events.filter(e=>types.includes(e.type))));
 assert.equal(new Set(signature(['kick','snare','hat'])).size,14);
 assert.equal(new Set(signature(['bass'])).size,14);
 assert.equal(new Set(signature(['lead'])).size,14);
 assert.equal(new Set(Object.values(VOICES).map(v=>JSON.stringify(v))).size,14);
 for(const t of tracks){
 assert.ok(VOICES[t.archetype]);
 assert.ok(t.events.every(e=>e.time+e.duration<=t.duration+1e-9));
 assert.deepEqual(t,makeTrack('ear-test',{archetype:t.archetype,bars:32}));
 }
 assert.throws(()=>makeTrack('a',{archetype:'unknown'}));
});
test('20 consecutive automatic tracks never repeat archetype or tonic and seeds replay exactly',async()=>{
 const {makeNextTrack,isCamelotCompatible}=await import('../src/music.js');
 for(const bias of ['all','liquid','dark','jungle','dancefloor','balanced','heavy']){
 let previous;
 for(let i=0;i<20;i++){
 // Reusing even the same input seed must still respect playback history.
 const track=makeNextTrack('sequence',{previous,bias,bars:32});
 if(previous){assert.notEqual(track.archetype,previous.archetype);assert.notEqual(track.key,previous.key);assert.ok(isCamelotCompatible(track.camelot,previous.camelot));}
 if(!['all','balanced'].includes(bias))assert.equal(track.family,({heavy:'dark'})[bias]||bias);
 assert.deepEqual(track,makeTrack(track.seed,{bias,bars:32}));
 previous=track;
 }
 }
});

test('audio graph connects non-zero deck signal through masterGain and analyser to destination and resumes synchronously',async()=>{
 const edges=[];
 class FakeNode{
  constructor(kind){this.kind=kind;}
  connect(target){edges.push([this,target]);return target;}
  disconnect(){}
 }
 class FakeAudioContext{
  constructor(){this.state='suspended';this.currentTime=0;this.sampleRate=44100;this.destination=new FakeNode('destination');this.resumeCalls=0;}
  createBiquadFilter(){const n=new FakeNode('biquad');n.frequency={value:0,setTargetAtTime(){}};n.Q={value:0};return n;}
  createDynamicsCompressor(){const n=new FakeNode('limiter');n.threshold={value:0};n.ratio={value:0};return n;}
  createGain(){const n=new FakeNode('gain');n.gain={value:1,setValueAtTime(){},linearRampToValueAtTime(){},setValueCurveAtTime(){}};return n;}
  createAnalyser(){const n=new FakeNode('analyser');n.fftSize=2048;return n;}
  createBuffer(){return {duration:1};}
  createBufferSource(){const n=new FakeNode('source');n.start=()=>{n.started=true;};n.stop=()=>{};return n;}
  async resume(){this.resumeCalls++;this.state='running';}
  async suspend(){this.state='suspended';}
 }
 const prevAudio=globalThis.AudioContext;
 globalThis.AudioContext=FakeAudioContext;
 try{
  const {DJEngine}=await import('../src/engine.js');
  const engine=new DJEngine();
  engine.ready={track:makeTrack('audio-route-test',{bars:32}),buffer:{duration:44}};
  const playPromise=engine.play();
  // Must call resume() synchronously on Play click before awaiting.
  assert.equal(engine.ctx.resumeCalls,1);
  await playPromise;
  clearInterval(engine.timer);
  assert.equal(engine.ctx.state,'running');
  assert.equal(engine.masterGain.gain.value,1);
  const deck=engine.decks[engine.active];
  assert.ok(deck&&deck.source.started);
  for(const band of ['bass','mid','high'])assert.equal(deck.gains[band].gain.value,1);
  // Walk graph from active source to destination to prove non-broken routing.
  const seen=new Set([deck.source]),queue=[deck.source];
  while(queue.length){
   const cur=queue.shift();
   for(const [from,to] of edges)if(from===cur&&!seen.has(to)){seen.add(to);queue.push(to);}
  }
  assert.ok(seen.has(engine.masterGain),'source reaches masterGain');
  assert.ok(seen.has(engine.analyser),'source reaches analyser');
  assert.ok(seen.has(engine.ctx.destination),'source reaches AudioContext.destination');
 }finally{
  globalThis.AudioContext=prevAudio;
 }
});

test('20 automatic selections follow the Camelot wheel with diverse keys and archetypes',async()=>{
 const {makeNextTrack,isCamelotCompatible}=await import('../src/music.js');
 assert.ok(isCamelotCompatible('12A','1A'));assert.ok(isCamelotCompatible('7A','7B'));assert.ok(!isCamelotCompatible('7A','8B'));assert.ok(!isCamelotCompatible('0A','1A'));
 let previous=makeTrack('wheel');for(let i=0;i<20;i++){const next=makeNextTrack('wheel-'+i,{previous});assert.ok(isCamelotCompatible(previous.camelot,next.camelot));assert.notEqual(next.key,previous.key);assert.notEqual(next.archetype,previous.archetype);previous=next;}
});
test('strong beat motif notes follow active chord tones',()=>{for(const archetype of ['liquid','neuro','anthem','jungle']){const t=makeTrack('motif',{archetype});const strong=t.events.filter(e=>e.type==='lead'&&e.strong);assert.ok(strong.length>0);assert.ok(strong.filter(e=>t.chords[Math.floor(e.time/BAR+1e-9)].tones.includes(e.note%12)).length/strong.length>=.5);}});

test('halftime keeps its main backbeat on beat three and legacy vibes map cleanly',()=>{
 const t=makeTrack('half',{archetype:'halftime',bars:32});
 assert.ok(t.events.filter(e=>e.type==='snare').every(e=>Math.abs((e.time/BEAT)%4-2)<1e-8));
 for(const [legacy,bias] of [['balanced','all'],['heavy','dark']])assert.deepEqual(makeTrack('alias',{bias:legacy}),makeTrack('alias',{bias}));
});
