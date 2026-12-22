import json
import os
import re
import subprocess
import time
import uuid
import requests
from llm_client import call_gemini

GITHUB_TOKEN = os.environ["GITHUB_TOKEN"]
GITHUB_REPO = os.environ["GITHUB_REPO"]
EVENT_NAME = os.environ.get("EVENT_NAME", "issues").strip()
ISSUE_NUMBER = os.environ["ISSUE_NUMBER"]
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
COMMENT_BODY = os.environ.get("COMMENT_BODY", "")
DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")

DISCUSSION_HISTORY_PATH = "/tmp/discussion_history.txt"
PLAN_OUTPUT_PATH = "/tmp/plan_spec.txt"
VALID_DEPTS = ("dept:dev", "dept:art")
START_CMD_RE = re.compile(r"(?m)^\s*/開工(?:\s|$|[，,。！!：:])")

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


def strip_code_fences(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    return cleaned


def github_headers() -> dict:
    return {
        "Authorization": f"Bearer {GITHUB_TOKEN}",
        "Accept": "application/vnd.github+json",
    }


def notify_discord(content: str):
    if not DISCORD_WEBHOOK_URL:
        return
    chunks = []
    current = ""
    for raw_line in content.splitlines(keepends=True):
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
                print(f"[MANAGER] Discord 通知異常狀態碼：{resp.status_code}")
            if idx < len(chunks) - 1:
                time.sleep(1)
        except Exception as e:
            print(f"[MANAGER] Discord 通知失敗：{e}")


def post_issue_comment(body: str):
    try:
        resp = requests.post(
            f"[https://api.github.com/repos/](https://api.github.com/repos/){GITHUB_REPO}/issues/{ISSUE_NUMBER}/comments",
            headers=github_headers(),
            json={"body": body[:60000]},
            timeout=15,
        )
        if resp.status_code >= 400:
            print(f"[MANAGER] Issue 留言異常狀態碼：{resp.status_code}")
    except Exception as e:
        print(f"[MANAGER] Issue 留言失敗：{e}")


def fetch_discussion_history(max_comments: int = 40) -> str:
    """分頁抓取完整 Issue 討論串，避免超過 30 則留言時遺失最新指示。"""
    all_comments = []
    for page in range(1, 11):
        url = (
            f"[https://api.github.com/repos/](https://api.github.com/repos/){GITHUB_REPO}/issues/{ISSUE_NUMBER}/comments"
            f"?per_page=100&page={page}"
        )
        try:
            resp = requests.get(url, headers=github_headers(), timeout=15)
            if resp.status_code != 200:
                print(f"[MANAGER] 讀取留言第 {page} 頁異常：HTTP {resp.status_code}")
                break
            batch = resp.json()
            if not isinstance(batch, list) or not batch:
                break
            all_comments.extend(batch)
            if len(batch) < 100:
                break
        except Exception as e:
            print(f"[MANAGER] 讀取留言第 {page} 頁失敗：{e}")
            break

    lines = [f"【原始提案標題】：{ISSUE_TITLE}", f"【原始提案內容】：{ISSUE_BODY}"]
    if len(all_comments) > max_comments:
        omitted = len(all_comments) - max_comments
        lines.append(f"（已略去較早之 {omitted} 則歷史留言，以下保留最新 {max_comments} 則）")
        all_comments = all_comments[-max_comments:]

    for c in all_comments:
        user = (c.get("user") or {}).get("login", "unknown")
        body = (c.get("body") or "").strip()
        lines.append(f"--- {user} 留言 ---\n{body}")
    return "\n\n".join(lines)


def write_history_file(text: str):
    with open(DISCUSSION_HISTORY_PATH, "w", encoding="utf-8") as f:
        f.write(text[:80000])


def set_outputs(needs_dev: bool, needs_art: bool, final_spec: str = ""):
    github_output = os.environ.get("GITHUB_OUTPUT")
    if github_output:
        with open(github_output, "a", encoding="utf-8") as f:
            f.write(f"needs_dev={'true' if needs_dev else 'false'}\n")
            f.write(f"needs_art={'true' if needs_art else 'false'}\n")

    if final_spec:
        write_history_file(final_spec)

    github_env = os.environ.get("GITHUB_ENV")
    if github_env and final_spec:
        delimiter = f"EOF_MANAGER_SPEC_{uuid.uuid4().hex}"
        safe_spec = final_spec[:20000]
        with open(github_env, "a", encoding="utf-8") as f:
            f.write(f"ISSUE_BODY<<{delimiter}\n{safe_spec}\n{delimiter}\n")


def parse_dispatch_decision(raw_text: str) -> tuple[list[str], str, str]:
    try:
        decision = json.loads(strip_code_fences(raw_text))
        if not isinstance(decision, dict):
            raise ValueError("派單回應非 JSON 物件")
    except Exception as e:
        print(f"[MANAGER] 派單 JSON 解析失敗，改用預設派單（{e}）")
        decision = {}

    raw_depts = decision.get("departments", [])
    if not isinstance(raw_depts, list):
        raw_depts = []
    depts = [d for d in raw_depts if d in VALID_DEPTS]
    if not depts:
        depts = ["dept:dev"]

    summary = str(decision.get("summary") or ISSUE_TITLE).strip()
    directive = str(decision.get("management_directive") or "請依討論紀錄與企劃規格書執行更新與偵錯。").strip()
    return depts, summary, directive


def main():
    # 嚴格依事件來源判別行首 /開工 指令，杜絕舊開單內文重複觸發或討論語句誤觸發
    target_text = ISSUE_BODY if EVENT_NAME == "issues" else COMMENT_BODY
    is_start_command = bool(START_CMD_RE.search(target_text or ""))
    history = fetch_discussion_history()
    write_history_file(history)

    # 情況 A：尚未下達行首 /開工 -> 主管召集「企劃部」進行專業提案與討論（不派工改程式）
    if not is_start_command:
        env = os.environ.copy()
        env["PLAN_MODE"] = "discuss"
        env["DISCUSSION_HISTORY_FILE"] = DISCUSSION_HISTORY_PATH
        env["DISCUSSION_HISTORY"] = history[:20000]
        subprocess.run(["python", "agents/plan_agent.py"], env=env, check=True, timeout=300)

        with open(PLAN_OUTPUT_PATH, "r", encoding="utf-8") as f:
            planner_reply = f.read().strip()

        comment_body = (
            f"### 👔 AI 主管主持會議｜🎯 企劃部專案評估與提案\n\n"
            f"{planner_reply}\n\n"
            f"---\n"
            f"📌 **AI 主管備註**：以上為企劃部針對遊戲方向與介面玩法的專業評估。董事長可繼續留言與企劃部調整細節；確認定案後，請在新留言的**行首輸入 `/開工`**，我便會立即督導企劃部、程式部、偵錯部與美術部展開製作並向您匯報。"
        )
        post_issue_comment(comment_body)
        notify_discord(
            f"💬 **【董事長會議室】企劃部已提交討論提案**（Issue #{ISSUE_NUMBER}：{ISSUE_TITLE}）\n"
            f"👉 請至 GitHub Issue 檢視企劃部建議並繼續討論，定案後於新留言行首輸入 `/開工` 即可啟動全團隊執行。"
        )
        set_outputs(False, False)
        return

    # 情況 B：收到行首 /開工 -> 主管正式發布管理交辦單，交由督導管線統籌執行
    raw_json = call_gemini(history[:40000], system_instruction=DISPATCH_PROMPT, json_mode=True)
    depts, summary, directive = parse_dispatch_decision(raw_json)

    try:
        resp = requests.post(
            f"[https://api.github.com/repos/](https://api.github.com/repos/){GITHUB_REPO}/issues/{ISSUE_NUMBER}/labels",
            headers=github_headers(),
            json={"labels": depts},
            timeout=15,
        )
        if resp.status_code >= 400:
            print(f"[MANAGER] 貼上部門標籤異常狀態碼：{resp.status_code}")
    except Exception as e:
        print(f"[MANAGER] 貼上部門標籤失敗：{e}")

    dispatch_comment = (
        f"### 👔 AI 主管正式派單通知\n"
        f"- **調度執行部門**：`{', '.join(depts)}`（由企劃部先行產出執行規格書，程式部、偵錯部（含無頭瀏覽器實測）與美術部接力施工）\n"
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
        f"流程：企劃部出規格 → 程式部施工 → 偵錯部與無頭瀏覽器實測 → 美術部補圖（主管全程督導中）"
    )


if __name__ == "__main__":
    main()
