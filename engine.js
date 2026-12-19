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
      choices: [
        { text: "運起輕功破窗而出，搶佔屋簷先機", next_scene: "roof_ambush" },
        { text: "屏息藏身神像後方，伺機觀察敵情", next_scene: "statue_stealth" }
      ]
    },
    roof_ambush: {
      title: "02｜雨夜飛簷激戰",
      text: "濕滑暗黑的屋脊瓦頂上，清冷殘月被黑雲籠罩，遠處雨幕中有刀光與雙鉤的冷藍寒芒。兩名血影堂殺手已撲面而來！前方竹林便是突圍之路。",
      image: "assets/scenes/roof_ambush.jpg",
      choices: [
        { text: "吞服金創藥止血，施展劍招強行破陣", next_scene: "bamboo_duel" }
      ]
    },
    statue_stealth: {
      title: "03｜神像暗格與密道",
      text: "殺手們破門搜查卻未發現你的蹤跡。神像後方有一條直通後山竹林的狹窄密道，隱約透出微弱的靈氣光芒。",
      image: "assets/scenes/statue_stealth.jpg",
      choices: [
        { text: "沿密道悄悄潛往竹林", next_scene: "bamboo_duel" }
      ]
    },
    bamboo_duel: {
      title: "04｜斷魂竹林・修羅霸刀",
      text: "狂風暴雨中傾折的翠竹，地面泥濘積水，修羅巨刀插地散發暗紅煞氣，壓迫感強烈。正是血影堂副堂主「鐵面修羅」當道攔路。",
      image: "assets/scenes/bamboo_duel.jpg",
      choices: [
        { text: "傾盡內力正面接招，拚死一搏", next_scene: "luoyang_tavern" }
      ]
    },
    luoyang_tavern: {
      title: "05｜洛陽酒樓・江湖奇遇",
      text: "斑駁古舊的酒樓闌珊燈火、翻倒的八仙桌、酒罈破碎酒液四濺，窗外霧氣迷濛。幾名地痞惡霸正圍毆一名落魄的說書人。",
      image: "assets/scenes/luoyang_tavern.jpg",
      choices: [
        { text: "出手懲戒惡霸，救下說書人", next_scene: "cliff_sanctuary" }
      ]
    },
    cliff_sanctuary: {
      title: "06｜懸崖劍塚・天風海雨",
      text: "峭壁之巔，殘劍如林，烏雲密佈帶有滾滾紫雷，天地蒼涼，石碑刻文透出微弱金光，宗師死局推演正式展開。",
      image: "assets/scenes/cliff_sanctuary.jpg",
      choices: [
        { text: "參悟石碑劍意，迎接周天玄陣", next_scene: "palace_sanctum" }
      ]
    },
    palace_sanctum: {
      title: "07｜周天禁宮・血影魔陣",
      text: "血影堂總舵地下深處的巨大石窟，中央佈滿九宮八卦血色陣圖，火盆幽綠，魔尊背影氣吞山河，迎向天地血決終極之戰。",
      image: "assets/scenes/palace_sanctum.jpg",
      choices: [
        { text: "凝神破陣，迎戰血影教主", next_scene: "jianghu_dawn" }
      ]
    },
    jianghu_dawn: {
      title: "08｜拂曉官道・風雲再起",
      text: "雨過天青，晨霧漸散。你成功帶著《玄天劍譜》殘頁甩開追兵，踏上通往洛陽城的官道，名揚江湖。",
      image: "assets/scenes/jianghu_dawn.jpg",
      choices: []
    },
    patrol_bounty_start: {
      title: "六扇門甲級通緝令・段七",
      text: "通緝重犯『草上飛・段七』，此賊輕功詭譎，精於在煙水迷霧中暗度陳倉。六扇門下令於寒潭渡口截殺，限時 60 秒生擒，絕不可令其遁入萬山。",
      image: "assets/scenes/bounty_duan7.jpg",
      choices: [
        { text: "即刻拔劍緝凶", next_scene: "bounty_duan7" },
        { text: "暫緩行動，重回原陣", next_scene: "start" }
      ]
    },
    patrol_bounty_victory: {
      title: "寒潭伏寇・繩之以法",
      text: "段七氣脈渙散，單膝跪地咳血，已被玄鐵鎖鏈制伏。六扇門差役隨即上前押解歸案，今日通緝功德圓滿。",
      image: "assets/scenes/bounty_capture.jpg",
      choices: [
        { text: "回歸江湖推關", next_scene: "start" }
      ]
    }
  }
};

