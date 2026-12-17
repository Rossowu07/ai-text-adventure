const ELEMENT_META = {
  water: { label: "水", climate: "行雲流水", icon: "💧", desc: "水屬性成語威能提升 50%" },
  fire: { label: "火", climate: "烈火燎原", icon: "🔥", desc: "火屬性成語威能提升 50%" },
  wood: { label: "木", climate: "生機盎然", icon: "🌿", desc: "木屬性成語威能提升 50%" },
  metal: { label: "金", climate: "劍氣凌霄", icon: "⚔️", desc: "金屬性成語威能提升 50%" },
  earth: { label: "土", climate: "穩如泰山", icon: "⛰️", desc: "土屬性成語威能提升 50%" }
};

const ALL_IDIOMS = [
  // 水
  { word: "行雲流水", element: "water" },
  { word: "水落石出", element: "water" },
  { word: "滴水穿石", element: "water" },
  { word: "如魚得水", element: "water" },
  { word: "海闊天空", element: "water" },
  { word: "波瀾壯闊", element: "water" },
  { word: "驚濤駭浪", element: "water" },
  { word: "順水推舟", element: "water" },
  // 火
  { word: "如火如荼", element: "fire" },
  { word: "星火燎原", element: "fire" },
  { word: "浴火重生", element: "fire" },
  { word: "爐火純青", element: "fire" },
  { word: "電光火石", element: "fire" },
  { word: "烽火連天", element: "fire" },
  { word: "赴湯蹈火", element: "fire" },
  { word: "燈火輝煌", element: "fire" },
  // 木
  { word: "生機勃勃", element: "wood" },
  { word: "枯木逢春", element: "wood" },
  { word: "移花接木", element: "wood" },
  { word: "鐵樹開花", element: "wood" },
  { word: "萬象更新", element: "wood" },
  { word: "百年樹人", element: "wood" },
  { word: "勢如破竹", element: "wood" },
  { word: "柳暗花明", element: "wood" },
  // 金
  { word: "金石為開", element: "metal" },
  { word: "鐵血丹心", element: "metal" },
  { word: "刀光劍影", element: "metal" },
  { word: "銅牆鐵壁", element: "metal" },
  { word: "百鍊成鋼", element: "metal" },
  { word: "披荊斬棘", element: "metal" },
  { word: "銳不可當", element: "metal" },
  { word: "劍拔弩張", element: "metal" },
  // 土
  { word: "厚德載物", element: "earth" },
  { word: "天崩地裂", element: "earth" },
  { word: "穩如泰山", element: "earth" },
  { word: "頂天立地", element: "earth" },
  { word: "飛沙走石", element: "earth" },
  { word: "腳踏實地", element: "earth" },
  { word: "不動如山", element: "earth" },
  { word: "千鈞一髮", element: "earth" }
];

const EXTRA_GENERAL_IDIOMS = [
  { word: "臥虎藏龍", element: "wood" },
  { word: "風起雲湧", element: "water" },
  { word: "氣吞山河", element: "earth" },
  { word: "義薄雲天", element: "metal" },
  { word: "乘風破浪", element: "water" },
  { word: "百步穿楊", element: "metal" },
  { word: "深藏不露", element: "earth" },
  { word: "逢凶化吉", element: "wood" },
  { word: "力挽狂瀾", element: "water" },
  { word: "一舉成名", element: "fire" },
  { word: "一劍封喉", element: "metal" },
  { word: "勢均力敵", element: "earth" }
];

const GENERAL_IDIOMS_MAP = new Map();
ALL_IDIOMS.forEach(item => GENERAL_IDIOMS_MAP.set(item.word, item.element));
EXTRA_GENERAL_IDIOMS.forEach(item => GENERAL_IDIOMS_MAP.set(item.word, item.element));

const FILLER_CHARS = [
  "劍", "刀", "風", "雲", "雨", "雪", "山", "河", "月", "星",
  "心", "氣", "內", "力", "影", "魂", "竹", "林", "廟", "夜",
  "龍", "虎", "義", "俠", "道", "天", "地", "玄", "黃", "霜",
  "霧", "煙", "破", "斬", "守", "靜", "動", "明", "暗", "火",
  "水", "木", "金", "土", "石", "血", "丹", "青", "殘", "墨"
];

