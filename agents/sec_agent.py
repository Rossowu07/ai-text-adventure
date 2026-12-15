import json
import os
import re
import requests

GITHUB_TOKEN = os.environ["GITHUB_TOKEN"]
GITHUB_REPO = os.environ["GITHUB_REPO"]
PR_NUMBER = os.environ.get("PR_NUMBER", "")
PR_URL = os.environ.get("PR_URL", "")
DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")

DANGEROUS_PATTERNS = [
    (r"\.innerHTML\s*=", "偵測到不安全的 innerHTML 寫法（XSS 風險）"),
    (r"\beval\s*\(", "偵測到危險的 eval() 呼叫"),
    (r"document\.write\s*\(", "偵測到不安全的 document.write()"),
    (r"AIza[0-9A-Za-z\-_]{35}", "疑似外洩 Google API 金鑰")
]

def check_code_security():
    issues = []
    for filename in ["index.html", "engine.js"]:
        if not os.path.exists(filename):
            continue
        with open(filename, "r", encoding="utf-8") as f:
            content = f.read()
        for pattern, msg in DANGEROUS_PATTERNS:
            if re.search(pattern, content):
                issues.append(f"❌ `{filename}`：{msg}")
    return issues

def check_story_integrity():
    issues = []
    try:
        with open("data/story.json", "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        return [f"❌ `data/story.json` 格式錯誤：{e}"]

    scenes = data.get("scenes", {})
    if "start" not in scenes:
        issues.append("❌ `data/story.json` 缺少起始節點 `start`")

    for scene_id, scene in scenes.items():
        for choice in scene.get("choices", []):
            target = choice.get("next_scene")
            if target and target not in scenes:
                issues.append(f"❌ 場景 `{scene_id}` 的選項指向不存在的節點 `{target}`（死路風險）")

    return issues

def main():
    findings = check_code_security() + check_story_integrity()
    passed = len(findings) == 0

    if passed:
        report = "### 🛡️ 資安與品質 Agent 體檢報告：✅ 通過\n- XSS / 惡意腳本掃描：通過\n- 金鑰外洩檢查：通過\n- 劇情節點連通性檢查：通過（無死路）"
        discord_status = "✅ **體檢通過，請董事長核准上線**"
    else:
        detail = "\n".join(findings)
        report = f"### 🛡️ 資安與品質 Agent 體檢報告：⚠️ 發現異常\n{detail}"
        discord_status = "⚠️ **體檢未通過，請暫緩合併並檢查 PR**"

    # 在 PR 留下體檢報告
    if PR_NUMBER:
        headers = {
            "Authorization": f"Bearer {GITHUB_TOKEN}",
            "Accept": "application/vnd.github+json"
        }
        requests.post(
            f"https://api.github.com/repos/{GITHUB_REPO}/issues/{PR_NUMBER}/comments",
            headers=headers,
            json={"body": report},
            timeout=15
        )

    # 透過 Discord 通知你進行半自動審批
    if DISCORD_WEBHOOK_URL:
        msg = f"🔔 **【半自動審批通知】PR #{PR_NUMBER}**\n狀態：{discord_status}\n審批連結：{PR_URL}"
        requests.post(DISCORD_WEBHOOK_URL, json={"content": msg}, timeout=15)

    if not passed:
        raise SystemExit(1)

if __name__ == "__main__":
    main()
