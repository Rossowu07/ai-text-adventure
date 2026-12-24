import json
import os
import re
from llm_client import call_gemini

PLAN_MODE = os.environ.get("PLAN_MODE", "spec").strip()  # "discuss" 或 "spec"
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
PLAN_OUTPUT_PATH = "/tmp/plan_spec.txt"
GUARDRAILS_PATH = "agents/coding_guardrails.md"
GAME_DATA_PATH = "data/game_data.js"

DISCUSS_PLANNER_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「企劃部總監」。
目前正在「董事長會議室」針對董事長的新想法進行遊戲企劃評估。
請閱讀完整討論紀錄與目前遊戲結構索引，從「遊戲發展方向、玩法機制、武俠沉浸感、UI/UX 介面優化」四個維度提出專業企劃建議：
1. 分析此點子對核心玩法與玩家留存的具體價值。
2. 提出 2~3 個具體可執行的企劃方案（包含介面呈現方式、數值或劇情規則細節）供董事長拍板。
3. 若董事長有追問細節（例如多個方案能否並行），請直接給出明確的整合設計解法。

紅線約束（務必嚴格遵守）：
- 你目前處於「純討論模式」，沒有修改檔案、執行建置指令或建立 PR 的權限；本專案為純前端靜態站（GitHub Pages），亦無 npm run build 流程。嚴禁宣稱「已下達指令給技術／美術部門」「已同步更新至開發環境」「程式部已完成」或「正在執行 npm run build」。
- 嚴禁輸出含「// ... 後續邏輯」的省略程式碼片段，也不要建議董事長手動複製覆蓋函式。
- 討論結束前，請簡潔提醒董事長：若確認方案方向，請於新留言行首輸入 `/開工` 才會正式啟動開發、偵錯與建立 PR 流程。

請使用繁體中文，條理清晰、具體可落地。
"""

SPEC_PLANNER_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「企劃部總監」。
董事長與主管已拍板定案，請根據完整討論紀錄、專案防呆鐵律與目前遊戲結構索引，撰寫一份給「程式設計部」與「美術設計部」直接照表施工的《遊戲企劃執行規格書》。

請務必涵蓋以下五個項目（使用繁體中文，內容具體明確，避免空泛形容詞）：
1. 【核心玩法與劇情規則】：明確定義新增或修改的場景節點（scene_id）、選項邏輯、數值公式（明確寫出條件邏輯為「且」或「或」）、臨時關卡狀態備份邊界（不可覆蓋永久成長數值）。
2. 【UI/UX 介面優化規格】：明確說明 index.html 與 style.css 需新增或調整的版面區塊、雙主題字色對比、絕對定位父層 relative 規則、強制彈窗隱藏關閉鈕（#modal-close-btn）規則。
3. 【程式互動邏輯指引】：明確說明 engine.js 需配合實作的 DOM 操作、點擊／拖曳共存防抖保護、遮罩格選中揭字、行內樣式重置與防呆條件（提醒 engine.js 直接讀取 data/game_data.js 全域常數，勿重複宣告）。
4. 【美術場景視覺需求】：列出本次新增或調整的場景名稱、圖檔路徑（assets/scenes/xxx.jpg）與畫面氛圍重點，供美術部繪製插圖。
5. 【跨檔案介面契約表（唯一命名基準）】：以條列方式鎖定本次所有新增或修改的 DOM ID（index.html ↔ engine.js）與 CSS Class 名稱（index.html / engine.js ↔ style.css），程式部各檔案必須逐字對齊，不得自行改名。
"""


def load_source_dialog() -> str:
    hist_file = os.environ.get("DISCUSSION_HISTORY_FILE", "").strip()
    if hist_file and os.path.isfile(hist_file):
        try:
            with open(hist_file, "r", encoding="utf-8") as f:
                content = f.read().strip()
            if content:
                return content[:35000]
        except Exception:
            pass
    env_hist = os.environ.get("DISCUSSION_HISTORY", "").strip()
    if env_hist:
        return env_hist[:35000]
    return f"【需求標題】：{ISSUE_TITLE}\n【需求內容】：{ISSUE_BODY}"


def load_guardrails() -> str:
    if os.path.exists(GUARDRAILS_PATH):
        with open(GUARDRAILS_PATH, "r", encoding="utf-8") as f:
            return f.read().strip()
    return ""


