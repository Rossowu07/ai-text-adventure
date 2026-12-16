/**
 * 《殘月江湖》2.5 擴充版本 - 成語副本破陣引擎
 * 遵照規範：嚴格使用安全 DOM API，全無 innerHTML / outerHTML / eval / insertAdjacentHTML
 */

const IDIOM_SYNONYM_MAP = {
  "虛無飄渺": "虛無縹緲",
  "虛無縹緲": "虛無縹緲",
  "所向披靡": "所向披靡",
  "所向無前": "所向披靡"
};

const IDIOMS_TIER_1 = [
  { word: "風馳電掣", desc: "身法如電，連綿疾攻", element: "metal" },
  { word: "落葉知秋", desc: "察覺破綻，精準反制", element: "wood" },
  { word: "四海為家", desc: "悠遊江湖，從容化勁", element: "water" },
  { word: "水落石出", desc: "看穿虛實，重挫要害", element: "water" },
  { word: "乘風破浪", desc: "順勢而為，劍氣連綿", element: "water" },
  { word: "萬馬奔騰", desc: "如浪潮湧，震撼敵陣", element: "earth" },
  { word: "風起雲湧", desc: "風雲變幻，劍氣縱橫", element: "wood" },
  { word: "虛無縹緲", desc: "身法靈動，如幻似真", element: "water" },
  { word: "日月無光", desc: "劍光奪目，天地變色", element: "fire" }
];

const IDIOMS_TIER_2 = [
  { word: "百步穿楊", desc: "氣勁聚頂，箭無虛發", element: "wood" },
  { word: "破釜沉舟", desc: "置之死地，絕境暴擊", element: "earth" },
  { word: "行雲流水", desc: "招式渾然天成無窒礙", element: "water" },
  { word: "柳暗花明", desc: "險處逢生，回氣破圍", element: "wood" },
  { word: "星火燎原", desc: "微小劍芒，化作火海", element: "fire" },
  { word: "如雷貫耳", desc: "獅子吼音，震盪敵魄", element: "fire" },
  { word: "草菅人命", desc: "殺伐果斷，冷酷無情", element: "metal" },
  { word: "剛柔並濟", desc: "內外兼修，攻守俱佳", element: "metal" },
  { word: "海納百川", desc: "氣度恢弘，內力綿長", element: "water" }
];

const IDIOMS_TIER_3 = [
  { word: "亢龍有悔", desc: "至陽掌風，威力驚人", element: "fire" },
  { word: "氣貫長虹", desc: "浩瀚內力，無堅不摧", element: "fire" },
  { word: "金石為開", desc: "精誠所至，破其罡氣", element: "metal" },
  { word: "勢如破竹", desc: "氣魄如虹，招招克敵", element: "wood" },
  { word: "隻手遮天", desc: "掌力霸道，封堵攻勢", element: "fire" },
  { word: "一針見血", desc: "直取罩門，穿透護甲", element: "metal" },
  { word: "天外有天", desc: "玄妙心法，反制敵招", element: "metal" },
  { word: "孤掌難鳴", desc: "借力打力，卸除凶險", element: "earth" },
  { word: "烽火連天", desc: "烈火燎原，焚盡邪祟", element: "fire" },
  { word: "無堅不摧", desc: "至剛劍意，破盡防禦", element: "metal" }
];

