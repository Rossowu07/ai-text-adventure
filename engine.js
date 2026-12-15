/**
 * 殘月江湖 - 成語副本闖關戰鬥引擎
 * 遵照規範：不使用 innerHTML、eval()、document.write()，嚴格使用 DOM API。
 */

// 題庫成語字典（四字成語與出招招式註解）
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
  { word: "孤掌難鳴", desc: "借力打力，卸除凶險"
];

// 補底隨機字池
const FILLER_CHARS = "龍虎刀劍風雲月火木水土雷乾坤天地日月星辰神魔無極乾坤正氣浩然靈霄傲骨縱橫萬劫逍遙寒冰烈炎疾光虛空無常飄渺";

// 關卡敵人資料設定（1~10 關）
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

// 狀態變數
let currentStageIndex = 0;
let playerMaxHp = 100;
let playerHp = 100;
let playerCorruption = 0; // 內息紊亂 (0~100)
let playerAtkBonus = 0;
let playerCombo = 0;
let maxCombo = 0;

let enemyMaxHp = 120;
let enemyHp = 120;
let timeRemaining = 180; // 3分鐘 (180秒)
let timerInterval = null;

let gridChars = []; // 8x5 = 40 字
let activeIdiomsInGrid = []; // 本次盤面植入的成語清單
let selectedIndices = []; // 玩家點擊的索引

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

// 彈窗
const elModalOverlay = document.getElementById("modal-overlay");
const elModalTitle = document.getElementById("modal-title");
const elModalDesc = document.getElementById("modal-desc");
const elModalOptions = document.getElementById("modal-options");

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

  // 場景立繪更新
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
  } else {
    elBattleTimer.style.borderColor = "rgba(217, 76, 76, 0.4)";
    elBattleTimer.style.color = "#ff6b6b";
  }
}

function handleTimeoutPenalty() {
  logAction("【倒數超時】時間耗盡！敵方猛烈反擊，你內力耗損，氣血大損並心脈受創！");
  applyDamageToPlayer(25);
  increaseCorruption(25);
  timeRemaining = 60; // 補回 60 秒繼續戰鬥，或直至血量歸零
}

function updateStatusUI() {
  // 玩家氣血
  const pPct = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
  elPlayerHpBar.style.width = `${pPct}%`;
  elPlayerHpText.textContent = `${Math.max(0, playerHp)} / ${playerMaxHp}`;

  // 內息紊亂值
  elCorruptFill.style.width = `${playerCorruption}%`;
  elCorruptVal.textContent = `${playerCorruption}%`;

  // 敵人氣血
  const ePct = Math.max(0, Math.min(100, (enemyHp / enemyMaxHp) * 100));
  elEnemyHpBar.style.width = `${ePct}%`;
  elEnemyHpText.textContent = `${Math.max(0, enemyHp)} / ${enemyMaxHp}`;

  // 連擊數
  if (playerCombo > 1) {
    elComboBadge.textContent = `${playerCombo} 連擊！`;
    elComboBadge.classList.remove("hidden");
  } else {
    elComboBadge.classList.add("hidden");
  }

  // 走火入魔視覺特效 (>=60% 紊亂畫面扭曲)
  if (playerCorruption >= 60) {
    elGameWrapper.classList.add("distorted");
  } else {
    elGameWrapper.classList.remove("distorted");
  }
}

function updateSceneVisual(imgPath, stageName) {
  if (!imgPath) {
    elSceneImage.classList.add("hidden");
    elPlaceholder.classList.remove("hidden");
    elPlaceholder.textContent = `[ 迎擊敵手：${stageName} ]`;
    return;
  }

  elSceneImage.onload = () => {
    elSceneImage.classList.remove("hidden");
    elPlaceholder.classList.add("hidden");
  };
  elSceneImage.onerror = () => {
    elSceneImage.classList.add("hidden");
    elPlaceholder.classList.remove("hidden");
    elPlaceholder.textContent = `[ 迎擊敵手：${stageName} ]`;
  };
  elSceneImage.src = imgPath;
}

/**
 * 生成 8x5 (40格) 文字矩陣：隨機挑選 3~4 個成語植入，其餘位置以武俠文字補滿
 */
