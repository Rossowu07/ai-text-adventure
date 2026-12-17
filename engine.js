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
  { stage: 6, name: "神像暗格", enemy: "陰煞傀儡", title: "機關守衛", element: "water", hp: 185, sceneKey: "statue_stealth", gridSize: 5 },
  { stage: 7, name: "幽谷密道", enemy: "鬼面刺客", title: "血影堂暗衛", element: "wood", hp: 200, sceneKey: "statue_stealth", gridSize: 5 },
  { stage: 8, name: "翠影伏兵", enemy: "黑風槍手", title: "血影堂外堂", element: "fire", hp: 215, sceneKey: "bamboo_duel", gridSize: 5 },
  { stage: 9, name: "霜鋒試劍", enemy: "冷月刀客", title: "血影堂內門", element: "metal", hp: 230, sceneKey: "bamboo_duel", gridSize: 5 },
  { stage: 10, name: "斷魂竹林", enemy: "鐵面修羅", title: "血影堂副堂主", element: "earth", hp: 310, sceneKey: "bamboo_duel", gridSize: 5 },
  { stage: 11, name: "渡口迷霧", enemy: "寒江水鬼", title: "黑道散修", element: "water", hp: 245, sceneKey: "luoyang_tavern", gridSize: 5 },
  { stage: 12, name: "酒樓風波", enemy: "城西惡霸", title: "地痞頭目", element: "wood", hp: 260, sceneKey: "luoyang_tavern", gridSize: 5 },
  { stage: 13, name: "長街追影", enemy: "護法冥僧", title: "邪派護法", element: "water", hp: 350, sceneKey: "luoyang_tavern", gridSize: 6 },
  { stage: 14, name: "暗巷刀聲", enemy: "醉劍客", title: "血影堂殺手", element: "metal", hp: 380, sceneKey: "roof_ambush", gridSize: 6 },
  { stage: 15, name: "酒肆伏魔", enemy: "金剛力士", title: "黑市客卿", element: "earth", hp: 420, sceneKey: "luoyang_tavern", gridSize: 6 },
  { stage: 16, name: "寒夜觀星", enemy: "陰煞門主", title: "密宗行者", element: "wood", hp: 460, sceneKey: "statue_stealth", gridSize: 6 },
  { stage: 17, name: "古道攔截", enemy: "青冥劍使", title: "血影堂執事", element: "wood", hp: 325, sceneKey: "bamboo_duel", gridSize: 6 },
  { stage: 18, name: "烽火高臺", enemy: "炎陽拳師", title: "血影堂供奉", element: "fire", hp: 340, sceneKey: "roof_ambush", gridSize: 6 },
  { stage: 19, name: "玄天九幽", enemy: "陣法長老", title: "陣法長老", element: "fire", hp: 500, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 20, name: "血影總舵", enemy: "修羅雙殺", title: "血影堂右使", element: "metal", hp: 550, sceneKey: "luoyang_tavern", gridSize: 8 },
  { stage: 21, name: "泣血密室", enemy: "堂主幻影", title: "血影堂護法", element: "water", hp: 600, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 22, name: "劍塚懸崖", enemy: "心魔幻影", title: "隱世魔修", element: "earth", hp: 650, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 23, name: "洗髓天階", enemy: "逆天護法", title: "血影堂左使", element: "wood", hp: 720, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 24, name: "九幽龍脈", enemy: "副教主帝釋天", title: "叛門長老", element: "fire", hp: 800, sceneKey: "jianghu_dawn", gridSize: 8 },
  { stage: 25, name: "天地血決", enemy: "血影教主・任我笑", title: "幕後元兇", element: "earth", hp: 1200, sceneKey: "jianghu_dawn", gridSize: 8 }
];

const DEFAULT_SLOT_CHARS = ["虛", "位", "以", "待"];
const PATROL_STORAGE_KEY = "wuxia_daily_patrol_v1";

