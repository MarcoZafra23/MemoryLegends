const WORD_POOL = [
  "amber",
  "atlas",
  "breeze",
  "canyon",
  "cipher",
  "comet",
  "dapple",
  "ember",
  "fable",
  "flint",
  "forest",
  "glimmer",
  "harbor",
  "horizon",
  "lantern",
  "lattice",
  "lilac",
  "marble",
  "meteor",
  "meadow",
  "mirror",
  "nebula",
  "nectar",
  "onyx",
  "orchid",
  "paper",
  "pebble",
  "prairie",
  "quartz",
  "raven",
  "river",
  "saffron",
  "silk",
  "signal",
  "spark",
  "spruce",
  "thunder",
  "tiger",
  "velvet",
  "violet",
  "walnut",
  "willow",
  "zephyr",
  "anchor",
  "basil",
  "castle",
  "clover",
  "copper",
  "coral",
  "diamond",
  "drift",
  "engine",
  "feather",
  "frost",
  "ginger",
  "granite",
  "grove",
  "harvest",
  "island",
  "jasmine",
  "lagoon",
  "lemon",
  "library",
  "maple",
  "mosaic",
  "mountain",
  "north",
  "obsidian",
  "opal",
  "orbit",
  "pepper",
  "pioneer",
  "planet",
  "plume",
  "pocket",
  "praxis",
  "pulse",
  "rainbow",
  "ripple",
  "rocket",
  "sable",
  "shadow",
  "sherbet",
  "signal",
  "skyline",
  "smoke",
  "stone",
  "summer",
  "swallow",
  "tangent",
  "thicket",
  "topaz",
  "trail",
  "trumpet",
  "turquoise",
  "umber",
  "valley",
  "voyage",
  "whisper",
  "winter",
  "woodland",
  "yarrow",
  "zenith"
];

const wordCountSelect = document.getElementById("wordCount");
const studySecondsSelect = document.getElementById("studySeconds");
const startButton = document.getElementById("startButton");
const retryButton = document.getElementById("retryButton");
const submitButton = document.getElementById("submitButton");
const wordStack = document.getElementById("wordStack");
const activeWord = document.getElementById("activeWord");
const stackCount = document.getElementById("stackCount");
const recallGrid = document.getElementById("recallGrid");
const studyProgress = document.getElementById("studyProgress");
const phaseLabel = document.getElementById("phaseLabel");
const phaseTitle = document.getElementById("phaseTitle");
const timerValue = document.getElementById("timerValue");
const studyView = document.getElementById("studyView");
const recallView = document.getElementById("recallView");
const resultsView = document.getElementById("resultsView");
const correctCount = document.getElementById("correctCount");
const missedCount = document.getElementById("missedCount");
const accuracyValue = document.getElementById("accuracyValue");
const bestScoreValue = document.getElementById("bestScoreValue");
const resultsList = document.getElementById("resultsList");
const themeButtons = Array.from(document.querySelectorAll(".theme-button"));

const STORAGE_KEYS = {
  theme: "memory-legends-theme",
  bestScores: "memory-legends-best-scores"
};

let currentWords = [];
let currentIndex = 0;
let currentTimer = null;
let activeTheme = localStorage.getItem(STORAGE_KEYS.theme) || "system";
let gameState = "idle";
let recallInputs = [];

function shuffle(values) {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function pickWords(count) {
  return shuffle(WORD_POOL).slice(0, count);
}

function setView(viewName) {
  studyView.classList.toggle("active", viewName === "study");
  recallView.classList.toggle("active", viewName === "recall" || viewName === "results");
  resultsView.classList.toggle("active", viewName === "results");
}

function updateThemeButtons() {
  themeButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.theme === activeTheme);
  });
}

function applyTheme(theme) {
  activeTheme = theme;
  localStorage.setItem(STORAGE_KEYS.theme, theme);
  document.documentElement.removeAttribute("data-theme");

  if (theme === "light" || theme === "dark") {
    document.documentElement.dataset.theme = theme;
  }

  updateThemeButtons();
}

function getBestScores() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.bestScores) || "{}");
  } catch {
    return {};
  }
}

function saveBestScore(sessionKey, score) {
  const bestScores = getBestScores();
  const currentBest = bestScores[sessionKey] || 0;
  if (score > currentBest) {
    bestScores[sessionKey] = score;
    localStorage.setItem(STORAGE_KEYS.bestScores, JSON.stringify(bestScores));
  }
  return bestScores[sessionKey] || score;
}

function parseRecallInput(value) {
  return (value || "").trim().toLowerCase();
}

function renderStudyState() {
  const stackedWords = currentWords.slice(0, currentIndex);
  const currentWord = currentWords[currentIndex] || "";

  wordStack.innerHTML = stackedWords.length
    ? stackedWords
        .map((word, index) => `<div class="stack-item">${index + 1}. ${word}</div>`)
        .join("")
    : '<div class="stack-item">No words placed yet</div>';

  activeWord.textContent = currentWord || "Session complete";
  stackCount.textContent = `${stackedWords.length} placed`;
}

function createRecallGrid() {
  recallGrid.innerHTML = currentWords
    .map((word, index) => {
      const columnClass = index >= 10 ? "is-next-column" : "";
      return `
        <div class="recall-entry ${columnClass}" data-index="${index}">
          <div class="recall-index">${index + 1}</div>
          <input class="recall-input" id="recall-${index}" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" />
          <div class="recall-answer" id="answer-${index}"></div>
        </div>
      `;
    })
    .join("");

  recallInputs = currentWords.map((_, index) => document.getElementById(`recall-${index}`));
}

