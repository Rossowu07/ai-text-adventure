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
請將以下繁體中文的武俠場景標題與劇情描述，轉換為一段簡潔、具畫面感的「英文」AI 繪圖提示詞（40 字以內）。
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
    headers = {"User-Agent": "AI-Wuxia-Art-Agent/2.0"}

    for attempt in range(1, 6):
        try:
            resp = requests.get(url, headers=headers, timeout=90)
            content_type = resp.headers.get("Content-Type", "")
            if resp.status_code == 200 and content_type.startswith("image/") and len(resp.content) > 5000:
                os.makedirs(os.path.dirname(save_path), exist_ok=True)
                with open(save_path, "wb") as f:
                    f.write(resp.content)
                return True
            print(f"[重試 {attempt}/5] 回應異常：HTTP {resp.status_code}, {content_type}")
        except Exception as e:
            print(f"[重試 {attempt}/5] 下載失敗：{e}")
        time.sleep(attempt * 5)  # 指數退避：5s, 10s, 15s, 20s
    return False


def main():
    with open(STORY_PATH, "r", encoding="utf-8") as f:
        story = json.load(f)

    scenes = story.get("scenes", {})
    story_updated = False
    generated = []
    failed = []

    for scene_id, scene in scenes.items():
        img_path = scene.get("image", "").strip()

        # 若程式部漏填 image 欄位，美術部自動補上標準路徑
        if not img_path:
            img_path = f"assets/scenes/{scene_id}.jpg"
            scene["image"] = img_path
            story_updated = True

        norm_path = os.path.normpath(img_path)
        if not norm_path.startswith(ASSETS_DIR + os.sep):
            continue

        if os.path.exists(norm_path):
            print(f"已存在插圖，略過：{norm_path}")
            continue

        print(f"正在繪製場景 [{scene_id}] -> {norm_path} ...")
        prompt = build_image_prompt(scene.get("title", scene_id), scene.get("text", ""))
        seed = int(hashlib.md5(scene_id.encode("utf-8")).hexdigest()[:8], 16) % 100000

        if download_pollinations_image(prompt, norm_path, seed):
            print(f"完成繪製：{norm_path}")
            generated.append(scene_id)
        else:
            print(f"場景 [{scene_id}] 繪製失敗。")
            failed.append(scene_id)

        time.sleep(6)  # 放慢間隔避免免費 API 限流

    if story_updated:
        with open(STORY_PATH, "w", encoding="utf-8") as f:
            json.dump(story, f, ensure_ascii=False, indent=2)

    print(f"美術部回報：本次新畫 {len(generated)} 張，失敗 {len(failed)} 張（{failed}）。")


if __name__ == "__main__":
    main()