const GENERAL_IDIOMS_DICT = new Set([
  "風馳電掣", "落葉知秋", "四海為家", "水落石出", "乘風破浪", "萬馬奔騰", "風起雲湧", "虛無飄渺", "虛無縹緲", "日月無光",
  "百步穿楊", "破釜沉舟", "行雲流水", "柳暗花明", "星火燎原", "如雷貫耳", "草菅人命", "剛柔並濟", "海納百川",
  "亢龍有悔", "氣貫長虹", "金石為開", "勢如破竹", "隻手遮天", "一針見血", "天外有天", "孤掌難鳴", "烽火連天", "無堅不摧",
  "龍騰虎躍", "劍氣長存", "威震江湖", "獨步武林", "氣吞山河", "藏龍臥虎", "深不可測", "出神入化", "爐火純青",
  "登峰造極", "所向披靡", "所向無前", "披荊斬棘", "力挽狂瀾", "翻江倒海", "移山填海", "震古爍今", "絕處逢生",
  "心領神會", "大智若愚", "大巧若拙", "返璞歸真", "神機妙算", "運籌帷幄", "光明磊落", "正氣凜然", "浩然正氣",
  "雷霆萬鈞", "疾風勁草", "百折不撓", "堅韌不拔", "勇往直前", "捨生取義", "精忠報國", "馳騁疆場", "笑傲江湖",
  "百戰百勝", "威風凜凜", "英勇無畏", "氣勢洶洶", "傲視群雄", "獨占鰲頭", "登堂入室", "融會貫通",
  "大刀闊斧", "雷厲風行", "疾如閃電", "勢不可擋", "力透紙背", "入木三分", "妙筆生花", "心如止水", "穩如泰山",
  "重如泰山", "輕如鴻毛", "氣定神閒", "面不改色", "從容不迫", "遊刃有餘", "駕輕就熟", "出奇制勝",
  "調虎離山", "聲東擊西", "草木皆兵", "風聲鶴唳", "杯弓蛇影", "暗渡陳倉", "金蟬脫殼", "借刀殺人", "借力打力",
  "後發先至", "先發制人", "動如脫兔", "靜如處子", "矯捷如龍", "行如流水", "氣吞萬里", "威震四方",
  "名揚天下", "震驚百里", "名不虛傳", "實至名歸", "技高一籌", "略勝一籌", "超凡入聖", "大勇若怯",
  "大音希聲", "大象無形", "大直若屈", "大方無隅", "大器晚成"
]);

const ALL_IDIOMS = [...IDIOMS_TIER_1, ...IDIOMS_TIER_2, ...IDIOMS_TIER_3];
const FILLER_CHARS = "龍虎刀劍風雲月火木水土雷乾坤天地日月星辰神魔無極正氣浩然靈霄傲骨縱橫萬劫逍遙寒冰烈炎疾光虛空無常飄渺";
const CLIMATE_ELEMENTS = ["metal", "wood", "water", "fire", "earth"];
const CLIMATE_INFO = {
  metal: { name: "金 (金石肅殺)", boostWord: "無堅不摧 / 金石為開", effectText: "金屬性成語傷害 1.5 倍" },
  wood: { name: "木 (青木逢春)", boostWord: "勢如破竹 / 百步穿楊", effectText: "木屬性成語傷害 1.5 倍" },
  water: { name: "水 (行雲流水)", boostWord: "海納百川 / 行雲流水", effectText: "水屬性成語傷害 1.5 倍" },
  fire: { name: "火 (烈火燎原)", boostWord: "氣貫長虹 / 星火燎原", effectText: "火屬性成語傷害 1.5 倍" },
  earth: { name: "土 (厚土載物)", boostWord: "破釜沉舟 / 萬馬奔騰", effectText: "土屬性成語傷害 1.5 倍" }
};

