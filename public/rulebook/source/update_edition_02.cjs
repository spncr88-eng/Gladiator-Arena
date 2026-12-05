const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const master = path.join(root, 'Gladiator-Arena-Editable.html');
const archive = path.join(root, 'editions/v0.1-before-rules-update-2026-12-05');
fs.mkdirSync(archive, {recursive:true});
for (const file of ['Gladiator-Arena-Editable.html','Gladiator-Arena-Rulebook.pdf','Gladiator-Arena-Picture-Pages.zip','READ-ME.txt','source/edition-sources.json']) {
  const dest=path.join(archive,path.basename(file));
  if (!fs.existsSync(dest)) fs.copyFileSync(path.join(root,file),dest);
}
let h=fs.readFileSync(master,'utf8');
function replace(a,b) {if(!h.includes(a)) throw new Error('Missing expected text: '+a); h=h.replace(a,b);}
h=h.replaceAll('edition 0.1','edition 0.2').replaceAll('EDITION 0.1','EDITION 0.2').replaceAll('RULEBOOK 0.1','RULEBOOK 0.2').replaceAll('December 4, 2026','December 5, 2026');
const begin=h.indexOf('<table class="mastery-table">');
const end=h.indexOf('</table>',begin)+8;
h=h.slice(0,begin)+'<table class="mastery-table"><thead><tr><th>Face</th><th>Count / chance</th><th>Effect</th></tr></thead><tbody><tr><td>Reroll</td><td>4 / 50%</td><td>Reroll one Attack or Power Die.</td></tr><tr><td>Focus +1</td><td>2 / 25%</td><td>Gain 1 Focus toward your Special Move.</td></tr><tr><td>Lock</td><td>1 / 12.5%</td><td>Protect a die result from targeted manipulation. Does not bypass armor.</td></tr><tr><td>Wild</td><td>1 / 12.5%</td><td>Choose Reroll, Focus +1, or Lock.</td></tr></tbody></table><p class="caption">Symbols: curved arrows · head profile +1 · ancient lock · crown.</p>'+h.slice(end);
replace('Starting Mastery pools, resolution order, reroll limits, and the full interaction between Mastery and the new card set are not finalized.','Technique is planned for a later version; its effect and face allocation are not yet defined. It is not on the current die. Starting Mastery pools, resolution order, reroll limits, and detailed Lock interactions remain open.');
replace('<p class="profile">2 black and 1 red die. Range 2.</p>','<p class="profile">Two hands: 2 black and 1 red die. Range 2.</p>');
replace('<p class="profile">2 black dice. Range 2.</p>','<p class="profile">Two hands: 3 black dice. Range 2.</p>');
replace('Spear and Trident do not explicitly show a hand requirement in this reference. Their hand use, offhand compatibility, and blocked-push resolution are In Development.','Spear and Trident are two-handed weapons. Final targeting through occupied hexes and blocked-push resolution remain In Development.');
replace('Leather Greaves','Leather Boots');
replace('These six equipment designs are <b>In Development</b>, pending the final set and balance pass.','The current six-card set is listed below with its printed values. Purchasing rules and final balance remain <b>In Development</b>.');
replace('<th>Item</th><th>Working effect</th>','<th>Item</th><th>Value</th><th>Current effect</th>');
for(const [name,value] of [['Wooden Shield',3],['Leather Cap',2],['Padded Vest',3],['Leather Boots',2],['Bronze Helmet',3],['Bronze Shield',4]]) replace('<td>'+name+'</td><td>','<td>'+name+'</td><td>'+value+'</td><td>');
replace('hand use for Spear and Trident, how offhand dice combine','how offhand dice combine');
replace('duplicate items, item prices, and starting gear','duplicate items, purchasing with printed values, and starting gear');
replace('Final quantities and starting dice allocations are In Development.','Gladiator, weapon, and item cards share the crimson helmet-and-laurel back. Final quantities and starting dice allocations are In Development.');
replace('Starting pools, Mastery details, blue-die timing, Brawling effects, and final distributions.','Starting pools, Mastery timing, future Technique, blue-die timing, Brawling effects, and balance.');
replace('Compiled December 5, 2026 from the current local weapon and eight-gladiator artwork, seven-card tactics set, core rules and reaction sheets, updated four-tier dice catalog, and recent equipment discussion. Existing artwork is reused unchanged. Current gladiator cards take precedence over the older summary’s special-move table.','Updated December 5, 2026 against the current Labs catalog, eight gladiators, eight weapons, seven tactics, six equipment cards, and approved Mastery decisions. This edition adds the 4–2–1–1 Mastery die, future Technique note, shared card back, printed values, and current Spear and Trident profiles.');
replace('Working movement, basic damage, and armor examples draw on the playable prototype and are identified as such. They do not resolve the open interactions listed above. Older Advance, Patience, Tactics, and Pressure examples are superseded by the seven-card tactics set.','Working movement, damage, and armor examples remain labeled as prototype references. The digital combat engine may lag these rules. Older Mastery faces (Precision, Accuracy, Upgrade, and Commit) are superseded; Technique is not yet playable. Unresolved rules remain listed above.');
const ids=['gladius','mace','dagger','axe','greatsword','war-hammer','spear','trident'];
const values=[3,3,2,5,5,5,4,4]; let i=0;
h=h.replace(/<article class="weapon-entry"><div contenteditable="false" class="art-crop sheet-weapons [\s\S]*?<\/div><div><h2>([^<]+)<\/h2>/g, (_,name)=>{
 const id=ids[i], value=values[i++];
 const img=fs.readFileSync(path.join(root,'../work/selected-cards/public/models/props/player-board-lab/hero/components/weapon-'+id+'-matched.png')).toString('base64');
 return '<article class="weapon-entry"><img contenteditable="false" style="width:100px;height:147.81px;object-fit:contain" src="data:image/png;base64,'+img+'" alt="Current '+name+' card"><div><h2>'+name+'</h2><p class="caption">Printed value: '+value+'</p>';
});
if(i!==8)throw Error('Expected eight weapon images');
fs.writeFileSync(master,h);
let finish=fs.readFileSync(path.join(__dirname,'finish_export.py'),'utf8').replaceAll('edition 0.1','edition 0.2').replaceAll('December 4, 2026','December 5, 2026').replace('Blood-red theme revision 5','December 5, 2026 · Blood-red theme revision 5');
fs.writeFileSync(path.join(__dirname,'finish_export.py'),finish);
let readme=fs.readFileSync(path.join(root,'READ-ME.txt'),'utf8').replace('Rules edition remains 0.1; the rule text is unchanged.','Rules edition 0.2 · December 5, 2026. Updated Mastery, reach weapons, equipment values, and component references.\nThe preceding full edition is preserved in editions/v0.1-before-rules-update-2026-12-05.');
fs.writeFileSync(path.join(root,'READ-ME.txt'),readme);
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'edition-sources.json'),'utf8'));
manifest.edition='0.2';manifest.date='2026-12-05';
manifest.rules_sources.push('Current work/selected-cards/src/app/scene/playerBoardLab/{componentCatalog,armorCards,tacticsCards}.ts, read December 5, 2026','Current conversation: approved Mastery 4 Reroll / 2 Focus +1 / 1 Lock / 1 Wild; Technique deferred; shared card back');
manifest.decisions.push('Mastery 4–2–1–1 supersedes previous Precision/Commit and Accuracy/Upgrade proposals. Technique remains future work.','Spear and Trident are two-handed; Trident has 3 black dice.','Leather Boots replaces older Leather Greaves label; record all equipment and weapon printed values without inventing purchasing rules.');
fs.writeFileSync(path.join(__dirname,'edition-sources.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('Updated edition 0.2; archived previous master, PDF, picture ZIP, and metadata.');
