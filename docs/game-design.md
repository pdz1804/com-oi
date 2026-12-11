# Game design

The promise: pick a dish, cook it yourself by the real recipe, and finish with one score and a reason for every point you
lost. All numbers below live in `RULES` and `STATES` in `src/engine/scoring.ts`. If this page and the code disagree, the
code is right.

## A game

Dish → mode → 5 to 10 steps → finished dish → score sheet → cook again or move on. One game takes 2 to 4 minutes. Every
dish is open from the start.

| Mode      | Targets        | Feedback           | Help             | Counts as a record |
| --------- | -------------- | ------------------ | ---------------- | ------------------ |
| **Học**   | Always visible | At once, redo free | The recipe, free | No                 |
| **Luyện** | Hidden         | At once            | Hint, −2         | Yes                |
| **Thi**   | Hidden         | Only at the end    | The recipe, −5   | Yes                |

Principles:

- A dish can always be finished. There is no "game over": burnt food looks burnt and costs points.
- What to remember is tested, not reflexes. For waiting times the player sets the minutes, then the clock runs fast.
- The game says what can be seen ("golden on both sides"), never "right" or "wrong", before the player decides.
- A tool appears only after the method has been chosen, so it never gives the answer away.
- The order of steps is a graph, not a list. Jobs that do not depend on each other may be done in any order.
- An open dialog stops every clock in the kitchen.

## Scoring

The checks of a dish add up to exactly 100 points. Penalties come off that. The total never drops below 0.

| Check                  | Full points                             | Partial                                 | None            |
| ---------------------- | --------------------------------------- | --------------------------------------- | --------------- |
| Ingredients            | Exactly the list                        | −4 for each missing or extra one        |                 |
| Amount, time, doneness | Inside the accepted range               | Falls evenly towards the "ruined" limit | Past that limit |
| Heat                   | The right level (some steps accept two) | One level off: half                     | Two or more off |
| Method                 | The right one                           |                                         | Any other       |

| Penalty               | Cost    | At most                             |
| --------------------- | ------- | ----------------------------------- |
| Step out of order     | 5       | 20                                  |
| Hint in Practice      | 2       | 10                                  |
| Recipe opened in Exam | 5       | 15                                  |
| Unsafe food           | 15 each | and the total is capped at 59: fail |

Every deduction is a whole number, so the lines of the score sheet always add up to the total.

**Unsafe food** follows from what the player did: meat or fish cooked too short, broth that did not boil when poured over
raw beef, prawns that are still grey, a pork patty below 71 °C in the middle. If the food still looks "not yet", it is
always unsafe. With the stove off, time alone does not count as cooking.

Stars: 60 ★, 75 ★★, 90 ★★★.

## Progress of a dish

| Status       | Progress | How to get there                          |
| ------------ | -------- | ----------------------------------------- |
| **Chưa nấu** | 0 %      |                                           |
| **Đã thử**   | 10 %     | Finish any game                           |
| **Đã học**   | 30 %     | Finish a game in Học                      |
| **Nấu được** | 60 %     | Luyện from 75 points, or Thi from 60      |
| **Đã thuộc** | 100 %    | Thi from 80 points, and the game is clean |

"Clean" means: the recipe stayed closed, no step out of order, no unsafe food, and at least half the points on the one
step that makes or breaks the dish. Steps can be skipped (a clean Exam goes straight to _đã thuộc_), and a dish never
moves down.

The kitchen log shows the progress of the whole menu, the last ten games of each dish and the steps that go wrong most
often, each with a button to practise only that step. Practising a single step does not change any record.

## Out of scope

Leaderboards, playing together, shops, several dishes at once, recipes written by players.