const BOUNTY_STAGE_CONFIG = {
  isBounty: true,
  stage: 99,
  name: "特異巡檢・寒潭捉賊",
  enemy: "草上飛・段七",
  title: "江洋大盜（弱點：金、水）",
  element: "water",
  hp: 90,
  sceneKey: "patrol_bounty_start",
  gridSize: 4,
  timeLimit: 60,
  hasMist: true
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
const PATROL_STORAGE_KEY = "CYJH_PATROL_STATE";

let patrolState = {
  date: "2023-12-19",
  tasks: {
    task_elem_water: { current: 0, target: 2, claimed: false },
    task_tactical_skill: { current: 0, target: 2, claimed: false },
    task_special_fugitive: { current: 0, target: 1, claimed: false }
  },
  finalClaimed: false,
  savedStage: null
};

let storyData = FALLBACK_STORY;
let currentStageIndex = 0;
let currentActiveStage = DUNGEON_STAGES[0];
let isBountyMode = false;
let enemyDelayBuff = false;

let gridMatrix = [];
let currentPath = [];
let currentStageAttrIdiom = "";
let currentGenIdioms = [];
let usedGenIdiomsThisStage = new Set();
let attrIdiomSolved = false;
let genIdiomsSolvedCount = 0;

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

let elAlertOverlay;
let elStageTitle;
let elElementBadge;
let elBattleTimer;
let elPatrolBanner;
let elPatrolBannerProgress;
let elPatrolNoticeGlow;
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
let elModalCloseBtn;
let elModalTitle;
let elModalDesc;
let elModalAffixTag;
let elModalTaskList;
let elModalFinalReward;
let elModalOptions;

function initDomRefs() {
  elAlertOverlay = document.getElementById("alert-overlay");
  elStageTitle = document.getElementById("dungeon-stage-title");
  elElementBadge = document.getElementById("element-badge");
  elBattleTimer = document.getElementById("battle-timer");
  elPatrolBanner = document.getElementById("patrol-entry-banner");
  elPatrolBannerProgress = document.getElementById("patrol-banner-progress");
  elPatrolNoticeGlow = document.getElementById("patrol-notice-glow");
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
  elModalCloseBtn = document.getElementById("modal-close-btn");
  elModalTitle = document.getElementById("modal-title");
  elModalDesc = document.getElementById("modal-desc");
  elModalAffixTag = document.getElementById("modal-affix-tag");
  elModalTaskList = document.getElementById("modal-task-list");
  elModalFinalReward = document.getElementById("modal-final-reward");
  elModalOptions = document.getElementById("modal-options");
}

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function initPatrolState() {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(PATROL_STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && data.date === today && data.tasks) {
        patrolState = data;
        return;
      }
    }
  } catch (e) {
    // 忽略錯誤直接初始化
  }
  patrolState = {
    date: today,
    tasks: {
      task_elem_water: { current: 0, target: 2, claimed: false },
      task_tactical_skill: { current: 0, target: 2, claimed: false },
      task_special_fugitive: { current: 0, target: 1, claimed: false }
    },
    finalClaimed: false,
    savedStage: null
  };
  savePatrolState();
}

function savePatrolState() {
  try {
    localStorage.setItem(PATROL_STORAGE_KEY, JSON.stringify(patrolState));
  } catch (e) {
    // 略過儲存例外
  }
}

function updatePatrolProgress(taskId, delta) {
  if (!patrolState.tasks || !patrolState.tasks[taskId]) return;
  const task = patrolState.tasks[taskId];
  task.current = Math.min(task.target, task.current + delta);
  savePatrolState();
  updatePatrolBanner();
}

