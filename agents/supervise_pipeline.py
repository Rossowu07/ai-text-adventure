import hashlib
import json
import os
import re
import subprocess
import time
import traceback
import requests

DISCORD_WEBHOOK_URL = os.environ.get("DISCORD_WEBHOOK_URL", "")
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "")
GITHUB_REPO = os.environ.get("GITHUB_REPO", "")
ISSUE_NUMBER = os.environ.get("ISSUE_NUMBER", "")
ISSUE_TITLE = os.environ.get("ISSUE_TITLE", "")
ISSUE_BODY = os.environ.get("ISSUE_BODY", "")
NEEDS_DEV = os.environ.get("NEEDS_DEV", "false") == "true"
NEEDS_ART = os.environ.get("NEEDS_ART", "false") == "true"
MAX_ROUNDS = 5
MAX_SAME_ERROR_STREAK = 2
SCRIPT_TIMEOUT_SEC = 600

DISCUSSION_HISTORY_PATH = "/tmp/discussion_history.txt"
PLAN_SPEC_PATH = "/tmp/plan_spec.txt"
FIX_HINT_PATH = "/tmp/fix_hint.txt"
PIPELINE_STATUS_PATH = "/tmp/pipeline_status.json"
MIN_VALID_IMAGE_BYTES = 5000

FATAL_PY_ERROR_RE = re.compile(
    r"^(?:[A-Za-z_][\w.]*\.)?"
    r"(SyntaxError|IndentationError|TabError|NameError|UnboundLocalError|ImportError|ModuleNotFoundError)"
    r":\s*(.+)$",
    re.MULTILINE,
)
PY_FRAME_RE = re.compile(r'File "([^"]+\.py)", line (\d+)')
FRONTEND_COLON_RE = re.compile(
    r"(?:^|[/\s\[(])(index\.html|style\.css|engine\.js|data/story\.json):(\d+)"
)
FRONTEND_ZH_LINE_RE = re.compile(
    r"(index\.html|style\.css|engine\.js|data/story\.json)\s*第\s*(\d+)\s*行"
)
JSON_LINE_RE = re.compile(r"\bline\s+(\d+)\s+column\s+\d+")
SCENE_IMG_REF_RE = re.compile(r"assets/scenes/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)")
CSS_CLASS_MENTION_RE = re.compile(r"\.([a-zA-Z_][a-zA-Z0-9_-]{2,})")

E2E_FUNC_ROUTING = [
    (
        ("點擊選字", "退選", "四向移動", "拖曳", "滑動", "lastHoverKey", "pointerdown", "pointermove"),
        ["bindEvents", "handleTileInteraction", "handleTileSelect", "clearSelection"],
    ),
    (
        ("黑霧", "mist-covered", "方陣渲染", "方陣字元", "renderGridBoard"),
        ["renderGridBoard", "startBountyFight", "generateMatrixGrid"],
    ),
    (
        ("彈窗", "書卷", "showModal", "modal-close-btn", "stamp-claimed", "對比度", "排版重疊"),
        ["showModal", "closeModal", "renderPatrolModal"],
    ),
    (
        ("verifySelection", "鎖血", "傷害", "updateActionLog"),
        ["verifySelection", "updateActionLog"],
    ),
]

DEPT_NAME_MAP = {
    "agents/plan_agent.py": "企劃部",
    "agents/dev_agent.py": "程式設計部",
    "agents/debug_agent.py": "專職偵錯部",
    "agents/e2e_browser_test.py": "專職偵錯部（無頭瀏覽器實測）",
    "agents/art_agent.py": "美術設計部",
    "agents/sec_agent.py": "資安體檢部",
    "agents/llm_client.py": "共用模型引擎",
}

TROUBLESHOOT_PROMPT = """
你是武俠文字冒險網頁遊戲公司的「AI 主管」，目前某部門在執行任務時遇到困難或偵錯未通過。
你正在召集【企劃部、程式設計部、專職偵錯部】進行跨部門深入探討會議，務必找出根本原因並制定可執行的解決方案。

判讀原則：
- 請直接依據【原始錯誤與異常現象】、【報錯檔案關鍵片段（實際原始碼）】與【自動靜態線索】下判斷，切勿憑空猜測未出現的問題。
- 若報錯為「疑似被截斷或只輸出局部片段（原 X 行 → 新 Y 行），已阻擋覆寫」，這代表程式部輸出不完整，**嚴禁建議調低 0.6 護欄閾值或修改 agents/dev_agent.py**；必須明確指示程式部下一輪完整保留所有既有函式、不省略任何程式碼，並僅針對本次需求做最小必要改動。
- 若報錯來自 `[瀏覽器實測`，請優先核對診斷欄位中的 `可視=True/False`、`JS例外` 與下方擷取出的目標 JS 函式／CSS 規則實碼，指出確切缺失或錯誤邏輯。
- 若錯誤清單包含多項 Bug，必須逐項給出具體修復指令，不可漏修任何一條。
- Python 字串內出現全形中文引號「」完全合法；若看到 SyntaxError: invalid character '「'，應優先檢查上方是否漏關三引號或重複貼入舊段落，而不是把中文引號改成半形引號。
- 程式部白名單僅允許修改 index.html、style.css、engine.js、data/story.json；若問題出在 agents/*.py（截斷護欄觸發除外），才明確指出需由董事長手動修復。

請嚴格輸出以下繁體中文結構（精簡扼要，500 字以內）：
1. 【問題根因分析】：逐條精準指出確切檔案、函式／行號／選擇器與真實原因。
2. 【跨部門決議與具體修復步驟】：明確指示下一輪該修改哪個檔案、哪個函式或樣式，確保一次修齊。
"""


