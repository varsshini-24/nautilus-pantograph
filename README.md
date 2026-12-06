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

- **Move Stylus:** `WASD` or `Arrow Keys`, or click / drag inside the left **Blueprint Stylus** panel.
- **Adjust Scale:** `Q` / `E` or the `-` / `+` HUD buttons (`2×`, `3×`, `4×`).
- **Switch Friction:** `Space` or the **Friction** HUD button.
- **Retry Level:** `R` or the **Retry** button.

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

## Levels

1. **First Trace:** Introduces movement, friction toggling, and scaling from `2×` to `3×` to reach outer targets.
2. **Ballast Crossing:** Combines a wide zero-friction coasting channel, a tight high-friction corner, and a `2×` precision passage.
3. **Pressure Line:** Adds a sweeping crushing depth pressure band with a striped warning preview before becoming active.
4. **Vent Lock:** Final four-stage repair chamber combining a `2×` tight turn, a wide optional coasting corridor, `3×`/`4×` outer hatch targets, and sweeping vent pressure bands with a central Safe Bay.
