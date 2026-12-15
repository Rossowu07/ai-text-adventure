/**
 * 《殘月江湖》2.0 文武合一重構版 - 成語副本破陣引擎
 * 遵照規範：嚴格使用安全 DOM API，全無 innerHTML / outerHTML / eval / insertAdjacentHTML
 */

// 四字成語字庫分層體系
const IDIOMS_TIER_1 = [
  { word: "風馳電掣", desc: "身法如電，連綿疾攻", element: "metal" },
  { word: "落葉知秋", desc: "察覺破綻，精準反制", element: "wood" },
  { word: "四海為家", desc: "悠遊江湖，從容化勁", element: "water" },
  { word: "水落石出", desc: "看穿虛實，重挫要害", element: "water" },
  { word: "乘風破浪", desc: "順勢而為，劍氣連綿", element: "water" },
  { word: "萬馬奔騰", desc: "如浪潮湧，震撼敵陣", element: "earth" }
];

const IDIOMS_TIER_2 = [
  { word: "百步穿楊", desc: "氣勁聚頂，箭無虛發", element: "wood" },
  { word: "破釜沉舟", desc: "置之死地，絕境暴擊", element: "earth" },
  { word: "行雲流水", desc: "招式渾然天成無窒礙", element: "water" },
  { word: "柳暗花明", desc: "險處逢生，回氣破圍", element: "wood" },
  { word: "星火燎原", desc: "微小劍芒，化作火海", element: "fire" },
  { word: "如雷貫耳", desc: "獅子吼音，震盪敵魄", element: "fire" }
];

const IDIOMS_TIER_3 = [
  { word: "亢龍有悔", desc: "至陽掌風，威力驚人", element: "fire" },
  { word: "氣貫長虹", desc: "浩瀚內力，無堅不摧", element: "fire" },
  { word: "金石為開", desc: "精誠所至，破其罡氣", element: "metal" },
  { word: "勢如破竹", desc: "氣魄如虹，招招克敵", element: "wood" },
  { word: "隻手遮天", desc: "掌力霸道，封堵攻勢", element: "fire" },
  { word: "一針見血", desc: "直取罩門，穿透護甲", element: "metal" },
  { word: "天外有天", desc: "玄妙心法，反制敵招", element: "metal" },
  { word: "孤掌難鳴", desc: "借力打力，卸除凶險", element: "earth" }
];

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
let hintCount = 5;       // 提示次數
let restartCount = 5;    // 重啟次數
let isHintActive = false; // 是否正在提示狀態

let currentStageIndex = 0;
let playerMaxHp = 100;
let playerHp = 100;
let playerCorruption = 0; // 內息紊亂 (0~100)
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

// 輔助按鈕動態參考（由 initHelperUI 初始化）
let elBtnHint = null;
let elHintCount = null;
let elBtnRestart = null;
let elRestartCount = null;

// 初始化遊戲
async function initGame() {
  initHelperUI();
  elBtnClear.addEventListener("click", clearSelection);
  await fetchStoryData();
  startDungeon();
}

// 建立或取得提示與重啟按鈕元件（確保 DOM 對齊）
function initHelperUI() {
  const promptBar = document.querySelector(".combat-prompt-bar");
  if (!promptBar) return;

  let promptActions = promptBar.querySelector(".prompt-actions");
  if (!promptActions) {
    promptActions = document.createElement("div");
    promptActions.className = "prompt-actions";
    promptActions.style.display = "flex";
    promptActions.style.gap = "8px";
    promptActions.style.alignItems = "center";
    promptBar.appendChild(promptActions);
  }

  // 提示按鈕
  elBtnHint = promptActions.querySelector(".btn-hint-act");
  if (!elBtnHint) {
    elBtnHint = document.createElement("button");
    elBtnHint.className = "btn-subtle btn-wood btn-hint-act";
    elBtnHint.textContent = "💡 提示 (";
    elHintCount = document.createElement("span");
    elHintCount.textContent = String(hintCount);
    elBtnHint.appendChild(elHintCount);
    const closeBracket = document.createTextNode(")");
    elBtnHint.appendChild(closeBracket);
    promptActions.appendChild(elBtnHint);
  } else {
    elHintCount = elBtnHint.querySelector("span");
  }

  // 重啟按鈕
  elBtnRestart = promptActions.querySelector(".btn-restart-act");
  if (!elBtnRestart) {
    elBtnRestart = document.createElement("button");
    elBtnRestart.className = "btn-subtle btn-wood btn-restart-act";
    elBtnRestart.textContent = "🔄 重啟 (";
    elRestartCount = document.createElement("span");
    elRestartCount.textContent = String(restartCount);
    elBtnRestart.appendChild(elRestartCount);
    const closeBracket2 = document.createTextNode(")");
    elBtnRestart.appendChild(closeBracket2);
    promptActions.appendChild(elBtnRestart);
  } else {
    elRestartCount = elBtnRestart.querySelector("span");
  }

  elBtnHint.addEventListener("click", handleHint);
  elBtnRestart.addEventListener("click", handleRestart);
  updateHelperUI();
}

