function shuffleMatrixWithGuarantee(gridSize, stageElement) {
  const totalCells = gridSize * gridSize;
  const board = new Array(totalCells).fill(null);

  const primaryPool = ALL_IDIOMS.filter(item => item.element === stageElement);
  const fallbackPool = ALL_IDIOMS.filter(item => item.element !== stageElement);

  const pickedIdioms = [];
  if (primaryPool.length > 0) {
    pickedIdioms.push(primaryPool[Math.floor(Math.random() * primaryPool.length)]);
  }
  const idiomCount = gridSize === 4 ? 2 : (gridSize === 6 ? 3 : 4);
  while (pickedIdioms.length < idiomCount) {
    const candidate = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
    if (!pickedIdioms.includes(candidate)) {
      pickedIdioms.push(candidate);
    }
  }

  pickedIdioms.forEach(idiomObj => {
    let placed = false;
    let attempts = 0;
    while (!placed && attempts < 50) {
      attempts++;
      const isHorizontal = Math.random() > 0.5;
      const row = Math.floor(Math.random() * (isHorizontal ? gridSize : gridSize - 3));
      const col = Math.floor(Math.random() * (isHorizontal ? gridSize - 3 : gridSize));

      let canPlace = true;
      for (let i = 0; i < 4; i++) {
        const idx = isHorizontal ? row * gridSize + (col + i) : (row + i) * gridSize + col;
        if (board[idx] !== null) {
          canPlace = false;
          break;
        }
      }
      if (canPlace) {
        for (let i = 0; i < 4; i++) {
          const idx = isHorizontal ? row * gridSize + (col + i) : (row + i) * gridSize + col;
          board[idx] = idiomObj.word[i];
        }
        placed = true;
      }
    }
  });

  for (let i = 0; i < totalCells; i++) {
    if (board[i] === null) {
      const randChar = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
      board[i] = randChar;
    }
  }
  return board;
}

function renderGridBoard(newBoard) {
  gridChars = newBoard;
  if (!elMatrixGrid) return;
  while (elMatrixGrid.firstChild) {
    elMatrixGrid.removeChild(elMatrixGrid.firstChild);
  }
  gridChars.forEach((ch, idx) => {
    const btn = document.createElement("button");
    btn.className = "char-btn matrix-tile";
    btn.textContent = ch;
    btn.dataset.index = String(idx);
    btn.addEventListener("click", () => handleCharClick(idx, btn));
    elMatrixGrid.appendChild(btn);
  });
}

function renderThreeTierActionLog(word, element, matchedIdiom, finalDmg, enemyName) {
  if (!elActionLog) return;
  while (elActionLog.firstChild) {
    elActionLog.removeChild(elActionLog.firstChild);
  }

  const part1 = document.createElement("span");
  part1.textContent = `你凝神催動【${matchedIdiom ? matchedIdiom.element : "通靈"}】「${word}」！ `;

  const part2 = document.createElement("span");
  if (matchedIdiom && matchedIdiom.element === element) {
    part2.textContent = `借當前【${ELEMENT_NAMES[element] || "當前"}】之威，氣貫長虹！ `;
  } else if (matchedIdiom) {
    part2.textContent = `招勁銳利，破開敵方護體罡氣！ `;
  } else {
    part2.textContent = `劍氣如虹，直逼敵陣！ `;
  }

  const part3 = document.createElement("span");
  part3.textContent = `對【${enemyName}】造成 ${finalDmg} 點傷害！方陣氣機震盪，奇門移形換位！`;

  elActionLog.appendChild(part1);
  elActionLog.appendChild(part2);
  elActionLog.appendChild(part3);
}

function executeAttack(rawWord) {
  const word = IDIOM_SYNONYM_MAP[rawWord] || rawWord;
  let matchedIdiom = ALL_IDIOMS.find(item => item.word === word);
  let isKnownIdiom = Boolean(matchedIdiom) || GENERAL_IDIOMS_DICT.has(word);

  let stageElement = isPatrolMode ? getTodayClimateElement() : DUNGEON_STAGES[currentStageIndex].element;
  let enemyName = isPatrolMode ? currentPatrolTarget.name : DUNGEON_STAGES[currentStageIndex].name;

  if (isKnownIdiom) {
    let elem = matchedIdiom ? matchedIdiom.element : "metal";
    let baseDmg = matchedIdiom ? 45 : 30;

    if (elem === stageElement) {
      baseDmg = Math.round(baseDmg * 1.5);
    }

    if (isUltimateReady) {
      baseDmg = Math.round(baseDmg * 2.2);
      isUltimateReady = false;
    }

    if (isPatrolMode) {
      patrolUsedElements[elem] = (patrolUsedElements[elem] || 0) + 1;
    }

    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
    const finalDmg = baseDmg + playerAtkBonus + (playerCombo * 3);
    enemyHp = Math.max(0, enemyHp - finalDmg);
    playerStamina = Math.min(100, playerStamina + 10);

    renderThreeTierActionLog(word, stageElement, matchedIdiom, finalDmg, enemyName);
    showTrail(`${word}！氣貫丹田，重創敵方 ${finalDmg} 點！`);
  } else {
    playerCombo = 0;
    const recoil = isPatrolMode ? 15 : 10;
    applyDamageToPlayer(recoil);
    setAlertOverlay("red");
    setTimeout(() => {
      if (isPatrolMode) setAlertOverlay("blue");
      else setAlertOverlay(null);
    }, 400);

    if (elActionLog) {
      while (elActionLog.firstChild) elActionLog.removeChild(elActionLog.firstChild);
      const errSpan = document.createElement("span");
      errSpan.textContent = `選字【${rawWord}】非通曉成語，真氣激盪反噬 ${recoil} 點氣血！方陣氣機震盪，奇門移形換位！`;
      elActionLog.appendChild(errSpan);
    }
  }

  clearSelection();
  updateStatusUI();

  if (elMatrixGrid) {
    elMatrixGrid.style.pointerEvents = "none";
    const tiles = elMatrixGrid.querySelectorAll(".matrix-tile");
    tiles.forEach(tile => tile.classList.add("flip-hide"));

    setTimeout(() => {
      const gridSize = isPatrolMode ? 6 : DUNGEON_STAGES[currentStageIndex].gridSize;
      const newBoard = shuffleMatrixWithGuarantee(gridSize, stageElement);
      renderGridBoard(newBoard);

      const newTiles = elMatrixGrid.querySelectorAll(".matrix-tile");
      newTiles.forEach(tile => {
        tile.classList.add("flip-hide");
        requestAnimationFrame(() => {
          tile.classList.remove("flip-hide");
          tile.classList.add("flip-show");
        });
      });
      elMatrixGrid.style.pointerEvents = "auto";
      clearSelection();
    }, 125);
  }

  if (enemyHp <= 0) {
    checkStageClear();
  }
}

function verifySelection() {
  const rawWord = selectedIndices.map(i => gridChars[i]).join("");
  executeAttack(rawWord);
}