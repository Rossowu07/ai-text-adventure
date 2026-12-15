import json
import os
import subprocess
import time
import traceback
import requests
from llm_client import call_gemini

DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "")
GITHUB_REPO = os.environ.get("GITHUB_REPO", "")
ISSUE_NUMBER = os.environ.get("ISSUE_NUMBER", "")
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
NEEDS_DEV = os.environ.get("NEEDS_DEV", "false") == "true"
NEEDS_ART = os.environ.get("NEEDS_ART", "false") == "true"
MAX_ROUNDS = 3

TROUBLESHOOT_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「AI 主管」，目前某部門在執行任務時遇到困難或偵錯未通過。
你正在召集【企劃部、程式設計部、專職偵錯部】進行跨部門深入探討會議，務必找出根本原因並制定可執行的解決方案。

請嚴格輸出以下繁體中文結構（精簡扼要，300 字以內）：
1. 【問題根因分析】：精準指出是企劃規格不清、語法縮排、DOM ID 不匹配、JSON 結構錯誤（例如外層誤寫成 list 而非 {"scenes": {...}}）或生圖超時。
2. 【跨部門決議與具體修復步驟】：明確指示程式部或美術部下一輪該修改哪個檔案、哪個函式或欄位，確保一次修復。
"""


def notify_discord(msg: str):
    print(msg)
    if not DISCORD_WEBHOOK_URL:
        return
    chunks = []
    current = ""
    for line in msg.splitlines(keepends=True):
        if len(current) + len(line) > 1900:
            if current.strip():
                chunks.append(current.strip())
            current = line
        else:
            current += line
    if current.strip():
        chunks.append(current.strip())

    for idx, chunk in enumerate(chunks):
        try:
            requests.post(DISCORD_WEBHOOK_URL, json={"content": chunk}, timeout=15)
            if idx < len(chunks) - 1:
                time.sleep(1)
        except Exception as e:
            print(f"Discord 推播失敗：{e}")


def post_issue_comment(body: str):
    if not (GITHUB_TOKEN and GITHUB_REPO and ISSUE_NUMBER):
        return
    try:
        requests.post(
            f"https://api.github.com/repos/{GITHUB_REPO}/issues/{ISSUE_NUMBER}/comments",
            headers={
                "Authorization": f"Bearer {GITHUB_TOKEN}",
                "Accept": "application/vnd.github+json",
            },
            json={"body": body},
            timeout=15,
        )
    except Exception as e:
        print(f"GitHub Issue 留言失敗：{e}")


def run_dept_script(script_path: str, extra_env: dict = None) -> tuple[bool, str]:
    env = os.environ.copy()
    if extra_env:
        env.update(extra_env)
    proc = subprocess.run(
        ["python", script_path],
        env=env,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    output = (proc.stdout + "\n" + proc.stderr).strip()
    return proc.returncode == 0, output[-800:]


def deep_troubleshoot(dept_label: str, error_detail: str) -> str:
    """AI 主管召集相關部門深入探討問題並產出具體解決方案"""
    context_snippets = []
    for path in ["index.html", "engine.js", "data/story.json"]:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                context_snippets.append(f"=== {path}（前 2000 字） ===\n{f.read()[:2000]}")

    prompt = (
        f"【卡關部門】：{dept_label}\n"
        f"【原始錯誤與異常現象】：\n{error_detail}\n\n"
        f"【相關程式碼現況】：\n" + "\n\n".join(context_snippets)
    )
    try:
        resolution = call_gemini(
            contents=prompt,
            system_instruction=TROUBLESHOOT_PROMPT,
            json_mode=False,
        )
        return resolution.strip()
    except Exception as e:
        return f"【問題根因分析】{error_detail}\n【跨部門決議】請針對上述錯誤直接修正對應檔案與欄位。（會診模型呼叫異常：{e}）"


def inspect_dev() -> list[str]:
    errors = []
    try:
        with open("data/story.json", "r", encoding="utf-8") as f:
            story = json.load(f)
    except Exception as e:
        return [f"story.json 解析失敗：{e}"]

    if not isinstance(story, dict):
        return [f"story.json 最外層格式錯誤：必須為 JSON 物件（dict），目前卻是 {type(story).__name__}，請改為 {{\"scenes\": {{\"start\": ...}}}} 結構"]

    scenes = story.get("scenes")
    if not isinstance(scenes, dict) or not scenes:
        return ["story.json 缺少有效的 `scenes` 字典物件（必須包含 `start` 節點）"]

    if "start" not in scenes:
        errors.append("缺少起始節點 start")
    for sid, sdata in scenes.items():
        if not isinstance(sdata, dict):
            errors.append(f"場景 `{sid}` 內容必須為物件（dict）")
            continue
        for c in sdata.get("choices", []):
            if isinstance(c, dict):
                nxt = c.get("next_scene")
                if nxt and nxt not in scenes:
                    errors.append(f"場景 `{sid}` 指向不存在節點 `{nxt}`")
    return errors


def inspect_art() -> list[str]:
    missing = []
    try:
        with open("data/story.json", "r", encoding="utf-8") as f:
            story = json.load(f)
    except Exception:
        return ["無法讀取 story.json 檢查圖片"]

    if not isinstance(story, dict) or not isinstance(story.get("scenes"), dict):
        return ["story.json 結構非標準 {\"scenes\": {...}} 物件，無法檢查插圖"]

    for sid, sdata in story["scenes"].items():
        if isinstance(sdata, dict):
            img = sdata.get("image", "").strip()
            if not img or not os.path.exists(img):
                missing.append(sid)
    return missing


def run_pipeline():
    dev_pending = NEEDS_DEV
    art_pending = NEEDS_ART or NEEDS_DEV
    plan_spec_text = ""
    dev_fix_hint = ""
    last_dev_summary = ""
    last_art_summary = ""
    discussion_logs = []
    dept_status = {
        "企劃部": "未派工",
        "程式設計部": "待執行" if dev_pending else "無須異動",
        "專職偵錯部": "待執行" if dev_pending else "無須異動",
        "美術設計部": "待執行" if art_pending else "無須異動",
    }

    # 步驟 0：只要涉及遊戲開發或介面玩法修改，先由「企劃部」產出執行規格書
    if dev_pending:
        plan_ok, plan_log = run_dept_script(
            "agents/plan_agent.py",
            {"PLAN_MODE": "spec", "DISCUSSION_HISTORY": ISSUE_BODY},
        )
        if plan_ok and os.path.exists("/tmp/plan_spec.txt"):
            with open("/tmp/plan_spec.txt", "r", encoding="utf-8") as f:
                plan_spec_text = f.read().strip()
            dept_status["企劃部"] = "✅ 已產出《遊戲企劃執行規格書》"
        else:
            dept_status["企劃部"] = f"⚠️ 規格書產出異常（{plan_log[:120]}），改依主管交辦單直接施工"
            plan_spec_text = ISSUE_BODY

    # 步驟 1~3：主管監督各部門施工、偵錯與問題深入探討（最多 3 輪）
    for round_idx in range(1, MAX_ROUNDS + 1):
        round_notes = []

        # 1. 督導程式設計部 ＋ 專職偵錯部
        if dev_pending:
            ok, log = run_dept_script(
                "agents/dev_agent.py",
                {"PLAN_SPEC": plan_spec_text, "FIX_HINT": dev_fix_hint},
            )
            if not ok:
                dept_status["程式設計部"] = "❌ 執行腳本異常"
                dept_status["專職偵錯部"] = "⏸️ 等待程式部產出檔案後才能偵錯"
                resolution = deep_troubleshoot("程式設計部（腳本執行異常）", log)
                dev_fix_hint = resolution
                last_dev_summary = "程式部執行腳本異常（詳見上方最後一輪會診根因）"
                discussion_logs.append(f"#### 🔍 第 {round_idx} 輪跨部門探討（程式部異常）\n{resolution}")
                round_notes.append("💻 程式部：⚠️ 執行異常，主管已召集相關部門深入探討並制定修復對策")
            else:
                dev_issues = inspect_dev()
                if not dev_issues:
                    dbg_ok, dbg_log = run_dept_script("agents/debug_agent.py")
                    if dbg_ok:
                        dev_pending = False
                        last_dev_summary = ""
                        dept_status["程式設計部"] = "✅ 已依企劃規格完成前端與劇情更新"
                        dept_status["專職偵錯部"] = "✅ 通過語法、DOM ID 與邏輯全套偵錯"
                        round_notes.append("💻 程式部＋🐞 偵錯部：✅ 已完工並通過全套偵錯")
                    else:
                        dept_status["程式設計部"] = "⚠️ 偵錯發現問題，修復中"
                        dept_status["專職偵錯部"] = "⚠️ 攔截到 Bug，退回重修"
                        resolution = deep_troubleshoot("程式設計部＋專職偵錯部（Bug 會診）", dbg_log)
                        dev_fix_hint = resolution
                        last_dev_summary = "偵錯部未通過（詳見上方最後一輪會診根因）"
                        discussion_logs.append(f"#### 🔍 第 {round_idx} 輪跨部門探討（偵錯部抓蟲會診）\n{resolution}")
                        round_notes.append("🐞 偵錯部：⚠️ 未通過，主管已召集相關部門會診並排入下一輪修正")
                else:
                    raw_issue_str = "；".join(dev_issues)
                    dept_status["程式設計部"] = "⚠️ 劇情結構驗收未通過"
                    dept_status["專職偵錯部"] = "⏸️ 等待劇情結構修復後進入偵錯"
                    resolution = deep_troubleshoot("企劃部＋程式設計部（劇情結構會診）", raw_issue_str)
                    dev_fix_hint = resolution
                    last_dev_summary = f"劇情結構未通過：{raw_issue_str}"
                    discussion_logs.append(f"#### 🔍 第 {round_idx} 輪跨部門探討（劇情結構會診）\n{resolution}")
                    round_notes.append("💻 程式部：⚠️ 劇情結構未通過，主管已召集企劃與程式部深入探討修正")

        # 2. 督導美術設計部
        if art_pending:
            ok, log = run_dept_script("agents/art_agent.py")
            if not ok:
                dept_status["美術設計部"] = "❌ 執行腳本異常"
                resolution = deep_troubleshoot("美術設計部（生圖腳本異常）", log)
                last_art_summary = "美術部執行腳本異常（詳見上方會診根因）"
                discussion_logs.append(f"#### 🔍 第 {round_idx} 輪跨部門探討（美術部異常）\n{resolution}")
                round_notes.append("🎨 美術部：⚠️ 執行異常，主管已介入排查並排入重試")
            else:
                missing_imgs = inspect_art()
                if not missing_imgs:
                    art_pending = False
                    last_art_summary = ""
                    dept_status["美術設計部"] = "✅ 全數場景插圖皆已繪製到齊"
                    round_notes.append("🎨 美術部：✅ 全數場景插圖皆已完工")
                else:
                    raw_art_err = f"尚缺 {len(missing_imgs)} 個場景插圖（{', '.join(missing_imgs)}），免費生圖 API 逾時或限流"
                    dept_status["美術設計部"] = f"⚠️ 尚缺 {len(missing_imgs)} 張插圖，補畫中"
                    last_art_summary = raw_art_err
                    round_notes.append(f"🎨 美術部：⚠️ 尚缺 {len(missing_imgs)} 張圖，主管督促退回補畫")

        if not dev_pending and not art_pending:
            break

        if round_idx < MAX_ROUNDS:
            notify_discord(
                f"⏳ **【AI 主管督導進度回報】Issue #{ISSUE_NUMBER}（第 {round_idx}/{MAX_ROUNDS} 輪）**\n"
                + "\n".join(round_notes)
                + "\n👉 主管已將深入探討後的解決對策交辦相關部門，10 秒後展開下一輪督導重做。"
            )
            time.sleep(10)

    all_done = (not dev_pending) and (not art_pending)
    status_lines = [f"- **{dept}**：{st}" for dept, st in dept_status.items()]
    discussion_section = (
        "\n\n### 🧠 跨部門問題深入探討與解決紀錄\n" + "\n\n".join(discussion_logs)
        if discussion_logs
        else "\n\n### 🧠 跨部門問題深入探討與解決紀錄\n- 本次各部門依企劃規格一次順利執行，無重大卡關。"
    )

    if all_done:
        headline = f"✅ **【AI 主管工作狀況總報告：全部門順利完工】Issue #{ISSUE_NUMBER}**"
        next_step_note = "👉 **下一步**：系統正自動建立 Pull Request 並交由資安部體檢，稍後請董事長檢視 PR 審批合併。"
    else:
        headline = f"⚠️ **【AI 主管工作狀況總報告：部分項目達督導上限】Issue #{ISSUE_NUMBER}**"
        unresolved = []
        if dev_pending:
            unresolved.append(f"- **程式／偵錯線**：{last_dev_summary}")
        if art_pending:
            unresolved.append(f"- **美術線**：{last_art_summary}")
        next_step_note = (
            "### 🚨 仍待解決摘要\n" + "\n".join(unresolved) +
            "\n👉 **下一步**：若已有檔案變動將自動打包 PR 供審閱；若無檔案異動則不建立空白 PR。"
        )

    full_report = (
        f"{headline}\n\n"
        f"### 📊 各部門執行狀況彙整\n" + "\n".join(status_lines) +
        f"{discussion_section}\n\n"
        f"{next_step_note}"
    )

    post_issue_comment(full_report)
    notify_discord(full_report)


def main():
    try:
        run_pipeline()
    except Exception as fatal_err:
        err_trace = traceback.format_exc()[-1000:]
        emergency_msg = (
            f"🚨 **【AI 主管系統異常緊急回報】Issue #{ISSUE_NUMBER}**\n"
            f"督導管線執行期間發生未預期例外：\n```text\n{err_trace}\n```"
        )
        post_issue_comment(emergency_msg)
        notify_discord(emergency_msg)
        raise


if __name__ == "__main__":
    main()