def format_code_block(text: str, lang: str = "") -> str:
    triple = "`" * 3
    quad = "`" * 4
    fence = quad if triple in text else triple
    return f"{fence}{lang}\n{text}\n{fence}"


def load_source_body() -> str:
    if os.path.exists(DISCUSSION_HISTORY_PATH):
        try:
            with open(DISCUSSION_HISTORY_PATH, "r", encoding="utf-8") as f:
                content = f.read().strip()
            if content:
                return content
        except Exception:
            pass
    return ISSUE_BODY


def write_pipeline_status(all_done: bool, dev_done: bool, art_done: bool, unresolved: list[str]):
    payload = {
        "all_done": all_done,
        "dev_done": dev_done,
        "art_done": art_done,
        "unresolved": unresolved,
    }
    try:
        with open(PIPELINE_STATUS_PATH, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=2)
    except Exception as e:
        print(f"[SUPERVISE] 寫入狀態檔失敗：{e}")

    github_output = os.environ.get("GITHUB_OUTPUT")
    if github_output:
        try:
            with open(github_output, "a", encoding="utf-8") as f:
                f.write(f"all_done={'true' if all_done else 'false'}\n")
                f.write(f"dev_done={'true' if dev_done else 'false'}\n")
                f.write(f"art_done={'true' if art_done else 'false'}\n")
        except Exception as e:
            print(f"[SUPERVISE] 寫入 GITHUB_OUTPUT 失敗：{e}")


def normalize_rel_path(raw_path: str) -> str | None:
    """將日誌路徑正規化並限制在儲存庫白名單內，防止目錄穿越或誤讀機密檔。"""
    if not raw_path:
        return None
    norm = raw_path.strip().replace("\\", "/")
    match = re.search(
        r"(?:^|/)(agents/[A-Za-z0-9_]+\.py|index\.html|style\.css|engine\.js|data/story\.json)$",
        norm,
    )
    if not match:
        return None
    return match.group(1)


def resolve_safe_repo_path(raw_path: str) -> str | None:
    rel = normalize_rel_path(raw_path)
    if not rel:
        return None
    repo_root = os.path.realpath(os.getcwd())
    candidate = os.path.realpath(os.path.join(repo_root, rel))
    try:
        if os.path.commonpath([repo_root, candidate]) != repo_root:
            return None
    except ValueError:
        return None
    if os.path.isfile(candidate):
        return candidate
    return None


def read_file_snippet(raw_path: str, lineno: int, before: int = 15, after: int = 10) -> str:
    """讀取報錯行前後原始碼並加上行號與 >>> 標記。"""
    rel = normalize_rel_path(raw_path)
    full_path = resolve_safe_repo_path(raw_path)
    if not rel or not full_path:
        return ""
    try:
        with open(full_path, "r", encoding="utf-8", errors="replace") as f:
            lines = f.read().splitlines()
    except Exception as e:
        return f"無法讀取 {rel}：{e}"

    if not lines:
        return f"檔案：{rel}（空檔案）"

    safe_line = max(1, min(len(lines), lineno))
    start = max(1, safe_line - before)
    end = min(len(lines), safe_line + after)
    formatted = [f"檔案：{rel}（總行數：{len(lines)} 行，顯示第 {start}～{end} 行）"]
    for idx in range(start, end + 1):
        marker = ">>>" if idx == safe_line else "   "
        body = lines[idx - 1][:160]
        formatted.append(f"{marker} {idx:>4} | {body}")
    return "\n".join(formatted)[:1800]


def extract_js_function_snippet(func_name: str, max_lines: int = 75) -> str:
    """依函式名稱從 engine.js 擷取完整函式實碼（含行號），解決 E2E 報錯無行號盲猜問題。"""
    full_path = resolve_safe_repo_path("engine.js")
    if not full_path:
        return ""
    try:
        with open(full_path, "r", encoding="utf-8", errors="replace") as f:
            lines = f.read().splitlines()
    except Exception:
        return ""

    pattern = re.compile(
        rf"^\s*(?:async\s+)?(?:function\s+{re.escape(func_name)}\s*\(|(?:const|let|var)\s+{re.escape(func_name)}\s*=\s*(?:async\s*)?(?:\(|function))"
    )
    start_idx = -1
    for i, line in enumerate(lines):
        if pattern.search(line):
            start_idx = i
            break
    if start_idx == -1:
        return ""

    depth = 0
    seen_open = False
    end_idx = min(len(lines) - 1, start_idx + max_lines - 1)
    for i in range(start_idx, min(len(lines), start_idx + max_lines)):
        code_part = re.sub(r"//.*$", "", lines[i])
        opens = code_part.count("{")
        closes = code_part.count("}")
        if opens > 0:
            seen_open = True
        depth += opens - closes
        end_idx = i
        if seen_open and depth <= 0:
            break

    formatted = [f"檔案：engine.js 函式 `{func_name}`（第 {start_idx + 1}～{end_idx + 1} 行）"]
    for idx in range(start_idx, end_idx + 1):
        formatted.append(f"    {idx + 1:>4} | {lines[idx][:160]}")
    return "\n".join(formatted)[:2200]


