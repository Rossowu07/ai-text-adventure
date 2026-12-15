import json
import os
import requests
from google import genai
from google.genai import types

GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")
client = genai.Client(api_key=GEMINI_API_KEY)

SYSTEM_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「AI 主管」。
你每天必須巡查整個遊戲的程式碼、劇情內容與美術插圖，向董事長（使用者）提交一份精簡、高價值的《每日巡查與產品精進提案》。

請嚴格遵守以下格式（繁體中文，總字數控制在 1500 字以內，適合 Discord 閱讀）：
1. 【巡查現況】：簡述目前場景數量、缺圖或邏輯問題。
2. 【今日至少三點核心提案】（必須提出至少 3 點，並標註類別）：
   - 🔧 錯誤修正（若有缺圖、數值不平衡、錯字或體驗瑕疵）
   - ✨ 精進建議（介面、戰鬥回饋、武俠氛圍或選擇張力優化）
   - 🚀 擴充討論（新系統如內功心法、門派聲望、隨機奇遇或新章節構想）
3. 【請董事長指示】：列出 1~2 個開放式問題，詢問董事長今天想優先啟動哪一項（方便直接開 Issue 派單）。
"""


def main():
    with open("data/story.json", "r", encoding="utf-8") as f:
        story_text = f.read()
    story = json.loads(story_text)
    scenes = story.get("scenes", {})

    missing_images = [
        sid for sid, sdata in scenes.items()
        if not sdata.get("image") or not os.path.exists(sdata["image"])
    ]

    with open("engine.js", "r", encoding="utf-8") as f:
        engine_code = f.read()

    audit_input = (
        f"【目前總場景數】：{len(scenes)}\n"
        f"【缺少插圖的場景】：{missing_images if missing_images else '無'}\n\n"
        f"【story.json 內容】：\n{story_text}\n\n"
        f"【engine.js 內容】：\n{engine_code[:3000]}"
    )

    resp = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=audit_input,
        config=types.GenerateContentConfig(system_instruction=SYSTEM_PROMPT),
    )

    report = f"☀️ **【AI 主管每日巡查與精進提案】**\n\n{resp.text.strip()}"

    if DISCORD_WEBHOOK_URL:
        # Discord 單則上限 2000 字，保險截斷
        requests.post(DISCORD_WEBHOOK_URL, json={"content": report[:1950]}, timeout=15)
    print(report)


if __name__ == "__main__":
    main()
