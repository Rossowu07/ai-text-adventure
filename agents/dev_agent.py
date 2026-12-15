import json
import os
from llm_client import call_gemini

ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
PLAN_SPEC = os.environ.get("PLAN_SPEC", "").strip()
FIX_HINT = os.environ.get("FIX_HINT", "").strip()

# 安全白名單：只允許程式部修改這 4 個遊戲前端檔案
ALLOWED_FILES = ["index.html", "style.css", "engine.js", "data/story.json"]

SYSTEM_PROMPT = """
你是武俠文字冒險網頁遊戲的「程式設計部」。
請嚴格依照【企劃部執行規格書】與【主管跨部門會診修復對策】，精準修改 index.html、style.css、engine.js 或 data/story.json。

嚴格規則：
1. 資安規範：engine.js 嚴禁使用 innerHTML、eval()、document.write()，一律使用 textContent 與 DOM API。
2. 劇情規範：data/story.json 必須為合法 JSON，且所有 next_scene 皆須對應到 scenes 中存在的節點。
3. DOM 對齊規範：engine.js 中使用 getElementById() 抓取的每一個 id，都必須在 index.html 中真實存在。
4. 最小改動原則：只輸出「有需要修改」的檔案完整內容；不需要修改的檔案請勿放入 files 物件中。
5. 維持繁體中文武俠江湖風格。

請嚴格輸出以下 JSON 格式：
{
  "summary": "簡短說明本次依企劃規格修改了哪些檔案與功能",
  "files": {
    "engine.js": "修改後的完整檔案內容（僅在需要修改時填入）"
  }
}
"""


def load_current_files() -> str:
    blocks = []
    for path in ALLOWED_FILES:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                blocks.append(f"=== {path} ===\n{f.read()}")
    return "\n\n".join(blocks)


def main():
    current_codebase = load_current_files()
    plan_section = (
        f"\n【企劃部《遊戲企劃執行規格書》（請優先照表施工）】：\n{PLAN_SPEC}\n"
        if PLAN_SPEC
        else ""
    )
    fix_section = (
        f"\n【AI 主管召集跨部門探討之修復對策（務必優先解決）】：\n{FIX_HINT}\n"
        if FIX_HINT
        else ""
    )

    prompt = (
        f"【需求標題】：{ISSUE_TITLE}\n"
        f"{plan_section}"
        f"{fix_section}\n"
        f"【原始背景紀錄】：\n{ISSUE_BODY}\n\n"
        f"【目前遊戲檔案內容】：\n{current_codebase}"
    )

    raw_text = call_gemini(
        contents=prompt,
        system_instruction=SYSTEM_PROMPT,
        json_mode=True,
    )
    result = json.loads(raw_text)
    updated_files = result.get("files", {})
    written = []

    for path, content in updated_files.items():
        if path not in ALLOWED_FILES or not isinstance(content, str):
            print(f"略過非白名單或無效檔案：{path}")
            continue
        if path.endswith(".json"):
            parsed = json.loads(content)
            content = json.dumps(parsed, ensure_ascii=False, indent=2)
        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        written.append(path)

    print(f"程式設計部完成更新：{result.get('summary', '')}，已寫入檔案：{written}")


if __name__ == "__main__":
    main()
