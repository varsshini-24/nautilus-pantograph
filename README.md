# Nautilus Pantograph

**Nautilus Pantograph** is a 2D action-puzzle browser game set in abyssal research station **G1424**. Guide a miniature blueprint stylus to repair hull seams using a linked mechanical pantograph arm on the repair wall.

## How to Launch

No build step or external dependencies are required:

- **Direct local file:** Open `index.html` directly in any modern web browser.
- **Local static server (optional):** Run any static server from the project folder, for example:
  ```bash
  python -m http.server 8000
  ```
  Then open `http://localhost:8000`.

## Controls

- **Steer Stylus:** `WASD` or `Arrow Keys`, or click, tap, and drag inside the left **Blueprint (Steer)** pad.
- **Adjust Scale (`2×`, `3×`, `4×`):** `Q` / `E` or the `-` / `+` HUD buttons.
- **Switch Friction (Brake / Coast):** `Space` or the **Friction** HUD button.
- **Pause & Retry:** `Esc` or **Pause**; `R` or **Retry** / **Replay Chamber**. Switching away or hiding the browser tab during an active attempt automatically pauses the simulation, freezes the timer and sweeps, clears held input, and opens the Pause screen on return.
- **Sound Cues:** Toggle **Sound: On / Off** from the Main Menu or top HUD.
- **Menu & Navigation:** `Tab` / `Shift+Tab` and `Enter` / `Space` navigate buttons and overlays; **Continue Campaign** appears on the Main Menu whenever at least one chamber is cleared and uncleared chambers remain; **Level Select** shows chamber route previews, mechanic tags, cleared status, and best times; **Records** opens the seven-chamber status and personal best log with direct **Replay** / **Play** actions.

## Practice Lab

Open **Practice Lab** from the Main Menu for a separate, hazard-free training area that uses the same pantograph and friction physics without affecting campaign clears, personal bests, or Records:

- **Free Room:** Experiment freely with `2×`–`4×` scaling and **Brake** / **Coast** friction over a three-point route.
- **Scale Drills (`Scale 2×`, `Scale 3×`, `Scale 4×`):** Require activating the target scale before sealing the target point, with immediate feedback if a different scale is active.
- **Friction Drills (`Brake Drill`, `Coast Drill`):** Practice high-friction tight-corner precision in **Brake Drill** and zero-friction corridor gliding in **Coast Drill**, with **Reset Room** (`R`) and **Back to Menu** controls in the practice bar.

## Saves, Records & Progress Backup

Progress and preferences are stored separately in browser `localStorage` (the game remains playable if storage is unavailable):

- **Cleared Chambers (`nautilus-pantograph-cleared-v1`):** Saves the IDs of cleared chambers and drives **Level Select**, **Continue Campaign**, **Records**, and **Campaign Complete** summaries.
- **Personal Best Times (`nautilus-pantograph-best-times-v1`):** Records the fastest active-play time per chamber (excluding paused time), shown on **Level Select** and **Records**, and flagged with **New Best** when improved. Replaying a chamber preserves your faster existing personal best if the new run is slower. When all seven chambers have recorded best times, **Records** also displays **Total of Best Times**.
- **Sound Preference (`nautilus-pantograph-sound-v1`):** Saves whether optional synthesized Web Audio cues are enabled (`on` / `off`).
- **Export & Import Backup:** From **Records**, **Export Progress** downloads a versioned JSON backup (`format: "nautilus-pantograph-progress"`, `version: 1`) of cleared chambers and personal bests. **Import Progress** validates the entire file before applying it, merges cleared chambers, keeps the faster valid time per chamber, leaves sound preferences untouched, and reports clearly when new progress is saved, when a valid backup adds no new clears or faster times, or if browser storage fails to save.

## How the Pantograph & Friction Work

### Pantograph Scaling
The repair wall tip mirrors the blueprint stylus offset from its pivot multiplied by the active scale factor:

```text
wall tip = wall pivot + (stylus position - blueprint pivot) * scale
```

- **Higher scales (`3×`, `4×`)** extend the wall tip farther across the repair wall to reach distant targets.
- **Lower scale (`2×`)** reduces wall-tip speed per pixel of stylus travel, giving finer control through tight bulkhead passages.

### Chamber Friction
- **HIGH (Brake):** Applies strong damping so the stylus slows and stops quickly when input stops, ideal for tight turns and precise alignment.
- **ZERO (Coast):** Removes damping so the stylus keeps gliding when input stops (with speed capped for predictability), ideal for crossing wide open spans.

## Chambers

1. **First Trace:** Introduces stylus steering, `2×` to `3×` scaling, and friction switching.
2. **Ballast Crossing:** Combines a wide zero-friction coasting channel, a tight high-friction corner, and a `2×` precision passage.
3. **Pressure Line:** Adds sweeping crushing-depth pressure bands with striped warning previews before becoming active.
4. **Vent Lock:** Combines a `2×` tight turn, optional coasting corridor, `3×`/`4×` outer hatch targets, and sweeping vent pressure bands with a central Safe Bay.
5. **Echo Junction:** Teaches mid-trace scale transitions from `2×` through `3×` to a `4×` outer relay target.
6. **Tidal Relay:** Pairs Brake/Coast crossings with alternating North/South tidal sweeps and a sheltered Safe Bay.
7. **Abyssal Gate:** Seven-point campaign finale combining scale shifts (`2×` → `3×` → `4×`), ordered tracing, timed gate sweeps, and the Abyssal Gate hatch.