def extract_css_rule_snippet(class_name: str, max_lines: int = 25) -> str:
    """從 style.css 擷取指定 class 規則區塊供主管會診判讀對比度與定位。"""
    full_path = resolve_safe_repo_path("style.css")
    if not full_path:
        return ""
    try:
        with open(full_path, "r", encoding="utf-8", errors="replace") as f:
            lines = f.read().splitlines()
    except Exception:
        return ""

    pat = re.compile(rf"\.{re.escape(class_name)}(?![a-zA-Z0-9_-])")
    for i, line in enumerate(lines):
        if pat.search(line) and not line.strip().startswith("/*"):
            end_idx = min(len(lines) - 1, i + max_lines - 1)
            depth = 0
            seen_open = False
            for j in range(i, min(len(lines), i + max_lines)):
                opens = lines[j].count("{")
                closes = lines[j].count("}")
                if opens > 0:
                    seen_open = True
                depth += opens - closes
                end_idx = j
                if seen_open and depth <= 0:
                    break
            formatted = [f"檔案：style.css 規則 `.{class_name}`（第 {i + 1}～{end_idx + 1} 行）"]
            for idx in range(i, end_idx + 1):
                formatted.append(f"    {idx + 1:>4} | {lines[idx][:160]}")
            return "\n".join(formatted)[:900]
    return ""


def build_error_fingerprint(error_detail: str) -> str:
    """
    將報錯正規化為穩定指紋，用於判斷連續兩輪是否陷入相同錯誤鬼打牆：
    去除浮動視窗座標、scrollY、具體行號與數字，保留核心錯誤項目集合。
    """
    text = (error_detail or "").strip()
    for marker in ("DEBUG_FAILED:", "E2E_FAILED:", "ART_PARTIAL_FAILED:"):
        idx = text.find(marker)
        if idx != -1:
            text = text[idx + len(marker) :]
            break

    # 去除視窗與座標等易微幅變動的診斷括號
    text = re.sub(r"（視窗=[^）]*）", "", text)
    text = re.sub(r"；視窗=[^）\n]*", "", text)
    text = re.sub(r"第\s*\d+\s*行", "第N行", text)
    text = re.sub(r"\b\d+(?:\.\d+)?\b", "N", text)

    parts = sorted({re.sub(r"\s+", " ", p).strip()[:160] for p in text.split("||") if p.strip()})
    canonical = " || ".join(parts) if parts else re.sub(r"\s+", " ", text)[:400]
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()[:16]


def scan_python_anomalies(raw_path: str, lineno: int) -> list[str]:
    """掃描 Python 腳本常見貼碼異常（重複段落、三引號錯位、Tab 混用）。"""
    hints = []
    full_path = resolve_safe_repo_path(raw_path)
    if not full_path or not full_path.endswith(".py"):
        return hints
    try:
        with open(full_path, "r", encoding="utf-8", errors="replace") as f:
            lines = f.read().splitlines()
    except Exception:
        return hints

    import_json_lines = [i for i, ln in enumerate(lines, 1) if ln.strip() == "import json"]
    if len(import_json_lines) > 1:
        hints.append(
            f"檔案內出現多次 `import json`（第 {import_json_lines} 行），疑似貼碼時未清空舊內容造成重複段落。"
        )
    def_main_lines = [i for i, ln in enumerate(lines, 1) if re.match(r"^def\s+main\s*\(", ln)]
    if len(def_main_lines) > 1:
        hints.append(
            f"檔案內出現多個 `def main(` 定義（第 {def_main_lines} 行），疑似重複貼入。"
        )

    tq = '"""'
    tq_lines = []
    for i, ln in enumerate(lines[: max(1, lineno)], 1):
        cnt = ln.count(tq)
        if cnt > 0:
            tq_lines.extend([i] * cnt)
    if tq_lines:
        recent = tq_lines[-6:]
        if len(tq_lines) % 2 == 1:
            hints.append(
                f"截至第 {lineno} 行前共有 {len(tq_lines)} 個 `{tq}`（奇數個，近期出現於 {recent} 行），"
                f"代表上方存在未閉合的三引號字串。"
            )
        elif lineno > 1:
            hints.append(
                f"截至第 {lineno} 行前共有 {len(tq_lines)} 個 `{tq}`（偶數個，近期出現於 {recent} 行）；"
                f"若報錯落在中文提示詞行，可能是上方某段漏關三引號後與下方 `{tq}` 錯位配對，導致該行裸露。"
            )

    window_start = max(0, lineno - 6)
    window_end = min(len(lines), lineno + 5)
    has_tab = any(
        "\t" in ln[: len(ln) - len(ln.lstrip(" \t"))]
        for ln in lines[window_start:window_end]
    )
    if has_tab:
        hints.append(
            f"第 {window_start + 1}～{window_end} 行附近縮排含有 Tab 字元，建議統一改為 4 格半形空白。"
        )

    return hints


def preflight_syntax_check(script_paths: list[str]) -> dict | None:
    """開工前先在記憶體內驗證即將執行之 agents/*.py 語法（不執行、不產生 .pyc）。"""
    for path in script_paths:
        full_path = resolve_safe_repo_path(path)
        if not full_path:
            continue
        try:
            with open(full_path, "r", encoding="utf-8") as f:
                source = f.read()
            compile(source, path, "exec")
        except (SyntaxError, IndentationError, TabError) as err:
            lineno = err.lineno or 1
            msg = err.msg or str(err)
            err_type = type(err).__name__
            return {
                "script": path,
                "line": lineno,
                "error_type": err_type,
                "summary": f"{err_type}: {msg}（{path} 第 {lineno} 行）",
                "raw_log": (
                    f'File "{path}", line {lineno}\n'
                    f"  {(err.text or '').rstrip()}\n"
                    f"{err_type}: {msg}"
                ),
                "snippet": read_file_snippet(path, lineno, before=15, after=10),
                "hints": scan_python_anomalies(path, lineno),
            }
    return None


