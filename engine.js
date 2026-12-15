/**
 * 殘月江湖 - 成語副本闖關戰鬥引擎 (方案B文武合一落地版)
 * 遵照規範：嚴格使用安全 DOM API 進行頁面渲染與更新。
 */

// 題庫成語字典（四字成語與出招招式註解、五行屬性預留）
const IDIOMS_LIBRARY = [
  { word: "亢龍有悔", desc: "至陽掌風，威力驚人", element: "fire" },
  { word: "風馳電掣", desc: "身法如電，連綿疾攻", element: "metal" },
  { word: "氣貫長虹", desc: "浩瀚內力，無堅不摧", element: "fire" },
  { word: "落葉知秋", desc: "察覺破綻，精準反制", element: "wood" },
  { word: "破釜沉舟", desc: "置之死地，絕境暴擊", element: "earth" },
  { word: "四海為家", desc: "悠遊江湖，從容化勁", element: "water" },
  { word: "百步穿楊", desc: "氣勁聚頂，箭無虛發", element: "wood" },
  { word: "金石為開", desc: "精誠所至，破其罡氣", element: "metal" },
  { word: "萬馬奔騰", desc: "如浪潮湧，震撼敵陣", element: "earth" },
  { word: "乘風破浪", desc: "順勢而為，劍氣連綿", element: "water" },
  { word: "天外有天", desc: "玄妙心法，反制敵招", element: "metal" },
  { word: "水落石出", desc: "看穿虛實，重挫要害", element: "water" },
  { word: "行雲流水", desc: "招式渾然天成無窒礙", element: "water" },
  { word: "柳暗花明", desc: "險處逢生，回氣破圍", element: "wood" },
  { word: "隻手遮天", desc: "掌力霸道，封堵攻勢", element: "fire" },
  { word: "一針見血", desc: "直取罩門，穿透護甲", element: "metal" },
  { word: "如雷貫耳", desc: "獅子吼音，震盪敵魄", element: "fire" },
  { word: "星火燎原", desc: "微小劍芒，化作火海", element: "fire" },
  { word: "勢如破竹", desc: "氣魄如虹，招招克敵", element: "wood" },
  { word: "孤掌難鳴", desc: "借力打力，卸除凶險", element: "earth" }
];

// 補底隨機字池
const FILLER_CHARS = "龍虎刀劍風雲月火木水土雷乾坤天地日月星辰神魔無極乾坤正氣浩然靈霄傲骨縱橫萬劫逍遙寒冰烈炎疾光虛空無常飄渺";

// 關卡敵人資料設定（1~10 關）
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

// 全局模式與狀態變數
let gameMode = 'story'; // 'story' (方案B) 或 'endless' (方案A預留)
let currentStageIndex = 0;
let playerMaxHp = 100;
let playerHp = 100;
let playerCorruption = 0; // 內息紊亂 (0~100)
let playerAtkBonus = 0;
let playerCombo = 0;
let maxCombo = 0;
let playerInventory = ["青鋒劍", "金創藥"]; // 玩家背包初始化

let enemyMaxHp = 120;
let enemyHp = 120;
let timeRemaining = 180; // 3分鐘 (180秒)
let timerInterval = null;
let isAcupointSealed = false; // 走火入魔封穴狀態 (3秒)

let gridChars = []; // 8x5 = 40 字
let activeIdiomsInGrid = []; // 本次盤面植入的成語清單
let selectedIndices = []; // 玩家點擊的索引
let storyData = null; // 從 story.json 載入的劇情資料

// DOM 參照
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

// 彈窗 DOM
const elModalOverlay = document.getElementById("modal-overlay");
const elModalTitle = document.getElementById("modal-title");
const elModalDesc = document.getElementById("modal-desc");
const elModalOptions = document.getElementById("modal-options");

// 初始化遊戲
async function initGame() {
  elBtnClear.addEventListener("click", clearSelection);
  await fetchStoryData();
  startDungeon();
}