let storyData = FALLBACK_STORY;
let currentStageIndex = 0;
let gridMatrix = []; // 2D 陣列 [row][col]，儲存 { r, c, char, selected }
let currentPath = [];    // 當前選取路徑 [{ r, c, char }]
let currentTargetIdiom = ALL_IDIOMS[0];
let currentGeneralIdioms = [];
let solvedGeneralCount = 0;
let totalGeneralCount = 1;
let isAttrIdiomSolved = false;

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
let timeLeft = 180;
let timerInterval = null;
let isStageEnded = false;
let isDragging = false;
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
let elAttrIdiomStatus;
let elGeneralIdiomStatus;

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
  elAttrIdiomStatus = document.getElementById("attr-idiom-status");
  elGeneralIdiomStatus = document.getElementById("general-idiom-status");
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
    // 忽略隱私模式讀寫限制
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
    // 忽略隱私模式讀寫限制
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

function updateSecretBoardUI() {
  const stage = DUNGEON_STAGES[currentStageIndex] || DUNGEON_STAGES[0];
  const meta = ELEMENT_META[stage.element] || ELEMENT_META.water;
  if (elAttrIdiomStatus) {
    if (isAttrIdiomSolved) {
      elAttrIdiomStatus.textContent = `${meta.icon} 屬性殘句：【${currentTargetIdiom.word}】已參悟`;
      elAttrIdiomStatus.className = "idiom-badge attr-solved";
    } else {
      elAttrIdiomStatus.textContent = `${meta.icon} 屬性殘句：[ 尚未參悟 ]`;
      elAttrIdiomStatus.className = "idiom-badge attr-unsolved";
    }
  }
  if (elGeneralIdiomStatus) {
    if (solvedGeneralCount >= totalGeneralCount && totalGeneralCount > 0) {
      elGeneralIdiomStatus.textContent = `📜 通用殘句：${solvedGeneralCount} / ${totalGeneralCount} 解鎖`;
      elGeneralIdiomStatus.className = "idiom-badge general-solved";
    } else {
      elGeneralIdiomStatus.textContent = `📜 通用殘句：${solvedGeneralCount} / ${totalGeneralCount} 解鎖`;
      elGeneralIdiomStatus.className = "idiom-badge general-unsolved";
    }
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
  updateSecretBoardUI();
  syncDangerOverlay();
}

function isOrthogonalNeighbor(indexA, indexB, cols) {
  const rowA = Math.floor(indexA / cols);
  const colA = indexA % cols;
  const rowB = Math.floor(indexB / cols);
  const colB = indexB % cols;

  const diffRow = Math.abs(rowA - rowB);
  const diffCol = Math.abs(colA - colB);

  return (diffRow + diffCol === 1);
}

function isAdjacent(r1, c1, r2, c2) {
  const diffRow = Math.abs(r1 - r2);
  const diffCol = Math.abs(c1 - c2);
  return (diffRow + diffCol === 1);
}

function placeIdiomInMatrix(matrix, word, gridSize) {
  const chars = word.split("");
  const dirs = [
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 }
  ];

  for (let attempt = 0; attempt < 300; attempt++) {
    const startR = Math.floor(Math.random() * gridSize);
    const startC = Math.floor(Math.random() * gridSize);
    if (matrix[startR][startC].char !== "") continue;

    const path = [{ r: startR, c: startC }];
    let failed = false;

    for (let step = 1; step < 4; step++) {
      const last = path[path.length - 1];
      const validNeighbors = [];
      for (let i = 0; i < dirs.length; i++) {
        const nr = last.r + dirs[i].dr;
        const nc = last.c + dirs[i].dc;
        if (nr >= 0 && nr < gridSize && nc >= 0 && nc < gridSize) {
          if (matrix[nr][nc].char === "" && !path.some(p => p.r === nr && p.c === nc)) {
            validNeighbors.push({ r: nr, c: nc });
          }
        }
      }
      if (validNeighbors.length === 0) {
        failed = true;
        break;
      }
      const nextCell = validNeighbors[Math.floor(Math.random() * validNeighbors.length)];
      path.push(nextCell);
    }

    if (!failed && path.length === 4) {
      for (let i = 0; i < 4; i++) {
        matrix[path[i].r][path[i].c].char = chars[i];
      }
      return true;
    }
  }

  // 嘗試線性正交放置保底
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c <= gridSize - 4; c++) {
      let canPlace = true;
      for (let i = 0; i < 4; i++) {
        if (matrix[r][c + i].char !== "") { canPlace = false; break; }
      }
      if (canPlace) {
        for (let i = 0; i < 4; i++) matrix[r][c + i].char = chars[i];
        return true;
      }
    }
  }

  for (let c = 0; c < gridSize; c++) {
    for (let r = 0; r <= gridSize - 4; r++) {
      let canPlace = true;
      for (let i = 0; i < 4; i++) {
        if (matrix[r + i][c].char !== "") { canPlace = false; break; }
      }
      if (canPlace) {
        for (let i = 0; i < 4; i++) matrix[r + i][c].char = chars[i];
        return true;
      }
    }
  }

  return false;
}

