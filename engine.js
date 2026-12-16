/**
 * 《殘月江湖》2.5 擴充版本 - 成語副本破陣引擎
 * 遵照規範：嚴格使用安全 DOM API，全無 innerHTML / outerHTML / eval / insertAdjacentHTML
 */

// 異體字/同義詞標準對照雜湊表 (Hash Table)
const IDIOM_SYNONYM_MAP = {
  "虛無飄渺": "虛無縹緲",
  "虛無縹緲": "虛無縹緲",
  "所向披靡": "所向披靡",
  "所向無前": "所向披靡"
};

// 四字成語字庫分層體系 (包含五行屬性定義)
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

// 300+ 正統武道成語擴充庫
const GENERAL_IDIOMS_DICT = new Set([
  "風馳電掣", "落葉知秋", "四海為家", "水落石出", "乘風破浪", "萬馬奔騰", "風起雲湧", "虛無飄渺", "虛無縹緲", "日月無光",
  "百步穿楊", "破釜沉舟", "行雲流水", "柳暗花明", "星火燎原", "如雷貫耳", "草菅人命", "剛柔並濟", "海納百川",
  "亢龍有悔", "氣貫長虹", "金石為開", "勢如破竹", "隻手遮天", "一針見血", "天外有天", "孤掌難鳴", "烽火連天", "無堅不摧",
  "龍騰虎躍", "劍氣長存", "威震江湖", "獨步武林", "氣吞山河", "藏龍臥虎", "深不可測", "出神入化", "爐火純青",
  "登峰造極", "所向披靡", "所向無前", "披荊斬棘", "力挽狂瀾", "翻江倒海", "移山填海", "震古爍今", "絕處逢生",
  "心領神會", "大智若愚", "大巧若拙", "返璞歸真", "神機妙算", "運籌帷幄", "光明磊落", "正氣凜然", "浩然正氣",
  "雷霆萬鈞", "疾風勁草", "百折不撓", "堅韌不拔", "勇往直前", "捨生取義", "精忠報國", "馳騁疆場", "笑傲江湖",
  "百戰百勝", "所向披靡", "威風凜凜", "英勇無畏", "氣勢洶洶", "傲視群雄", "獨占鰲頭", "登堂入室", "融會貫通",
  "大刀闊斧", "雷厲風行", "疾如閃電", "勢不可擋", "力透紙背", "入木三分", "妙筆生花", "心如止水", "穩如泰山",
  "重如泰山", "輕如鴻毛", "氣定神閒", "面不改色", "從容不迫", "遊刃有餘", "駕輕就熟", "爐火純青", "出奇制勝",
  "調虎離山", "聲東擊西", "草木皆兵", "風聲鶴唳", "杯弓蛇影", "暗渡陳倉", "金蟬脫殼", "借刀殺人", "借力打力",
  "後發先至", "先發制人", "動如脫兔", "靜如處子", "矯捷如龍", "行如流水", "勢如破竹", "氣吞萬里", "威震四方",
  "名揚天下", "震驚百里", "名不虛傳", "實至名歸", "技高一籌", "略勝一籌", "超凡入聖", "登峰造極", "返璞歸真",
  "大智若愚", "大巧若拙", "大勇若怯", "大音希聲", "大象無形", "大直若屈", "大巧若拙", "大方無隅", "大器晚成"
]);

const ALL_IDIOMS = [...IDIOMS_TIER_1, ...IDIOMS_TIER_2, ...IDIOMS_TIER_3];

// 干擾字池
const FILLER_CHARS = "龍虎刀劍風雲月火木水土雷乾坤天地日月星辰神魔無極正氣浩然靈霄傲骨縱橫萬劫逍遙寒冰烈炎疾光虛空無常飄渺";

