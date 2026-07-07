const sketch = (p) => {
  // --- State ---
  let currentMode = CONFIG.defaults.startMode;
  let speedMultiplier = CONFIG.defaults.speedMultiplier;
  let currentSeed = CONFIG.defaults.seed;
  let difficulty = CONFIG.defaults.difficulty;
  let paused = CONFIG.defaults.paused;
  let showUI = CONFIG.defaults.showUI;
  let gameStarted = false;

  let textMask = null;
  let activeLines = [];
  let spawnTimer = 0;
  let spawnX;
  let currentWord = null;
  let guessStatus = null;

  // --- Game state ---
  const TOTAL_ROUNDS = 5;
  const ROUND_TIME = 10;
  let currentRound = 0;
  let totalPoints = 0;
  let correctCount = 0;
  let roundAnswered = false;
  let timerSeconds = ROUND_TIME;
  let timerInterval = null;

  // --- DOM Refs ---
  let slider, sliderValue, ui;
  let diffSlider, diffValue;
  let playBtn, clockScreen, nextBtn, resetBtn, guessInput;
  let scoreBar, roundDisplay, scoreDisplay, endScreen, endRating, endPoints, endCorrect, playAgainBtn;
  let timerDisplay, transitionOverlay;

  // =========================================================
  // SETUP
  // =========================================================

  p.setup = () => {
    p.pixelDensity(1);
    p.createCanvas(CONFIG.canvas.width, CONFIG.canvas.height);

    slider = document.getElementById("speed-slider");
    sliderValue = document.getElementById("speed-value");
    ui = document.getElementById("ui");
    diffSlider = document.getElementById("diff-slider");
    diffValue = document.getElementById("diff-value");
    playBtn = document.getElementById("play-btn");
    clockScreen = document.getElementById("clock-screen");
    nextBtn = document.getElementById("next-btn");
    resetBtn = document.getElementById("reset-btn");
    guessInput = document.getElementById("guess-input");
    scoreBar = document.getElementById("score-bar");
    roundDisplay = document.getElementById("round-display");
    scoreDisplay = document.getElementById("score-display");
    endScreen = document.getElementById("end-screen");
    endRating = document.getElementById("end-rating");
    endPoints = document.getElementById("end-points");
    endCorrect = document.getElementById("end-correct");
    playAgainBtn = document.getElementById("play-again-btn");
    timerDisplay = document.getElementById("timer-display");
    transitionOverlay = document.getElementById("transition-overlay");

    slider.addEventListener("input", () => {
      speedMultiplier = parseFloat(slider.value);
      sliderValue.textContent = speedMultiplier.toFixed(2) + "x";
    });

    diffSlider.addEventListener("input", () => {
      difficulty = parseFloat(diffSlider.value);
      diffValue.textContent = difficulty.toFixed(2);
    });

    nextBtn.addEventListener("click", () => {
      advanceRound();
    });

    resetBtn.addEventListener("click", () => {
      guessStatus = null;
      roundAnswered = false;
      guessInput.value = "";
    });

    playBtn.addEventListener("click", () => {
      gameStarted = true;
      currentMode = "wort";
      clockScreen.classList.add("hidden");
      ui.classList.remove("hidden");
      nextBtn.classList.remove("hidden");
      resetBtn.classList.remove("hidden");
      guessInput.classList.remove("hidden");
      scoreBar.classList.remove("hidden");
      totalPoints = 0;
      correctCount = 0;
      currentRound = 0;
      roundAnswered = false;
      startRound();
    });

    playAgainBtn.addEventListener("click", () => {
      endScreen.classList.add("hidden");
      totalPoints = 0;
      correctCount = 0;
      currentRound = 0;
      roundAnswered = false;
      guessInput.classList.remove("hidden");
      nextBtn.classList.remove("hidden");
      resetBtn.classList.remove("hidden");
      startRound();
    });

    guessInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        if (roundAnswered) return;
        const guess = guessInput.value.toLowerCase().trim();
        if (currentWord && guess === currentWord.toLowerCase()) {
          guessStatus = "correct";
          correctCount++;
          totalPoints += timerSeconds;
          roundAnswered = true;
          stopTimer();
          updateScoreBar();
          setTimeout(() => advanceRound(), 1200);
        } else {
          guessStatus = "incorrect";
          roundAnswered = true;
          stopTimer();
        }
      }
    });

    initClockMode();
    ui.classList.add("hidden");
    setInterval(updateClockText, 1000);
  };

  // =========================================================
  // DRAW (update + render)
  // =========================================================

  p.draw = () => {
    if (gameStarted) {
      update();
      render();
    } else {
      updateClockMode();
      renderClock();
    }
  };

  function updateClockText() {
    if (gameStarted) return;
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    const clockText = `${hours}:${minutes}:${seconds}`;
    let settings = CONFIG.modes["wort"];
    createTextMask(clockText, settings);
  }

  function updateClockMode() {
    let settings = CONFIG.modes["wort"];
    spawnNewLines(settings);
    moveLines(settings);
    removeOffscreenLines();
  }

  function renderClock() {
    p.background(255);
    let settings = CONFIG.modes["wort"];

    for (let i = 0; i < activeLines.length; i++) {
      drawVerticalLine(activeLines[i], settings);
    }
  }

  function update() {
    if (paused) return;

    let settings = CONFIG.modes[currentMode];
    spawnNewLines(settings);
    moveLines(settings);
    removeOffscreenLines();
  }

  function render() {
    p.background(255);

    let settings = CONFIG.modes[currentMode];
    for (let i = 0; i < activeLines.length; i++) {
      drawVerticalLine(activeLines[i], settings);
    }
  }

  // =========================================================
  // INPUT
  // =========================================================

  p.keyPressed = () => {
    // Check if guess input is focused
    if (document.activeElement === guessInput) {
      return;
    }

    if (p.key === "1") {
      currentMode = "ruhig";
      initMode(currentMode);
    } else if (p.key === "2") {
      currentMode = "wort";
      initMode(currentMode);
    } else if (p.key === " ") {
      paused = !paused;
    } else if (p.key === "s" || p.key === "S") {
      p.saveCanvas("streifenfeld_" + currentMode + "_" + speedMultiplier.toFixed(2) + "_" + currentSeed, "png");
    } else if (p.key === "r" || p.key === "R") {
      regenerateSeed();
      initMode(currentMode);
    } else if (p.key === "h" || p.key === "H") {
      showUI = !showUI;
      ui.classList.toggle("hidden", !showUI);
    } else if (p.keyCode === UP_ARROW) {
      speedMultiplier = p.constrain(speedMultiplier + 0.05, 0.05, 2.0);
      slider.value = speedMultiplier.toFixed(2);
      sliderValue.textContent = speedMultiplier.toFixed(2) + "x";
    } else if (p.keyCode === DOWN_ARROW) {
      speedMultiplier = p.constrain(speedMultiplier - 0.05, 0.05, 2.0);
      slider.value = speedMultiplier.toFixed(2);
      sliderValue.textContent = speedMultiplier.toFixed(2) + "x";
    }
  };

  // =========================================================
  // INITIALIZATION
  // =========================================================

  function initClockMode() {
    p.randomSeed(0);
    p.noiseSeed(0);

    let settings = CONFIG.modes["wort"];
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    const clockText = `${hours}:${minutes}:${seconds}`;

    activeLines = [];
    spawnTimer = 0;
    spawnX = p.width + 20;

    difficulty = 1.5;

    createTextMask(clockText, settings);
    prefillLines(settings);
  }

  function initMode(mode) {
    p.randomSeed(currentSeed);
    p.noiseSeed(currentSeed);

    let settings = CONFIG.modes[mode];

    activeLines = [];
    spawnTimer = 0;
    spawnX = p.width + 20;

    if (settings.textWords && settings.textWords.length > 0) {
      currentWord =
        settings.textWords[
          Math.floor(p.random(settings.textWords.length))
        ];

      createTextMask(currentWord, settings);
      guessStatus = null;
      guessInput.value = "";

      console.log("Aktuelles Wort:", currentWord);
    } else {
      textMask = null;
      currentWord = null;
    }

    prefillLines(settings);
  }

  function prefillLines(settings) {
    let x = 0;
    let isBand = true;

    while (x < p.width + 100) {
      if (isBand) {
        let bandW = p.random(settings.bandWidth[0], settings.bandWidth[1]);
        let count = settings.linesPerBand;
        let spacing = bandW / count;
        let bandPhase = p.random(1000);
        let bandLean = p.random(-1, 1);

        for (let j = 0; j < count; j++) {
          activeLines.push({
            x: x + j * spacing,
            phase: bandPhase,
            lean: bandLean,
            thickness: p.random(settings.lineThickness * 0.8, settings.lineThickness * 1.3)
          });
        }
        x += bandW;
      } else {
        let gapW = p.random(settings.gapWidth[0], settings.gapWidth[1]);
        x += gapW;
      }
      isBand = !isBand;
    }

    spawnX = x;
  }

  // =========================================================
  // SPAWNING & MOVEMENT
  // =========================================================

  function spawnNewLines(settings) {
    spawnTimer++;

    if (spawnTimer >= settings.spawnRate) {
      spawnTimer = 0;

      if (spawnX < p.width + 200) {
        let bandW = p.random(settings.bandWidth[0], settings.bandWidth[1]);
        let count = settings.linesPerBand;
        let spacing = bandW / count;
        let bandPhase = p.random(1000);
        let bandLean = p.random(-1, 1);

        for (let j = 0; j < count; j++) {
          activeLines.push({
            x: spawnX + j * spacing,
            phase: bandPhase,
            lean: bandLean,
            thickness: p.random(settings.lineThickness * 0.8, settings.lineThickness * 1.3)
          });
        }
        spawnX += bandW + p.random(settings.gapWidth[0], settings.gapWidth[1]);
      }
    }

    spawnX -= settings.lineSpeed * speedMultiplier;
  }

  function moveLines(settings) {
    let speed = settings.lineSpeed * speedMultiplier;
    for (let i = 0; i < activeLines.length; i++) {
      activeLines[i].x -= speed;
    }
  }

  function removeOffscreenLines() {
    while (activeLines.length > 0 && activeLines[0].x < -80) {
      activeLines.shift();
    }
  }

  // =========================================================
  // RENDERING
  // =========================================================

  function drawVerticalLine(ln, settings) {
    p.noFill();
    
    if (guessStatus === "correct") {
      p.stroke(0, 200, 0);
    } else if (guessStatus === "incorrect") {
      p.stroke(200, 0, 0);
    } else {
      p.stroke(0);
    }
    
    p.strokeWeight(ln.thickness);
    p.strokeCap(p.ROUND);

    let step = 8;

    p.beginShape();

    for (let y = -30; y <= p.height + 30; y += step) {
      let px = ln.x;
      let py = y;

      let curveNoise = p.noise(
        (ln.x + ln.phase) * settings.curveNoiseScale,
        y * settings.curveNoiseScale,
        currentSeed * 0.005
      );
      px += (curveNoise - 0.5) * settings.curveAmount;
      px += y * settings.angleOffset * ln.lean;

      if (settings.textInfluence > 0 && textMask) {
        let maskX = Math.floor(p.constrain(ln.x, 0, p.width - 1));
        let maskY = Math.floor(p.constrain(y, 0, p.height - 1));

        if (isInsideTextMask(maskX, maskY)) {
          let textNoise = p.noise(ln.x * 0.02, y * 0.015, 99);
          px += (textNoise - 0.5) * 40 * settings.textInfluence * difficulty;
        }
      }

      p.curveVertex(px, py);
    }

    p.endShape();
  }

  // =========================================================
  // TEXT MASK
  // =========================================================

  function createTextMask(word, settings) {
    textMask = p.createGraphics(p.width, p.height);
    textMask.pixelDensity(1);
    textMask.background(0);
    textMask.fill(255);
    textMask.noStroke();
    textMask.textFont("Helvetica");
    textMask.textSize(settings.textSize);
    textMask.textAlign(p.CENTER, p.CENTER);
    textMask.text(word, p.width / 2, p.height / 2);
    textMask.loadPixels();
  }

  function isInsideTextMask(x, y) {
    if (!textMask || !textMask.pixels || textMask.pixels.length === 0) return false;
    if (x < 0 || x >= p.width || y < 0 || y >= p.height) return false;
    let idx = (y * p.width + x) * 4;
    return textMask.pixels[idx] > 128;
  }

  // =========================================================
  // UTILITIES
  // =========================================================

  function startRound() {
    currentRound++;
    roundAnswered = false;
    guessStatus = null;
    guessInput.value = "";
    regenerateSeed();
    initMode("wort");
    updateScoreBar();
    startTimer();
  }

  function startTimer() {
    stopTimer();
    timerSeconds = ROUND_TIME;
    updateTimerDisplay();
    timerInterval = setInterval(() => {
      timerSeconds--;
      updateTimerDisplay();
      if (timerSeconds <= 0) {
        stopTimer();
        if (!roundAnswered) {
          roundAnswered = true;
          guessStatus = "incorrect";
          setTimeout(() => advanceRound(), 1200);
        }
      }
    }, 1000);
  }

  function stopTimer() {
    if (timerInterval !== null) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function updateTimerDisplay() {
    timerDisplay.textContent = timerSeconds + "s";
    if (timerSeconds <= 5) {
      timerDisplay.classList.add("urgent");
    } else {
      timerDisplay.classList.remove("urgent");
    }
  }

  function advanceRound() {
    if (currentRound >= TOTAL_ROUNDS) {
      showEndScreen();
    } else {
      doTransition(() => startRound());
    }
  }

  function doTransition(callback) {
    transitionOverlay.classList.add("flash");
    setTimeout(() => {
      callback();
      transitionOverlay.classList.remove("flash");
    }, 250);
  }

  function updateScoreBar() {
    roundDisplay.textContent = "Round " + currentRound + " / " + TOTAL_ROUNDS;
    scoreDisplay.textContent = totalPoints + " pts";
  }

  function showEndScreen() {
    stopTimer();
    guessInput.classList.add("hidden");
    nextBtn.classList.add("hidden");
    resetBtn.classList.add("hidden");
    const maxPoints = TOTAL_ROUNDS * ROUND_TIME;
    const pct = totalPoints / maxPoints;
    let rating;
    if (correctCount === TOTAL_ROUNDS && pct >= 0.8) rating = "PERFECT";
    else if (correctCount >= 4) rating = "GREAT";
    else if (correctCount >= 3) rating = "GOOD";
    else if (correctCount >= 1) rating = "KEEP TRYING";
    else rating = "TRY AGAIN";
    endRating.textContent = rating;
    endPoints.textContent = totalPoints + " pts";
    endCorrect.textContent = correctCount + " / " + TOTAL_ROUNDS + " correct";
    endScreen.classList.remove("hidden");
  }

  function regenerateSeed() {
    currentSeed = Math.floor(Math.random() * 99999);
  }
};

new p5(sketch);