const FALLBACK_STORY = {
  scenes: {
    start: {
      title: "01｜血影荒廟",
      text: "暴雨傾盆，你暫避於山道旁的破敗土地廟。火堆將熄之際，廟外傳來急促的馬蹄聲與刀劍出鞘的脆響。",
      image: "assets/scenes/start.jpg",
      choices: []
    },
    roof_ambush: {
      title: "02｜雨夜飛簷激戰",
      text: "你剛踏上青瓦，兩名血影堂殺手已揮舞雙鉤撲面而來！前方竹林便是突圍之路。",
      image: "assets/scenes/roof_ambush.jpg",
      choices: []
    },
    statue_stealth: {
      title: "03｜神像暗格與密道",
      text: "殺手們破門搜查卻未發現你的蹤跡。神像後方有一條直通後山竹林的狹窄密道。",
      image: "assets/scenes/statue_stealth.jpg",
      choices: []
    },
    bamboo_duel: {
      title: "04｜斷魂竹林・堂主攔路",
      text: "剛衝出荒廟，竹林深處卻立著一名手持玄鐵重刀的魁梧漢子——正是血影堂副堂主「鐵面修羅」。",
      image: "assets/scenes/bamboo_duel.jpg",
      choices: []
    },
    luoyang_tavern: {
      title: "05｜洛陽酒樓・江湖奇遇",
      text: "擺脫追兵後，你來到熱鬧的洛陽城。在一家古色古香的酒樓角落，幾名地痞惡霸正圍毆一名落魄的說書人。",
      image: "assets/scenes/luoyang_tavern.jpg",
      choices: []
    },
    jianghu_dawn: {
      title: "06｜拂曉官道・風雲再起",
      text: "雨過天青，晨霧漸散。你成功帶著《玄天劍譜》殘頁甩開追兵，踏上通往洛陽城的官道。",
      image: "assets/scenes/jianghu_dawn.jpg",
      choices: []
    },
    daily_patrol: {
      title: "江湖巡檢令：執行中",
      text: "六扇門頒布今日緝凶懸賞，方陣周遭似有殘墨迷局。速清陣中字盤，以證江湖威名。",
      image: "assets/scenes/start.jpg",
      choices: []
    }
  }
};

const DUNGEON_STAGES = [
  { stage: 1, name: "巡山暗哨", enemy: "血影堂小卒", title: "血影堂雜兵", element: "water", hp: 120, sceneKey: "start", gridSize: 4 },
  { stage: 2, name: "荒廟前庭", enemy: "夜行斥候", title: "血影堂探子", element: "wood", hp: 140, sceneKey: "start", gridSize: 4 },
  { stage: 3, name: "雨夜飛簷", enemy: "雙鉤殺手", title: "血影堂外門", element: "fire", hp: 155, sceneKey: "roof_ambush", gridSize: 4 },
  { stage: 4, name: "瓦脊截殺", enemy: "赤刃死士", title: "血影堂精銳", element: "metal", hp: 170, sceneKey: "roof_ambush", gridSize: 4 },
  { stage: 5, name: "竹林關口", enemy: "毒影偏將", title: "血影堂小頭目", element: "earth", hp: 230, sceneKey: "bamboo_duel", gridSize: 4 },
  { stage: 6, name: "神像暗格", enemy: "陰煞傀儡", title: "機關守衛", element: "water", hp: 185, sceneKey: "statue_stealth", gridSize: 4 },
  { stage: 7, name: "幽谷密道", enemy: "鬼面刺客", title: "血影堂暗衛", element: "wood", hp: 200, sceneKey: "statue_stealth", gridSize: 4 },
  { stage: 8, name: "翠影伏兵", enemy: "黑風槍手", title: "血影堂外堂", element: "fire", hp: 215, sceneKey: "bamboo_duel", gridSize: 4 },
  { stage: 9, name: "霜鋒試劍", enemy: "冷月刀客", title: "血影堂內門", element: "metal", hp: 230, sceneKey: "bamboo_duel", gridSize: 4 },
  { stage: 10, name: "斷魂竹林", enemy: "鐵面修羅", title: "血影堂副堂主", element: "earth", hp: 310, sceneKey: "bamboo_duel", gridSize: 4 },
  { stage: 11, name: "渡口迷霧", enemy: "寒江水鬼", title: "黑道散修", element: "water", hp: 245, sceneKey: "luoyang_tavern", gridSize: 4 },
  { stage: 12, name: "酒樓風波", enemy: "城西惡霸", title: "地痞頭目", element: "wood", hp: 260, sceneKey: "luoyang_tavern", gridSize: 4 },
  { stage: 13, name: "長街追影", enemy: "烈火邪僧", title: "邪派護法", element: "fire", hp: 275, sceneKey: "luoyang_tavern", gridSize: 4 },
  { stage: 14, name: "暗巷刀聲", enemy: "斷腸雙煞", title: "血影堂殺手", element: "metal", hp: 290, sceneKey: "roof_ambush", gridSize: 4 },
  { stage: 15, name: "酒肆伏魔", enemy: "千手毒叟", title: "黑市客卿", element: "earth", hp: 360, sceneKey: "luoyang_tavern", gridSize: 4 },
  { stage: 16, name: "寒夜觀星", enemy: "玄陰教徒", title: "密宗行者", element: "water", hp: 310, sceneKey: "statue_stealth", gridSize: 4 },
  { stage: 17, name: "古道攔截", enemy: "青冥劍使", title: "血影堂執事", element: "wood", hp: 325, sceneKey: "bamboo_duel", gridSize: 4 },
  { stage: 18, name: "烽火高臺", enemy: "炎陽拳師", title: "血影堂供奉", element: "fire", hp: 340, sceneKey: "roof_ambush", gridSize: 4 },
  { stage: 19, name: "銀鞍試鋒", enemy: "追命鐵騎", title: "血影堂親衛", element: "metal", hp: 355, sceneKey: "bamboo_duel", gridSize: 4 },
  { stage: 20, name: "洛陽夜宴", enemy: "鬼泣琴魔", title: "血影堂右使", element: "earth", hp: 420, sceneKey: "luoyang_tavern", gridSize: 4 },
  { stage: 21, name: "曉霧重重", enemy: "流雲劍客", title: "血影堂護法", element: "water", hp: 375, sceneKey: "jianghu_dawn", gridSize: 4 },
  { stage: 22, name: "官道伏殺", enemy: "枯藤老怪", title: "隱世魔修", element: "wood", hp: 390, sceneKey: "jianghu_dawn", gridSize: 4 },
  { stage: 23, name: "殘陽血色", enemy: "赤焰尊者", title: "血影堂左使", element: "fire", hp: 405, sceneKey: "jianghu_dawn", gridSize: 4 },
  { stage: 24, name: "晨光裂空", enemy: "紫電劍聖", title: "叛門長老", element: "metal", hp: 420, sceneKey: "jianghu_dawn", gridSize: 4 },
  { stage: 25, name: "拂曉終戰", enemy: "血影堂主・幽冥", title: "幕後元兇", element: "earth", hp: 520, sceneKey: "jianghu_dawn", gridSize: 4 }
];
const DEFAULT_SLOT_CHARS = ["虛", "位", "以", "待"];
const DEFAULT_TIME_SECONDS = 180;
const PATROL_STORAGE_KEY = "wuxia_daily_patrol_v1";