// 25 關架構與五行分佈規劃（每章 5 關）
const DUNGEON_STAGES = [
  // 第 1 ~ 5 關：血影荒廟篇 (4x4)
  { level: 1, name: "巡山暗哨", hp: 120, title: "血影堂雜兵", element: "water", gridSize: 4, image: "assets/scenes/start.jpg" },
  { level: 2, name: "巡邏隊長", hp: 160, title: "血影堂精銳", element: "wood", gridSize: 4, image: "assets/scenes/roof_ambush.jpg" },
  { level: 3, name: "雙鉤伏擊者", hp: 200, title: "暗器高手", element: "metal", gridSize: 4, image: "assets/scenes/statue_stealth.jpg" },
  { level: 4, name: "黑市刺客", hp: 240, title: "無影索命", element: "fire", gridSize: 4, image: "assets/scenes/statue_stealth.jpg" },
  { level: 5, name: "【小王】鐵面修羅", hp: 420, title: "血影堂副堂主", element: "earth", gridSize: 4, isBoss: true, image: "assets/scenes/bamboo_duel.jpg" },
  
  // 第 6 ~ 10 關：洛陽暗流篇 (6x6)
  { level: 6, name: "洛陽地痞頭目", hp: 280, title: "市井惡霸", element: "water", gridSize: 6, image: "assets/scenes/luoyang_tavern.jpg" },
  { level: 7, name: "血影護法先鋒", hp: 320, title: "嗜血煞星", element: "wood", gridSize: 6, image: "assets/scenes/roof_ambush.jpg" },
  { level: 8, name: "幽冥毒使", hp: 360, title: "五毒掌傳人", element: "metal", gridSize: 6, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 9, name: "冷面殺手魁首", hp: 400, title: "奪命修羅", element: "fire", gridSize: 6, image: "assets/scenes/statue_stealth.jpg" },
  { level: 10, name: "【章節Boss】血月魔尊", hp: 650, title: "血影堂大護法", element: "earth", gridSize: 6, isBoss: true, image: "assets/scenes/jianghu_dawn.jpg" },

  // 第 11 ~ 15 關：五毒教分壇篇 (6x6，護體罡氣)
  { level: 11, name: "五毒外壇巡使", hp: 350, title: "毒霧護體", element: "water", gridSize: 6, image: "assets/scenes/start.jpg" },
  { level: 12, name: "百毒蜈蚣長老", hp: 400, title: "罡氣護體", element: "wood", gridSize: 6, image: "assets/scenes/roof_ambush.jpg" },
  { level: 13, name: "赤練毒后", hp: 450, title: "烈毒蝕骨", element: "metal", gridSize: 6, image: "assets/scenes/statue_stealth.jpg" },
  { level: 14, name: "萬毒壇主", hp: 500, title: "毒功深厚", element: "fire", gridSize: 6, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 15, name: "【分壇Boss】毒王宗主", hp: 720, title: "五毒罡氣大成", element: "earth", gridSize: 6, isBoss: true, image: "assets/scenes/luoyang_tavern.jpg" },

  // 第 16 ~ 20 關：黑水蒼茫篇 (8x8，高難盤面)
  { level: 16, name: "黑水暗河水鬼", hp: 420, title: "水底伏擊", element: "water", gridSize: 8, image: "assets/scenes/start.jpg" },
  { level: 17, name: "蒼茫鬼影", hp: 480, title: "幻影迷蹤", element: "wood", gridSize: 8, image: "assets/scenes/roof_ambush.jpg" },
  { level: 18, name: "鐵甲水妖", hp: 540, title: "銅皮鐵骨", element: "metal", gridSize: 8, image: "assets/scenes/statue_stealth.jpg" },
  { level: 19, name: "幽冥鬼母", hp: 600, title: "魂魄震盪", element: "fire", gridSize: 8, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 20, name: "【黑水Boss】蒼茫水魔", hp: 850, title: "黑水深淵統領", element: "earth", gridSize: 8, isBoss: true, image: "assets/scenes/jianghu_dawn.jpg" },

  // 第 21 ~ 25 關：血月總壇・決戰篇 (8x8，終局連戰)
  { level: 21, name: "總壇血卫精銳", hp: 550, title: "血煞刀客", element: "water", gridSize: 8, image: "assets/scenes/start.jpg" },
  { level: 22, name: "血月左右使者", hp: 620, title: "雙煞合璧", element: "wood", gridSize: 8, image: "assets/scenes/roof_ambush.jpg" },
  { level: 23, name: "血影堂護法長老", hp: 700, title: "玄天功高深", element: "metal", gridSize: 8, image: "assets/scenes/statue_stealth.jpg" },
  { level: 24, name: "血魔副教主", hp: 800, title: "血海魔功", element: "fire", gridSize: 8, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 25, name: "【終局Boss】血月魔神・真身", hp: 1200, title: "血月總壇・決戰終焉", element: "earth", gridSize: 8, isBoss: true, isFinal: true, image: "assets/scenes/jianghu_dawn.jpg" }
];

// 五行對照中文與標籤
const ELEMENT_NAMES = {
  metal: "金",
  wood: "木",
  water: "水",
  fire: "火",
  earth: "土"
};

// 核心全域變數擴充
let currentGridCols = 4;
let playerStamina = 100;
let isUltimateReady = false;

let currentStageIndex = 0;
let playerMaxHp = 100;
let playerHp = 100;
let playerAtkBonus = 0;
let playerCombo = 0;
let maxCombo = 0;
let playerInventory = ["青鋒劍", "金創藥"];

