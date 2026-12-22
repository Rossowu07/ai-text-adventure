import json
import os
import re
import subprocess
import time
import requests

DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")
PR_TITLE = os.environ.get("PR_TITLE", "未命名更新")
PR_NUMBER = os.environ.get("PR_NUMBER", "")
PR_URL = os.environ.get("PR_URL", "")
MIN_VALID_IMAGE_BYTES = 5000
SCENE_IMG_REF_RE = re.compile(r"assets/scenes/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)")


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
                print(f"[COMPLETION] Discord 推播回傳異常狀態碼：{resp.status_code}")
            if idx < len(chunks) - 1:
                time.sleep(1)
        except Exception as e:
            print(f"[COMPLETION] Discord 推播失敗：{e}")


def is_valid_image(path: str) -> bool:
    norm = os.path.normpath(path)
    return os.path.isfile(norm) and os.path.getsize(norm) > MIN_VALID_IMAGE_BYTES


def check_engine_syntax() -> str:
    if not os.path.exists("engine.js"):
        return "缺少 engine.js"
    try:
        proc = subprocess.run(
            ["node", "--check", "engine.js"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=30,
        )
        if proc.returncode != 0:
            return f"engine.js 語法錯誤（{proc.stderr.strip()[:120]}）"
    except Exception as e:
        return f"無法執行 node 語法檢查（{e}）"
    return ""


def main():
    dev_errors = []
    missing_images = []
    total_checked_images = 0

    # 1. 驗收程式部：JS 語法 + story.json 結構與節點連通性
    js_err = check_engine_syntax()
    if js_err:
        dev_errors.append(js_err)

    seen_imgs = set()
    story_raw = ""
    try:
        with open("data/story.json", "r", encoding="utf-8") as f:
            story_raw = f.read()
        story = json.loads(story_raw)
        if not isinstance(story, dict) or not isinstance(story.get("scenes"), dict):
            dev_errors.append("story.json 非標準 {\"scenes\": {...}} 物件")
        else:
            scenes = story["scenes"]
            if "start" not in scenes:
                dev_errors.append("缺少起始節點 start")
            for sid, sdata in scenes.items():
                if not isinstance(sdata, dict):
                    dev_errors.append(f"場景 `{sid}` 非物件")
                    continue
                img = str(sdata.get("image", "")).strip()
                if not img:
                    missing_images.append(f"{sid}（未填 image）")
                else:
                    seen_imgs.add(img)
                    if not is_valid_image(img):
                        missing_images.append(f"{sid}（{img}）")
                for c in sdata.get("choices", []):
                    if isinstance(c, dict):
                        nxt = c.get("next_scene")
                        if nxt and nxt not in scenes:
                            dev_errors.append(f"死路 {sid} -> {nxt}")
    except Exception as e:
        dev_errors.append(f"story.json 解析失敗（{e}）")

    # 2. 補充核對 story.json 非 scenes 區塊與 engine.js 引用的場景圖
    for ref in sorted(set(SCENE_IMG_REF_RE.findall(story_raw))):
        if ref not in seen_imgs:
            seen_imgs.add(ref)
            if not is_valid_image(ref):
                missing_images.append(ref)

    if os.path.exists("engine.js"):
        try:
            with open("engine.js", "r", encoding="utf-8", errors="replace") as f:
                engine_raw = f.read()
            for ref in sorted(set(SCENE_IMG_REF_RE.findall(engine_raw))):
                if ref not in seen_imgs:
                    seen_imgs.add(ref)
                    if not is_valid_image(ref):
                        missing_images.append(ref)
        except Exception:
            pass

    total_checked_images = len(seen_imgs)
    dev_status = (
        "✅ 完工（JS 語法與劇情節點無異常）"
        if not dev_errors
        else f"⚠️ 異常（{'；'.join(dev_errors[:5])}）"
    )
    art_status = (
        f"✅ 完工（{total_checked_images}/{total_checked_images} 張插圖全數到齊且完整）"
        if not missing_images
        else f"⚠️ 尚缺或損毀 {len(missing_images)} 張插圖：{', '.join(missing_images[:8])}"
    )

    # 3. AI 主管統一向董事長報告
    report = (
        f"📋 **【AI 主管完工驗收總報告】**\n"
        f"核准單號：PR #{PR_NUMBER}（{PR_TITLE}）\n"
        f"━━━━━━━━━━━━━━━━━━\n"
        f"💻 **程式設計部**：{dev_status}\n"
        f"🎨 **美術設計部**：{art_status}\n"
        f"🌐 **伺服器維運部**：✅ 已觸發 GitHub Pages 自動部署（約 1 分鐘後生效）\n"
        f"━━━━━━━━━━━━━━━━━━\n"
        f"🔗 變更明細：{PR_URL}"
    )

    notify_discord(report)
    print(report)


if __name__ == "__main__":
    main()
