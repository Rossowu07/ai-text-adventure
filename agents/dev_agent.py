import json
import os
import re
from llm_client import call_gemini

ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
PLAN_SPEC = os.environ.get("PLAN_SPEC", "").strip()
FIX_HINT = os.environ.get("FIX_HINT", "").strip()

ALLOWED_FILES = ["index.html", "style.css", "engine.js", "data/story.json"]

FORBIDDEN_RULES = [
    (re.compile(r"\.innerHTML\s*="), "禁止使用 innerHTML ="),
    (re.compile(r"\.outerHTML\s*="), "禁止使用 outerHTML ="),
    (re.compile(r"\beval\s*\("), "禁止使用 eval()"),
    (re.compile(r"\bdocument\.write\s*\("), "禁止使用 document.write()"),
    (re.compile(r"\.insertAdjacentHTML\s*\("), "禁止使用 insertAdjacentHTML()"),
]

PLAN_FILES_PROMPT = """
你是武俠文字冒險網頁遊戲的「程式設計部主管」。
請閱讀企劃規格書與修復對策，決定本次需要修改哪些前端檔案。
僅允許從以下清單挑選：["index.html", "style.css", "engine.js", "data/story.json"]

請嚴格輸出精簡 JSON（只列檔名與摘要，不要輸出程式碼）：
{
  "summary": "一句話說明本次修改重點",
  "files_to_update": ["engine.js", "data/story.json"]
}
"""

SINGLE_FILE_PROMPT = """
你是武俠文字冒險網頁遊戲的「程式設計部」。
請根據企劃規格書與修復對策，輸出修改後的「{target_file}」完整檔案內容。

嚴格規則：
1. 資安紅線：engine.js 與 index.html 嚴禁出現 innerHTML、outerHTML、eval()、document.write()、insertAdjacentHTML()（包含任何註解或舊程式碼中都必須徹底刪除），一律改用 textContent、document.createElement 與明確的 if/switch 邏輯。
2. 劇情結構硬性規範：若目標為 data/story.json，最外層必須是 JSON 物件（dict），且必須包含 "scenes" 物件（例如 {{"scenes": {{"start": {{"title": "場景標題", "text": "劇情描述", "image": "assets/scenes/start.jpg", "choices": [{{"text": "選項文字", "next_scene": "next_id"}}]}}}}}}），嚴禁輸出最外層為陣列 [...] 的格式；所有 next_scene 皆須對應到 scenes 中存在的節點。
3. DOM 對齊規範：engine.js 中使用 getElementById() 抓取的每一個 id，都必須在 index.html 中真實存在。
4. 輸出格式：請直接輸出「{target_file}」的純原始碼內容，不要加上任何解釋文字或 Markdown 標記。
"""

JSON_REPAIR_PROMPT = """
你是 JSON 結構與語法修復專家。以下 data/story.json 內容在生成時發生語法截斷或結構錯誤（例如最外層被誤寫為陣列 list 而非物件 dict）。
import json
import os
import re
from llm_client import call_gemini

ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
PLAN_SPEC = os.environ.get("PLAN_SPEC", "").strip()
FIX_HINT = os.environ.get("FIX_HINT", "").strip()

ALLOWED_FILES = ["index.html", "style.css", "engine.js", "data/story.json"]

FORBIDDEN_RULES = [
    (re.compile(r"\.innerHTML\s*="), "禁止使用 innerHTML ="),
    (re.compile(r"\.outerHTML\s*="), "禁止使用 outerHTML ="),
    (re.compile(r"\beval\s*\("), "禁止使用 eval()"),
    (re.compile(r"\bdocument\.write\s*\("), "禁止使用 document.write()"),
    (re.compile(r"\.insertAdjacentHTML\s*\("), "禁止使用 insertAdjacentHTML()"),
]

PLAN_FILES_PROMPT = """
你是武俠文字冒險網頁遊戲的「程式設計部主管」。
請閱讀企劃規格書與修復對策，決定本次需要修改哪些前端檔案。
僅允許從以下清單挑選：["index.html", "style.css", "engine.js", "data/story.json"]

請嚴格輸出精簡 JSON（只列檔名與摘要，不要輸出程式碼）：
{
  "summary": "一句話說明本次修改重點",
  "files_to_update": ["engine.js", "data/story.json"]
}
"""

SINGLE_FILE_PROMPT = """
你是武俠文字冒險網頁遊戲的「程式設計部」。
請根據企劃規格書與修復對策，輸出修改後的「{target_file}」完整檔案內容。

