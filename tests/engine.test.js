import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeTrack,random,BEAT,BAR,nextBoundary,transitionPlan,crossfade} from '../src/music.js';
import {parseLibrary,saveSeed,exportJSONL} from '../src/library.js';
test('same seed gives identical arrangement and notes',()=>{assert.deepEqual(makeTrack('liquid-1'),makeTrack('liquid-1'));});
test('different seeds produce distinct music',()=>{assert.notDeepEqual(makeTrack('a').events,makeTrack('b').events);});
test('complete sectioned arrangements stay inside configured duration',()=>{for(const bars of [32,64,128]){const t=makeTrack('test',{bars});assert.equal(t.duration,bars*BAR);assert.deepEqual(t.sections.map(s=>s.name),['intro','build','drop','breakdown','drop','outro']);assert.ok(t.events.every(e=>e.time>=0&&e.time+e.duration<=t.duration+1e-9));assert.ok(['kick','snare','hat','bass','pad','lead'].every(type=>t.events.some(e=>e.type===type)));}});
test('vibe controls energy',()=>{assert.ok(makeTrack('x',{bias:'heavy'}).energy>makeTrack('x',{bias:'liquid'}).energy);});
test('incoming starts on outgoing phrase grid and bass swaps four bars later',()=>{const origin=3.14159,p=transitionPlan(12,origin);assert.ok(p.start>12);assert.ok(Math.abs((p.start-origin)/(16*BEAT)-Math.round((p.start-origin)/(16*BEAT)))<1e-10);assert.equal(p.swap,p.start+4*BAR);assert.equal(p.end,p.start+8*BAR);assert.equal(nextBoundary(origin,origin),origin);});
test('equal power highs/mids and clean exclusive bass ownership',()=>{for(let i=0;i<=100;i++){const p=i/100,g=crossfade(p);for(const b of ['high','mid'])assert.ok(Math.abs(g.in[b]**2+g.out[b]**2-1)<1e-12);assert.equal(g.in.bass+g.out.bass,1);}assert.equal(crossfade(.49999).out.bass,1);assert.equal(crossfade(.5).in.bass,1);assert.equal(crossfade(0).in.high,0);assert.ok(crossfade(1).out.high<1e-10);});
test('seed saves deduplicate and serialize as JSONL',()=>{let rows=saveSeed([],'a','2026-12-08');rows=saveSeed(rows,'a');rows=saveSeed(rows,'b','2026-12-08');assert.equal(rows.length,2);assert.deepEqual(parseLibrary(JSON.stringify(rows)),rows);assert.deepEqual(exportJSONL(rows).trim().split('\n').map(JSON.parse),rows);assert.equal(exportJSONL([]),'');});
test('negative controls reject seeds, bounds and handle corrupt persisted state',()=>{for(const seed of ['',null,12,' '.repeat(2)])assert.throws(()=>random(seed));for(const p of [-.1,1.1,NaN,Infinity])assert.throws(()=>crossfade(p));assert.throws(()=>makeTrack('a',{bars:1}));assert.deepEqual(parseLibrary('{broken'),[]);assert.deepEqual(parseLibrary('{}'),[]);assert.deepEqual(parseLibrary('[{"seed":null,"savedAt":"x"}]'),[]);assert.equal(parseLibrary('[{"seed":"a","savedAt":"x"},{"seed":"a","savedAt":"x"}]').length,1);});

test('four archetypes have distinct arrangements and playable synth voices',async()=>{
 const {ARCHETYPES}=await import('../src/music.js');
 const {VOICES}=await import('../src/render.js');
 assert.equal(Object.keys(ARCHETYPES).length,4);
 const tracks=Object.keys(ARCHETYPES).map(archetype=>makeTrack('ear-test',{archetype,bars:32}));
 assert.equal(new Set(tracks.map(t=>t.bassStyle)).size,4);
 assert.equal(new Set(tracks.map(t=>t.timbre)).size,4);
 assert.deepEqual(new Set(tracks.map(t=>t.mode)),new Set(['Dorian','Phrygian','Aeolian']));
 const signature=types=>tracks.map(t=>JSON.stringify(t.events.filter(e=>types.includes(e.type))));
 assert.equal(new Set(signature(['kick','snare','hat'])).size,4);
 assert.equal(new Set(signature(['bass'])).size,4);
 assert.equal(new Set(signature(['lead'])).size,4);
 assert.equal(new Set(Object.values(VOICES).map(v=>JSON.stringify(v))).size,4);
 for(const t of tracks){
 assert.ok(VOICES[t.archetype]);
 assert.ok(t.events.every(e=>e.time+e.duration<=t.duration+1e-9));
 assert.deepEqual(t,makeTrack('ear-test',{archetype:t.archetype,bars:32}));
 }
 assert.throws(()=>makeTrack('a',{archetype:'unknown'}));
});
test('12 consecutive automatic tracks never repeat archetype or tonic and seeds replay exactly',async()=>{
 const {makeNextTrack}=await import('../src/music.js');
 for(const bias of ['balanced','heavy','liquid']){
 let previous;
 for(let i=0;i<12;i++){
 // Reusing even the same input seed must still respect playback history.
 const track=makeNextTrack('sequence',{previous,bias,bars:32});
 if(previous){assert.notEqual(track.archetype,previous.archetype);assert.notEqual(track.key,previous.key);}
 assert.deepEqual(track,makeTrack(track.seed,{bias,bars:32}));
 previous=track;
 }
 }
});