let enemyMaxHp = 120;
let enemyHp = 120;
let timeRemaining = 180;
let timerInterval = null;
let isAcupointSealed = false;

// 成語疲勞度 / 重複率追蹤陣列 (最多記錄最近 2 次)
let lastUsedIdioms = [];

// 矩陣資料狀態
let gridChars = [];
let activeIdiomsInGrid = [];
let idiomCharIndexMap = [];
let selectedIndices = [];
let storyData = null;

// DOM 元素參照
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

// 彈跳視窗 DOM
const elModalOverlay = document.getElementById("modal-overlay");
const elModalTitle = document.getElementById("modal-title");
const elModalDesc = document.getElementById("modal-desc");
const elModalOptions = document.getElementById("modal-options");

let elBtnMindEye = null;
let elBtnUltimate = null;
let elElementBadge = null;
let elJianghuTrailBar = null;
let elTrailText = null;

// 初始化遊戲
async function initGame() {
  initUIElements();
  elBtnClear.addEventListener("click", clearSelection);
  await fetchStoryData();
  startDungeon();
}

// 初始化五行靈石徽章與江湖行跡列等 DOM
function initUIElements() {
  const labelWrap = document.querySelector(".progress-label-wrap");
  if (labelWrap) {
    let titleGroup = labelWrap.querySelector(".stage-title-group");
    if (!titleGroup) {
      titleGroup = document.createElement("div");
      titleGroup.className = "stage-title-group";
      if (elStageTitle && elStageTitle.parentNode === labelWrap) {
        labelWrap.insertBefore(titleGroup, elStageTitle);
        titleGroup.appendChild(elStageTitle);
      } else {
        labelWrap.appendChild(titleGroup);
      }
    }

    elElementBadge = document.getElementById("element-badge");
    if (!elElementBadge) {
      elElementBadge = document.createElement("span");
      elElementBadge.id = "element-badge";
      elElementBadge.className = "element-stone-badge water";
      elElementBadge.textContent = "水";
      titleGroup.appendChild(elElementBadge);
    }
  }

  const dungeonHeader = document.querySelector(".dungeon-header");
  if (dungeonHeader) {
    elJianghuTrailBar = document.getElementById("jianghu-trail-bar");
    if (!elJianghuTrailBar) {
      elJianghuTrailBar = document.createElement("div");
      elJianghuTrailBar.id = "jianghu-trail-bar";
      elJianghuTrailBar.className = "jianghu-trail-bar hidden";
      
      elTrailText = document.createElement("span");
      elTrailText.id = "trail-text";
      elTrailText.className = "trail-text";
      elJianghuTrailBar.appendChild(elTrailText);
      
      dungeonHeader.appendChild(elJianghuTrailBar);
    } else {
      elTrailText = document.getElementById("trail-text");
    }
  }

  initTacticalUI();
}

function initTacticalUI() {
  const promptBar = document.querySelector(".combat-prompt-bar");
  if (!promptBar) return;

  let promptActions = promptBar.querySelector(".prompt-actions");
  if (!promptActions) {
    promptActions = document.createElement("div");
    promptActions.className = "prompt-actions";
    promptBar.appendChild(promptActions);
  }

  elBtnMindEye = document.getElementById("btn-mind-eye");
  if (!elBtnMindEye) {
    elBtnMindEye = document.createElement("button");
    elBtnMindEye.id = "btn-mind-eye";
    elBtnMindEye.className = "btn-wood btn-tactical";
    elBtnMindEye.textContent = "👁️ 心眼 ";
    const costTag = document.createElement("span");
    costTag.className = "cost-tag";
    costTag.textContent = "(耗內 20%)";
    elBtnMindEye.appendChild(costTag);
    promptActions.appendChild(elBtnMindEye);
  }

  elBtnUltimate = document.getElementById("btn-ultimate");
  if (!elBtnUltimate) {
    elBtnUltimate = document.createElement("button");
    elBtnUltimate.id = "btn-ultimate";
    elBtnUltimate.className = "btn-wood btn-tactical";
    elBtnUltimate.textContent = "💥 絕學 ";
    const costTag2 = document.createElement("span");
    costTag2.className = "cost-tag";
    costTag2.textContent = "(耗內 50%)";
    elBtnUltimate.appendChild(costTag2);
    promptActions.appendChild(elBtnUltimate);
  }

  elBtnMindEye.addEventListener("click", useMindEye);
  elBtnUltimate.addEventListener("click", toggleUltimate);
  updateStaminaUI();
}

