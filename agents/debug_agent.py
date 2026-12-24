import json
import os
import re
import subprocess
from llm_client import call_gemini

GUARDRAILS_PATH = "agents/coding_guardrails.md"
E2E_SCRIPT_PATH = "agents/e2e_browser_test.py"
GAME_DATA_PATH = "data/game_data.js"
PLAN_SPEC_PATH = "/tmp/plan_spec.txt"
TARGET_FRONTEND_FILES = ["index.html", "style.css", "engine.js", "data/story.json"]

SYSTEM_PROMPT = """
你是武俠文字冒險網頁遊戲的「專職偵錯部（QA & Debug Agent）」。
請同時審查 index.html、style.css、engine.js 與 data/story.json，並對照【團隊前端開發防呆鐵律】、【data/game_data.js 唯讀全域常數清單】，以及（若有提供）【本次企劃執行規格書與實際 git diff】，逐項執行以下 8 點結構化檢查：

1. 【彈窗與狀態機防死鎖】：檢查所有會設定 isStageEnded = true 或停止計時器的強制結算／過關／戰敗／奇遇彈窗（如 showModal()），是否確實隱藏右上角關閉鈕（#modal-close-btn）；僅查詢類書卷彈窗（如 renderPatrolModal()）才可顯示關閉鈕。
2. 【定位、字色對比與遮罩揭字】：檢查 position: absolute 印章或裝飾之父容器是否設定 position: relative；淺米色書卷主題內的正文與按鈕字色是否與底色具高對比（不可淺字配淺底）；黑霧格（tile.isMist）於 tile.selected === true 時是否移除 mist-covered 並顯示真實字元。
3. 【行內樣式洩漏與動畫重置】：檢查函式寫入的行內樣式（如 style.color、style.display、style.animation = "none"），是否在對稱切換流程或觸發 offsetWidth Reflow 後清回 ""，避免永久覆蓋 CSS 樣式。
4. 【點擊與拖曳互動防抖】：檢查 pointerdown 是否誤清 currentPath、pointermove 是否有同格座標去重（lastHoverKey）、滿 4 字鎖定是否置於退選邏輯與選字槽點擊事件前、是否監聽 pointercancel。
5. 【數值公式、條件運算子與備份邊界】：檢查是否有 || 與 && 誤用（例如非水系誤觸發水系加成）、絕學倍傷是否先算完再扣 enemyHp、臨時關卡備份還原是否誤覆蓋永久成長數值（如 playerBonusDmg）、單次流程是否連呼兩次 updateActionLog() 導致前句被瞬間覆寫。
6. 【盤面重排與鎖血保護】：檢查命中成語重排盤面時是否接住 generateMatrixGrid 回傳值並重繪、同關破陣進度是否誤歸零；鎖血 enemyHp = 1 後是否呼叫 updateStatusUI() 與 clearSelection() 且文案無劇透正解成語。
7. 【跨檔命名與宣告衛生】：檢查有無重複宣告或未宣告的全域變數（列於 data/game_data.js 全域常數清單者屬合法外部定義，不可誤判為未定義）、未定義 CSS 類別（參考系統附帶的 HTML/CSS 線索）、或按鈕事件無效／劇情死路。
8. 【需求規格與實際 Diff 實作驗收（嚴防空殼 PR）】：若下方附有【本次企劃執行規格書】與【本次實際 git diff】，必須逐條核對規格書中的核心功能、指定 CSS 選擇器與互動回饋是否確實落實於本次變更中：
   - 若規格要求調整特定樣式（例如 .mist-covered）或特定互動邏輯（例如 engine.js 無效點擊震動／新系統），但對應檔案為「零異動」或 git diff 僅刪除註解、新增無關類別，必須判定不通過並於 missing_requirements 明確列出缺漏項目與目標檔案。
   - 若未提供規格書（純健康度檢查模式），missing_requirements 輸出空陣列 [] 即可。

嚴格輸出 JSON 格式：
{
  "passed": true 或 false,
  "bugs": ["若發現明確可重現的程式、介面跑版或邏輯 Bug，請寫明【檔案、函式／選擇器、確切問題與修正方式】；無 Bug 則為空陣列 []"],
  "missing_requirements": ["對照企劃規格書與 git diff，若有任何核心需求未實作或對應檔案零異動，請逐條寫明【缺漏需求、應修改檔案與目標函式／選擇器】；全數落實或無規格書則為空陣列 []"]
}
注意：僅回報「明確的程式、排版故障、邏輯錯誤或規格核心需求漏做」，不要針對純主觀美感判定不通過。
"""