def detect_fatal_agent_error(log_text: str) -> dict | None:
    """
    判定是否為 agents/*.py 自身的致命 Python 錯誤（重試無法自癒）。
    必須同時符合「Python 致命例外行」與「agents/*.py Traceback 框架」，
    避免誤攔前端 engine.js 的 node --check SyntaxError。
    """
    if not log_text:
        return None
    err_matches = FATAL_PY_ERROR_RE.findall(log_text)
    if not err_matches:
        return None

    agent_frames = []
    for raw_file, line_str in PY_FRAME_RE.findall(log_text):
        rel = normalize_rel_path(raw_file)
        if rel and rel.startswith("agents/"):
            agent_frames.append((rel, int(line_str)))
    if not agent_frames:
        return None

    err_type, err_msg = err_matches[-1]
    script_rel, lineno = agent_frames[-1]
    return {
        "script": script_rel,
        "line": lineno,
        "error_type": err_type,
        "summary": f"{err_type}: {err_msg.strip()}（{script_rel} 第 {lineno} 行）",
        "raw_log": log_text[-1000:],
        "snippet": read_file_snippet(script_rel, lineno, before=15, after=10),
        "hints": scan_python_anomalies(script_rel, lineno),
    }


def extract_error_snippets(error_detail: str) -> tuple[str, list[str]]:
    """
    從錯誤訊息解析報錯檔案與行號，並針對無行號的 Playwright E2E 報錯自動擷取
    engine.js 目標函式實碼與 style.css 規則；同時防止將截斷護欄誤判為 dev_agent.py 故障。
    """
    blocks = []
    all_hints = []

    # 1. 截斷保護專屬處理：絕不把 dev_agent.py 護欄程式當作 Bug 來源餵給會診
    if "疑似被截斷或只輸出局部片段" in error_detail:
        all_hints.append(
            "程式部輸出行數遠低於原檔 60%，已遭防截斷護欄阻擋並自動回滾。"
            "此為模型單次輸出不完整所致，嚴禁建議修改 agents/dev_agent.py 或調低 0.6 閾值；"
            "下一輪請明確要求程式部完整保留原檔全部函式，不可省略或刪減既有系統。"
        )
        return "", all_hints

    # 2. 解析含明確行號的檔案片段
    targets = []
    seen = set()

    def add_target(raw_file: str, line_num: int):
        rel = normalize_rel_path(raw_file)
        if not rel:
            return
        key = (rel, line_num)
        if key not in seen and len(targets) < 2:
            seen.add(key)
            targets.append(key)

    py_hits = [
        (normalize_rel_path(f), int(ln))
        for f, ln in PY_FRAME_RE.findall(error_detail)
        if normalize_rel_path(f) and normalize_rel_path(f).startswith("agents/")
    ]
    if py_hits:
        add_target(py_hits[-1][0], py_hits[-1][1])

    for f, ln in FRONTEND_COLON_RE.findall(error_detail):
        add_target(f, int(ln))
    for f, ln in FRONTEND_ZH_LINE_RE.findall(error_detail):
        add_target(f, int(ln))
    if "story.json" in error_detail:
        m_json = JSON_LINE_RE.search(error_detail)
        if m_json:
            add_target("data/story.json", int(m_json.group(1)))

    for rel, ln in targets:
        snip = read_file_snippet(rel, ln, before=12, after=8)
        if snip:
            blocks.append(snip)
        if rel.endswith(".py"):
            all_hints.extend(scan_python_anomalies(rel, ln))

    # 3. 針對無行號的 Playwright / 互動 / 彈窗報錯，自動抽出 engine.js 對應函式實碼
    matched_funcs = []
    for keywords, func_names in E2E_FUNC_ROUTING:
        if any(kw in error_detail for kw in keywords):
            for fn in func_names:
                if fn not in matched_funcs:
                    matched_funcs.append(fn)

    total_fn_chars = 0
    extracted_fn_count = 0
    for fn in matched_funcs:
        if extracted_fn_count >= 3 or total_fn_chars >= 4800:
            break
        snip = extract_js_function_snippet(fn, max_lines=75)
        if snip:
            blocks.append(snip)
            total_fn_chars += len(snip)
            extracted_fn_count += 1

    # 4. 若報錯提及特定 CSS 類別，順帶抽出 style.css 對應規則
    if any(kw in error_detail for kw in ("瀏覽器實測", "CSS Class", "對比度", "定位基準", "重疊", "mist-covered")):
        seen_css = set()
        css_count = 0
        for cls in CSS_CLASS_MENTION_RE.findall(error_detail):
            if cls in seen_css or css_count >= 2:
                continue
            if cls in ("js", "css", "html", "json", "py", "jpg", "png"):
                continue
            seen_css.add(cls)
            csnip = extract_css_rule_snippet(cls)
            if csnip:
                blocks.append(csnip)
                css_count += 1

    if "可視=False" in error_detail:
        all_hints.append(
            "診斷顯示目標格處於可視範圍外（可視=False），請確認上方新增區塊高度是否過大把 #matrix-grid 擠出畫面。"
        )
    if "JS例外=" in error_detail:
        all_hints.append(
            "瀏覽器實測期間捕捉到實際 JS 執行期例外，請優先修復報錯訊息中列出的 JS 例外根因。"
        )

    return "\n\n".join(blocks), all_hints


