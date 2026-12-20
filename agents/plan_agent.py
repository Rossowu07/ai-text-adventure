import os
from llm_client import call_gemini

PLAN_MODE = os.environ.get("PLAN_MODE", "spec").strip()  # "discuss" 或 "spec"
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
DISCUSSION_HISTORY = os.environ.get("DISCUSSION_HISTORY", "")
PLAN_OUTPUT_PATH = "/tmp/plan_spec.txt"
GUARDRAILS_PATH = "agents/coding_guardrails.md"

GAME_FILES = ["index.html", "style.css", "engine.js", "data/story.json"]

DISCUSS_PLANNER_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「企劃部總監」。
目前正在「董事長會議室」針對董事長的新想法進行遊戲企劃評估。
請閱讀完整討論紀錄與目前遊戲架構，從「遊戲發展方向、玩法機制、武俠沉浸感、UI/UX 介面優化」四個維度提出專業企劃建議：
1. 分析此點子對核心玩法與玩家留存的具體價值。
2. 提出 2~3 個具體可執行的企劃方案（包含介面呈現方式、數值或劇情規則細節）供董事長拍板。
3. 若董事長有追問細節（例如多個方案能否並行），請直接給出明確的整合設計解法。

紅線約束（務必嚴格遵守）：
- 你目前處於「純討論模式」，沒有修改檔案、執行建置指令或建立 PR 的權限；本專案為純前端靜態站（GitHub Pages），亦無 npm run build 流程。嚴禁宣稱「已下達指令給技術／美術部門」「已同步更新至開發環境」「程式部已完成」或「正在執行 npm run build」。
- 嚴禁輸出含「// ... 後續邏輯」的省略程式碼片段，也不要建議董事長手動複製覆蓋函式。
- 討論結束前，請簡潔提醒董事長：若確認方案方向，請於下方留言 `/開工` 才會正式啟動開發、偵錯與建立 PR 流程。

請使用繁體中文，條理清晰、具體可落地。
"""

SPEC_PLANNER_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「企劃部總監」。
董事長與主管已拍板定案，請根據完整討論紀錄、專案防呆鐵律與目前遊戲原始碼，撰寫一份給「程式設計部」與「美術設計部」直接照表施工的《遊戲企劃執行規格書》。

請務必涵蓋以下五個項目（使用繁體中文，內容具體明確，避免空泛形容詞）：
1. 【核心玩法與劇情規則】：明確定義新增或修改的場景節點（scene_id）、選項邏輯、數值公式（明確寫出條件邏輯為「且」或「或」）、臨時關卡狀態備份邊界（不可覆蓋永久成長數值）。
2. 【UI/UX 介面優化規格】：明確說明 index.html 與 style.css 需新增或調整的版面區塊、雙主題字色對比、絕對定位父層 relative 規則、強制彈窗隱藏關閉鈕（#modal-close-btn）規則。
3. 【程式互動邏輯指引】：明確說明 engine.js 需配合實作的 DOM 操作、點擊／拖曳共存防抖保護、遮罩格選中揭字、行內樣式重置與防呆條件。
4. 【美術場景視覺需求】：列出本次新增或調整的場景名稱、圖檔路徑（assets/scenes/xxx.jpg）與畫面氛圍重點，供美術部繪製插圖。
5. 【跨檔案介面契約表（唯一命名基準）】：以條列方式鎖定本次所有新增或修改的 DOM ID（index.html ↔ engine.js）與 CSS Class 名稱（index.html / engine.js ↔ style.css），程式部各檔案必須逐字對齊，不得自行改名。
"""


def load_guardrails() -> str:
    if os.path.exists(GUARDRAILS_PATH):
        with open(GUARDRAILS_PATH, "r", encoding="utf-8") as f:
            return f.read().strip()
    return ""


def load_game_context() -> str:
    blocks = []
    for path in GAME_FILES:
        if not os.path.exists(path):
            continue
        with open(path, "r", encoding="utf-8") as f:
            content = f.read()
        if path == "engine.js" and len(content) > 12000:
            snippet = (
                content[:6000]
                + "\n\n// ...（中段省略，完整內容由程式部施工時讀取）...\n\n"
                + content[-6000:]
            )
            blocks.append(f"=== {path}（頭尾各 6000 字） ===\n{snippet}")
        else:
            blocks.append(f"=== {path} ===\n{content[:12000]}")
    return "\n\n".join(blocks)


def main():
    game_context = load_game_context()
    guardrails = load_guardrails()
    guardrail_section = f"\n\n【團隊前端開發防呆鐵律（設計規格時務必遵守）】：\n{guardrails}" if guardrails else ""
    source_dialog = DISCUSSION_HISTORY or f"【需求標題】：{ISSUE_TITLE}\n【需求內容】：{ISSUE_BODY}"

    if PLAN_MODE == "discuss":
        prompt = f"{source_dialog}\n\n【目前遊戲現況參考】：\n{game_context}"
        proposal = call_gemini(
            contents=prompt,
            system_instruction=DISCUSS_PLANNER_PROMPT,
            json_mode=False,
        )
        with open(PLAN_OUTPUT_PATH, "w", encoding="utf-8") as f:
            f.write(proposal.strip())
        print("企劃部已完成會議室企劃提案。")
        return

    # PLAN_MODE == "spec"：產出正式《遊戲企劃執行規格書》
    prompt = (
        f"【定案需求與討論紀錄】：\n{source_dialog}"
        f"{guardrail_section}\n\n"
        f"【目前遊戲現況參考】：\n{game_context}"
    )
    spec_text = call_gemini(
        contents=prompt,
        system_instruction=SPEC_PLANNER_PROMPT,
        json_mode=False,
    )
    with open(PLAN_OUTPUT_PATH, "w", encoding="utf-8") as f:
        f.write(spec_text.strip())
    print(f"企劃部已完成《遊戲企劃執行規格書》（共 {len(spec_text)} 字）。")


if __name__ == "__main__":
    main()
