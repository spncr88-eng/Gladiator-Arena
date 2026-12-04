/** Supplied December 4 prototype references. Presentation data only, not combat rules. */
export const COMPONENT_ROOT = '/models/props/player-board-lab/hero/components/'
export const SHEETS = ['weapons', 'reactions', 'dice', 'gladiators', 'equipment', 'rules'] as const
export type Category = 'Gladiators' | 'Weapons' | 'Armor' | 'Reactions' | 'Tactics' | 'Tokens' | 'Dice' | 'Resources' | 'Rules'
export type ComponentSpec = { id: string; title: string; category: Category; text: string[]; sheet?: typeof SHEETS[number]; rect?: readonly number[]; color?: string; faces?: string[]; note?: string }
const weaponRows = [
  ['gladius','Gladius','Main Hand: 3 black dice. Offhand: 1 black die.','Pierce — Ignore one successful enemy Defense Die.'],
  ['mace','Mace','Main Hand: 1 black and 2 red dice. Offhand: 1 red die.','Concuss — The target loses 1 Stamina.'],
  ['dagger','Dagger','Main Hand: 4 white dice. Offhand: 2 white dice.','Follow Through — For every pair of white hits, roll 1 additional white die. Additional hits can form new pairs. Cannot perform a power attack.'],
  ['axe','Battle Axe','Two hands: 2 black and 2 red dice.','Cleave — Deal one additional damage for every surviving double-hit result.'],
  ['greatsword','Greatsword','Two hands: 4 black dice.','Rend — If this attack deals damage, deal 1 additional damage.'],
  ['war-hammer','War Hammer','Two hands: 3 red dice.','Crush — If this attack deals damage, knock the target down. Knocked down gladiators spend their next movement step standing up.'],
  ['spear','Spear','2 black and 1 red die. Range 2.','Drive Back — Push the target 1 hex.'],
  ['trident','Trident','2 black dice. Range 2.','Weapon Bind — The target cannot use Mastery Dice on their next attack.'],
]
const rosterRows = [
  ['murmillo','Murmillo','Balanced Shield Fighter','HP 10 · Move 3 · Stamina 5','Perfect Defense · 4 Focus','The attacker rerolls any number of attack dice chosen by the defender.'],
  ['livia','Livia','Agile Duelist','HP 8 · Move 4 · Stamina 6','Haste · 6 Focus','Choose to act first or second this round. Gain +2 movement until end of round.'],
  ['felix','Felix','Steady Veteran','HP 9 · Move 3 · Stamina 5','Second Wind · 5 Focus','Completely restore your stamina.'],
  ['brutus','Brutus','Heavy Striker','HP 10 · Move 2 · Stamina 5','Overwhelming Force · 7 Focus','Immediately perform one additional weapon-only attack.'],
  ['cassius','Cassius','Balanced Duelist','HP 9 · Move 3 · Stamina 5','Blood Feast · 6 Focus','During this activation, when you deal damage, heal 1. Maximum 2 health restored.'],
  ['octavia','Octavia','Control Fighter','HP 9 · Move 4 · Stamina 5','Ensnare · 4 Focus','The target gets −2 movement on its next activation.'],
  ['tiberius','Tiberius','Attrition Fighter','HP 10 · Move 3 · Stamina 5','Exhaust · 6 Focus','For the rest of this round, each time you damage an opponent, that opponent loses 1 stamina.'],
  ['valeria','Valeria','Resolute Gladiator','HP 9 · Move 3 · Stamina 6','Rally · 5 Focus','Gain 2 focus and recover 2 stamina.'],
]
export const ENSNARE_NOTE = 'Reference difference: Octavia says −2 movement on the next activation; the Ensnared token says movement becomes 0. These are preserved as supplied, pending a rules decision.'
const reactions = [
  ['dodge-1','Dodge I','1','Reroll 1 attack die.'], ['dodge-2','Dodge II','1','Reroll up to 2 attack dice.'],
  ['block','Block','3','Cancel 1 attack die. Shields may reduce this cost.'], ['heavy-block','Heavy Block','5','Cancel 2 attack dice.'],
  ['brace','Brace','3','Before armor rolls, halve the incoming damage.'], ['counterblow','Counterblow','1','Roll 1 unblockable black die back at the attacker.'],
]
const repeat = (label: string, n: number) => Array<string>(n).fill(label)
export const DICE: ComponentSpec[] = [
  { id:'black',title:'Black attack · d8',color:'#202024',faces:[...repeat('Blank',2),...repeat('Hit',4),'Double hit','Crit'] },
  { id:'red',title:'Red power · d8',color:'#a92027',faces:[...repeat('Blank',3),'Hit',...repeat('Double hit',3),'Crit'] },
  { id:'white',title:'White dagger · d8',color:'#eee7d9',faces:[...repeat('Blank',4),...repeat('Hit',4)],text:['Used for daggers. Follow Through belongs to the weapon, not the die.'] },
  { id:'green',title:'Green mastery · d8',color:'#235637',faces:['Reroll','Reroll','Precision','Precision','Lock','Commit','Focus +1','Wild'],text:['Precision improves accuracy / upgrades results. Commit spends 1 stamina for +1 damage or +1 die. Wild can become any mastery result.'] },
  { id:'wood',title:'Wood defense · d8',color:'#9e5828',faces:[...repeat('Blank',4),...repeat('Block',4)],text:['Basic carved wooden defense die. Four blank and four shield faces from the new visual reference.'] },
  { id:'bronze',title:'Bronze defense · d8',color:'#a5662c',faces:[...repeat('Blank',4),...repeat('Block',4)] },
  { id:'iron',title:'Iron defense · d8',color:'#454b50',faces:[...repeat('Blank',3),...repeat('Block',5)] },
  { id:'platinum',title:'Platinum defense · d8',color:'#929da6',faces:[...repeat('Blank',2),...repeat('Block',5),'Double block'] },
  { id:'endurance',title:'Endurance · d8',color:'#244a99',faces:[...repeat('Stamina +1',6),'Stamina +2','Blank'] },
  { id:'concentration',title:'Concentration · d8',color:'#244a99',faces:[...repeat('Focus +2',6),...repeat('Focus +1',2)] },
  { id:'adrenaline',title:'Adrenaline · d8',color:'#244a99',faces:[...repeat('Focus +3',2),...repeat('Stamina +2',2),...repeat('Red dice +2',2),...repeat('Move +2',2)],text:['Once per fight. Extra red dice and movement last for this turn.'] },
  { id:'brawling',title:'Brawling · d6',color:'#244a99',faces:['Kick','Kick','Shove','Elbow','Trip','Blank'] },
].map(d => ({ ...d, category:'Dice',text:d.text ?? [] }))
export const CATALOG: ComponentSpec[] = [
  ...rosterRows.map(([id,title,...text],i): ComponentSpec => ({id,title,category:'Gladiators',text,sheet:'gladiators',rect:[32+(i%4)*348, i<4?109:590,340,473],...(id==='octavia'?{note:ENSNARE_NOTE}:{})})),
  ...weaponRows.map(([id,title,...text],i): ComponentSpec => ({id,title,category:'Weapons',text,sheet:'weapons',rect:[20+(i%4)*355,i<4?22:549,343,507]})),
  ...['Helmet','Shield','Cuirass','Greaves'].map((title,i): ComponentSpec => ({id:title.toLowerCase(),title,category:'Armor',text:['Basic armor: adds 1 Bronze Defense Die in the current prototype.'],sheet:'equipment',rect:[i%2?159:32,i<2?295:476,113,146]})),
  ...reactions.map(([id,title,cost,rule],i): ComponentSpec => ({id,title,category:'Reactions',text:[`Cost: ${cost} Stamina`,rule],sheet:'reactions',rect:[66,257+i*112,410,106]})),
  ...[['advance','Advance','+2 Initiative.'],['patience','Patience','Choose second. Gain 1 Focus.'],['tactics','Tactics','+2 Focus and +2 Movement.'],['pressure','Pressure','+1 Initiative. If you attack this round, gain 1 Focus.']].map(([id,title,rule],i): ComponentSpec => ({id,title,category:'Tactics',text:[rule,'Reveal simultaneously at the start of the round.'],sheet:'reactions',rect:[i%2?734:515,i<2?262:584,207,317]})),
  ...[['weapon-bind','Weapon Bind','#234c2b','The target cannot use Mastery Dice on their next attack.'],['knocked-down','Knocked Down','#8e2920','The target is down. They cannot move or attack until they stand up.'],['exhausted','Exhausted','#bf8c19','The target cannot gain Focus and cannot take reactions this round.'],['ensnared','Ensnared','#2f507c','The target’s Movement is reduced to 0 (they cannot move or be pushed).']].map(([id,title,color,rule],i): ComponentSpec => ({id,title,color,category:'Tokens',text:[rule,'Place on or near the gladiator board. Remove when its timing expires.'],sheet:'reactions',rect:[991,276+i*166,137,137],...(id==='ensnared'?{note:ENSNARE_NOTE}:{})})),
  ...DICE,
  {id:'stamina-cube',title:'Stamina cube',category:'Resources',color:'#c99a18',text:['Spend Stamina to perform actions such as attacking, moving, and specials.','10 spaces on the approved board.']},
  {id:'focus-cube',title:'Focus cube',category:'Resources',color:'#694285',text:['Spend Focus to fuel powerful abilities and Mastery effects.','10 spaces on the approved board.']},
  {id:'draft-rules',title:'Draft & equipment',category:'Rules',sheet:'rules',rect:[0,0,1448,1086],text:['Each player is shown 2 random gladiators before the draft.','Draft from 8-card packs; keep 6 drafted cards total. Two-handed weapons count as 2 picks.','Current prototype cap: final build keeps 4 card slots of drafted gear / skills, with two-handed weapons counting as 2.','Basic Helmet, Shield, Cuirass and Greaves each add 1 Bronze Defense Die.','One weapon equipped at a time. One-handed weapons may have an offhand profile when paired.']},
  {id:'round-rules',title:'Turn structure & Focus',category:'Rules',sheet:'rules',rect:[0,0,1448,1086],text:['A. Reveal initiative / tactics cards.','B. Determine first and second player.','C. On activation, move then attack OR attack then move.','D. Resolve reactions, Defense Dice, and damage.','E. End-of-round cleanup and end-of-round dice such as Endurance.','Gain 1 Focus when you attack and 1 Focus when you are attacked. Some Mastery results and cards generate extra Focus. Special moves cost 4–7 Focus.','Weapon crits are weapon-specific. Daggers use white dice and cannot perform power attacks.']},
  {id:'reaction-rules',title:'Reactions & status reference',category:'Rules',sheet:'reactions',rect:[0,0,1448,1086],text:['A reaction is a one-time ability played in response to an event.','All gladiators begin with the same basic reaction framework; equipment can modify or improve reactions.'],note:ENSNARE_NOTE},
  {id:'dice-rules',title:'Complete dice reference',category:'Rules',sheet:'dice',rect:[0,0,1448,1086],text:['Black and red dice carry Crit results. White dice are simple hit / miss.','Face counts in this library follow the written distributions in the supplied sheet.']},
]
export const BY_ID = Object.fromEntries(CATALOG.map(c => [c.id,c])) as Record<string, ComponentSpec>
export const GLADIATORS = CATALOG.filter(c => c.category === 'Gladiators')
export const REACTIONS = CATALOG.filter(c => c.category === 'Reactions')