const DUNGEON_STAGES = [
  { level: 1, name: "巡山暗哨", hp: 120, title: "血影堂雜兵", element: "water", gridSize: 4, image: "assets/scenes/start.jpg" },
  { level: 2, name: "巡邏隊長", hp: 160, title: "血影堂精銳", element: "wood", gridSize: 4, image: "assets/scenes/roof_ambush.jpg" },
  { level: 3, name: "雙鉤伏擊者", hp: 200, title: "暗器高手", element: "metal", gridSize: 4, image: "assets/scenes/statue_stealth.jpg" },
  { level: 4, name: "黑市刺客", hp: 240, title: "無影索命", element: "fire", gridSize: 4, image: "assets/scenes/statue_stealth.jpg" },
  { level: 5, name: "【小王】鐵面修羅", hp: 420, title: "血影堂副堂主", element: "earth", gridSize: 4, isBoss: true, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 6, name: "洛陽地痞頭目", hp: 280, title: "市井惡霸", element: "water", gridSize: 6, image: "assets/scenes/luoyang_tavern.jpg" },
  { level: 7, name: "血影護法先鋒", hp: 320, title: "嗜血煞星", element: "wood", gridSize: 6, image: "assets/scenes/roof_ambush.jpg" },
  { level: 8, name: "幽冥毒使", hp: 360, title: "五毒掌傳人", element: "metal", gridSize: 6, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 9, name: "冷面殺手魁首", hp: 400, title: "奪命修羅", element: "fire", gridSize: 6, image: "assets/scenes/statue_stealth.jpg" },
  { level: 10, name: "【章節Boss】血月魔尊", hp: 650, title: "血影堂大護法", element: "earth", gridSize: 6, isBoss: true, image: "assets/scenes/jianghu_dawn.jpg" },
  { level: 11, name: "五毒外壇巡使", hp: 350, title: "毒霧護體", element: "water", gridSize: 6, image: "assets/scenes/start.jpg" },
  { level: 12, name: "百毒蜈蚣長老", hp: 400, title: "罡氣護體", element: "wood", gridSize: 6, image: "assets/scenes/roof_ambush.jpg" },
  { level: 13, name: "赤練毒后", hp: 450, title: "烈毒蝕骨", element: "metal", gridSize: 6, image: "assets/scenes/statue_stealth.jpg" },
  { level: 14, name: "萬毒壇主", hp: 500, title: "毒功深厚", element: "fire", gridSize: 6, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 15, name: "【分壇Boss】毒王宗主", hp: 720, title: "五毒罡氣大成", element: "earth", gridSize: 6, isBoss: true, image: "assets/scenes/luoyang_tavern.jpg" },
  { level: 16, name: "黑水暗河水鬼", hp: 420, title: "水底伏擊", element: "water", gridSize: 8, image: "assets/scenes/start.jpg" },
  { level: 17, name: "蒼茫鬼影", hp: 480, title: "幻影迷蹤", element: "wood", gridSize: 8, image: "assets/scenes/roof_ambush.jpg" },
  { level: 18, name: "鐵甲水妖", hp: 540, title: "銅皮鐵骨", element: "metal", gridSize: 8, image: "assets/scenes/statue_stealth.jpg" },
  { level: 19, name: "幽冥鬼母", hp: 600, title: "魂魄震盪", element: "fire", gridSize: 8, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 20, name: "【黑水Boss】蒼茫水魔", hp: 850, title: "黑水深淵統領", element: "earth", gridSize: 8, isBoss: true, image: "assets/scenes/jianghu_dawn.jpg" },
  { level: 21, name: "總壇血卫精銳", hp: 550, title: "血煞刀客", element: "water", gridSize: 8, image: "assets/scenes/start.jpg" },
  { level: 22, name: "血月左右使者", hp: 620, title: "雙煞合璧", element: "wood", gridSize: 8, image: "assets/scenes/roof_ambush.jpg" },
  { level: 23, name: "血影堂護法長老", hp: 700, title: "玄天功高深", element: "metal", gridSize: 8, image: "assets/scenes/statue_stealth.jpg" },
  { level: 24, name: "血魔副教主", hp: 800, title: "血海魔功", element: "fire", gridSize: 8, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 25, name: "【終局Boss】血月魔神・真身", hp: 1200, title: "血月總壇・決戰終焉", element: "earth", gridSize: 8, isBoss: true, isFinal: true, image: "assets/scenes/jianghu_dawn.jpg" }
];

const ELEMENT_NAMES = { metal: "金", wood: "木", water: "水", fire: "火", earth: "土" };

let currentGridCols = 4;
let playerStamina = 100;
let isUltimateReady = false;
let currentStageIndex = 0;
let playerMaxHp = 100;
let playerHp = 100;
let playerAtkBonus = 0;
let playerCombo = 0;
let maxCombo = 0;
let enemyMaxHp = 120;
let enemyHp = 120;
let timeRemaining = 180;
let timerInterval = null;
let isPatrolMode = false;
let currentPatrolTarget = null;
let patrolUsedElements = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 };
let gridChars = [];
let activeIdiomsInGrid = [];
let idiomCharIndexMap = [];
let selectedIndices = [];
let storyData = null;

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
const elBtnMindEye = document.getElementById("btn-mind-eye");
const elBtnUltimate = document.getElementById("btn-ultimate");
const elElementBadge = document.getElementById("element-badge");
const elJianghuTrailBar = document.getElementById("jianghu-trail-bar");
const elTrailText = document.getElementById("trail-text");
const elPatrolBanner = document.getElementById("patrol-entry-banner");
const elAlertOverlay = document.getElementById("alert-overlay");

async function initGame() {
  checkDailyPatrol();
  initTacticalUI();
  initPatrolBannerEvent();
  updatePatrolBanner();
  if (elBtnClear) elBtnClear.addEventListener("click", clearSelection);
  await fetchStoryData();
  startDungeon();
}

