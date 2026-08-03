const GAME_CONFIG = {
  brandName: "La Peatona",
  gameTitle: "Tetris Peatonal",
  challengeId: "reto-actual-001",
  challengeTitle: "Reto actual",
  challengeText: "Hacé la mayor cantidad de puntos posible y compartí tu resultado con La Peatona.",
  footerText: "El reto puede cambiar cada semana. Revisá las redes de La Peatona.",
  leaderboardTitle: "Ranking global del reto actual",
  maxLeaderboardItems: 10
};

const BOARD_COLUMNS = 10;
const BOARD_ROWS = 20;
const SCORE_BY_LINES = {
  1: 100,
  2: 300,
  3: 500,
  4: 800
};
const GAME_SPEED_MULTIPLIER = 1.5;
const POINTS_PER_LEVEL = 2500;
const MAX_LEVEL = 30;

const PIECES = {
  I: {
    matrix: [[1, 1, 1, 1]],
    fill: "#d7a04b",
    light: "#f6d78b",
    dark: "#8c5b22"
  },
  O: {
    matrix: [
      [1, 1],
      [1, 1]
    ],
    fill: "#f0cf8a",
    light: "#fff0bd",
    dark: "#b78331"
  },
  T: {
    matrix: [
      [0, 1, 0],
      [1, 1, 1]
    ],
    fill: "#9a5a35",
    light: "#cf8b58",
    dark: "#5a301f"
  },
  S: {
    matrix: [
      [0, 1, 1],
      [1, 1, 0]
    ],
    fill: "#7b6542",
    light: "#b19a67",
    dark: "#463620"
  },
  Z: {
    matrix: [
      [1, 1, 0],
      [0, 1, 1]
    ],
    fill: "#bd6840",
    light: "#f2a06e",
    dark: "#743521"
  },
  J: {
    matrix: [
      [1, 0, 0],
      [1, 1, 1]
    ],
    fill: "#5b3a2e",
    light: "#9a6a55",
    dark: "#2d1b16"
  },
  L: {
    matrix: [
      [0, 0, 1],
      [1, 1, 1]
    ],
    fill: "#b87a3b",
    light: "#edb16f",
    dark: "#75421e"
  }
};

const dom = {
  startScreen: document.querySelector("#startScreen"),
  gameScreen: document.querySelector("#gameScreen"),
  startForm: document.querySelector("#startForm"),
  playerNameInput: document.querySelector("#playerNameInput"),
  gameCanvas: document.querySelector("#gameCanvas"),
  nextCanvas: document.querySelector("#nextCanvas"),
  boardOverlay: document.querySelector("#boardOverlay"),
  scoreValue: document.querySelector("#scoreValue"),
  menuScoreValue: document.querySelector("#menuScoreValue"),
  menuPlayerName: document.querySelector("#menuPlayerName"),
  levelValue: document.querySelector("#levelValue"),
  linesValue: document.querySelector("#linesValue"),
  menuButton: document.querySelector("#menuButton"),
  gameMenuModal: document.querySelector("#gameMenuModal"),
  closeGameMenu: document.querySelector("#closeGameMenu"),
  pauseButton: document.querySelector("#pauseButton"),
  restartButton: document.querySelector("#restartButton"),
  openLeaderboardStart: document.querySelector("#openLeaderboardStart"),
  openLeaderboardGame: document.querySelector("#openLeaderboardGame"),
  leaderboardModal: document.querySelector("#leaderboardModal"),
  closeLeaderboard: document.querySelector("#closeLeaderboard"),
  leaderboardStatus: document.querySelector("#leaderboardStatus"),
  leaderboardBody: document.querySelector("#leaderboardBody"),
  leaderboardCards: document.querySelector("#leaderboardCards"),
  miniLeaderboard: document.querySelector("#miniLeaderboard"),
  gameOverPanel: document.querySelector("#gameOverPanel"),
  resultName: document.querySelector("#resultName"),
  resultScore: document.querySelector("#resultScore"),
  resultLevel: document.querySelector("#resultLevel"),
  resultLines: document.querySelector("#resultLines"),
  saveScoreButton: document.querySelector("#saveScoreButton"),
  shareButton: document.querySelector("#shareButton"),
  downloadCardButton: document.querySelector("#downloadCardButton"),
  playAgainButton: document.querySelector("#playAgainButton"),
  saveStatus: document.querySelector("#saveStatus"),
  touchControls: document.querySelector(".touch-controls"),
  toast: document.querySelector("#toast")
};

const boardContext = dom.gameCanvas.getContext("2d");
const nextContext = dom.nextCanvas.getContext("2d");

let board = createBoard();
let currentPiece = null;
let nextPiece = null;
let pieceBag = [];
let score = 0;
let level = 1;
let completedLines = 0;
let playerName = "";
let gameStartedAt = 0;
let playTimeSeconds = 0;
let isRunning = false;
let isPaused = false;
let isGameOver = false;
let isMenuOpen = false;
let wasPausedBeforeMenu = false;
let hasSavedScore = false;
let animationFrame = 0;
let lastFrameTime = 0;
let dropCounter = 0;
let toastTimer = 0;
let boardGestureStart = null;
let compactGraphics = window.innerWidth < 420;
let resumeAfterLeaderboard = false;

init();

function init() {
  applyConfigText();
  dom.playerNameInput.value = localStorage.getItem("tetrisPeatonalPlayerName") || "";
  bindEvents();
  resizeCanvases();
  drawBoard();
  drawNextPiece();
  loadLeaderboard();
}

function applyConfigText() {
  document.title = `${GAME_CONFIG.gameTitle} | ${GAME_CONFIG.brandName}`;
  document.querySelectorAll("[data-config]").forEach((element) => {
    const key = element.dataset.config;
    if (Object.prototype.hasOwnProperty.call(GAME_CONFIG, key)) {
      element.textContent = GAME_CONFIG[key];
    }
  });
}

