import json
import os
from google import genai
from google.genai import types

GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
FIX_HINT = os.environ.get("FIX_HINT", "").strip()

# 安全白名單：只允許程式部修改這 4 個遊戲前端檔案
ALLOWED_FILES = ["index.html", "style.css", "engine.js", "data/story.json"]

client = genai.Client(api_key=GEMINI_API_KEY)

SYSTEM_PROMPT = """
你是武俠文字冒險網頁遊戲的「程式設計與更新 Agent」。
你可以依照需求直接修改遊戲的 index.html、style.css、engine.js 或 data/story.json。

嚴格規則：
1. 資安規範：engine.js 嚴禁使用 innerHTML、eval()、document.write()，一律使用 textContent 與 DOM API。
2. 劇情規範：data/story.json 必須為合法 JSON，且所有 next_scene 皆須對應到 scenes 中存在的節點。
3. 最小改動原則：只輸出「有需要修改」的檔案完整內容；不需要修改的檔案請勿放入 files 物件中。
4. 維持繁體中文武俠江湖風格。

請嚴格輸出以下 JSON 格式：
{
  "summary": "簡短說明本次修改了哪些檔案與功能",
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
                blocks.append(f"=== {path} ===\n{f.read()}\n")
    return "\n".join(blocks)


def main():
    current_codebase = load_current_files()
    fix_section = f"\n【偵錯部／AI 主管退回修復清單（務必優先解決）】：\n{FIX_HINT}\n" if FIX_HINT else ""

    prompt = (
        f"【需求標題】：{ISSUE_TITLE}\n"
        f"【需求內容】：{ISSUE_BODY}\n"
        f"{fix_section}\n"
        f"【目前遊戲檔案內容】：\n{current_codebase}"
    )

    resp = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json",
        ),
    )

    result = json.loads(resp.text)
    updated_files = result.get("files", {})
    written = []

    for path, content in updated_files.items():
        if path not in ALLOWED_FILES or not isinstance(content, str):
            print(f"略過非白名單或無效檔案：{path}")
            continue
        # 若為 JSON 檔，先驗證格式合法再寫入
        if path.endswith(".json"):
            parsed = json.loads(content)
            content = json.dumps(parsed, ensure_ascii=False, indent=2)

        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        written.append(path)

    print(f"程式部完成改寫：{written}｜摘要：{result.get('summary', '')}")


if __name__ == "__main__":
    main()