function checkDailyPatrol() {
  const today = new Date().toISOString().split("T")[0];
  const saved = localStorage.getItem("patrol_date");
  if (saved !== today) {
    localStorage.setItem("patrol_date", today);
    localStorage.setItem("patrol_count", "0");
  }
}

function getDailyPatrolCount() {
  checkDailyPatrol();
  return parseInt(localStorage.getItem("patrol_count") || "0", 10);
}

function getTodayClimateElement() {
  return CLIMATE_ELEMENTS[new Date().getDate() % 5];
}

function updatePatrolBanner() {
  if (!elPatrolBanner) return;
  const count = getDailyPatrolCount();
  const climateElem = getTodayClimateElement();
  const climateData = CLIMATE_INFO[climateElem];

  while (elPatrolBanner.firstChild) {
    elPatrolBanner.removeChild(elPatrolBanner.firstChild);
  }

  const leftSpan = document.createElement("span");
  leftSpan.style.fontWeight = "bold";
  const rightSpan = document.createElement("span");
  rightSpan.style.fontSize = "0.85rem";
  rightSpan.style.marginLeft = "8px";

  if (count >= 3) {
    leftSpan.textContent = "【江湖巡檢令：明日請早】";
    leftSpan.style.color = "#8b92a8";
    rightSpan.textContent = "(3/3 今日已滿)";
    rightSpan.style.color = "#8b92a8";
    elPatrolBanner.style.cursor = "not-allowed";
    elPatrolBanner.style.opacity = "0.6";
  } else {
    leftSpan.textContent = `【江湖巡檢令：待發 (${count}/3)】`;
    leftSpan.style.color = "#ffd175";
    rightSpan.textContent = `今日氣候：${climateData.name}`;
    rightSpan.style.color = "#e2b358";
    elPatrolBanner.style.cursor = "pointer";
    elPatrolBanner.style.opacity = "1";
  }

  elPatrolBanner.appendChild(leftSpan);
  elPatrolBanner.appendChild(rightSpan);
}

function initPatrolBannerEvent() {
  if (!elPatrolBanner) return;
  elPatrolBanner.addEventListener("click", () => {
    if (getDailyPatrolCount() >= 3) {
      showActionLog("【六扇門】今日巡檢已全數完成，請明日再來。");
      return;
    }
    renderPatrolModal();
  });
}

function setAlertOverlay(type) {
  if (!elAlertOverlay) return;
  elAlertOverlay.className = "alert-overlay";
  if (type === "red") {
    elAlertOverlay.classList.add("alert-red");
  } else if (type === "blue") {
    elAlertOverlay.classList.add("alert-blue");
  } else {
    elAlertOverlay.classList.add("hidden");
  }
}

function renderPatrolModal() {
  elModalTitle.textContent = "六扇門・每日緝凶巡檢令狀";
  const climateElem = getTodayClimateElement();
  const climateData = CLIMATE_INFO[climateElem];
  elModalDesc.textContent = `【今日天象】${climateData.name}。成語加成：${climateData.boostWord}（${climateData.effectText}）。專屬詞綴：殘墨迷局。請揭榜受令：`;

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const nodes = [
    { name: "巡檢破廟・搜捕暗哨", desc: "土地廟外隱匿之血影伏兵", hp: 260 },
    { name: "巡查洛陽・清除地痞", desc: "酒樓周遭擾民之惡霸門徒", hp: 320 },
    { name: "密探五毒・拔除分壇", desc: "林道毒霧深處之伏擊刺客", hp: 380 }
  ];

  nodes.forEach((node, i) => {
    const btn = document.createElement("button");
    btn.textContent = `【懸賞 ${i + 1}】${node.name}（氣血 ${node.hp}）`;
    btn.className = "reward-card modal-opt-btn btn-wood";
    btn.style.width = "100%";
    btn.style.marginBottom = "8px";
    btn.style.textAlign = "left";
    btn.addEventListener("click", () => {
      elModalOverlay.classList.add("hidden");
      startDailyPatrolMission(node);
    });
    elModalOptions.appendChild(btn);
  });

  const cancelBtn = document.createElement("button");
  cancelBtn.textContent = "暫緩接令";
  cancelBtn.className = "btn-subtle";
  cancelBtn.style.marginTop = "8px";
  cancelBtn.addEventListener("click", () => {
    elModalOverlay.classList.add("hidden");
  });
  elModalOptions.appendChild(cancelBtn);

  elModalOverlay.classList.remove("hidden");
}