FORBIDDEN_JS_PATTERNS = [
    (r"\.innerHTML\s*\+?=", "資安違規：禁止使用 innerHTML = 或 +=，請改用 textContent 或 DOM API"),
    (r"\.outerHTML\s*\+?=", "資安違規：禁止使用 outerHTML = 或 +="),
    (r"\beval\s*\(", "資安違規：禁止使用 eval() 動態執行程式碼（連註解也請移除此字眼）"),
    (r"\bdocument\.write\s*\(", "資安違規：禁止使用 document.write()（連註解也請移除此字眼）"),
    (r"\.insertAdjacentHTML\s*\(", "資安違規：禁止使用 insertAdjacentHTML()"),
]

SECRET_PATTERNS = [
    (r"AIzaSy[0-9A-Za-z_-]{30,}", "資安違規：疑似硬編碼 Google / Gemini API Key"),
    (r"ghp_[0-9A-Za-z]{30,}", "資安違規：疑似硬編碼 GitHub Token"),
    (r"github_pat_[0-9A-Za-z_]{30,}", "資安違規：疑似硬編碼 GitHub Token"),
    (r"https://discord\.com/api/webhooks/\d+/[0-9A-Za-z_-]+", "資安違規：疑似硬編碼 Discord Webhook URL"),
]

REQUIRED_ENGINE_ANCHORS = ["DOMContentLoaded", "matrix-grid", "scene-image"]
TOP_LEVEL_DECL_RE = re.compile(r"^(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\b")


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


def load_guardrails() -> str:
    if os.path.exists(GUARDRAILS_PATH):
        with open(GUARDRAILS_PATH, "r", encoding="utf-8") as f:
            return f.read().strip()
    return ""


def load_plan_spec() -> str:
    """讀取本輪企劃規格書（優先讀 /tmp/plan_spec.txt，備援讀環境變數 PLAN_SPEC）。"""
    spec_path = os.environ.get("PLAN_SPEC_FILE", PLAN_SPEC_PATH).strip() or PLAN_SPEC_PATH
    if os.path.isfile(spec_path):
        try:
            with open(spec_path, "r", encoding="utf-8", errors="replace") as f:
                content = f.read().strip()
            if content:
                return content
        except Exception as e:
            print(f"[DEBUG] 讀取規格書失敗（{e}），將改以環境變數備援。")
    return os.environ.get("PLAN_SPEC", "").strip()


def run_git_cmd(args: list[str]) -> tuple[bool, str]:
    try:
        proc = subprocess.run(
            ["git", *args],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=30,
        )
    except (FileNotFoundError, subprocess.TimeoutExpired) as e:
        return False, str(e)
    if proc.returncode != 0:
        return False, (proc.stderr or proc.stdout or "").strip()
    return True, proc.stdout or ""


def get_frontend_git_diff() -> dict:
    """取得工作目錄前端檔案與 HEAD 的實際 git diff 資訊，供空殼 PR 靜態攔截與 AI 需求驗收。"""
    existing_targets = [p for p in TARGET_FRONTEND_FILES if os.path.exists(p)]
    ok_names, names_out = run_git_cmd(["diff", "--name-only", "--", *existing_targets])
    if not ok_names:
        return {
            "available": False,
            "error": names_out,
            "changed_files": [],
            "unchanged_files": existing_targets,
            "stat": "",
            "diff": "",
        }

    changed_files = [ln.strip() for ln in names_out.splitlines() if ln.strip()]
    unchanged_files = [p for p in existing_targets if p not in changed_files]
    _, stat_out = run_git_cmd(["diff", "--stat", "--", *existing_targets])
    _, diff_out = run_git_cmd(["diff", "-U3", "--", *existing_targets])

    return {
        "available": True,
        "error": "",
        "changed_files": changed_files,
        "unchanged_files": unchanged_files,
        "stat": stat_out.strip(),
        "diff": diff_out.strip(),
    }


