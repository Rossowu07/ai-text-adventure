import json
import os
import re
from llm_client import call_gemini

ALLOWED_FILES = ["index.html", "style.css", "engine.js", "data/story.json"]
WRITE_ORDER = ["data/story.json", "index.html", "style.css", "engine.js"]
GUARDRAILS_PATH = "agents/coding_guardrails.md"
GAME_DATA_PATH = "data/game_data.js"

FORBIDDEN_RULES = [
    (re.compile(r"\.innerHTML\s*\+?="), "禁止使用 innerHTML = 或 +="),
    (re.compile(r"\.outerHTML\s*\+?="), "禁止使用 outerHTML = 或 +="),
    (re.compile(r"\beval\s*\("), "禁止使用 eval()"),
    (re.compile(r"\bdocument\.write\s*\("), "禁止使用 document.write()"),
    (re.compile(r"\.insertAdjacentHTML\s*\("), "禁止使用 insertAdjacentHTML()"),
]

PLAN_FILES_PROMPT = """
你是武俠文字冒險網頁遊戲的「程式設計部主管」。
請閱讀企劃規格書與修復對策，決定本次需要修改哪些前端檔案。
僅允許從以下清單挑選：["index.html", "style.css", "engine.js", "data/story.json"]
（注意：data/game_data.js 為唯讀靜態資料層，不在修改清單內。）

請嚴格輸出精簡 JSON（只列檔名與摘要，不要輸出程式碼）：
{
  "summary": "一句話說明本次修改重點",
  "files_to_update": ["index.html", "style.css", "engine.js", "data/story.json"]
}
"""

SINGLE_FILE_PROMPT = """
你是武俠文字冒險網頁遊戲的「程式設計部」。
請根據企劃規格書、修復對策、團隊防呆鐵律與【目前磁碟最新遊戲檔案現況】，輸出修改後的「{target_file}」完整檔案內容。

嚴格規則：
1. 資安紅線：engine.js 與 index.html 嚴禁出現 innerHTML（含 = 與 +=）、outerHTML、eval()、document.write()、insertAdjacentHTML()（包含任何註解或舊程式碼中都必須徹底刪除），一律改用 textContent、document.createElement、replaceChildren 與明確的 if/switch 邏輯。
2. 劇情結構硬性規範：若目標為 data/story.json，最外層必須是 JSON 物件（dict），且必須包含 "scenes" 物件（例如 {{"scenes": {{"start": {{"title": "場景標題", "text": "劇情描述", "image": "assets/scenes/start.jpg", "choices": [{{"text": "選項文字", "next_scene": "next_id"}}]}}}}}}），嚴禁輸出最外層為陣列 [...] 的格式；所有 next_scene 皆須對應到 scenes 中存在的節點。
3. 跨檔契約與資料層隔離：
   - 系統已依照 data/story.json -> index.html -> style.css -> engine.js 的順序逐檔更新磁碟，下方【目前遊戲檔案現況】已是最新剛寫入的版本。
   - 寫 index.html 時，必須保留 <script src="data/game_data.js"></script> 位於 <script src="engine.js"></script> 正上方。
   - 寫 style.css 時，必須完整定義新版 index.html 與規格書契約表中的所有 class（含 position: relative、雙主題字色對比、.hidden 等）。
   - 寫 engine.js 時，每個 getElementById() 必須存在於新版 index.html，每個 className / classList.add() 寫入的 class 必須逐字存在於新版 style.css；統一呼叫 updateActionLog()（嚴禁殘留 setActionLog）；嚴禁重新宣告任何已在 data/game_data.js 宣告之全域常數（如 ELEMENT_META、ALL_IDIOMS、DUNGEON_STAGES、FALLBACK_STORY 等），亦嚴禁在 engine.js 內部重複宣告同名 let/const。
4. 完整性紅線：必須輸出「{target_file}」的完整純原始碼，嚴禁使用「// ... 省略」或僅輸出局部片段；不可刪除既有核心功能、DOMContentLoaded 入口與互動防抖邏輯；不要加上任何解釋文字或 Markdown 標記。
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
確保所有未閉合括號完整、保留原有劇情節點與其他頂層欄位（如 patrol_system），且所有 next_scene 皆指向有效節點，直接輸出合法的完整 JSON。
"""


