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
- **Pause & Retry:** `Esc` or **Pause**; `R` or **Retry**.
- **Sound Cues:** Toggle **Sound: On / Off** from the Main Menu or top HUD (saved separately from chamber progress).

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