let storyData = FALLBACK_STORY;
let currentStageIndex = 0;
let gridChars = [];
let selectedIndices = [];
let currentTargetIdiom = ALL_IDIOMS[0];
let playerMaxHp = 100;
let playerHp = 100;
let playerMaxMana = 100;
let playerMana = 100;
let playerBonusDmg = 0;
let playerCombo = 0;
let maxCombo = 0;
let enemyMaxHp = 120;
let enemyHp = 120;
let isUltimateReady = false;
let timeLeft = DEFAULT_TIME_SECONDS;
let timerInterval = null;
let isStageEnded = false;
let isResolvingSelection = false;
let trailTimeoutId = null;
let resonanceTimeoutId = null;
let patrolCount = 0;

let elAlertOverlay;
let elStageTitle;
let elElementBadge;
let elBattleTimer;
let elPatrolBanner;
let elTrailBar;
let elTrailText;
let elProgressBar;
let elPlayerHpText;
let elPlayerHpBar;
let elCorruptVal;
let elCorruptFill;
let elComboBadge;
let elEnemyName;
let elEnemyHpText;
let elEnemyHpBar;
let elEnemyStatus;
let elSceneImage;
let elImagePlaceholder;
let elClimateIndicator;
let elClimateDesc;
let elSlotsWrapper;
let elResonanceTag;
let elBtnClear;
let elBtnMindEye;
let elBtnUltimate;
let elActionLog;
let elMatrixGrid;
let elModalOverlay;
let elModalTitle;
let elModalDesc;
let elModalOptions;

function initDomRefs() {
  elAlertOverlay = document.getElementById("alert-overlay");
  elStageTitle = document.getElementById("dungeon-stage-title");
  elElementBadge = document.getElementById("element-badge");
  elBattleTimer = document.getElementById("battle-timer");
  elPatrolBanner = document.getElementById("patrol-entry-banner");
  elTrailBar = document.getElementById("jianghu-trail-bar");
  elTrailText = document.getElementById("trail-text");
  elProgressBar = document.getElementById("dungeon-progress-bar");
  elPlayerHpText = document.getElementById("player-hp-text");
  elPlayerHpBar = document.getElementById("player-hp-bar");
  elCorruptVal = document.getElementById("corrupt-val");
  elCorruptFill = document.getElementById("corrupt-fill");
  elComboBadge = document.getElementById("combo-badge");
  elEnemyName = document.getElementById("enemy-name");
  elEnemyHpText = document.getElementById("enemy-hp-text");
  elEnemyHpBar = document.getElementById("enemy-hp-bar");
  elEnemyStatus = document.getElementById("enemy-status");
  elSceneImage = document.getElementById("scene-image");
  elImagePlaceholder = document.getElementById("image-placeholder");
  elClimateIndicator = document.getElementById("prompt-element-indicator");
  elClimateDesc = document.getElementById("climate-effect-desc");
  elSlotsWrapper = document.getElementById("selected-char-slots");
  elResonanceTag = document.getElementById("resonance-tag");
  elBtnClear = document.getElementById("btn-clear-selection");
  elBtnMindEye = document.getElementById("btn-mind-eye");
  elBtnUltimate = document.getElementById("btn-ultimate");
  elActionLog = document.getElementById("action-log");
  elMatrixGrid = document.getElementById("matrix-grid");
  elModalOverlay = document.getElementById("modal-overlay");
  elModalTitle = document.getElementById("modal-title");
  elModalDesc = document.getElementById("modal-desc");
  elModalOptions = document.getElementById("modal-options");
}

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function loadPatrolProgress() {
  try {
    const raw = localStorage.getItem(PATROL_STORAGE_KEY);
    if (!raw) return 0;
    const data = JSON.parse(raw);
    if (data && data.date === getTodayKey() && typeof data.count === "number") {
      return Math.min(3, Math.max(0, data.count));
    }
  } catch (e) {
    // 略過隱私模式讀寫限制
  }
  return 0;
}

