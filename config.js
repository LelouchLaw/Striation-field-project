const CONFIG = {
  canvas: {
    width: screen.availWidth,
    height: screen.availHeight
  },

  defaults: {
    speedMultiplier: 1.0,
    difficulty: 0.85,
    seed: 42,
    paused: false,
    showUI: true,
    startMode: "ruhig"
  },

  modes: {
    ruhig: {
      lineThickness: 3.5,
      bandWidth: [28, 40],
      gapWidth: [10, 18],
      linesPerBand: 8,
      curveAmount: 40,
      curveNoiseScale: 0.008,
      angleOffset: 0.0,
      lineSpeed: 4,
      spawnRate: 1,
      textInfluence: 0,
      textWord: null,
      textSize: 360
    },
    wort: {
      lineThickness: 3.5,
      bandWidth: [28, 40],
      gapWidth: [10, 18],
      linesPerBand: 8,
      curveAmount: 40,
      curveNoiseScale: 0.008,
      angleOffset: 0.0,
      lineSpeed: 4,
      spawnRate: 2,
      textInfluence: 0.85,
       textWords: [
    "HIDE",
    "ECHO",
    "VOID",
    "WAVE",
    "SLOW",
    "DRAGON",
    "PHONE",
    "MUSIC",
    "LIGHT",
    "DREAM",
    "NIGHT",
    "STORM",
    "FIRE",
    "WATER",
    "EARTH",
    "AIR"
  ],
      textSize: 360
    }
  }
};