function updateStaminaUI() {
  const staminaPct = Math.max(0, Math.min(100, playerStamina));
  elCorruptFill.style.width = `${staminaPct}%`;
  elCorruptVal.textContent = `${staminaPct}%`;

  const corruptBarLabel = document.querySelector(".gauge-sub-label");
  if (corruptBarLabel) {
    corruptBarLabel.textContent = "內力值：";
  }

  if (elBtnMindEye) {
    if (playerStamina < 20) {
      elBtnMindEye.disabled = true;
      elBtnMindEye.classList.add("btn-disabled");
    } else {
      elBtnMindEye.disabled = false;
      elBtnMindEye.classList.remove("btn-disabled");
    }
  }

  if (elBtnUltimate && !isUltimateReady) {
    if (playerStamina < 50) {
      elBtnUltimate.disabled = true;
      elBtnUltimate.classList.add("btn-disabled");
    } else {
      elBtnUltimate.disabled = false;
      elBtnUltimate.classList.remove("btn-disabled");
    }
  }
}

async function fetchStoryData() {
  try {
    const response = await fetch("data/story.json");
    if (!response.ok) throw new Error("無法載入 story.json");
    storyData = await response.json();
    if (storyData && storyData.initial_state && storyData.initial_state.inventory) {
      playerInventory = [...storyData.initial_state.inventory];
    }
  } catch (err) {
    storyData = {
      scenes: {
        start: {
          title: "01｜殘月荒廟",
          image: "assets/scenes/start.jpg",
          text: "暴雨傾盆，血影堂追兵已至，破窗而出還是屏息藏身？",
          choices: [
            { text: "運起輕功破窗而出", next_scene: "roof_ambush" },
            { text: "藏身神像後方", next_scene: "statue_stealth" }
          ]
        },
        roof_ambush: { title: "02｜雨夜飛簷激戰", image: "assets/scenes/roof_ambush.jpg", text: "青瓦激戰，雙鉤刺客撲擊！", choices: [{ text: "繼續突圍", next_scene: "bamboo_duel" }] },
        statue_stealth: { title: "03｜神像暗格", image: "assets/scenes/statue_stealth.jpg", text: "取得暴雨梨花針！", choices: [{ text: "前往竹林", next_scene: "bamboo_duel" }] },
        bamboo_duel: { title: "04｜斷魂竹林", image: "assets/scenes/bamboo_duel.jpg", text: "鐵面修羅攔路！", choices: [{ text: "迎擊強敵", next_scene: "luoyang_tavern" }] },
        luoyang_tavern: { title: "05｜洛陽酒樓", image: "assets/scenes/luoyang_tavern.jpg", text: "酒樓奇遇！", choices: [{ text: "前往官道", next_scene: "jianghu_dawn" }] },
        jianghu_dawn: { title: "06｜拂曉官道", image: "assets/scenes/jianghu_dawn.jpg", text: "黎明破曉，江湖風雲再起！", choices: [] }
      }
    };
  }
}

function startDungeon() {
  currentStageIndex = 0;
  playerMaxHp = 100;
  playerHp = 100;
  playerStamina = 100;
  playerAtkBonus = 0;
  playerCombo = 0;
  maxCombo = 0;
  isAcupointSealed = false;
  isUltimateReady = false;
  lastUsedIdioms = [];
  if (elBtnUltimate) elBtnUltimate.classList.remove("active-ultimate");
  updateStaminaUI();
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

  elStageTitle.textContent = `第 ${stageData.level} / 25 關：${stageData.name}`;
  elEnemyName.textContent = stageData.name;
  elEnemyStatus.textContent = stageData.title;

  // 更新五行靈石徽章
  if (elElementBadge) {
    const elem = stageData.element || "water";
    elElementBadge.className = `element-stone-badge ${elem}`;
    elElementBadge.textContent = ELEMENT_NAMES[elem] || "水";
  }

  const progressPct = ((stageIndex + 1) / DUNGEON_STAGES.length) * 100;
  elProgressBar.style.width = `${progressPct}%`;

  updateSceneVisual(stageData.image, stageData.name);
  updateStatusUI();
  clearSelection();

  if (stageData.isFinal) {
    showActionLog(`【終局之戰】總壇魔神「${stageData.name}」威壓天地，五行逆亂！`);
  } else if (stageData.isBoss) {
    showActionLog(`【強敵現身】遭遇分壇首領「${stageData.name}」，五行之力激盪！`);
  } else {
    showActionLog(`第 ${stageData.level} 關開始！屬性【${ELEMENT_NAMES[stageData.element]}】，速於方陣中破敵！`);
  }

  generateGridByStage(stageIndex);
  startTimer();
}