function focusRecallInput(index) {
  const input = recallInputs[index];
  if (input) {
    input.focus();
    input.select();
  }
}

function moveStudy(direction) {
  if (gameState !== "study") {
    return;
  }

  const nextIndex = currentIndex + direction;
  if (nextIndex < 0 || nextIndex >= currentWords.length) {
    return;
  }

  currentIndex = nextIndex;
  renderStudyState();
}

function setStatus(label, title) {
  phaseLabel.textContent = label;
  phaseTitle.textContent = title;
}

function stopTimer() {
  if (currentTimer) {
    window.clearInterval(currentTimer);
    currentTimer = null;
  }
}

function startStudyTimer(seconds) {
  let remaining = seconds;
  timerValue.textContent = `${remaining}s`;
  studyProgress.style.width = "100%";

  currentTimer = window.setInterval(() => {
    remaining -= 1;
    const ratio = Math.max(remaining / seconds, 0);
    timerValue.textContent = `${remaining}s`;
    studyProgress.style.width = `${ratio * 100}%`;

    if (remaining <= 0) {
      stopTimer();
      finishStudyPhase();
    }
  }, 1000);
}

function startSession() {
  stopTimer();
  resultsList.innerHTML = "";
  const wordCount = Number(wordCountSelect.value);
  const studySeconds = Number(studySecondsSelect.value);
  currentWords = pickWords(wordCount);
  currentIndex = 0;
  gameState = "study";
  createRecallGrid();
  renderStudyState();
  setView("study");
  setStatus("Study", "Memorize the words before the timer ends");
  startButton.textContent = "Restart session";
  timerValue.textContent = `${studySeconds}s`;
  startStudyTimer(studySeconds);
}

function finishStudyPhase() {
  gameState = "recall";
  setView("recall");
  setStatus("Recall", "Type the words you remember");
  timerValue.textContent = "Done";
  if (recallInputs.length > 0) {
    focusRecallInput(0);
  }
}

function showResults() {
  gameState = "results";
  setView("results");

  const correctWords = [];
  const missedWords = [];
  const extras = [];

  currentWords.forEach((word, index) => {
    const input = recallInputs[index];
    const answerNode = document.getElementById(`answer-${index}`);
    const row = input ? input.closest(".recall-entry") : null;
    const guessedWord = parseRecallInput(input ? input.value : "");
    const isCorrect = guessedWord === word;

    if (input) {
      input.disabled = true;
      input.classList.toggle("is-correct", isCorrect);
      input.classList.toggle("is-wrong", !isCorrect);
    }

    if (row) {
      row.classList.toggle("is-correct", isCorrect);
      row.classList.toggle("is-wrong", !isCorrect);
    }

    if (answerNode) {
      answerNode.textContent = word;
      answerNode.classList.add("is-visible");
    }

    if (isCorrect) {
      correctWords.push(word);
    } else {
      missedWords.push(word);
    }
  });

  recallInputs.forEach((input, index) => {
    const guessedWord = parseRecallInput(input ? input.value : "");
    if (guessedWord && guessedWord !== currentWords[index]) {
      extras.push(guessedWord);
    }
  });

  const accuracy = currentWords.length ? Math.round((correctWords.length / currentWords.length) * 100) : 0;
  const sessionKey = `${currentWords.length}-${studySecondsSelect.value}`;
  const bestScore = saveBestScore(sessionKey, correctWords.length);

  correctCount.textContent = String(correctWords.length);
  missedCount.textContent = String(missedWords.length);
  accuracyValue.textContent = `${accuracy}%`;
  bestScoreValue.textContent = String(bestScore);
  timerValue.textContent = `${correctWords.length}/${currentWords.length}`;
  setStatus("Results", "Review your score and try again");

  resultsList.innerHTML = currentWords
    .map((word, index) => {
      const inputValue = parseRecallInput(recallInputs[index] ? recallInputs[index].value : "");
      const statusClass = inputValue === word ? "correct" : "wrong";
      return `<span class="${statusClass}">${index + 1}. ${inputValue || "(blank)"}</span> <mark>${word}</mark>`;
    })
    .join("<br />");
}

function handleSubmit() {
  if (gameState !== "recall") {
    return;
  }
  stopTimer();
  showResults();
}

function handleThemeClick(event) {
  const theme = event.currentTarget.dataset.theme;
  applyTheme(theme);
}

function initTheme() {
  applyTheme(activeTheme);
}

startButton.addEventListener("click", startSession);
retryButton.addEventListener("click", startSession);
submitButton.addEventListener("click", handleSubmit);
themeButtons.forEach((button) => button.addEventListener("click", handleThemeClick));
document.addEventListener("keydown", (event) => {
  if (gameState === "study" && !event.metaKey && !event.ctrlKey && !event.altKey) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      moveStudy(1);
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveStudy(-1);
      return;
    }
  }

  if (gameState === "recall" && event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    handleSubmit();
  }
});

initTheme();
setStatus("Ready", "Pick your settings and begin");
setView("study");
wordStack.innerHTML = '<div class="stack-item">Press start to generate a session</div>';
activeWord.textContent = "Press start to begin";
stackCount.textContent = "0 placed";
timerValue.textContent = "--";
bestScoreValue.textContent = String(getBestScores()[`10-30`] || 0);
