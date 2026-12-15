import json
import os
import requests
from llm_client import call_gemini

DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")

PLANNER_AUDIT_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「企劃部總監」。
你每天必須巡查整個遊戲的介面、玩法內容與劇情架構，提出高價值的《遊戲發展與優化提案》。

請嚴格遵守以下格式（繁體中文，總字數控制在 1200 字以內）：
1. 【企劃部巡查觀察】：簡述目前場景數量、劇情豐富度與介面玩法現況。
2. 【今日至少三點核心提案】（必須提出至少 3 點，並標註類別）：
   - 🔧 體驗與錯漏修正（若有缺圖、數值不平衡、錯字或體驗瑕疵）
   - ✨ 介面與玩法優化（UI 版面、戰鬥回饋、武俠氛圍或選擇張力優化）
   - 🚀 遊戲發展方向擴充（新系統如內功心法、門派聲望、隨機奇遇或新章節構想）
3. 【請董事長指示】：列出 1~2 個開放式問題，詢問董事長今天想優先啟動哪一項。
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

    planner_proposal = call_gemini(
        contents=audit_input,
        system_instruction=PLANNER_AUDIT_PROMPT,
        json_mode=False,
    )

    report = (
        f"☀️ **【AI 主管每日工作彙報｜🎯 企劃部巡查與遊戲發展提案】**\n"
        f"董事長好，企劃部已完成今日全遊戲巡查，以下為企劃部提交的優化與發展提案，請董事長指示（可直接開新 Issue 交辦企劃部討論）：\n\n"
        f"{planner_proposal.strip()}"
    )

    if DISCORD_WEBHOOK_URL:
        requests.post(DISCORD_WEBHOOK_URL, json={"content": report[:1950]}, timeout=15)
    print(report)


if __name__ == "__main__":
    main()
