/**
 * 殘月江湖 - 成語副本闖關戰鬥引擎
 * 遵照規範：不使用 innerHTML、eval()、document.write()，嚴格使用 DOM API。
 */

const IDIOMS_LIBRARY = [
  { word: "亢龍有悔", desc: "至陽掌風，威力驚人" },
  { word: "風馳電掣", desc: "身法如電，連綿疾攻" },
  { word: "氣貫長虹", desc: "浩瀚內力，無堅不摧" },
  { word: "落葉知秋", desc: "察覺破綻，精準反制" },
  { word: "破釜沉舟", desc: "置之死地，絕境暴擊" },
  { word: "四海為家", desc: "悠遊江湖，從容化勁" },
  { word: "百步穿楊", desc: "氣勁聚頂，箭無虛發" },
  { word: "金石為開", desc: "精誠所至，破其罡氣" },
  { word: "萬馬奔騰", desc: "如浪潮湧，震撼敵陣" },
  { word: "乘風破浪", desc: "順勢而為，劍氣連綿" },
  { word: "天外有天", desc: "玄妙心法，反制敵招" },
  { word: "水落石出", desc: "看穿虛實，重挫要害" },
  { word: "行雲流水", desc: "招式渾然天成無窒礙" },
  { word: "柳暗花明", desc: "險處逢生，回氣破圍" },
  { word: "隻手遮天", desc: "掌力霸道，封堵攻勢" },
  { word: "一針見血", desc: "直取罩門，穿透護甲" },
  { word: "如雷貫耳", desc: "獅子吼音，震盪敵魄" },
  { word: "星火燎原", desc: "微小劍芒，化作火海" },
  { word: "勢如破竹", desc: "氣魄如虹，招招克敵" },
  { word: "孤掌難鳴", desc: "借力打力，卸除凶險" },
  { word: "暴雨梨花", desc: "唐門絕技，千機破甲", isSpecial: true }
];

const FILLER_CHARS = "龍虎刀劍風雲月火木水土雷乾坤天地日月星辰神魔無極乾坤正氣浩然靈霄傲骨縱橫萬劫逍遙寒冰烈炎疾光虛空無常飄渺";

const DUNGEON_STAGES = [
  { level: 1, name: "巡山暗哨", hp: 120, title: "血影堂雜兵", image: "assets/scenes/start.jpg" },
  { level: 2, name: "巡邏隊長", hp: 160, title: "血影堂精銳", image: "assets/scenes/statue_stealth.jpg" },
  { level: 3, name: "雙鉤伏擊者", hp: 200, title: "暗器高手", image: "assets/scenes/roof_ambush.jpg" },
  { level: 4, name: "黑市刺客", hp: 240, title: "無影索命", image: "assets/scenes/statue_stealth.jpg" },
  { level: 5, name: "【小王】鐵面修羅", hp: 420, title: "血影堂副堂主", isBoss: true, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 6, name: "洛陽地痞頭目", hp: 280, title: "市井惡霸", image: "assets/scenes/luoyang_tavern.jpg" },
  { level: 7, name: "血影護法先鋒", hp: 320, title: "嗜血煞星", image: "assets/scenes/roof_ambush.jpg" },
  { level: 8, name: "幽冥毒使", hp: 360, title: "五毒掌傳人", image: "assets/scenes/bamboo_duel.jpg" },
  { level: 9, name: "冷面殺手魁首", hp: 400, title: "奪命修羅", image: "assets/scenes/statue_stealth.jpg" },
  { level: 10, name: "【章節Boss】血月魔尊", hp: 650, title: "血影堂大護法", isBoss: true, isFinal: true, image: "assets/scenes/jianghu_dawn.jpg" }
];

let currentStageIndex = 0;
let playerMaxHp = 100;
let playerHp = 100;
let playerCorruption = 0;
let playerAtkBonus = 0;
let playerCombo = 0;
let maxCombo = 0;
let playerInventory = ["金創藥"];
let enemyMaxHp = 120;
let enemyHp = 120;
let timeRemaining = 180;
let timerInterval = null;
let gridChars = [];
let selectedIndices = [];

const elStageTitle = document.getElementById("dungeon-stage-title");
const elBattleTimer = document.getElementById("battle-timer");
const elProgressBar = document.getElementById("dungeon-progress-bar");
const elPlayerHpText = document.getElementById("player-hp-text");
const elPlayerHpBar = document.getElementById("player-hp-bar");
const elCorruptVal = document.getElementById("corrupt-val");
const elCorruptFill = document.getElementById("corrupt-fill");
const elEnemyName = document.getElementById("enemy-name");
const elEnemyStatus = document.getElementById("enemy-status");
const elEnemyHpText = document.getElementById("enemy-hp-text");
const elEnemyHpBar = document.getElementById("enemy-hp-bar");
const elComboBadge = document.getElementById("combo-badge");
const elSceneImage = document.getElementById("scene-image");
const elPlaceholder = document.getElementById("image-placeholder");
const elSelectedChars = document.getElementById("selected-chars-display");
const elBtnClear = document.getElementById("btn-clear-selection");
const elActionLog = document.getElementById("action-log");
const elMatrixGrid = document.getElementById("matrix-grid");
const elGameWrapper = document.getElementById("game-wrapper");
const elModalOverlay = document.getElementById("modal-overlay");
const elModalTitle = document.getElementById("modal-title");
const elModalDesc = document.getElementById("modal-desc");
const elModalOptions = document.getElementById("modal-options");