function updateHelperUI() {
  if (elHintCount) elHintCount.textContent = String(hintCount);
  if (elRestartCount) elRestartCount.textContent = String(restartCount);

  if (elBtnHint) {
    if (hintCount <= 0) {
      elBtnHint.classList.add("btn-disabled");
    } else {
      elBtnHint.classList.remove("btn-disabled");
    }
  }

  if (elBtnRestart) {
    if (restartCount <= 0) {
      elBtnRestart.classList.add("btn-disabled");
    } else {
      elBtnRestart.classList.remove("btn-disabled");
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
            { label: "運起輕功破窗而出", next_scene: "roof_ambush" },
            { label: "藏身神像後方", next_scene: "statue_stealth" }
          ]
        },
        roof_ambush: { title: "02｜雨夜飛簷激戰", image: "assets/scenes/roof_ambush.jpg", text: "青瓦激戰，雙鉤刺客撲擊！", choices: [{ label: "繼續突圍", next_scene: "bamboo_duel" }] },
        statue_stealth: { title: "03｜神像暗格", image: "assets/scenes/statue_stealth.jpg", text: "取得暴雨梨花針！", choices: [{ label: "前往竹林", next_scene: "bamboo_duel" }] },
        bamboo_duel: { title: "04｜斷魂竹林", image: "assets/scenes/bamboo_duel.jpg", text: "鐵面修羅攔路！", choices: [{ label: "迎擊強敵", next_scene: "luoyang_tavern" }] },
        luoyang_tavern: { title: "05｜洛陽酒樓", image: "assets/scenes/luoyang_tavern.jpg", text: "酒樓奇遇！", choices: [{ label: "前往官道", next_scene: "jianghu_dawn" }] },
        jianghu_dawn: { title: "06｜拂曉官道", image: "assets/scenes/jianghu_dawn.jpg", text: "黎明破曉，江湖風雲再起！", is_ending: true, choices: [] }
      }
    };
  }
}

