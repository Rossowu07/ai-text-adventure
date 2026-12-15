import json
import os
import requests

DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")
PR_TITLE = os.environ.get("PR_TITLE", "未命名更新")
PR_NUMBER = os.environ.get("PR_NUMBER", "")
PR_URL = os.environ.get("PR_URL", "")


def main():
    # 1. 驗收程式部：檢查 story.json 與節點連通性
    with open("data/story.json", "r", encoding="utf-8") as f:
        story = json.load(f)
    scenes = story.get("scenes", {})
    total_scenes = len(scenes)

    broken_links = []
    missing_images = []
    for sid, sdata in scenes.items():
        img = sdata.get("image", "").strip()
        if not img or not os.path.exists(img):
            missing_images.append(sid)
        for c in sdata.get("choices", []):
            nxt = c.get("next_scene")
            if nxt and nxt not in scenes:
                broken_links.append(f"{sid} -> {nxt}")

    dev_status = "✅ 完工（無死路）" if not broken_links else f"⚠️ 異常（死路：{', '.join(broken_links)}）"
    art_status = (
        f"✅ 完工（{total_scenes}/{total_scenes} 張插圖全數到齊）"
        if not missing_images
        else f"⚠️ 尚缺 {len(missing_images)} 張插圖：{', '.join(missing_images)}"
    )

    # 2. AI 主管統一向董事長報告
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

    if DISCORD_WEBHOOK_URL:
        requests.post(DISCORD_WEBHOOK_URL, json={"content": report}, timeout=15)
    print(report)


if __name__ == "__main__":
    main()
