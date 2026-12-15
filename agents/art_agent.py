import hashlib
import json
import os
import time
import urllib.parse
import requests
from google import genai
from google.genai import types

GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
STORY_PATH = "data/story.json"
ASSETS_DIR = os.path.normpath("assets/scenes")

client = genai.Client(api_key=GEMINI_API_KEY)

PROMPT_SYSTEM = """
你是武俠遊戲的資深美術總監。
請將以下繁體中文的武俠場景標題與劇情描述，轉換為一段簡潔、具畫面感的「英文」AI 繪圖提示詞（50 字以內）。
風格要求：
- Chinese wuxia dark fantasy ink wash painting style, atmospheric lighting, cinematic wide shot
- 嚴禁出現任何文字、浮水印、UI 介面或現代物品
- 只輸出英文提示詞本身，不要加引號或額外說明
"""


def build_image_prompt(title: str, text: str) -> str:
    resp = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=f"場景標題：{title}\n劇情描述：{text}",
        config=types.GenerateContentConfig(system_instruction=PROMPT_SYSTEM),
    )
    return resp.text.strip()


def download_pollinations_image(prompt: str, save_path: str, seed: int) -> bool:
    encoded = urllib.parse.quote(prompt, safe="")
    url = (
        f"https://image.pollinations.ai/prompt/{encoded}"
        f"?width=1024&height=576&nologo=true&seed={seed}"
    )
    headers = {"User-Agent": "AI-Wuxia-Art-Agent/1.0"}

    for attempt in range(1, 4):
        try:
            resp = requests.get(url, headers=headers, timeout=60)
            content_type = resp.headers.get("Content-Type", "")
            if resp.status_code == 200 and content_type.startswith("image/") and len(resp.content) > 5000:
                os.makedirs(os.path.dirname(save_path), exist_ok=True)
                with open(save_path, "wb") as f:
                    f.write(resp.content)
                return True
            print(f"[重試 {attempt}/3] 圖片回應異常：HTTP {resp.status_code}, {content_type}")
        except Exception as e:
            print(f"[重試 {attempt}/3] 下載失敗：{e}")
        time.sleep(4)
    return False


def main():
    with open(STORY_PATH, "r", encoding="utf-8") as f:
        story = json.load(f)

    scenes = story.get("scenes", {})
    generated_count = 0

    for scene_id, scene in scenes.items():
        img_path = scene.get("image", "").strip()
        if not img_path:
            continue

        norm_path = os.path.normpath(img_path)
        if not norm_path.startswith(ASSETS_DIR + os.sep):
            print(f"略過不安全路徑：{img_path}")
            continue

        if os.path.exists(norm_path):
            print(f"已存在插圖，略過：{norm_path}")
            continue

        print(f"正在繪製場景 [{scene_id}] -> {norm_path} ...")
        prompt = build_image_prompt(scene.get("title", scene_id), scene.get("text", ""))
        seed = int(hashlib.md5(scene_id.encode("utf-8")).hexdigest()[:8], 16) % 100000

        if download_pollinations_image(prompt, norm_path, seed):
            print(f"完成繪製：{norm_path}")
            generated_count += 1
        else:
            print(f"場景 [{scene_id}] 繪製失敗，先保留佔位框。")

        # 避免短時間密集請求觸發限流
        time.sleep(3)

    print(f"美術 Agent 作業結束，本次共新增 {generated_count} 張場景插圖。")


if __name__ == "__main__":
    main()