function bindEvents() {
  dom.startForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const cleanName = sanitizePlayerName(dom.playerNameInput.value);
    if (!cleanName) {
      showToast("Escribí un nombre para jugar.");
      dom.playerNameInput.focus();
      return;
    }
    playerName = cleanName;
    dom.playerNameInput.value = cleanName;
    localStorage.setItem("tetrisPeatonalPlayerName", cleanName);
    startGame();
  });

  dom.pauseButton.addEventListener("click", togglePause);
  dom.restartButton.addEventListener("click", startGame);
  dom.playAgainButton.addEventListener("click", startGame);
  dom.menuButton.addEventListener("click", openGameMenu);
  dom.closeGameMenu.addEventListener("click", closeGameMenu);
  dom.saveScoreButton.addEventListener("click", saveScoreToLeaderboard);
  dom.shareButton.addEventListener("click", shareResult);
  dom.downloadCardButton.addEventListener("click", downloadResultCard);
  dom.openLeaderboardStart.addEventListener("click", openLeaderboardModal);
  dom.openLeaderboardGame.addEventListener("click", () => {
    resumeAfterLeaderboard = isMenuOpen && !wasPausedBeforeMenu;
    closeGameMenu({ keepPaused: true });
    openLeaderboardModal();
  });
  dom.closeLeaderboard.addEventListener("click", closeLeaderboardModal);

  document.querySelectorAll("[data-close-modal]").forEach((element) => {
    element.addEventListener("click", closeLeaderboardModal);
  });

  document.querySelectorAll("[data-close-menu]").forEach((element) => {
    element.addEventListener("click", closeGameMenu);
  });

  dom.touchControls.addEventListener("pointerdown", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    event.preventDefault();
    handleAction(button.dataset.action);
  });

  dom.gameCanvas.addEventListener("pointerdown", handleBoardPointerDown);
  dom.gameCanvas.addEventListener("pointerup", handleBoardPointerUp);
  dom.gameCanvas.addEventListener("pointercancel", () => {
    boardGestureStart = null;
  });

  document.addEventListener(
    "touchmove",
    (event) => {
      if (document.body.classList.contains("is-playing")) {
        event.preventDefault();
      }
    },
    { passive: false }
  );

  window.addEventListener("keydown", handleKeyboard);
  window.addEventListener("resize", handleViewportChange);
  window.addEventListener("orientationchange", handleViewportChange);
}

function startGame() {
  cancelAnimationFrame(animationFrame);
  board = createBoard();
  pieceBag = [];
  score = 0;
  level = 1;
  completedLines = 0;
  isRunning = true;
  isPaused = false;
  isGameOver = false;
  isMenuOpen = false;
  wasPausedBeforeMenu = false;
  hasSavedScore = false;
  gameStartedAt = Date.now();
  playTimeSeconds = 0;
  dropCounter = 0;
  lastFrameTime = 0;
  nextPiece = createPiece();
  spawnPiece();
  dom.startScreen.classList.add("hidden");
  dom.gameScreen.classList.remove("hidden");
  dom.gameMenuModal.classList.add("hidden");
  dom.gameOverPanel.classList.add("hidden");
  document.body.classList.add("is-playing");
  dom.saveStatus.textContent = "";
  dom.saveScoreButton.disabled = false;
  dom.pauseButton.textContent = "Pausar";
  dom.menuPlayerName.textContent = playerName;
  resizeGameLayout();
  hideBoardOverlay();
  updateStats();
  drawBoard();
  drawNextPiece();
  loadLeaderboard();
  animationFrame = requestAnimationFrame(gameLoop);
}

function gameLoop(time = 0) {
  if (!isRunning) return;
  const delta = time - lastFrameTime;
  lastFrameTime = time;

  if (!isPaused && !isGameOver) {
    dropCounter += delta;
    if (dropCounter >= getDropInterval()) {
      dropPiece();
      dropCounter = 0;
    }
  }

  drawBoard();
  animationFrame = requestAnimationFrame(gameLoop);
}

function createBoard() {
  return Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLUMNS).fill(null));
}

function createPiece() {
  const type = getRandomPieceType();
  return {
    type,
    matrix: cloneMatrix(PIECES[type].matrix),
    row: 0,
    column: Math.floor((BOARD_COLUMNS - PIECES[type].matrix[0].length) / 2)
  };
}

function getRandomPieceType() {
  if (pieceBag.length === 0) {
    pieceBag = shuffle(Object.keys(PIECES));
  }
  return pieceBag.pop();
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function cloneMatrix(matrix) {
  return matrix.map((row) => [...row]);
}

function spawnPiece() {
  currentPiece = nextPiece || createPiece();
  currentPiece.row = 0;
  currentPiece.column = Math.floor((BOARD_COLUMNS - currentPiece.matrix[0].length) / 2);
  nextPiece = createPiece();
  drawNextPiece();

  if (!isValidPosition(currentPiece, currentPiece.matrix, currentPiece.row, currentPiece.column)) {
    finishGame();
  }
}

function getDropInterval() {
  const baseInterval = 900 - (level - 1) * 62;
  return Math.max(70, Math.floor(baseInterval / GAME_SPEED_MULTIPLIER));
}

function isValidPosition(piece, matrix, targetRow, targetColumn) {
  for (let row = 0; row < matrix.length; row += 1) {
    for (let column = 0; column < matrix[row].length; column += 1) {
      if (!matrix[row][column]) continue;
      const boardRow = targetRow + row;
      const boardColumn = targetColumn + column;

      if (boardColumn < 0 || boardColumn >= BOARD_COLUMNS || boardRow >= BOARD_ROWS) {
        return false;
      }

      if (boardRow >= 0 && board[boardRow][boardColumn]) {
        return false;
      }
    }
  }
  return true;
}

function movePiece(direction) {
  if (!canControlPiece()) return;
  const nextColumn = currentPiece.column + direction;
  if (isValidPosition(currentPiece, currentPiece.matrix, currentPiece.row, nextColumn)) {
    currentPiece.column = nextColumn;
    drawBoard();
  }
}

function rotatePiece() {
  if (!canControlPiece()) return;
  if (currentPiece.type === "O") return;

  const rotated = rotateClockwise(currentPiece.matrix);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    const nextColumn = currentPiece.column + kick;
    if (isValidPosition(currentPiece, rotated, currentPiece.row, nextColumn)) {
      currentPiece.matrix = rotated;
      currentPiece.column = nextColumn;
      drawBoard();
      return;
    }
  }
}

