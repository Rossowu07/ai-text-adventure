import json
import os
import re
import subprocess
from google import genai
from google.genai import types

GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
client = genai.Client(api_key=GEMINI_API_KEY)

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

    html_ids = set(re.findall(r'id=["\']([^"\']+)["\']', html))
    js_ids = set(re.findall(r'getElementById\(["\']([^"\']+)["\']\)', js))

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

    resp = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents="\n".join(files_text),
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json",
        ),
    )
    result = json.loads(resp.text)
    if not result.get("passed", True):
        return result.get("bugs", ["AI 偵錯部回報邏輯異常"])
    return []


def main():
    all_bugs = check_js_syntax() + check_dom_alignment()
    # 若靜態檢查已通過，再交給 AI 做深度邏輯審查
    if not all_bugs:
        all_bugs.extend(check_ai_logic())

    if all_bugs:
        print("DEBUG_FAILED:" + " || ".join(all_bugs))
        raise SystemExit(1)

    print("DEBUG_PASSED: 所有語法、DOM 對齊與遊戲邏輯檢查皆通過。")


if __name__ == "__main__":
    main()
