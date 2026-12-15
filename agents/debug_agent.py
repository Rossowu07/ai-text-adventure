import json
import os
import re
import subprocess
from llm_client import call_gemini

SYSTEM_PROMPT = """
你是武俠文字冒險網頁遊戲的「專職偵錯部（QA & Debug Agent）」。
請嚴格審查 index.html、engine.js 與 data/story.json，找出任何會導致「遊戲無法遊玩、按鈕無反應、數值異常、變數未定義或邏輯死路」的真實 Bug。

嚴格輸出 JSON 格式：
{
  "passed": true 或 false,
  "bugs": ["若發現明確 Bug，列出具體檔案與修正建議；無 Bug 則為空陣列 []"]
}
注意：僅回報「明確的程式或邏輯錯誤」，不要針對美觀或個人喜好判定不通過。
"""

FORBIDDEN_JS_PATTERNS = [
    (r"\.innerHTML\s*=", "資安違規：禁止使用 innerHTML 賦值，請改用 textContent 或 DOM API"),
    (r"\.outerHTML\s*=", "資安違規：禁止使用 outerHTML 賦值"),
    (r"\beval\s*\(", "資安違規：禁止使用 eval() 動態執行程式碼（連註解也請移除此字眼）"),
    (r"\bdocument\.write\s*\(", "資安違規：禁止使用 document.write()（連註解也請移除此字眼）"),
    (r"\.insertAdjacentHTML\s*\(", "資安違規：禁止使用 insertAdjacentHTML()"),
]

SECRET_PATTERNS = [
    (r"AIzaSy[0-9A-Za-z_-]{30,}", "資安違規：疑似硬編碼 Google / Gemini API Key"),
    (r"ghp_[0-9A-Za-z]{30,}", "資安違規：疑似硬編碼 GitHub Token"),
    (r"github_pat_[0-9A-Za-z_]{30,}", "資安違規：疑似硬編碼 GitHub Token"),
]


def check_security_rules() -> list[str]:
    errors = []
    for path in ["index.html", "style.css", "engine.js", "data/story.json"]:
        if not os.path.exists(path):
            continue
        with open(path, "r", encoding="utf-8") as f:
            lines = f.read().splitlines()
        for lineno, line in enumerate(lines, start=1):
            if path in ("engine.js", "index.html"):
                for pattern, desc in FORBIDDEN_JS_PATTERNS:
                    if re.search(pattern, line):
                        errors.append(f"[{path} 第 {lineno} 行] {desc}（原始碼：{line.strip()[:80]}）")
            for pattern, desc in SECRET_PATTERNS:
                if re.search(pattern, line):
                    errors.append(f"[{path} 第 {lineno} 行] {desc}")
    return errors


def check_js_syntax() -> list[str]:
    if not os.path.exists("engine.js"):
        return ["缺少 engine.js"]
    proc = subprocess.run(["node", "--check", "engine.js"], capture_output=True, text=True)
    if proc.returncode != 0:
        return [f"engine.js 語法錯誤：{proc.stderr.strip()}"]
    return []


def check_dom_alignment() -> list[str]:
    errors = []
    if not (os.path.exists("index.html") and os.path.exists("engine.js")):
        return errors
    with open("index.html", "r", encoding="utf-8") as f:
        html = f.read()
    with open("engine.js", "r", encoding="utf-8") as f:
        js = f.read()

    html_ids = set(re.findall(r'id=[\'"]([^\'"]+)[\'"]', html))
    js_ids = set(re.findall(r'getElementById\([\'"]([^\'"]+)[\'"]\)', js))

    missing_ids = js_ids - html_ids
    if missing_ids:
        errors.append(f"DOM ID 不匹配：engine.js 參照了 index.html 不存在的 id：{', '.join(missing_ids)}")
    return errors


def check_ai_logic() -> list[str]:
    files_text = []
    for path in ["index.html", "engine.js", "data/story.json"]:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                files_text.append(f"=== {path} ===\n{f.read()}\n")

    raw_text = call_gemini(
        contents="\n".join(files_text),
        system_instruction=SYSTEM_PROMPT,
        json_mode=True,
    )
    result = json.loads(raw_text)

    if not result.get("passed", True):
        return result.get("bugs", ["AI 偵錯部回報邏輯異常"])
    return []


def main():
    all_bugs = check_security_rules() + check_js_syntax() + check_dom_alignment()
    if not all_bugs:
        all_bugs.extend(check_ai_logic())

    if all_bugs:
        print("DEBUG_FAILED: " + " || ".join(all_bugs))
        raise SystemExit(1)

    print("DEBUG_PASSED: 所有資安規則、語法、DOM 對齊與遊戲邏輯檢查皆通過。")


if __name__ == "__main__":
    main()