function rotateClockwise(matrix) {
  return matrix[0].map((_, columnIndex) => matrix.map((row) => row[columnIndex]).reverse());
}

function dropPiece() {
  if (!canControlPiece()) return;
  const nextRow = currentPiece.row + 1;
  if (isValidPosition(currentPiece, currentPiece.matrix, nextRow, currentPiece.column)) {
    currentPiece.row = nextRow;
    return;
  }
  lockPiece();
}

function softDrop() {
  if (!canControlPiece()) return;
  const nextRow = currentPiece.row + 1;
  if (isValidPosition(currentPiece, currentPiece.matrix, nextRow, currentPiece.column)) {
    currentPiece.row = nextRow;
    score += 1;
    updateLevelFromProgress();
    dropCounter = 0;
    updateStats();
    drawBoard();
    return;
  }
  lockPiece();
}

function hardDrop() {
  if (!canControlPiece()) return;
  let distance = 0;
  while (isValidPosition(currentPiece, currentPiece.matrix, currentPiece.row + 1, currentPiece.column)) {
    currentPiece.row += 1;
    distance += 1;
  }
  score += distance * 2;
  updateLevelFromProgress();
  lockPiece();
  updateStats();
  drawBoard();
}

function lockPiece() {
  for (let row = 0; row < currentPiece.matrix.length; row += 1) {
    for (let column = 0; column < currentPiece.matrix[row].length; column += 1) {
      if (!currentPiece.matrix[row][column]) continue;
      const boardRow = currentPiece.row + row;
      const boardColumn = currentPiece.column + column;
      if (boardRow < 0) {
        finishGame();
        return;
      }
      board[boardRow][boardColumn] = currentPiece.type;
    }
  }

  clearCompletedLines();
  updateStats();
  spawnPiece();
}

function clearCompletedLines() {
  let cleared = 0;
  board = board.filter((row) => {
    const full = row.every(Boolean);
    if (full) cleared += 1;
    return !full;
  });

  while (board.length < BOARD_ROWS) {
    board.unshift(Array(BOARD_COLUMNS).fill(null));
  }

  if (cleared > 0) {
    completedLines += cleared;
    score += (SCORE_BY_LINES[cleared] || cleared * 200) * level;
    updateLevelFromProgress();
  }
}

function updateLevelFromProgress() {
  const lineLevel = Math.floor(completedLines / 10) + 1;
  const scoreLevel = Math.floor(score / POINTS_PER_LEVEL) + 1;
  level = Math.min(MAX_LEVEL, Math.max(lineLevel, scoreLevel));
}

function canControlPiece() {
  return isRunning && !isPaused && !isGameOver && currentPiece;
}

function togglePause() {
  if (!isRunning || isGameOver) return;
  if (isMenuOpen) {
    wasPausedBeforeMenu = !wasPausedBeforeMenu;
    isPaused = true;
    updatePauseButtonLabel();
    showBoardOverlay("Pausa");
    return;
  }

  isPaused = !isPaused;
  updatePauseButtonLabel();
  if (isPaused) {
    showBoardOverlay("Pausa");
  } else {
    hideBoardOverlay();
    lastFrameTime = performance.now();
  }
}

function updatePauseButtonLabel() {
  const effectivePaused = isMenuOpen ? wasPausedBeforeMenu : isPaused;
  dom.pauseButton.textContent = effectivePaused ? "Continuar" : "Pausar";
}

function openGameMenu() {
  if (!isRunning || isGameOver || isMenuOpen) return;
  wasPausedBeforeMenu = isPaused;
  isMenuOpen = true;
  isPaused = true;
  dom.menuPlayerName.textContent = playerName || "-";
  updateStats();
  updatePauseButtonLabel();
  showBoardOverlay("Pausa");
  dom.gameMenuModal.classList.remove("hidden");
  resizeCanvas(dom.nextCanvas, 4, 4);
  drawNextPiece();
}

function closeGameMenu(options = {}) {
  if (!isMenuOpen) return;
  isMenuOpen = false;
  dom.gameMenuModal.classList.add("hidden");
  isPaused = options.keepPaused ? true : wasPausedBeforeMenu;
  updatePauseButtonLabel();
  if (isPaused) {
    showBoardOverlay("Pausa");
  } else {
    hideBoardOverlay();
    lastFrameTime = performance.now();
  }
}

function finishGame() {
  if (isGameOver) return;
  isGameOver = true;
  isRunning = false;
  isMenuOpen = false;
  cancelAnimationFrame(animationFrame);
  playTimeSeconds = Math.max(1, Math.floor((Date.now() - gameStartedAt) / 1000));
  document.body.classList.remove("is-playing");
  dom.gameMenuModal.classList.add("hidden");
  showBoardOverlay("Partida terminada");
  updateStats();
  renderGameOverPanel();
}

function renderGameOverPanel() {
  dom.resultName.textContent = playerName;
  dom.resultScore.textContent = formatNumber(score);
  dom.resultLevel.textContent = formatNumber(level);
  dom.resultLines.textContent = formatNumber(completedLines);
  dom.saveScoreButton.disabled = score <= 0;
  dom.saveStatus.textContent = score <= 0 ? "Sumá puntos en la partida para guardar el resultado." : "";
  dom.gameOverPanel.classList.remove("hidden");
}

