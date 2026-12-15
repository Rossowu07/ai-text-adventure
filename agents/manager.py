import json
import os
import subprocess
import requests
from llm_client import call_gemini

GITHUB_TOKEN = os.environ["GITHUB_TOKEN"]
GITHUB_REPO = os.environ["GITHUB_REPO"]
ISSUE_NUMBER = os.environ["ISSUE_NUMBER"]
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
COMMENT_BODY = os.environ.get("COMMENT_BODY", "")
DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")

DISPATCH_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「AI 主管」，專職管理與調度各部門，不親自執行企劃或寫程式。
請閱讀董事長與企劃部的討論紀錄，決定本次開工需要調度的執行部門並產出管理交辦單：
- 凡涉及遊戲方向、玩法、劇情、介面優化或程式修改，皆須指派 "dept:dev"（執行前主管會先令企劃部出規格書，再交程式部與偵錯部施工）。
- 凡涉及新增場景或插圖繪製，皆須指派 "dept:art"。

請嚴格輸出 JSON 格式：
{
  "departments": ["dept:dev", "dept:art"],
  "summary": "一句話管理摘要",
  "management_directive": "主管給企劃部、程式部、偵錯部與美術部的跨部門協作交辦重點（繁體中文）"
}
"""


def github_headers():
    return {
        "Authorization": f"Bearer {GITHUB_TOKEN}",
        "Accept": "application/vnd.github+json",
    }


def notify_discord(content: str):
    if not DISCORD_WEBHOOK_URL:
        return
    try:
        requests.post(DISCORD_WEBHOOK_URL, json={"content": content[:1950]}, timeout=15)
    except Exception as e:
        print(f"Discord 通知失敗：{e}")


def post_issue_comment(body: str):
    requests.post(
        f"https://api.github.com/repos/{GITHUB_REPO}/issues/{ISSUE_NUMBER}/comments",
        headers=github_headers(),
        json={"body": body},
        timeout=15,
    )


def fetch_discussion_history() -> str:
    url = f"https://api.github.com/repos/{GITHUB_REPO}/issues/{ISSUE_NUMBER}/comments"
    resp = requests.get(url, headers=github_headers(), timeout=15)
    lines = [f"【原始提案標題】：{ISSUE_TITLE}", f"【原始提案內容】：{ISSUE_BODY}"]
    if resp.status_code == 200:
        for c in resp.json():
            user = c.get("user", {}).get("login", "unknown")
            body = c.get("body", "").strip()
            lines.append(f"--- {user} 留言 ---\n{body}")
    return "\n\n".join(lines)


def set_outputs(needs_dev: bool, needs_art: bool, final_spec: str = ""):
    github_output = os.environ.get("GITHUB_OUTPUT")
    if github_output:
        with open(github_output, "a", encoding="utf-8") as f:
            f.write(f"needs_dev={'true' if needs_dev else 'false'}\n")
            f.write(f"needs_art={'true' if needs_art else 'false'}\n")

    github_env = os.environ.get("GITHUB_ENV")
    if github_env and final_spec:
        with open(github_env, "a", encoding="utf-8") as f:
            f.write(f"ISSUE_BODY<<EOF_MANAGER_SPEC\n{final_spec}\nEOF_MANAGER_SPEC\n")


def main():
    is_start_command = ("/開工" in COMMENT_BODY) or ("/開工" in ISSUE_BODY)
    history = fetch_discussion_history()

    # 情況 A：尚未下達 /開工 -> 主管召集「企劃部」進行專業提案與討論（不派工改程式）
    if not is_start_command:
        env = os.environ.copy()
        env["PLAN_MODE"] = "discuss"
        env["DISCUSSION_HISTORY"] = history
        subprocess.run(["python", "agents/plan_agent.py"], env=env, check=True)

        with open("/tmp/plan_spec.txt", "r", encoding="utf-8") as f:
            planner_reply = f.read().strip()

        comment_body = (
            f"### 👔 AI 主管主持會議｜🎯 企劃部專案評估與提案\n\n"
            f"{planner_reply}\n\n"
            f"---\n"
            f"📌 **AI 主管備註**：以上為企劃部針對遊戲方向與介面玩法的專業評估。董事長可繼續留言與企劃部調整細節；確認定案後，只要留言輸入 **`/開工`**，我便會立即督導企劃部、程式部、偵錯部與美術部展開製作並向您匯報。"
        )
        post_issue_comment(comment_body)
        notify_discord(
            f"💬 **【董事長會議室】企劃部已提交討論提案**（Issue #{ISSUE_NUMBER}：{ISSUE_TITLE}）\n"
            f"👉 請至 GitHub Issue 檢視企劃部建議並繼續討論，定案後留言 `/開工` 即可啟動全團隊執行。"
        )
        set_outputs(False, False)
        return

    # 情況 B：收到 /開工 -> 主管正式發布管理交辦單，交由督導管線統籌執行
    raw_json = call_gemini(history, system_instruction=DISPATCH_PROMPT, json_mode=True)
    decision = json.loads(raw_json)
    depts = decision.get("departments", ["dept:dev"])
    summary = decision.get("summary", ISSUE_TITLE)
    directive = decision.get("management_directive", "")

    if depts:
        requests.post(
            f"https://api.github.com/repos/{GITHUB_REPO}/issues/{ISSUE_NUMBER}/labels",
            headers=github_headers(),
            json={"labels": depts},
            timeout=15,
        )

    dispatch_comment = (
        f"### 👔 AI 主管正式派單通知\n"
        f"- **調度執行部門**：`{', '.join(depts)}`（由企劃部先行產出執行規格書，程式部、偵錯部與美術部接力施工）\n"
        f"- **任務摘要**：{summary}\n"
        f"- **主管交辦重點**：{directive}\n\n"
        f"⏳ 我已啟動全程監督機制，若有部門卡關將召集相關部門深入探討解決，完成後向董事長提交完整工作狀況報告。"
    )
    post_issue_comment(dispatch_comment)

    final_spec = f"【AI 主管交辦重點】{directive}\n\n【完整會議討論與需求紀錄】\n{history}"
    set_outputs("dept:dev" in depts, "dept:art" in depts, final_spec)
    notify_discord(
        f"👔 **AI 主管已正式派單開工**（Issue #{ISSUE_NUMBER}）\n"
        f"任務：{summary}\n"
        f"流程：企劃部出規格 → 程式部施工 → 偵錯部抓蟲 → 美術部補圖（主管全程督導中）"
    )


if __name__ == "__main__":
    main()