def notify_discord(msg: str):
    print(msg)
    if not DISCORD_WEBHOOK_URL:
        return

    chunks = []
    current = ""
    for raw_line in msg.splitlines(keepends=True):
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
                print(f"Discord 推播回傳異常狀態碼：{resp.status_code}")
            if idx < len(chunks) - 1:
                time.sleep(1)
        except Exception as e:
            print(f"Discord 推播失敗：{e}")


def post_issue_comment(body: str):
    if not (GITHUB_TOKEN and GITHUB_REPO and ISSUE_NUMBER):
        return
    try:
        resp = requests.post(
            f"https://api.github.com/repos/{GITHUB_REPO}/issues/{ISSUE_NUMBER}/comments",
            headers={
                "Authorization": f"Bearer {GITHUB_TOKEN}",
                "Accept": "application/vnd.github+json",
            },
            json={"body": body[:60000]},
            timeout=15,
        )
        if resp.status_code >= 400:
            print(f"GitHub Issue 留言回傳異常狀態碼：{resp.status_code}")
    except Exception as e:
        print(f"GitHub Issue 留言失敗：{e}")


def run_dept_script(script_path: str, extra_env: dict = None) -> tuple[bool, str]:
    if not os.path.exists(script_path):
        return False, f"找不到部門腳本：{script_path}"
    env = os.environ.copy()
    if extra_env:
        env.update(extra_env)
    try:
        proc = subprocess.run(
            ["python", script_path],
            env=env,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=SCRIPT_TIMEOUT_SEC,
        )
    except subprocess.TimeoutExpired:
        return False, f"執行逾時（超過 {SCRIPT_TIMEOUT_SEC} 秒）：{script_path}"

    stdout = (proc.stdout or "").strip()
    stderr = (proc.stderr or "").strip()
    parts = []
    if stdout:
        marker_idx = -1
        for marker in ("DEBUG_FAILED:", "E2E_FAILED:", "ART_PARTIAL_FAILED:"):
            idx = stdout.find(marker)
            if idx != -1:
                marker_idx = idx
                break
        if marker_idx != -1:
            parts.append(stdout[marker_idx : marker_idx + 3500])
        else:
            parts.append(stdout[-2000:])
    if stderr:
        parts.append(stderr[-1800:])
    return proc.returncode == 0, "\n".join(parts).strip()


def deep_troubleshoot(dept_label: str, error_detail: str, prev_attempts: list[str] = None) -> str:
    """AI 主管召集相關部門深入探討問題（優先讀取實際報錯函式實碼與靜態線索）。"""
    error_snippets, anomaly_hints = extract_error_snippets(error_detail)
    context_blocks = []
    if prev_attempts:
        context_blocks.append(
            "【前輪已嘗試但未解決的對策紀錄（本輪請切中核心、勿重複無效建議）】\n"
            + "\n\n".join(prev_attempts[-2:])
        )
    if error_snippets:
        context_blocks.append(f"【報錯檔案關鍵片段（實際原始碼）】\n{error_snippets}")
    if anomaly_hints:
        context_blocks.append("【自動靜態線索】\n" + "\n".join(f"- {h}" for h in anomaly_hints))

    # 若未抽出任何前端實碼片段，才補上精簡檔案頭尾摘要
    if not error_snippets:
        frontend_previews = []
        for path in ["index.html", "style.css", "data/story.json"]:
            if os.path.exists(path):
                with open(path, "r", encoding="utf-8", errors="replace") as f:
                    text = f.read()
                frontend_previews.append(f"=== {path}（摘要） ===\n{text[:1000]}")
        if frontend_previews:
            context_blocks.append("【前端檔案摘要參考】\n" + "\n\n".join(frontend_previews))

    prompt = (
        f"【卡關部門】：{dept_label}\n"
        f"【原始錯誤與異常現象】：\n{error_detail[:3500]}\n\n"
        + "\n\n".join(context_blocks)
    )
    try:
        from llm_client import call_gemini

        resolution = call_gemini(
            contents=prompt,
            system_instruction=TROUBLESHOOT_PROMPT,
            json_mode=False,
        )
        return resolution.strip()
    except Exception as e:
        return (
            f"【問題根因分析】{error_detail[:400]}\n"
            f"【跨部門決議】請針對上述錯誤與關鍵片段修正對應檔案與欄位。（會診模型呼叫異常：{e}）"
        )