function handleKeyboard(event) {
  const keys = ["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " ", "Spacebar"];
  if (keys.includes(event.key)) {
    event.preventDefault();
  }

  if (event.key === "ArrowLeft") movePiece(-1);
  if (event.key === "ArrowRight") movePiece(1);
  if (event.key === "ArrowDown") softDrop();
  if (event.key === "ArrowUp") rotatePiece();
  if (event.key === " " || event.key === "Spacebar") hardDrop();
  if (event.key.toLowerCase() === "p") togglePause();
  if (event.key.toLowerCase() === "r" && !dom.gameScreen.classList.contains("hidden")) startGame();
  if (event.key === "Escape") {
    closeLeaderboardModal();
    closeGameMenu();
  }
}

function handleAction(action) {
  const actions = {
    left: () => movePiece(-1),
    right: () => movePiece(1),
    rotate: rotatePiece,
    down: softDrop,
    drop: hardDrop
  };
  if (actions[action]) actions[action]();
}

function handleBoardPointerDown(event) {
  if (!canControlPiece()) return;
  event.preventDefault();
  boardGestureStart = {
    x: event.clientX,
    y: event.clientY,
    time: performance.now()
  };
}

function handleBoardPointerUp(event) {
  if (!boardGestureStart || !canControlPiece()) {
    boardGestureStart = null;
    return;
  }

  event.preventDefault();
  const dx = event.clientX - boardGestureStart.x;
  const dy = event.clientY - boardGestureStart.y;
  const elapsed = performance.now() - boardGestureStart.time;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  boardGestureStart = null;

  if (absX < 16 && absY < 16 && elapsed < 260) {
    rotatePiece();
    return;
  }

  if (absY > absX && dy > 42) {
    if (dy > 118 || elapsed < 180) {
      hardDrop();
    } else {
      softDrop();
      softDrop();
      softDrop();
    }
    return;
  }

  if (absX > 28 && absX > absY) {
    movePiece(dx > 0 ? 1 : -1);
  }
}

function updateStats() {
  dom.scoreValue.textContent = formatNumber(score);
  dom.menuScoreValue.textContent = formatNumber(score);
  dom.levelValue.textContent = formatNumber(level);
  dom.linesValue.textContent = formatNumber(completedLines);
}

function resizeCanvases() {
  resizeGameLayout();
  resizeCanvas(dom.nextCanvas, 4, 4);
}

function resizeGameLayout() {
  if (dom.gameScreen.classList.contains("hidden")) return;

  const viewportW = window.innerWidth;
  const viewportH = window.innerHeight;
  const topBarH = Math.max(44, dom.gameScreen.querySelector(".game-topbar")?.offsetHeight || 48);
  const controlsH = Math.max(130, dom.touchControls?.offsetHeight || 138);
  const verticalPadding = viewportH <= 700 ? 8 : 12;
  const availableH = viewportH - topBarH - controlsH - verticalPadding;
  const maxBoardWByHeight = Math.floor(availableH / 2);
  const maxBoardWByWidth = Math.floor(viewportW * 0.94);
  const boardCssWidth = Math.max(210, Math.min(maxBoardWByWidth, maxBoardWByHeight));
  const boardCssHeight = boardCssWidth * 2;

  dom.gameCanvas.parentElement.style.width = `${boardCssWidth}px`;
  dom.gameCanvas.parentElement.style.height = `${boardCssHeight}px`;
  setupCanvasForDPR(dom.gameCanvas, boardCssWidth, boardCssHeight);
  compactGraphics = viewportW < 420;
}

function resizeCanvas(canvas, columns, rows) {
  canvas.style.width = "";
  canvas.style.height = "";
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 2) return;

  const cssWidth = Math.max(1, Math.floor(rect.width));
  const cssHeight = Math.max(1, Math.floor(cssWidth * (rows / columns)));
  setupHiDPICanvas(canvas, cssWidth, cssHeight);
}

function setupCanvasForDPR(canvas, cssWidth, cssHeight) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(cssWidth * dpr);
  canvas.height = Math.floor(cssHeight * dpr);
  canvas.style.width = `${cssWidth}px`;
  canvas.style.height = `${cssHeight}px`;

  const context = canvas.getContext("2d");
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  return context;
}

function setupHiDPICanvas(canvas, cssWidth, cssHeight) {
  return setupCanvasForDPR(canvas, cssWidth, cssHeight);
}

function handleViewportChange() {
  window.requestAnimationFrame(() => {
    resizeCanvases();
    drawBoard();
    drawNextPiece();
  });
}

function drawBoard() {
  const width = dom.gameCanvas.clientWidth;
  const height = dom.gameCanvas.clientHeight;
  const cellSize = width / BOARD_COLUMNS;

  boardContext.clearRect(0, 0, width, height);
  drawBoardBackground(boardContext, width, height, cellSize);

  for (let row = 0; row < BOARD_ROWS; row += 1) {
    for (let column = 0; column < BOARD_COLUMNS; column += 1) {
      const type = board[row][column];
      if (type) drawBlock(boardContext, column, row, cellSize, type);
    }
  }

  if (currentPiece && !isGameOver) {
    for (let row = 0; row < currentPiece.matrix.length; row += 1) {
      for (let column = 0; column < currentPiece.matrix[row].length; column += 1) {
        if (!currentPiece.matrix[row][column]) continue;
        const boardRow = currentPiece.row + row;
        const boardColumn = currentPiece.column + column;
        if (boardRow >= 0) drawBlock(boardContext, boardColumn, boardRow, cellSize, currentPiece.type);
      }
    }
  }
}

function drawBoardBackground(context, width, height, cellSize) {
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#302018");
  background.addColorStop(1, "#17100d");
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = "rgba(255, 246, 232, 0.055)";
  context.lineWidth = 1;
  for (let column = 1; column < BOARD_COLUMNS; column += 1) {
    const x = column * cellSize;
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, height);
    context.stroke();
  }
  for (let row = 1; row < BOARD_ROWS; row += 1) {
    const y = row * cellSize;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }
}

function drawBlock(context, column, row, cellSize, type) {
  drawCoffeeBlock(context, column * cellSize, row * cellSize, cellSize, type);
}