def is_substantive_code_line(raw_line: str) -> bool:
    """判定 diff 中單行增減內容是否包含實質程式碼（排除純空白與純註解行）。"""
    body = raw_line.strip()
    if not body:
        return False
    # 移除單行內嵌區塊註解後再檢查
    body = re.sub(r"/\*.*?\*/", "", body).strip()
    body = re.sub(r"<!--.*?-->", "", body).strip()
    if not body:
        return False
    if body.startswith(("//", "/*", "*", "*/", "<!--", "-->")):
        return False
    return True


def check_meaningful_diff(plan_spec: str, diff_info: dict) -> list[str]:
    """前置空殼 PR 攔截：有企劃規格書時，git diff 不得為空或僅改動註解／空白。"""
    if not plan_spec:
        print("[DEBUG] 未偵測到企劃規格書（/tmp/plan_spec.txt），略過需求變更比對，僅執行健康度檢查。")
        return []

    if not diff_info.get("available"):
        print(f"[DEBUG] 無法取得 git diff（{diff_info.get('error', '')}），將直接交由 AI 對照規格書審查。")
        return []

    diff_text = diff_info.get("diff", "")
    changed_files = diff_info.get("changed_files", [])
    if not changed_files or not diff_text:
        return [
            "[需求驗收失敗] 本次開發對前端檔案（index.html / style.css / engine.js / data/story.json）"
            "未產生任何程式碼異動（git diff 為空），請依企劃執行規格書確實修改對應檔案。"
        ]

    added_code = 0
    deleted_code = 0
    for line in diff_text.splitlines():
        if line.startswith(("+++", "---", "@@")):
            continue
        if line.startswith("+") and is_substantive_code_line(line[1:]):
            added_code += 1
        elif line.startswith("-") and is_substantive_code_line(line[1:]):
            deleted_code += 1

    if added_code == 0 and deleted_code == 0:
        return [
            f"[需求驗收失敗] 本次 git diff（異動檔案：{', '.join(changed_files)}）僅包含註解或空白異動，"
            f"完全沒有任何實質程式碼新增或修改，已攔截空殼變更。請依規格書落實目標功能與樣式。"
        ]

    return []


def extract_top_level_decls(path: str) -> list[tuple[str, int]]:
    if not os.path.exists(path):
        return []
    decls = []
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        for lineno, line in enumerate(f.read().splitlines(), start=1):
            m = TOP_LEVEL_DECL_RE.match(line)
            if m:
                decls.append((m.group(1), lineno))
    return decls


def check_security_rules() -> list[str]:
    errors = []
    scan_files = [*TARGET_FRONTEND_FILES, GAME_DATA_PATH]
    for path in scan_files:
        if not os.path.exists(path):
            continue
        with open(path, "r", encoding="utf-8") as f:
            lines = f.read().splitlines()
        for lineno, line in enumerate(lines, start=1):
            if path in ("engine.js", "index.html", GAME_DATA_PATH):
                for pattern, desc in FORBIDDEN_JS_PATTERNS:
                    if re.search(pattern, line):
                        errors.append(f"[{path} 第 {lineno} 行] {desc}（原始碼：{line.strip()[:80]}）")
            for pattern, desc in SECRET_PATTERNS:
                if re.search(pattern, line):
                    errors.append(f"[{path} 第 {lineno} 行] {desc}")
    return errors


def check_js_syntax() -> list[str]:
    errors = []
    js_files = ["engine.js"]
    if os.path.exists(GAME_DATA_PATH):
        js_files.insert(0, GAME_DATA_PATH)

    for js_path in js_files:
        if not os.path.exists(js_path):
            errors.append(f"缺少 {js_path}")
            continue
        try:
            proc = subprocess.run(
                ["node", "--check", js_path],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=30,
            )
        except subprocess.TimeoutExpired:
            errors.append(f"{js_path} 語法檢查逾時（超過 30 秒）")
            continue
        if proc.returncode != 0:
            errors.append(f"{js_path} 語法錯誤：{proc.stderr.strip()}")
    return errors


