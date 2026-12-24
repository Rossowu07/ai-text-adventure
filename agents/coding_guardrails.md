# 武俠文字冒險網頁遊戲：前端開發與偵錯強制鐵律（Coding Guardrails）

本規範由程式設計部（dev_agent.py）、專職偵錯部（debug_agent.py）與企劃部（plan_agent.py）共同強制遵守：

1. **資安紅線零容忍**：`index.html` 與 `engine.js` 嚴禁出現 `innerHTML`（含 `=` 與 `+=`）、`outerHTML`、`eval()`、`document.write()`、`insertAdjacentHTML()`（連註解內也不可保留）。DOM 操作一律使用 `textContent`、`document.createElement()`、`replaceChildren()`、`removeChild()`。
2. **跨檔案契約 100% 對齊**：`engine.js` 使用 `getElementById()` 抓取的每個 `id` 必存在於 `index.html`；`engine.js` 透過 `className` 或 `classList.add()` 賦予的每個視覺 CSS class 必存在於 `style.css`（不可各自發明不同名稱）。
3. **強制彈窗防死鎖規範**：凡會停止計時器或設定 `isStageEnded = true` 之強制結算、過關、戰敗、奇遇三選一視窗（`showModal()`），必須隱藏右上角關閉鈕（`#modal-close-btn` 加上 `hidden`）；僅資訊查詢類彈窗（如巡檢書卷 `renderPatrolModal()`）才顯示關閉鈕。
4. **絕對定位與點擊穿透規範**：凡設為 `position: absolute` 的徽章或印章（如 `.stamp-claimed`），其直接卡片容器（如 `.parchment-task-card`）必設 `position: relative`；非互動裝飾遮罩必加 `pointer-events: none`。
5. **雙主題字色對比與行內樣式重置**：淺米色書卷主題（`.parchment-theme`）正文必配深墨色（如 `var(--parchment-ink)`），深色一般彈窗必配淺色字；任何函式寫入的行內樣式（`style.color`、`style.display`、`style.animation`），於對稱切換流程或觸發 `offsetWidth` Reflow 後必清回 `""`（空字串），嚴禁讓 `animation: none` 或 `display: block` 永久覆蓋原樣式。
6. **遮罩格與選中狀態互斥**：黑霧或隱藏字格（`tile.isMist`）僅在 `!tile.selected` 時掛上 `mist-covered` 並顯示 `?`；一旦 `tile.selected === true`，必移除遮罩類別並顯示真實字元 `tile.char`。
7. **點擊與滑動拖曳共存防抖**：`pointerdown` 不可無條件呼叫 `clearSelection()`；`pointermove` 必維護 `lastHoverKey`（以座標字串去重）防止同格微移反覆觸發退選；滿 4 字鎖定 `if (currentPath.length >= 4) return;` 必置於退選判斷之前，且同步保護選字槽點擊事件並監聽 `pointercancel` 重置拖曳狀態。
8. **戰鬥四分支互斥與傷害順序**：`verifySelection()` 採嚴格四分支互斥（屬性陣 / 通用陣 / 其他成語 / 非成語反噬）；傷害必先完成基礎值、永久加成、連擊與絕學倍率計算，再統一扣除 `enemyHp`；條件判斷須嚴格區分 `&&` 與 `||`（例如限定某關且某屬性時不可誤寫為 `||`）。
9. **鎖血防卡死與防劇透**：敵血歸零但屬性陣未破鎖血為 `1` 時，必呼叫 `updateStatusUI()` 與 `clearSelection()`，且戰報僅提示屬性名稱，嚴禁直接印出正解成語。
10. **臨時關卡備份邊界**：進入特別通緝或支線關卡備份主線狀態時，嚴禁備份並還原永久成長數值（如 `playerBonusDmg`），避免途中領取獎勵於返回主線時遭舊值覆寫。
11. **戰報單行覆寫與函式統一**：`updateActionLog()` 為單行覆寫制，單次結算不可連續呼叫兩次導致重要提示被下一行洗掉（應合併為同一則文案）；全檔統一呼叫 `updateActionLog()`，嚴禁殘留舊函式 `setActionLog()`。
12. **盤面重排與進度保留**：`generateMatrixGrid(gridSize, element, resetStageFlags = true)` 僅於開新關傳 `true`，戰鬥中重排傳 `false` 保留同關已破陣進度，且呼叫處必接收回傳矩陣寫回 `gridMatrix` 並重繪 `renderGridBoard()`。
13. **完整輸出與宣告衛生**：全域變數皆須明確以 `let`/`const` 宣告且不可重複宣告；`dataset.r`/`dataset.c` 全檔命名一致；`engine.js` 嚴禁輸出含 `// ...` 的局部殘骸，必保留 `DOMContentLoaded`、`matrix-grid`、`scene-image` 等核心入口與既有功能。
14. **唯讀靜態資料層隔離（`data/game_data.js`）**：`ELEMENT_META`、`ALL_IDIOMS`、`EXTRA_GENERAL_IDIOMS`、`GENERAL_IDIOMS_MAP`、`FILLER_CHARS`、`FALLBACK_STORY`、`DUNGEON_STAGES`、`DEFAULT_SLOT_CHARS`、`PATROL_STORAGE_KEY` 已由 `data/game_data.js` 先行全域載入；`engine.js` 應直接使用這些常數，嚴禁以 `const`/`let`/`var` 重複宣告同名識別符；`index.html` 必須維持 `<script src="data/game_data.js"></script>` 置於 `<script src="engine.js"></script>` 正上方。