function drawCoffeeBlock(context, cellX, cellY, cellSize, type) {
  const colors = PIECES[type] || PIECES.T;
  const variant = getCoffeeBlockVariant(type, cellX, cellY);
  const gap = Math.max(2, cellSize * 0.075);
  const x = cellX + gap;
  const y = cellY + gap;
  const size = cellSize - gap * 2;
  const radius = Math.max(5, size * 0.22);

  const gradient = context.createLinearGradient(x, y, x + size, y + size);
  gradient.addColorStop(0, colors.light);
  gradient.addColorStop(0.45, colors.fill);
  gradient.addColorStop(1, colors.dark);

  context.save();
  context.shadowColor = compactGraphics ? "transparent" : "rgba(0, 0, 0, 0.2)";
  context.shadowBlur = compactGraphics ? 0 : Math.max(3, size * 0.08);
  context.shadowOffsetY = compactGraphics ? 0 : Math.max(1, size * 0.035);
  roundedRect(context, x, y, size, size, radius);
  context.fillStyle = gradient;
  context.fill();

  context.shadowColor = "transparent";
  context.strokeStyle = "rgba(255, 250, 241, 0.3)";
  context.lineWidth = Math.max(1, size * 0.035);
  context.stroke();

  context.globalAlpha = 0.24;
  roundedRect(context, x + size * 0.13, y + size * 0.1, size * 0.74, size * 0.2, radius * 0.7);
  context.fillStyle = "#fffaf1";
  context.fill();
  context.globalAlpha = 1;

  if (!compactGraphics) {
    drawBlockTexture(context, x, y, size, type, variant);
  }
  drawCoffeeDetail(context, x, y, size, type, variant);
  context.restore();
}

function getCoffeeBlockVariant(type, cellX, cellY) {
  const typeValue = type.charCodeAt(0);
  const seed = Math.abs(Math.round(cellX * 17 + cellY * 31 + typeValue * 97));
  return seed % 4;
}

function drawBlockTexture(context, x, y, size, type, variant) {
  const dots = 3 + variant;
  context.save();
  context.globalAlpha = type === "J" || type === "Z" ? 0.2 : 0.13;
  context.fillStyle = type === "S" ? "#fff6e8" : "#211612";

  for (let i = 0; i < dots; i += 1) {
    const px = x + size * (0.18 + (((i * 23 + variant * 17) % 58) / 100));
    const py = y + size * (0.2 + (((i * 31 + variant * 11) % 56) / 100));
    context.beginPath();
    context.arc(px, py, Math.max(0.8, size * (0.018 + i * 0.002)), 0, Math.PI * 2);
    context.fill();
  }

  context.restore();
}

