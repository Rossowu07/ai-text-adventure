// 靜態資料常數由 data/game_data.js 先行載入：
// ELEMENT_META, ALL_IDIOMS, EXTRA_GENERAL_IDIOMS, GENERAL_IDIOMS_MAP,
// FILLER_CHARS, FALLBACK_STORY, DUNGEON_STAGES, DEFAULT_SLOT_CHARS, PATROL_STORAGE_KEY

let storyData = FALLBACK_STORY;
let currentStageIndex = 0;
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

let isBountyStage = false;
let bountyBackup = null;

const HEART_METHOD_STORAGE_KEY = "wuxia_heart_methods_v1";
let heartMethodState = {
  main: "water",
  sub: "wood"
};

const ELEMENT_GENERATION_MAP = {
  wood: "fire",
  fire: "earth",
  earth: "metal",
  metal: "water",
  water: "wood"
};

const HEART_METHODS_META = {
  water: {
    name: "玄冥凝冰訣",
    element: "water",
    title: "水・玄冥凝冰訣",
    descMain: "主修：打出水屬性有效成語時，延長剩餘時間 5 秒，水系招式威能 +25%。",
    descSub: "輔修：打出水屬性有效成語時，延長剩餘時間 3 秒，水系招式威能 +12%。"
  },
  fire: {
    name: "離火焚天訣",
    element: "fire",
    title: "火・離火焚天訣",
    descMain: "主修：打出火屬性有效成語時，火系傷害 +20% 且施加灼燒 2 回合（每回 15 點）。",
    descSub: "輔修：打出火屬性有效成語時，火系傷害 +10% 且施加灼燒 2 回合（每回 8 點）。"
  },
  wood: {
    name: "枯木逢春訣",
    element: "wood",
    title: "木・枯木逢春訣",
    descMain: "主修：命中有效成語且存活時，回覆 5% 內力與 5 點氣血。",
    descSub: "輔修：命中有效成語且存活時，回覆 3% 內力與 3 點氣血。"
  },
  metal: {
    name: "太白劍心訣",
    element: "metal",
    title: "金・太白劍心訣",
    descMain: "主修：金屬性傷害 +25%；敵方殘血鎖血 1 HP 時，打出金屬性有效成語可直接無視護體斬殺。",
    descSub: "輔修：金屬性傷害 +15%。"
  },
  earth: {
    name: "厚土金剛訣",
    element: "earth",
    title: "土・厚土金剛訣",
    descMain: "主修：每關初始具備 1 層真元護體盾（少林升為 2 層），受傷時疊乘減傷 25%。",
    descSub: "輔修：受傷時疊乘減傷 15%。"
  }
};

let enemyBurnTurns = 0;
let earthShieldCharges = 0;

const SECT_STORAGE_KEY = "wuxia_sect_cabinet_v1";
let jianghuSectProgress = {
  water: 0,
  metal: 0,
  wood: 0,
  wudang: false,
  shaolin: false,
  tangmen: false
};

let patrolProgress = {
  date: "",
  tasks: {
    patrol_water: { current: 0, claimed: false },
    patrol_tactical: { current: 0, claimed: false },
    patrol_bounty: { current: 0, claimed: false }
  },
  finalClaimed: false
};

let elAlertOverlay;
let elStageTitle;
let elElementBadge;
let elBattleTimer;
let elPatrolBanner;
let elBtnHeartMethodModal;
let elPlayerHeartBadges;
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
let elModalContent;
let elModalCloseBtn;
let elModalTitle;
let elModalDesc;
let elModalOptions;

function initDomRefs() {
  elAlertOverlay = document.getElementById("alert-overlay");
  elStageTitle = document.getElementById("dungeon-stage-title");
  elElementBadge = document.getElementById("element-badge");
  elBattleTimer = document.getElementById("battle-timer");
  elPatrolBanner = document.getElementById("patrol-entry-banner");
  elBtnHeartMethodModal = document.getElementById("btn-heart-method-modal");
  elPlayerHeartBadges = document.getElementById("player-heart-badges");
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

  if (elModalOverlay) {
    elModalContent = elModalOverlay.querySelector(".modal-content");
    elModalCloseBtn = document.getElementById("modal-close-btn");
    if (!elModalCloseBtn && elModalContent) {
      elModalCloseBtn = document.createElement("button");
      elModalCloseBtn.id = "modal-close-btn";
      elModalCloseBtn.className = "modal-close-btn hidden";
      elModalCloseBtn.type = "button";
      elModalCloseBtn.setAttribute("aria-label", "關閉視窗");
      elModalCloseBtn.textContent = "✖";
      elModalContent.insertBefore(elModalCloseBtn, elModalContent.firstChild);
    }
  }

  if (elPatrolBanner) {
    elPatrolBanner.setAttribute("role", "button");
    elPatrolBanner.setAttribute("tabindex", "0");
    elPatrolBanner.setAttribute("aria-label", "開啟六扇門巡檢面板");
  }
}

function loadHeartMethodState() {
  try {
    const raw = localStorage.getItem(HEART_METHOD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.main && parsed.sub) {
        if (parsed.main !== parsed.sub && HEART_METHODS_META[parsed.main] && HEART_METHODS_META[parsed.sub]) {
          heartMethodState.main = parsed.main;
          heartMethodState.sub = parsed.sub;
          return;
        }
      }
    }
  } catch (e) {
    // 忽略讀取例外
  }
  heartMethodState = { main: "water", sub: "wood" };
  saveHeartMethodState();
}

function saveHeartMethodState() {
  try {
    localStorage.setItem(HEART_METHOD_STORAGE_KEY, JSON.stringify(heartMethodState));
  } catch (e) {
    // 忽略儲存例外
  }
}