function generateMatrixGrid(gridSize, element) {
  const candidates = ALL_IDIOMS.filter(item => item.element === element);
  const pool = candidates.length > 0 ? candidates : ALL_IDIOMS;
  currentTargetIdiom = pool[Math.floor(Math.random() * pool.length)];

  const genCount = gridSize >= 6 ? 2 : 1;
  totalGeneralCount = genCount;
  solvedGeneralCount = 0;
  isAttrIdiomSolved = false;

  const nonAttrIdioms = EXTRA_GENERAL_IDIOMS.filter(item => item.word !== currentTargetIdiom.word);
  const shuffledGen = [...nonAttrIdioms].sort(() => 0.5 - Math.random());
  currentGeneralIdioms = shuffledGen.slice(0, genCount).map(item => ({
    ...item,
    solved: false
  }));

  let matrix = [];
  let success = false;

  for (let globalAttempt = 0; globalAttempt < 100; globalAttempt++) {
    matrix = [];
    for (let r = 0; r < gridSize; r++) {
      const rowArr = [];
      for (let c = 0; c < gridSize; c++) {
        rowArr.push({ r, c, char: "", selected: false });
      }
      matrix.push(rowArr);
    }

    if (!placeIdiomInMatrix(matrix, currentTargetIdiom.word, gridSize)) {
      continue;
    }

    let allGenPlaced = true;
    for (let i = 0; i < currentGeneralIdioms.length; i++) {
      if (!placeIdiomInMatrix(matrix, currentGeneralIdioms[i].word, gridSize)) {
        allGenPlaced = false;
        break;
      }
    }

    if (allGenPlaced) {
      success = true;
      break;
    }
  }

  if (!success) {
    matrix = [];
    for (let r = 0; r < gridSize; r++) {
      const rowArr = [];
      for (let c = 0; c < gridSize; c++) {
        rowArr.push({ r, c, char: "", selected: false });
      }
      matrix.push(rowArr);
    }
    const attrChars = currentTargetIdiom.word.split("");
    for (let i = 0; i < 4; i++) {
      matrix[0][i].char = attrChars[i];
    }
    if (currentGeneralIdioms.length > 0 && gridSize > 1) {
      const genChars = currentGeneralIdioms[0].word.split("");
      for (let i = 0; i < 4; i++) {
        matrix[1][i].char = genChars[i];
      }
    }
  }

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (!matrix[r][c].char) {
        const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
        matrix[r][c].char = randChar;
      }
    }
  }

  return matrix;
}

function updateLegalHighlights() {
  if (!elMatrixGrid) return;
  const tiles = elMatrixGrid.querySelectorAll(".matrix-tile");
  const cols = gridMatrix.length;

  if (currentPath.length === 0) {
    tiles.forEach(tile => {
      tile.classList.remove("legal-next", "dimmed");
    });
    return;
  }

  const last = currentPath[currentPath.length - 1];
  const lastIndex = last.r * cols + last.c;

  tiles.forEach(tile => {
    const r = Number(tile.dataset.r);
    const c = Number(tile.dataset.c);
    const tileIndex = r * cols + c;
    const isSelected = gridMatrix[r][c].selected;

    tile.classList.remove("legal-next", "dimmed");

    if (isSelected) {
      // 已選中格子保持選中外觀
      return;
    }

    if (isOrthogonalNeighbor(lastIndex, tileIndex, cols)) {
      tile.classList.add("legal-next");
    } else {
      tile.classList.add("dimmed");
    }
  });
}

