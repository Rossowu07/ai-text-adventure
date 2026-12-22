import os
import time
from google import genai
from google.genai import types

PRIORITY_MODELS = [
    "gemini-3.8-flash",
    "gemini-flash-latest",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
]

BLOCKED_KEYWORDS = (
    "embedding", "imagen", "veo", "lyria", "tts",
    "aqa", "robotics", "computer-use", "deep-research",
    "image", "audio", "gemini-2.5-flash",
)

TRANSIENT_ERROR_MARKERS = (
    "500", "502", "503", "504",
    "unavailable", "internal", "deadline_exceeded",
    "overloaded", "timed out", "timeout",
    "connection", "remoteprotocolerror",
)

SWITCH_MODEL_MARKERS = (
    "404", "not_found", "429", "resource_exhausted",
)

_CLIENT = None
_CACHED_MODELS: list[str] | None = None


def get_client():
    """延遲初始化 Gemini Client，避免僅匯入模組或做語法檢查時因環境變數未載入而崩潰。"""
    global _CLIENT
    if _CLIENT is None:
        api_key = os.environ.get("GEMINI_API_KEY", "").strip()
        if not api_key:
            raise RuntimeError("缺少環境變數 GEMINI_API_KEY")
        try:
            _CLIENT = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(timeout=120_000),
            )
        except Exception:
            _CLIENT = genai.Client(api_key=api_key)
    return _CLIENT


def get_available_models(force_refresh: bool = False) -> list[str]:
    """
    動態探索可用 Gemini 文字生成模型（單次程序內快取）：
    - 若動態探索成功，優先選用實際存在的 PRIORITY_MODELS，避免浪費無謂 404 請求。
    - 其餘依 flash -> lite -> others 排序；僅於探索失敗或為空時退回預設清單。
    """
    global _CACHED_MODELS
    if _CACHED_MODELS is not None and not force_refresh:
        return list(_CACHED_MODELS)

    discovered = []
    try:
        client = get_client()
        for m in client.models.list():
            name = getattr(m, "name", "").replace("models/", "").strip()
            actions = getattr(m, "supported_actions", None) or []
            if not name.startswith("gemini-"):
                continue
            if any(k in name.lower() for k in BLOCKED_KEYWORDS):
                continue
            if actions and "generateContent" not in actions:
                continue
            if name not in discovered:
                discovered.append(name)
    except Exception as e:
        print(f"[LLM] 動態探索模型清單異常，改用預設優先清單：{e}")

    if discovered:
        priority_hits = [m for m in PRIORITY_MODELS if m in discovered]
        lite_models = [m for m in discovered if "lite" in m.lower() and m not in priority_hits]
        flash_models = [
            m for m in discovered
            if "flash" in m.lower() and "lite" not in m.lower() and m not in priority_hits
        ]
        other_models = [
            m for m in discovered
            if m not in priority_hits and m not in flash_models and m not in lite_models
        ]
        ordered = priority_hits + flash_models + lite_models + other_models
        if "gemini-flash-latest" not in ordered:
            ordered.append("gemini-flash-latest")
    else:
        ordered = list(PRIORITY_MODELS)

    _CACHED_MODELS = ordered
    return list(ordered)


def call_gemini(contents: str, system_instruction: str = "", json_mode: bool = False) -> str:
    """
    全公司統一 Gemini 呼叫介面：
    - 單獨為每個模型複製設定（避免某模型移除 max_output_tokens 汙染其他模型）
    - 遇 404 / 429：立即切換下一個可用模型
    - 遇 500 / 502 / 503 / 504 / 逾時或連線瞬斷：指數退避重試後自動切換備援模型
    """
    base_config = {"max_output_tokens": 65536}
    if system_instruction:
        base_config["system_instruction"] = system_instruction
    if json_mode:
        base_config["response_mime_type"] = "application/json"

    client = get_client()
    models = get_available_models()
    last_error = None

    for model_name in models:
        model_config = dict(base_config)
        for attempt in range(1, 3):
            try:
                print(f"[LLM] 呼叫模型：{model_name}（第 {attempt} 次）")
                resp = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(**model_config),
                )
                text = getattr(resp, "text", None) if resp else None
                if text and text.strip():
                    return text
                last_error = RuntimeError(f"{model_name} 回傳空內容或遭安全過濾")
                print(f"[LLM] {last_error}，準備重試或切換模型...")
            except Exception as e:
                last_error = e
                err_lower = str(e).lower()
                if "max_output_tokens" in err_lower and "400" in err_lower:
                    model_config.pop("max_output_tokens", None)
                    continue
                if any(k in err_lower for k in SWITCH_MODEL_MARKERS):
                    print(f"[LLM] {model_name} 觸發 404/429，立即切換備援模型...")
                    break
                if any(k in err_lower for k in TRANSIENT_ERROR_MARKERS):
                    if attempt < 2:
                        wait_sec = 2 ** attempt
                        print(f"[LLM] {model_name} 暫時異常，等待 {wait_sec} 秒重試...")
                        time.sleep(wait_sec)
                    else:
                        print(f"[LLM] {model_name} 連續暫時異常，切換下一個備援模型...")
                    continue
                raise

    raise RuntimeError(f"所有備援 Gemini 模型皆暫時無法回應，最後錯誤：{last_error}")