function updateHeartMethodBadgesUI() {
  if (!elPlayerHeartBadges) return;
  while (elPlayerHeartBadges.firstChild) {
    elPlayerHeartBadges.removeChild(elPlayerHeartBadges.firstChild);
  }

  const mainMeta = HEART_METHODS_META[heartMethodState.main] || HEART_METHODS_META.water;
  const subMeta = HEART_METHODS_META[heartMethodState.sub] || HEART_METHODS_META.wood;
  const isResonant = (ELEMENT_GENERATION_MAP[heartMethodState.sub] === heartMethodState.main);

  const mainSlot = document.createElement("span");
  mainSlot.className = "heart-badge-slot main-slot";
  mainSlot.setAttribute("title", "主修心法（天位）");
  mainSlot.textContent = `主：${mainMeta.title}`;
  elPlayerHeartBadges.appendChild(mainSlot);

  const subSlot = document.createElement("span");
  subSlot.className = "heart-badge-slot sub-slot";
  subSlot.setAttribute("title", "輔修心法（地位）");
  subSlot.textContent = `輔：${subMeta.title}`;
  elPlayerHeartBadges.appendChild(subSlot);

  if (isResonant) {
    const resonanceBadge = document.createElement("span");
    resonanceBadge.className = "heart-badge-resonance";
    resonanceBadge.setAttribute("title", "五行相生狀態：輔生主，主系威力 +20%");
    resonanceBadge.textContent = "【五行相生 +20%】";
    elPlayerHeartBadges.appendChild(resonanceBadge);
  }
}

function renderHeartMethodModal() {
  if (isStageEnded) return;
  if (!elModalOverlay || !elModalTitle || !elModalDesc || !elModalOptions) return;

  if (elModalCloseBtn) {
    elModalCloseBtn.classList.remove("hidden");
    elModalCloseBtn.onclick = closeModal;
  }

  if (elModalContent) {
    elModalContent.classList.add("parchment-theme");
  }

  elModalTitle.textContent = "☯️ 心法周天譜";
  elModalTitle.style.color = "";
  elModalTitle.style.marginBottom = "";

  const isResonant = (ELEMENT_GENERATION_MAP[heartMethodState.sub] === heartMethodState.main);
  elModalDesc.textContent = `當前天位（主修）：${HEART_METHODS_META[heartMethodState.main].title} ｜ 地位（輔修）：${HEART_METHODS_META[heartMethodState.sub].title}${isResonant ? " ｜ 【五行相生 +20%】啟動中" : ""}`;
  elModalDesc.style.color = "";
  elModalDesc.style.marginBottom = "";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }
  elModalOptions.style.display = "block";

  const cardGrid = document.createElement("div");
  cardGrid.className = "heart-method-card-grid";

  const elementKeys = ["water", "fire", "wood", "metal", "earth"];

  elementKeys.forEach(elemKey => {
    const meta = HEART_METHODS_META[elemKey];
    const isMain = (heartMethodState.main === elemKey);
    const isSub = (heartMethodState.sub === elemKey);

    const card = document.createElement("div");
    card.className = "heart-method-item-card";
    if (isMain) card.classList.add("is-main");
    if (isSub) card.classList.add("is-sub");

    const header = document.createElement("div");
    header.className = "hm-card-header";

    const titleSpan = document.createElement("span");
    titleSpan.className = "hm-card-title";
    titleSpan.textContent = meta.title;
    header.appendChild(titleSpan);

    if (isMain) {
      const badge = document.createElement("span");
      badge.className = "hm-role-badge main";
      badge.textContent = "主修（天位）";
      header.appendChild(badge);
    } else if (isSub) {
      const badge = document.createElement("span");
      badge.className = "hm-role-badge sub";
      badge.textContent = "輔修（地位）";
      header.appendChild(badge);
    }

    card.appendChild(header);

    const descP = document.createElement("p");
    descP.className = "hm-card-desc";
    descP.textContent = `${meta.descMain}\n${meta.descSub}`;
    card.appendChild(descP);

    const actions = document.createElement("div");
    actions.className = "hm-card-actions";

    if (!isMain) {
      const setMainBtn = document.createElement("button");
      setMainBtn.type = "button";
      setMainBtn.className = "btn-wood";
      setMainBtn.style.flex = "1";
      setMainBtn.textContent = isSub ? "與主修互換" : "設為主修";
      setMainBtn.addEventListener("click", () => {
        if (isSub) {
          [heartMethodState.main, heartMethodState.sub] = [heartMethodState.sub, heartMethodState.main];
        } else {
          heartMethodState.main = elemKey;
        }
        saveHeartMethodState();
        updateHeartMethodBadgesUI();
        renderHeartMethodModal();
        showTrailMessage(`心法調息完成：主修切換為【${meta.name}】`);
      });
      actions.appendChild(setMainBtn);
    }

    if (!isSub) {
      const setSubBtn = document.createElement("button");
      setSubBtn.type = "button";
      setSubBtn.className = "btn-wood";
      setSubBtn.style.flex = "1";
      setSubBtn.textContent = isMain ? "與輔修互換" : "設為輔修";
      setSubBtn.addEventListener("click", () => {
        if (isMain) {
          [heartMethodState.main, heartMethodState.sub] = [heartMethodState.sub, heartMethodState.main];
        } else {
          heartMethodState.sub = elemKey;
        }
        saveHeartMethodState();
        updateHeartMethodBadgesUI();
        renderHeartMethodModal();
        showTrailMessage(`心法調息完成：輔修切換為【${meta.name}】`);
      });
      actions.appendChild(setSubBtn);
    }

    card.appendChild(actions);
    cardGrid.appendChild(card);
  });

  elModalOptions.appendChild(cardGrid);
  elModalOverlay.classList.remove("hidden");
}

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function loadPatrolProgress() {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(PATROL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.date === today && parsed.tasks) {
        patrolProgress = parsed;
        return;
      }
    }
  } catch (e) {
    // 忽略讀取例外
  }

  patrolProgress = {
    date: today,
    tasks: {
      patrol_water: { current: 0, claimed: false },
      patrol_tactical: { current: 0, claimed: false },
      patrol_bounty: { current: 0, claimed: false }
    },
    finalClaimed: false
  };
  savePatrolProgress();
}