def read_text_from_file_or_env(file_env_key: str, fallback_env_key: str) -> str:
    path = os.environ.get(file_env_key, "").strip()
    if path and os.path.isfile(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                content = f.read().strip()
            if content:
                return content
        except Exception:
            pass
    return os.environ.get(fallback_env_key, "").strip()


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
    if not symbols:
        return ""
    return (
        f"檔案：{GAME_DATA_PATH}（唯讀靜態資料層，已由 index.html 在 engine.js 之前全域載入）\n"
        f"已宣告常數清單（engine.js 直接讀取即可，嚴禁重複宣告）：{', '.join(symbols)}"
    )


def load_current_files() -> str:
    blocks = []
    for path in WRITE_ORDER:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                blocks.append(f"=== {path} ===\n{f.read()}")
    return "\n\n".join(blocks)


def snapshot_files() -> dict[str, str | None]:
    backups: dict[str, str | None] = {}
    for path in ALLOWED_FILES:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                backups[path] = f.read()
        else:
            backups[path] = None
    return backups


def restore_files(backups: dict[str, str | None], modified: list[str]):
    for path in modified:
        original = backups.get(path)
        if original is None:
            if os.path.exists(path):
                os.remove(path)
        else:
            with open(path, "w", encoding="utf-8") as f:
                f.write(original)


def build_context(
    issue_title: str,
    issue_body: str,
    plan_spec: str,
    fix_hint: str,
    current_codebase: str,
    guardrails: str,
    game_data_summary: str,
    written_files: list[str] = None,
) -> str:
    plan_section = f"\n【企劃部《遊戲企劃執行規格書》】：\n{plan_spec}\n" if plan_spec else ""
    fix_section = f"\n【AI 主管跨部門會診修復對策（務必優先解決）】：\n{fix_hint}\n" if fix_hint else ""
    guardrail_section = f"\n【團隊前端開發防呆鐵律（必須嚴格遵守）】：\n{guardrails}\n" if guardrails else ""
    data_section = f"\n【唯讀靜態資料層摘要（切勿於 engine.js 重複宣告）】：\n{game_data_summary}\n" if game_data_summary else ""
    written_section = (
        f"\n【本輪剛寫入磁碟之最新檔案（下方原始碼已即時刷新，請嚴格對齊其中的 DOM ID 與 CSS Class）】：{written_files}\n"
        if written_files
        else ""
    )
    return (
        f"【需求標題】：{issue_title}\n"
        f"{plan_section}"
        f"{fix_section}"
        f"{guardrail_section}"
        f"{data_section}"
        f"{written_section}\n"
        f"【原始背景紀錄】：\n{issue_body[:25000]}\n\n"
        f"【目前遊戲檔案現況（最新磁碟版本）】：\n{current_codebase}"
    )


def main():
    issue_title = os.environ.get("ISSUE_TITLE", "").strip()
    issue_body = read_text_from_file_or_env("DISCUSSION_HISTORY_FILE", "ISSUE_BODY")
    plan_spec = read_text_from_file_or_env("PLAN_SPEC_FILE", "PLAN_SPEC")
    fix_hint = read_text_from_file_or_env("FIX_HINT_FILE", "FIX_HINT")
    guardrails = load_guardrails()
    game_data_summary = summarize_game_data()

    initial_context = build_context(
        issue_title, issue_body, plan_spec, fix_hint, load_current_files(), guardrails, game_data_summary
    )

    plan_raw = call_gemini(
        contents=initial_context,
        system_instruction=PLAN_FILES_PROMPT,
        json_mode=True,
    )
    plan_data = json.loads(strip_code_fences(plan_raw))
    raw_targets = [f for f in plan_data.get("files_to_update", []) if f in ALLOWED_FILES]
    targets = [f for f in WRITE_ORDER if f in raw_targets]
    summary = plan_data.get("summary", "")

    backups = snapshot_files()
    written = []

    try:
        for path in targets:
            print(f"[DEV] 正在單獨生成檔案（滾動上下文刷新中）：{path}...")
            latest_context = build_context(
                issue_title, issue_body, plan_spec, fix_hint, load_current_files(), guardrails, game_data_summary, written
            )
            file_prompt = f"目標修改檔案：{path}\n\n{latest_context}"

            raw_content = call_gemini(
                contents=file_prompt,
                system_instruction=SINGLE_FILE_PROMPT.format(target_file=path),
                json_mode=(path.endswith(".json")),
            )
            content = strip_code_fences(raw_content)

            if path in ("engine.js", "index.html"):
                for fix_try in range(1, 4):
                    violations = find_forbidden_lines(content)
                    if not violations:
                        break
                    violation_report = "\n".join(violations)
                    print(f"[DEV] {path} 第 {fix_try} 次資安自檢發現違規：\n{violation_report}")
                    retry_prompt = (
                        f"以下 {path} 程式碼在指定行號仍包含資安禁止語法，請逐一改寫或刪除這些行（連註解也不可保留該關鍵字），"
                        f"並輸出完整乾淨的 {path} 原始碼（不可省略任何函式）：\n\n【違規明細】：\n{violation_report}\n\n【待修正完整程式碼】：\n{content}"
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
    except Exception:
        if written:
            print(f"[DEV] 寫檔中途異常，自動還原已修改檔案（Rollback）：{written}")
            restore_files(backups, written)
        raise

    print(f"程式設計部完成更新：{summary}，已寫入檔案（依序）：{written}")


if __name__ == "__main__":
    main()
