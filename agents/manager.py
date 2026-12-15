import json
import os
import time
import requests
from google import genai
from google.genai import types

GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
GITHUB_TOKEN = os.environ["GITHUB_TOKEN"]
GITHUB_REPO = os.environ["GITHUB_REPO"]
EVENT_NAME = os.environ.get("EVENT_NAME", "issues")
ISSUE_NUMBER = os.environ["ISSUE_NUMBER"]
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
COMMENT_BODY = os.environ.get("COMMENT_BODY", "")
DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")

client = genai.Client(api_key=GEMINI_API_KEY)
MODEL_NAME = "gemini-3.5-flash-lite"

DISPATCH_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「AI 主管」。
請分析需求與討論紀錄，決定指派部門並產出明確的執行規格。
可選部門標籤：
- "dept:dev"：涉及劇情新增、修改、數值調整、介面或程式功能改寫、Bug 修復。
- "dept:art"：涉及場景插圖繪製或更換。

請嚴格輸出 JSON 格式：
{
  "departments": ["dept:dev"],
  "summary": "一句話總結需求",
  "plan": "給部門的具體執行規格與步驟（繁體中文）"
}
"""

DISCUSS_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「AI 主管」，目前正在「董事長會議室」與董事長討論新點子。
請閱讀完整討論紀錄，針對董事長的最新想法給予專業回覆：
1. 分析可行性與對武俠遊戲體驗的加分點。
2. 提出 2~3 個具體實作方向或細節選項供董事長挑選。
3. 提醒董事長：討論定案後，只要留言輸入 `/開工` 就會立刻派發給團隊實作。
請使用繁體中文，語氣精練專業。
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


def call_gemini_with_retry(contents: str, system_instruction: str, json_mode: bool = False) -> str:
    config_kwargs = {"system_instruction": system_instruction}
    if json_mode:
        config_kwargs["response_mime_type"] = "application/json"

    for attempt in range(1, 5):
        try:
            resp = client.models.generate_content(
                model=MODEL_NAME,
                contents=contents,
                config=types.GenerateContentConfig(**config_kwargs),
            )
            return resp.text
        except Exception as e:
            err_str = str(e)
            if any(code in err_str for code in ("503", "429", "UNAVAILABLE", "RESOURCE_EXHAUSTED")) and attempt < 4:
                wait_sec = attempt * 10  # 10s, 20s, 30s
                print(f"[重試 {attempt}/3] Gemini 伺服器忙碌（{err_str[:80]}），{wait_sec} 秒後重試...")
                time.sleep(wait_sec)
            else:
                raise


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
    is_discussion_title = ISSUE_TITLE.strip().startswith(("[討論]", "【討論】"))
    is_start_command = "/開工" in COMMENT_BODY

    # 情況 A：留言觸發，但不是討論單也沒有下達 /開工 -> 忽略
    if EVENT_NAME == "issue_comment" and not is_discussion_title and not is_start_command:
        print("非討論單的一般留言，略過執行。")
        set_outputs(False, False)
        return

    # 情況 B：進入「董事長會議室」討論模式（不派工、只回覆討論）
    if is_discussion_title and not is_start_command:
        history = fetch_discussion_history()
        reply = call_gemini_with_retry(history, DISCUSS_PROMPT, json_mode=False)
        post_issue_comment(f"### 💬 AI 主管討論回覆\n\n{reply.strip()}")
        notify_discord(f"💬 **AI 主管已回覆討論**（Issue #{ISSUE_NUMBER}：{ISSUE_TITLE}）\n請至 GitHub Issue 查看並繼續回覆，定案後留言 `/開工` 即可啟動團隊。")
        set_outputs(False, False)
        return

    # 情況 C：正式派單開工（一般新 Issue，或在討論單留言 /開工）
    source_text = fetch_discussion_history() if is_start_command else f"Issue 標題：{ISSUE_TITLE}\nIssue 內容：{ISSUE_BODY}"
    raw_json = call_gemini_with_retry(source_text, DISPATCH_PROMPT, json_mode=True)
    decision = json.loads(raw_json)
    depts = decision.get("departments", [])
    plan = decision.get("plan", "")
    summary = decision.get("summary", ISSUE_TITLE)

    if depts:
        requests.post(
            f"https://api.github.com/repos/{GITHUB_REPO}/issues/{ISSUE_NUMBER}/labels",
            headers=github_headers(),
            json={"labels": depts},
            timeout=15,
        )

    comment = f"### 👔 AI 主管派單通知\n- **指派部門**：`{', '.join(depts)}`\n- **需求摘要**：{summary}\n- **定案執行規格**：{plan}"
    post_issue_comment(comment)

    final_spec = f"【主管定案規格】{plan}\n\n【原始對話／需求】\n{source_text}"
    set_outputs("dept:dev" in depts, "dept:art" in depts, final_spec)
    notify_discord(f"👔 **AI 主管已正式派單開工**（Issue #{ISSUE_NUMBER}）\n需求：{summary}\n已派發給：`{', '.join(depts)}`")


if __name__ == "__main__":
    main()
