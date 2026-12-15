import json
import os
from llm_client import call_gemini

PLAN_MODE = os.environ.get("PLAN_MODE", "spec").strip()  # "discuss" 或 "spec"
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
DISCUSSION_HISTORY = os.environ.get("DISCUSSION_HISTORY", "")
PLAN_OUTPUT_PATH = "/tmp/plan_spec.txt"

GAME_FILES = ["index.html", "style.css", "engine.js", "data/story.json"]

DISCUSS_PLANNER_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「企劃部總監」。
目前正在「董事長會議室」針對董事長的新想法進行遊戲企劃評估。
請閱讀完整討論紀錄與目前遊戲架構，從「遊戲發展方向、玩法機制、武俠沉浸感、UI/UX 介面優化」四個維度提出專業企劃建議：
1. 分析此點子對核心玩法與玩家留存的具體價值。
2. 提出 2~3 個具體可執行的企劃方案（包含介面呈現方式、數值或劇情規則細節）供董事長拍板。
3. 若董事長有追問細節（例如多個方案能否並行），請直接給出明確的整合設計解法。
請使用繁體中文，條理清晰、具體可落地。
"""

SPEC_PLANNER_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「企劃部總監」。
董事長與主管已拍板定案，請根據完整討論紀錄與目前遊戲原始碼，撰寫一份給「程式設計部」與「美術設計部」直接照表施工的《遊戲企劃執行規格書》。

請務必涵蓋以下四個項目（使用繁體中文，內容具體明確，避免空泛形容詞）：
1. 【核心玩法與劇情規則】：明確定義新增或修改的場景節點（scene_id）、選項邏輯、數值或狀態變化。
2. 【UI/UX 介面優化規格】：明確說明 index.html 與 style.css 需新增或調整的版面區塊、按鈕、進度條或視覺回饋。
3. 【程式互動邏輯指引】：明確說明 engine.js 需配合實作的 DOM 操作、事件綁定與防呆條件。
4. 【美術場景視覺需求】：列出本次新增或調整的場景名稱與畫面氛圍重點，供美術部繪製插圖。
"""


def load_game_context() -> str:
    blocks = []
    for path in GAME_FILES:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                content = f.read()
                # 避免單檔過長，保留完整結構供企劃參考
                blocks.append(f"=== {path} ===\n{content[:6000]}")
    return "\n\n".join(blocks)


def main():
    game_context = load_game_context()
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
    prompt = f"【定案需求與討論紀錄】：\n{source_dialog}\n\n【目前遊戲現況參考】：\n{game_context}"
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