def check_duplicate_global_decls() -> list[str]:
    """阻擋 engine.js 重複宣告 data/game_data.js 既有全域常數，或 engine.js 內部重複宣告頂層變數。"""
    errors = []
    engine_decls = extract_top_level_decls("engine.js")
    seen_engine: dict[str, int] = {}
    for name, ln in engine_decls:
        if name in seen_engine:
            errors.append(
                f"[engine.js 第 {ln} 行] 全域變數 `{name}` 重複宣告（先前已於第 {seen_engine[name]} 行宣告）"
            )
        else:
            seen_engine[name] = ln

    if os.path.exists(GAME_DATA_PATH):
        data_names = {name for name, _ in extract_top_level_decls(GAME_DATA_PATH)}
        collisions = sorted((name, seen_engine[name]) for name in seen_engine if name in data_names)
        if collisions:
            detail = ", ".join(f"`{name}`（第 {ln} 行）" for name, ln in collisions)
            errors.append(
                f"[engine.js] 全域變數重複宣告：以下常數已由 `{GAME_DATA_PATH}` 先行載入，請勿在 engine.js 重新宣告：{detail}"
            )
    return errors


def check_core_anchors() -> list[str]:
    """防止局部覆蓋假通過、阻斷舊版 setActionLog 殘留，並驗證 script 載入順序。"""
    errors = []
    if os.path.exists("engine.js"):
        with open("engine.js", "r", encoding="utf-8") as f:
            js_text = f.read()
        for anchor in REQUIRED_ENGINE_ANCHORS:
            if anchor not in js_text:
                errors.append(f"[engine.js] 缺少核心必備關鍵字 `{anchor}`，疑似遭到局部片段覆蓋")
        for lineno, line in enumerate(js_text.splitlines(), start=1):
            stripped = line.strip()
            if stripped.startswith("//"):
                continue
            if re.search(r"\bsetActionLog\s*\(", line):
                errors.append(f"[engine.js 第 {lineno} 行] 殘留舊函式呼叫 `setActionLog(`，請統一改為 `updateActionLog(`")

    if os.path.exists("index.html"):
        with open("index.html", "r", encoding="utf-8") as f:
            html_text = f.read()
        for asset in ("engine.js", "style.css"):
            if asset not in html_text:
                errors.append(f"[index.html] 缺少 `{asset}` 引用標籤")
        if os.path.exists(GAME_DATA_PATH):
            data_pos = html_text.find(GAME_DATA_PATH)
            engine_pos = html_text.find("engine.js")
            if data_pos == -1:
                errors.append(f"[index.html] 缺少 `<script src=\"{GAME_DATA_PATH}\"></script>` 引用標籤")
            elif engine_pos != -1 and data_pos > engine_pos:
                errors.append(f"[index.html] `{GAME_DATA_PATH}` 必須載入於 `engine.js` 之前")
    return errors


def check_story_json() -> list[str]:
    if not os.path.exists("data/story.json"):
        return ["缺少 data/story.json"]
    try:
        with open("data/story.json", "r", encoding="utf-8") as f:
            story = json.load(f)
    except Exception as e:
        return [f"[data/story.json] JSON 解析失敗：{e}"]

    if not isinstance(story, dict):
        return [f"[data/story.json] 最外層必須為 JSON 物件（dict），目前為 {type(story).__name__}"]
    scenes = story.get("scenes")
    if not isinstance(scenes, dict) or not scenes:
        return ["[data/story.json] 缺少有效的 `scenes` 字典物件"]

    errors = []
    if "start" not in scenes:
        errors.append("[data/story.json] `scenes` 缺少起始節點 `start`")
    for sid, sdata in scenes.items():
        if not isinstance(sdata, dict):
            errors.append(f"[data/story.json] 場景 `{sid}` 必須為物件")
            continue
        for c in sdata.get("choices", []):
            if isinstance(c, dict):
                nxt = c.get("next_scene")
                if nxt and nxt not in scenes:
                    errors.append(f"[data/story.json] 場景 `{sid}` 指向不存在節點 `{nxt}`")
    return errors


def check_dom_alignment() -> list[str]:
    errors = []
    if not (os.path.exists("index.html") and os.path.exists("engine.js")):
        return errors
    with open("index.html", "r", encoding="utf-8") as f:
        html = f.read()
    with open("engine.js", "r", encoding="utf-8") as f:
        js = f.read()

    html_ids = set(re.findall(r'id=[\'"]([^\'"]+)[\'"]', html))
    js_ids = set(re.findall(r'getElementById\([\'"]([^\'"]+)[\'"]\)', js))

    missing_ids = sorted(js_ids - html_ids)
    if missing_ids:
        errors.append(f"DOM ID 不匹配：engine.js 參照了 index.html 不存在的 id：{', '.join(missing_ids)}")
    return errors


