# Oh No! The Fat Monarch Threw You to The Vaults! (Pass 2 — Modular Baseline)

Pure HTML / CSS / JavaScript RPG prototype, split cleanly from the working Pass 2 single-file build for GitHub version control, GitHub Pages hosting, and future asset integration.

## Project Structure

```text
.
├── index.html          # Game screens, HUD, stage, combat dock, and modal containers
├── style.css           # Dark-ink Vault UI theme and layout rules
├── js/
│   ├── audio.js        # 32-bar evolving Web Audio sequencer & procedural SFX
│   ├── art.js          # SVG stat icons, Hero/Enemy/Item art, Lead artifacts, Canvas FX & Visual Intersections
│   ├── data.js         # Classes, Races, Mosses, Items, Companions, Enemy Templates, Encounters, Achievements
│   ├── state.js        # Save/Load, Universal Tooltip, Stats, Deck Builder, HP/Moss/Level-Up/Strikes & HUD
│   ├── combat.js       # Multi-enemy Frontline/Backline combat, CHA-tiered intents & Drainage Auditor boss
│   ├── events.js       # 14 Chapter I events, 3 linked consequence chains, Visual Leads & Pathway generator
│   ├── ui.js           # Character Creation, Fat Monarch cutscene, Paper-Doll Gear & 5-Tab Journal
│   └── app.js          # Screen router, Modal helpers, button wiring & game boot
└── assets/
    ├── art/            # Drop future PNG sprite sheets & illustrated card art here
    └── audio/          # Drop future .ogg / .mp3 tracks (e.g., Main.ogg, Cave.ogg) here
```

## Run Locally

Because this project uses standard ordered `<script>` tags (no bundler or server required), you can simply double-click `index.html` in any desktop browser to playtest locally.

## Host Free on GitHub Pages (Playable on Phone & Desktop)

1. Create a new **Public** repository on GitHub (e.g., `the-vaults-rpg`).
2. Click **Add file → Upload files**, and drag all files and folders from inside `the-vaults-rpg/` directly into the repository root so `index.html` is at the top level.
3. Click **Commit changes**.
4. Open **Settings → Pages**.
5. Under **Build and deployment → Branch**, select **`main`** and folder **`/ (root)`**, then click **Save**.
6. Wait ~1 minute and refresh the Pages settings screen to get your live link (`https://<your-username>.github.io/<repo-name>/`) to playtest on your phone or desktop.
