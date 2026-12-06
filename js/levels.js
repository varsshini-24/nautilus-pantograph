/**
 * Level definitions for Nautilus Pantograph.
 *
 * All wall coordinates (points, obstacles, and pressure band Y-ranges) are
 * offsets relative to the Wall Pivot so the pantograph layout scales cleanly.
 * Blueprint stylus start offsets are relative to the Blueprint Pivot.
 */
window.NAUTILUS_LEVELS = [
  {
    id: 1,
    name: "First Trace",
    subtitle: "Learn stylus movement, 2× to 3× scaling, and friction switching.",
    cardDescription: "Master arm projection and scaling basics.",
    mechanicTags: ["Scale 2×–3×", "Brake", "4 Pts"],
    startStylus: { x: -45, y: 30 },
    startScale: 2,
    startFriction: "high",
    points: [
      { dx: -95, dy: -50 },
      { dx: 95, dy: -50 },
      { dx: 215, dy: 15 },
      { dx: 215, dy: 135 }
    ],
    // Central bulkhead rib gives spatial context without blocking beginner paths.
    obstacles: [
      { x: -30, y: 10, w: 60, h: 110, label: "BULKHEAD" }
    ],
    hazard: null,
    getHint: function (state) {
      if (state.completedCount === 0) {
        return "Goal: Seal all 4 points. Move the stylus (WASD, Arrows, or drag) to Point 1.";
      }
      if (state.completedCount === 1) {
        return "Steer across to Point 2.";
      }
      if (state.completedCount === 2) {
        if (state.scale < 3) {
          return "Point 3 is out of reach — press E or click + to scale up to 3×.";
        }
        return "Scale is ready — guide the wall tip to Point 3.";
      }
      if (state.scale < 3) {
        return "Press E or click + to reach Point 4.";
      }
      return "Trace down to Point 4 to finish.";
    }
  },
  {
    id: 2,
    name: "Ballast Crossing",
    subtitle: "Coast across a wide channel in zero friction, then brake for a tight passage.",
    cardDescription: "Coast open channels and brake tight bends.",
    mechanicTags: ["Coast & Brake", "3×→2×", "6 Pts"],
    startStylus: { x: -70, y: 40 },
    startScale: 3,
    startFriction: "high",
    points: [
      { dx: -200, dy: -115 },
      { dx: 185, dy: -115 },
      { dx: 205, dy: -15 },
      { dx: 180, dy: 95 },
      { dx: 65, dy: 65 },
      { dx: -45, dy: 65 }
    ],
    // Upper ballast divider + tight horizontal passage (y: 33..97, 64px tall).
    obstacles: [
      { x: -140, y: -55, w: 270, h: 40, label: "BALLAST DECK" },
      { x: 10, y: -15, w: 120, h: 48, label: "UPPER GIRDER" },
      { x: 10, y: 97, w: 120, h: 55, label: "LOWER GIRDER" }
    ],
    hazard: null,
    getHint: function (state) {
      if (state.completedCount === 0) {
        return "Goal: Seal 6 points using Coast & Brake. Steer up the left shaft to Point 1.";
      }
      if (state.completedCount === 1) {
        if (state.frictionMode === "high") {
          return "Open channel ahead — press Space or the Friction button to Coast to Point 2.";
        }
        return "Coast across the open channel to Point 2.";
      }
      if (state.completedCount === 2) {
        if (state.frictionMode === "zero") {
          return "Tight turn ahead — press Space or the Friction button for Brake at Point 3.";
        }
        return "Brake is active — make the tight turn down to Point 3.";
      }
      if (state.completedCount === 3) {
        return "Drop down to Point 4 outside the narrow passage.";
      }
      if (state.completedCount === 4) {
        if (state.scale > 2) {
          return "Narrow passage ahead — press Q or click - to drop to 2×.";
        }
        return "At 2× scale, steer cleanly through the passage to Point 5.";
      }
      if (state.scale > 2) {
        return "Press Q or click - for 2× precision to reach Point 6.";
      }
      return "Follow the passage left to Point 6.";
    }
  },
  {
    id: 3,
    name: "Pressure Line",
    subtitle: "Combine scale changes, friction modes, and sweeping depth-pressure bands.",
    cardDescription: "Trace across active depth-pressure bands.",
    mechanicTags: ["Sweeps", "Scale 2×–4×", "6 Pts"],
    startStylus: { x: -55, y: 45 },
    startScale: 2,
    startFriction: "high",
    points: [
      { dx: -110, dy: 20 },
      { dx: -110, dy: -105 },
      { dx: 180, dy: -145 },
      { dx: 285, dy: -45 },
      { dx: 265, dy: 145 },
      { dx: 45, dy: 120 }
    ],
    // Tight vertical trench slot (x: -145..-75, 70px wide) at the start.
    obstacles: [
      { x: -210, y: -25, w: 65, h: 90, label: "TRENCH" },
      { x: -75, y: -25, w: 65, h: 90, label: "TRENCH" }
    ],
    hazard: {
      bandHeight: 85,
      telegraphDuration: 2.4,
      activeDuration: 3.0,
      cooldownDuration: 1.4,
      lanes: [
        {
          name: "UPPER DEPTH SURGE",
          minY: -215,
          maxY: -20,
          direction: 1 // sweeps downward from minY to maxY
        },
        {
          name: "LOWER DEPTH SURGE",
          minY: 10,
          maxY: 215,
          direction: -1 // sweeps upward from maxY to minY
        }
      ]
    },
    getHint: function (state) {
      const snap = state.hazardSnapshot;
      const isUpper = snap && snap.lane.direction > 0;
      const isLower = snap && snap.lane.direction < 0;

      if (state.completedCount === 0) {
        if (snap && snap.phase === "telegraph") {
          return "Goal: Seal 6 points between sweeps. Striped bands preview safely — steer to Point 1.";
        }
        return "Goal: Seal 6 points between sweeps. Steer up the narrow slot to Point 1.";
      }
      if (state.completedCount === 1) {
        if (isUpper && snap.phase === "active") {
          return "Wait in the lower slot until the upper sweep finishes.";
        }
        if (isUpper && snap.phase === "telegraph") {
          return "Upper sweep warning — move up to Point 2 now or wait below the slot.";
        }
        return "Upper zone is clear — move up out of the slot to Point 2.";
      }
      if (state.completedCount === 2) {
        if (state.scale < 3) {
          return "Point 3 needs more reach — press E or click + to scale up to 3×.";
        }
        if (isUpper && snap.phase === "active") {
          return "Wait below the upper band until the sweep passes.";
        }
        if (isUpper && snap.phase === "telegraph") {
          return "Striped upper warning is safe for now — move to Point 3 or drop below center.";
        }
        return "Upper zone is clear — move across to Point 3.";
      }
      if (state.completedCount === 3) {
        if (state.scale < 4) {
          return "Point 4 requires maximum reach — press E or click + to scale to 4×.";
        }
        if (isUpper && snap.phase === "active") {
          return "Wait below the upper sweep, then head to Point 4.";
        }
        return "Upper zone is clear — trace to Point 4 on the far right.";
      }
      if (state.completedCount === 4) {
        if (isLower && snap.phase === "active") {
          return "Wait in the upper half until the lower sweep passes.";
        }
        if (isLower && snap.phase === "telegraph") {
          return "Lower band warning — stay above center or drop quickly to Point 5.";
        }
        return "Lower zone is clear — drop down to Point 5.";
      }
      if (isLower && snap.phase === "active") {
        return "Wait above the lower band until it clears, then finish at Point 6.";
      }
      return "Lower zone is clear — trace left to Point 6.";
    }
  },
  {
    id: 4,
    name: "Vent Lock",
    subtitle: "Thread a tight turn, coast the open span, and seal the outer hatch between pressure sweeps.",
    cardDescription: "Hold in the Safe Bay and unseal the hatch.",
    mechanicTags: ["Coast & Brake", "Safe Bay", "Hatch"],
    startStylus: { x: -17.5, y: 50 },
    startScale: 2,
    startFriction: "high",
    points: [
      { dx: -140, dy: 100 },
      { dx: -135, dy: 0 },
      { dx: -135, dy: -115 },
      { dx: 155, dy: -115 },
      { dx: 225, dy: -60 },
      { dx: 195, dy: 100 },
      { dx: 290, dy: 140 }
    ],
    // Narrow L-shaped bulkhead passage (y: 70..130 turning up into x: -165..-105)
    obstacles: [
      { x: -225, y: -25, w: 60, h: 155, label: "LOCK" },
      { x: -105, y: -25, w: 115, h: 95, label: "BULKHEAD" },
      { x: -165, y: 130, w: 175, h: 45, label: "LOCK FLOOR" }
    ],
    // Recognizable Vent Lock chamber props (two vent grilles, safe wait bay, and amber hatch near Pt 7)
    ventGrilles: [
      { x: -245, y: -155, w: 68, h: 38, label: "VENT A" },
      { x: 105, y: 125, w: 68, h: 38, label: "VENT B" }
    ],
    safeZone: { x: 155, y: -10, w: 120, h: 55, label: "SAFE BAY" },
    hatch: { x: 314, y: 108, w: 32, h: 64, label: "HATCH" },
    hazard: {
      bandHeight: 80,
      telegraphDuration: 2.6,
      activeDuration: 2.8,
      cooldownDuration: 1.6,
      lanes: [
        {
          name: "UPPER VENT SURGE",
          minY: -175,
          maxY: -15,
          direction: 1
        },
        {
          name: "LOWER VENT SURGE",
          minY: 50,
          maxY: 215,
          direction: -1
        }
      ]
    },
    getHint: function (state) {
      const snap = state.hazardSnapshot;
      const isUpper = snap && snap.lane.direction > 0;
      const isLower = snap && snap.lane.direction < 0;

      if (state.completedCount < 2) {
        if (state.scale > 2) {
          return "Press Q or click - to return to 2× for the tight turn.";
        }
        if (state.frictionMode === "zero") {
          return "Press Space or Friction for Brake through the tight turn.";
        }
        if (state.completedCount === 0 && snap && snap.phase === "telegraph") {
          return "Goal: Seal 7 points to unlock the hatch. Striped bands preview safely — stay at 2× to Point 1.";
        }
        return "Goal: Seal 7 points to unlock the hatch. Stay at 2× with Brake to Point " + (state.completedCount + 1) + ".";
      }
      if (state.completedCount === 2) {
        if (isUpper && snap.phase === "active") {
          return "Wait in the vertical slot until the upper sweep finishes.";
        }
        if (isUpper && snap.phase === "telegraph") {
          return "Striped upper warning is safe for now — move up to Point 3 or wait in the slot.";
        }
        return "Upper corridor is clear — move up to Point 3.";
      }
      if (state.completedCount === 3) {
        if (isUpper && snap.phase === "active") {
          return "Wait below the upper band until it clears.";
        }
        if (state.frictionMode === "high") {
          return "Open corridor clear — press Space or Friction to Coast across to Point 4 (or Brake).";
        }
        return "Upper corridor is clear — coast across to Point 4.";
      }
      if (state.completedCount === 4) {
        if (state.scale < 3) {
          return "Point 5 needs more reach — press E or click + to scale up to 3×.";
        }
        if (isUpper && snap.phase === "active") {
          return "Wait in the center Safe Bay until the upper sweep passes.";
        }
        if (isUpper && snap.phase === "telegraph") {
          return "Upper band warning — grab Point 5 now or wait in the Safe Bay.";
        }
        return "Upper zone is clear — move to Point 5.";
      }
      if (state.completedCount === 5) {
        if (isLower && snap.phase === "active") {
          return "Wait in the center Safe Bay until the lower sweep passes.";
        }
        if (isLower && snap.phase === "telegraph") {
          return "Lower band warning — wait in the Safe Bay before dropping to Point 6.";
        }
        return "Lower zone is clear — drop down to Point 6.";
      }
      if (state.scale < 4) {
        return "Final point needs maximum reach — press E or click + to scale to 4×.";
      }
      if (isLower && snap.phase === "active") {
        return "Wait in the Safe Bay until the lower sweep clears, then seal Point 7.";
      }
      return "Lower zone is clear — trace to Point 7 beside the amber hatch.";
    }
  },
  {
    id: 5,
    name: "Echo Junction",
    subtitle: "Step up scale mid-trace from 2× through 3× to reach the 4× outer relay.",
    cardDescription: "Step up arm reach mid-trace without hazards.",
    mechanicTags: ["Scale 2×→3×→4×", "Brake", "6 Pts"],
    startStylus: { x: -45, y: 20 },
    startScale: 2,
    startFriction: "high",
    points: [
      { dx: -115, dy: -65 },
      { dx: 115, dy: -65 },
      { dx: 220, dy: -145 },
      { dx: 220, dy: 105 },
      { dx: -55, dy: 140 },
      { dx: -285, dy: 140 }
    ],
    obstacles: [
      { x: -215, y: -15, w: 75, h: 100, label: "WEST PIER" },
      { x: -60, y: -25, w: 120, h: 115, label: "JUNCTION" },
      { x: 136, y: -40, w: 58, h: 110, label: "BAFFLE" }
    ],
    hazard: null,
    getHint: function (state) {
      if (state.completedCount === 0) {
        return "Goal: Seal 6 points by stepping up scale mid-trace. Start at 2× to Point 1.";
      }
      if (state.completedCount === 1) {
        return "Cross the upper span at 2× to Point 2.";
      }
      if (state.completedCount === 2) {
        if (state.scale < 3) {
          return "Point 3 is beyond 2× reach — press E or + for 3×.";
        }
        return "At 3× reach, trace out to Point 3.";
      }
      if (state.completedCount === 3) {
        if (state.scale < 3) {
          return "Scale up to 3× to reach Point 4.";
        }
        return "Drop down past the baffle to Point 4.";
      }
      if (state.completedCount === 4) {
        return "Return beneath the junction core to Point 5.";
      }
      if (state.scale < 4) {
        return "Final target needs maximum reach — press E or + for 4×.";
      }
      return "Reach the far-left relay at Point 6 to finish.";
    }
  },
  {
    id: 6,
    name: "Tidal Relay",
    subtitle: "Coast open spans, brake into the central Safe Bay, and cross between tidal sweeps.",
    cardDescription: "Pair Coast & Brake pacing with tidal sweeps.",
    mechanicTags: ["Coast & Brake", "Safe Bay", "Sweeps"],
    startStylus: { x: -65, y: 3 },
    startScale: 3,
    startFriction: "high",
    points: [
      { dx: -195, dy: -115 },
      { dx: 165, dy: -115 },
      { dx: 165, dy: 5 },
      { dx: 95, dy: 115 },
      { dx: -185, dy: 115 },
      { dx: -185, dy: 175 }
    ],
    obstacles: [
      { x: -135, y: -45, w: 115, h: 50, label: "RELAY SPINE" },
      { x: 185, y: 50, w: 65, h: 85, label: "TIDAL PIER" }
    ],
    safeZone: { x: 105, y: -25, w: 120, h: 60, label: "SAFE BAY" },
    hazard: {
      bandHeight: 80,
      telegraphDuration: 2.5,
      activeDuration: 2.8,
      cooldownDuration: 1.5,
      lanes: [
        {
          name: "NORTH TIDAL SURGE",
          minY: -185,
          maxY: -35,
          direction: 1
        },
        {
          name: "SOUTH TIDAL SURGE",
          minY: 45,
          maxY: 195,
          direction: -1
        }
      ]
    },
    getHint: function (state) {
      const snap = state.hazardSnapshot;
      const isNorth = snap && snap.lane.direction > 0;
      const isSouth = snap && snap.lane.direction < 0;

      if (state.completedCount === 0) {
        if (isNorth && snap.phase === "active") {
          return "Goal: Seal 6 points between sweeps. Wait in the center gap until the north surge passes.";
        }
        if (isNorth && snap.phase === "telegraph") {
          return "Goal: Seal 6 points between sweeps. North warning is safe for now — rise to Point 1 or wait here.";
        }
        return "Goal: Seal 6 points between sweeps. North corridor clear — move up to Point 1.";
      }
      if (state.completedCount === 1) {
        if (isNorth && snap.phase === "active") {
          return "Wait clear of the north band, then cross to Point 2.";
        }
        if (state.frictionMode === "high") {
          return "Wide north span — press Space or Friction to Coast to Point 2 (or Brake).";
        }
        return "Coast across the north span to Point 2.";
      }
      if (state.completedCount === 2) {
        if (state.frictionMode === "zero") {
          return "Press Space or Friction for Brake to stop cleanly inside the Safe Bay at Point 3.";
        }
        return "Brake down into the Safe Bay at Point 3.";
      }
      if (state.completedCount === 3) {
        if (isSouth && snap.phase === "active") {
          return "Hold inside the Safe Bay until the south tidal surge passes.";
        }
        if (isSouth && snap.phase === "telegraph") {
          return "South surge warning — wait in the Safe Bay or drop west of the pier to Point 4.";
        }
        return "South lane clear — drop past the pier to Point 4.";
      }
      if (state.completedCount === 4) {
        if (isSouth && snap.phase === "active") {
          return "Wait above the south band before crossing to Point 5.";
        }
        if (state.frictionMode === "high") {
          return "Open south lane — Coast across to Point 5, then Brake for Point 6.";
        }
        return "Coast west across the south lane to Point 5.";
      }
      if (state.frictionMode === "zero") {
        return "Press Space or Friction for Brake to lock Point 6.";
      }
      if (isSouth && snap.phase === "active") {
        return "Wait out the south surge, then step down to Point 6.";
      }
      return "Step down to Point 6 to seal the relay.";
    }
  },
  {
    id: 7,
    name: "Abyssal Gate",
    subtitle: "Thread the entry lock, time the gate surges, and scale to 4× to unseal the Abyssal Gate hatch.",
    cardDescription: "Full finale combining reach, friction, and sweeps.",
    mechanicTags: ["Scale 2×–4×", "Sweeps", "Hatch"],
    startStylus: { x: -70, y: 12.5 },
    startScale: 2,
    startFriction: "high",
    points: [
      { dx: -135, dy: -85 },
      { dx: 115, dy: -85 },
      { dx: 115, dy: 5 },
      { dx: 115, dy: 135 },
      { dx: -135, dy: 145 },
      { dx: 205, dy: 15 },
      { dx: 285, dy: -115 }
    ],
    obstacles: [
      { x: -235, y: -35, w: 60, h: 120, label: "GATE WEST" },
      { x: -100, y: -35, w: 105, h: 80, label: "GATE CORE" },
      { x: 165, y: -135, w: 60, h: 95, label: "GATE EAST" }
    ],
    ventGrilles: [
      { x: -295, y: -165, w: 68, h: 38, label: "VENT A" },
      { x: 175, y: 155, w: 68, h: 38, label: "VENT B" }
    ],
    safeZone: { x: 65, y: -25, w: 160, h: 60, label: "SAFE BAY" },
    hatch: { x: 308, y: -180, w: 32, h: 64, label: "HATCH" },
    hazard: {
      bandHeight: 80,
      telegraphDuration: 2.5,
      activeDuration: 2.8,
      cooldownDuration: 1.5,
      lanes: [
        {
          name: "UPPER GATE SURGE",
          minY: -185,
          maxY: -30,
          direction: 1
        },
        {
          name: "LOWER GATE SURGE",
          minY: 45,
          maxY: 200,
          direction: -1
        }
      ]
    },
    getHint: function (state) {
      const snap = state.hazardSnapshot;
      const isUpper = snap && snap.lane.direction > 0;
      const isLower = snap && snap.lane.direction < 0;

      if (state.completedCount === 0) {
        if (isUpper && snap.phase === "active") {
          return "Goal: Seal all 7 gate points to open the hatch. Wait in the entry slot until the upper surge clears.";
        }
        if (isUpper && snap.phase === "telegraph") {
          return "Goal: Seal all 7 gate points to open the hatch. Upper warning is safe — rise to Point 1 or wait in the slot.";
        }
        return "Goal: Seal all 7 gate points to open the hatch. Upper zone clear — trace up to Point 1 at 2×.";
      }
      if (state.completedCount === 1) {
        if (isUpper && snap.phase === "active") {
          return "Wait below the upper band, then cross at 2× to Point 2.";
        }
        return "Trace across above the Gate Core to Point 2.";
      }
      if (state.completedCount === 2) {
        return "Drop into the central Safe Bay to lock Point 3.";
      }
      if (state.completedCount === 3) {
        if (state.scale < 3) {
          return "Point 4 needs 3× reach — press E or + while resting in the Safe Bay.";
        }
        if (isLower && snap.phase === "active") {
          return "Hold inside the Safe Bay until the lower gate surge passes.";
        }
        if (isLower && snap.phase === "telegraph") {
          return "Lower warning — wait in the Safe Bay or drop to Point 4.";
        }
        return "Lower lane clear — drop to Point 4 at 3×.";
      }
      if (state.completedCount === 4) {
        if (isLower && snap.phase === "active") {
          return "Wait clear of the lower band, then cross west to Point 5.";
        }
        if (state.frictionMode === "high") {
          return "Lower span clear — Coast or steer west beneath the Gate Core to Point 5.";
        }
        return "Coast west across the lower lane to Point 5.";
      }
      if (state.completedCount === 5) {
        if (isLower && snap.phase === "active") {
          return "Wait above or below the lower surge before returning to the Safe Bay at Point 6.";
        }
        return "Return diagonally into the east Safe Bay to lock Point 6.";
      }
      if (state.scale < 4) {
        return "Final target requires 4× reach — press E or + inside the Safe Bay.";
      }
      if (isUpper && snap.phase === "active") {
        return "Wait in the Safe Bay until the upper surge passes, then seal Point 7 beside the hatch.";
      }
      return "Upper gate clear — trace to Point 7 beside the hatch to finish!";
    }
  }
];