嚴格規則：
1. 資安紅線：engine.js 與 index.html 嚴禁出現 innerHTML、outerHTML、eval()、document.write()、insertAdjacentHTML()（包含任何註解或舊程式碼中都必須徹底刪除），一律改用 textContent、document.createElement 與明確的 if/switch 邏輯。
2. 劇情結構硬性規範：若目標為 data/story.json，最外層必須是 JSON 物件（dict），且必須包含 "scenes" 物件（例如 {{"scenes": {{"start": {{"title": "場景標題", "text": "劇情描述", "image": "assets/scenes/start.jpg", "choices": [{{"text": "選項文字", "next_scene": "next_id"}}]}}}}}}），嚴禁輸出最外層為陣列 [...] 的格式；所有 next_scene 皆須對應到 scenes 中存在的節點。
3. DOM 對齊規範：engine.js 中使用 getElementById() 抓取的每一個 id，都必須在 index.html 中真實存在。
4. 輸出格式：請直接輸出「{target_file}」的純原始碼內容，不要加上任何解釋文字或 Markdown 標記。
"""

JSON_REPAIR_PROMPT = """
你是 JSON 結構與語法修復專家。以下 data/story.json 內容在生成時發生語法截斷或結構錯誤（例如最外層被誤寫為陣列 list 而非物件 dict）。
請將其修復並轉換為合法且完整的標準格式：
{
  "scenes": {
    "start": {
      "title": "標題",
      "text": "內容",
      "image": "assets/scenes/start.jpg",
      "choices": [
        {"text": "選項", "next_scene": "目標節點id"}
      ]
    }
  }
}
確保所有未閉合括號完整、保留原有劇情節點且所有 next_scene 皆指向有效節點，直接輸出合法的完整 JSON。
"""


def strip_code_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    return cleaned


def find_forbidden_lines(content: str) -> list[str]:
    hits = []
    for lineno, line in enumerate(content.splitlines(), start=1):
        for pattern, label in FORBIDDEN_RULES:
            if pattern.search(line):
                hits.append(f"第 {lineno} 行（{label}）：{line.strip()[:100]}")
    return hits


def validate_story_schema(data) -> str:
    if not isinstance(data, dict):
        return f"最外層必須為 JSON 物件（dict），不能是 {type(data).__name__}"
    scenes = data.get("scenes")
    if not isinstance(scenes, dict) or not scenes:
        return "缺少有效的 'scenes' 物件字典"
    if "start" not in scenes:
        return "'scenes' 物件中缺少起始節點 'start'"
    return ""


def load_current_files() -> str:
    blocks = []
    for path in ALLOWED_FILES:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                blocks.append(f"=== {path} ===\n{f.read()}")
    return "\n\n".join(blocks)


def main():
    current_codebase = load_current_files()
    plan_section = f"\n【企劃部《遊戲企劃執行規格書》】：\n{PLAN_SPEC}\n" if PLAN_SPEC else ""
    fix_section = f"\n【AI 主管跨部門會診修復對策（務必優先解決）】：\n{FIX_HINT}\n" if FIX_HINT else ""

    base_context = (
        f"【需求標題】：{ISSUE_TITLE}\n"
        f"{plan_section}"
        f"{fix_section}\n"
        f"【原始背景紀錄】：\n{ISSUE_BODY}\n\n"
        f"【目前遊戲檔案現況】：\n{current_codebase}"
    )

    plan_raw = call_gemini(
        contents=base_context,
        system_instruction=PLAN_FILES_PROMPT,
        json_mode=True,
    )
    plan_data = json.loads(strip_code_fences(plan_raw))
    targets = [f for f in plan_data.get("files_to_update", []) if f in ALLOWED_FILES]
    summary = plan_data.get("summary", "")

    written = []
    for path in targets:
        print(f"[DEV] 正在單獨生成檔案：{path}...")
        file_prompt = f"目標修改檔案：{path}\n\n{base_context}"
        raw_content = call_gemini(
            contents=file_prompt,
            system_instruction=SINGLE_FILE_PROMPT.format(target_file=path),
            json_mode=(path.endswith(".json")),
        )
        content = strip_code_fences(raw_content)

        # 若為 JS/HTML，最多執行 3 次精準行號自檢與重寫，直到 0 違規
        if path in ("engine.js", "index.html"):
            for fix_try in range(1, 4):
                violations = find_forbidden_lines(content)
                if not violations:
                    break
                violation_report = "\n".join(violations)
                print(f"[DEV] {path} 第 {fix_try} 次資安自檢發現違規：\n{violation_report}")
                retry_prompt = (
                    f"以下 {path} 程式碼在指定行號仍包含資安禁止語法，請逐一改寫或刪除這些行（連註解也不可保留該關鍵字），"
                    f"並輸出完整乾淨的 {path} 原始碼：\n\n【違規明細】：\n{violation_report}\n\n【待修正完整程式碼】：\n{content}"
                )
                content = strip_code_fences(
                    call_gemini(
                        contents=retry_prompt,
                        system_instruction=SINGLE_FILE_PROMPT.format(target_file=path),
                        json_mode=False,
                    )
                )

            remaining = find_forbidden_lines(content)
            if remaining:
                raise RuntimeError(f"{path} 經 3 次自檢重寫仍含資安違規：{'; '.join(remaining)}")

        # 若為 JSON 檔，同時驗證語法合法性與 {"scenes": {...}} 結構規範
        if path.endswith(".json"):
            try:
                parsed = json.loads(content)
                schema_err = validate_story_schema(parsed)
                if schema_err:
                    raise ValueError(schema_err)
            except Exception as je:
                print(f"[DEV] {path} 驗證異常（{je}），啟動結構與語法自動修復...")
                repaired = strip_code_fences(
                    call_gemini(
                        contents=f"錯誤原因：{je}\n\n待修復內容：\n{content}",
                        system_instruction=JSON_REPAIR_PROMPT,
                        json_mode=True,
                    )
                )
                parsed = json.loads(repaired)
                schema_err = validate_story_schema(parsed)
                if schema_err:
                    raise RuntimeError(f"{path} 經自動修復後仍不符合結構規範：{schema_err}")
            content = json.dumps(parsed, ensure_ascii=False, indent=2)

        # 寫入磁碟前防截斷護欄：若原檔 >= 80 行且新檔低於原檔 60%，直接阻擋覆寫
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as old_f:
                old_lines = len(old_f.read().splitlines())
            new_lines = len(content.splitlines())
            if old_lines >= 80 and new_lines < int(old_lines * 0.6):
                raise RuntimeError(
                    f"{path} 疑似被截斷或只輸出局部片段（原 {old_lines} 行 → 新 {new_lines} 行），已阻擋覆寫！"
                )

        with open(path, "w", encoding="utf-8") as f:
            f.write(content)
        written.append(path)

    print(f"程式設計部完成更新：{summary}，已寫入檔案：{written}")


if __name__ == "__main__":
    main()