function startDailyPatrolMission(node) {
  isPatrolMode = true;
  currentPatrolTarget = node;
  setAlertOverlay("blue");
  stopTimer();
  timeRemaining = 90;
  startTimer();

  elStageTitle.textContent = `【巡檢】${node.name}`;
  const climateElem = getTodayClimateElement();
  updateElementBadge(climateElem);

  elEnemyName.textContent = node.name;
  elEnemyStatus.textContent = "殘墨迷局・六扇門緝捕目標";
  enemyMaxHp = node.hp;
  enemyHp = node.hp;

  if (storyData && storyData.scenes && storyData.scenes.daily_patrol) {
    applySceneVisual(storyData.scenes.daily_patrol);
  }

  generateGrid(6);
  updateStatusUI();
  showActionLog(`【巡檢出動】接取懸賞：${node.name}！方陣受「殘墨迷局」影響！`);
}

function renderPatrolSummaryModal() {
  setAlertOverlay(null);
  elModalTitle.textContent = "【六扇門・結算評語書】";
  
  const climateElem = getTodayClimateElement();
  const mostElem = Object.keys(patrolUsedElements).reduce((a, b) => patrolUsedElements[a] >= patrolUsedElements[b] ? a : b, climateElem);
  const commentTitle = mostElem === "fire" ? "【火雲劍客】" : mostElem === "metal" ? "【金石破軍】" : mostElem === "water" ? "【碧海遊俠】" : mostElem === "wood" ? "【青木穿雲】" : "【厚土重岳】";

  elModalDesc.textContent = `巡檢懸賞已落定。俠客出招鋒芒畢露，今日劍意屬性偏「${ELEMENT_NAMES[mostElem] || "各派"}」，評語為：${commentTitle}。巡檢已記錄在冊，永久氣血上限提升 10 點！`;

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  playerMaxHp += 10;
  playerHp = Math.min(playerHp + 20, playerMaxHp);

  const confirmBtn = document.createElement("button");
  confirmBtn.textContent = "閱畢蓋印，返回主線";
  confirmBtn.className = "reward-card modal-opt-btn btn-wood";
  confirmBtn.style.width = "100%";
  confirmBtn.addEventListener("click", () => {
    elModalOverlay.classList.add("hidden");
    loadStage(currentStageIndex);
  });
  elModalOptions.appendChild(confirmBtn);

  elModalOverlay.classList.remove("hidden");
}

function initTacticalUI() {
  if (elBtnMindEye) elBtnMindEye.addEventListener("click", useMindEye);
  if (elBtnUltimate) elBtnUltimate.addEventListener("click", toggleUltimate);
}

async function fetchStoryData() {
  try {
    const response = await fetch("data/story.json");
    if (response.ok) {
      storyData = await response.json();
    }
  } catch (e) {
    storyData = null;
  }
}

function startDungeon() {
  currentStageIndex = 0;
  playerHp = playerMaxHp;
  playerStamina = 100;
  loadStage(0);
}

function loadStage(idx) {
  if (idx >= DUNGEON_STAGES.length) {
    showVictoryScreen();
    return;
  }

  isPatrolMode = false;
  setAlertOverlay(null);
  currentStageIndex = idx;
  const stage = DUNGEON_STAGES[idx];

  elStageTitle.textContent = `第 ${stage.level} / ${DUNGEON_STAGES.length} 關：${stage.name}`;
  updateElementBadge(stage.element);

  enemyHp = stage.hp;
  enemyMaxHp = stage.hp;
  elEnemyName.textContent = stage.name;
  elEnemyStatus.textContent = stage.title;

  applySceneVisual(stage);
  generateGrid(stage.gridSize);
  updateStatusUI();
  updateProgressBar();

  stopTimer();
  timeRemaining = 180;
  startTimer();

  showActionLog(`踏入第 ${stage.level} 關：${stage.name}！凝神破陣！`);
}

function updateElementBadge(elemKey) {
  if (!elElementBadge) return;
  elElementBadge.className = `element-stone-badge ${elemKey}`;
  elElementBadge.textContent = ELEMENT_NAMES[elemKey] || "水";
}