// 異步載入 story.json 劇情資料
async function fetchStoryData() {
  try {
    const response = await fetch("data/story.json");
    if (!response.ok) throw new Error("無法載入 story.json");
    storyData = await response.json();
    if (storyData && storyData.initial_state) {
      if (storyData.initial_state.inventory) {
        playerInventory = [...storyData.initial_state.inventory];
      }
    }
  } catch (err) {
    // 若無法載入story.json，建立備援預設結構確保遊戲不崩潰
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
  timeRemaining = 180; // 每關3分鐘

  elStageTitle.textContent = `第 ${stageData.level} / 10 關：${stageData.name}`;
  elEnemyName.textContent = stageData.name;
  elEnemyStatus.textContent = stageData.title;

  // 更新進度條百分比
  const progressPct = ((stageIndex + 1) / DUNGEON_STAGES.length) * 100;
  elProgressBar.style.width = `${progressPct}%`;

  // 場景立繪更新（支援防破圖降級）
  updateSceneVisual(stageData.image, stageData.name);

  // 更新狀態 UI
  updateStatusUI();
  clearSelection();

  // 記錄戰報
  if (stageData.isFinal) {
    logAction(`【決戰時刻】大護法「${stageData.name}」攜血海狂意現身，速凝心法破敵！`);
  } else if (stageData.isBoss) {
    logAction(`【強敵現身】遇到血影堂小王「${stageData.name}」，壓迫感四溢！`);
  } else {
    logAction(`第 ${stageData.level} 關開始！面對「${stageData.name}」，速於方陣中尋找四字成語！`);
  }

  // 生成 8x5 矩陣
  generateMatrix();

  // 啟動倒數計時器
  startTimer();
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
    elBattleTimer.style.animation = "timer-pulse 0.8s infinite alternate";
  } else {
    elBattleTimer.style.borderColor = "rgba(217, 76, 76, 0.4)";
    elBattleTimer.style.color = "#ff6b6b";
    elBattleTimer.style.animation = "none";
  }
}