function savePatrolProgress(count) {
  try {
    localStorage.setItem(
      PATROL_STORAGE_KEY,
      JSON.stringify({ date: getTodayKey(), count: count })
    );
  } catch (e) {
    // 略過隱私模式讀寫限制
  }
}

function updatePatrolBanner() {
  if (!elPatrolBanner) return;
  if (patrolCount >= 3) {
    elPatrolBanner.textContent = "【江湖巡檢令：已完成 (3/3)】";
  } else {
    elPatrolBanner.textContent = `【江湖巡檢令：待發 (${patrolCount}/3)】`;
  }
}

async function loadStoryData() {
  try {
    const resp = await fetch("data/story.json", { cache: "no-store" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    if (data && typeof data === "object" && data.scenes && typeof data.scenes === "object") {
      storyData = data;
    }
  } catch (e) {
    storyData = FALLBACK_STORY;
  }
}

function getSceneData(sceneKey) {
  const scenes = (storyData && storyData.scenes) || FALLBACK_STORY.scenes;
  return scenes[sceneKey] || scenes.start || FALLBACK_STORY.scenes.start;
}

function updateSceneImage(scene) {
  if (!elSceneImage || !elImagePlaceholder) return;
  const title = (scene && scene.title) ? scene.title : "江湖戰場";
  const imgPath = (scene && typeof scene.image === "string") ? scene.image.trim() : "";

  if (!imgPath) {
    elSceneImage.classList.add("hidden");
    elImagePlaceholder.classList.remove("hidden");
    elImagePlaceholder.textContent = `[ 戰場立繪：${title} ]`;
    return;
  }

  elImagePlaceholder.textContent = `[ 戰場立繪載入中：${title} ]`;

  if (elSceneImage.getAttribute("src") === imgPath && elSceneImage.complete && elSceneImage.naturalWidth > 0) {
    elSceneImage.classList.remove("hidden");
    elImagePlaceholder.classList.add("hidden");
    return;
  }

  elSceneImage.onload = () => {
    elSceneImage.classList.remove("hidden");
    elImagePlaceholder.classList.add("hidden");
  };
  elSceneImage.onerror = () => {
    elSceneImage.classList.add("hidden");
    elImagePlaceholder.classList.remove("hidden");
    elImagePlaceholder.textContent = `[ 戰場立繪暫缺：${title} ]`;
  };
  elSceneImage.setAttribute("alt", `${title} 戰鬥場景插圖`);
  elSceneImage.src = imgPath;
}
function setActionLog(message, cssClass) {
  if (!elActionLog) return;
  while (elActionLog.firstChild) {
    elActionLog.removeChild(elActionLog.firstChild);
  }
  const span = document.createElement("span");
  span.textContent = message;
  if (cssClass) span.className = cssClass;
  elActionLog.appendChild(span);
}

function showTrailMessage(message) {
  if (!elTrailBar || !elTrailText) return;
  elTrailText.textContent = message;
  elTrailBar.classList.remove("hidden");
  if (trailTimeoutId) clearTimeout(trailTimeoutId);
  trailTimeoutId = setTimeout(() => {
    elTrailBar.classList.add("hidden");
  }, 2800);
}

function showResonanceTag(text) {
  if (!elResonanceTag) return;
  elResonanceTag.textContent = text;
  elResonanceTag.classList.remove("hidden");
  if (resonanceTimeoutId) clearTimeout(resonanceTimeoutId);
  resonanceTimeoutId = setTimeout(() => {
    elResonanceTag.classList.add("hidden");
  }, 2200);
}

function flashOverlay(mode) {
  if (!elAlertOverlay) return;
  elAlertOverlay.classList.remove("hidden", "alert-red", "alert-blue");
  elAlertOverlay.classList.add(mode === "blue" ? "alert-blue" : "alert-red");
  setTimeout(() => {
    if (!shouldShowPersistentDanger()) {
      elAlertOverlay.classList.add("hidden");
      elAlertOverlay.classList.remove("alert-red", "alert-blue");
    }
  }, 700);
}

function shouldShowPersistentDanger() {
  return !isStageEnded && (playerHp <= 25 || timeLeft <= 30);
}

function syncDangerOverlay() {
  if (!elAlertOverlay) return;
  if (shouldShowPersistentDanger()) {
    elAlertOverlay.classList.remove("hidden", "alert-blue");
    elAlertOverlay.classList.add("alert-red");
  } else {
    elAlertOverlay.classList.remove("alert-red", "alert-blue");
    elAlertOverlay.classList.add("hidden");
  }
}

function formatTimer(sec) {
  const safe = Math.max(0, sec);
  const m = String(Math.floor(safe / 60)).padStart(2, "0");
  const s = String(safe % 60).padStart(2, "0");
  return `剩餘時間：${m}:${s}`;
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function startTimer() {
  stopTimer();
  if (elBattleTimer) elBattleTimer.textContent = formatTimer(timeLeft);
  timerInterval = setInterval(() => {
    if (isStageEnded) {
      stopTimer();
      return;
    }
    timeLeft = Math.max(0, timeLeft - 1);
    if (elBattleTimer) elBattleTimer.textContent = formatTimer(timeLeft);
    syncDangerOverlay();
    if (timeLeft === 0) {
      stopTimer();
      isStageEnded = true;
      showDefeatModal("時限已至，氣息渙散，遭敵軍包圍。");
    }
  }, 1000);
}

function updateElementVisuals(element) {
  const meta = ELEMENT_META[element] || ELEMENT_META.water;
  if (elElementBadge) {
    elElementBadge.textContent = meta.label;
    elElementBadge.className = `element-stone-badge ${element}`;
  }
  if (elClimateIndicator) {
    elClimateIndicator.className = `element-indicator ${element}`;
    const iconEl = elClimateIndicator.querySelector(".indicator-icon");
    const nameEl = elClimateIndicator.querySelector(".indicator-name");
    if (iconEl) iconEl.textContent = meta.icon;
    if (nameEl) nameEl.textContent = `天候氣勁：${meta.label} (${meta.climate})`;
  }
  if (elClimateDesc) {
    elClimateDesc.textContent = meta.desc;
  }
  if (elSlotsWrapper) {
    elSlotsWrapper.classList.remove("metal", "wood", "water", "fire", "earth");
    elSlotsWrapper.classList.add(element);
  }
}

function updateStatusUI() {
  const stage = DUNGEON_STAGES[currentStageIndex] || DUNGEON_STAGES[0];
  const progressPct = Math.round(((currentStageIndex + 1) / DUNGEON_STAGES.length) * 100);
  if (elProgressBar) elProgressBar.style.width = `${progressPct}%`;
  if (elPlayerHpText) elPlayerHpText.textContent = `${playerHp} / ${playerMaxHp}`;
  if (elPlayerHpBar) elPlayerHpBar.style.width = `${Math.max(0, Math.round((playerHp / playerMaxHp) * 100))}%`;
  if (elCorruptVal) elCorruptVal.textContent = `${playerMana}%`;
  if (elCorruptFill) elCorruptFill.style.width = `${Math.max(0, Math.min(100, playerMana))}%`;
  if (elEnemyName) elEnemyName.textContent = stage.enemy;
  if (elEnemyHpText) elEnemyHpText.textContent = `${enemyHp} / ${enemyMaxHp}`;
  if (elEnemyHpBar) elEnemyHpBar.style.width = `${Math.max(0, Math.round((enemyHp / enemyMaxHp) * 100))}%`;
  if (elEnemyStatus) elEnemyStatus.textContent = stage.title;

  if (elComboBadge) {
    if (playerCombo >= 2) {
      elComboBadge.textContent = `${playerCombo} 連擊`;
      elComboBadge.classList.remove("hidden");
    } else {
      elComboBadge.classList.add("hidden");
    }
  }
  syncDangerOverlay();
}
function shuffleMatrixWithGuarantee(gridSize, element) {
  const totalTiles = gridSize * gridSize;
  const candidates = ALL_IDIOMS.filter(item => item.element === element);
  const pool = candidates.length > 0 ? candidates : ALL_IDIOMS;
  const targetIdiomObj = pool[Math.floor(Math.random() * pool.length)];
  currentTargetIdiom = targetIdiomObj;

  const tiles = targetIdiomObj.word.split("");
  while (tiles.length < totalTiles) {
    const randomFiller = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
    tiles.push(randomFiller);
  }

  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  return tiles.map((char, index) => ({
    id: index,
    char: char,
    selected: false
  }));
}

function renderGridBoard(boardData) {
  gridChars = boardData;
  if (!elMatrixGrid) return;

  while (elMatrixGrid.firstChild) {
    elMatrixGrid.removeChild(elMatrixGrid.firstChild);
  }

  const cols = Math.max(1, Math.round(Math.sqrt(boardData.length)));
  elMatrixGrid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;

  boardData.forEach((tile, index) => {
    const tileDiv = document.createElement("div");
    tileDiv.className = "matrix-tile";
    if (tile.selected) {
      tileDiv.classList.add("selected");
    }
    tileDiv.textContent = tile.char;
    tileDiv.dataset.id = String(index);
    tileDiv.setAttribute("role", "button");
    tileDiv.setAttribute("tabindex", "0");

    tileDiv.addEventListener("click", () => {
      handleCharClick(index, tileDiv);
    });
    tileDiv.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleCharClick(index, tileDiv);
      }
    });

    elMatrixGrid.appendChild(tileDiv);
  });
}

