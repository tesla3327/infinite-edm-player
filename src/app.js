import {DJEngine} from './engine.js';
import {makeTrack,BAR} from './music.js';
import {renderTrack} from './render.js';
import {parseLibrary,saveSeed,exportJSONL} from './library.js';
const $=id=>document.getElementById(id),status=message=>{$('status').textContent=message;};
const engine=new DJEngine(status);
window.__djEngine=engine;
function playTestTone(){
 try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch{}
 const rate=44100,samples=Math.floor(rate*.35),buf=new ArrayBuffer(44+samples*2),v=new DataView(buf);
 const str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
 str(0,'RIFF');v.setUint32(4,36+samples*2,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,samples*2,true);
 for(let i=0;i<samples;i++){const env=Math.min(1,i/400,(samples-i)/800);v.setInt16(44+i*2,Math.round(Math.sin(2*Math.PI*440*i/rate)*env*0.35*32767),true);}
 const url=URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));
 const a=new Audio(url);a.playsInline=true;a.onended=()=>URL.revokeObjectURL(url);
 a.play().then(()=>status('Played 440Hz <audio> test tone')).catch(e=>status('Test tone blocked: '+e.message));
}
if($('testTone'))$('testTone').onclick=playTestTone;
let library=[];
try{library=parseLibrary(localStorage.getItem('continuum.likes'));}catch{status('Storage unavailable; seeds can still be exported.');}
function count(){$('count').textContent=library.length+' saved';}count();
function action(fn){return async()=>{try{await fn();}catch(e){status(e.message);}};}
$('play').onclick=action(()=>engine.play());
$('skip').onclick=action(()=>engine.skip());
$('filter').oninput=e=>{const value=Number(e.target.value);$('knob').style.setProperty('--angle',value*135+'deg');engine.setFilter(value);};
$('bias').onchange=e=>{engine.bias=e.target.value;status('Vibe applies to the next generated track after the ready deck.');};
$('length').onchange=e=>{engine.bars=Number(e.target.value);status('Length applies to the next generated track after the ready deck.');};
$('like').onclick=()=>{const d=engine.decks[engine.active];if(!d)return;library=saveSeed(library,d.track.seed);try{localStorage.setItem('continuum.likes',JSON.stringify(library));status('Seed saved');}catch{status('Saved in memory. Export to keep your seeds.');}count();};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([exportJSONL(library)],{type:'application/x-ndjson'}));const a=document.createElement('a');a.href=url;a.download='continuum-seeds.jsonl';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('seedForm').onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;try{status('Rendering requested seed…');const track=makeTrack($('seed').value,{bars:engine.bars,bias:engine.bias});await engine.preparing;engine.ready={track,buffer:await renderTrack(track,engine.ctx)};status('Requested seed ready. Press Skip while playing.');}catch(error){status(error.message);}finally{button.disabled=false;}};
$('files').onchange=action(()=>engine.addFiles($('files').files));
document.addEventListener('dragover',e=>e.preventDefault());
document.addEventListener('drop',e=>{e.preventDefault();engine.addFiles(e.dataTransfer.files).catch(error=>status(error.message));});
const canvas=$('visual'),draw=canvas.getContext('2d');
let spectrum=new Uint8Array(1024),wave=new Uint8Array(2048),floatWave=new Float32Array(2048);
function frame(){
 requestAnimationFrame(frame);
 const ratio=devicePixelRatio||1,w=canvas.clientWidth,h=canvas.clientHeight;
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
 draw.setTransform(ratio,0,0,ratio,0,0);draw.clearRect(0,0,w,h);
 let peak=0;
 if(engine.analyser){
  engine.analyser.getByteFrequencyData(spectrum);
  engine.analyser.getByteTimeDomainData(wave);
  engine.analyser.getFloatTimeDomainData(floatWave);
  for(let i=0;i<floatWave.length;i++){const a=Math.abs(floatWave[i]);if(a>peak)peak=a;}
 }
 if($('audioDebug'))$('audioDebug').textContent='Audio: '+(engine.ctx?.state||'idle')+' | peak: '+peak.toFixed(2);
 for(let i=0;i<96;i++){const value=spectrum[Math.floor(i*i/96*8)]||0;draw.fillStyle='rgba(118,244,206,.5)';draw.fillRect(i*w/96,h,value? w/96-2:1,-value/255*h*.8);}
 draw.beginPath();draw.strokeStyle='#b5a3ff';draw.lineWidth=1.5;
 for(let i=0;i<wave.length;i++){const x=i/wave.length*w,y=engine.analyser?wave[i]/255*h:h/2;i?draw.lineTo(x,y):draw.moveTo(x,y);}draw.stroke();
 const now=engine.ctx?.currentTime||0,t=engine.transition;
 const p=t?Math.max(0,Math.min(1,(now-t.start)/(t.end-t.start))):0;
 const position=t?(engine.active===0?p:1-p):engine.active;
 $('fader').style.left=position*100+'%';
 const bass=t&&now>=t.swap?t.next:engine.active;
 $('swap').textContent='BASS • '+(bass===0?'A':'B');
 $('transition').textContent=t?t.harmonic+' · '+(now<t.start?'Waiting for phrase downbeat':now<t.swap?'Blending highs + mids · bass swap on next phrase':'Bass swapped · outgoing deck fading'):'8-bar phrase transition · 4-bar bass handoff';
 $('play').textContent=engine.ctx?.state==='running'?'Ⅱ Pause':'▶ Play';
 $('skip').disabled=!engine.decks[engine.active]||!!t||engine.skipping;
 for(let i=0;i<2;i++){
 const el=$('deck'+i),playing=engine.decks[i],d=playing||(i!==engine.active?engine.ready:null),elapsed=playing?Math.max(0,now-playing.start):0;
 el.classList.toggle('active',!!d&&i===engine.active);
 // Metadata is text-only, including user-supplied filenames/seeds.
 if(!el.firstChild){for(const tag of ['h2','div','p','p','p'])el.appendChild(document.createElement(tag));const m=document.createElement('div');m.className='meter';m.appendChild(document.createElement('div'));el.appendChild(m);}
 el.children[0].textContent='DECK '+(i?'B':'A')+' / '+(d?(!playing||now<playing.cueTime?'CUED':engine.ctx.state==='suspended'?'PAUSED':'LIVE'):'STANDBY');
 el.children[1].className='seed';el.children[1].textContent=d?d.track.seed:'Awaiting the next signal';
 el.children[2].textContent=d?d.track.bpm+' BPM · '+(d.track.camelot||'')+' '+d.track.key+' · '+(d.track.mode||'')+' · '+(d.track.archetypeName||d.track.vibe)+' · '+(d.track.influence||''):'Procedural synthesis / local audio';
 el.children[3].textContent=d?'Energy '+Math.round(d.track.energy*100)+'% · '+(d.track.sections.find(s=>elapsed>=s.start&&elapsed<s.end)?.name||'outro'):'';
 el.children[4].textContent=d?Math.floor(elapsed)+' / '+Math.floor(d.track.duration)+' sec':'';
 el.children[5].firstChild.style.width=d?Math.min(100,elapsed/d.track.duration*100)+'%':'0%';
 }
}
frame();