function applySceneVisual(stageData) {
  if (stageData && stageData.image && elSceneImage && elPlaceholder) {
    elSceneImage.src = stageData.image;
    elSceneImage.classList.remove("hidden");
    elPlaceholder.classList.add("hidden");
  } else if (elSceneImage && elPlaceholder) {
    elSceneImage.classList.add("hidden");
    elPlaceholder.classList.remove("hidden");
    elPlaceholder.textContent = `[ 戰場立繪：${stageData ? stageData.name : "奇門方陣"} ]`;
  }
}

function generateGrid(size) {
  currentGridCols = size;
  if (elMatrixGrid) {
    elMatrixGrid.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    while (elMatrixGrid.firstChild) {
      elMatrixGrid.removeChild(elMatrixGrid.firstChild);
    }
  }

  const totalCells = size * size;
  const idiomCount = Math.max(2, Math.floor(totalCells / 8));
  const pool = [...ALL_IDIOMS].sort(() => Math.random() - 0.5);
  const chosenIdioms = pool.slice(0, idiomCount);

  gridChars = new Array(totalCells).fill("");
  activeIdiomsInGrid = chosenIdioms;
  idiomCharIndexMap = [];

  const occupied = new Set();
  chosenIdioms.forEach(idiomObj => {
    let placed = false;
    let attempts = 0;
    while (!placed && attempts < 100) {
      attempts++;
      const dir = Math.random() > 0.5 ? "H" : "V";
      let row = 0;
      let col = 0;
      if (dir === "H") {
        row = Math.floor(Math.random() * size);
        col = Math.floor(Math.random() * (size - 3));
      } else {
        row = Math.floor(Math.random() * (size - 3));
        col = Math.floor(Math.random() * size);
      }

      const indices = [];
      let collision = false;
      for (let i = 0; i < 4; i++) {
        const r = dir === "H" ? row : row + i;
        const c = dir === "H" ? col + i : col;
        const idx = r * size + c;
        if (occupied.has(idx)) {
          collision = true;
          break;
        }
        indices.push(idx);
      }

      if (!collision) {
        indices.forEach((idx, charIdx) => {
          gridChars[idx] = idiomObj.word[charIdx];
          occupied.add(idx);
          idiomCharIndexMap.push({ index: idx, idiom: idiomObj });
        });
        placed = true;
      }
    }
  });

  for (let i = 0; i < totalCells; i++) {
    if (!gridChars[i]) {
      gridChars[i] = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
    }
  }

  if (elMatrixGrid) {
    gridChars.forEach((ch, idx) => {
      const btn = document.createElement("button");
      btn.className = "char-btn";
      btn.textContent = ch;
      btn.dataset.index = String(idx);
      btn.addEventListener("click", () => handleCharClick(idx, btn));
      elMatrixGrid.appendChild(btn);
    });
  }

  clearSelection();
}

function handleCharClick(idx, btn) {
  const pos = selectedIndices.indexOf(idx);
  if (pos !== -1) {
    selectedIndices.splice(pos, 1);
    btn.classList.remove("selected");
  } else {
    if (selectedIndices.length >= 4) return;
    selectedIndices.push(idx);
    btn.classList.add("selected");
  }

  const selectedText = selectedIndices.map(i => gridChars[i]).join("");
  if (elSelectedChars) {
    elSelectedChars.textContent = selectedText.length > 0 ? selectedText : "（點選下方方陣成語出招）";
  }
  if (elBtnClear) {
    if (selectedIndices.length > 0) elBtnClear.classList.remove("hidden");
    else elBtnClear.classList.add("hidden");
  }

  if (selectedIndices.length === 4) {
    verifySelection();
  }
}

function clearSelection() {
  selectedIndices = [];
  if (elMatrixGrid) {
    Array.from(elMatrixGrid.children).forEach(btn => btn.classList.remove("selected"));
  }
  if (elSelectedChars) elSelectedChars.textContent = "（點選下方方陣成語出招）";
  if (elBtnClear) elBtnClear.classList.add("hidden");
}