function generateMatrix() {
  elMatrixGrid.replaceChildren();
  gridChars = new Array(40).fill("");
  activeIdiomsInGrid = [];
  selectedIndices = [];

  // 隨機選 4 個不重複成語
  const pool = [...IDIOMS_LIBRARY];
  shuffleArray(pool);
  const idiomsToPlant = pool.slice(0, 4);

  // 將選出的成語填入矩陣中空位
  idiomsToPlant.forEach(item => {
    activeIdiomsInGrid.push(item.word);
    const chars = item.word.split("");
    const availableIndices = [];
    for (let i = 0; i < 40; i++) {
      if (gridChars[i] === "") availableIndices.push(i);
    }
    shuffleArray(availableIndices);
    chars.forEach((c, idx) => {
      const slot = availableIndices[idx];
      gridChars[slot] = c;
    });
  });

  // 剩餘空位以補底字填滿
  for (let i = 0; i < 40; i++) {
    if (gridChars[i] === "") {
      const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
      gridChars[i] = randChar;
    }
  }

  // 繪製至 DOM
  for (let i = 0; i < 40; i++) {
    const btn = document.createElement("button");
    btn.className = "char-btn";
    btn.textContent = gridChars[i];
    btn.dataset.index = String(i);
    btn.addEventListener("click", () => onCharClick(i, btn));
    elMatrixGrid.appendChild(btn);
  }
}

function onCharClick(index, btnEl) {
  if (btnEl.classList.contains("cleared")) return;

  const existingPos = selectedIndices.indexOf(index);
  if (existingPos !== -1) {
    // 取消選取該字
    selectedIndices.splice(existingPos, 1);
    btnEl.classList.remove("selected");
  } else {
    if (selectedIndices.length >= 4) {
      // 已選滿 4 字，提示更換
      return;
    }
    selectedIndices.push(index);
    btnEl.classList.add("selected");
  }

  renderSelectedText();

  // 當湊滿 4 字時，自動觸發判定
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
    // 命中有效成語出招！
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;

    // 傷害計算：基底 45 + 攻擊加成 + 連擊加成 (Combo * 8)
    const comboBonus = (playerCombo - 1) * 8;
    const isCrit = playerCombo >= 3 || Math.random() < 0.25;
    let damage = 45 + playerAtkBonus + comboBonus;
    if (isCrit) damage = Math.floor(damage * 1.5);

    enemyHp -= damage;

    // 標記字格為消除態並補充新字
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

    // 成功出招微幅平復走火入魔值
    if (playerCorruption > 0) {
      playerCorruption = Math.max(0, playerCorruption - 4);
    }

    logAction(`【招式命中】施展「${matched.word}」（${matched.desc}）！造成 ${damage} 點${isCrit ? "暴擊" : ""}傷害！`);
    updateStatusUI();

    if (enemyHp <= 0) {
      handleEnemyDefeated();
    }
  } else {
    // 點擊錯誤！連擊中斷，受反噬扣血與增加走火入魔
    playerCombo = 0;
    triggerDistortionEffect();
    applyDamageToPlayer(12);
    increaseCorruption(15);
    logAction(`【氣勁紊亂】「${typedWord}」並非有效成語，內息行岔！受到 12 點反噬傷害！`);
    clearSelection();
    updateStatusUI();
  }
}

function increaseCorruption(amount) {
  playerCorruption = Math.min(100, playerCorruption + amount);
  if (playerCorruption >= 80) {
    logAction("【警告】心脈震盪，走火入魔過深！文字已開始扭曲！");
  }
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
  const currentStage = DUNGEON_STAGES[currentStageIndex];
  logAction(`【勝利】成功擊潰「${currentStage.name}」！`);

  // 判斷是否為第 5 關小王或第 10 關 Boss
  if (currentStage.isFinal) {
    showVictoryScreen();
  } else if (currentStage.isBoss) {
    // 彈出心法／武功三選一獎勵面板
    showBossRewardModal(currentStage.name);
  } else {
    // 普通關卡：50% 機率觸發隨機江湖奇遇，否則直接進下一關
    if (Math.random() < 0.5) {
      showRandomAdventureModal();
    } else {
      showNextStageModal();
    }
  }
}

/**
 * 武功／心法三選一養成面板 (小王或章節Boss)
 */
function showBossRewardModal(bossName) {
  const rewardsPool = [
    {
      title: "【九陽殘篇】至剛純陽氣",
      detail: "基礎攻擊永久 +15，氣血上限提升 30 點並補滿",
      apply: () => {
        playerAtkBonus += 15;
        playerMaxHp += 30;
        playerHp = playerMaxHp;
      }
    },
    {
      title: "【洗髓易筋】平復魔性",
      detail: "走火入魔值立刻歸零，內息紊亂累積速度大幅減緩",
      apply: () => {
        playerCorruption = 0;
      }
    },
    {
      title: "【獨孤九劍殘訣】劍意通明",
      detail: "基礎傷害 +25，成語連擊加成效果翻倍",
      apply: () => {
        playerAtkBonus += 25;
      }
    },
    {
      title: "【凌波微步】浮光掠影",
      detail: "身法飄逸，回滿氣血並恢復神智，攻擊 +10",
      apply: () => {
        playerHp = playerMaxHp;
        playerAtkBonus += 10;
      }
    }
  ];

  shuffleArray(rewardsPool);
  const chosen3 = rewardsPool.slice(0, 3);

  elModalTitle.textContent = `破陣獎勵・悟出神功【擊破 ${bossName}】`;
  elModalDesc.textContent = "強敵已殞，你在其遺物與氣脈交鋒中有所頓悟，請選擇一門心法修煉：";
  elModalOptions.replaceChildren();

  chosen3.forEach(rew => {
    const card = document.createElement("div");
    card.className = "reward-card";
    
    const t = document.createElement("div");
    t.className = "reward-card-title";
    t.textContent = rew.title;
    
    const d = document.createElement("div");
    d.className = "reward-card-detail";
    d.textContent = rew.detail;

    card.appendChild(t);
    card.appendChild(d);
    card.addEventListener("click", () => {
      rew.apply();
      elModalOverlay.classList.add("hidden");
      currentStageIndex++;
      loadStage(currentStageIndex);
    });
    elModalOptions.appendChild(card);
  });

  elModalOverlay.classList.remove("hidden");
}

