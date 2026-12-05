/** Supplied December 4 prototype references. Presentation data only, not combat rules. */
import { TACTICS } from './tacticsCards'
import { ARMOR, ARMOR_SHEETS } from './armorCards'

export const COMPONENT_ROOT = '/models/props/player-board-lab/hero/components/'
const GLADIATOR_SHEETS = ['gladiator-varro-rounded', 'gladiator-felix-compact', 'gladiator-decimus-compact', 'gladiator-titus-compact', 'gladiator-cassius-compact', 'gladiator-livia-compact', 'gladiator-brutus-compact', 'gladiator-talon-compact'] as const
const GLADIATOR_SIZES = [[1126,1397],[1102,1427],[1126,1397],[1126,1397],[1126,1397],[1073,1466],[1101,1428],[1102,1427]] as const
const WEAPON_SHEETS = ["weapon-gladius-matched","weapon-mace-matched","weapon-dagger-matched","weapon-axe-matched","weapon-greatsword-matched","weapon-war-hammer-matched","weapon-spear-matched","weapon-trident-matched"] as const
const WEAPON_SIZES = [[1070,1470],[1070,1470],[1070,1470],[1070,1470],[1070,1470],[1070,1470],[1070,1470],[1070,1470]] as const
const REACTION_SHEETS = ['reaction-dodge-1-portrait', 'reaction-dodge-2-portrait', 'reaction-block-portrait', 'reaction-heavy-block-portrait', 'reaction-brace-portrait', 'reaction-counterblow-portrait'] as const
export const SHEETS = [...WEAPON_SHEETS, ...REACTION_SHEETS, 'reactions', 'dice', ...GLADIATOR_SHEETS, ...ARMOR_SHEETS, 'rules', 'tactics'] as const
export type Category = 'Gladiators' | 'Weapons' | 'Armor' | 'Reactions' | 'Tactics' | 'Tokens' | 'Dice' | 'Resources' | 'Rules'
export type ComponentSpec = { id: string; title: string; category: Category; text: string[]; sheet?: typeof SHEETS[number]; rect?: readonly number[]; color?: string; faces?: string[]; note?: string }
const weaponRows = [
  ['gladius','Gladius','Main Hand: 3 black dice. Offhand: 1 black die.','Pierce — Ignore one successful enemy Defense Die.'],
  ['mace','Mace','Main Hand: 1 black and 2 red dice. Offhand: 1 red die.','Concuss — The target loses 1 Stamina.'],
  ['dagger','Dagger','Main Hand: 4 white dice. Offhand: 2 white dice.','Follow Through — For every pair of white hits, roll 1 additional white die. Additional hits can form new pairs. Cannot perform a power attack.'],
  ['axe','Battle Axe','Two hands: 2 black and 2 red dice.','Cleave — Deal one additional damage for every surviving double-hit result.'],
  ['greatsword','Greatsword','Two hands: 4 black dice.','Rend — If this attack deals damage, deal 1 additional damage.'],
  ['war-hammer','War Hammer','Two hands: 3 red dice.','Crush — If this attack deals damage, knock the target down. Knocked down gladiators spend their next movement step standing up.'],
  ['spear','Spear','Two hands: 2 black and 1 red die. Range 2.','Drive Back — Push the target 1 hex.'],
  ['trident','Trident','Two hands: 3 black dice. Range 2.','Weapon Bind — The target cannot use Mastery Dice on their next attack.'],
]
const rosterRows = [
  ['varro','Varro','HP 6 · Stamina 4 · Move 3','Flurry · 7 Focus','Perform a second attack only with Weapon Dice.'],
  ['felix','Felix','HP 6 · Stamina 4 · Move 3','Ensnare · 4 Focus','Target loses 2 Move during their next activation.'],
  ['decimus','Decimus','HP 6 · Stamina 4 · Move 3','Perfect Defense · 5 Focus','The attacker rerolls any number of attack dice chosen by the defender.'],
  ['titus','Titus','HP 6 · Stamina 4 · Move 3','Second Wind · 5 Focus','Completely restore your Stamina. Can also be used during an opponent’s activation before choosing a Reaction.'],
  ['cassius','Cassius','HP 6 · Stamina 4 · Move 3','Blood Feast · 6 Focus','During this activation, heal for half the damage you deal, rounded up.'],
  ['livia','Livia','HP 6 · Stamina 4 · Move 3','Haste · 5 Focus','Play after initiative is revealed. Choose whether to go first or second. Gain 2 Move this round.'],
  ['brutus','Brutus','HP 6 · Stamina 4 · Move 3','Exhaust · 4 Focus','If your attack deals damage, drain 2 Stamina from the opponent. Excess drain causes Knockdown.'],
  ['talon','Talon','HP 6 · Stamina 4 · Move 3','Reversal · 5 Focus','Before rolling Defense Dice, activate Reversal. If you take damage, return half the damage to the attacker, rounded down, to a minimum of 1.'],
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
  { id:'green',title:'Green mastery · d8',color:'#235637',faces:['Reroll','Reroll','Reroll','Reroll','Focus +1','Focus +1','Lock','Wild'],text:['Reroll: reroll one Attack or Power Die.','Focus: gain 1 Focus toward your Special Move.','Lock: protect a die result from targeted manipulation. Does not bypass armor.','Wild: choose Reroll, Focus +1, or Lock.','Future addition: Technique is planned for a later version; its effect and face allocation are not yet defined.'] },
  { id:'wood',title:'Wood defense · d8',color:'#92704b',faces:[...repeat('Blank',4),...repeat('Block',4)],text:['Basic carved wooden defense die. Four blank and four shield faces from the new visual reference.'] },
  { id:'bronze',title:'Bronze defense · d8',color:'#a5662c',faces:[...repeat('Blank',3),...repeat('Block',5)] },
  { id:'iron',title:'Iron defense · d8',color:'#454b50',faces:[...repeat('Blank',2),...repeat('Block',6)] },
  { id:'steel',title:'Steel defense · d8',color:'#929da6',faces:['Blank',...repeat('Block',6),'Double block'] },
  { id:'endurance',title:'Endurance · d8',color:'#244a99',faces:[...repeat('Stamina +1',6),'Stamina +2','Blank'] },
  { id:'concentration',title:'Concentration · d8',color:'#244a99',faces:[...repeat('Focus +2',6),...repeat('Focus +1',2)] },
  { id:'adrenaline',title:'Adrenaline · d8',color:'#244a99',faces:[...repeat('Focus +3',2),...repeat('Stamina +2',2),...repeat('Red dice +2',2),...repeat('Move +2',2)],text:['Once per fight. Extra red dice and movement last for this turn.'] },
  { id:'brawling',title:'Brawling · d6',color:'#244a99',faces:['Kick','Kick','Shove','Elbow','Trip','Blank'] },
].map(d => ({ ...d, category:'Dice',text:d.text ?? [] }))
const WEAPON_VALUES = [3,3,2,5,5,5,4,4] as const
export const CATALOG: ComponentSpec[] = [
  ...rosterRows.map(([id,title,...text],i): ComponentSpec => ({id,title,category:'Gladiators',text,sheet:GLADIATOR_SHEETS[i],rect:[0,0,...GLADIATOR_SIZES[i]]})),
  ...weaponRows.map(([id,title,...text],i): ComponentSpec => ({id,title,category:'Weapons',text:[...text, `Value: ${WEAPON_VALUES[i]}`],sheet:WEAPON_SHEETS[i],rect:[0,0,...WEAPON_SIZES[i]]})),
  ...ARMOR,
  ...reactions.map(([id,title,cost,rule],i): ComponentSpec => ({id,title,category:'Reactions',text:[`Cost: ${cost} Stamina`,rule],sheet:REACTION_SHEETS[i],rect:[68,80,984,1244]})),
  ...TACTICS,
  ...[['weapon-bind','Weapon Bind','#234c2b','The target cannot use Mastery Dice on their next attack.'],['knocked-down','Knocked Down','#8e2920','The target is down. They cannot move or attack until they stand up.'],['exhausted','Exhausted','#bf8c19','The target cannot gain Focus and cannot take reactions this round.'],['ensnared','Ensnared','#2f507c','The target’s Movement is reduced to 0 (they cannot move or be pushed).']].map(([id,title,color,rule],i): ComponentSpec => ({id,title,color,category:'Tokens',text:[rule,'Place on or near the gladiator board. Remove when its timing expires.'],sheet:'reactions',rect:[991,276+i*166,137,137],...(id==='ensnared'?{note:ENSNARE_NOTE}:{})})),
  ...DICE,
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-sword-preview', title: 'Sword 1 · Straight blade', text: ['Visual concept for approval: a sword inside the refresh arrows on the reroll faces.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-sword-gladius-preview', title: 'Sword 2 · Gladius', text: ['Visual concept for approval: a broad Roman gladius inside the refresh arrows on the reroll faces.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-sword-gladius-gaps-preview', title: 'Sword 2B · Gladius through gaps · Selected', text: ['Visual concept for approval: a longer Roman gladius extending through two gaps in the refresh arrows on the reroll faces.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-sword-crossguard-preview', title: 'Sword 3 · Crossguard', text: ['Visual concept for approval: a tapered sword with a wide crossguard inside the refresh arrows on the reroll faces.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-dagger-preview', title: 'Dagger 1 · Broad blade', text: ['Visual concept for approval: a dagger inside the refresh arrows on the reroll faces.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-dagger-slim-preview', title: 'Dagger 2 · Stiletto · Selected', text: ['Selected dagger design: Dagger 2, the slim stiletto extending through gaps in the refresh arrows.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-dagger-curved-preview', title: 'Dagger 3 · Curved blade', text: ['Visual concept for approval: a curved dagger inside the refresh arrows on the reroll faces.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-battle-axe-preview', title: 'Battle Axe · Mastery', text: ['Battle Axe extending through the split refresh arrows, matching the approved gladius style.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-mace-preview', title: 'Mace · Mastery', text: ['Mace extending through the split refresh arrows, matching the approved gladius style.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-greatsword-preview', title: 'Greatsword · Mastery', text: ['Greatsword extending through the split refresh arrows, matching the approved gladius style.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-war-hammer-preview', title: 'War Hammer · Mastery', text: ['War Hammer extending through the split refresh arrows, matching the approved gladius style.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-spear-preview', title: 'Spear · Mastery', text: ['Spear extending through the split refresh arrows, matching the approved gladius style.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
  { ...DICE.find(d => d.id === 'green')!, id: 'mastery-trident-preview', title: 'Trident · Mastery', text: ['Trident extending through the split refresh arrows, matching the approved gladius style.', 'Same face distribution as the green mastery die. This preview does not change the board or gameplay.'] },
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
