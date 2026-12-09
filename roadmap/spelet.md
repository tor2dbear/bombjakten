---
title: "Put the game online"
status: done
tags: [game]
updated: 2026-12-09
---

## Goal
Bring Bombjakten from a Claude artifact to its own site, bombjakten.tor2dbear.com, listed on
the workshop front page.

## Delivered
The game is moved over as it was: markup in `index.html`, styles in `src/styles.css`, the game in
`src/game.js`, the table photo as a bundled asset. Two changes on the way: the Patrick Hand font
is self-hosted instead of loaded from Google Fonts, and the page handles the phone's safe areas
itself (the artifact viewer used to). A test boots the game in jsdom, plays the menu and steps a whole round to the end screen.

Left out: any change to how the game plays.
