# How the battle works, and where it is written

Everything is in `src/sim.js`. It knows nothing about the screen, takes a seed, and always plays the same battle from the same seed and orders. That is why thousands of battles can be fought in Node to answer a question.

The code is dense. Search for these names.

| What | Look for |
|---|---|
| One step of a battle, everything in order | `step` |
| What Easy, Hard and the range switch on | `LEVELS` |
| The first lesson on the range, before the six tasks | `LESSON`, `lesson`; its words are in `teach` in `src/ui.js` |
| Each side: tank, platoon, opponent, special rules | `NATIONS` |
| Who can see whom | `los`, `showing`, `spot` |
| Chance of hitting, by tank, range and movement | the table under the comment "How well each tank shoots", then `fire` |
| Does it go through | the tables under the comment "guns and armour" |
| Autocannon | `cannon`, `burst` |
| Damage to you and to the platoon | `damage`, `hitWing` |
| Shock and morale | `nerve`: a neighbour hit from an unexpected side stops a crew aiming, and sometimes makes it leave |
| Your platoon | `platoon`, `wing`; it covers you if you go ahead alone |
| Artillery, smoke, jets, helicopters, and who decides to call them | `staff` decides; `callFire`, `shells`, `callAir`, `jets`, `strikes`, `sky` carry it out |
| Air defence | `guard`, `shilka`, `sam` |
| The opening bombardment and the reply | `prepare`, `answer` |
| The enemy in general | `enemies` |
| The two enemy styles | `DOC`, `drill`, `drillStep`, `shiftOff`, `sack`. `S` moves in a formed line and holds its fire in defence until you shoot. `N` moves by halves and changes position after a few shots |
| The platoon that comes round your flank on Hard | `wayRound`, `seekRound`, `roundSay`: a shortest path that avoids ground your platoon can see |
| Shared sightings and memory | `share` and `memory` in `LEVELS`, then `forget`, `enemies` |
| The computer player that all the studies use | `newBot`, `mind`, `botStep` |
| Enemy crew skill for each side and level | `SK`, written by `npm run balance -- --write` |

`tools/lib.mjs` runs the battles for every study. Its bot reacts at about the speed of a person, but it is still a bot. It does not get tired or curious, so its win rate compares versions of the game better than it predicts anybody's own.