/**
 * 江湖奇遇事件
 */
function showRandomAdventureModal() {
  const adventures = [
    {
      title: "【江湖奇遇・幽谷古亭】",
      desc: "山徑旁古亭中坐著一位白髮弈棋老者，見你劍帶煞氣，遞來一盞清泉。",
      options: [
        {
          text: "恭敬飲下清泉：平心定氣，內息紊亂 -40%",
          act: () => { playerCorruption = Math.max(0, playerCorruption - 40); }
        },
        {
          text: "向老者請教弈棋殺著：攻擊力 +8",
          act: () => { playerAtkBonus += 8; }
        }
      ]
    },
    {
      title: "【江湖奇遇・荒洞石棺】",
      desc: "誤入前人練功廢窟，石壁刻有玄功殘篇，但石縫間毒瘴瀰漫。",
      options: [
        {
          text: "強行參悟石壁劍招：獲得攻擊 +15，但紊亂增加 20%",
          act: () => { playerAtkBonus += 15; playerCorruption = Math.min(100, playerCorruption + 20); }
        },
        {
          text: "尋採洞口伴生止血靈草：氣血回復 40 點",
          act: () => { playerHp = Math.min(playerMaxHp, playerHp + 40); }
        }
      ]
    }
  ];

  const adv = adventures[Math.floor(Math.random() * adventures.length)];
  elModalTitle.textContent = adv.title;
  elModalDesc.textContent = adv.desc;
  elModalOptions.replaceChildren();

  adv.options.forEach(opt => {
    const btn = document.createElement("div");
    btn.className = "reward-card";
    const t = document.createElement("div");
    t.className = "reward-card-title";
    t.textContent = opt.text;
    btn.appendChild(t);
    btn.addEventListener("click", () => {
      opt.act();
      elModalOverlay.classList.add("hidden");
      currentStageIndex++;
      loadStage(currentStageIndex);
    });
    elModalOptions.appendChild(btn);
  });

  elModalOverlay.classList.remove("hidden");
}

function showNextStageModal() {
  elModalTitle.textContent = "拔劍破關・挺進深處";
  elModalDesc.textContent = `成功掃蕩當前敵人！運轉小周天調息完畢，準備迎擊下一關守衛。`;
  elModalOptions.replaceChildren();

  const nextBtn = document.createElement("div");
  nextBtn.className = "reward-card";
  const t = document.createElement("div");
  t.className = "reward-card-title";
  t.textContent = "繼續闖關（氣血微幅回調 15 點）";
  nextBtn.appendChild(t);
  nextBtn.addEventListener("click", () => {
    playerHp = Math.min(playerMaxHp, playerHp + 15);
    elModalOverlay.classList.add("hidden");
    currentStageIndex++;
    loadStage(currentStageIndex);
  });
  elModalOptions.appendChild(nextBtn);
  elModalOverlay.classList.remove("hidden");
}

function showVictoryScreen() {
  stopTimer();
  elModalTitle.textContent = "【天下無雙・魔障蕩平】";
  elModalDesc.textContent = `你連破十重險關，斬滅血影堂大護法「血月魔尊」！\n最高達成連擊：${maxCombo} 次！江湖將永傳此段文武雙全之佳話！`;
  elModalOptions.replaceChildren();

  const restartBtn = document.createElement("div");
  restartBtn.className = "reward-card";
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

function handleGameOver() {
  stopTimer();
  triggerDistortionEffect();
  elModalTitle.textContent = "力竭身殞・劍斷江湖";
  elModalDesc.textContent = `你倒在第 ${currentStageIndex + 1} 關的血泊之中……未能衝破血影堂的層層死局。`;
  elModalOptions.replaceChildren();

  const retryBtn = document.createElement("div");
  retryBtn.className = "reward-card";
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

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

document.addEventListener("DOMContentLoaded", initGame);