function startDungeon() {
  currentStageIndex = 0;
  playerMaxHp = 100;
  playerHp = 100;
  playerCorruption = 0;
  playerAtkBonus = 0;
  playerCombo = 0;
  maxCombo = 0;
  isAcupointSealed = false;
  hintCount = 5;
  restartCount = 5;
  updateHelperUI();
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
 * 難度自適應矩陣生成函式 generateGridByStage(stageIndex)
 */
function generateGridByStage(stageIndex) {
  while (elMatrixGrid.firstChild) {
    elMatrixGrid.removeChild(elMatrixGrid.firstChild);
  }

  let idiomPool = [];
  let numIdioms = 1;

  if (stageIndex < 3) {
    currentGridCols = 4;
    numIdioms = 1;
    idiomPool = [...IDIOMS_TIER_1];
  } else if (stageIndex < 7) {
    currentGridCols = 6;
    numIdioms = 2;
    idiomPool = [...IDIOMS_TIER_2];
  } else {
    currentGridCols = 8;
    numIdioms = 3;
    idiomPool = [...IDIOMS_TIER_3];
  }

  const totalCells = currentGridCols * currentGridCols;
  elMatrixGrid.style.setProperty("--grid-cols", currentGridCols);
  elMatrixGrid.style.gridTemplateColumns = `repeat(${currentGridCols}, 1fr)`;

  // 隨機抽取指定組數成語
  const shuffledIdioms = [...idiomPool].sort(() => 0.5 - Math.random());
  activeIdiomsInGrid = shuffledIdioms.slice(0, numIdioms);

  // 建立原始字符陣列與所屬標記
  const cellItems = [];
  activeIdiomsInGrid.forEach((item, idiomIdx) => {
    const chars = item.word.split("");
    chars.forEach((c, charIdx) => {
      cellItems.push({ char: c, idiomIdx: idiomIdx, charIdx: charIdx, isTarget: true });
    });
  });

  // 填補干擾字
  while (cellItems.length < totalCells) {
    const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
    cellItems.push({ char: randChar, idiomIdx: -1, charIdx: -1, isTarget: false });
  }

  // Fisher-Yates 洗牌
  for (let i = cellItems.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = cellItems[i];
    cellItems[i] = cellItems[j];
    cellItems[j] = temp;
  }

  gridChars = cellItems.map(item => item.char);

  // 重新建立成語位置索引映射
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

  // 按成語內部順序排序
  idiomCharIndexMap.forEach(arr => {
    arr.sort((a, b) => a.charIdx - b.charIdx);
  });

  // 決定按鈕字級規格
  let fontSizeStyle = "1.25rem";
  if (currentGridCols === 4) fontSizeStyle = "1.75rem";
  else if (currentGridCols === 6) fontSizeStyle = "1.45rem";

  // 渲染 DOM
  gridChars.forEach((char, index) => {
    const btn = document.createElement("button");
    btn.className = "char-btn";
    btn.textContent = char;
    btn.dataset.index = String(index);
    btn.style.fontSize = fontSizeStyle;
    btn.addEventListener("click", () => handleCharClick(index, btn));
    elMatrixGrid.appendChild(btn);
  });
}

function handleCharClick(index, btnEl) {
  if (isAcupointSealed) {
    showActionLog("【封穴中】氣血逆流，遭封穴 3 秒無法選字！");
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

function verifySelection() {
  const typedWord = selectedIndices.map(i => gridChars[i]).join("");
  const matched = ALL_IDIOMS.find(item => item.word === typedWord);

  if (matched) {
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;

    // 連擊倍率計算規範：4x4 基礎80；6x6 第二組成語1.5倍；8x8 第三組成語2.0倍並清除15點走火入魔
    let baseDmg = 80;
    let multiplier = 1.0;

    if (currentGridCols === 6 && playerCombo >= 2) {
      multiplier = 1.5;
    } else if (currentGridCols === 8 && playerCombo >= 3) {
      multiplier = 2.0;
      if (playerCorruption > 0) {
        playerCorruption = Math.max(0, playerCorruption - 15);
        showActionLog("【劍氣縱橫】連續破陣！真氣貫通，走火入魔紊亂值清除 15 點！");
      }
    }

    let damage = Math.floor((baseDmg + playerAtkBonus) * multiplier);

    // 道具加成：暴雨梨花針破甲
    if (currentStageIndex === 4 && playerInventory.includes("暴雨梨花針")) {
      damage += 120;
      showActionLog("【機關外掛】激發背包中的「暴雨梨花針」，穿透護甲造成巨額破甲傷害！");
    }

    enemyHp -= damage;

    // 將已選字符自目標清單中除名
    selectedIndices.forEach(idx => {
      const btn = elMatrixGrid.children[idx];
      if (btn) {
        btn.classList.remove("selected");
        const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
        gridChars[idx] = randChar;
        btn.textContent = randChar;
      }
    });

    // 移除已配對完成的目標成語記錄
    const foundIdx = activeIdiomsInGrid.findIndex(item => item.word === typedWord);
    if (foundIdx !== -1) {
      activeIdiomsInGrid.splice(foundIdx, 1);
      idiomCharIndexMap.splice(foundIdx, 1);
    }

    selectedIndices = [];
    renderSelectedText();

    if (playerCorruption > 0) {
      playerCorruption = Math.max(0, playerCorruption - 5);
    }

    showActionLog(`【招式命中】施展「${matched.word}」（${matched.desc}）！造成 ${damage} 點氣勁傷害！`);
    updateStatusUI();

    checkStageClear();
  } else {
    // 選錯成語懲罰
    playerCombo = 0;
    triggerDistortionEffect();
    increaseCorruption(10);
    applyDamageToPlayer(10);
    showActionLog(`【氣勁紊亂】「${typedWord}」非有效成語！內息紊亂 +10%，受到 10 點反噬！`);
    clearSelection();
    updateStatusUI();
  }
}

/**
 * 提示（Hint）功能邏輯
 */
function handleHint() {
  if (hintCount <= 0) {
    showActionLog("【內息枯竭】提示次數已耗盡，需破關或尋獲奇遇補充！");
    return;
  }

  // 檢查盤面上是否尚有未消除成語
  if (!idiomCharIndexMap || idiomCharIndexMap.length === 0) {
    showActionLog("【法眼明澈】盤中成語已悉數破除，無需提示！");
    return;
  }

  hintCount--;
  updateHelperUI();

  // 取得尚未被完全選出的首組正確成語中「第一個尚未被點擊的字」的 DOM 按鈕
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

  // 干擾字刷淡 2.5 秒
  for (let i = 0; i < elMatrixGrid.children.length; i++) {
    if (!targetIndices.includes(i)) {
      const charBtn = elMatrixGrid.children[i];
      charBtn.classList.add("char-dimmed");
      setTimeout(() => {
        charBtn.classList.remove("char-dimmed");
      }, 2500);
    }
  }

  showActionLog("【心眼明鏡】前輩劍意顯現，盤中殺機破綻已露金光！");
}

/**
 * 重啟（Restart）功能邏輯
 */
function handleRestart() {
  if (restartCount <= 0) {
    showActionLog("【奇門鎖死】重啟次數已耗盡！");
    return;
  }

  restartCount--;
  updateHelperUI();

  clearSelection();
  generateGridByStage(currentStageIndex);

  elMatrixGrid.classList.add("screen-shake");
  setTimeout(() => {
    elMatrixGrid.classList.remove("screen-shake");
  }, 350);

  showActionLog("【逆轉乾坤】運轉真氣打破僵局，奇門方陣重新演化排列！");
}

/**
 * 資源補充函式 replenishAids(hints, restarts)
 */
function replenishAids(hints, restarts) {
  hintCount += hints;
  restartCount += restarts;
  updateHelperUI();
}

/**
 * 通關檢核與結算
 */
function checkStageClear() {
  if (enemyHp <= 0) {
    stopTimer();
    const stageLevel = DUNGEON_STAGES[currentStageIndex].level;
    showActionLog(`【勝利】成功擊潰第 ${stageLevel} 關首領！`);

    // 里程碑獎勵檢查
    if (currentStageIndex === 2 || currentStageIndex === 4 || currentStageIndex === 6) {
      replenishAids(2, 2);
      showActionLog("【境界突破】成功破陣！提示與重啟次數各恢復 2 次！");
    }

    triggerStoryOrRewardModal(stageLevel);
  } else {
    // 若盤面成語全被消除但敵人未死，自動演化新方陣避免死局
    if (activeIdiomsInGrid.length === 0) {
      showActionLog("【陣法演化】方陣成語已破，天地靈氣再聚，新局演變！");
      generateGridByStage(currentStageIndex);
    }
  }
}

/**
 * 劇情節點與奇遇獎勵三選一整合
 */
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
    openRewardModal();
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
    titleDiv.textContent = choice.label;
    optBtn.appendChild(titleDiv);

    if (choice.require_item && !playerInventory.includes(choice.require_item)) {
      optBtn.style.opacity = "0.5";
      const detailDiv = document.createElement("div");
      detailDiv.className = "reward-card-detail";
      detailDiv.textContent = `【需要道具：${choice.require_item} (未持有)】`;
      optBtn.appendChild(detailDiv);
    }

    optBtn.addEventListener("click", () => {
      if (choice.require_item && !playerInventory.includes(choice.require_item)) {
        showActionLog(`【提示】缺少必要道具「${choice.require_item}」，無法執行此選項！`);
        return;
      }

      applyChoiceEffects(choice.effects);
      elModalOverlay.classList.add("hidden");

      if (scene.is_ending) {
        showVictoryScreen();
      } else {
        openRewardModal();
      }
    });

    elModalOptions.appendChild(optBtn);
  });

  elModalOverlay.classList.remove("hidden");
}

