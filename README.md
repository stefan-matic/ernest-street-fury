# Ernest Street Fury

**[Play in your browser](https://ernest-street-fury.cheechops.com/)**

A side-scrolling beat 'em up for desktop and mobile. Take Ernest from Sarajevo's Old Town through Garage 78 to the Main Stage. Fight through sixteen waves, grab tools, and refuel with burek and coffee.

![Old Town opening fight](docs/preview.jpg)

## Controls

| Move | Keyboard | Touch |
| --- | --- | --- |
| Walk in four directions | WASD or arrow keys | Drag the stick |
| Attack | Hold J for a combo | Hold the fist |
| Jump | K or Space | Up arrow |
| Flying kick | Attack in midair | Tap the fist in midair |
| Fury | L when charged | Blue bolt |
| Power up | I when ready | Orange flame |
| Pause | Escape or P | Pause button |
| Choose an upgrade | 1, 2 or 3 | Tap an upgrade |
| Mute | M | Speaker on menu or pause screen |
| Fullscreen, where supported | F | Expand button on menu or pause screen |

## Campaign

Follow the gold arrow after each wave. Move up and down the street to line up with opponents. Jump or step aside when a rival winds up a charge. Jump over the pink shockwaves in the boss fights. Dio Merlin, the final boss, also fires orbs along three lanes. Jump over them or step out of their lanes.

Walk over a wrench or ratchet to equip it. Every swing that connects costs one use. Burek restores up to 30 HP. Coffee adds Fury, which also builds as you deal or take damage. Spend a full bar to hit enemies on both sides. Power up for 7 seconds of 75% extra damage, then wait for it to recharge.

Select one upgrade after each of the first two stages. The bonuses stack for the current run. Ernest then rides his motorcycle to the next stage and plows through everyone in the way. Steer up and down the street. Scores and sound preferences are saved in the browser where local storage is available.

## Run locally

Open `index.html` in a modern browser to play from source. The game uses Canvas and Web Audio. The menu and in-game music are `assets/menu.mp3` and `assets/gameplay.mp3`. The build and tests use only Node.js built-ins.

To build an offline HTML file with the artwork embedded, run the following command from the project root. The music is copied to `dist/assets/` beside it.

```sh
node build.mjs
```

Open `dist/index.html` to play offline, or publish the contents of `dist/` to a static web host. Rebuild after changing the source or assets.

## Development

Run `node --test` to check combat, pickups, upgrades and campaign progression at phone and desktop widths.

- `src/fight.js` contains the simulation, wave lineups, items and upgrades.
- `src/stage.js`, `src/art.js` and `src/ui.js` draw the sprites, arena, menus and controls.
- `src/main.js` handles input and the fixed simulation step. `src/sound.js` synthesizes the effects and plays the music.

## License

Ernest Street Fury is released under the [WTFPL v2](LICENSE). The bundled Inter Black font subset is distributed under the [SIL Open Font License 1.1](assets/OFL.txt).