function handleTimeoutPenalty() {
  logAction("【倒數超時】時間耗盡！敵方猛烈反擊，你內力耗損，氣血大損並心脈受創！");
  applyDamageToPlayer(25);
  increaseCorruption(25);
  timeRemaining = 60; // 延命1分鐘繼續破陣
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

// 防破圖與立繪降級機制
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

/**
 * 8×5 方陣動態洗牌生成 (`generateMatrix`)
 */
function generateMatrix() {
  elMatrixGrid.replaceChildren();
  gridChars = new Array(40).fill("");
  activeIdiomsInGrid = [];
  selectedIndices = [];

  // 1. 隨機選取 4 組不重複成語 (16字)
  const shuffledIdioms = [...IDIOMS_LIBRARY].sort(() => 0.5 - Math.random());
  activeIdiomsInGrid = shuffledIdioms.slice(0, 4);

  let pool = [];
  activeIdiomsInGrid.forEach(item => {
    pool.push(...item.word.split(""));
  });

  // 2. 其餘 24 字用武俠字池補滿至 40 字 (8x5)
  while (pool.length < 40) {
    const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
    pool.push(randChar);
  }

  // 3. 打亂順序並建立按鈕 (嚴格使用 DOM API)
  gridChars = pool.sort(() => 0.5 - Math.random());

  gridChars.forEach((char, index) => {
    const btn = document.createElement("button");
    btn.className = "char-btn";
    btn.textContent = char;
    btn.dataset.index = index;
    btn.addEventListener("click", () => handleCharClick(index, btn));
    elMatrixGrid.appendChild(btn);
  });
}

function handleCharClick(index, btnEl) {
  if (isAcupointSealed) {
    logAction("【封穴中】氣血逆流，遭封穴 3 秒無法選字！");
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
    elSelectedChars.textContent = "（點擊下方 8×5 方陣選取四字成語出招）";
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
  const matched = IDIOMS_LIBRARY.find(item => item.word === typedWord);

  if (matched) {
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;

    // 招式傷害公式：(40 + playerAtkBonus) * (1 + playerCombo * 0.15)
    const rawDmg = (40 + playerAtkBonus) * (1 + (playerCombo - 1) * 0.15);
    const isCrit = playerCombo >= 3 || Math.random() < 0.25;
    let damage = Math.floor(isCrit ? rawDmg * 1.4 : rawDmg);

    // 方案 B 道具外掛加成：若持有「暴雨梨花針」且面對第5關鐵面修羅，造成破甲巨額傷害
    if (currentStageIndex === 4 && playerInventory.includes("暴雨梨花針")) {
      damage += 120;
      logAction("【機關外掛】激發背包中的「暴雨梨花針」，穿透護甲造成巨額破甲傷害！");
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
    selectedIndices = [];
    renderSelectedText();

    if (playerCorruption > 0) {
      playerCorruption = Math.max(0, playerCorruption - 5);
    }

    logAction(`【招式命中】施展「${matched.word}」（${matched.desc}）！造成 ${damage} 點${isCrit ? "暴擊" : ""}傷害！`);
    updateStatusUI();

    if (enemyHp <= 0) {
      handleEnemyDefeated();
    }
  } else {
    // 連續點錯四字組合，內息紊亂值增加 +10%
    playerCombo = 0;
    triggerDistortionEffect();
    increaseCorruption(10);
    applyDamageToPlayer(10);
    logAction(`【氣勁紊亂】「${typedWord}」並非有效成語！內息紊亂 +10%，受到 10 點反噬！`);
    clearSelection();
    updateStatusUI();
  }
}

// 走火入魔懲罰公式與機制 (>= 100% 觸發封穴 3 秒、扣血 15、紊亂歸零)
function increaseCorruption(amount) {
  playerCorruption = Math.min(100, playerCorruption + amount);
  if (playerCorruption >= 100) {
    triggerQiDeviationPenalty();
  }
}

function triggerQiDeviationPenalty() {
  isAcupointSealed = true;
  playerHp = Math.max(0, playerHp - 15);
  playerCorruption = 0; // 歸零重置
  logAction("【走火入魔】內息徹底失控！氣血受創扣除 15 點，俠客強制被封穴 3 秒！");
  updateStatusUI();
  clearSelection();

  if (playerHp <= 0) {
    handleGameOver("走火入魔，氣絕身亡！");
    return;
  }

  setTimeout(() => {
    isAcupointSealed = false;
    logAction("【解穴恢復】真氣運通，封穴狀態已解除！");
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

function handleEnemyDefeated() {
  stopTimer();
  const stageLevel = DUNGEON_STAGES[currentStageIndex].level;
  logAction(`【勝利】成功擊潰第 ${stageLevel} 關首長！`);

  // 銜接 story.json 劇情抉擇節點
  triggerStoryModal(stageLevel);
}

/**
 * 劇情彈窗與數據聯動邏輯 (`triggerStoryModal`)
 * 對應方案 B 規格書關卡節點：1, 2, 3, 5, 6, 10
 */
function triggerStoryModal(stageLevel) {
  stopTimer(); // 凍結倒數計時

  const stageToSceneMap = {
    1: "start",
    2: "roof_ambush",
    3: "statue_stealth",
    5: "bamboo_duel",
    6: "luoyang_tavern",
    10: "jianghu_dawn"
  };

  const sceneKey = stageToSceneMap[stageLevel];
  if (!sceneKey || !storyData || !storyData.scenes[sceneKey]) {
    // 若無對應劇情，直接進入下一關
    currentStageIndex++;
    loadStage(currentStageIndex);
    return;
  }

  const scene = storyData.scenes[sceneKey];

  // DOM 安全渲染彈窗內容
  elModalTitle.textContent = scene.title;
  elModalDesc.textContent = scene.text;

  // 清空舊選項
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

    // 檢查道具需求 (require_item)
    if (choice.require_item && !playerInventory.includes(choice.require_item)) {
      optBtn.style.opacity = "0.5";
      const detailDiv = document.createElement("div");
      detailDiv.className = "reward-card-detail";
      detailDiv.textContent = `【需要道具：${choice.require_item} (未持有)】`;
      optBtn.appendChild(detailDiv);
    }

    optBtn.addEventListener("click", () => {
      // 檢查道具需求防呆
      if (choice.require_item && !playerInventory.includes(choice.require_item)) {
        logAction(`【提示】缺少必要道具「${choice.require_item}」，無法執行此選項！`);
        return;
      }

      applyChoiceEffects(choice.effects);
      elModalOverlay.classList.add("hidden");

      if (scene.is_ending) {
        showVictoryScreen();
      } else {
        currentStageIndex++;
        loadStage(currentStageIndex);
      }
    });

    elModalOptions.appendChild(optBtn);
  });

  elModalOverlay.classList.remove("hidden");
}

function applyChoiceEffects(effects) {
  if (!effects) return;
  if (effects.hp) {
    playerHp = Math.min(playerMaxHp, playerHp + effects.hp);
  }
  if (effects.stamina) {
    // stamina 轉化為內息紊亂抵消或攻擊加成
    playerAtkBonus += Math.abs(Math.floor(effects.stamina / 2));
  }
  if (effects.add_item) {
    if (!playerInventory.includes(effects.add_item)) {
      playerInventory.push(effects.add_item);
      logAction(`【獲得道具】取得秘寶：「${effects.add_item}」！`);
    }
  }
  if (effects.remove_item) {
    const idx = playerInventory.indexOf(effects.remove_item);
    if (idx !== -1) {
      playerInventory.splice(idx, 1);
      logAction(`【消耗道具】已使用並消耗：「${effects.remove_item}」`);
    }
  }
  updateStatusUI();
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

function logAction(msg) {
  elActionLog.textContent = msg;
}

window.addEventListener("DOMContentLoaded", initGame);