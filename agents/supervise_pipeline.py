import json
import os
import subprocess
import time
import requests

DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")
ISSUE_NUMBER = os.environ.get("ISSUE_NUMBER", "")
NEEDS_DEV = os.environ.get("NEEDS_DEV", "false") == "true"
NEEDS_ART = os.environ.get("NEEDS_ART", "false") == "true"
MAX_ROUNDS = 3


def notify_discord(msg: str):
    print(msg)
    if DISCORD_WEBHOOK_URL:
        try:
            requests.post(DISCORD_WEBHOOK_URL, json={"content": msg[:1950]}, timeout=15)
        except Exception as e:
            print(f"Discord 推播失敗：{e}")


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
    return proc.returncode == 0, output[-400:]


def inspect_dev() -> list[str]:
    errors = []
    try:
        with open("data/story.json", "r", encoding="utf-8") as f:
            story = json.load(f)
    except Exception as e:
        return [f"story.json 解析失敗：{e}"]

    scenes = story.get("scenes", {})
    if "start" not in scenes:
        errors.append("缺少起始節點 start")
    for sid, sdata in scenes.items():
        for c in sdata.get("choices", []):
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

    for sid, sdata in story.get("scenes", {}).items():
        img = sdata.get("image", "").strip()
        if not img or not os.path.exists(img):
            missing.append(sid)
    return missing


def main():
    dev_pending = NEEDS_DEV
    art_pending = NEEDS_ART or NEEDS_DEV
    last_dev_error = ""
    last_art_error = ""
    dev_fix_hint = ""

    for round_idx in range(1, MAX_ROUNDS + 1):
        round_notes = []

        # 1. 督促程式設計部
        if dev_pending:
            ok, log = run_dept_script("agents/dev_agent.py", {"FIX_HINT": dev_fix_hint})
            if not ok:
                last_dev_error = f"程式部執行腳本失敗：{log}"
                round_notes.append("💻 程式部：執行異常（將退回重試）")
            else:
                dev_issues = inspect_dev()
                if not dev_issues:
                    # 交給專職偵錯部進行語法、DOM 與邏輯抓蟲
                    dbg_ok, dbg_log = run_dept_script("agents/debug_agent.py")
                    if dbg_ok:
                        dev_pending = False
                        last_dev_error = ""
                        round_notes.append("💻 程式部＋🐞 偵錯部：✅ 已完工並通過全套偵錯")
                    else:
                        dev_fix_hint = dbg_log
                        last_dev_error = f"偵錯部發現 Bug：{dbg_log}"
                        round_notes.append("🐞 偵錯部：⚠️ 抓到 Bug，已退回程式部修復")
                else:
                    dev_fix_hint = "；".join(dev_issues)
                    last_dev_error = f"劇情結構驗收未通過：{dev_fix_hint}"
                    round_notes.append(f"💻 程式部：⚠️ 未完工（{dev_fix_hint}），退回修正")

        # 2. 督促美術設計部（僅在程式部無 JSON 解析錯誤時執行）
        if art_pending:
            ok, log = run_dept_script("agents/art_agent.py")
            if not ok:
                last_art_error = f"美術部執行腳本失敗：{log}"
                round_notes.append("🎨 美術部：執行異常（將退回重試）")
            else:
                missing_imgs = inspect_art()
                if not missing_imgs:
                    art_pending = False
                    last_art_error = ""
                    round_notes.append("🎨 美術部：✅ 全數場景插圖皆已完工")
                else:
                    last_art_error = f"仍有 {len(missing_imgs)} 個場景缺圖（{', '.join(missing_imgs)}），多為免費生圖 API 逾時或限流"
                    round_notes.append(f"🎨 美術部：⚠️ 尚缺 {len(missing_imgs)} 張圖，退回補畫")

        # 3. 檢查是否全數完工
        if not dev_pending and not art_pending:
            notify_discord(
                f"✅ **【AI 主管最終完工報告】Issue #{ISSUE_NUMBER}**\n"
                f"經過第 {round_idx} 輪監督驗收，所有指派部門皆已 100% 完工：\n"
                + "\n".join(round_notes)
                + "\n下一步：交由資安部體檢並建立 PR 請董事長審批。"
            )
            return

        # 4. 未完工且還有重試次數：回報進度並退回督促
        if round_idx < MAX_ROUNDS:
            notify_discord(
                f"⏳ **【AI 主管監督進度回報】Issue #{ISSUE_NUMBER}（第 {round_idx}/{MAX_ROUNDS} 輪）**\n"
                + "\n".join(round_notes)
                + "\n👉 主管已退回未完工部門，10 秒後展開下一輪督促重做。"
            )
            time.sleep(10)

    # 5. 達上限仍未完工：產出明確的失敗歸因報告
    fail_reasons = []
    if dev_pending:
        fail_reasons.append(f"- **程式設計部**（步驟：劇情更新與節點驗收）：{last_dev_error}")
    if art_pending:
        fail_reasons.append(f"- **美術設計部**（步驟：場景插圖生成與下載）：{last_art_error}")

    notify_discord(
        f"⚠️ **【AI 主管最終結案報告：部分部門無法完工】Issue #{ISSUE_NUMBER}**\n"
        f"已督促達上限（{MAX_ROUNDS} 輪），以下部門仍無法完成：\n"
        + "\n".join(fail_reasons)
        + "\n\n（已完成的部分仍會打包進 PR，供董事長決定是否先合併或稍後重試。）"
    )


if __name__ == "__main__":
    main()