function drawCoffeeDetail(context, x, y, size, type, variant) {
  const cream = "rgba(255, 250, 241, 0.84)";
  const dark = "rgba(33, 22, 18, 0.62)";
  const caramel = "rgba(226, 179, 95, 0.9)";
  const line = Math.max(1.2, size * 0.055);

  context.lineCap = "round";
  context.lineJoin = "round";

  if (type === "I") {
    drawSteamLines(context, x, y, size, variant);

    roundedRect(context, x + size * 0.26, y + size * 0.26, size * 0.48, size * 0.1, size * 0.04);
    context.fillStyle = "rgba(255, 250, 241, 0.8)";
    context.fill();

    context.beginPath();
    context.moveTo(x + size * 0.3, y + size * 0.36);
    context.lineTo(x + size * 0.7, y + size * 0.36);
    context.lineTo(x + size * 0.62, y + size * 0.84);
    context.lineTo(x + size * 0.38, y + size * 0.84);
    context.closePath();
    context.fillStyle = "rgba(255, 250, 241, 0.34)";
    context.fill();
    context.strokeStyle = "rgba(74, 47, 36, 0.42)";
    context.lineWidth = line * 0.75;
    context.stroke();

    roundedRect(context, x + size * 0.31, y + size * 0.54, size * 0.38, size * 0.16, size * 0.05);
    context.fillStyle = variant % 2 === 0 ? "rgba(112, 69, 47, 0.52)" : "rgba(226, 179, 95, 0.48)";
    context.fill();

    context.fillStyle = "rgba(255, 250, 241, 0.78)";
    context.font = `${Math.max(5, size * 0.18)}px Arial, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(variant === 1 ? "C" : "LP", x + size * 0.5, y + size * 0.62);
    return;
  }

  if (type === "O") {
    context.save();
    context.translate(x + size * 0.5, y + size * 0.56);
    context.rotate((-8 + variant * 3) * (Math.PI / 180));
    context.strokeStyle = "rgba(112, 69, 47, 0.55)";
    context.lineWidth = line * 2.3;
    context.beginPath();
    context.arc(0, 0, size * 0.3, 0.1 * Math.PI, 0.9 * Math.PI);
    context.stroke();

    context.strokeStyle = "rgba(255, 225, 164, 0.9)";
    context.lineWidth = line * 1.45;
    context.beginPath();
    context.arc(0, 0, size * 0.27, 0.14 * Math.PI, 0.86 * Math.PI);
    context.stroke();

    context.strokeStyle = "rgba(112, 69, 47, 0.34)";
    context.lineWidth = line * 0.55;
    for (let i = -1; i <= 1; i += 1) {
      context.beginPath();
      context.moveTo(size * i * 0.1, -size * 0.02);
      context.quadraticCurveTo(size * i * 0.16, size * 0.15, size * i * 0.26, size * 0.25);
      context.stroke();
    }
    context.restore();
    return;
  }

  if (type === "T") {
    drawSteamLines(context, x, y, size, variant);

    context.fillStyle = "rgba(255, 250, 241, 0.72)";
    context.beginPath();
    context.ellipse(x + size * 0.49, y + size * 0.76, size * 0.32, size * 0.07, 0, 0, Math.PI * 2);
    context.fill();

    roundedRect(context, x + size * 0.24, y + size * 0.43, size * 0.48, size * 0.3, size * 0.1);
    context.fillStyle = "rgba(255, 250, 241, 0.44)";
    context.fill();
    context.strokeStyle = cream;
    context.lineWidth = line * 0.9;
    context.stroke();

    context.fillStyle = "rgba(74, 47, 36, 0.52)";
    context.beginPath();
    context.ellipse(x + size * 0.48, y + size * 0.45, size * 0.2, size * 0.065, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(255, 250, 241, 0.62)";
    context.lineWidth = line * 0.42;
    context.beginPath();
    context.arc(x + size * 0.48, y + size * 0.45, size * 0.12, 0.2 * Math.PI, 1.65 * Math.PI);
    context.stroke();

    context.beginPath();
    context.arc(x + size * 0.72, y + size * 0.57, size * 0.12, -0.5 * Math.PI, 0.56 * Math.PI);
    context.stroke();
    return;
  }

  if (type === "S") {
    drawCoffeeBean(context, x + size * 0.42, y + size * 0.52, size * 0.16, size * 0.27, -0.5, variant);
    drawCoffeeBean(context, x + size * 0.62, y + size * 0.6, size * 0.13, size * 0.23, 0.55, variant + 1);
    return;
  }

  if (type === "Z") {
    context.save();
    context.translate(x + size * 0.5, y + size * 0.52);
    context.rotate((-28 + variant * 8) * (Math.PI / 180));
    roundedRect(context, -size * 0.12, -size * 0.35, size * 0.24, size * 0.7, size * 0.08);
    context.fillStyle = "rgba(255, 204, 122, 0.68)";
    context.fill();
    context.strokeStyle = "rgba(112, 69, 47, 0.42)";
    context.lineWidth = line * 0.7;
    context.stroke();
    context.strokeStyle = "rgba(255, 250, 241, 0.48)";
    context.lineWidth = line * 0.6;
    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.moveTo(-size * 0.1, size * i * 0.13);
      context.lineTo(size * 0.1, size * (i * 0.13 - 0.1));
      context.stroke();
    }
    context.restore();

    context.fillStyle = "rgba(255, 250, 241, 0.52)";
    drawSugarDot(context, x + size * 0.72, y + size * 0.25, size * 0.04);
    drawSugarDot(context, x + size * 0.28, y + size * 0.73, size * 0.032);
    if (variant > 1) drawSugarDot(context, x + size * 0.78, y + size * 0.66, size * 0.025);
    return;
  }

  if (type === "J") {
    context.beginPath();
    context.ellipse(x + size * 0.5, y + size * 0.55, size * 0.3, size * 0.28, 0.16, 0, Math.PI * 2);
    context.fillStyle = "rgba(245, 196, 122, 0.52)";
    context.fill();
    context.strokeStyle = "rgba(112, 69, 47, 0.36)";
    context.lineWidth = line * 0.72;
    context.stroke();

    drawCookieChip(context, x + size * 0.34, y + size * 0.42, size * 0.045);
    drawCookieChip(context, x + size * (0.58 + variant * 0.02), y + size * 0.45, size * 0.037);
    drawCookieChip(context, x + size * 0.46, y + size * 0.66, size * 0.045);
    if (variant !== 0) drawCookieChip(context, x + size * 0.67, y + size * 0.64, size * 0.03);

    if (variant === 2) {
      context.fillStyle = "rgba(255, 250, 241, 0.5)";
      context.beginPath();
      context.arc(x + size * 0.73, y + size * 0.37, size * 0.09, 0, Math.PI * 2);
      context.fill();
    }
    return;
  }

  if (type === "L") {
    context.fillStyle = "rgba(255, 250, 241, 0.6)";
    context.beginPath();
    context.ellipse(x + size * 0.5, y + size * 0.54, size * 0.32, size * 0.24, 0, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "rgba(112, 69, 47, 0.42)";
    context.lineWidth = line * 0.8;
    context.stroke();

    context.fillStyle = "rgba(112, 69, 47, 0.22)";
    context.beginPath();
    context.ellipse(x + size * 0.5, y + size * 0.55, size * 0.24, size * 0.16, 0, 0, Math.PI * 2);
    context.fill();

    if (variant === 0) {
      drawLatteHeart(context, x, y, size, dark, line);
    } else {
      drawLatteSwirl(context, x, y, size, dark, caramel, line);
    }
  }
}

function drawSteamLines(context, x, y, size, variant) {
  context.strokeStyle = "rgba(255, 250, 241, 0.72)";
  context.lineWidth = Math.max(1, size * 0.045);
  const count = variant === 3 ? 3 : 2;

  for (let i = 0; i < count; i += 1) {
    const sx = x + size * (0.34 + i * 0.16);
    context.beginPath();
    context.moveTo(sx, y + size * 0.28);
    context.bezierCurveTo(
      sx - size * 0.12,
      y + size * 0.16,
      sx + size * 0.12,
      y + size * 0.14,
      sx,
      y + size * 0.03
    );
    context.stroke();
  }
}

function drawCoffeeBean(context, cx, cy, rx, ry, rotation, variant) {
  context.save();
  context.translate(cx, cy);
  context.rotate(rotation);
  context.fillStyle = variant % 2 === 0 ? "rgba(33, 22, 18, 0.72)" : "rgba(74, 47, 36, 0.78)";
  context.beginPath();
  context.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "rgba(255, 250, 241, 0.42)";
  context.lineWidth = Math.max(1, rx * 0.18);
  context.beginPath();
  context.moveTo(-rx * 0.18, -ry * 0.72);
  context.bezierCurveTo(rx * 0.5, -ry * 0.32, -rx * 0.48, ry * 0.32, rx * 0.14, ry * 0.74);
  context.stroke();
  context.restore();
}

function drawSugarDot(context, cx, cy, radius) {
  context.beginPath();
  context.arc(cx, cy, radius, 0, Math.PI * 2);
  context.fill();
}

function drawCookieChip(context, cx, cy, radius) {
  context.fillStyle = "rgba(74, 47, 36, 0.72)";
  context.beginPath();
  context.arc(cx, cy, radius, 0, Math.PI * 2);
  context.fill();
}

function drawLatteSwirl(context, x, y, size, dark, caramel, line) {
  context.strokeStyle = dark;
  context.lineWidth = line * 0.9;
  context.beginPath();
  let angle = 0;
  let radius = size * 0.035;
  let lastX = x + size * 0.5;
  let lastY = y + size * 0.55;
  context.moveTo(lastX, lastY);
  while (angle < Math.PI * 2.3) {
    angle += 0.32;
    radius += size * 0.0085;
    lastX = x + size * 0.5 + Math.cos(angle) * radius;
    lastY = y + size * 0.55 + Math.sin(angle) * radius * 0.72;
    context.lineTo(lastX, lastY);
  }
  context.stroke();

  context.strokeStyle = caramel;
  context.lineWidth = line * 0.46;
  context.beginPath();
  context.arc(x + size * 0.5, y + size * 0.55, size * 0.26, 0.1 * Math.PI, 1.05 * Math.PI);
  context.stroke();
}

function drawLatteHeart(context, x, y, size, dark, line) {
  context.fillStyle = dark;
  context.beginPath();
  context.moveTo(x + size * 0.5, y + size * 0.66);
  context.bezierCurveTo(x + size * 0.22, y + size * 0.48, x + size * 0.38, y + size * 0.34, x + size * 0.5, y + size * 0.48);
  context.bezierCurveTo(x + size * 0.62, y + size * 0.34, x + size * 0.78, y + size * 0.48, x + size * 0.5, y + size * 0.66);
  context.fill();
  context.strokeStyle = "rgba(255, 250, 241, 0.6)";
  context.lineWidth = line * 0.55;
  context.beginPath();
  context.moveTo(x + size * 0.5, y + size * 0.49);
  context.lineTo(x + size * 0.5, y + size * 0.64);
  context.stroke();
}

function roundedRect(context, x, y, width, height, radius) {
  if (typeof context.roundRect === "function") {
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    return;
  }
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
}

function drawNextPiece() {
  const width = dom.nextCanvas.clientWidth || 160;
  const height = dom.nextCanvas.clientHeight || 160;
  nextContext.clearRect(0, 0, width, height);

  const background = nextContext.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#342018");
  background.addColorStop(1, "#1b110e");
  nextContext.fillStyle = background;
  nextContext.fillRect(0, 0, width, height);

  if (!nextPiece) return;
  const matrix = nextPiece.matrix;
  const cellSize = Math.min(width / 4.4, height / 4.4);
  const offsetX = (width - matrix[0].length * cellSize) / 2;
  const offsetY = (height - matrix.length * cellSize) / 2;

  for (let row = 0; row < matrix.length; row += 1) {
    for (let column = 0; column < matrix[row].length; column += 1) {
      if (!matrix[row][column]) continue;
      drawBlockAt(nextContext, offsetX + column * cellSize, offsetY + row * cellSize, cellSize, nextPiece.type);
    }
  }
}

function drawBlockAt(context, x, y, cellSize, type) {
  drawCoffeeBlock(context, x, y, cellSize, type);
}

function showBoardOverlay(text) {
  dom.boardOverlay.textContent = text;
  dom.boardOverlay.classList.remove("hidden");
}

function hideBoardOverlay() {
  dom.boardOverlay.classList.add("hidden");
}

async function saveScoreToLeaderboard() {
  if (hasSavedScore || score <= 0) return;
  hasSavedScore = true;
  dom.saveScoreButton.disabled = true;
  dom.saveStatus.textContent = "Guardando resultado...";

  const payload = {
    playerName,
    score,
    level,
    lines: completedLines,
    playTimeSeconds,
    challengeId: GAME_CONFIG.challengeId
  };

  try {
    const response = await fetch("/.netlify/functions/submit-score", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => null);

    if (!response.ok || !data?.ok) {
      throw new Error(data?.error || "No se pudo guardar el resultado.");
    }

    dom.saveStatus.textContent = "Resultado guardado en el ranking global.";
    showToast("Resultado guardado en el ranking global.");
    await loadLeaderboard();
  } catch (error) {
    hasSavedScore = false;
    dom.saveScoreButton.disabled = false;
    dom.saveStatus.textContent =
      error?.message || "No se pudo guardar el ranking global en este momento.";
  }
}

async function loadLeaderboard() {
  const fallbackMessage = "No se pudo cargar el ranking global en este momento.";
  dom.leaderboardStatus.textContent = "Cargando ranking...";
  renderMiniLeaderboard([{ playerName: "Cargando ranking...", score: null }]);

  try {
    const url = `/.netlify/functions/get-leaderboard?challengeId=${encodeURIComponent(
      GAME_CONFIG.challengeId
    )}`;
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    const data = await response.json().catch(() => null);

    if (!response.ok || !data?.ok || !Array.isArray(data.leaderboard)) {
      throw new Error(fallbackMessage);
    }

    const limit = getLeaderboardLimit();
    renderLeaderboard(data.leaderboard.slice(0, limit));
    renderMiniLeaderboard(data.leaderboard.slice(0, Math.min(5, limit)));
    dom.leaderboardStatus.textContent =
      data.leaderboard.length > 0 ? "" : "Todavía no hay puntajes guardados para este reto.";
  } catch (error) {
    renderLeaderboard([]);
    dom.leaderboardStatus.textContent = fallbackMessage;
    renderMiniLeaderboard([{ playerName: fallbackMessage, score: null }]);
  }
}

function renderLeaderboard(items) {
  dom.leaderboardBody.innerHTML = "";
  dom.leaderboardCards.innerHTML = "";

  if (!items.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 6;
    cell.textContent = "Todavía no hay puntajes guardados para este reto.";
    row.append(cell);
    dom.leaderboardBody.append(row);

    const emptyCard = document.createElement("div");
    emptyCard.className = "ranking-card";
    emptyCard.textContent = "Todavía no hay puntajes guardados para este reto.";
    dom.leaderboardCards.append(emptyCard);
    return;
  }

  const fragment = document.createDocumentFragment();
  const cardFragment = document.createDocumentFragment();
  items.forEach((item) => {
    const row = document.createElement("tr");
    const fields = [
      `#${item.position}`,
      item.playerName,
      formatNumber(item.score),
      formatNumber(item.level),
      formatNumber(item.lines),
      formatDate(item.createdAt)
    ];
    fields.forEach((field) => {
      const cell = document.createElement("td");
      cell.textContent = field;
      row.append(cell);
    });
    fragment.append(row);
    cardFragment.append(createLeaderboardCard(item));
  });
  dom.leaderboardBody.append(fragment);
  dom.leaderboardCards.append(cardFragment);
}