def check_css_class_alignment() -> tuple[list[str], list[str]]:
    hard_errors = []
    advisory_hints = []
    if not os.path.exists("style.css"):
        return ["缺少 style.css"], []

    with open("style.css", "r", encoding="utf-8") as f:
        raw_css = f.read()

    clean_css = re.sub(r"/\*.*?\*/", "", raw_css, flags=re.DOTALL)
    clean_css = re.sub(r"url\([^)]*\)", "", clean_css)
    clean_css = re.sub(r'["\'][^"\']*["\']', "", clean_css)

    open_cnt = clean_css.count("{")
    close_cnt = clean_css.count("}")
    if open_cnt != close_cnt:
        hard_errors.append(
            f"[style.css] CSS 大括號不平衡（左括號={open_cnt} vs 右括號={close_cnt}），疑似語法截斷"
        )

    css_classes = set(re.findall(r"\.([a-zA-Z_][a-zA-Z0-9_-]*)", clean_css))

    if os.path.exists("engine.js"):
        with open("engine.js", "r", encoding="utf-8") as f:
            js_lines = f.read().splitlines()

        js_class_refs = {}
        for lineno, line in enumerate(js_lines, start=1):
            stripped = line.strip()
            if stripped.startswith("//"):
                continue
            for val in re.findall(r'\.className\s*\+?=\s*[\'"]([^\'"]+)[\'"]', line):
                for cls in val.split():
                    if re.match(r"^[a-zA-Z_][a-zA-Z0-9_-]*$", cls):
                        js_class_refs.setdefault(cls, lineno)
            for args in re.findall(r"\.classList\.add\(([^)]+)\)", line):
                for cls in re.findall(r'[\'"]([a-zA-Z_][a-zA-Z0-9_-]*)[\'"]', args):
                    js_class_refs.setdefault(cls, lineno)

        missing_js = sorted(
            (cls, ln) for cls, ln in js_class_refs.items() if cls not in css_classes
        )
        if missing_js:
            detail = ", ".join(f".{cls}（第 {ln} 行）" for cls, ln in missing_js)
            hard_errors.append(
                f"CSS Class 不匹配：engine.js 動態賦予了 style.css 未定義的 class：{detail}。"
                f"請對齊 style.css 現有選擇器名稱，或在 style.css 補齊樣式定義。"
            )

    if os.path.exists("index.html"):
        with open("index.html", "r", encoding="utf-8") as f:
            html_text = f.read()
        html_classes = set()
        for val in re.findall(r'class=[\'"]([^\'"]+)[\'"]', html_text):
            for cls in val.split():
                if re.match(r"^[a-zA-Z_][a-zA-Z0-9_-]*$", cls):
                    html_classes.add(cls)
        missing_html = sorted(html_classes - css_classes)
        if missing_html:
            advisory_hints.append(
                f"index.html 中有部分 class 未出現在 style.css：{', '.join(missing_html)}（請確認是否為排版脫鉤或僅作結構容器）"
            )

    return hard_errors, advisory_hints


def check_browser_e2e() -> list[str]:
    """第 4 層防護：呼叫 Playwright 無頭瀏覽器執行真實前端互動與排版測試。"""
    if not os.path.exists(E2E_SCRIPT_PATH):
        return []
    try:
        proc = subprocess.run(
            ["python", E2E_SCRIPT_PATH],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=90,
        )
    except subprocess.TimeoutExpired:
        return ["[瀏覽器實測] Playwright 無頭瀏覽器測試逾時（超過 90 秒）"]

    stdout = (proc.stdout or "").strip()
    stderr = (proc.stderr or "").strip()
    if proc.returncode == 0:
        if stdout:
            print(stdout)
        return []

    if "E2E_FAILED:" in stdout:
        detail = stdout.split("E2E_FAILED:", 1)[1].strip()
        return [item.strip() for item in detail.split("||") if item.strip()]

    combined = "\n".join(part for part in (stdout, stderr) if part).strip()
    return [f"[瀏覽器實測異常]\n{combined[-1200:]}"]