def build_fatal_report(fatal: dict, dept_status: dict, discussion_logs: list[str]) -> str:
    status_lines = [f"- **{dept}**：{st}" for dept, st in dept_status.items()]
    hint_lines = (
        "\n".join(f"- {h}" for h in fatal["hints"])
        if fatal.get("hints")
        else "- 請核對下方標記 `>>>` 的報錯行及其上方數行之引號、括號、縮排或變數定義。"
    )
    snippet_block = format_code_block(fatal.get("snippet") or "（無法讀取報錯檔案內容）", "python")
    raw_block = format_code_block(fatal.get("raw_log") or fatal["summary"], "text")
    discussion_section = (
        "\n\n### 🧠 先前跨部門會診紀錄\n" + "\n\n".join(discussion_logs)
        if discussion_logs
        else ""
    )

    return (
        f"🛑 **【AI 主管緊急停機通報：部門腳本致命錯誤】Issue #{ISSUE_NUMBER}**\n"
        f"偵測到自動化腳本自身發生無法透過重試修復的 Python 錯誤，**已立即停機**以節省額度與時間。\n\n"
        f"- **問題檔案**：`{fatal['script']}`（第 **{fatal['line']}** 行）\n"
        f"- **錯誤類型**：`{fatal['error_type']}`\n"
        f"- **錯誤摘要**：{fatal['summary']}\n\n"
        f"### 📊 各部門執行狀況\n" + "\n".join(status_lines) + "\n\n"
        f"### 🔎 自動靜態線索\n{hint_lines}\n\n"
        f"### 📄 報錯檔案關鍵片段（`>>>` 為報錯行）\n{snippet_block}\n\n"
        f"### 🧾 原始錯誤訊息\n{raw_block}"
        f"{discussion_section}\n\n"
        f"### 👉 請董事長處理\n"
        f"執行部門受白名單限制，僅能修改前端遊戲檔，無法自動修改 `agents/*.py`。"
        f"請手動修復 `{fatal['script']}` 並按下 **Commit changes** 後，再回到本 Issue **重新留言 `/開工`** 啟動新流程。"
    )


def halt_on_fatal_error(fatal: dict, dept_status: dict, discussion_logs: list[str], stage_note: str):
    dept_name = DEPT_NAME_MAP.get(fatal["script"])
    if dept_name:
        dept_status[dept_name] = stage_note
    for dept, st in list(dept_status.items()):
        if st == "待執行":
            dept_status[dept] = "⏸️ 已中止（等待腳本修復後再執行）"
    write_pipeline_status(False, False, False, [fatal["summary"]])
    report = build_fatal_report(fatal, dept_status, discussion_logs)
    post_issue_comment(report)
    notify_discord(report)
    raise SystemExit(1)


def inspect_dev() -> list[str]:
    errors = []
    try:
        with open("data/story.json", "r", encoding="utf-8") as f:
            story = json.load(f)
    except Exception as e:
        return [f"story.json 解析失敗：{e}"]

    if not isinstance(story, dict):
        return [
            f"story.json 最外層格式錯誤：必須為 JSON 物件（dict），目前卻是 {type(story).__name__}，"
            f'請改為 {{"scenes": {{"start": ...}}}} 結構'
        ]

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


def is_valid_image_file(path: str) -> bool:
    norm = os.path.normpath(path)
    return os.path.isfile(norm) and os.path.getsize(norm) > MIN_VALID_IMAGE_BYTES


def inspect_art() -> list[str]:
    """檢查 story.json 全部場景與 engine.js 引用的 assets/scenes/* 圖檔皆存在且非損毀空檔。"""
    missing = []
    seen_paths = set()

    try:
        with open("data/story.json", "r", encoding="utf-8") as f:
            story_raw = f.read()
        story = json.loads(story_raw)
    except Exception:
        return ["無法讀取 story.json 檢查圖片"]

    if not isinstance(story, dict) or not isinstance(story.get("scenes"), dict):
        return ['story.json 結構非標準 {"scenes": {...}} 物件，無法檢查插圖']

    for sid, sdata in story["scenes"].items():
        if isinstance(sdata, dict):
            img = str(sdata.get("image", "")).strip()
            if not img:
                missing.append(f"{sid}（未填 image）")
                continue
            seen_paths.add(img)
            if not is_valid_image_file(img):
                missing.append(f"{sid}（{img}）")

    for ref in sorted(set(SCENE_IMG_REF_RE.findall(story_raw))):
        if ref not in seen_paths:
            seen_paths.add(ref)
            if not is_valid_image_file(ref):
                missing.append(ref)

    if os.path.exists("engine.js"):
        try:
            with open("engine.js", "r", encoding="utf-8", errors="replace") as f:
                engine_raw = f.read()
            for ref in sorted(set(SCENE_IMG_REF_RE.findall(engine_raw))):
                if ref not in seen_paths:
                    seen_paths.add(ref)
                    if not is_valid_image_file(ref):
                        missing.append(ref)
        except Exception:
            pass

    return missing


def compose_fix_hint(latest_resolution: str, history: list[str]) -> str:
    """組合最新會診對策與前輪已失敗摘要，防止程式部重複無效修復。"""
    if not history:
        return latest_resolution
    prev_block = "\n\n".join(history[-2:])
    return (
        f"【本輪最新修復對策（請優先執行）】\n{latest_resolution}\n\n"
        f"【前輪已嘗試但仍未通過之紀錄（勿重複相同無效改法）】\n{prev_block}"
    )