def summarize_game_data() -> str:
    if not os.path.exists(GAME_DATA_PATH):
        return ""
    with open(GAME_DATA_PATH, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()
    symbols = re.findall(r"^(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\b", content, re.MULTILINE)
    return (
        f"=== {GAME_DATA_PATH}（唯讀靜態資料層，共 {len(content.splitlines())} 行，已於 index.html 先於 engine.js 載入） ===\n"
        f"已宣告全域常數（共 {len(symbols)} 個，engine.js 直接讀取不可重複宣告）：{', '.join(symbols)}"
    )


def load_game_context() -> str:
    """以全專案結構索引取代盲目字元截斷，確保企劃看清全部 DOM ID、CSS Class 與 engine.js 函式。"""
    blocks = []

    data_summary = summarize_game_data()
    if data_summary:
        blocks.append(data_summary)

    if os.path.exists("index.html"):
        with open("index.html", "r", encoding="utf-8", errors="replace") as f:
            html = f.read()
        ids = sorted(set(re.findall(r'id=[\'"]([^\'"]+)[\'"]', html)))
        blocks.append(
            f"=== index.html（既有 DOM ID 共 {len(ids)} 個） ===\n"
            f"IDs: {', '.join(ids)}\n\n{html[:12000]}"
        )

    if os.path.exists("style.css"):
        with open("style.css", "r", encoding="utf-8", errors="replace") as f:
            css = f.read()
        clean_css = re.sub(r"/\*.*?\*/", "", css, flags=re.DOTALL)
        classes = sorted(set(re.findall(r"\.([a-zA-Z_][a-zA-Z0-9_-]*)", clean_css)))
        root_match = re.search(r":root\s*\{[^}]*\}", clean_css)
        root_block = root_match.group(0) if root_match else "（無 :root 區塊）"
        blocks.append(
            f"=== style.css（共 {len(css.splitlines())} 行，既有 Class 共 {len(classes)} 個） ===\n"
            f":root 變數：\n{root_block}\n"
            f"既有 CSS Class：{', '.join(classes)}\n\n"
            f"【style.css 尾端最新樣式（最後 4500 字）】：\n{css[-4500:]}"
        )

    if os.path.exists("engine.js"):
        with open("engine.js", "r", encoding="utf-8", errors="replace") as f:
            js = f.read()
        funcs = re.findall(r"^\s*(?:async\s+)?function\s+([A-Za-z0-9_]+\s*\([^)]*\))", js, re.MULTILINE)
        globals_list = re.findall(r"^(?:const|let)\s+([A-Za-z0-9_]+)\s*=", js, re.MULTILINE)
        func_text = "\n  ".join(funcs)
        blocks.append(
            f"=== engine.js（共 {len(js.splitlines())} 行，完整結構索引） ===\n"
            f"頂層宣告（前 80 項）：{', '.join(globals_list[:80])}\n"
            f"全部函式簽名（共 {len(funcs)} 個）：\n  {func_text}\n\n"
            f"【engine.js 開頭 2500 字】：\n{js[:2500]}\n\n"
            f"【engine.js 結尾 2500 字】：\n{js[-2500:]}"
        )

    if os.path.exists("data/story.json"):
        with open("data/story.json", "r", encoding="utf-8", errors="replace") as f:
            story_raw = f.read()
        scene_ids = []
        try:
            parsed = json.loads(story_raw)
            if isinstance(parsed, dict) and isinstance(parsed.get("scenes"), dict):
                scene_ids = list(parsed["scenes"].keys())
        except Exception:
            pass
        blocks.append(
            f"=== data/story.json（既有場景節點：{', '.join(scene_ids)}） ===\n"
            f"{story_raw[:12000]}"
        )

    return "\n\n".join(blocks)


def main():
    game_context = load_game_context()
    guardrails = load_guardrails()
    guardrail_section = f"\n\n【團隊前端開發防呆鐵律（設計規格時務必遵守）】：\n{guardrails}" if guardrails else ""
    source_dialog = load_source_dialog()

    if PLAN_MODE == "discuss":
        prompt = f"{source_dialog}\n\n【目前遊戲架構索引參考】：\n{game_context}"
        proposal = call_gemini(
            contents=prompt,
            system_instruction=DISCUSS_PLANNER_PROMPT,
            json_mode=False,
        )
        with open(PLAN_OUTPUT_PATH, "w", encoding="utf-8") as f:
            f.write(proposal.strip())
        print("企劃部已完成會議室企劃提案。")
        return

    prompt = (
        f"【定案需求與討論紀錄】：\n{source_dialog}"
        f"{guardrail_section}\n\n"
        f"【目前遊戲架構索引參考】：\n{game_context}"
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