function updateSlotsDisplay() {
  if (!elSlotsWrapper) return;
  const slotBoxes = elSlotsWrapper.querySelectorAll(".slot-box");
  slotBoxes.forEach((box, i) => {
    if (i < selectedIndices.length) {
      box.textContent = selectedIndices[i].char;
      box.classList.add("filled");
    } else {
      box.textContent = DEFAULT_SLOT_CHARS[i] || "";
      box.classList.remove("filled");
    }
  });
}

function handleCharClick(idx, btnElement) {
  if (isStageEnded || isResolvingSelection) return;
  const tile = gridChars[idx];
  if (!tile || tile.selected) return;
  if (selectedIndices.length >= 4) return;

  tile.selected = true;
  if (btnElement) {
    btnElement.classList.add("selected");
    btnElement.style.borderColor = "";
    btnElement.style.boxShadow = "";
  }

  selectedIndices.push({ index: idx, char: tile.char });
  updateSlotsDisplay();

  if (selectedIndices.length === 4) {
    isResolvingSelection = true;
    if (elMatrixGrid) elMatrixGrid.style.pointerEvents = "none";
    if (elSlotsWrapper) elSlotsWrapper.classList.add("pulse-complete");

    setTimeout(() => {
      if (elSlotsWrapper) elSlotsWrapper.classList.remove("pulse-complete");
      verifySelection();
      if (elMatrixGrid) elMatrixGrid.style.pointerEvents = "auto";
      isResolvingSelection = false;
    }, 180);
  }
}

