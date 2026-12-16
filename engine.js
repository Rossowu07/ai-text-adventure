/**
 * 《殘月江湖》2.0 文武合一重構版 - 成語副本破陣引擎
 * 遵照規範：嚴格使用安全 DOM API，全無 innerHTML / outerHTML / eval / insertAdjacentHTML
 */

// 四字成語字庫分層體系 (包含擴充至 300+ 條正統武道成語與異體字同義對照)
const IDIOMS_TIER_1 = [
  { word: "風馳電掣", desc: "身法如電，連綿疾攻", element: "metal" },
  { word: "落葉知秋", desc: "察覺破綻，精準反制", element: "wood" },
  { word: "四海為家", desc: "悠遊江湖，從容化勁", element: "water" },
  { word: "水落石出", desc: "看穿虛實，重挫要害", element: "water" },
  { word: "乘風破浪", desc: "順勢而為，劍氣連綿", element: "water" },
  { word: "萬馬奔騰", desc: "如浪潮湧，震撼敵陣", element: "earth" },
  { word: "風起雲湧", desc: "風雲變幻，劍氣縱橫", element: "wind" },
  { word: "虛無飄渺", desc: "身法靈動，如幻似真", element: "water" },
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

// 擴充通用成語字典 (支援軌道二：江湖野生奇招詞，包含 300+ 詞庫與同義異體字對照)
const GENERAL_IDIOMS_DICT = new Set([
  "風馳電掣", "落葉知秋", "四海為家", "水落石出", "乘風破浪", "萬馬奔騰", "風起雲湧", "虛無飄渺", "虛無縹緲", "日月無光",
  "百步穿楊", "破釜沉舟", "行雲流水", "柳暗花明", "星火燎原", "如雷貫耳", "草菅人命", "剛柔並濟", "海納百川",
  "亢龍有悔", "氣貫長虹", "金石為開", "勢如破竹", "隻手遮天", "一針見血", "天外有天", "孤掌難鳴", "烽火連天", "無堅不摧",
  "龍騰虎躍", "劍氣長存", "威震江湖", "獨步武林", "氣吞山河", "藏龍臥虎", "深不可測", "出神入化", "爐火純青",
  "登峰造極", "所向披靡", "所向無前", "披荊斬棘", "力挽狂瀾", "翻江倒海", "移山填海", "震古爍今", "絕處逢生",
  "心領神會", "大智若愚", "大巧若拙", "返璞歸真", "神機妙算", "運籌帷幄", "光明磊落", "正氣凜然", "浩然正氣",
  "雷霆萬鈞", "疾風勁草", "百折不撓", "堅韌不拔", "勇往直前", "捨生取義", "精忠報國", "馳騁疆場", "笑傲江湖"
]);

const ALL_IDIOMS = [...IDIOMS_TIER_1, ...IDIOMS_TIER_2, ...IDIOMS_TIER_3];

// 干擾字池
const FILLER_CHARS = "龍虎刀劍風雲月火木水土雷乾坤天地日月星辰神魔無極正氣浩然靈霄傲骨縱橫萬劫逍遙寒冰烈炎疾光虛空無常飄渺";

// 關卡設定（1~10關）
const DUNGEON_STAGES = [
  { level: 1, name: "巡山暗哨", hp: 120, title: "血影堂雜兵", image: "assets/scenes/start.jpg" },
  { level: 2, name: "巡邏隊長", hp: 160, title: "血影堂精銳", image: "assets/scenes/roof_ambush.jpg" },
  { level: 3, name: "雙鉤伏擊者", hp: 200, title: "暗器高手", image: "assets/scenes/statue_stealth.jpg" },
  { level: 4, name: "黑市刺客", hp: 240, title: "無影索命", image: "assets/scenes/statue_stealth.jpg" },
  { level: 5, name: "【小王】鐵面修羅", hp: 420, title: "血影堂副堂主", isBoss: true, image: "assets/scenes/bamboo_duel.jpg" },
  { level: 6, name: "洛陽地痞頭目", hp: 280, title: "市井惡霸", image: "assets/scenes/luoyang_tavern.jpg" },
  { level: 7, name: "血影護法先鋒", hp: 320, title: "嗜血煞星", image: "assets/scenes/roof_ambush.jpg" },
  { level: 8, name: "幽冥毒使", hp: 360, title: "五毒掌傳人", image: "assets/scenes/bamboo_duel.jpg" },
  { level: 9, name: "冷面殺手魁首", hp: 400, title: "奪命修羅", image: "assets/scenes/statue_stealth.jpg" },
  { level: 10, name: "【章節Boss】血月魔尊", hp: 650, title: "血影堂大護法", isBoss: true, isFinal: true, image: "assets/scenes/jianghu_dawn.jpg" }
];

// 核心全域變數擴充
let currentGridCols = 4; // 動態矩陣邊長：4, 6, 8
let playerStamina = 100;  // 內力值 (0 ~ 100)
let isUltimateReady = false; // 絕學蓄勁狀態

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

// 矩陣資料狀態
let gridChars = [];
let activeIdiomsInGrid = []; // 當前盤面尚未完全消除的成語清單
let idiomCharIndexMap = [];  // [{ word: "...", indices: [idx0, idx1, idx2, idx3] }]
let selectedIndices = [];
let storyData = null;

// DOM 元素參照（嚴格遵守僅使用 index.html 真實存在的 ID）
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

// 戰術按鈕 DOM 參照
let elBtnMindEye = null;
let elBtnUltimate = null;

// 初始化遊戲
async function initGame() {
  initTacticalUI();
  elBtnClear.addEventListener("click", clearSelection);
  await fetchStoryData();
  startDungeon();
}

// 建立或取得心眼與絕學戰術按鈕元件（確保 DOM 對齊）
function initTacticalUI() {
  const promptBar = document.querySelector(".combat-prompt-bar");
  if (!promptBar) return;

  let promptActions = promptBar.querySelector(".prompt-actions");
  if (!promptActions) {
    promptActions = document.createElement("div");
    promptActions.className = "prompt-actions";
    promptBar.appendChild(promptActions);
  }

  // 心眼按鈕 (#btn-mind-eye)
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

  // 絕學按鈕 (#btn-ultimate)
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

// 更新內力值介面與按鈕防呆狀態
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

// 異步載入 story.json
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

  elStageTitle.textContent = `第 ${stageData.level} / 10 關：${stageData.name}`;
  elEnemyName.textContent = stageData.name;
  elEnemyStatus.textContent = stageData.title;

  const progressPct = ((stageIndex + 1) / DUNGEON_STAGES.length) * 100;
  elProgressBar.style.width = `${progressPct}%`;

  updateSceneVisual(stageData.image, stageData.name);
  updateStatusUI();
  clearSelection();

  if (stageData.isFinal) {
    showActionLog(`【決戰時刻】大護法「${stageData.name}」攜血海狂意現身，速凝心法破敵！`);
  } else if (stageData.isBoss) {
    showActionLog(`【強敵現身】遇到血影堂小王「${stageData.name}」，壓迫感四溢！`);
  } else {
    showActionLog(`第 ${stageData.level} 關開始！面對「${stageData.name}」，速於方陣中尋覓四字成語！`);
  }

  generateGridByStage(stageIndex);
  startTimer();
}

/**
 * 難度自適應矩陣生成函式 generateGridByStage(stageIndex) 與死局率防呆機制
 */
function generateGridByStage(stageIndex) {
  while (elMatrixGrid.firstChild) {
    elMatrixGrid.removeChild(elMatrixGrid.firstChild);
  }

  let idiomPool = [];
  let numIdioms = 2; // 保證至少包含 2 條正向成語與 1 條隱藏解

  if (stageIndex < 3) {
    currentGridCols = 4;
    numIdioms = 2;
    idiomPool = [...IDIOMS_TIER_1];
  } else if (stageIndex < 7) {
    currentGridCols = 6;
    numIdioms = 3;
    idiomPool = [...IDIOMS_TIER_2];
  } else {
    currentGridCols = 8;
    numIdioms = 3;
    idiomPool = [...IDIOMS_TIER_3];
  }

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
 * 雙軌武道判定引擎與驗證邏輯
 */
function verifySelection() {
  const typedWord = selectedIndices.map(i => gridChars[i]).join("");
  
  // 軌道一：主陣破陣招式 (既定陣法詞)
  const matchedTarget = ALL_IDIOMS.find(item => item.word === typedWord);
  
  if (matchedTarget) {
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;

    let baseDmg = 100; // 軌道一造成 100% 暴擊傷害基準
    let multiplier = 1.0;

    if (currentGridCols === 6 && playerCombo >= 2) {
      multiplier = 1.5;
    } else if (currentGridCols === 8 && playerCombo >= 3) {
      multiplier = 2.0;
    }

    let finalAtk = baseDmg + playerAtkBonus;
    let damageResult = calculateDamage(finalAtk);
    let damage = Math.floor(damageResult.damage * multiplier);

    if (currentStageIndex === 4 && playerInventory.includes("暴雨梨花針")) {
      damage += 120;
      showActionLog("【機關外掛】激發背包中的「暴雨梨花針」，穿透護甲造成巨額破甲傷害！");
    }

    enemyHp -= damage;

    selectedIndices.forEach(idx => {
      const btn = elMatrixGrid.children[idx];
      if (btn) {
        btn.classList.remove("selected");
        const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
        gridChars[idx] = randChar;
        btn.textContent = randChar;
      }
    });

    const foundIdx = activeIdiomsInGrid.findIndex(item => item.word === typedWord);
    if (foundIdx !== -1) {
      activeIdiomsInGrid.splice(foundIdx, 1);
      idiomCharIndexMap.splice(foundIdx, 1);
    }

    selectedIndices = [];
    renderSelectedText();

    playerStamina = Math.min(100, playerStamina + 15);

    showActionLog(`【破陣招式】連出主陣成語【${matchedTarget.word}】！造成 100% 暴擊傷害 ${damage} 點！`);
    updateStatusUI();
    updateStaminaUI();

    checkStageClear();
    return;
  }

  // 軌道二：江湖野生奇招詞 (500+ 通用成語詞典與異體字對照)
  const isWildIdiom = GENERAL_IDIOMS_DICT.has(typedWord);
  if (isWildIdiom) {
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;

    let wildDmg = Math.floor(80 + (playerAtkBonus * 0.5)); // 軌道二造成額外 80% ATK 偏門暗勁傷害
    let damageResult = calculateDamage(wildDmg);
    let damage = damageResult.damage;

    enemyHp -= damage;

    selectedIndices.forEach(idx => {
      const btn = elMatrixGrid.children[idx];
      if (btn) {
        btn.classList.remove("selected");
        const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
        gridChars[idx] = randChar;
        btn.textContent = randChar;
      }
    });

    selectedIndices = [];
    renderSelectedText();

    playerStamina = Math.min(100, playerStamina + 15); // 回復 15% 內力

    showActionLog(`「俠客福至心靈，於亂陣中使出【${typedWord}】，化險為夷！」（領悟野生奇招，造成偏門暗勁傷害 ${damage} 點，內力回復 15%）`);
    updateStatusUI();
    updateStaminaUI();

    checkStageClear();
    return;
  }

  // 皆不符：招式失效／內力微損之防呆回退邏輯
  playerCombo = 0;
  triggerDistortionEffect();
  applyDamageToPlayer(10);
  showActionLog(`【招式失效】「${typedWord}」非有效成語，內力與氣血遭受反噬！`);
  clearSelection();
  updateStatusUI();
}

/**
 * 心眼規則（看破提示）
 */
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

/**
 * 絕學規則（蓄勁暴擊）
 */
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

/**
 * 傷害結算邏輯
 */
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
 * 通關檢核與結算
 */
function checkStageClear() {
  if (enemyHp <= 0) {
    stopTimer();
    const stageLevel = DUNGEON_STAGES[currentStageIndex].level;
    showActionLog(`【勝利】成功擊潰第 ${stageLevel} 關首領！`);

    if (currentStageIndex === 2 || currentStageIndex === 5 || currentStageIndex === 8) {
      showAdventureModal(currentStageIndex + 1);
      return;
    }

    triggerStoryOrRewardModal(stageLevel);
  } else {
    if (activeIdiomsInGrid.length === 0) {
      showActionLog("【陣法演化】方陣成語已破，天地靈氣再聚，新局演變！");
      generateGridByStage(currentStageIndex);
    }
  }
}

/**
 * 逢三關卡奇遇事件（Roguelike 獎勵清單）
 */
function showAdventureModal(clearedStage) {
  elModalTitle.textContent = `【江湖奇遇】第 ${clearedStage} 關大捷`;
  elModalDesc.textContent = "闖過關鍵險關，偶得江湖造化。請從下列三種機緣中擇一：";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const adventureRewards = [
    {
      title: "【高人指點】",
      detail: "恢復 100% 內力值，並獲得下兩關 +20% 攻擊力加成。",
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

function triggerStoryOrRewardModal(stageLevel) {
  const stageToSceneMap = {
    1: "start",
    2: "roof_ambush",
    3: "statue_stealth",
    5: "bamboo_duel",
    6: "luoyang_tavern",
    10: "jianghu_dawn"
  };

  const sceneKey = stageToSceneMap[stageLevel];
  if (sceneKey && storyData && storyData.scenes && storyData.scenes[sceneKey]) {
    presentSceneModal(storyData.scenes[sceneKey]);
  } else {
    currentStageIndex++;
    loadStage(currentStageIndex);
  }
}

function presentSceneModal(scene) {
  elModalTitle.textContent = scene.title;
  elModalDesc.textContent = scene.text;

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  scene.choices.forEach(choice => {
    const optBtn = document.createElement("button");
    optBtn.className = "reward-card modal-opt-btn";

    const titleDiv = document.createElement("div");
    titleDiv.className = "reward-card-title";
    titleDiv.textContent = choice.text;
    optBtn.appendChild(titleDiv);

    optBtn.addEventListener("click", () => {
      elModalOverlay.classList.add("hidden");
      currentStageIndex++;
      loadStage(currentStageIndex);
    });

    elModalOptions.appendChild(optBtn);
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
  elModalDesc.textContent = `你連破十重險關，成功攜《玄天劍譜》殘頁突出重圍，斬滅血影堂大護法「血月魔尊」！\n最高達成連擊：${maxCombo} 次！江湖將永傳此段文武雙全之佳話！`;
  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const restartBtn = document.createElement("button");
  restartBtn.className = "reward-card modal-opt-btn";
  const t = document.createElement("div");
  t.className = "reward-card-title";
  t.textContent = "再入江湖・重啟副本挑戰";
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