function renderGridBoard(matrix) {
  gridMatrix = matrix;
  if (!elMatrixGrid) return;

  while (elMatrixGrid.firstChild) {
    elMatrixGrid.removeChild(elMatrixGrid.firstChild);
  }

  const gridSize = matrix.length;
  elMatrixGrid.style.gridTemplateColumns = `repeat(${gridSize}, minmax(0, 1fr))`;
  if (elMatrixGrid.parentElement) {
    elMatrixGrid.parentElement.setAttribute("data-grid-size", String(gridSize));
  }

  matrix.forEach((rowArr, r) => {
    rowArr.forEach((tile, c) => {
      const tileDiv = document.createElement("div");
      tileDiv.className = "matrix-tile char-cell";
      if (tile.selected) {
        tileDiv.classList.add("selected");
      }
      tileDiv.textContent = tile.char;
      tileDiv.dataset.r = String(r);
      tileDiv.dataset.c = String(c);
      tileDiv.setAttribute("role", "button");
      tileDiv.setAttribute("tabindex", "0");

      elMatrixGrid.appendChild(tileDiv);
    });
  });

  updateLegalHighlights();
}

function updateSlotsDisplay() {
  if (!elSlotsWrapper) return;
  const slotBoxes = elSlotsWrapper.querySelectorAll(".slot-box");
  slotBoxes.forEach((box, i) => {
    if (i < currentPath.length) {
      box.textContent = currentPath[i].char;
      box.classList.add("filled");
    } else {
      box.textContent = DEFAULT_SLOT_CHARS[i] || "";
      box.classList.remove("filled");
    }
  });
}

function handleTileInteraction(r, c) {
  if (isStageEnded) return;
  const tile = gridMatrix[r][c];
  if (!tile) return;

  // 回溯：點擊最後一個已選字格退回一步
  if (currentPath.length > 0) {
    const last = currentPath[currentPath.length - 1];
    if (last.r === r && last.c === c) {
      if (currentPath.length === 1) {
        clearSelection();
      } else {
        const popped = currentPath.pop();
        gridMatrix[popped.r][popped.c].selected = false;
        renderGridBoard(gridMatrix);
        updateSlotsDisplay();
      }
      return;
    }
  }

  if (currentPath.length >= 4) return;
  if (tile.selected) return;

  // 嚴格四向判定
  if (currentPath.length > 0) {
    const last = currentPath[currentPath.length - 1];
    if (!isAdjacent(last.r, last.c, r, c)) {
      const tiles = elMatrixGrid.querySelectorAll(".matrix-tile");
      let targetEl = null;
      tiles.forEach(el => {
        if (Number(el.dataset.r) === r && Number(el.dataset.c) === c) {
          targetEl = el;
        }
      });
      if (targetEl) {
        targetEl.style.animation = "qi-blocked 0.25s ease";
        setTimeout(() => {
          if (targetEl) targetEl.style.animation = "";
        }, 250);
      }
      setActionLog("此路不通，僅限四向連氣！", "log-elem-fire");
      return;
    }
  }

  tile.selected = true;
  currentPath.push({ r, c, char: tile.char });
  renderGridBoard(gridMatrix);
  updateSlotsDisplay();

  if (currentPath.length === 4) {
    if (elSlotsWrapper) elSlotsWrapper.classList.add("pulse-complete");
    setTimeout(() => {
      if (elSlotsWrapper) elSlotsWrapper.classList.remove("pulse-complete");
      verifySelection();
    }, 180);
  }
}

function clearSelection() {
  currentPath.forEach(item => {
    if (gridMatrix[item.r] && gridMatrix[item.r][item.c]) {
      gridMatrix[item.r][item.c].selected = false;
    }
  });
  currentPath = [];
  renderGridBoard(gridMatrix);
  updateSlotsDisplay();
}

function applyDamageToPlayer(amount) {
  playerHp = Math.max(0, playerHp - amount);
  flashOverlay("red");
}

