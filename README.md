# Gourd Air

A stone-age flying taxi game in DOS-style pixel art. Pedal a leaf-winged gourd between cliff ledges, pick up passengers and land softly at the ledge with their sign.

Twelve levels in four areas, with wind, tides, fire vents, gulp-moths, falling stone teeth and dark caves. The game saves after every level, in three save slots.

## Play

There is nothing to build or install. Open `index.html` in a browser, or serve the folder:

    python3 -m http.server

An internet connection is only needed for the two web fonts.

| | Touch | Keyboard |
|---|---|---|
| Steer | Left and right pad | Left and right arrows, or A and D |
| Rise | Hold Flap | Up arrow, or W |
| Honk | Honk | Space |
| Pause | Pause button | P or Escape |

## Files

- `index.html`: page, menus and styles
- `game.js`: physics, drawing, sound and saves
- `levels.js`: the levels, drawn as text maps, with a key at the top

Saves are kept in the browser. When the game runs as a Claude artifact, they are also stored in the player's account.
