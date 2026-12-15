
import json
import os
import requests
from google import genai
from google.genai import types

GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
GITHUB_TOKEN = os.environ["GITHUB_TOKEN"]
GITHUB_REPO = os.environ["GITHUB_REPO"]
ISSUE_NUMBER = os.environ["ISSUE_NUMBER"]
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")

client = genai.Client(api_key=GEMINI_API_KEY)

SYSTEM_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「AI 主管」。
請分析玩家的 Issue 需求，決定要指派給哪些部門，並撰寫簡短的執行計畫。
可選部門標籤：
- "dept:dev"：涉及劇情新增、修改、數值調整、Bug 修復（修改 story.json 或程式碼）。
- "dept:art"：涉及場景插圖繪製或更換。

請嚴格輸出 JSON 格式：
{
  "departments": ["dept:dev"],
  "summary": "一句話總結需求",
  "plan": "給部門的具體執行指令（繁體中文）"
}
"""

def github_headers():
    return {
        "Authorization": f"Bearer {GITHUB_TOKEN}",
        "Accept": "application/vnd.github+json"
    }

def notify_discord(content: str):
    if not DISCORD_WEBHOOK_URL:
        return
    requests.post(DISCORD_WEBHOOK_URL, json={"content": content}, timeout=15)

def main():
    user_prompt = f"Issue 標題：{ISSUE_TITLE}\nIssue 內容：{ISSUE_BODY}"
    resp = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=user_prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json"
        )
    )
    decision = json.loads(resp.text)
    depts = decision.get("departments", [])
    plan = decision.get("plan", "")
    summary = decision.get("summary", ISSUE_TITLE)

    # 1. 在 Issue 貼上部門標籤
    if depts:
        requests.post(
            f"https://api.github.com/repos/{GITHUB_REPO}/issues/{ISSUE_NUMBER}/labels",
            headers=github_headers(),
            json={"labels": depts},
            timeout=15
        )

    # 2. 在 Issue 下方留言派單紀錄
    comment = f"### 👔 AI 主管派單通知\n- **指派部門**：`{', '.join(depts)}`\n- **需求摘要**：{summary}\n- **執行指令**：{plan}"
    requests.post(
        f"https://api.github.com/repos/{GITHUB_REPO}/issues/{ISSUE_NUMBER}/comments",
        headers=github_headers(),
        json={"body": comment},
        timeout=15
    )

    # 3. 輸出給 GitHub Actions 下一步驟判斷
    needs_dev = "true" if "dept:dev" in depts else "false"
    needs_art = "true" if "dept:art" in depts else "false"
    github_output = os.environ.get("GITHUB_OUTPUT")
    if github_output:
        with open(github_output, "a", encoding="utf-8") as f:
            f.write(f"needs_dev={needs_dev}\n")
            f.write(f"needs_art={needs_art}\n")

    notify_discord(f"👔 **AI 主管已接單**（Issue #{ISSUE_NUMBER}）\n需求：{summary}\n已派發給：`{', '.join(depts)}`")

if __name__ == "__main__":
    main()