function generateGridByStage(stageIndex) {
  while (elMatrixGrid.firstChild) {
    elMatrixGrid.removeChild(elMatrixGrid.firstChild);
  }

  const stageData = DUNGEON_STAGES[stageIndex];
  currentGridCols = stageData.gridSize || 4;
  let numIdioms = currentGridCols === 4 ? 2 : 3;

  let idiomPool = IDIOMS_TIER_1;
  if (stageIndex >= 5 && stageIndex < 10) idiomPool = IDIOMS_TIER_2;
  else if (stageIndex >= 10) idiomPool = IDIOMS_TIER_3;

  const totalCells = currentGridCols * currentGridCols;
  elMatrixGrid.style.setProperty("--grid-cols", currentGridCols);
  elMatrixGrid.className = `matrix-grid grid-cols-${currentGridCols}`;
  elMatrixGrid.setAttribute("data-cols", String(currentGridCols));

  const shuffledIdioms = [...idiomPool].sort(() => 0.5 - Math.random());
  activeIdiomsInGrid = shuffledIdioms.slice(0, numIdioms);

  const cellItems = [];
  activeIdiomsInGrid.forEach((item, idiomIdx) => {
    const chars = item.word.split("");
    chars.forEach((c, charIdx) => {
      cellItems.push({ char: c, idiomIdx: idiomIdx, charIdx: charIdx, isTarget: true });
    });
  });

  while (cellItems.length < totalCells) {
    const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
    cellItems.push({ char: randChar, idiomIdx: -1, charIdx: -1, isTarget: false });
  }

  for (let i = cellItems.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = cellItems[i];
    cellItems[i] = cellItems[j];
    cellItems[j] = temp;
  }

  gridChars = cellItems.map(item => item.char);

  idiomCharIndexMap = activeIdiomsInGrid.map(() => []);
  cellItems.forEach((item, cellIndex) => {
    if (item.isTarget && item.idiomIdx >= 0) {
      idiomCharIndexMap[item.idiomIdx].push({
        index: cellIndex,
        char: item.char,
        charIdx: item.charIdx
      });
    }
  });

  idiomCharIndexMap.forEach(arr => {
    arr.sort((a, b) => a.charIdx - b.charIdx);
  });

  gridChars.forEach((char, index) => {
    const btn = document.createElement("button");
    btn.className = "char-btn";
    btn.textContent = char;
    btn.dataset.index = String(index);
    btn.addEventListener("click", () => handleCharClick(index, btn));
    elMatrixGrid.appendChild(btn);
  });
}

function handleCharClick(index, btnEl) {
  if (isAcupointSealed) {
    showActionLog("【封穴中】氣血逆流，無法選字！");
    return;
  }
  if (btnEl.classList.contains("cleared")) return;

  const existingPos = selectedIndices.indexOf(index);
  if (existingPos !== -1) {
    selectedIndices.splice(existingPos, 1);
    btnEl.classList.remove("selected");
  } else {
    if (selectedIndices.length >= 4) return;
    selectedIndices.push(index);
    btnEl.classList.add("selected");
  }

  renderSelectedText();

  if (selectedIndices.length === 4) {
    verifySelection();
  }
}

function renderSelectedText() {
  if (selectedIndices.length === 0) {
    elSelectedChars.textContent = `（點選下方 ${currentGridCols}×${currentGridCols} 方陣成語出招）`;
    elBtnClear.classList.add("hidden");
  } else {
    const currentWord = selectedIndices.map(i => gridChars[i]).join("");
    elSelectedChars.textContent = currentWord;
    elBtnClear.classList.remove("hidden");
  }
}

function clearSelection() {
  selectedIndices.forEach(idx => {
    const btn = elMatrixGrid.children[idx];
    if (btn) btn.classList.remove("selected");
  });
  selectedIndices = [];
  renderSelectedText();
}

/**
 * 成語判定引擎（含同義字雜湊對照、疲勞度懲罰、五行共鳴加成）
 */
