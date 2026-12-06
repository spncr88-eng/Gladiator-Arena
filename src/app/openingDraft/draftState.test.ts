import assert from 'node:assert/strict';
import {it} from 'vitest';
import {createDraft,draftReducer} from './draftState';
it('completes two-player drafting and final discards without losing cards',()=>{
let s=createDraft([['g1','g2'],['g3','g4']],[Array.from({length:8},(_,i)=>'a'+i),Array.from({length:8},(_,i)=>'b'+i)]);
assert.equal(draftReducer(s,{type:'pick',player:0,index:0,round:1}),s);
s=draftReducer(s,{type:'gladiator',player:0,index:0});s=draftReducer(s,{type:'gladiator',player:1,index:1});
assert.deepEqual(s.choices,[['g1'],['g4']]);
for(let round=1;round<=6;round++){
 s=draftReducer(s,{type:'pick',player:0,index:0,round});
 assert.equal(draftReducer(s,{type:'pick',player:0,index:0,round}),s);
 assert.equal(draftReducer(s,{type:'pass',round}),s);
 s=draftReducer(s,{type:'pick',player:1,index:0,round});
 const packs=s.packs;
 s=draftReducer(s,{type:'pass',round});
 if(round<6){assert.equal(s.packs[0],packs[1]);assert.equal(s.packs[1],packs[0]);assert.equal(draftReducer(s,{type:'pick',player:0,index:0,round}),s)}
}
assert.equal(s.complete,true);assert.deepEqual(s.kept.map(p=>p.length),[6,6]);assert.deepEqual(s.discarded.map(p=>p.length),[2,2]);assert.deepEqual(s.packs,[[],[]]);assert.equal(new Set([...s.kept.flat(),...s.discarded.flat()]).size,16);
console.log('Draft verified: six rounds, left passing, duplicate/stale actions blocked, 12 kept and 4 discarded.');
s=draftReducer(s,{type:'discard',player:0,index:1});assert.equal(s.kept[0].length,6);assert.deepEqual(s.discardChoices[0],[1]);
s=draftReducer(s,{type:'discard',player:0,index:1});assert.deepEqual(s.discardChoices[0],[]);
for(const player of [0,1]){const original=[...s.kept[player]];s=draftReducer(s,{type:'discard',player,index:0});s=draftReducer(s,{type:'discard',player,index:5});assert.deepEqual(s.kept[player],original.slice(1,5));assert.equal(s.finalized[player],true);assert.equal(draftReducer(s,{type:'discard',player,index:0}),s)}
assert.equal(new Set([...s.kept.flat(),...s.discarded.flat()]).size,16);console.log('Discard verified: toggle selection, remove exactly two, keep four per player, preserve all cards.');

})