function revertCharSelection(slotIndex) {
  if (isStageEnded || isResolvingSelection) return;
  if (slotIndex < 0 || slotIndex >= selectedIndices.length) return;

  const removed = selectedIndices.splice(slotIndex, 1)[0];
  const originalTile = gridChars[removed.index];
  if (originalTile) {
    originalTile.selected = false;
  }

  renderGridBoard(gridChars);
  updateSlotsDisplay();
}

function clearSelection() {
  if (isResolvingSelection) return;
  selectedIndices.forEach(item => {
    const originalTile = gridChars[item.index];
    if (originalTile) {
      originalTile.selected = false;
    }
  });
  selectedIndices = [];
  renderGridBoard(gridChars);
  updateSlotsDisplay();
}
function applyDamageToPlayer(amount) {
  playerHp = Math.max(0, playerHp - amount);
  flashOverlay("red");
}

function verifySelection() {
  const formedWord = selectedIndices.map(item => item.char).join("");
  const matchedElement = GENERAL_IDIOMS_MAP.get(formedWord);
  const currentStage = DUNGEON_STAGES[currentStageIndex] || DUNGEON_STAGES[0];
  const meta = ELEMENT_META[currentStage.element] || ELEMENT_META.water;

  let damage = 0;
  let logMsg = "";
  let logClass = "";

  if (matchedElement) {
    damage = 55 + playerBonusDmg;
    playerCombo += 1;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    damage += Math.min(playerCombo - 1, 5) * 5;

    let resonant = false;
    if (matchedElement === currentStage.element) {
      damage = Math.floor(damage * 1.5);
      resonant = true;
      showResonanceTag(`[${meta.label}氣共鳴 +50%]`);
    }

    let ultUsed = false;
    if (isUltimateReady) {
      damage *= 2;
      isUltimateReady = false;
      ultUsed = true;
    }

    playerMana = Math.min(playerMaxMana, playerMana + 15);
    logClass = `log-elem-${matchedElement}`;
    logMsg = `成語【${formedWord}】${resonant ? "契合天候" : "發動招式"}${ultUsed ? "・絕學倍傷" : ""}！造成 ${damage} 點氣勁傷害，回復 15% 內力！`;
  } else {
    playerCombo = 0;
    damage = 12 + Math.floor(playerBonusDmg * 0.25);
    applyDamageToPlayer(10);
    logMsg = `「${formedWord}」未成章法，僅造成 ${damage} 點擦傷，遭到反噬損失 10 點氣血。`;
  }

  enemyHp = Math.max(0, enemyHp - damage);
  setActionLog(logMsg, logClass);
  updateStatusUI();

  if (playerHp <= 0) {
    isStageEnded = true;
    stopTimer();
    selectedIndices = [];
    updateSlotsDisplay();
    showDefeatModal("氣血耗盡，不敵強敵。");
    return;
  }

  if (enemyHp <= 0) {
    selectedIndices = [];
    updateSlotsDisplay();
    checkStageClear();
    return;
  }

  if (matchedElement) {
    selectedIndices = [];
    const newBoard = shuffleMatrixWithGuarantee(currentStage.gridSize, currentStage.element);
    renderGridBoard(newBoard);
    updateSlotsDisplay();
  } else {
    clearSelection();
  }
}