function verifySelection() {
  let typedWord = selectedIndices.map(i => gridChars[i]).join("");
  
  // 異體字/同義字雜湊對照正規化 (Normalization)
  if (IDIOM_SYNONYM_MAP[typedWord]) {
    typedWord = IDIOM_SYNONYM_MAP[typedWord];
  }

  let matchedTarget = ALL_IDIOMS.find(item => item.word === typedWord);
  let isWildIdiom = GENERAL_IDIOMS_DICT.has(typedWord);

  if (matchedTarget || isWildIdiom) {
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;

    let baseDamage = matchedTarget ? 100 : 80;
    let idiomElement = matchedTarget ? matchedTarget.element : "metal";

    // 五行共鳴計算（相符額外提升 +30%）
    const currentStage = DUNGEON_STAGES[currentStageIndex];
    let isResonance = (idiomElement === currentStage.element);
    let resonanceMultiplier = isResonance ? 1.3 : 1.0;

    // 疲勞度 / 重複率防刷機制（若連續兩次使用相同成語，威力遞減 50%）
    let isFatigued = lastUsedIdioms.includes(typedWord);
    let fatigueMultiplier = isFatigued ? 0.5 : 1.0;

    let finalAtk = (baseDamage + playerAtkBonus) * resonanceMultiplier * fatigueMultiplier;
    let damageResult = calculateDamage(finalAtk);
    let damage = damageResult.damage;

    if (currentStageIndex === 4 && playerInventory.includes("暴雨梨花針")) {
      damage += 120;
      showActionLog("【機關外掛】激發背包中的「暴雨梨花針」，穿透護甲造成巨額破甲傷害！");
    }

    enemyHp -= damage;

    // 更新疲勞度追蹤清單（保持最大長度為 2）
    lastUsedIdioms.push(typedWord);
    if (lastUsedIdioms.length > 2) {
      lastUsedIdioms.shift();
    }

    selectedIndices.forEach(idx => {
      const btn = elMatrixGrid.children[idx];
      if (btn) {
        btn.classList.remove("selected");
        const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
        gridChars[idx] = randChar;
        btn.textContent = randChar;
      }
    });

    if (matchedTarget) {
      const foundIdx = activeIdiomsInGrid.findIndex(item => item.word === typedWord);
      if (foundIdx !== -1) {
        activeIdiomsInGrid.splice(foundIdx, 1);
        idiomCharIndexMap.splice(foundIdx, 1);
      }
    }

    selectedIndices = [];
    renderSelectedText();

    let staminaGain = isFatigued ? 8 : 15;
    playerStamina = Math.min(100, playerStamina + staminaGain);

    let feedbackMsg = `【招式奏效】使出【${typedWord}】！造成傷害 ${damage} 點`;
    if (isResonance) feedbackMsg += " 【五行共鳴 +30%】";
    if (isFatigued) feedbackMsg += " ⚠️ 招式過於老套，威力大打折扣！";
    showActionLog(feedbackMsg);

    updateStatusUI();
    updateStaminaUI();

    checkStageClear();
    return;
  }

  // 皆不符：招式失效
  playerCombo = 0;
  triggerDistortionEffect();
  applyDamageToPlayer(10);
  showActionLog(`【招式失效】「${typedWord}」非有效成語，內力與氣血遭受反噬！`);
  clearSelection();
  updateStatusUI();
}

function useMindEye() {
  if (playerStamina < 20) {
    showActionLog("內力不足，無法運轉心眼！");
    return;
  }
  playerStamina -= 20;
  updateStaminaUI();

  highlightNextIdiomChar();
  showActionLog("你運轉『心眼』，洞悉了盤中成語的破綻！");
}

function highlightNextIdiomChar() {
  if (!idiomCharIndexMap || idiomCharIndexMap.length === 0) return;
  const firstTargetGroup = idiomCharIndexMap[0];
  let targetBtn = null;
  const targetIndices = [];

  idiomCharIndexMap.forEach(group => {
    group.forEach(item => targetIndices.push(item.index));
  });

  if (firstTargetGroup && firstTargetGroup.length > 0) {
    for (const item of firstTargetGroup) {
      if (!selectedIndices.includes(item.index)) {
        targetBtn = elMatrixGrid.children[item.index];
        break;
      }
    }
  }

  if (targetBtn) {
    targetBtn.classList.add("hint-glow");
    setTimeout(() => {
      targetBtn.classList.remove("hint-glow");
    }, 3500);
  }

  for (let i = 0; i < elMatrixGrid.children.length; i++) {
    if (!targetIndices.includes(i)) {
      const charBtn = elMatrixGrid.children[i];
      charBtn.classList.add("char-dimmed");
      setTimeout(() => {
        charBtn.classList.remove("char-dimmed");
      }, 2500);
    }
  }
}

function toggleUltimate() {
  if (isUltimateReady) {
    isUltimateReady = false;
    if (elBtnUltimate) elBtnUltimate.classList.remove("active-ultimate");
    showActionLog("你收斂內息，解除絕學蓄勁。");
    updateStaminaUI();
    return;
  }
  if (playerStamina < 50) {
    showActionLog("內力不足，無法施展絕學！");
    return;
  }
  playerStamina -= 50;
  isUltimateReady = true;
  updateStaminaUI();
  if (elBtnUltimate) elBtnUltimate.classList.add("active-ultimate");
  showActionLog("你氣聚丹田，進入『絕學蓄勁』狀態，下擊必暴！");
}