/**
 * 奇遇結算三選一寶物（Modal 隨機獎勵池擴充）
 */
function openRewardModal() {
  elModalTitle.textContent = "【江湖奇遇・戰利結算】";
  elModalDesc.textContent = "破陣成功，天道饋贈。請自下列奇遇造化中擇一領悟：";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }

  const rewards = [
    {
      title: "神機妙算",
      detail: "前人兵法精粹，立即回復並增加提示次數 3 次",
      apply: () => {
        replenishAids(3, 0);
        showActionLog("【奇遇得道】融會貫通，提示次數增加 3 次！");
      }
    },
    {
      title: "枯木逢春",
      detail: "枯榮真氣生生不息，立即回復並增加重啟次數 3 次",
      apply: () => {
        replenishAids(0, 3);
        showActionLog("【奇遇得道】枯木逢春，重啟方陣次數增加 3 次！");
      }
    },
    {
      title: "內息充盈",
      detail: "服下百年朱果，氣血回復 30 點，內息紊亂值降低 20%",
      apply: () => {
        playerHp = Math.min(playerMaxHp, playerHp + 30);
        playerCorruption = Math.max(0, playerCorruption - 20);
        showActionLog("【氣息調和】氣血回復 30 點，內息紊亂值降低 20%！");
      }
    }
  ];

  rewards.forEach(r => {
    const card = document.createElement("button");
    card.className = "reward-card modal-opt-btn";

    const titleDiv = document.createElement("div");
    titleDiv.className = "reward-card-title";
    titleDiv.textContent = `🎁 ${r.title}`;
    card.appendChild(titleDiv);

    const detailDiv = document.createElement("div");
    detailDiv.className = "reward-card-detail";
    detailDiv.textContent = r.detail;
    card.appendChild(detailDiv);

    card.addEventListener("click", () => {
      r.apply();
      updateStatusUI();
      elModalOverlay.classList.add("hidden");
      currentStageIndex++;
      loadStage(currentStageIndex);
    });

    elModalOptions.appendChild(card);
  });

  elModalOverlay.classList.remove("hidden");
}