def check_ai_logic(advisory_hints: list[str], plan_spec: str, diff_info: dict) -> list[str]:
    files_text = []
    guardrails = load_guardrails()
    if guardrails:
        files_text.append(f"=== 團隊前端開發防呆鐵律（{GUARDRAILS_PATH}） ===\n{guardrails}\n")

    if os.path.exists(GAME_DATA_PATH):
        data_symbols = [name for name, _ in extract_top_level_decls(GAME_DATA_PATH)]
        files_text.append(
            f"=== {GAME_DATA_PATH}（唯讀全域常數清單，已於 index.html 先於 engine.js 載入） ===\n"
            f"{', '.join(data_symbols)}\n"
        )

    if plan_spec:
        files_text.append(
            f"=== 本次企劃執行規格書（請逐條核對是否於下方 git diff 中實作） ===\n"
            f"{plan_spec[:12000]}\n"
        )
        if diff_info.get("available"):
            changed_str = ", ".join(diff_info.get("changed_files") or []) or "無"
            unchanged_str = ", ".join(diff_info.get("unchanged_files") or []) or "無"
            diff_body = diff_info.get("diff", "")
            diff_preview = diff_body[:16000]
            if len(diff_body) > 16000:
                diff_preview += f"\n...（Diff 總長 {len(diff_body)} 字，已截斷顯示前 16000 字）"
            files_text.append(
                f"=== 本次實際程式碼異動清單與 git diff ===\n"
                f"- 本次有異動檔案：{changed_str}\n"
                f"- 本次零異動檔案：{unchanged_str}\n"
                f"- 異動統計：\n{diff_info.get('stat', '無')}\n\n"
                f"{diff_preview}\n"
            )

    if advisory_hints:
        files_text.append("=== 靜態預檢輔助線索 ===\n" + "\n".join(f"- {h}" for h in advisory_hints) + "\n")

    for path in TARGET_FRONTEND_FILES:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                files_text.append(f"=== {path} ===\n{f.read()}\n")

    raw_text = call_gemini(
        contents="\n".join(files_text),
        system_instruction=SYSTEM_PROMPT,
        json_mode=True,
    )
    cleaned = strip_code_fences(raw_text)
    try:
        result = json.loads(cleaned)
    except json.JSONDecodeError as e:
        return [f"AI 偵錯部回傳非合法 JSON（{e}）：{cleaned[:200]}"]

    if not isinstance(result, dict):
        return [f"AI 偵錯部回傳非 JSON 物件：{cleaned[:200]}"]

    raw_bugs = result.get("bugs") or []
    raw_missing = result.get("missing_requirements") or []
    combined = []
    if isinstance(raw_bugs, list):
        combined.extend(str(b).strip() for b in raw_bugs if str(b).strip())
    if isinstance(raw_missing, list):
        combined.extend(f"[需求未實作] {str(m).strip()}" for m in raw_missing if str(m).strip())

    # 只要有明確 Bug、有未實作需求，或模型判定 passed=false，皆強制退件
    if combined or not result.get("passed", True):
        return combined or ["AI 偵錯部回報邏輯異常或需求驗收未通過"]
    return []


def main():
    plan_spec = load_plan_spec()
    diff_info = get_frontend_git_diff()
    css_errors, advisory_hints = check_css_class_alignment()

    all_bugs = (
        check_security_rules()
        + check_js_syntax()
        + check_duplicate_global_decls()
        + check_core_anchors()
        + check_story_json()
        + check_dom_alignment()
        + css_errors
        + check_meaningful_diff(plan_spec, diff_info)
    )

    if not all_bugs:
        all_bugs.extend(check_browser_e2e())

    if not all_bugs:
        all_bugs.extend(check_ai_logic(advisory_hints, plan_spec, diff_info))

    if all_bugs:
        print("DEBUG_FAILED: " + " || ".join(all_bugs))
        raise SystemExit(1)

    print("DEBUG_PASSED: 所有資安規則、語法、防撞名、核心錨點、DOM/CSS 對齊、無頭瀏覽器實測與 8 點需求／邏輯驗收皆通過。")


if __name__ == "__main__":
    main()