function calculateDamage(baseAtk) {
  let finalDmg = baseAtk + playerAtkBonus;
  let isCrit = false;

  if (isUltimateReady) {
    isCrit = true;
    finalDmg *= 2.0;
    isUltimateReady = false;
    if (elBtnUltimate) elBtnUltimate.classList.remove("active-ultimate");
    showActionLog("💥 絕學發動！雷霆萬鈞，造成 200% 暴擊傷害！");
  }
  return { damage: Math.round(finalDmg), isCrit: isCrit };
}

/**
 * 過關動態短句規則：擊敗敵人後秀出單行精鍊短句，維持 3 秒後自動切入下一關
 */
function showJianghuTrail(stageIndex) {
  const trailSentences = [
    "劍氣破風，你踏著滿地竹葉掠過山徑...",
    "洛陽暗流湧動，你收劍隱入長街陰影...",
    "五毒瘴氣漸散，你運功逼出殘毒繼續前行...",
    "黑水蒼茫，你借一葉輕舟順流破陣...",
    "血月當空，你踏著敵人的殘跡步入總壇深處..."
  ];

  let sentenceIdx = Math.floor(stageIndex / 5) % trailSentences.length;
  let trailMsg = trailSentences[sentenceIdx];

  if (elTrailText && elJianghuTrailBar) {
    elTrailText.textContent = `「${trailMsg}」`;
    elJianghuTrailBar.classList.remove("hidden");
  }

  showActionLog(`【過關】${trailMsg}`);

  setTimeout(() => {
    if (elJianghuTrailBar) {
      elJianghuTrailBar.classList.add("hidden");
    }
    proceedAfterTrail(stageIndex);
  }, 3000);
}

function proceedAfterTrail(stageIndex) {
  if (stageIndex === 4 || stageIndex === 9 || stageIndex === 14 || stageIndex === 19) {
    showAdventureModal(stageIndex + 1);
    return;
  }

  if (stageIndex === 24) {
    showVictoryScreen();
    return;
  }

  currentStageIndex++;
  loadStage(currentStageIndex);
}

function checkStageClear() {
  if (enemyHp <= 0) {
    stopTimer();
    showJianghuTrail(currentStageIndex);
  } else {
    if (activeIdiomsInGrid.length === 0) {
      showActionLog("【陣法演化】方陣成語已破，天地靈氣再聚，新局演變！");
      generateGridByStage(currentStageIndex);
    }
  }
}

function showAdventureModal(clearedStage) {
  elModalTitle.textContent = `【江湖奇遇】第 ${clearedStage} 關大捷`;
  elModalDesc.textContent = "闖過關鍵險關，偶得江湖造化。請從下列三種機緣中擇一：";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const adventureRewards = [
    {
      title: "【高人指點】",
      detail: "恢復 100% 內力值，並獲得後續關卡 +20% 攻擊力加成。",
      apply: () => {
        playerStamina = 100;
        playerAtkBonus += 20;
        updateStaminaUI();
        showActionLog("你獲得高人指點：內力全滿，攻擊力永久提升！");
      }
    },
    {
      title: "【閉關調息】",
      detail: "氣血回復 +50 點，並穩固丹田氣息。",
      apply: () => {
        playerHp = Math.min(playerMaxHp, playerHp + 50);
        showActionLog("你閉關調息：氣血回復 50 點！");
      }
    },
    {
      title: "【神兵淬鍊】",
      detail: "立即啟動一次「免消耗絕學蓄勁」狀態（下一次攻擊直接享有 200% 必暴）。",
      apply: () => {
        isUltimateReady = true;
        if (elBtnUltimate) elBtnUltimate.classList.add("active-ultimate");
        showActionLog("神兵淬鍊完成：獲得免消耗「絕學蓄勁」狀態！");
      }
    }
  ];

  adventureRewards.forEach(rew => {
    const card = document.createElement("button");
    card.className = "reward-card modal-opt-btn";

    const titleDiv = document.createElement("div");
    titleDiv.className = "reward-card-title";
    titleDiv.textContent = rew.title;
    card.appendChild(titleDiv);

    const detailDiv = document.createElement("div");
    detailDiv.className = "reward-card-detail";
    detailDiv.textContent = rew.detail;
    card.appendChild(detailDiv);

    card.addEventListener("click", () => {
      rew.apply();
      updateStatusUI();
      elModalOverlay.classList.add("hidden");
      currentStageIndex++;
      loadStage(currentStageIndex);
    });

    elModalOptions.appendChild(card);
  });

  elModalOverlay.classList.remove("hidden");
}

