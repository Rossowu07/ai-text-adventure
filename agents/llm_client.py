import os
import time
from google import genai
from google.genai import types

GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
client = genai.Client(api_key=GEMINI_API_KEY)

# 參考 Skill 01 / 03 / 04 實戰驗證之優先模型清單
PRIORITY_MODELS = [
    "gemini-3.8-flash",
    "gemini-flash-latest",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
]

BLOCKED_KEYWORDS = (
    "embedding", "imagen", "veo", "lyria", "tts",
    "aqa", "robotics", "computer-use", "deep-research",
    "image", "audio", "gemini-2.5-flash"
)


def get_available_models() -> list[str]:
    """動態探索可用 Gemini 文字生成模型，依優先清單 + lite -> flash -> others 排序。"""
    discovered = []
    try:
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

    lite_models = [m for m in discovered if "lite" in m.lower()]
    flash_models = [m for m in discovered if "flash" in m.lower() and m not in lite_models]
    other_models = [m for m in discovered if m not in lite_models and m not in flash_models]

    ordered = []
    for m in PRIORITY_MODELS + lite_models + flash_models + other_models:
        if m not in ordered:
            ordered.append(m)
    return ordered


def call_gemini(contents: str, system_instruction: str = "", json_mode: bool = False) -> str:
    """
    全公司統一 Gemini 呼叫介面：
    - 遇 404 / 429：立即切換下一個可用模型（不浪費重試時間）
    - 遇 503 / 暫時過載：指數退避重試後自動切換備援模型
    """
    config_kwargs = {}
    if system_instruction:
        config_kwargs["system_instruction"] = system_instruction
    if json_mode:
        config_kwargs["response_mime_type"] = "application/json"

    models = get_available_models()
    last_error = None

    for model_name in models:
        for attempt in range(1, 3):
            try:
                print(f"[LLM] 呼叫模型：{model_name}（第 {attempt} 次）")
                resp = client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=types.GenerateContentConfig(**config_kwargs),
                )
                if resp and resp.text:
                    return resp.text
            except Exception as e:
                last_error = e
                err_str = str(e)
                # 404 模型不存在或 429 額度滿載 -> 立即切換下一個模型
                if any(k in err_str for k in ("404", "NOT_FOUND", "429", "RESOURCE_EXHAUSTED")):
                    print(f"[LLM] {model_name} 觸發 404/429，立即切換備援模型...")
                    break
                # 503 伺服器暫時高負載 -> 指數退避重試，仍失敗則切下一個模型
                if any(k in err_str for k in ("503", "UNAVAILABLE", "overloaded", "timed out")):
                    wait_sec = 2 ** attempt  # 2s, 4s
                    print(f"[LLM] {model_name} 忙碌中（503），等待 {wait_sec} 秒...")
                    time.sleep(wait_sec)
                    continue
                raise

    raise RuntimeError(f"所有備援 Gemini 模型皆暫時無法回應，最後錯誤：{last_error}")