function savePatrolProgress() {
  try {
    localStorage.setItem(PATROL_STORAGE_KEY, JSON.stringify(patrolProgress));
  } catch (e) {
    // 忽略儲存例外
  }
}

function loadSectProgress() {
  try {
    const raw = localStorage.getItem(SECT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        jianghuSectProgress = {
          water: Number(parsed.water) || 0,
          metal: Number(parsed.metal) || 0,
          wood: Number(parsed.wood) || 0,
          wudang: Boolean(parsed.wudang),
          shaolin: Boolean(parsed.shaolin),
          tangmen: Boolean(parsed.tangmen)
        };
        return;
      }
    }
  } catch (e) {
    // 忽略讀取例外
  }
  jianghuSectProgress = {
    water: 0,
    metal: 0,
    wood: 0,
    wudang: false,
    shaolin: false,
    tangmen: false
  };
  saveSectProgress();
}

function saveSectProgress() {
  try {
    localStorage.setItem(SECT_STORAGE_KEY, JSON.stringify(jianghuSectProgress));
  } catch (e) {
    // 忽略儲存例外
  }
}

function accumulateSectProgress(element) {
  if (element !== "water" && element !== "metal" && element !== "wood") return;
  jianghuSectProgress[element] = (jianghuSectProgress[element] || 0) + 1;

  if (element === "water" && jianghuSectProgress.water >= 10 && !jianghuSectProgress.wudang) {
    jianghuSectProgress.wudang = true;
    saveSectProgress();
    showTrailMessage("江湖聲望大振，解鎖【武當派】傳世心法！");
  } else if (element === "metal" && jianghuSectProgress.metal >= 10 && !jianghuSectProgress.shaolin) {
    jianghuSectProgress.shaolin = true;
    saveSectProgress();
    showTrailMessage("江湖聲望大振，解鎖【少林寺】傳世心法！");
  } else if (element === "wood" && jianghuSectProgress.wood >= 10 && !jianghuSectProgress.tangmen) {
    jianghuSectProgress.tangmen = true;
    saveSectProgress();
    showTrailMessage("江湖聲望大振，解鎖【唐門】傳世心法！");
  } else {
    saveSectProgress();
  }
}

function applyEndOfTurnPassives() {
  if (playerHp > 0 && playerHp < playerMaxHp) {
    let healVal = 0;
    if (heartMethodState.main === "wood") healVal += 5;
    if (heartMethodState.sub === "wood") healVal += 3;
    if (healVal > 0) {
      playerHp = Math.min(playerMaxHp, playerHp + healVal);
      updateTrailBarOrLogIfAny(`【五行心法】枯木逢春訣運轉，氣血回覆 ${healVal} 點！`);
    }
  }
}

function updateTrailBarOrLogIfAny(msg) {
  showTrailMessage(msg);
}

function renderSectCabinetModal(returnToVictory = false) {
  if (!elModalOverlay || !elModalTitle || !elModalDesc || !elModalOptions) return;

  if (elModalCloseBtn) {
    if (isStageEnded && returnToVictory) {
      elModalCloseBtn.classList.add("hidden");
    } else {
      elModalCloseBtn.classList.remove("hidden");
      elModalCloseBtn.onclick = closeModal;
    }
  }

  if (elModalContent) {
    elModalContent.classList.add("parchment-theme");
  }

  elModalTitle.textContent = "🏛️ 門派心法閣";
  elModalTitle.style.color = "";
  elModalTitle.style.marginBottom = "";

  elModalDesc.textContent = "匯聚五行成語造詣，解鎖武林三大宗門傳世被動心法：";
  elModalDesc.style.color = "";
  elModalDesc.style.marginBottom = "";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }
  elModalOptions.style.display = "block";

  const sects = [
    {
      id: "wudang",
      name: "武當派・真武太極水韻",
      elemKey: "water",
      elemLabel: "水行",
      current: jianghuSectProgress.water,
      unlocked: jianghuSectProgress.wudang,
      desc: "水系成語累積達 10 次解鎖。聯動水心法：延時額外 +3 秒且水系成語傷害再額外 +15%。"
    },
    {
      id: "shaolin",
      name: "少林寺・達摩金剛禪意",
      elemKey: "metal",
      elemLabel: "金/土行",
      current: jianghuSectProgress.metal,
      unlocked: jianghuSectProgress.shaolin,
      desc: "金系成語累積達 10 次解鎖。聯動土心法：初始護盾升級為 2 層；聯動金心法：主修傷害再額外 +10%。"
    },
    {
      id: "tangmen",
      name: "唐門・千機回春妙訣",
      elemKey: "wood",
      elemLabel: "木行",
      current: jianghuSectProgress.wood,
      unlocked: jianghuSectProgress.tangmen,
      desc: "木系成語累積達 10 次解鎖。聯動木心法：每回合額外再回復 +5% 內力。"
    }
  ];

  sects.forEach(sect => {
    const card = document.createElement("div");
    card.className = "parchment-task-card";

    const header = document.createElement("div");
    header.className = "task-card-header";

    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = sect.name;

    const progress = document.createElement("span");
    progress.className = "task-progress-tag";
    progress.textContent = `[${Math.min(10, sect.current)}/10]`;

    header.appendChild(title);
    header.appendChild(progress);

    const desc = document.createElement("p");
    desc.className = "task-desc";
    desc.textContent = sect.desc;

    card.appendChild(header);
    card.appendChild(desc);

    if (sect.unlocked) {
      const stamp = document.createElement("div");
      stamp.className = "stamp-claimed";
      stamp.textContent = "已解鎖";
      card.appendChild(stamp);
    }

    elModalOptions.appendChild(card);
  });

  const footerActions = document.createElement("div");
  footerActions.style.display = "flex";
  footerActions.style.gap = "8px";
  footerActions.style.marginTop = "12px";

  if (isStageEnded && returnToVictory) {
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "btn-wood";
    backBtn.style.flex = "1";
    backBtn.textContent = "返回通關結算";
    backBtn.addEventListener("click", () => {
      closeModal();
      checkStageClear();
    });
    footerActions.appendChild(backBtn);

    const restartBtn = document.createElement("button");
    restartBtn.type = "button";
    restartBtn.className = "btn-wood";
    restartBtn.style.flex = "1";
    restartBtn.textContent = "再戰江湖（重新開始）";
    restartBtn.addEventListener("click", () => {
      closeModal();
      resetGame();
    });
    footerActions.appendChild(restartBtn);
  } else {
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "btn-wood";
    closeBtn.style.width = "100%";
    closeBtn.textContent = "關閉心法閣";
    closeBtn.addEventListener("click", closeModal);
    footerActions.appendChild(closeBtn);
  }

  elModalOptions.appendChild(footerActions);
  elModalOverlay.classList.remove("hidden");
}