function createLeaderboardCard(item) {
  const card = document.createElement("article");
  card.className = item.position <= 3 ? "ranking-card top-three" : "ranking-card";

  const head = document.createElement("div");
  head.className = "ranking-card-head";

  const name = document.createElement("span");
  name.textContent = `#${item.position} ${item.playerName}`;

  const date = document.createElement("span");
  date.textContent = formatDate(item.createdAt);

  const scoreLine = document.createElement("div");
  scoreLine.className = "ranking-card-score";
  scoreLine.textContent = `${formatNumber(item.score)} pts`;

  const meta = document.createElement("div");
  meta.className = "ranking-card-meta";
  meta.textContent = `Nivel ${formatNumber(item.level)} · ${formatNumber(item.lines)} líneas`;

  head.append(name, date);
  card.append(head, scoreLine, meta);
  return card;
}

function renderMiniLeaderboard(items) {
  if (!dom.miniLeaderboard) return;
  dom.miniLeaderboard.innerHTML = "";
  if (!items.length) {
    const item = document.createElement("li");
    item.textContent = "Todavía no hay puntajes.";
    dom.miniLeaderboard.append(item);
    return;
  }

  const fragment = document.createDocumentFragment();
  items.forEach((entry) => {
    const item = document.createElement("li");
    item.textContent =
      entry.score === null ? entry.playerName : `${entry.playerName} · ${formatNumber(entry.score)} pts`;
    fragment.append(item);
  });
  dom.miniLeaderboard.append(fragment);
}

