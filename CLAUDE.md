# Campus Chaos

Phaser 3 + React (Vite) game in `frontend/`, Django save backend in `backend/`. Run with the `frontend` entry in `.claude/launch.json`.

## Adding a game

A game is a **block on the campus** → a **small dialog** → its **own dimension** (a Phaser scene). Follow the existing ones (`GrayDimensionScene`, `CategorySolitaireScene`):

1. **Scene** — `frontend/src/scenes/<Name>Scene.ts`, `super('<Name>Scene')`.
   - `init(data: { tile?: Tile; campusTile?: Tile })` → `this.campusTile = data.campusTile ?? data.tile` (`tile` is what a reload passes).
   - In `create()`: reset all per-run state (scenes are reused on re-entry), then
     `startAutosave(() => ({ scene: this.scene.key, position: this.campusTile ?? { x: -1, y: -1 } }))`.
   - Put a back button in the stats panel with `setSceneControls(this, [{ label: '< Back to campus', onClick: () => this.scene.start('CampusScene', { tile: this.campusTile }) }, ...])`. Plain readouts are `{ label }` with no `onClick`.
   - On a win, show a message, then `this.scene.start('CampusScene', { tile: this.campusTile })` after a short delay.
   - Screen is 30×22 tiles (`TILE = 16 * SCALE` px). Size everything with `SCALE` from `display.ts`.
   - Pure game rules (dealing, move checks, scoring) go in `frontend/src/<name>.ts`, and the scene only draws and handles input. See `categorySolitaire.ts`.
2. **Register it** in `SCENES` in `frontend/src/main.ts`. Saves name scenes by key, so a scene that isn't listed can't be resumed.
3. **Campus block** in `frontend/src/scenes/CampusScene.ts`:
   - Add a `<NAME>_PORTAL_TILE` (pick a free tile near `SPAWN`, at least 3 tiles from other blocks) and a `<NAME>_PORTAL_COLOR`.
   - `const xPortal = new Portal(this, tiles, X.x, X.y, COLOR)` next to the other portals.
   - Add a branch to the `keydown-SPACE` handler:
     `else if (xPortal.isNextTo(tile)) openPortalDialog('<one-line glimpse>', () => this.scene.start('<Name>Scene', { campusTile: this.player.tile }))`.
   - The dialog itself is the shared `PortalDialog` (`portalDialog.ts`). Only the glimpse text changes.
4. **Stats** — to reward the player, use `setStat` / `changeStat` from `stats.ts` (`gpa`, `energy`, `dignity`, `sanity`).

The probability game is the one exception: it runs as a React dialog on the campus and has no dimension. Don't copy it for new games.