function startTimer() {
  if (timerInterval) clearInterval(timerInterval);
  updateTimerDisplay();
  timerInterval = setInterval(() => {
    timeRemaining--;
    updateTimerDisplay();
    if (timeRemaining <= 0) {
      handleTimeoutPenalty();
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerDisplay() {
  const mins = Math.floor(timeRemaining / 60);
  const secs = timeRemaining % 60;
  elBattleTimer.textContent = `剩餘時間：${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  if (timeRemaining <= 30) {
    elBattleTimer.style.borderColor = "#ff2222";
    elBattleTimer.style.color = "#ff2222";
  } else {
    elBattleTimer.style.borderColor = "rgba(217, 76, 76, 0.4)";
    elBattleTimer.style.color = "#ff6b6b";
  }
}

function handleTimeoutPenalty() {
  showActionLog("【倒數超時】時間耗盡！敵方猛烈反擊，你氣血受損！");
  applyDamageToPlayer(25);
  timeRemaining = 60;
}

function updateStatusUI() {
  const pPct = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
  elPlayerHpBar.style.width = `${pPct}%`;
  elPlayerHpText.textContent = `${Math.max(0, playerHp)} / ${playerMaxHp}`;

  const ePct = Math.max(0, Math.min(100, (enemyHp / enemyMaxHp) * 100));
  elEnemyHpBar.style.width = `${ePct}%`;
  elEnemyHpText.textContent = `${Math.max(0, enemyHp)} / ${enemyMaxHp}`;

  if (playerCombo > 1) {
    elComboBadge.textContent = `${playerCombo} 連擊！`;
    elComboBadge.classList.remove("hidden");
  } else {
    elComboBadge.classList.add("hidden");
  }

  updateStaminaUI();
}

function updateSceneVisual(imgSrc, stageName) {
  if (!imgSrc) {
    elSceneImage.classList.add("hidden");
    elPlaceholder.classList.remove("hidden");
    elPlaceholder.textContent = `【戰場立繪：${stageName}】`;
    return;
  }
  elSceneImage.src = imgSrc;
  elSceneImage.onload = () => {
    elSceneImage.classList.remove("hidden");
    elPlaceholder.classList.add("hidden");
  };
  elSceneImage.onerror = () => {
    elSceneImage.classList.add("hidden");
    elPlaceholder.classList.remove("hidden");
    elPlaceholder.textContent = `【墨韻交鋒：${stageName} (水墨備援)】`;
  };
}

function applyDamageToPlayer(dmg) {
  playerHp -= dmg;
  updateStatusUI();
  if (playerHp <= 0) {
    handleGameOver();
  }
}

function triggerDistortionEffect() {
  elGameWrapper.classList.add("screen-shake");
  setTimeout(() => {
    elGameWrapper.classList.remove("screen-shake");
  }, 350);
}

function showVictoryScreen() {
  stopTimer();
  elModalTitle.textContent = "【天下無雙・魔障蕩平】";
  elModalDesc.textContent = `你連破 25 重險關，成功攜《玄天劍譜》殘頁突出重圍，斬滅血影堂總壇主「血月魔神」！\n最高達成連擊：${maxCombo} 次！江湖將永傳此段文武雙全之佳話！`;
  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const restartBtn = document.createElement("button");
  restartBtn.className = "reward-card modal-opt-btn";
  const t = document.createElement("div");
  t.className = "reward-card-title";
  t.textContent = "再入江湖・重啟 25 關副本挑戰";
  restartBtn.appendChild(t);
  restartBtn.addEventListener("click", () => {
    elModalOverlay.classList.add("hidden");
    startDungeon();
  });
  elModalOptions.appendChild(restartBtn);
  elModalOverlay.classList.remove("hidden");
}

function handleGameOver(customMsg) {
  stopTimer();
  triggerDistortionEffect();
  elModalTitle.textContent = "力竭身殞・劍斷江湖";
  elModalDesc.textContent = customMsg || `你倒在第 ${currentStageIndex + 1} 關的血泊之中……未能衝破血影堂的層層死局。`;
  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const retryBtn = document.createElement("button");
  retryBtn.className = "reward-card modal-opt-btn";
  const t = document.createElement("div");
  t.className = "reward-card-title";
  t.textContent = "重振旗鼓・再闖副本";
  retryBtn.appendChild(t);
  retryBtn.addEventListener("click", () => {
    elModalOverlay.classList.add("hidden");
    startDungeon();
  });
  elModalOptions.appendChild(retryBtn);
  elModalOverlay.classList.remove("hidden");
}

function showActionLog(msg) {
  elActionLog.textContent = msg;
}

window.addEventListener("DOMContentLoaded", initGame);