def run_pipeline():
    source_body = load_source_body()
    dev_pending = NEEDS_DEV
    art_pending = NEEDS_ART or NEEDS_DEV
    plan_spec_text = ""
    dev_fix_hint = ""
    dev_fix_history: list[str] = []
    last_dev_fingerprint = ""
    same_error_streak = 0
    early_stopped_note = ""
    last_dev_summary = ""
    last_art_summary = ""
    discussion_logs = []
    dept_status = {
        "企劃部": "待執行" if dev_pending else "未派工",
        "程式設計部": "待執行" if dev_pending else "無須異動",
        "專職偵錯部": "待執行" if dev_pending else "無須異動",
        "美術設計部": "待執行" if art_pending else "無須異動",
    }

    # 步驟 -1：開工前語法體檢
    scripts_to_check = ["agents/llm_client.py"]
    if dev_pending:
        scripts_to_check.extend(
            ["agents/plan_agent.py", "agents/dev_agent.py", "agents/debug_agent.py", "agents/e2e_browser_test.py"]
        )
    if art_pending:
        scripts_to_check.append("agents/art_agent.py")
    if os.path.exists("agents/sec_agent.py"):
        scripts_to_check.append("agents/sec_agent.py")

    preflight_fatal = preflight_syntax_check(scripts_to_check)
    if preflight_fatal:
        halt_on_fatal_error(
            preflight_fatal,
            dept_status,
            discussion_logs,
            "🛑 開工前語法檢查未通過（已立即停機）",
        )

    if source_body and not os.path.exists(DISCUSSION_HISTORY_PATH):
        try:
            with open(DISCUSSION_HISTORY_PATH, "w", encoding="utf-8") as f:
                f.write(source_body)
        except Exception:
            pass

    # 步驟 0：企劃部產出執行規格書
    if dev_pending:
        plan_env = {
            "PLAN_MODE": "spec",
            "DISCUSSION_HISTORY_FILE": DISCUSSION_HISTORY_PATH,
            "DISCUSSION_HISTORY": source_body[:20000],
        }
        plan_ok, plan_log = run_dept_script("agents/plan_agent.py", plan_env)
        if plan_ok and os.path.exists(PLAN_SPEC_PATH):
            with open(PLAN_SPEC_PATH, "r", encoding="utf-8") as f:
                plan_spec_text = f.read().strip()
            dept_status["企劃部"] = "✅ 已產出《遊戲企劃執行規格書》"
        else:
            fatal = detect_fatal_agent_error(plan_log)
            if fatal:
                halt_on_fatal_error(
                    fatal,
                    dept_status,
                    discussion_logs,
                    "🛑 腳本執行發生致命錯誤（已立即停機）",
                )
            dept_status["企劃部"] = f"⚠️ 規格書產出異常（{plan_log[:120]}），改依主管交辦單直接施工"
            plan_spec_text = source_body
            try:
                with open(PLAN_SPEC_PATH, "w", encoding="utf-8") as f:
                    f.write(plan_spec_text)
            except Exception:
                pass

    # 步驟 1~5：主管監督各部門施工、偵錯與問題深入探討
    for round_idx in range(1, MAX_ROUNDS + 1):
        round_notes = []
        round_dev_error = ""

        # 1. 督導程式設計部 ＋ 專職偵錯部
        if dev_pending:
            try:
                with open(FIX_HINT_PATH, "w", encoding="utf-8") as f:
                    f.write(dev_fix_hint)
            except Exception:
                pass

            dev_env = {
                "PLAN_SPEC_FILE": PLAN_SPEC_PATH,
                "FIX_HINT_FILE": FIX_HINT_PATH,
                "DISCUSSION_HISTORY_FILE": DISCUSSION_HISTORY_PATH,
                "PLAN_SPEC": plan_spec_text[:20000],
                "FIX_HINT": dev_fix_hint[:10000],
            }
            ok, log = run_dept_script("agents/dev_agent.py", dev_env)
            if not ok:
                fatal = detect_fatal_agent_error(log)
                if fatal:
                    halt_on_fatal_error(
                        fatal,
                        dept_status,
                        discussion_logs,
                        "🛑 腳本執行發生致命錯誤（已立即停機）",
                    )
                round_dev_error = log
                dept_status["程式設計部"] = "❌ 執行腳本異常"
                dept_status["專職偵錯部"] = "⏸️ 等待程式部產出檔案後才能偵錯"
                resolution = deep_troubleshoot("程式設計部（腳本執行異常）", log, dev_fix_history)
                dev_fix_hint = compose_fix_hint(resolution, dev_fix_history)
                dev_fix_history.append(f"[第 {round_idx} 輪失敗對策] {resolution[:450]}")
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
                        last_dev_fingerprint = ""
                        same_error_streak = 0
                        dept_status["程式設計部"] = "✅ 已依企劃規格完成前端與劇情更新"
                        dept_status["專職偵錯部"] = "✅ 通過資安、語法、DOM/CSS 對齊、無頭瀏覽器實測與邏輯偵錯"
                        round_notes.append("💻 程式部＋🐞 偵錯部：✅ 已完工並通過全套偵錯")
                    else:
                        fatal = detect_fatal_agent_error(dbg_log)
                        if fatal:
                            halt_on_fatal_error(
                                fatal,
                                dept_status,
                                discussion_logs,
                                "🛑 腳本執行發生致命錯誤（已立即停機）",
                            )
                        round_dev_error = dbg_log
                        dept_status["程式設計部"] = "⚠️ 偵錯發現問題，修復中"
                        dept_status["專職偵錯部"] = "⚠️ 攔截到 Bug，退回重修"
                        resolution = deep_troubleshoot("程式設計部＋專職偵錯部（Bug 會診）", dbg_log, dev_fix_history)
                        dev_fix_hint = compose_fix_hint(resolution, dev_fix_history)
                        dev_fix_history.append(f"[第 {round_idx} 輪失敗對策] {resolution[:450]}")
                        last_dev_summary = "偵錯部未通過（詳見上方最後一輪會診根因）"
                        discussion_logs.append(f"#### 🔍 第 {round_idx} 輪跨部門探討（偵錯部抓蟲會診）\n{resolution}")
                        round_notes.append("🐞 偵錯部：⚠️ 未通過，主管已召集相關部門會診並排入下一輪修正")
                else:
                    raw_issue_str = "；".join(dev_issues)
                    round_dev_error = raw_issue_str
                    dept_status["程式設計部"] = "⚠️ 劇情結構驗收未通過"
                    dept_status["專職偵錯部"] = "⏸️ 等待劇情結構修復後進入偵錯"
                    resolution = deep_troubleshoot("企劃部＋程式設計部（劇情結構會診）", raw_issue_str, dev_fix_history)
                    dev_fix_hint = compose_fix_hint(resolution, dev_fix_history)
                    dev_fix_history.append(f"[第 {round_idx} 輪失敗對策] {resolution[:450]}")
                    last_dev_summary = f"劇情結構未通過：{raw_issue_str}"
                    discussion_logs.append(f"#### 🔍 第 {round_idx} 輪跨部門探討（劇情結構會診）\n{resolution}")
                    round_notes.append("💻 程式部：⚠️ 劇情結構未通過，主管已召集企劃與程式部深入探討修正")

            # 連續相同錯誤指紋提早煞車：避免重覆空轉消耗額度
            if dev_pending and round_dev_error:
                fp = build_error_fingerprint(round_dev_error)
                if fp == last_dev_fingerprint:
                    same_error_streak += 1
                else:
                    last_dev_fingerprint = fp
                    same_error_streak = 1

                if same_error_streak >= MAX_SAME_ERROR_STREAK:
                    early_stopped_note = (
                        f"第 {round_idx} 輪連續 {same_error_streak} 輪出現相同錯誤指紋（`{fp}`），"
                        f"主管已啟動提早煞車，停止無效重試以節省額度。"
                    )
                    dept_status["程式設計部"] = "🛑 連續重複相同錯誤（已提早煞車）"
                    dept_status["專職偵錯部"] = "🛑 連續攔截相同問題（轉人工排查）"
                    last_dev_summary = early_stopped_note
                    round_notes.append(f"🛑 主管煞車：{early_stopped_note}")
                    break

        # 2. 督導美術設計部：務必等程式部與偵錯部完工（not dev_pending）再補畫新場景圖
        if art_pending and not dev_pending:
            ok, log = run_dept_script("agents/art_agent.py")
            if not ok and "ART_PARTIAL_FAILED:" not in log:
                fatal = detect_fatal_agent_error(log)
                if fatal:
                    halt_on_fatal_error(
                        fatal,
                        dept_status,
                        discussion_logs,
                        "🛑 腳本執行發生致命錯誤（已立即停機）",
                    )
                dept_status["美術設計部"] = "⚠️ 生圖腳本異常，排入重試"
                last_art_summary = f"美術部執行異常：{log[:200]}"
                round_notes.append("🎨 美術部：⚠️ 執行異常，主管排入下一輪重試")
            else:
                missing_imgs = inspect_art()
                if not missing_imgs:
                    art_pending = False
                    last_art_summary = ""
                    dept_status["美術設計部"] = "✅ 全數場景插圖皆已繪製到齊並通過完整度驗證"
                    round_notes.append("🎨 美術部：✅ 全數場景插圖皆已完工")
                else:
                    raw_art_err = f"尚缺 {len(missing_imgs)} 個場景插圖（{', '.join(missing_imgs[:8])}），免費生圖 API 逾時或限流"
                    dept_status["美術設計部"] = f"⚠️ 尚缺 {len(missing_imgs)} 張插圖，補畫中"
                    last_art_summary = raw_art_err
                    round_notes.append(f"🎨 美術部：⚠️ 尚缺 {len(missing_imgs)} 張圖，主管督促退回補畫")
        elif art_pending and dev_pending:
            dept_status["美術設計部"] = "⏸️ 等待程式部與偵錯部定案後補圖"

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
    unresolved = []
    if dev_pending:
        unresolved.append(f"程式／偵錯線：{last_dev_summary or '未通過偵錯'}")
    if art_pending:
        if dev_pending and not last_art_summary:
            dept_status["美術設計部"] = "⏸️ 暫緩執行（等待程式與偵錯修復後補圖）"
            last_art_summary = "因程式／偵錯線未通過，已暫緩執行美術補圖"
        unresolved.append(f"美術線：{last_art_summary or '尚有缺圖'}")

    write_pipeline_status(all_done, not dev_pending, not art_pending, unresolved)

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
        reason_tag = "觸發重複錯誤提早煞車" if early_stopped_note else "部分項目達督導上限"
        headline = f"⚠️ **【AI 主管工作狀況總報告：{reason_tag}】Issue #{ISSUE_NUMBER}**"
        unresolved_md = "\n".join(f"- **{item}**" for item in unresolved)
        next_step_note = (
            f"### 🚨 仍待解決摘要\n{unresolved_md}\n"
            f"👉 **下一步**：若已有檔案變動將標記為 **Draft PR（草稿／待人工介入）** 供董事長審閱，請勿直接合併上線。"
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
    except SystemExit:
        raise
    except Exception:
        err_trace = traceback.format_exc()[-1000:]
        write_pipeline_status(False, False, False, ["督導管線發生未預期例外"])
        emergency_msg = (
            f"🚨 **【AI 主管系統異常緊急回報】Issue #{ISSUE_NUMBER}**\n"
            f"督導管線執行期間發生未預期例外：\n{format_code_block(err_trace, 'text')}"
        )
        post_issue_comment(emergency_msg)
        notify_discord(emergency_msg)
        raise


if __name__ == "__main__":
    main()