function applyChoiceEffects(effects) {
  if (!effects) return;
  if (effects.hp) {
    playerHp = Math.min(playerMaxHp, playerHp + effects.hp);
  }
  if (effects.stamina) {
    playerAtkBonus += Math.abs(Math.floor(effects.stamina / 2));
  }
  if (effects.add_item) {
    if (!playerInventory.includes(effects.add_item)) {
      playerInventory.push(effects.add_item);
      showActionLog(`【獲得道具】取得秘寶：「${effects.add_item}」！`);
    }
  }
  if (effects.remove_item) {
    const idx = playerInventory.indexOf(effects.remove_item);
    if (idx !== -1) {
      playerInventory.splice(idx, 1);
      showActionLog(`【消耗道具】已使用並消耗：「${effects.remove_item}」`);
    }
  }
  if (effects.add_hint) {
    replenishAids(effects.add_hint, 0);
  }
  if (effects.add_restart) {
    replenishAids(0, effects.add_restart);
  }
  updateStatusUI();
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
  showActionLog("【倒數超時】時間耗盡！敵方猛烈反擊，你氣血大損並心脈受創！");
  applyDamageToPlayer(25);
  increaseCorruption(25);
  timeRemaining = 60;
}

function updateStatusUI() {
  const pPct = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
  elPlayerHpBar.style.width = `${pPct}%`;
  elPlayerHpText.textContent = `${Math.max(0, playerHp)} / ${playerMaxHp}`;

  elCorruptFill.style.width = `${playerCorruption}%`;
  elCorruptVal.textContent = `${playerCorruption}%`;

  const ePct = Math.max(0, Math.min(100, (enemyHp / enemyMaxHp) * 100));
  elEnemyHpBar.style.width = `${ePct}%`;
  elEnemyHpText.textContent = `${Math.max(0, enemyHp)} / ${enemyMaxHp}`;

  if (playerCombo > 1) {
    elComboBadge.textContent = `${playerCombo} 連擊！`;
    elComboBadge.classList.remove("hidden");
  } else {
    elComboBadge.classList.add("hidden");
  }

  if (playerCorruption >= 60) {
    elGameWrapper.classList.add("distorted");
  } else {
    elGameWrapper.classList.remove("distorted");
  }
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

function increaseCorruption(amount) {
  playerCorruption = Math.min(100, playerCorruption + amount);
  if (playerCorruption >= 100) {
    triggerQiDeviationPenalty();
  }
}

function triggerQiDeviationPenalty() {
  isAcupointSealed = true;
  playerHp = Math.max(0, playerHp - 15);
  playerCorruption = 0;
  showActionLog("【走火入魔】內息徹底失控！氣血受創扣除 15 點，俠客強制被封穴 3 秒！");
  updateStatusUI();
  clearSelection();

  if (playerHp <= 0) {
    handleGameOver("走火入魔，氣絕身亡！");
    return;
  }

  setTimeout(() => {
    isAcupointSealed = false;
    showActionLog("【解穴恢復】真氣運通，封穴狀態已解除！");
  }, 3000);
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