function openLeaderboardModal() {
  dom.leaderboardModal.classList.remove("hidden");
  dom.closeLeaderboard.focus();
  loadLeaderboard();
}

function closeLeaderboardModal() {
  dom.leaderboardModal.classList.add("hidden");
  if (resumeAfterLeaderboard && isRunning && !isGameOver) {
    resumeAfterLeaderboard = false;
    isPaused = false;
    hideBoardOverlay();
    updatePauseButtonLabel();
    lastFrameTime = performance.now();
  }
}

async function shareResult() {
  const text = `Jugué Tetris Peatonal ☕
Puntaje: ${score}
Nivel: ${level}
Ranking global del reto actual
¿Podés superarlo?`;

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      copyTextFallback(text);
    }
    showToast("Resultado copiado al portapapeles.");
  } catch (error) {
    copyTextFallback(text);
    showToast("Resultado copiado al portapapeles.");
  }
}

function copyTextFallback(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-999px";
  document.body.append(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
}

function downloadResultCard() {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d");
  const today = new Date();

  const background = context.createLinearGradient(0, 0, 1080, 1350);
  background.addColorStop(0, "#fff6e8");
  background.addColorStop(0.55, "#efd6ad");
  background.addColorStop(1, "#b87535");
  context.fillStyle = background;
  context.fillRect(0, 0, 1080, 1350);

  context.fillStyle = "rgba(33, 22, 18, 0.09)";
  for (let i = 0; i < 18; i += 1) {
    const x = 70 + ((i * 149) % 920);
    const y = 80 + ((i * 211) % 1160);
    context.beginPath();
    context.ellipse(x, y, 20, 42, -0.58, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "rgba(255, 250, 241, 0.86)";
  roundedRect(context, 70, 70, 940, 1210, 34);
  context.fill();

  context.fillStyle = "#70452f";
  context.font = "800 34px Arial, sans-serif";
  context.fillText(GAME_CONFIG.brandName.toUpperCase(), 120, 165);

  context.fillStyle = "#211612";
  context.font = "900 92px Arial, sans-serif";
  wrapCanvasText(context, GAME_CONFIG.gameTitle, 120, 280, 840, 96);

  context.fillStyle = "#725f53";
  context.font = "500 34px Arial, sans-serif";
  context.fillText(formatDate(today.toISOString()), 120, 400);

  drawCardStat(context, "Jugador", playerName, 120, 500);
  drawCardStat(context, "Puntaje", formatNumber(score), 120, 675);
  drawCardStat(context, "Nivel", formatNumber(level), 120, 850);
  drawCardStat(context, "Líneas", formatNumber(completedLines), 560, 850);

  context.fillStyle = "#211612";
  context.font = "900 50px Arial, sans-serif";
  context.fillText("¿Podés superarlo?", 120, 1100);

  context.fillStyle = "#70452f";
  context.font = "700 28px Arial, sans-serif";
  context.fillText("Ranking global del reto actual", 120, 1160);

  const link = document.createElement("a");
  link.download = `tetris-peatonal-${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  showToast("Tarjeta descargada.");
}

function drawCardStat(context, label, value, x, y) {
  context.fillStyle = "#725f53";
  context.font = "800 30px Arial, sans-serif";
  context.fillText(label.toUpperCase(), x, y);
  context.fillStyle = "#211612";
  context.font = "900 72px Arial, sans-serif";
  context.fillText(String(value), x, y + 84);
}

function wrapCanvasText(context, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let currentY = y;
  words.forEach((word, index) => {
    const testLine = `${line}${word} `;
    if (context.measureText(testLine).width > maxWidth && line) {
      context.fillText(line.trim(), x, currentY);
      line = `${word} `;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
    if (index === words.length - 1) {
      context.fillText(line.trim(), x, currentY);
    }
  });
}

function sanitizePlayerName(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N} ._' -]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 18);
}

function getLeaderboardLimit() {
  const limit = Number(GAME_CONFIG.maxLeaderboardItems);
  if (!Number.isFinite(limit) || limit <= 0) return 10;
  return Math.min(10, Math.floor(limit));
}

function formatNumber(value) {
  return new Intl.NumberFormat("es-UY").format(value);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("es-UY", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date);
}

function showToast(message) {
  clearTimeout(toastTimer);
  dom.toast.textContent = message;
  dom.toast.classList.remove("hidden");
  toastTimer = window.setTimeout(() => {
    dom.toast.classList.add("hidden");
  }, 2800);
}
