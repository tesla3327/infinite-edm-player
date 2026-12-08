import {random} from './music.js';
export function parseLibrary(raw){try{const rows=JSON.parse(raw||'[]');if(!Array.isArray(rows))return [];const seen=new Set();return rows.filter(r=>{if(!r||typeof r.savedAt!=='string')return false;try{random(r.seed);}catch{return false;}if(seen.has(r.seed))return false;seen.add(r.seed);return true;}).map(({seed,savedAt})=>({seed,savedAt}));}catch{return [];}}
export function saveSeed(rows,seed,savedAt=new Date().toISOString()){random(seed);return rows.some(r=>r.seed===seed)?rows:[...rows,{seed,savedAt}];}
export function exportJSONL(rows){return rows.map(r=>JSON.stringify(r)).join('\n')+(rows.length?'\n':'');}
