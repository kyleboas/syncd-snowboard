# Slope Rush for Syncd

A snowboard trick game to play in a [Syncd](https://syncd.chat) room. Click **Games** in a room and pick it, or paste
`https://github.com/kyleboas/syncd-snowboard` into the room's link box.

Opened on its own at https://kyleboas.github.io/syncd-snowboard/ it plays solo.

Ride down the park for 90 seconds with three lives. Jump, tuck, spin, flip, grab and grind, mix tricks to multiply your
points, and land matching the slope to bank them. A crash costs a life and the combo. Everyone in the room rides the
same course, and each player's best score goes on the room's leaderboard.

- `index.html`, `style.css`: the page
- `art.js`, `ride.js`, `game.js`: drawing, the rider and the run
- `syncd-game.js`: talks to the Syncd room (the Syncd games API)
- `syncd-ui.css`: the Syncd UI kit (from ui.kyleboas.com/syncdchat)

No build step: GitHub Pages serves these files as they are.

[MIT licence](LICENSE) · Copyright © 2026 Kyle Boas
