import json
import os
import re
import requests

GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "")
GITHUB_REPO = os.environ.get("GITHUB_REPO", "")
DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")
PR_NUMBER = os.environ.get("PR_NUMBER", "")
PR_URL = os.environ.get("PR_URL", "")

TARGET_FILES = ["index.html", "style.css", "engine.js", "data/story.json"]

FORBIDDEN_JS_PATTERNS = [
    (r"\.innerHTML\s*\+?=", "禁止使用 innerHTML = 或 +=（防範 XSS 注入）"),
    (r"\.outerHTML\s*\+?=", "禁止使用 outerHTML = 或 +=（防範 XSS 注入）"),
    (r"\beval\s*\(", "禁止使用 eval() 動態執行程式碼"),
    (r"\bdocument\.write\s*\(", "禁止使用 document.write()"),
    (r"\.insertAdjacentHTML\s*\(", "禁止使用 insertAdjacentHTML()"),
]

SECRET_PATTERNS = [
    (r"AIzaSy[0-9A-Za-z_-]{30,}", "疑似外洩 Google / Gemini API Key"),
    (r"ghp_[0-9A-Za-z]{30,}", "疑似外洩 GitHub Personal Access Token"),
    (r"github_pat_[0-9A-Za-z_]{30,}", "疑似外洩 GitHub Fine-grained Token"),
    (r"https://discord\.com/api/webhooks/\d+/[0-9A-Za-z_-]+", "疑似硬編碼 Discord Webhook URL"),
]


def post_pr_comment(body: str):
    if not (GITHUB_TOKEN and GITHUB_REPO and PR_NUMBER):
        return
    try:
        resp = requests.post(
            f"https://api.github.com/repos/{GITHUB_REPO}/issues/{PR_NUMBER}/comments",
            headers={
                "Authorization": f"Bearer {GITHUB_TOKEN}",
                "Accept": "application/vnd.github+json",
            },
            json={"body": body},
            timeout=15,
        )
        if resp.status_code >= 400:
            print(f"[SEC] PR 留言回傳異常狀態碼：{resp.status_code}")
    except Exception as e:
        print(f"[SEC] PR 留言失敗：{e}")


def notify_discord(content: str):
    if not DISCORD_WEBHOOK_URL:
        return
    try:
        resp = requests.post(DISCORD_WEBHOOK_URL, json={"content": content[:1950]}, timeout=15)
        if resp.status_code >= 400:
            print(f"[SEC] Discord 通知回傳異常狀態碼：{resp.status_code}")
    except Exception as e:
        print(f"[SEC] Discord 通知失敗：{e}")


def run_security_audit() -> list[str]:
    issues = []

    # 1. 逐行檢查 XSS 危險語法與敏感金鑰外洩（精準回報行號）
    for path in TARGET_FILES:
        if not os.path.exists(path):
            continue
        with open(path, "r", encoding="utf-8") as f:
            lines = f.read().splitlines()

        for lineno, line in enumerate(lines, start=1):
            if path in ("engine.js", "index.html"):
                for pattern, desc in FORBIDDEN_JS_PATTERNS:
                    if re.search(pattern, line):
                        issues.append(f"[{path} 第 {lineno} 行] {desc}（`{line.strip()[:80]}`）")

            for pattern, desc in SECRET_PATTERNS:
                if re.search(pattern, line):
                    issues.append(f"[{path} 第 {lineno} 行] {desc}")

    # 2. 檢查 story.json 型別與劇情節點連通性
    if os.path.exists("data/story.json"):
        try:
            with open("data/story.json", "r", encoding="utf-8") as f:
                story = json.load(f)
            if not isinstance(story, dict):
                issues.append(f"[data/story.json] 最外層必須為 JSON 物件（dict），目前為 {type(story).__name__}")
            else:
                scenes = story.get("scenes")
                if not isinstance(scenes, dict) or not scenes:
                    issues.append("[data/story.json] 缺少有效的 `scenes` 字典物件")
                else:
                    if "start" not in scenes:
                        issues.append("[data/story.json] 缺少起始場景節點 `start`")
                    for sid, sdata in scenes.items():
                        if not isinstance(sdata, dict):
                            issues.append(f"[data/story.json] 場景 `{sid}` 必須為物件")
                            continue
                        for choice in sdata.get("choices", []):
                            if isinstance(choice, dict):
                                nxt = choice.get("next_scene")
                                if nxt and nxt not in scenes:
                                    issues.append(f"[data/story.json] 場景 `{sid}` 指向不存在節點 `{nxt}`")
        except Exception as e:
            issues.append(f"[data/story.json] JSON 格式解析失敗：{e}")

    return issues


def main():
    print(f"[SEC] 開始執行 PR #{PR_NUMBER} 資安與結構體檢...")
    issues = run_security_audit()

    if not issues:
        report = (
            f"### 🛡️ 資安體檢部審核報告（PR #{PR_NUMBER}）：✅ 通過\n"
            f"- **XSS 與危險函式掃描**：通過（無 `innerHTML = / +=`、`eval`、`document.write`）\n"
            f"- **敏感金鑰外洩檢查**：通過（無硬編碼 API Key 或 Webhook）\n"
            f"- **劇情節點連通性**：通過\n\n"
            f"👉 **請董事長檢視變更並合併上線**：{PR_URL}"
        )
        print(report)
        post_pr_comment(report)
        notify_discord(
            f"🛡️ **【資安體檢通過】PR #{PR_NUMBER} 已備妥待審批**\n"
            f"全部門施工與資安掃描皆已通過，請董事長檢視並決定是否合併：\n{PR_URL}"
        )
        return

    detail_lines = "\n".join(f"- ❌ {item}" for item in issues)
    report = (
        f"### 🛡️ 資安體檢部審核報告（PR #{PR_NUMBER}）：⚠️ 發現 {len(issues)} 項問題\n"
        f"{detail_lines}\n\n"
        f"👉 **PR 連結**：{PR_URL}"
    )
    print(report)
    post_pr_comment(report)
    notify_discord(
        f"⚠️ **【資安體檢攔截】PR #{PR_NUMBER} 發現 {len(issues)} 項風險，暫緩合併**\n"
        f"{detail_lines}\n{PR_URL}"
    )
    raise SystemExit(1)


if __name__ == "__main__":
    main()