function getCompletedPatrolCount() {
  const pTasks = (storyData.patrol_system && storyData.patrol_system.tasks) || FALLBACK_STORY.patrol_system.tasks;
  let count = 0;
  pTasks.forEach(task => {
    const progress = patrolProgress.tasks[task.id];
    if (progress && progress.current >= task.target) {
      count++;
    }
  });
  return count;
}

function updatePatrolBanner() {
  if (!elPatrolBanner) return;
  const count = getCompletedPatrolCount();
  if (count >= 3 && patrolProgress.finalClaimed) {
    elPatrolBanner.textContent = "【六扇門巡檢令：已完犒 (3/3)】";
  } else if (count >= 3) {
    elPatrolBanner.textContent = "【六扇門巡檢令：犒賞待領 (3/3)】";
  } else {
    elPatrolBanner.textContent = `【六扇門巡檢令：待發 (${count}/3)】`;
  }
}

function notifyTaskProgress(type, amount = 1) {
  const pTasks = (storyData.patrol_system && storyData.patrol_system.tasks) || FALLBACK_STORY.patrol_system.tasks;
  let changed = false;

  pTasks.forEach(task => {
    if (task.type === type) {
      if (!patrolProgress.tasks[task.id]) {
        patrolProgress.tasks[task.id] = { current: 0, claimed: false };
      }
      const item = patrolProgress.tasks[task.id];
      if (item.current < task.target) {
        item.current = Math.min(task.target, item.current + amount);
        changed = true;
        if (item.current >= task.target) {
          showTrailMessage(`六扇門巡檢完成：${task.title}！`);
        }
      }
    }
  });

  if (changed) {
    savePatrolProgress();
    updatePatrolBanner();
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
  const targetTime = Date.now() + (timeLeft * 1000);
  if (elBattleTimer) elBattleTimer.textContent = formatTimer(timeLeft);

  timerInterval = setInterval(() => {
    if (isStageEnded) {
      stopTimer();
      return;
    }
    timeLeft = Math.max(0, Math.ceil((targetTime - Date.now()) / 1000));
    if (elBattleTimer) elBattleTimer.textContent = formatTimer(timeLeft);
    syncDangerOverlay();

    if (timeLeft <= 0) {
      stopTimer();
      isStageEnded = true;
      if (isBountyStage) {
        showDefeatModal("限時已至！採花蜂・段七踏水遁逃，通緝緝拿功虧一簣。");
      } else {
        showDefeatModal("限時已到，氣空力盡，遭敵陣反撲落敗！");
      }
    }
  }, 250);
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
    if (isBountyStage) {
      elClimateDesc.textContent = "寒江霧鎖生效：水屬性威能額外加成 50%，黑霧遮蔽字盤！";
    } else {
      elClimateDesc.textContent = meta.desc;
    }
  }
  if (elSlotsWrapper) {
    elSlotsWrapper.classList.remove("metal", "wood", "water", "fire", "earth");
    elSlotsWrapper.classList.add(element);
  }
}

