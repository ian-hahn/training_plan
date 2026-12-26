# Training plan

A training log and season planner for ultimate. The whole app is one file, `index.html`, with no build step.

## Where it runs

The live app runs as a private Claude artifact. Claude provides the storage, the photo reading and the Google Calendar connection. Opened anywhere else, including GitHub Pages, the page loads but shows no data.

Pushing here does not update the live app. The two are updated together by hand.

## What is not in this repo

Workout history, maxes, the season plan and calendar details live in the app's private storage. Keep them out of git.

## How the code is laid out

- `<script id="engine">`: dates, the weekly scheduler, calendar import, and lift name matching. No page access, so it can be tested alone.
- The second `<script>`: storage, screens, photo reading and calendar calls.

Stored documents: `config/plan`, `config/events`, `config/settings`, `config/moves`, `config/tests`, `config/gcal`, `config/review` (the last review Claude wrote), `history/<month>` for imported days, and `workouts/<id>` for new ones. Exercises in a workout or planned session that share a `g` number were done as one superset.

## Tests

    node --test

Needs Node 20 or later.