function useMindEye() {
  if (isStageEnded || isResolvingSelection) return;
  if (playerMana < 20) {
    setActionLog("內力不足 20%，無法運轉心眼。", "");
    return;
  }
  playerMana -= 20;
  updateStatusUI();

  const targetWord = currentTargetIdiom ? currentTargetIdiom.word : "";
  const neededChars = targetWord.split("").slice(0, 2);
  const highlightedIds = [];

  if (elMatrixGrid) {
    const usedIndices = new Set();
    neededChars.forEach(ch => {
      const idx = gridChars.findIndex((t, i) => !t.selected && !usedIndices.has(i) && t.char === ch);
      if (idx !== -1) {
        usedIndices.add(idx);
        highlightedIds.push(idx);
      }
    });
    const tiles = elMatrixGrid.querySelectorAll(".matrix-tile");
    highlightedIds.forEach(id => {
      const tileEl = tiles[id];
      if (tileEl) {
        tileEl.style.borderColor = "#ffd175";
        tileEl.style.boxShadow = "0 0 14px rgba(255, 209, 117, 0.9)";
      }
    });
  }

  setActionLog(`👁️ 心眼洞察：陣中藏有「${targetWord.slice(0, 2)}〇〇」之勢，已標示亮框字格。`, "log-elem-metal");
}

function useUltimate() {
  if (isStageEnded || isResolvingSelection) return;
  if (isUltimateReady) {
    setActionLog("絕學已在蓄勢狀態，湊出成語即可施展雙倍威力！", "log-elem-fire");
    return;
  }
  if (playerMana < 50) {
    setActionLog("內力不足 50%，無法凝聚絕學。", "");
    return;
  }
  playerMana -= 50;
  isUltimateReady = true;
  updateStatusUI();
  flashOverlay("blue");
  setActionLog("💥 絕學蓄勢完成！下一次成語命中將造成 2 倍傷害。", "log-elem-fire");
}
function showModal(title, desc, options) {
  if (!elModalOverlay || !elModalTitle || !elModalDesc || !elModalOptions) return;
  elModalTitle.textContent = title;
  elModalTitle.style.color = "#e2b358";
  elModalTitle.style.marginBottom = "10px";

  elModalDesc.textContent = desc;
  elModalDesc.style.marginBottom = "16px";
  elModalDesc.style.color = "#e6e8ef";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }
  elModalOptions.style.display = "flex";
  elModalOptions.style.flexDirection = "column";
  elModalOptions.style.gap = "8px";

  options.forEach(opt => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-wood";
    btn.style.padding = "10px 14px";
    btn.style.width = "100%";
    btn.textContent = opt.label;
    btn.addEventListener("click", () => {
      closeModal();
      if (typeof opt.onClick === "function") opt.onClick();
    });
    elModalOptions.appendChild(btn);
  });

  elModalOverlay.classList.remove("hidden");
}

function closeModal() {
  if (elModalOverlay) elModalOverlay.classList.add("hidden");
}

function showDefeatModal(reason) {
  showModal(
    "⚔️ 闖陣失利",
    `${reason}（最高連擊：${maxCombo}）`,
    [
      {
        label: "調息再戰本關",
        onClick: () => {
          playerHp = playerMaxHp;
          playerMana = playerMaxMana;
          playerCombo = 0;
          startStage(currentStageIndex);
        }
      },
      {
        label: "重返第 1 關",
        onClick: () => {
          resetGame();
        }
      }
    ]
  );
}

