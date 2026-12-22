import json
import os
import re
import time
import requests
from llm_client import call_gemini

DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")
MIN_VALID_IMAGE_BYTES = 5000
SCENE_IMG_REF_RE = re.compile(r"assets/scenes/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)")

PLANNER_AUDIT_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「企劃部總監」。
你每天必須巡查整個遊戲的介面、玩法內容與劇情架構，提出高價值的《遊戲發展與優化提案》。
請先完整閱讀下方提供的「全專案函式索引、DOM/CSS 結構與劇情資料」，避免重複提案已經實作完成的功能。

請嚴格遵守以下格式（繁體中文，總字數控制在 1200 字以內）：
1. 【企劃部巡查觀察】：簡述目前場景數量、已實作核心系統（如雙軌陣法、巡檢令／通緝系統等）與介面玩法現況。
2. 【今日至少三點核心提案】（必須提出至少 3 點，並標註類別）：
   - 🔧 體驗與錯漏修正（若有缺圖、數值不平衡、錯字或體驗瑕疵）
   - ✨ 介面與玩法優化（UI 版面、戰鬥回饋、武俠氛圍或選擇張力優化）
   - 🚀 遊戲發展方向擴充（尚未實作的新系統，如內功心法、門派聲望、隨機奇遇或新章節構想）
3. 【請董事長指示】：列出 1~2 個開放式問題，詢問董事長今天想優先啟動哪一項。
"""


def notify_discord(msg: str):
    if not DISCORD_WEBHOOK_URL:
        return
    chunks = []
    current = ""
    for raw_line in msg.splitlines(keepends=True):
        segments = [raw_line[i : i + 1900] for i in range(0, len(raw_line), 1900)] or [""]
        for seg in segments:
            if len(current) + len(seg) > 1900:
                if current.strip():
                    chunks.append(current.strip())
                current = seg
            else:
                current += seg
    if current.strip():
        chunks.append(current.strip())

    for idx, chunk in enumerate(chunks):
        try:
            resp = requests.post(DISCORD_WEBHOOK_URL, json={"content": chunk}, timeout=15)
            if resp.status_code >= 400:
                print(f"[DAILY_AUDIT] Discord 推播回傳異常狀態碼：{resp.status_code}")
            if idx < len(chunks) - 1:
                time.sleep(1)
        except Exception as e:
            print(f"[DAILY_AUDIT] Discord 推播失敗：{e}")


def is_valid_image(path: str) -> bool:
    norm = os.path.normpath(path)
    return os.path.isfile(norm) and os.path.getsize(norm) > MIN_VALID_IMAGE_BYTES


def build_engine_index(engine_code: str) -> str:
    funcs = re.findall(r"^\s*(?:async\s+)?function\s+([A-Za-z0-9_]+\s*\([^)]*\))", engine_code, re.MULTILINE)
    consts = re.findall(r"^(?:const|let)\s+([A-Za-z0-9_]+)\s*=", engine_code, re.MULTILINE)
    lines = [
        f"- 總行數：{len(engine_code.splitlines())} 行",
        f"- 全域變數／常數（前 60 項）：{', '.join(consts[:60])}",
        f"- 全部函式簽名清單（共 {len(funcs)} 個）：\n  " + "\n  ".join(funcs),
    ]
    return "\n".join(lines)


def build_ui_index() -> str:
    parts = []
    if os.path.exists("index.html"):
        with open("index.html", "r", encoding="utf-8", errors="replace") as f:
            html = f.read()
        ids = sorted(set(re.findall(r'id=[\'"]([^\'"]+)[\'"]', html)))
        parts.append(f"【index.html DOM ID（共 {len(ids)} 個）】：{', '.join(ids)}")
    if os.path.exists("style.css"):
        with open("style.css", "r", encoding="utf-8", errors="replace") as f:
            css = f.read()
        clean_css = re.sub(r"/\*.*?\*/", "", css, flags=re.DOTALL)
        classes = sorted(set(re.findall(r"\.([a-zA-Z_][a-zA-Z0-9_-]*)", clean_css)))
        parts.append(f"【style.css 類別總覽（共 {len(classes)} 個）】：{', '.join(classes[:100])}")
    return "\n".join(parts)


def main():
    story_text = ""
    scenes = {}
    missing_images = []
    seen_imgs = set()

    if os.path.exists("data/story.json"):
        with open("data/story.json", "r", encoding="utf-8") as f:
            story_text = f.read()
        try:
            story = json.loads(story_text)
            if isinstance(story, dict) and isinstance(story.get("scenes"), dict):
                scenes = story["scenes"]
        except Exception as e:
            missing_images.append(f"story.json 解析異常：{e}")

    for sid, sdata in scenes.items():
        if isinstance(sdata, dict):
            img = str(sdata.get("image", "")).strip()
            if not img:
                missing_images.append(f"{sid}（未填 image）")
            else:
                seen_imgs.add(img)
                if not is_valid_image(img):
                    missing_images.append(f"{sid}（{img}）")

    engine_code = ""
    if os.path.exists("engine.js"):
        with open("engine.js", "r", encoding="utf-8", errors="replace") as f:
            engine_code = f.read()

    for raw_text in (story_text, engine_code):
        for ref in sorted(set(SCENE_IMG_REF_RE.findall(raw_text))):
            if ref not in seen_imgs:
                seen_imgs.add(ref)
                if not is_valid_image(ref):
                    missing_images.append(ref)

    audit_input = (
        f"【目前總場景數】：{len(scenes)}\n"
        f"【缺少或損毀的插圖】：{missing_images if missing_images else '無'}\n\n"
        f"{build_ui_index()}\n\n"
        f"【engine.js 完整架構索引】：\n{build_engine_index(engine_code)}\n\n"
        f"【story.json 內容（上限 10000 字）】：\n{story_text[:10000]}"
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

    notify_discord(report)
    print(report)


if __name__ == "__main__":
    main()
