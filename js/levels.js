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
    cardDescription: "Learn to scale the arm.",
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
        return "Move the blueprint stylus (WASD / Arrows / Click-Drag) to reach Point 1.";
      }
      if (state.completedCount === 1) {
        return "Guide the tip to Point 2. Press Space anytime to test Zero Friction coasting.";
      }
      if (state.completedCount === 2) {
        if (state.scale < 3) {
          return "Point 3 is beyond 2× reach! Press E (or +) to scale up to 3×.";
        }
        return "Great — at 3× scale, guide the wall tip over to Point 3.";
      }
      if (state.scale < 3) {
        return "Press E (or +) to scale up so you can reach Point 4.";
      }
      return "Keep 3× scale and trace down to Point 4 to finish calibration.";
    }
  },
  {
    id: 2,
    name: "Ballast Crossing",
    subtitle: "Coast across a wide channel in zero friction, then brake for a tight passage.",
    cardDescription: "Coast through open space and brake for tight turns.",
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
        return "Steer up the left shaft to Point 1.";
      }
      if (state.completedCount === 1) {
        if (state.frictionMode === "high") {
          return "Wide stretch ahead: press Space for ZERO friction and coast across to Point 2.";
        }
        return "Coasting in ZERO friction! Glide smoothly across the top channel to Point 2.";
      }
      if (state.completedCount === 2) {
        if (state.frictionMode === "zero") {
          return "Narrow corner at Point 3! Press Space for HIGH friction to brake cleanly.";
        }
        return "HIGH friction active — make the tight corner down to Point 3.";
      }
      if (state.completedCount === 3) {
        return "Drop down to Point 4 outside the narrow ballast passage.";
      }
      if (state.completedCount === 4) {
        if (state.scale > 2) {
          return "Tight passage ahead! Press Q (or -) to scale down to 2× for finer steering.";
        }
        return "At 2× precision scale, thread through the narrow passage to Point 5.";
      }
      return "Continue left through the passage to Point 6 to seal the line.";
    }
  },
  {
    id: 3,
    name: "Pressure Line",
    subtitle: "Combine scale changes, friction modes, and sweeping depth-pressure bands.",
    cardDescription: "Trace between pressure sweeps.",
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
      if (state.completedCount === 0) {
        return "Use 2× precision scale to steer up the narrow slot to Point 1.";
      }
      if (state.completedCount === 1) {
        return "Clear the slot to Point 2. Striped bands warn before a pressure sweep begins.";
      }
      if (state.completedCount === 2) {
        if (state.scale < 3) {
          return "Point 3 is out of 2× reach — press E to scale up and cross when the upper band clears.";
        }
        return "Cross the upper span to Point 3 (Space toggles coasting). Watch for striped warnings.";
      }
      if (state.completedCount === 3) {
        if (state.scale < 4) {
          return "Point 4 requires maximum reach! Press E to scale up to 4×.";
        }
        return "At 4× scale, reach Point 4 on the far right bulkhead.";
      }
      if (state.completedCount === 4) {
        return "Drop to Point 5 once the lower pressure band sweeps clear.";
      }
      return "Trace left to Point 6 to finish the station hull repair!";
    }
  },
  {
    id: 4,
    name: "Vent Lock",
    subtitle: "Thread a tight turn, coast the open span, and seal the outer hatch between pressure sweeps.",
    cardDescription: "Combine scale, friction, and timing.",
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
      if (state.completedCount < 2) {
        return "Stay at 2× and use Brake for the tight turn.";
      }
      if (state.completedCount < 4) {
        if (state.frictionMode === "high") {
          return "Wide corridor ahead: press Space to coast in Zero Friction, or keep Brake if you prefer.";
        }
        return "Coasting across the wide corridor to Point " + (state.completedCount + 1) + ".";
      }
      if (state.completedCount === 4) {
        if (state.scale < 3) {
          return "Outer targets ahead! Press E to scale up to 3× and watch the striped warning.";
        }
        return "Reach Point 5 when the upper band clears; use the center Safe Bay between sweeps.";
      }
      if (state.completedCount === 5) {
        return "Wait in the Safe Bay if needed, then drop to Point 6 after the lower sweep passes.";
      }
      if (state.scale < 4) {
        return "Final hatch seam! Press E to reach 4× scale for Point 7.";
      }
      return "Guide the tip to Point 7 beside the amber-lit hatch to seal Vent Lock!";
    }
  }
];