function clearElement(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

function initGame() {
  elBtnClear.addEventListener("click", clearSelection);
  startDungeon();
}

function startDungeon() {
  currentStageIndex = 0;
  playerMaxHp = 100;
  playerHp = 100;
  playerCorruption = 0;
  playerAtkBonus = 0;
  playerCombo = 0;
  maxCombo = 0;
  playerInventory = ["金創藥"];
  loadStage(currentStageIndex);
}

function loadStage(stageIndex) {
  if (stageIndex >= DUNGEON_STAGES.length) {
    showVictoryScreen();
    return;
  }
  const stageData = DUNGEON_STAGES[stageIndex];
  enemyMaxHp = stageData.hp;
  enemyHp = stageData.hp;
  timeRemaining = 180;
  elStageTitle.textContent = "第 " + stageData.level + " / 10 關：" + stageData.name;
  elEnemyName.textContent = stageData.name;
  elEnemyStatus.textContent = stageData.title;
  elProgressBar.style.width = ((stageIndex + 1) / DUNGEON_STAGES.length * 100) + "%";
  updateSceneVisual(stageData.image, stageData.name);
  updateStatusUI();
  clearSelection();
  logAction(stageData.isFinal ? "【決戰時刻】大護法「" + stageData.name + "」現身！" : (stageData.isBoss ? "【強敵現身】遇到「" + stageData.name + "」！" : "第 " + stageData.level + " 關開始！尋找成語！"));
  generateMatrix();
  startTimer();
}

function startTimer() {
  if (timerInterval) clearInterval(timerInterval);
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    timeRemaining--;
    updateTimerDisplay();
    if (timeRemaining <= 0) handleTimeoutPenalty();
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerDisplay() {
  const m = Math.floor(timeRemaining / 60);
  const s = timeRemaining % 60;
  elBattleTimer.textContent = "剩餘時間：" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  timeRemaining <= 30 ? elBattleTimer.classList.add("danger") : elBattleTimer.classList.remove("danger");
}

function handleTimeoutPenalty() {
  logAction("【倒數超時】內力損耗，氣血大損！");
  applyDamageToPlayer(30);
  playerCorruption = Math.min(100, playerCorruption + 25);
  updateStatusUI();
  if (playerHp <= 0) handleGameOver();
  else {
    timeRemaining = 60;
    startTimer();
  }
}

function updateStatusUI() {
  const pPct = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
  elPlayerHpBar.style.width = pPct + "%";
  elPlayerHpText.textContent = Math.max(0, playerHp) + " / " + playerMaxHp;
  elCorruptFill.style.width = playerCorruption + "%";
  elCorruptVal.textContent = playerCorruption + "%";
  const ePct = Math.max(0, Math.min(100, (enemyHp / enemyMaxHp) * 100));
  elEnemyHpBar.style.width = ePct + "%";
  elEnemyHpText.textContent = Math.max(0, enemyHp) + " / " + enemyMaxHp;
  playerCombo > 1 ? (elComboBadge.textContent = playerCombo + " 連擊", elComboBadge.classList.remove("hidden")) : elComboBadge.classList.add("hidden");
  playerCorruption >= 80 ? elGameWrapper.classList.add("distorted") : elGameWrapper.classList.remove("distorted");
}

function updateSceneVisual(imgPath, stageName) {
  elSceneImage.classList.add("hidden");
  elPlaceholder.classList.remove("hidden");
  elPlaceholder.textContent = "【墨韻凝息・" + stageName + "】";
  const testImg = new Image();
  testImg.onload = () => { elSceneImage.src = imgPath; elSceneImage.classList.remove("hidden"); elPlaceholder.classList.add("hidden"); };
  testImg.src = imgPath;
}

function generateMatrix() {
  clearElement(elMatrixGrid);
  gridChars = new Array(40).fill("");
  selectedIndices = [];
  const pool = [...IDIOMS_LIBRARY].filter(item => !item.isSpecial);
  shuffleArray(pool);
  const selected = pool.slice(0, 4);
  if (currentStageIndex === 4 && playerInventory.includes("暴雨梨花針")) {
    selected[0] = IDIOMS_LIBRARY.find(i => i.word === "暴雨梨花");
  }
  selected.forEach(idiom => {
    const chars = idiom.word.split("");
    let slots = [];
    for(let i=0; i<40; i++) if(gridChars[i] === "") slots.push(i);
    shuffleArray(slots);
    chars.forEach((c, idx) => { gridChars[slots[idx]] = c; });
  });
  for (let i = 0; i < 40; i++) {
    if (gridChars[i] === "") gridChars[i] = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
    const btn = document.createElement("button");
    btn.className = "char-btn";
    btn.textContent = gridChars[i];
    btn.addEventListener("click", () => onCharClick(i, btn));
    elMatrixGrid.appendChild(btn);
  }
}

function onCharClick(index, btnEl) {
  if (elMatrixGrid.classList.contains("sealed")) return;
  const pos = selectedIndices.indexOf(index);
  if (pos !== -1) { selectedIndices.splice(pos, 1); btnEl.classList.remove("selected"); }
  else if (selectedIndices.length < 4) { selectedIndices.push(index); btnEl.classList.add("selected"); }
  renderSelectedText();
  if (selectedIndices.length === 4) verifySelection();
}

function renderSelectedText() {
  const txt = selectedIndices.map(i => gridChars[i]).join("");
  elSelectedChars.textContent = selectedIndices.length === 0 ? "（點擊下方 8×5 方陣選取四字成語出招）" : txt;
  selectedIndices.length > 0 ? elBtnClear.classList.remove("hidden") : elBtnClear.classList.add("hidden");
}

function clearSelection() {
  const btns = elMatrixGrid.querySelectorAll(".char-btn");
  selectedIndices.forEach(idx => btns[idx].classList.remove("selected"));
  selectedIndices = [];
  renderSelectedText();
}

function verifySelection() {
  const word = selectedIndices.map(i => gridChars[i]).join("");
  const matched = IDIOMS_LIBRARY.find(item => item.word === word);
  if (matched) {
    playerCombo++;
    maxCombo = Math.max(maxCombo, playerCombo);
    let dmg = Math.round((40 + playerAtkBonus) * (1 + playerCombo * 0.15));
    if (matched.isSpecial) dmg *= 3;
    enemyHp -= dmg;
    selectedIndices.forEach(idx => {
      const btn = elMatrixGrid.children[idx];
      const nextC = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
      gridChars[idx] = nextC;
      btn.textContent = nextC;
      btn.classList.remove("selected");
    });
    selectedIndices = [];
    renderSelectedText();
    logAction("施展「" + matched.word + "」！造成 " + dmg + " 點傷害！");
    updateStatusUI();
    if (enemyHp <= 0) handleStageClear();
  } else {
    playerCombo = 0;
    applyDamageToPlayer(10);
    playerCorruption = Math.min(100, playerCorruption + 10);
    logAction("「" + word + "」無效！內息紊亂加深！");
    clearSelection();
    if (playerCorruption >= 100) triggerSealedState();
    else updateStatusUI();
  }
}

function triggerSealedState() {
  elMatrixGrid.classList.add("sealed");
  logAction("【走火入魔】封穴 3 秒！");
  setTimeout(() => {
    playerCorruption = 30;
    elMatrixGrid.classList.remove("sealed");
    updateStatusUI();
  }, 3000);
}

function applyDamageToPlayer(dmg) {
  playerHp -= dmg;
  if (playerHp <= 0) handleGameOver();
  updateStatusUI();
}

function handleStageClear() {
  stopTimer();
  DUNGEON_STAGES[currentStageIndex].isFinal ? showVictoryScreen() : openStoryModalForStage(currentStageIndex + 1);
}

function openStoryModalForStage(nextIdx) {
  elModalOverlay.classList.remove("hidden");
  clearElement(elModalOptions);
  elModalTitle.textContent = "戰鬥結算";
  elModalDesc.textContent = "請選擇後續行動：";
  addModalOption("繼續挺進", () => {
    elModalOverlay.classList.add("hidden");
    currentStageIndex++;
    loadStage(currentStageIndex);
  });
}

function addModalOption(text, cb) {
  const card = document.createElement("div");
  card.className = "reward-card";
  card.textContent = text;
  card.addEventListener("click", cb);
  elModalOptions.appendChild(card);
}

function showVictoryScreen() {
  stopTimer();
  elModalOverlay.classList.remove("hidden");
  elModalTitle.textContent = "【勝利】";
  elModalDesc.textContent = "你成功擊敗所有強敵，名震江湖！";
  addModalOption("重新開始", () => { elModalOverlay.classList.add("hidden"); startDungeon(); });
}

function handleGameOver() {
  stopTimer();
  elModalOverlay.classList.remove("hidden");
  elModalTitle.textContent = "【氣絕身亡】";
  elModalDesc.textContent = "江湖路斷，你倒下了。";
  addModalOption("再次嘗試", () => { elModalOverlay.classList.add("hidden"); startDungeon(); });
}

function logAction(msg) { elActionLog.textContent = msg; }
function shuffleArray(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } }

document.addEventListener("DOMContentLoaded", initGame);