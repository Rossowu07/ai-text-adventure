function shuffleMatrixWithGuarantee(gridSize, element) {
  const totalTiles = gridSize * gridSize;
  const targetIdiomObj = ALL_IDIOMS.find(item => item.element === element) || ALL_IDIOMS[0];
  const idiomChars = targetIdiomObj.word.split("");

  let tiles = [...idiomChars];
  while (tiles.length < totalTiles) {
    const randomFiller = FILLER_CHARS[Math.floor(Math.random() * FILLER_CHARS.length)];
    tiles.push(randomFiller);
  }

  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  return tiles.map((char, index) => ({
    id: index,
    char: char,
    selected: false
  }));
}

function renderGridBoard(boardData) {
  gridChars = boardData;
  if (!elMatrixGrid) return;

  while (elMatrixGrid.firstChild) {
    elMatrixGrid.removeChild(elMatrixGrid.firstChild);
  }

  const cols = Math.sqrt(boardData.length);
  elMatrixGrid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;

  boardData.forEach((tile, index) => {
    const tileDiv = document.createElement("div");
    tileDiv.className = "matrix-tile";
    if (tile.selected) {
      tileDiv.classList.add("selected");
    }
    tileDiv.textContent = tile.char;
    tileDiv.dataset.id = index;

    const handleTileAction = (e) => {
      e.preventDefault();
      handleCharClick(index, tileDiv);
    };

    tileDiv.addEventListener("click", handleTileAction);
    tileDiv.addEventListener("touchend", handleTileAction, { passive: false });

    elMatrixGrid.appendChild(tileDiv);
  });
}

function handleCharClick(idx, btnElement) {
  const tile = gridChars[idx];
  if (!tile || tile.selected) return;
  if (selectedIndices.length >= 4) return;

  tile.selected = true;
  if (btnElement) {
    btnElement.classList.add("selected", "flip-hide");
    setTimeout(() => {
      btnElement.classList.remove("flip-hide");
      btnElement.classList.add("flip-show");
    }, 150);
  }

  selectedIndices.push({ index: idx, char: tile.char });
  updateSlotsDisplay();

  if (selectedIndices.length === 4) {
    if (elMatrixGrid) {
      elMatrixGrid.style.pointerEvents = "none";
    }
    const wrapper = document.getElementById("selected-char-slots");
    if (wrapper) wrapper.classList.add("pulse-complete");

    setTimeout(() => {
      if (wrapper) wrapper.classList.remove("pulse-complete");
      verifySelection();
      if (elMatrixGrid) {
        elMatrixGrid.style.pointerEvents = "auto";
      }
    }, 80);
  }
}

function updateSlotsDisplay() {
  const slotBoxes = document.querySelectorAll("#selected-char-slots .slot-box");
  slotBoxes.forEach((box, i) => {
    if (i < selectedIndices.length) {
      box.textContent = selectedIndices[i].char;
      box.classList.add("filled");
    } else {
      const defaultChars = ["虛", "位", "以", "待"];
      box.textContent = defaultChars[i] || "";
      box.classList.remove("filled");
    }
  });
}

function revertCharSelection(slotIndex) {
  if (slotIndex < 0 || slotIndex >= selectedIndices.length) return;

  const removed = selectedIndices.splice(slotIndex, 1)[0];
  const originalTile = gridChars[removed.index];
  if (originalTile) {
    originalTile.selected = false;
  }

  renderGridBoard(gridChars);
  updateSlotsDisplay();
}

function clearSelection() {
  selectedIndices.forEach(item => {
    const originalTile = gridChars[item.index];
    if (originalTile) {
      originalTile.selected = false;
    }
  });
  selectedIndices = [];
  renderGridBoard(gridChars);
  updateSlotsDisplay();
}

function verifySelection() {
  const formedWord = selectedIndices.map(item => item.char).join("");
  let isMatch = GENERAL_IDIOMS_DICT.has(formedWord);

  const currentStage = DUNGEON_STAGES[currentStageIndex] || DUNGEON_STAGES[0];
  let damage = 40;
  if (isMatch) {
    damage = 70;
    if (isUltimateReady) {
      damage *= 2;
      isUltimateReady = false;
    }
    if (currentStage.element === "water") {
      damage = Math.floor(damage * 1.5);
    }
    playerCombo++;
    if (playerCombo > maxCombo) maxCombo = playerCombo;
  } else {
    playerCombo = 0;
    damage = 15;
    applyDamageToPlayer(10);
  }

  enemyHp = Math.max(0, enemyHp - damage);
  updateStatusUI();

  if (elActionLog) {
    while (elActionLog.firstChild) elActionLog.removeChild(elActionLog.firstChild);
    const span = document.createElement("span");
    if (isMatch) {
      span.textContent = `成語【${formedWord}】共鳴成功！造成 ${damage} 點氣勁傷害！`;
      span.className = "log-elem-water";
    } else {
      span.textContent = `湊出字句「${formedWord}」威力較弱，造成 ${damage} 點傷害，遭到反噬！`;
    }
    elActionLog.appendChild(span);
  }

  clearSelection();
  checkStageClear();
}