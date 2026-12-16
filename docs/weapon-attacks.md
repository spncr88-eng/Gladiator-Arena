# Weapon attacks and shared defense

Daily preview: http://127.0.0.1:5174. In Combat, move adjacent to an enemy and
left-click it to choose Slash or Calculated Strike.

- Slash costs zero stamina, uses the equipped weapons' standard dice, and earns
  the standard one Focus for attacking.
- Calculated Strike costs one stamina and adds one bonus Focus (two for dual
  swords), for totals of two or three Focus including the standard attack award.
- Each resolved incoming attack earns the defender one Focus. Misses, full armor
  blocks, and Perfect Guard still earn both combat awards. Awards happen once at
  **Finish Defense**, after armor and all reactions; never per die or reroll.
- Focus starts at zero, persists through turns/rounds, and is capped at ten by
  default. Movement and ending a turn grant no Focus. Stamina recovery stays
  round-based at one per round.
- Combat testing temporarily starts and resets both gladiators at **6 Focus**
  (`FOCUS_CONFIG.playtestStart`) so Perfect Guard can be tested immediately.
  Stamina still uses the existing equipment-based values.
- Other weapons retain their standard attack. Mastery abilities are not added.

Both players' actual weapon/armor dice load into their respective trays together.
The trays meet at center, drag together, and rotate together with Q/E. Attack Roll
locks their shared pose. The attacker rolls all attack dice once; armor waits.
There are currently no offensive follow-up choices, so defense opens automatically.

The defender may use the existing Dodge I card before or after Roll Armor. Dodge
highlights eligible physical attack dice; left-click forces that one die to reroll.
The new outcome replaces the old outcome even when it helps the attacker. Selecting
a die spends one defender stamina and marks Dodge used for this incoming attack.
Canceling selection is free. Every new attack resets that usage.

Perfect Guard is temporarily available to every arena gladiator for testing.
The interface shows Guard / Pass only to the controlled defender when targeted,
before the incoming attack is revealed, and only offers Guard with at least
5 Focus. There is no standalone Guard button on ordinary selection. Already-armed
guards and defenders with fewer than 5 Focus skip the response window. Passing
closes it for that target selection. The underlying advance-declaration rule
remains available for existing saved states and rules tests.

The attacker sees the normal attack choices immediately. Selecting an attack
locks that choice; if the defender has not chosen Guard or Pass yet, the attacker
sees “Waiting for opponent.” Either player can choose first. Only when both are
ready are the choices revealed and the trays opened. The defender's prompt is
just Pass above Perfect Guard; it never displays the queued attack's identity.

Local Combat has P1/P2 buttons and keyboard shortcuts **1** and **2**. The selected
gladiator determines which side is controlled. Switching during targeting or a
dice exchange preserves the original attacker, defender, target and results;
only the controlled player's choices are available. The prompt indicates which
player must respond next. Typing in inputs does not switch players. Online seats
remain server-owned and do not expose this local testing switch.

Declaration reserves 5 Focus but does not lower the displayed counter. Completing
both choices reveals the attack and Perfect Guard together and spends the 5 Focus
once, before dice rolls. Guard prevents all damage from that enemy attack and is
consumed even on a miss. Canceling targeting leaves the guard armed and unspent.
It cannot stack; after consumption it can be declared again with another 5 Focus.
No turn or stamina is spent declaring it. Future character ownership is not yet
assigned. Target/response commands use the same authoritative owner checks as combat.
Focus earned from that incoming attack is unavailable to its defensive reactions.

Balance defaults live in `src/data/focus.ts`: base awards, starting Focus, capacity,
Perfect Guard's five-Focus cost, and a ten-Focus target for future ultimates.
Ability bonuses remain explicit `gain-focus` effects / dual-wield overrides in
`src/data/weaponAttacks.ts`; special attacks do not receive an implicit bonus.
`GameState.focusEvent` identifies each attack's reveal/resolution changes with
before/after values, actual and requested deltas, source and optional ability ID.
Resolution changes also accompany `lastCombat` and the combat `diceEvent`.
Consumers can deduplicate by event ID; existing pending-attack validation rejects
repeated resolution commands before awarding again. Local and server commands
update both fighters' character-sheet counters and digital displays atomically.

Finish Defense requires the initial armor roll when eligible armor dice exist.
Final active attack damage minus armor protection is applied once, along with the
attacker's stamina cost and Focus. Both trays separate, fly home, and reseat the
same approved dice at their original size and pose. Health, stamina, and Focus
remain on the existing digital bars; starting values use printed-card health, full
gear-adjusted stamina (normally 4), and 0/10 Focus.

`src/rules/combatExchange.ts` owns phase validation, die identities, selection,
usage, authoritative outcomes, animation events, and final resolution. Animations
consume saved results and seeded visual events; they never determine outcomes.
`ConnectedCombatTrays.tsx` reuses the approved board dice and existing loading,
rolling, flight, audio, outlines, and return helpers.

Local practice applies the same pure command reducer as multiplayer. Room combat
commands are validated by the server using authenticated seats and shared equipped
cards. Game and resource cells update atomically, initial equipment is shared,
rolls cannot be repeated, and ordinary state writes cannot bypass an active exchange.
The Node gateway bundles the same rule/adapter modules in memory through
`combatBridge.ts`, preserving the browser's existing import conventions. Reloaded
clients reconstruct trays and results from the shared exchange and event log.

Validation includes deferred resources, zero-stamina Slash, dual swords, Focus
caps, Dodge in either order, cancellation, eligibility, reset on the next attack,
inactive dice, armor requirements, targeted physical face orientation, return
poses/size, and two HTTP clients exercising ownership, duplicates and shared results.
No publishing, merging, or saving is part of this local preview change.
