let storyData = null;
let playerState = {
  hp: 100,
  stamina: 50,
  inventory: []
};

const elHp = document.getElementById("stat-hp");
const elSp = document.getElementById("stat-sp");
const elInv = document.getElementById("stat-inventory");
const elTitle = document.getElementById("scene-title");
const elText = document.getElementById("scene-text");
const elLog = document.getElementById("action-log");
const elChoices = document.getElementById("choices-container");
const elImage = document.getElementById("scene-image");
const elPlaceholder = document.getElementById("image-placeholder");

async function initGame() {
  try {
    const response = await fetch("data/story.json");
    if (!response.ok) throw new Error("無法讀取 story.json");
    storyData = await response.json();
    restartGame();
  } catch (err) {
    elTitle.textContent = "系統錯誤";
    elText.textContent = "讀取劇情資料失敗，請確認 data/story.json 存在且格式正確。";
    console.error(err);
  }
}

function restartGame() {
  const init = storyData.initial_state;
  playerState = {
    hp: init.hp,
    stamina: init.stamina,
    inventory: [...init.inventory]
  };
  elLog.classList.add("hidden");
  elLog.textContent = "";
  renderScene("start");
}

function updateStatusUI() {
  elHp.textContent = Math.max(0, playerState.hp);
  elSp.textContent = Math.max(0, playerState.stamina);
  elInv.textContent = playerState.inventory.length > 0
    ? playerState.inventory.join("、")
    : "空無一物";
}

function renderImage(imagePath) {
  if (!imagePath) {
    elImage.classList.add("hidden");
    elPlaceholder.classList.remove("hidden");
    return;
  }

  elImage.onload = () => {
    elImage.classList.remove("hidden");
    elPlaceholder.classList.add("hidden");
  };
  elImage.onerror = () => {
    elImage.classList.add("hidden");
    elPlaceholder.classList.remove("hidden");
  };
  elImage.src = imagePath;
}

function renderGameOver() {
  updateStatusUI();
  renderImage(null);
  elTitle.textContent = "你倒在了深淵之中";
  elText.textContent = "生命值歸零，你的意識逐漸被地牢的黑暗吞噬……";
  elChoices.replaceChildren();

  const retryBtn = document.createElement("button");
  retryBtn.className = "choice-btn";
  retryBtn.textContent = "重新挑戰地牢";
  retryBtn.addEventListener("click", restartGame);
  elChoices.appendChild(retryBtn);
}

function applyChoiceEffects(choice) {
  const logs = [];

  if (choice.effects) {
    if (typeof choice.effects.hp === "number") {
      playerState.hp += choice.effects.hp;
      logs.push(`生命 ${choice.effects.hp > 0 ? "+" : ""}${choice.effects.hp}`);
    }
    if (typeof choice.effects.stamina === "number") {
      playerState.stamina += choice.effects.stamina;
      logs.push(`體力 ${choice.effects.stamina > 0 ? "+" : ""}${choice.effects.stamina}`);
    }
    if (choice.effects.add_item && !playerState.inventory.includes(choice.effects.add_item)) {
      playerState.inventory.push(choice.effects.add_item);
      logs.push(`獲得道具【${choice.effects.add_item}】`);
    }
    if (choice.effects.remove_item) {
      playerState.inventory = playerState.inventory.filter(i => i !== choice.effects.remove_item);
      logs.push(`消耗道具【${choice.effects.remove_item}】`);
    }
  }

  if (logs.length > 0) {
    elLog.textContent = `行動結果：${logs.join("｜")}`;
    elLog.classList.remove("hidden");
  } else {
    elLog.classList.add("hidden");
  }
}

function renderScene(sceneId) {
  if (playerState.hp <= 0) {
    renderGameOver();
    return;
  }

  const scene = storyData.scenes[sceneId];
  if (!scene) {
    elTitle.textContent = "未知區域";
    elText.textContent = `找不到場景節點：${sceneId}`;
    return;
  }

  updateStatusUI();
  renderImage(scene.image);
  elTitle.textContent = scene.title;
  elText.textContent = scene.text;
  elChoices.replaceChildren();

  if (scene.is_ending) {
    const restartBtn = document.createElement("button");
    restartBtn.className = "choice-btn";
    restartBtn.textContent = "再次展開冒險";
    restartBtn.addEventListener("click", restartGame);
    elChoices.appendChild(restartBtn);
    return;
  }

  scene.choices.forEach(choice => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";

    const missingItem = choice.require_item && !playerState.inventory.includes(choice.require_item);
    const lowStamina = choice.effects && choice.effects.stamina < 0 &&
      playerState.stamina + choice.effects.stamina < 0;

    if (missingItem) {
      btn.textContent = `${choice.label}（需要道具：${choice.require_item}）`;
      btn.disabled = true;
    } else if (lowStamina) {
      btn.textContent = `${choice.label}（體力不足）`;
      btn.disabled = true;
    } else {
      btn.textContent = choice.label;
      btn.addEventListener("click", () => {
        applyChoiceEffects(choice);
        renderScene(choice.next_scene);
      });
    }

    elChoices.appendChild(btn);
  });
}

document.addEventListener("DOMContentLoaded", initGame);
