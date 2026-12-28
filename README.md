# Training plan

A training log and season planner for ultimate. The whole app is one file, `index.html`, with no build step.

## What it does

| Tab | What it shows |
| --- | --- |
| Today | The day's sessions, team training and events |
| Calendar | A month view with training blocks, or the whole training year |
| Planned | Upcoming workouts by week, a whole block, or one day compared across a block |
| Log | Past workouts as a week grid or a searchable list, plus logging by hand or from a photo |
| Progress | Goals, estimated and working maxes, test results, and a review of the log against the plan |
| Season | The blocks, commitments and calendar connection |

The scheduler places each week's sessions around team training, tryouts and tournaments.

## Where it runs

The live app runs as a private Claude artifact. Claude provides the storage, the photo reading and the Google Calendar connection. Opened anywhere else, including GitHub Pages, the page loads but shows no data.

Pushing here does not update the live app. The two are updated together by hand.

## What is not in this repo

Workout history, maxes, the season plan and calendar details live in the app's private storage. Keep them out of git.

## How the code is laid out

- `<script id="engine">`: dates, the weekly scheduler, calendar import, and lift name matching. No page access, so it can be tested alone.
- The second `<script>`: storage, screens, photo reading and calendar calls.

### Stored documents

| Path | Holds |
| --- | --- |
| `config/plan` | Blocks, and the sessions in each |
| `config/events` | Practices, tryouts, tournaments |
| `config/settings` | Working maxes, goals, which commitments to follow |
| `config/moves` | Sessions moved or skipped by hand |
| `config/tests` | Test results |
| `config/gcal` | Calendar connection and imported events |
| `config/review` | The last review Claude wrote |
| `history/<month>` | Days imported from the old spreadsheet |
| `workouts/<id>` | Workouts logged in the app |

### Groups

Exercises in a workout or planned session that share a `g` number were done as one superset. A group can hold a single exercise and still shows its number. An exercise with no `g` stands on its own and gets no group heading.

### Planned sets

Each planned exercise has a `wk` list with one entry per week of the block. An entry is either plain text (`t`) or sets (`s`), reps (`r`), a fraction of the working max (`p`), reps in reserve (`rir`) and a short instruction for that week (`n`), such as a tempo or pause. `lb` holds a set weight or range for lifts without a working max, and `tp` is the tempo as E:I:C:R (seconds lowering, paused, lifting, and between reps, with X for as fast as possible). An exercise can carry a default `tp` that a week overrides. `of` names the lift whose max sets the weight. `raw: 1` keeps the exercise's own name when it is logged, so lowering-only sets and holds do not count toward that lift's estimated max.

### Two sessions in a day

A session can carry a `slot` of `AM` or `PM`. A session with `kind: 'attach'` lands on the same day as the lift named in `attach` (a list means use the first one that was placed, and `@gameface` means a day with team training), and follows it if the lift moves. `first` puts it ahead of the lift, and `flip` pushes that lift to the evening, which is how test days work.

## Tests

    node --test

Needs Node 20 or later.

They load the scheduler out of `index.html` and check it on made-up data.

## Making a change

1. Edit `index.html` and run the tests.
2. Update the live Claude artifact with the same file.
3. Commit and push. Check `git status` first for anything personal.