function updatePatrolBanner() {
  let completedCount = 0;
  let hasUnclaimed = false;

  const taskKeys = Object.keys(patrolState.tasks);
  taskKeys.forEach(key => {
    const task = patrolState.tasks[key];
    if (task.current >= task.target) {
      completedCount++;
      if (!task.claimed) hasUnclaimed = true;
    }
  });

  if (completedCount === 3 && !patrolState.finalClaimed) {
    hasUnclaimed = true;
  }

  if (elPatrolBannerProgress) {
    elPatrolBannerProgress.textContent = `今日進度：${completedCount} / 3`;
  } else if (elPatrolBanner) {
    elPatrolBanner.textContent = `【六扇門巡檢令：${completedCount} / 3】`;
  }

  if (elPatrolNoticeGlow) {
    if (hasUnclaimed) {
      elPatrolNoticeGlow.classList.remove("hidden");
    } else {
      elPatrolNoticeGlow.classList.add("hidden");
    }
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

function updateActionLog(message, cssClass) {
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
      showDefeatModal("時限已至，氣息渙散，通緝敵勢趁亂遁走。");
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
  const stage = currentActiveStage;
  const progressPct = isBountyMode
    ? 100
    : Math.round(((currentStageIndex + 1) / DUNGEON_STAGES.length) * 100);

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

function isAdjacent(r1, c1, r2, c2) {
  return (Math.abs(r1 - r2) + Math.abs(c1 - c2)) === 1;
}

function tryEmbedIdiom(matrix, word) {
  const gridSize = matrix.length;
  const chars = word.split("");
  const dirs = [
    { dr: -1, dc: 0 },
    { dr: 1, dc: 0 },
    { dr: 0, dc: -1 },
    { dr: 0, dc: 1 }
  ];

  for (let attempt = 0; attempt < 150; attempt++) {
    const startR = Math.floor(Math.random() * gridSize);
    const startC = Math.floor(Math.random() * gridSize);
    if (matrix[startR][startC].char !== "") continue;

    const path = [{ r: startR, c: startC }];
    let stepFailed = false;

    for (let step = 1; step < 4; step++) {
      const prev = path[path.length - 1];
      const validNeighbors = [];
      dirs.forEach(d => {
        const nr = prev.r + d.dr;
        const nc = prev.c + d.dc;
        if (
          nr >= 0 && nr < gridSize &&
          nc >= 0 && nc < gridSize &&
          matrix[nr][nc].char === "" &&
          !path.some(p => p.r === nr && p.c === nc)
        ) {
          validNeighbors.push({ r: nr, c: nc });
        }
      });

      if (validNeighbors.length === 0) {
        stepFailed = true;
        break;
      }
      path.push(validNeighbors[Math.floor(Math.random() * validNeighbors.length)]);
    }

    if (!stepFailed && path.length === 4) {
      path.forEach((pos, idx) => {
        matrix[pos.r][pos.c].char = chars[idx];
      });
      return true;
    }
  }

  // 直橫保底
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c <= gridSize - 4; c++) {
      let canPlace = true;
      for (let i = 0; i < 4; i++) {
        if (matrix[r][c + i].char !== "") { canPlace = false; break; }
      }
      if (canPlace) {
        for (let i = 0; i < 4; i++) {
          matrix[r][c + i].char = chars[i];
        }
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
        for (let i = 0; i < 4; i++) {
          matrix[r + i][c].char = chars[i];
        }
        return true;
      }
    }
  }

  return false;
}

function generateMatrixGrid(gridSize, element, resetStageFlags = true, hasMist = false) {
  if (resetStageFlags) {
    attrIdiomSolved = false;
    genIdiomsSolvedCount = 0;
    usedGenIdiomsThisStage.clear();
  }

  const attrPool = ALL_IDIOMS.filter(item => item.element === element);
  const selectedAttrObj = (attrPool.length > 0)
    ? attrPool[Math.floor(Math.random() * attrPool.length)]
    : ALL_IDIOMS[0];
  currentStageAttrIdiom = selectedAttrObj.word;

  const allGeneralCandidates = [
    ...EXTRA_GENERAL_IDIOMS,
    ...ALL_IDIOMS.filter(item => item.element !== element)
  ].filter(item => item.word !== currentStageAttrIdiom && !usedGenIdiomsThisStage.has(item.word));

  const shuffledGen = allGeneralCandidates.sort(() => Math.random() - 0.5);
  currentGenIdioms = [];
  if (shuffledGen.length > 0) {
    const pickedGen = shuffledGen[0].word;
    currentGenIdioms.push(pickedGen);
    usedGenIdiomsThisStage.add(pickedGen);
  } else {
    const fallbackGen = EXTRA_GENERAL_IDIOMS[Math.floor(Math.random() * EXTRA_GENERAL_IDIOMS.length)].word;
    currentGenIdioms.push(fallbackGen);
  }

  let matrix = [];
  let generationSuccess = false;

  for (let round = 0; round < 100; round++) {
    matrix = [];
    for (let r = 0; r < gridSize; r++) {
      const rowArr = [];
      for (let c = 0; c < gridSize; c++) {
        rowArr.push({ r, c, char: "", selected: false, isMist: false });
      }
      matrix.push(rowArr);
    }

    const attrOk = tryEmbedIdiom(matrix, currentStageAttrIdiom);
    let genOk = true;
    for (const gWord of currentGenIdioms) {
      if (!tryEmbedIdiom(matrix, gWord)) {
        genOk = false;
        break;
      }
    }

    if (attrOk && genOk) {
      generationSuccess = true;
      break;
    }
  }

  if (!generationSuccess) {
    matrix = [];
    for (let r = 0; r < gridSize; r++) {
      const rowArr = [];
      for (let c = 0; c < gridSize; c++) {
        rowArr.push({ r, c, char: "", selected: false, isMist: false });
      }
      matrix.push(rowArr);
    }
    const aChars = currentStageAttrIdiom.split("");
    for (let i = 0; i < 4; i++) {
      matrix[0][i].char = aChars[i];
    }
    if (currentGenIdioms.length > 0 && gridSize >= 4) {
      const gChars = currentGenIdioms[0].split("");
      for (let i = 0; i < 4; i++) {
        matrix[1][i].char = gChars[i];
      }
    }
  }

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (!matrix[r][c].char) {
        matrix[r][c].char = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
      }
    }
  }

  // 若為特殊緝凶詞綴（寒潭霧鎖），隨機 2 格覆蓋黑霧
  if (hasMist) {
    const allCoords = [];
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        allCoords.push({ r, c });
      }
    }
    allCoords.sort(() => Math.random() - 0.5);
    const mistCoords = allCoords.slice(0, 2);
    mistCoords.forEach(pos => {
      matrix[pos.r][pos.c].isMist = true;
    });
  }

  return matrix;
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

  const hasPath = (currentPath.length > 0);
  const lastSelected = hasPath ? currentPath[currentPath.length - 1] : null;

  matrix.forEach((rowArr, r) => {
    rowArr.forEach((tile, c) => {
      const tileDiv = document.createElement("div");
      tileDiv.className = "matrix-tile char-cell char-btn";
      if (tile.selected) {
        tileDiv.classList.add("selected");
      }
      if (tile.isMist) {
        tileDiv.classList.add("mist-covered");
        tileDiv.textContent = tile.selected ? tile.char : "?";
      } else {
        tileDiv.textContent = tile.char;
      }
      tileDiv.dataset.r = String(r);
      tileDiv.dataset.c = String(c);
      tileDiv.setAttribute("role", "button");
      tileDiv.setAttribute("tabindex", "0");

      if (hasPath && !tile.selected) {
        if (isAdjacent(lastSelected.r, lastSelected.c, r, c)) {
          tileDiv.classList.add("adjacent-guide");
        } else {
          tileDiv.classList.add("dimmed-cell");
        }
      }

      elMatrixGrid.appendChild(tileDiv);
    });
  });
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