function checkStageClear() {
  if (enemyHp > 0) return;
  isStageEnded = true;
  stopTimer();

  const stage = DUNGEON_STAGES[currentStageIndex];
  const scene = getSceneData(stage.sceneKey);

  if (patrolCount < 3) {
    patrolCount += 1;
    savePatrolProgress(patrolCount);
    updatePatrolBanner();
  }

  showTrailMessage(`擊破【${stage.enemy}】！江湖行跡再進一程`);

  if (currentStageIndex >= DUNGEON_STAGES.length - 1) {
    showModal(
      "🏆 殘月江湖・全破通關",
      `你已成功擊敗血影堂主，帶出《玄天劍譜》殘頁！\n${scene.text}\n最高連擊：${maxCombo}`,
      [
        {
          label: "再戰江湖（重新開始）",
          onClick: () => resetGame()
        }
      ]
    );
    return;
  }

  const nextIndex = currentStageIndex + 1;
  const isRewardStage = (stage.stage % 5 === 0);

  if (isRewardStage) {
    showModal(
      `✨ 第 ${stage.stage} 關奇遇突破・心法三選一`,
      `${scene.text}\n擊破強敵後，你拾得三卷武道秘笈，請擇一修習：`,
      [
        {
          label: "【金瘡歸元】氣血上限 +20 並回滿氣血",
          onClick: () => {
            playerMaxHp += 20;
            playerHp = playerMaxHp;
            startStage(nextIndex);
          }
        },
        {
          label: "【紫氣東來】內力全滿並永久增傷 +15",
          onClick: () => {
            playerMana = playerMaxMana;
            playerBonusDmg += 15;
            startStage(nextIndex);
          }
        },
        {
          label: "【太玄劍訣】招式基礎傷害永久 +25",
          onClick: () => {
            playerBonusDmg += 25;
            playerHp = Math.min(playerMaxHp, playerHp + 35);
            startStage(nextIndex);
          }
        }
      ]
    );
  } else {
    showModal(
      `✅ 第 ${stage.stage} 關破陣成功`,
      `${scene.text}\n敵將「${stage.enemy}」已潰敗，稍作調息後迎戰下一關。`,
      [
        {
          label: `前往第 ${nextIndex + 1} 關：${DUNGEON_STAGES[nextIndex].name}`,
          onClick: () => {
            playerHp = Math.min(playerMaxHp, playerHp + 15);
            playerMana = Math.min(playerMaxMana, playerMana + 20);
            startStage(nextIndex);
          }
        }
      ]
    );
  }
}

function openPatrolModal() {
  const patrolScene = getSceneData("daily_patrol");
  const statusDesc = patrolCount >= 3
    ? "今日 3 次江湖巡檢皆已圓滿達成！可繼續挑戰副本推進主線。"
    : `目前進度：${patrolCount} / 3 關。每通關 1 個戰場關卡即計入今日巡檢紀錄。`;
  showModal(
    `📜 ${patrolScene.title}`,
    `${patrolScene.text}\n\n${statusDesc}`,
    [
      {
        label: "領命，返回奇門方陣",
        onClick: () => {}
      }
    ]
  );
}

function startStage(index) {
  currentStageIndex = Math.max(0, Math.min(DUNGEON_STAGES.length - 1, index));
  const stage = DUNGEON_STAGES[currentStageIndex];
  const scene = getSceneData(stage.sceneKey);

  isStageEnded = false;
  isResolvingSelection = false;
  isUltimateReady = false;
  selectedIndices = [];
  enemyMaxHp = stage.hp;
  enemyHp = stage.hp;
  timeLeft = DEFAULT_TIME_SECONDS;

  if (elStageTitle) {
    elStageTitle.textContent = `第 ${stage.stage} / ${DUNGEON_STAGES.length} 關：${stage.name}`;
  }
  updateElementVisuals(stage.element);
  updateSceneImage(scene);

  const board = shuffleMatrixWithGuarantee(stage.gridSize, stage.element);
  renderGridBoard(board);
  updateSlotsDisplay();
  updateStatusUI();
  setActionLog(`凝神聚氣，在奇門方陣中尋覓四字成語，發動氣勁破敵！`, "");
  startTimer();
}

function resetGame() {
  playerMaxHp = 100;
  playerHp = 100;
  playerMaxMana = 100;
  playerMana = 100;
  playerBonusDmg = 0;
  playerCombo = 0;
  maxCombo = 0;
  startStage(0);
}

function bindEvents() {
  if (elBtnClear) {
    elBtnClear.addEventListener("click", clearSelection);
  }
  if (elBtnMindEye) {
    elBtnMindEye.addEventListener("click", useMindEye);
  }
  if (elBtnUltimate) {
    elBtnUltimate.addEventListener("click", useUltimate);
  }
  if (elPatrolBanner) {
    elPatrolBanner.addEventListener("click", openPatrolModal);
    elPatrolBanner.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openPatrolModal();
      }
    });
  }
  if (elSlotsWrapper) {
    const slotBoxes = elSlotsWrapper.querySelectorAll(".slot-box");
    slotBoxes.forEach((box, idx) => {
      box.addEventListener("click", () => revertCharSelection(idx));
    });
  }
}

async function initGame() {
  initDomRefs();
  patrolCount = loadPatrolProgress();
  updatePatrolBanner();
  bindEvents();
  await loadStoryData();
  startStage(0);
}

document.addEventListener("DOMContentLoaded", initGame);
