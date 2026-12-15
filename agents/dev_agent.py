
import json
import os
from google import genai
from google.genai import types

GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
FIX_HINT = os.environ.get("FIX_HINT", "").strip()
STORY_PATH = "data/story.json"

client = genai.Client(api_key=GEMINI_API_KEY)

SYSTEM_PROMPT = """
你是武俠文字冒險遊戲的「程式設計與更新 Agent」。
你會收到目前的 data/story.json 以及玩家的新需求，請輸出「更新後的完整 story.json」。
嚴格規則：
1. 必須保留原有的 JSON 結構（包含 initial_state 與 scenes）。
2. 所有選項中的 next_scene 必須對應到 scenes 中實際存在的 key，嚴禁出現死路。
3. 維持武俠江湖風格（繁體中文、氣血/內力/行囊設定）。
4. 僅輸出合法的純 JSON 內容。
"""

def main():
    with open(STORY_PATH, "r", encoding="utf-8") as f:
        current_story = f.read()

     fix_section = f"\n【AI 主管退回修正指令（務必優先修復）】：{FIX_HINT}\n" if FIX_HINT else ""
    prompt = (
        f"【新需求標題】：{ISSUE_TITLE}\n"
        f"【新需求內容】：{ISSUE_BODY}\n"
        f"{fix_section}\n"
        f"【目前的 data/story.json】：\n{current_story}"
    )

    resp = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json"
        )
    )

    # 驗證輸出為合法 JSON 後寫回檔案
    updated_data = json.loads(resp.text)
    with open(STORY_PATH, "w", encoding="utf-8") as f:
        json.dump(updated_data, f, ensure_ascii=False, indent=2)

    print("程式 Agent 已完成 data/story.json 更新。")

if __name__ == "__main__":
    main()
