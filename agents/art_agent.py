import hashlib
import json
import os
import re
import time
import urllib.parse
import requests
from llm_client import call_gemini

STORY_PATH = "data/story.json"
ENGINE_PATH = "engine.js"
ASSETS_DIR = os.path.normpath("assets/scenes")
MIN_VALID_IMAGE_BYTES = 5000
SCENE_IMG_REF_RE = re.compile(r"assets/scenes/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)")

DEFAULT_WUXIA_PROMPT = (
    "Chinese wuxia dark fantasy ink wash painting style, atmospheric misty mountain cliff "
    "and ancient martial arts pavilion, dramatic lighting, cinematic wide shot"
)

PROMPT_SYSTEM = """
你是武俠遊戲的資深美術總監。
請將以下繁體中文的武俠場景標題與劇情描述，轉換為一段簡潔、具畫面感的「英文」AI 繪圖提示詞（40 字以內）。
風格要求：
- Chinese wuxia dark fantasy ink wash painting style, atmospheric lighting, cinematic wide shot
- 嚴禁出現任何文字、浮水印、UI 介面或現代物品
- 只輸出英文提示詞本身，不要加引號或額外說明
"""


def resolve_asset_path(raw_path: str) -> str | None:
    if not raw_path:
        return None
    norm = os.path.normpath(raw_path.strip())
    assets_root = os.path.realpath(ASSETS_DIR)
    candidate = os.path.realpath(norm)
    try:
        if os.path.commonpath([assets_root, candidate]) != assets_root:
            return None
    except ValueError:
        return None
    if candidate == assets_root:
        return None
    return norm


def is_valid_image_bytes(data: bytes) -> bool:
    if not data or len(data) <= MIN_VALID_IMAGE_BYTES:
        return False
    if data.startswith(b"\xff\xd8\xff"):  # JPEG
        return True
    if data.startswith(b"\x89PNG\r\n\x1a\n"):  # PNG
        return True
    if len(data) >= 12 and data[:4] == b"RIFF" and data == b"WEBP":  # WebP
        return True
    return False


def is_valid_image_file(path: str) -> bool:
    if not os.path.isfile(path) or os.path.getsize(path) <= MIN_VALID_IMAGE_BYTES:
        return False
    try:
        with open(path, "rb") as f:
            header = f.read(16)
        return (
            header.startswith(b"\xff\xd8\xff")
            or header.startswith(b"\x89PNG\r\n\x1a\n")
            or (len(header) >= 12 and header[:4] == b"RIFF" and header == b"WEBP")
        )
    except Exception:
        return False


def build_image_prompt(title: str, text: str) -> str:
    try:
        result = call_gemini(
            contents=f"場景標題：{title}\n劇情描述：{text}",
            system_instruction=PROMPT_SYSTEM,
            json_mode=False,
        )
        cleaned = re.sub(r'["\'`\r\n]+', " ", result).strip()
        cleaned = re.sub(r"\s+", " ", cleaned)[:280]
        if cleaned:
            return cleaned
    except Exception as e:
        print(f"[ART] 轉譯英文提示詞異常，改用預設武俠水墨風格（{e}）")
    return DEFAULT_WUXIA_PROMPT


def download_pollinations_image(prompt: str, save_path: str, seed: int) -> bool:
    encoded = urllib.parse.quote(prompt, safe="")
    url = (
        f"[https://image.pollinations.ai/prompt/](https://image.pollinations.ai/prompt/){encoded}"
        f"?width=1024&height=576&nologo=true&seed={seed}"
    )
    headers = {"User-Agent": "AI-Wuxia-Art-Agent/2.1"}

    for attempt in range(1, 6):
        try:
            resp = requests.get(url, headers=headers, timeout=90)
            content_type = resp.headers.get("Content-Type", "")
            if (
                resp.status_code == 200
                and content_type.startswith("image/")
                and is_valid_image_bytes(resp.content)
            ):
                os.makedirs(os.path.dirname(save_path), exist_ok=True)
                tmp_path = f"{save_path}.tmp"
                with open(tmp_path, "wb") as f:
                    f.write(resp.content)
                os.replace(tmp_path, save_path)
                return True
            print(
                f"[ART 重試 {attempt}/5] 回應異常或非有效圖檔：HTTP {resp.status_code}, "
                f"{content_type}, bytes={len(resp.content)}"
            )
        except Exception as e:
            print(f"[ART 重試 {attempt}/5] 下載失敗：{e}")
        time.sleep(attempt * 5)
    return False


def save_story(story: dict):
    tmp_path = f"{STORY_PATH}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(story, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, STORY_PATH)


def main():
    if not os.path.exists(STORY_PATH):
        raise RuntimeError(f"找不到 {STORY_PATH}")

    with open(STORY_PATH, "r", encoding="utf-8") as f:
        story_raw = f.read()
    story = json.loads(story_raw)

    if not isinstance(story, dict) or not isinstance(story.get("scenes"), dict):
        raise RuntimeError('data/story.json 結構非標準 {"scenes": {...}} 物件，無法執行美術補圖')

    scenes = story["scenes"]
    tasks = {}  # norm_path -> (task_key, title, desc)

    # 1. 收集 story.json scenes 內所有場景圖（漏填 image 即刻補齊並存檔）
    for scene_id, scene in scenes.items():
        if not isinstance(scene, dict):
            continue
        img_path = str(scene.get("image", "")).strip()
        if not img_path:
            img_path = f"assets/scenes/{scene_id}.jpg"
            scene["image"] = img_path
            save_story(story)

        norm_path = resolve_asset_path(img_path)
        if not norm_path:
            continue
        tasks[norm_path] = (
            scene_id,
            str(scene.get("title") or scene_id),
            str(scene.get("text") or ""),
        )

    # 2. 補充掃描 story.json 其他區塊與 engine.js 引用的 assets/scenes/* 路徑
    extra_refs = set(SCENE_IMG_REF_RE.findall(story_raw))
    if os.path.exists(ENGINE_PATH):
        with open(ENGINE_PATH, "r", encoding="utf-8", errors="replace") as f:
            engine_raw = f.read()
        extra_refs.update(SCENE_IMG_REF_RE.findall(engine_raw))

    for ref in sorted(extra_refs):
        norm_path = resolve_asset_path(ref)
        if norm_path and norm_path not in tasks:
            stem = os.path.splitext(os.path.basename(norm_path))[0]
            tasks[norm_path] = (
                stem,
                f"武俠江湖場景：{stem}",
                f"暗黑水墨武俠風格場景插圖（對應資源名稱：{stem}）",
            )

    generated = []
    failed = []

    for norm_path, (task_key, title, desc) in tasks.items():
        if is_valid_image_file(norm_path):
            print(f"[ART] 有效插圖已存在，略過：{norm_path}")
            continue

        print(f"[ART] 正在繪製場景 [{task_key}] -> {norm_path} ...")
        prompt = build_image_prompt(title, desc)
        seed = int(hashlib.md5(task_key.encode("utf-8")).hexdigest()[:8], 16) % 100000

        if download_pollinations_image(prompt, norm_path, seed):
            print(f"[ART] 完成繪製並通過檔頭驗真：{norm_path}")
            generated.append(task_key)
        else:
            print(f"[ART] 場景 [{task_key}] 繪製失敗。")
            failed.append(f"{task_key}（{norm_path}）")

        time.sleep(6)

    print(f"美術部回報：本次新畫 {len(generated)} 張，失敗 {len(failed)} 張（{failed}）。")
    if failed:
        print("ART_PARTIAL_FAILED: " + " || ".join(failed))
        raise SystemExit(1)


if __name__ == "__main__":
    main()