function verifySelection() {
  const rawWord = selectedIndices.map(i => gridChars[i]).join("");
  const word = IDIOM_SYNONYM_MAP[rawWord] || rawWord;

  let matchedIdiom = ALL_IDIOMS.find(item => item.word === word);
  let isKnownIdiom = Boolean(matchedIdiom) || GENERAL_IDIOMS_DICT.has(word);

  if (isKnownIdiom) {
    let elem = matchedIdiom ? matchedIdiom.element : "metal";
    let baseDmg = matchedIdiom ? 45 : 30;

    const climateElem = getTodayClimateElement();
    if (elem === climateElem) {
      baseDmg = Math.round(baseDmg * 1.5);
      showActionLog(`【天象加乘】觸發 ${CLIMATE_INFO[climateElem].name} 氣候！招式傷害提升至 1.5 倍！`);
    }

    if (isUltimateReady) {
      baseDmg = Math.round(baseDmg * 2.2);
      isUltimateReady = false;
      showActionLog(`【絕學爆發】劍意奔湧，造成滅頂打擊！`);
    }

    if (isPatrolMode) {
      patrolUsedElements[elem] = (patrolUsedElements[elem] || 0) + 1;
    }

    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    const finalDmg = baseDmg + playerAtkBonus + (playerCombo * 3);
    enemyHp = Math.max(0, enemyHp - finalDmg);

    playerStamina = Math.min(100, playerStamina + 10);
    showTrail(`${word}！氣貫丹田，重創敵方 ${finalDmg} 點！`);
    showActionLog(`俠客施展【${word}】，重挫敵方 ${finalDmg} 點生命！（${playerCombo} 連擊）`);
  } else {
    playerCombo = 0;
    const recoil = isPatrolMode ? 15 : 10;
    applyDamageToPlayer(recoil);
    setAlertOverlay("red");
    setTimeout(() => {
      if (isPatrolMode) setAlertOverlay("blue");
      else setAlertOverlay(null);
    }, 400);
    showActionLog(`選字【${rawWord}】非通曉成語，真氣激盪反噬 ${recoil} 點氣血！`);
  }

  clearSelection();
  updateStatusUI();

  if (enemyHp <= 0) {
    checkStageClear();
  }
}

function showTrail(text) {
  if (!elJianghuTrailBar || !elTrailText) return;
  elTrailText.textContent = text;
  elJianghuTrailBar.classList.remove("hidden");
  setTimeout(() => {
    if (elJianghuTrailBar) elJianghuTrailBar.classList.add("hidden");
  }, 2800);
}

function updateStatusUI() {
  if (elPlayerHpBar) {
    const pHalf = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
    elPlayerHpBar.style.width = `${pHalf}%`;
  }
  if (elPlayerHpText) elPlayerHpText.textContent = `${Math.max(0, playerHp)} / ${playerMaxHp}`;

  if (elEnemyHpBar) {
    const eHalf = Math.max(0, Math.min(100, (enemyHp / enemyMaxHp) * 100));
    elEnemyHpBar.style.width = `${eHalf}%`;
  }
  if (elEnemyHpText) elEnemyHpText.textContent = `${Math.max(0, enemyHp)} / ${enemyMaxHp}`;

  if (elCorruptFill) elCorruptFill.style.width = `${playerStamina}%`;
  if (elCorruptVal) elCorruptVal.textContent = `${playerStamina}%`;

  if (elComboBadge) {
    if (playerCombo > 1) {
      elComboBadge.textContent = `${playerCombo} 連擊`;
      elComboBadge.classList.remove("hidden");
    } else {
      elComboBadge.classList.add("hidden");
    }
  }
}

function updateProgressBar() {
  if (!elProgressBar) return;
  const pct = Math.round(((currentStageIndex + 1) / DUNGEON_STAGES.length) * 100);
  elProgressBar.style.width = `${pct}%`;
}

function useMindEye() {
  if (playerStamina < 20) {
    showActionLog("內力不足，無法運轉【心眼】！");
    return;
  }
  playerStamina -= 20;
  updateStatusUI();

  if (idiomCharIndexMap.length > 0) {
    const randTarget = idiomCharIndexMap[Math.floor(Math.random() * idiomCharIndexMap.length)];
    if (randTarget && elMatrixGrid) {
      const btn = elMatrixGrid.children[randTarget.index];
      if (btn) {
        btn.style.boxShadow = "0 0 14px #ffd175";
        btn.style.borderColor = "#ffd175";
        setTimeout(() => {
          if (btn) {
            btn.style.boxShadow = "";
            btn.style.borderColor = "";
          }
        }, 3000);
      }
    }
    showActionLog("【心眼】洞悉破綻！方陣中一道靈光一閃而過！");
  } else {
    showActionLog("【心眼】氣息流轉，卻未查知暗藏殺機。");
  }
}