function verifySelection() {
  const formedWord = currentPath.map(item => item.char).join("");
  const currentStage = DUNGEON_STAGES[currentStageIndex] || DUNGEON_STAGES[0];
  const meta = ELEMENT_META[currentStage.element] || ELEMENT_META.water;

  // 1. 屬性成語檢驗（通關核心殺招）
  const isAttrIdiom = (formedWord === currentTargetIdiom.word);

  // 2. 通用成語檢驗
  const genIdiomEntry = currentGeneralIdioms.find(item => item.word === formedWord);
  const isGeneralIdiom = Boolean(genIdiomEntry);

  let damage = 0;
  let logMsg = "";
  let logClass = "";

  if (isAttrIdiom) {
    isAttrIdiomSolved = true;
    damage = Math.floor(enemyHp + 50); // 屬性氣勁爆發，破陣致命一擊
    playerCombo += 1;
    if (playerCombo > maxCombo) maxCombo = playerCombo;

    let resonantText = `[${meta.label}氣破陣爆發]`;
    showResonanceTag(resonantText);

    if (isUltimateReady) {
      damage = Math.floor(damage * 1.8);
      isUltimateReady = false;
    }

    playerMana = Math.min(playerMaxMana, playerMana + 25);
    logClass = `log-elem-${currentStage.element}`;
    logMsg = `⚡ 屬性氣勁爆發！參悟殘句【${formedWord}】，劍貫敵陣造成 ${damage} 點致命破甲傷害！`;

    enemyHp = 0;
    setActionLog(logMsg, logClass);
    updateStatusUI();

    currentPath = [];
    updateSlotsDisplay();
    checkStageClear();
    return;
  }

  if (isGeneralIdiom) {
    const isNewGeneral = !genIdiomEntry.solved;
    if (isNewGeneral) {
      genIdiomEntry.solved = true;
      solvedGeneralCount += 1;
    }

    damage = 35 + playerBonusDmg;
    playerCombo += 1;
    if (playerCombo > maxCombo) maxCombo = playerCombo;

    playerMana = Math.min(playerMaxMana, playerMana + 20); // 內力回補 +20%
    logClass = "log-elem-wood";
    logMsg = `📜 通用成語【${formedWord}】參悟！內力回補 +20%，心神氣聚，給予敵將 ${damage} 點牽制！`;

    enemyHp = Math.max(0, enemyHp - damage);
    setActionLog(logMsg, logClass);
    updateStatusUI();

    clearSelection();

    if (enemyHp <= 0) {
      checkStageClear();
    }
    return;
  }

  // 3. 通用字庫成語（非本關埋設）
  const matchedElement = GENERAL_IDIOMS_MAP.get(formedWord);
  if (matchedElement) {
    damage = 50 + playerBonusDmg;
    playerCombo += 1;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    damage += Math.min(playerCombo - 1, 5) * 10;

    let resonant = false;
    if (matchedElement === currentStage.element) {
      damage = Math.floor(damage * 1.5);
      resonant = true;
      showResonanceTag(`[${meta.label}氣共鳴 +50%]`);
    }

    let ultUsed = false;
    if (isUltimateReady) {
      damage = Math.floor(damage * 1.8);
      isUltimateReady = false;
      ultUsed = true;
    }

    playerMana = Math.min(playerMaxMana, playerMana + 15);
    logClass = `log-elem-${matchedElement}`;
    logMsg = `成語【${formedWord}】${resonant ? "契合天候" : "發動招式"}${ultUsed ? "・絕學穿透" : ""}！造成 ${damage} 點傷害，回復 15% 內力！`;

    enemyHp = Math.max(0, enemyHp - damage);
    setActionLog(logMsg, logClass);
    updateStatusUI();

    if (enemyHp <= 0) {
      currentPath = [];
      updateSlotsDisplay();
      checkStageClear();
      return;
    }

    clearSelection();
    return;
  }

  // 4. 拼詞失敗反噬
  playerCombo = 0;
  applyDamageToPlayer(10);
  playerMana = Math.max(0, playerMana - 5);
  logMsg = `「${formedWord}」步法散亂，扣減 5% 內力，遭受反噬損失 10 點氣血。`;

  setActionLog(logMsg, "log-elem-fire");
  updateStatusUI();

  if (playerHp <= 0) {
    isStageEnded = true;
    stopTimer();
    currentPath = [];
    updateSlotsDisplay();
    showDefeatModal("氣血耗盡，不敵強敵。");
    return;
  }

  clearSelection();
}