function updateStatusUI() {
  const stage = isBountyStage
    ? { enemy: "採花蜂・段七", title: "特別通緝犯", stage: 0 }
    : (DUNGEON_STAGES[currentStageIndex] || DUNGEON_STAGES[0]);

  const progressPct = isBountyStage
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

function generateMatrixGrid(gridSize, element, resetStageFlags = true) {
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

  if (isBountyStage) {
    const allCoords = [];
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        allCoords.push({ r, c });
      }
    }
    allCoords.sort(() => Math.random() - 0.5);
    const mistTarget = Math.min(4, allCoords.length);
    for (let i = 0; i < mistTarget; i++) {
      const coord = allCoords[i];
      matrix[coord.r][coord.c].isMist = true;
    }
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
      tileDiv.className = "matrix-tile char-cell";
      if (tile.selected) {
        tileDiv.classList.add("selected");
      }

      if (tile.isMist && !tile.selected) {
        tileDiv.classList.add("mist-covered");
        tileDiv.textContent = "?";
      } else {
        tileDiv.classList.remove("mist-covered");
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
  if (currentPath.length >= 4) return;

  const tile = gridMatrix[r][c];
  if (!tile) return;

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

  const wasMist = Boolean(tile.isMist);
  if (wasMist) {
    tile.isMist = false;
  }

  tile.selected = true;
  currentPath.push({ r, c, char: tile.char });
  renderGridBoard(gridMatrix);
  updateSlotsDisplay();

  if (wasMist) {
    const tiles = elMatrixGrid.querySelectorAll(".matrix-tile");
    tiles.forEach(el => {
      if (Number(el.dataset.r) === r && Number(el.dataset.c) === c) {
        el.classList.remove("fog-dispelled");
        void el.offsetWidth;
        el.classList.add("fog-dispelled");
      }
    });
    updateActionLog("你運起內力，一掌震散寒江濃霧！");
  }

  if (currentPath.length === 4) {
    if (elSlotsWrapper) elSlotsWrapper.classList.add("pulse-complete");
    setTimeout(() => {
      if (elSlotsWrapper) elSlotsWrapper.classList.remove("pulse-complete");
      verifySelection();
    }, 180);
  }
}

function applyDamageToPlayer(amount) {
  let actualDmg = amount;

  if (earthShieldCharges > 0) {
    earthShieldCharges--;
    updateStatusUI();
    updateActionLog("【真元護體盾】抵擋反噬！");
    return 0;
  }

  if (jianghuSectProgress.shaolin) {
    actualDmg = Math.max(1, Math.round(actualDmg * 0.85));
  }

  if (heartMethodState.main === "earth") {
    actualDmg = Math.max(1, Math.round(actualDmg * 0.75));
  } else if (heartMethodState.sub === "earth") {
    actualDmg = Math.max(1, Math.round(actualDmg * 0.85));
  }

  playerHp = Math.max(0, playerHp - actualDmg);
  flashOverlay("red");
  return actualDmg;
}

function applyHeartMethodCombatEffect(damage, idiomElement) {
  let finalDmg = damage;
  let extraLogs = [];

  const isResonant = (ELEMENT_GENERATION_MAP[heartMethodState.sub] === heartMethodState.main);
  if (isResonant && idiomElement && heartMethodState.main === idiomElement) {
    finalDmg = Math.round(finalDmg * 1.2);
    extraLogs.push("【五行相生 +20%】");
  }

  if (idiomElement === "water") {
    let addSec = 0;
    if (heartMethodState.main === "water") {
      addSec = 5;
      finalDmg = Math.round(finalDmg * 1.25);
    } else if (heartMethodState.sub === "water") {
      addSec = 3;
      finalDmg = Math.round(finalDmg * 1.12);
    }

    if (jianghuSectProgress.wudang && heartMethodState.main === "water") {
      addSec += 3;
      finalDmg = Math.round(finalDmg * 1.15);
      extraLogs.push("【武當・真武太極水韻】水系延時額外 +3 秒，威能再增 15%！");
    }

    if (addSec > 0) {
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      const currentTargetTime = Date.now() + (timeLeft * 1000);
      const newTargetTime = currentTargetTime + (addSec * 1000);
      timeLeft = Math.max(0, Math.ceil((newTargetTime - Date.now()) / 1000));
      if (elBattleTimer) elBattleTimer.textContent = formatTimer(timeLeft);
      startTimer();
      extraLogs.push(`【五行心法】玄冥凝冰訣運轉，剩餘時間延長 ${addSec} 秒！`);
    }
  }

  if (idiomElement === "fire") {
    if (heartMethodState.main === "fire") {
      finalDmg = Math.round(finalDmg * 1.2);
      enemyBurnTurns = 2;
      extraLogs.push("【五行心法】離火焚天訣主修，火系威力 +20% 且燃燒敵方 2 回合！");
    } else if (heartMethodState.sub === "fire") {
      finalDmg = Math.round(finalDmg * 1.1);
      enemyBurnTurns = 2;
      extraLogs.push("【五行心法】離火焚天訣輔修，火系威力 +10% 且燃燒敵方 2 回合！");
    }
  }

  if (idiomElement === "metal") {
    if (heartMethodState.main === "metal") {
      let metalMult = 1.25;
      if (jianghuSectProgress.shaolin) {
        metalMult += 0.10;
        extraLogs.push("【少林・達摩金剛禪意】金心法主修威力再增 10%（總計 +35%）！");
      }
      finalDmg = Math.round(finalDmg * metalMult);
      extraLogs.push("【五行心法】太白劍心訣主修，金氣銳金爆發！");
    } else if (heartMethodState.sub === "metal") {
      finalDmg = Math.round(finalDmg * 1.15);
      extraLogs.push("【五行心法】太白劍心訣輔修，金氣銳金加成！");
    }
  }

  if (idiomElement === "wood") {
    let manaAdd = 0;
    let hpAdd = 0;
    if (heartMethodState.main === "wood") {
      manaAdd += 0.05;
      hpAdd += 5;
    } else if (heartMethodState.sub === "wood") {
      manaAdd += 0.03;
      hpAdd += 3;
    }

    if (jianghuSectProgress.tangmen && heartMethodState.main === "wood") {
      manaAdd += 0.05;
      extraLogs.push("【唐門・千機回春妙訣】木心法內力回覆額外 +5%！");
    }

    if (manaAdd > 0 || hpAdd > 0) {
      playerMana = Math.min(playerMaxMana, playerMana + Math.round(playerMaxMana * manaAdd));
      if (playerHp < playerMaxHp && hpAdd > 0) {
        playerHp = Math.min(playerMaxHp, playerHp + hpAdd);
      }
      showTrailMessage("氣血與內力微幅精進！");
      extraLogs.push("【五行心法】枯木逢春訣調息生機！");
    }
  }

  return { damage: finalDmg, extraLogs };
}

function verifySelection() {
  if (currentPath.length !== 4) return;
  const word = currentPath.map(pos => gridMatrix[pos.r][pos.c].char).join("");
  const isAttrIdiom = (word === currentStageAttrIdiom);
  const isGenIdiom = currentGenIdioms.includes(word);
  const matchedElement = GENERAL_IDIOMS_MAP.get(word);
  const currentStage = isBountyStage
    ? { element: "water", gridSize: 4 }
    : (DUNGEON_STAGES[currentStageIndex] || DUNGEON_STAGES[0]);

  let damage = 0;
  let idiomElement = null;

  if (isAttrIdiom) {
    idiomElement = currentStage.element;
  } else if (matchedElement) {
    idiomElement = matchedElement;
  }

  if (idiomElement === "water") {
    notifyTaskProgress("elem_water", 1);
  }

  if (idiomElement) {
    accumulateSectProgress(idiomElement);
  }

  let logMessage = "";

  if (isAttrIdiom) {
    attrIdiomSolved = true;
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    let baseDmg = 45 + playerBonusDmg + Math.min(playerCombo - 1, 5) * 15;
    damage = Math.round(baseDmg * 1.5);

    if (isBountyStage && idiomElement === "water") {
      damage = Math.round(damage * 1.5);
      logMessage = "【寒江霧鎖】引動江濤之威，水行成語傷害額外激增 50%！";
    }

    if (isUltimateReady) {
      damage = Math.round(damage * 1.8);
      isUltimateReady = false;
      if (elBtnUltimate) elBtnUltimate.classList.remove("active");
    }

    if (jianghuSectProgress.tangmen) {
      damage += 10;
      logMessage = logMessage ? `${logMessage} 唐門暗器加成 +10 點！` : "唐門《暴雨梨花針》暗器疾射，附加 10 點固定傷害！";
    }

    const res = applyHeartMethodCombatEffect(damage, idiomElement);
    damage = res.damage;
    if (res.extraLogs.length > 0) {
      logMessage = logMessage ? `${logMessage} ${res.extraLogs.join(" ")}` : res.extraLogs.join(" ");
    }

    enemyHp = Math.max(0, enemyHp - damage);
    const mainLog = `【破陣絕學】悟出本命屬性「${word}」！引動天候氣勁爆發，造成 ${damage} 點重創！`;
    updateActionLog(logMessage ? `${mainLog} ${logMessage}` : mainLog);
    showResonanceTag(`[${ELEMENT_META[currentStage.element]?.label || "本命"}氣共鳴 +50%]`);
  } else if (isGenIdiom) {
    genIdiomsSolvedCount++;
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    playerMana = Math.min(100, playerMana + 25);
    let baseDmg = 25 + playerBonusDmg + Math.min(playerCombo - 1, 5) * 8;
    damage = Math.round(baseDmg);

    if (isBountyStage && idiomElement === "water") {
      damage = Math.round(damage * 1.5);
      logMessage = "【寒江霧鎖】引動江濤之威，水行成語傷害額外激增 50%！";
    }

    if (isUltimateReady) {
      damage = Math.round(damage * 1.8);
      isUltimateReady = false;
      if (elBtnUltimate) elBtnUltimate.classList.remove("active");
    }

    if (jianghuSectProgress.tangmen) {
      damage += 10;
      logMessage = logMessage ? `${logMessage} 唐門暗器加成 +10 點！` : "唐門《暴雨梨花針》暗器疾射，附加 10 點固定傷害！";
    }

    const res = applyHeartMethodCombatEffect(damage, idiomElement);
    damage = res.damage;
    if (res.extraLogs.length > 0) {
      logMessage = logMessage ? `${logMessage} ${res.extraLogs.join(" ")}` : res.extraLogs.join(" ");
    }

    enemyHp = Math.max(0, enemyHp - damage);
    const mainLog = `【借力聚氣】參透真言「${word}」！氣血貫通回復 25% 內力，並造成 ${damage} 點傷害！`;
    updateActionLog(logMessage ? `${mainLog} ${logMessage}` : mainLog);
  } else if (matchedElement) {
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    let baseDmg = 30 + playerBonusDmg + Math.min(playerCombo - 1, 5) * 10;
    damage = Math.round(baseDmg);

    if (isBountyStage && matchedElement === "water") {
      damage = Math.round(damage * 1.5);
      logMessage = "【寒江霧鎖】引動江濤之威，水行成語傷害額外激增 50%！";
    }

    if (isUltimateReady) {
      damage = Math.round(damage * 1.8);
      isUltimateReady = false;
      if (elBtnUltimate) elBtnUltimate.classList.remove("active");
    }

    if (jianghuSectProgress.tangmen) {
      damage += 10;
      logMessage = logMessage ? `${logMessage} 唐門暗器加成 +10 點！` : "唐門《暴雨梨花針》暗器疾射，附加 10 點固定傷害！";
    }

    const res = applyHeartMethodCombatEffect(damage, matchedElement);
    damage = res.damage;
    if (res.extraLogs.length > 0) {
      logMessage = logMessage ? `${logMessage} ${res.extraLogs.join(" ")}` : res.extraLogs.join(" ");
    }

    enemyHp = Math.max(0, enemyHp - damage);
    const mainLog = `【真氣震盪】施展「${word}」，內力激盪對敵方造成 ${damage} 點傷害！`;
    updateActionLog(logMessage ? `${mainLog} ${logMessage}` : mainLog);
  } else {
    playerCombo = 0;
    const actualDmg = applyDamageToPlayer(10);
    playerMana = Math.max(0, playerMana - 5);
    updateActionLog(`【氣機逆行】拼湊「${word}」非武道正宗，氣血逆流反受 ${actualDmg} 點內傷，內力消損 5%！`);
  }

  if (enemyHp > 0 && enemyBurnTurns > 0) {
    const burnDmg = (heartMethodState.main === "fire") ? 15 : ((heartMethodState.sub === "fire") ? 8 : 10);
    enemyHp = Math.max(1, enemyHp - burnDmg);
    enemyBurnTurns--;
    updateActionLog(`${elActionLog.textContent} ｜ 【離火灼燒】烈焰纏身，額外造成 ${burnDmg} 點灼燒傷害！`);
  }

  updateStatusUI();

  if (playerHp <= 0) {
    isStageEnded = true;
    stopTimer();
    clearSelection();
    if (isBountyStage) {
      showDefeatModal("氣血耗盡，遭採花蜂・段七暗器重創，通緝緝捕功虧一簣。");
    } else {
      showDefeatModal("氣血耗盡，不敵強敵。");
    }
    return;
  }

  if (enemyHp <= 1 && !attrIdiomSolved) {
    if (heartMethodState.main === "metal" && idiomElement === "metal") {
      attrIdiomSolved = true;
      enemyHp = 0;
      updateStatusUI();
      updateActionLog(`${elActionLog.textContent} ｜ 【太白劍心訣】銳金劍氣無視護體罡氣，完成絕殺！`);
      clearSelection();
      checkStageClear();
      return;
    }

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

  if (isAttrIdiom || isGenIdiom || matchedElement) {
    applyEndOfTurnPassives();
    updateStatusUI();
  }

  const newMatrix = generateMatrixGrid(currentStage.gridSize, currentStage.element, false);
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
  notifyTaskProgress("use_tactics", 1);
  updateStatusUI();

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
  notifyTaskProgress("use_tactics", 1);
  updateStatusUI();
  flashOverlay("blue");
  updateActionLog("💥 絕學蓄勢完成！下一次招式威能提升為 180%（1.8 倍傷害）。", "log-elem-fire");
}

function showModal(title, desc, options) {
  if (!elModalOverlay || !elModalTitle || !elModalDesc || !elModalOptions) return;

  if (elModalCloseBtn) {
    elModalCloseBtn.classList.add("hidden");
  }

  if (elModalContent) {
    elModalContent.classList.remove("parchment-theme");
  }

  elModalTitle.textContent = title;
  elModalTitle.style.color = "#e2b358";
  elModalTitle.style.marginBottom = "10px";

  elModalDesc.textContent = desc;
  elModalDesc.style.marginBottom = "16px";
  elModalDesc.style.color = "";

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
  if (elModalCloseBtn) elModalCloseBtn.classList.add("hidden");
  if (elModalContent) elModalContent.classList.remove("parchment-theme");
}

function showDefeatModal(reason) {
  if (isBountyStage) {
    showModal(
      "⚔️ 緝凶失利",
      `${reason}（最高連擊：${maxCombo}）`,
      [
        {
          label: "返回原本主線關卡",
          onClick: () => {
            restoreFromBounty();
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

function restoreFromBounty() {
  isBountyStage = false;
  if (bountyBackup) {
    currentStageIndex = bountyBackup.currentStageIndex;
    playerHp = Math.max(1, bountyBackup.playerHp);
    playerMana = bountyBackup.playerMana;
    playerCombo = 0;
    startStage(currentStageIndex);
    bountyBackup = null;
  } else {
    startStage(currentStageIndex);
  }
}

function checkStageClear() {
  if (enemyHp > 0) return;
  isStageEnded = true;
  stopTimer();

  if (isBountyStage) {
    notifyTaskProgress("bounty_kill", 1);
    const bountyCaptureScene = getSceneData("bounty_capture");
    updateSceneImage(bountyCaptureScene);
    showTrailMessage("特別通緝犯【採花蜂・段七】已成功捉拿歸案！");

    showModal(
      `🎯 ${bountyCaptureScene.title}`,
      bountyCaptureScene.text,
      [
        {
          label: "交付差事，返回江湖正道",
          onClick: () => {
            restoreFromBounty();
          }
        }
      ]
    );
    return;
  }

  const stage = DUNGEON_STAGES[currentStageIndex];
  const scene = getSceneData(stage.sceneKey);

  showTrailMessage(`擊破【${stage.enemy}】！江湖行跡再進一程`);

  if (currentStageIndex >= DUNGEON_STAGES.length - 1) {
    showModal(
      "🏆 殘月江湖・全破通關",
      `你已成功擊敗終極 BOSS，名揚天下！\n${scene.text}\n最高連擊：${maxCombo}`,
      [
        {
          label: "🏛️ 檢視門派心法閣",
          onClick: () => {
            renderSectCabinetModal(true);
          }
        },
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

function startBountyFight() {
  closeModal();
  if (isBountyStage) return;

  bountyBackup = {
    currentStageIndex: currentStageIndex,
    playerHp: playerHp,
    playerMana: playerMana,
    playerBonusDmg: playerBonusDmg,
    playerCombo: playerCombo,
    timeLeft: timeLeft
  };

  isBountyStage = true;
  isStageEnded = false;
  isDragging = false;
  isUltimateReady = false;
  currentPath = [];

  enemyMaxHp = 90;
  enemyHp = 90;
  timeLeft = 60;
  enemyBurnTurns = 0;

  if (heartMethodState.main === "earth") {
    earthShieldCharges = jianghuSectProgress.shaolin ? 2 : 1;
  } else {
    earthShieldCharges = 0;
  }

  if (elStageTitle) {
    elStageTitle.textContent = "特別通緝：採花蜂・段七";
  }
  updateElementVisuals("water");

  const bountyScene = getSceneData("bounty_duan7");
  updateSceneImage(bountyScene);

  const matrix = generateMatrixGrid(4, "water", true);
  renderGridBoard(matrix);
  updateSlotsDisplay();
  updateStatusUI();
  updateActionLog("【特別通緝】水汽迷離，四格已被黑霧籠罩！速速緝拿採花蜂段七！", "log-elem-water");
  startTimer();
}

function renderPatrolModal() {
  if (!elModalOverlay || !elModalTitle || !elModalDesc || !elModalOptions) return;

  if (elModalCloseBtn) {
    elModalCloseBtn.classList.remove("hidden");
    elModalCloseBtn.onclick = closeModal;
  }

  if (elModalContent) {
    elModalContent.classList.add("parchment-theme");
  }

  const pSys = storyData.patrol_system || FALLBACK_STORY.patrol_system;

  elModalTitle.textContent = `📜 ${pSys.title}`;
  elModalTitle.style.color = "";
  elModalTitle.style.marginBottom = "";

  elModalDesc.textContent = `【今日詞綴・${pSys.affix.name}】${pSys.affix.desc}`;
  elModalDesc.style.color = "";
  elModalDesc.style.marginBottom = "";

  while (elModalOptions.firstChild) {
    elModalOptions.removeChild(elModalOptions.firstChild);
  }
  elModalOptions.style.display = "block";

  const sectBtn = document.createElement("button");
  sectBtn.type = "button";
  sectBtn.className = "btn-wood";
  sectBtn.style.marginBottom = "14px";
  sectBtn.style.width = "100%";
  sectBtn.textContent = "🏛️ 門派心法閣（檢視五行聲望與被動）";
  sectBtn.addEventListener("click", () => {
    renderSectCabinetModal(false);
  });
  elModalOptions.appendChild(sectBtn);

  pSys.tasks.forEach(task => {
    const card = document.createElement("div");
    card.className = "parchment-task-card";

    const header = document.createElement("div");
    header.className = "task-card-header";

    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = task.title;

    if (!patrolProgress.tasks[task.id]) {
      patrolProgress.tasks[task.id] = { current: 0, claimed: false };
    }
    const currentProgress = patrolProgress.tasks[task.id];

    const progress = document.createElement("span");
    progress.className = "task-progress-tag";
    progress.textContent = `[${currentProgress.current}/${task.target}]`;

    header.appendChild(title);
    header.appendChild(progress);

    const desc = document.createElement("p");
    desc.className = "task-desc";
    desc.textContent = `${task.desc}（賞額：${task.reward_desc}）`;

    const footer = document.createElement("div");
    footer.className = "task-footer-action";

    if (currentProgress.claimed) {
      const stamp = document.createElement("div");
      stamp.className = "stamp-claimed";
      stamp.textContent = "已領取";
      card.appendChild(stamp);
    } else if (currentProgress.current >= task.target) {
      const claimBtn = document.createElement("button");
      claimBtn.type = "button";
      claimBtn.className = "btn-wood";
      claimBtn.textContent = "領取賞額";
      claimBtn.addEventListener("click", () => {
        currentProgress.claimed = true;
        if (task.id === "patrol_water") {
          playerMana = Math.min(playerMaxMana, playerMana + 30);
          showTrailMessage("巡檢賞額：內力回復 30%！");
        } else if (task.id === "patrol_tactical") {
          playerHp = Math.min(playerMaxHp, playerHp + Math.round(playerMaxHp * 0.4));
          showTrailMessage("巡檢賞額：氣血回復 40%！");
        } else if (task.id === "patrol_bounty") {
          showTrailMessage("巡檢賞額：獲得破案印信一枚！");
        }
        savePatrolProgress();
        updateStatusUI();
        updatePatrolBanner();
        renderPatrolModal();
      });
      footer.appendChild(claimBtn);
    } else {
      if (task.type === "bounty_kill") {
        const goBtn = document.createElement("button");
        goBtn.type = "button";
        goBtn.className = "btn-wood";
        goBtn.textContent = "前往緝拿";
        goBtn.addEventListener("click", () => {
          startBountyFight();
        });
        footer.appendChild(goBtn);
      } else {
        const statusSpan = document.createElement("span");
        statusSpan.style.fontSize = "0.85rem";
        statusSpan.style.opacity = "0.75";
        statusSpan.textContent = "進行中";
        footer.appendChild(statusSpan);
      }
    }

    card.appendChild(header);
    card.appendChild(desc);
    card.appendChild(footer);
    elModalOptions.appendChild(card);
  });

  const finalBox = document.createElement("div");
  finalBox.className = "final-reward-box";

  const finalTitle = document.createElement("div");
  finalTitle.className = "reward-box-title";
  finalTitle.textContent = pSys.final_reward.title;

  const finalDesc = document.createElement("div");
  finalDesc.className = "reward-box-desc";
  finalDesc.textContent = pSys.final_reward.desc;

  finalBox.appendChild(finalTitle);
  finalBox.appendChild(finalDesc);

  const completedCount = getCompletedPatrolCount();
  const allTasksClaimed = pSys.tasks.every(t => patrolProgress.tasks[t.id] && patrolProgress.tasks[t.id].claimed);

  if (patrolProgress.finalClaimed) {
    const finalStamp = document.createElement("div");
    finalStamp.className = "stamp-claimed";
    finalStamp.textContent = "密匣已開";
    finalBox.style.position = "relative";
    finalBox.appendChild(finalStamp);
  } else if (allTasksClaimed && completedCount >= 3) {
    const openBoxBtn = document.createElement("button");
    openBoxBtn.type = "button";
    openBoxBtn.className = "btn-wood";
    openBoxBtn.style.marginTop = "8px";
    openBoxBtn.style.width = "100%";
    openBoxBtn.textContent = "開啟甲級密匣";
    openBoxBtn.addEventListener("click", () => {
      patrolProgress.finalClaimed = true;
      playerHp = playerMaxHp;
      playerMana = playerMaxMana;
      playerBonusDmg += 20;
      savePatrolProgress();
      updateStatusUI();
      updatePatrolBanner();
      showTrailMessage("已領取【六扇門甲級密匣】！全狀態回滿，傷害永久 +20%！");
      renderPatrolModal();
    });
    finalBox.appendChild(openBoxBtn);
  }

  elModalOptions.appendChild(finalBox);
  elModalOverlay.classList.remove("hidden");
}

function startStage(index) {
  isBountyStage = false;
  currentStageIndex = Math.max(0, Math.min(DUNGEON_STAGES.length - 1, index));
  const stage = DUNGEON_STAGES[currentStageIndex];
  const scene = getSceneData(stage.sceneKey);

  isStageEnded = false;
  isDragging = false;
  isUltimateReady = false;
  currentPath = [];
  enemyMaxHp = stage.hp;
  enemyHp = stage.hp;
  enemyBurnTurns = 0;

  if (heartMethodState.main === "earth") {
    earthShieldCharges = jianghuSectProgress.shaolin ? 2 : 1;
  } else {
    earthShieldCharges = 0;
  }

  if (stage.gridSize === 4) timeLeft = 180;
  else if (stage.gridSize === 5) timeLeft = 165;
  else if (stage.gridSize === 6) timeLeft = 150;
  else timeLeft = 120;

  if (elStageTitle) {
    elStageTitle.textContent = `第 ${stage.stage} / ${DUNGEON_STAGES.length} 關：${stage.name}`;
  }
  updateElementVisuals(stage.element);
  updateSceneImage(scene);

  const matrix = generateMatrixGrid(stage.gridSize, stage.element, true);
  renderGridBoard(matrix);
  updateSlotsDisplay();
  updateStatusUI();
  updateActionLog("凝神聚氣，以四向經絡（上、下、左、右）連線成語破敵！");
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
  isBountyStage = false;
  bountyBackup = null;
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
  if (elBtnHeartMethodModal) {
    elBtnHeartMethodModal.addEventListener("click", renderHeartMethodModal);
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
  bindEvents();
  await loadStoryData();
  loadPatrolProgress();
  loadSectProgress();
  loadHeartMethodState();
  updatePatrolBanner();
  updateHeartMethodBadgesUI();
  startStage(0);
}

document.addEventListener("DOMContentLoaded", initGame);