function toggleUltimate() {
  if (playerStamina < 50) {
    showActionLog("內力不足，無法凝煉【絕學】！");
    return;
  }
  playerStamina -= 50;
  isUltimateReady = true;
  updateStatusUI();
  showActionLog("【絕學】劍意攀至頂峰！下一式成語招式威力倍增！");
}

function applyDamageToPlayer(d) {
  playerHp = Math.max(0, playerHp - d);
  updateStatusUI();
  if (playerHp <= 0) {
    handleDefeat();
  }
}

function startTimer() {
  stopTimer();
  updateTimerUI();
  timerInterval = setInterval(() => {
    timeRemaining--;
    updateTimerUI();
    if (timeRemaining <= 0) {
      stopTimer();
      applyDamageToPlayer(20);
      showActionLog("時限已至！受敵方罡氣狂暴衝擊，氣血受創！");
      timeRemaining = 60;
      startTimer();
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerUI() {
  if (!elBattleTimer) return;
  const m = Math.floor(timeRemaining / 60);
  const s = timeRemaining % 60;
  const mm = m < 10 ? `0${m}` : `${m}`;
  const ss = s < 10 ? `0${s}` : `${s}`;
  elBattleTimer.textContent = `剩餘時間：${mm}:${ss}`;
}

function checkStageClear() {
  stopTimer();
  if (isPatrolMode) {
    const curCount = getDailyPatrolCount();
    localStorage.setItem("patrol_count", String(curCount + 1));
    updatePatrolBanner();
    renderPatrolSummaryModal();
    return;
  }

  currentStageIndex++;
  if (currentStageIndex >= DUNGEON_STAGES.length) {
    showVictoryScreen();
  } else {
    renderRewardModal();
  }
}

function renderRewardModal() {
  elModalTitle.textContent = "破陣大捷・凝氣三選一";
  elModalDesc.textContent = "破此死局，周身氣脈通暢。請擇一精進：";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const rewards = [
    { title: "【氣血充盈】恢復 35 點生命", act: () => { playerHp = Math.min(playerMaxHp, playerHp + 35); } },
    { title: "【劍意剛猛】招式常駐傷害 +8", act: () => { playerAtkBonus += 8; } },
    { title: "【易筋鍛體】生命上限 +20", act: () => { playerMaxHp += 20; playerHp += 20; } }
  ];

  rewards.forEach(r => {
    const btn = document.createElement("button");
    btn.textContent = r.title;
    btn.className = "reward-card modal-opt-btn btn-wood";
    btn.style.width = "100%";
    btn.style.marginBottom = "8px";
    btn.addEventListener("click", () => {
      r.act();
      elModalOverlay.classList.add("hidden");
      loadStage(currentStageIndex);
    });
    elModalOptions.appendChild(btn);
  });

  elModalOverlay.classList.remove("hidden");
}

function showVictoryScreen() {
  stopTimer();
  setAlertOverlay(null);
  elModalTitle.textContent = "【武道圓滿・傲視武林】";
  elModalDesc.textContent = "歷經廿五道奇門殺陣，血月魔神終伏於劍下！殘月照冷泉，江湖從此傳誦俠名。";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const btn = document.createElement("button");
  btn.textContent = "再入江湖（重新挑戰）";
  btn.className = "reward-card modal-opt-btn btn-wood";
  btn.style.width = "100%";
  btn.addEventListener("click", () => {
    elModalOverlay.classList.add("hidden");
    startDungeon();
  });
  elModalOptions.appendChild(btn);
  elModalOverlay.classList.remove("hidden");
}

function handleDefeat() {
  stopTimer();
  setAlertOverlay("red");
  elModalTitle.textContent = "【氣絕力竭・飲恨殘月】";
  elModalDesc.textContent = "真氣耗盡，方陣煞氣反噬。勝敗乃俠客常事，調息凝神方可捲土重來。";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const btn = document.createElement("button");
  btn.textContent = "重整旗鼓，再次破陣";
  btn.className = "reward-card modal-opt-btn btn-wood";
  btn.style.width = "100%";
  btn.addEventListener("click", () => {
    elModalOverlay.classList.add("hidden");
    startDungeon();
  });
  elModalOptions.appendChild(btn);
  elModalOverlay.classList.remove("hidden");
}

function showActionLog(msg) {
  if (elActionLog) elActionLog.textContent = msg;
}

window.addEventListener("DOMContentLoaded", initGame);