function useMindEye() {
  if (isStageEnded) return;
  if (playerMana < 20) {
    setActionLog("內力不足 20%，無法運轉心眼。", "");
    return;
  }
  playerMana -= 20;
  updateStatusUI();

  const targetWord = currentTargetIdiom ? currentTargetIdiom.word : "";
  const neededChars = targetWord.split("").slice(0, 2);
  const highlightedCoords = [];

  const usedCoords = new Set();
  neededChars.forEach(ch => {
    let found = false;
    for (let r = 0; r < gridMatrix.length; r++) {
      for (let c = 0; c < gridMatrix[r].length; c++) {
        const key = `${r},${c}`;
        if (!gridMatrix[r][c].selected && !usedCoords.has(key) && gridMatrix[r][c].char === ch) {
          usedCoords.add(key);
          highlightedCoords.push({ r, c });
          found = true;
          break;
        }
      }
      if (found) break;
    }
  });

  if (elMatrixGrid) {
    const tiles = elMatrixGrid.querySelectorAll(".matrix-tile");
    highlightedCoords.forEach(coord => {
      tiles.forEach(tileEl => {
        if (Number(tileEl.dataset.r) === coord.r && Number(tileEl.dataset.c) === coord.c) {
          tileEl.style.borderColor = "#ffd175";
          tileEl.style.boxShadow = "0 0 14px rgba(255, 209, 117, 0.9)";
        }
      });
    });
  }

  setActionLog(`👁️ 心眼洞察：陣中藏有「${targetWord.slice(0, 2)}〇〇」之勢，前字金芒流光已現！`, "log-elem-metal");
}

function useUltimate() {
  if (isStageEnded) return;
  if (isUltimateReady) {
    setActionLog("絕學已在蓄勢狀態，連通成語即可施展 180% 穿透威能！", "log-elem-fire");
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
  setActionLog("💥 絕學蓄勢完成！下一次成語破陣將發動 180% 氣勁穿透傷害。", "log-elem-fire");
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

  showTrailMessage(`破譯屬性絕學！擊潰【${stage.enemy}】！`);

  if (currentStageIndex >= DUNGEON_STAGES.length - 1) {
    showModal(
      "🏆 殘月江湖・全破通關",
      `你已成功參悟五行奇門，破盡血影魔陣！\n${scene.text}\n最高連擊：${maxCombo}`,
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
  isDragging = false;
  isUltimateReady = false;
  currentPath = [];
  enemyMaxHp = stage.hp;
  enemyHp = stage.hp;

  if (stage.gridSize === 4) timeLeft = 180;
  else if (stage.gridSize === 5) timeLeft = 165;
  else if (stage.gridSize === 6) timeLeft = 150;
  else timeLeft = 120;

  if (elStageTitle) {
    elStageTitle.textContent = `第 ${stage.stage} / ${DUNGEON_STAGES.length} 關：${stage.name}`;
  }
  updateElementVisuals(stage.element);
  updateSceneImage(scene);

  const matrix = generateMatrixGrid(stage.gridSize, stage.element);
  renderGridBoard(matrix);
  updateSlotsDisplay();
  updateStatusUI();
  setActionLog(`四向轉折連氣！尋覓【${ELEMENT_META[stage.element].label}屬性成語】破陣，或解通用成語回補內力！`, "");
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
      box.addEventListener("click", () => {
        if (isStageEnded) return;
        if (idx < currentPath.length) {
          const popped = currentPath.splice(idx);
          popped.forEach(p => {
            if (gridMatrix[p.r] && gridMatrix[p.r][p.c]) {
              gridMatrix[p.r][p.c].selected = false;
            }
          });
          renderGridBoard(gridMatrix);
          updateSlotsDisplay();
        }
      });
    });
  }

  if (elMatrixGrid) {
    elMatrixGrid.addEventListener("pointerdown", (e) => {
      if (isStageEnded) return;
      const target = e.target.closest(".matrix-tile");
      if (!target) return;
      const r = Number(target.dataset.r);
      const c = Number(target.dataset.c);
      isDragging = true;
      if (currentPath.length > 0 && !gridMatrix[r][c].selected) {
        const last = currentPath[currentPath.length - 1];
        if (!isAdjacent(last.r, last.c, r, c)) {
          clearSelection();
        }
      }
      handleTileInteraction(r, c);
    });

    elMatrixGrid.addEventListener("pointermove", (e) => {
      if (!isDragging || isStageEnded) return;
      const elem = document.elementFromPoint(e.clientX, e.clientY);
      if (!elem) return;
      const target = elem.closest(".matrix-tile");
      if (!target) return;
      const r = Number(target.dataset.r);
      const c = Number(target.dataset.c);
      if (!isNaN(r) && !isNaN(c)) {
        handleTileInteraction(r, c);
      }
    });

    window.addEventListener("pointerup", () => {
      isDragging = false;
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