function handleTileInteraction(r, c) {
  if (isStageEnded) return;
  const tile = gridMatrix[r][c];
  if (!tile) return;

  if (currentPath.length >= 4) return;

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

  if (tile.selected) return;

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
        targetEl.classList.remove("qi-blocked");
        targetEl.style.animation = "none";
        void targetEl.offsetWidth;
        targetEl.style.animation = "";
        targetEl.classList.add("qi-blocked");
      }
      updateActionLog("真氣受阻！僅能依照四向（上、下、左、右）經絡運功破陣。");
      return;
    }
  }

  // 寒潭霧鎖詞綴懲罰：選中黑霧格扣減 5% 內力
  if (tile.isMist) {
    playerMana = Math.max(0, playerMana - 5);
    updateStatusUI();
    updateActionLog("黑霧籠罩！真氣受迷霧牽引，內力折損 5%！", "log-elem-water");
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

function applyDamageToPlayer(amount) {
  playerHp = Math.max(0, playerHp - amount);
  flashOverlay("red");
}

function verifySelection() {
  if (currentPath.length !== 4) return;
  const word = currentPath.map(pos => gridMatrix[pos.r][pos.c].char).join("");
  const isAttrIdiom = (word === currentStageAttrIdiom);
  const isGenIdiom = currentGenIdioms.includes(word);
  const matchedElement = GENERAL_IDIOMS_MAP.get(word);
  const currentStage = currentActiveStage;

  // 巡檢令任務監聽：水行成語檢驗
  let currentWordElement = null;
  if (isAttrIdiom) currentWordElement = currentStage.element;
  else if (matchedElement) currentWordElement = matchedElement;

  if (currentWordElement === "water") {
    updatePatrolProgress("task_elem_water", 1);
  }

  let damage = 0;

  // 分支 1：關卡屬性成語
  if (isAttrIdiom) {
    attrIdiomSolved = true;
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    damage = Math.round((45 + playerBonusDmg + Math.min(playerCombo - 1, 5) * 15) * 1.5);

    if (isUltimateReady) {
      damage = Math.round(damage * 1.8);
      isUltimateReady = false;
      if (elBtnUltimate) elBtnUltimate.classList.remove("active");
    }

    enemyHp = Math.max(0, enemyHp - damage);
    updateActionLog(`【破陣絕學】悟出本命屬性「${word}」！引動天候氣勁爆發，造成 ${damage} 點重創！`);
    showResonanceTag(`[${ELEMENT_META[currentStage.element]?.label || "本命"}氣共鳴 +50%]`);
  }
  // 分支 2：副目標通用成語
  else if (isGenIdiom) {
    genIdiomsSolvedCount++;
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    playerMana = Math.min(100, playerMana + 25);
    damage = Math.round(25 + playerBonusDmg + Math.min(playerCombo - 1, 5) * 8);

    if (isUltimateReady) {
      damage = Math.round(damage * 1.8);
      isUltimateReady = false;
      if (elBtnUltimate) elBtnUltimate.classList.remove("active");
    }

    enemyHp = Math.max(0, enemyHp - damage);
    updateActionLog(`【借力聚氣】參透真言「${word}」！氣血貫通回復 25% 內力，並造成 ${damage} 點傷害！`);
  }
  // 分支 3：其他成語
  else if (matchedElement) {
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    damage = Math.round(30 + playerBonusDmg + Math.min(playerCombo - 1, 5) * 10);

    if (isUltimateReady) {
      damage = Math.round(damage * 1.8);
      isUltimateReady = false;
      if (elBtnUltimate) elBtnUltimate.classList.remove("active");
    }

    enemyHp = Math.max(0, enemyHp - damage);
    updateActionLog(`【真氣震盪】施展「${word}」，內力激盪對敵方造成 ${damage} 點傷害！`);
  }
  // 分支 4：非成語
  else {
    playerCombo = 0;
    applyDamageToPlayer(10);
    playerMana = Math.max(0, playerMana - 5);
    updateActionLog(`【氣機逆行】拼湊「${word}」非武道正宗，氣血逆流反受 10 點內傷，內力消損 5%！`);
  }

  updateStatusUI();

  if (playerHp <= 0) {
    isStageEnded = true;
    stopTimer();
    clearSelection();
    showDefeatModal("氣血耗盡，不敵強敵。");
    return;
  }

  if (enemyHp <= 0 && !attrIdiomSolved) {
    enemyHp = 1;
    updateStatusUI();
    const elemName = ELEMENT_META[currentStage.element]?.label || "本命";
    updateActionLog(`敵方護體罡氣未破！須解開本關【${elemName}】屬性陣方能斬殺！`);
    clearSelection();
    return;
  }

  if (enemyHp <= 0) {
    clearSelection();
    checkStageClear();
    return;
  }

  const newMatrix = generateMatrixGrid(currentStage.gridSize, currentStage.element, false, !!currentStage.hasMist);
  gridMatrix = newMatrix;
  clearSelection();
  updateStatusUI();
}

function useMindEye() {
  if (isStageEnded) return;
  if (playerMana < 20) {
    updateActionLog("內力不足 20%，無法運轉心眼。");
    return;
  }
  playerMana -= 20;
  updateStatusUI();
  updatePatrolProgress("task_tactical_skill", 1);

  const targetWord = currentStageAttrIdiom || "";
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

  updateActionLog(`👁️ 心眼洞察：陣中本命氣勁暗藏「${targetWord.slice(0, 2)}〇〇」之勢，引導微光已現！`, "log-elem-metal");
}

function useUltimate() {
  if (isStageEnded) return;
  if (isUltimateReady) {
    updateActionLog("絕學已在蓄勢狀態，下一次招式威能提升為 180%（1.8 倍傷害）！", "log-elem-fire");
    return;
  }
  if (playerMana < 50) {
    updateActionLog("內力不足 50%，無法凝聚絕學。");
    return;
  }
  playerMana -= 50;
  isUltimateReady = true;
  updateStatusUI();
  flashOverlay("blue");
  updatePatrolProgress("task_tactical_skill", 1);
  updateActionLog("💥 絕學蓄勢完成！下一次招式威能提升為 180%（1.8 倍傷害）。", "log-elem-fire");
}

function showModal(title, desc, options) {
  if (!elModalOverlay) return;

  if (elModalTitle) elModalTitle.textContent = title;
  if (elModalDesc) {
    elModalDesc.textContent = desc;
    elModalDesc.classList.remove("hidden");
  }
  if (elModalAffixTag) elModalAffixTag.classList.add("hidden");
  if (elModalTaskList) {
    while (elModalTaskList.firstChild) elModalTaskList.removeChild(elModalTaskList.firstChild);
    elModalTaskList.classList.add("hidden");
  }
  if (elModalFinalReward) {
    while (elModalFinalReward.firstChild) elModalFinalReward.removeChild(elModalFinalReward.firstChild);
    elModalFinalReward.classList.add("hidden");
  }

  if (elModalOptions) {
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
  }

  elModalOverlay.classList.remove("hidden");
}

function closeModal() {
  if (elModalOverlay) elModalOverlay.classList.add("hidden");
}

function showDefeatModal(reason) {
  if (isBountyMode) {
    showModal(
      "⚔️ 通緝緝拿中斷",
      `草上飛・段七輕功如魅，趁著破綻隱入迷霧遁去。（${reason}）`,
      [
        {
          label: "退回主線原陣調整態勢",
          onClick: () => {
            restoreSavedStage();
          }
        }
      ]
    );
    return;
  }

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

  const stage = currentActiveStage;

  if (isBountyMode) {
    updatePatrolProgress("task_special_fugitive", 1);
    const scene = getSceneData("patrol_bounty_victory");
    showTrailMessage("生擒草上飛・段七！六扇門甲級印信入囊！");

    showModal(
      scene.title,
      scene.text,
      [
        {
          label: "押解歸案，重回主線關卡",
          onClick: () => {
            restoreSavedStage();
          }
        }
      ]
    );
    return;
  }

  const scene = getSceneData(stage.sceneKey);
  showTrailMessage(`擊破【${stage.enemy}】！江湖行跡再進一程`);

  if (currentStageIndex >= DUNGEON_STAGES.length - 1) {
    showModal(
      "🏆 殘月江湖・全破通關",
      `你已成功擊敗終極 BOSS，名揚天下！\n${scene.text}\n最高連擊：${maxCombo}`,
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

function launchSpecialBounty() {
  if (isBountyMode) return;
  patrolState.savedStage = {
    index: currentStageIndex,
    playerHp: playerHp,
    playerMana: playerMana
  };
  savePatrolState();
  closeModal();
  loadStageConfig(BOUNTY_STAGE_CONFIG);
}

function restoreSavedStage() {
  isBountyMode = false;
  if (patrolState.savedStage) {
    currentStageIndex = patrolState.savedStage.index;
    playerHp = Math.min(playerMaxHp, patrolState.savedStage.playerHp);
    playerMana = Math.min(playerMaxMana, patrolState.savedStage.playerMana);
    patrolState.savedStage = null;
    savePatrolState();
  }
  startStage(currentStageIndex);
}

function renderPatrolModal() {
  if (!elModalOverlay) return;

  const pSys = (storyData && storyData.patrol_system) || {
    affix: { id: "mist_veil", name: "寒潭霧鎖", desc: "水屬性成語傷害提升50%，但文字盤中隨機2格覆蓋黑霧，選中黑霧格扣減 5% 內力。" },
    tasks: [
      { id: "task_elem_water", title: "暗哨水行盤查", desc: "破陣中施展 2 次水行成語", target: 2, reward: { heal_hp: 30, heal_mp: 30 } },
      { id: "task_tactical_skill", title: "氣勁實戰演練", desc: "累計發動心眼或宗師絕學 2 次", target: 2, reward: { heal_hp: 30, heal_mp: 30 } },
      { id: "task_special_fugitive", title: "六扇門通緝：草上飛", desc: "擊破特異巡檢副本【草上飛・段七】", target: 1, reward: { heal_hp: 40, heal_mp: 40 } }
    ],
    finalReward: {
      title: "六扇門犒賞寶匣",
      desc: "俠客獲得【定風珠】效果：次關敵方起手延遲 15 秒，全屬性內力完全恢復 100%。",
      heal_hp: 100,
      heal_mp: 100,
      buff: "delay_enemy_15s"
    }
  };

  if (elModalTitle) elModalTitle.textContent = "六扇門懸賞密卷";
  if (elModalDesc) elModalDesc.classList.add("hidden");

  if (elModalAffixTag) {
    elModalAffixTag.classList.remove("hidden");
    elModalAffixTag.textContent = `本日詞綴：【${pSys.affix?.name || "寒潭霧鎖"}】（${pSys.affix?.desc || "水行成語威力提升"}）`;
  }

  if (elModalTaskList) {
    while (elModalTaskList.firstChild) elModalTaskList.removeChild(elModalTaskList.firstChild);
    elModalTaskList.classList.remove("hidden");

    pSys.tasks.forEach(tDef => {
      const stateObj = patrolState.tasks[tDef.id] || { current: 0, target: tDef.target, claimed: false };
      const card = document.createElement("div");
      card.className = "parchment-task-card";

      const titleRow = document.createElement("div");
      titleRow.className = "task-card-title-row";

      const titleSpan = document.createElement("span");
      titleSpan.className = "task-card-title";
      titleSpan.textContent = tDef.title;

      const progressSpan = document.createElement("span");
      progressSpan.className = "task-card-progress";
      progressSpan.textContent = `[${stateObj.current} / ${tDef.target}]`;

      titleRow.appendChild(titleSpan);
      titleRow.appendChild(progressSpan);

      const descP = document.createElement("p");
      descP.className = "task-card-desc";
      descP.textContent = tDef.desc;

      const actionRow = document.createElement("div");
      actionRow.className = "task-card-actions";

      if (tDef.id === "task_special_fugitive" && stateObj.current < tDef.target) {
        const huntBtn = document.createElement("button");
        huntBtn.type = "button";
        huntBtn.className = "btn-wood";
        huntBtn.textContent = "即刻緝拿";
        huntBtn.addEventListener("click", () => {
          launchSpecialBounty();
        });
        actionRow.appendChild(huntBtn);
      }

      if (stateObj.claimed) {
        const stamp = document.createElement("span");
        stamp.className = "stamp-claimed";
        stamp.textContent = "【已查驗】";
        actionRow.appendChild(stamp);
      } else if (stateObj.current >= tDef.target) {
        const claimBtn = document.createElement("button");
        claimBtn.type = "button";
        claimBtn.className = "btn-seal-claim";
        claimBtn.textContent = "領賞蓋印";
        claimBtn.addEventListener("click", () => {
          if (stateObj.current >= tDef.target && !stateObj.claimed) {
            stateObj.claimed = true;
            playerHp = Math.min(playerMaxHp, playerHp + (tDef.reward.heal_hp || 30));
            playerMana = Math.min(playerMaxMana, playerMana + (tDef.reward.heal_mp || 30));
            savePatrolState();
            updateStatusUI();
            updatePatrolBanner();
            renderPatrolModal();
            updateActionLog(`六扇門檢覈領賞：氣血恢復 ${tDef.reward.heal_hp || 30} 點，內力恢復 ${tDef.reward.heal_mp || 30}%！`);
          }
        });
        actionRow.appendChild(claimBtn);
      }

      card.appendChild(titleRow);
      card.appendChild(descP);
      card.appendChild(actionRow);
      elModalTaskList.appendChild(card);
    });
  }

  if (elModalFinalReward) {
    while (elModalFinalReward.firstChild) elModalFinalReward.removeChild(elModalFinalReward.firstChild);
    elModalFinalReward.classList.remove("hidden");

    const fBox = document.createElement("div");
    fBox.className = "parchment-reward-inner";

    const fTitle = document.createElement("h4");
    fTitle.textContent = "🎁 六扇門犒賞寶匣";

    const fDesc = document.createElement("p");
    fDesc.textContent = "俠客獲得【定風珠】效果：次關敵方起手延遲 15 秒，全屬性內力完全恢復 100%。";

    fBox.appendChild(fTitle);
    fBox.appendChild(fDesc);

    const allTasksDone = Object.values(patrolState.tasks).every(t => t.current >= t.target);
    if (patrolState.finalClaimed) {
      const fClaimed = document.createElement("span");
      fClaimed.className = "stamp-claimed";
      fClaimed.textContent = "【寶匣已啟】";
      fBox.appendChild(fClaimed);
    } else if (allTasksDone) {
      const fClaimBtn = document.createElement("button");
      fClaimBtn.type = "button";
      fClaimBtn.className = "btn-seal-claim";
      fClaimBtn.textContent = "開啟寶匣";
      fClaimBtn.addEventListener("click", () => {
        if (!patrolState.finalClaimed && allTasksDone) {
          patrolState.finalClaimed = true;
          playerHp = playerMaxHp;
          playerMana = playerMaxMana;
          enemyDelayBuff = true;
          savePatrolState();
          updateStatusUI();
          updatePatrolBanner();
          renderPatrolModal();
          updateActionLog("六扇門犒賞寶匣開啟！氣血內力全滿，獲得【定風珠】次關時限延長 15 秒！");
        }
      });
      fBox.appendChild(fClaimBtn);
    }

    elModalFinalReward.appendChild(fBox);
  }

  if (elModalOptions) {
    while (elModalOptions.firstChild) elModalOptions.removeChild(elModalOptions.firstChild);
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "btn-wood";
    closeBtn.textContent = "合上密卷";
    closeBtn.addEventListener("click", closeModal);
    elModalOptions.appendChild(closeBtn);
  }

  elModalOverlay.classList.remove("hidden");
}

function loadStageConfig(config) {
  currentActiveStage = config;
  isBountyMode = !!config.isBounty;
  isStageEnded = false;
  isDragging = false;
  isUltimateReady = false;
  currentPath = [];
  enemyMaxHp = config.hp;
  enemyHp = config.hp;

  let baseTime = config.timeLimit || 180;
  if (enemyDelayBuff) {
    baseTime += 15;
    enemyDelayBuff = false;
    showTrailMessage("【定風珠】發動！敵陣凝滯，破陣時限增加 15 秒！");
  }
  timeLeft = baseTime;

  if (elStageTitle) {
    elStageTitle.textContent = isBountyMode
      ? `【特異通緝】${config.name}`
      : `第 ${config.stage} / ${DUNGEON_STAGES.length} 關：${config.name}`;
  }

  const scene = getSceneData(config.sceneKey);
  updateElementVisuals(config.element);
  updateSceneImage(scene);

  const matrix = generateMatrixGrid(config.gridSize, config.element, true, !!config.hasMist);
  renderGridBoard(matrix);
  updateSlotsDisplay();
  updateStatusUI();
  updateActionLog(isBountyMode
    ? "六扇門甲級通緝！寒潭霧鎖，黑霧掩目，速破字盤生擒段七！"
    : "凝神聚氣，以四向經絡（上、下、左、右）連線成語破敵！");
  startTimer();
}

function startStage(index) {
  currentStageIndex = Math.max(0, Math.min(DUNGEON_STAGES.length - 1, index));
  loadStageConfig(DUNGEON_STAGES[currentStageIndex]);
}

function resetGame() {
  playerMaxHp = 100;
  playerHp = 100;
  playerMaxMana = 100;
  playerMana = 100;
  playerBonusDmg = 0;
  playerCombo = 0;
  maxCombo = 0;
  isBountyMode = false;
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
    elPatrolBanner.addEventListener("click", renderPatrolModal);
    elPatrolBanner.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        renderPatrolModal();
      }
    });
  }
  if (elModalCloseBtn) {
    elModalCloseBtn.addEventListener("click", closeModal);
  }
  if (elSlotsWrapper) {
    const slotBoxes = elSlotsWrapper.querySelectorAll(".slot-box");
    slotBoxes.forEach((box, idx) => {
      box.addEventListener("click", () => {
        if (isStageEnded || currentPath.length >= 4) return;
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
    let lastHoverKey = "";

    elMatrixGrid.addEventListener("pointerdown", (e) => {
      if (isStageEnded || currentPath.length >= 4) return;
      const target = e.target.closest(".matrix-tile");
      if (!target) return;
      const r = Number(target.dataset.r);
      const c = Number(target.dataset.c);
      if (isNaN(r) || isNaN(c)) return;
      isDragging = true;
      lastHoverKey = `${r},${c}`;
      handleTileInteraction(r, c);
    });

    elMatrixGrid.addEventListener("pointermove", (e) => {
      if (!isDragging || isStageEnded || currentPath.length >= 4) return;
      const elem = document.elementFromPoint(e.clientX, e.clientY);
      if (!elem) return;
      const target = elem.closest(".matrix-tile");
      if (!target) return;
      const r = Number(target.dataset.r);
      const c = Number(target.dataset.c);
      if (isNaN(r) || isNaN(c)) return;
      const key = `${r},${c}`;
      if (key === lastHoverKey) return;
      lastHoverKey = key;
      handleTileInteraction(r, c);
    });

    const stopDragging = () => {
      isDragging = false;
      lastHoverKey = "";
    };
    window.addEventListener("pointerup", stopDragging);
    window.addEventListener("pointercancel", stopDragging);
  }
}

async function initGame() {
  initDomRefs();
  initPatrolState();
  updatePatrolBanner();
  bindEvents();
  await loadStoryData();
  startStage(0);
}

document.addEventListener("DOMContentLoaded", initGame);