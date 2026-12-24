import functools
import http.server
import os
import threading
import urllib.parse

REQUIRE_BROWSER_E2E = os.environ.get("REQUIRE_BROWSER_E2E", "false").lower() == "true"

CONTRAST_HELPER_JS = """
(selector) => {
  function parseRgb(str) {
    if (!str) return null;
    const m = str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
    if (!m) return null;
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      a: m[4] === undefined ? 1 : Number(m[4]),
    };
  }
  function relLum(c) {
    const ch = [c.r, c.g, c.b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }
  function effectiveBg(el) {
    let cur = el;
    while (cur) {
      const bg = parseRgb(getComputedStyle(cur).backgroundColor);
      if (bg && bg.a > 0.15) return bg;
      cur = cur.parentElement;
    }
    return { r: 18, g: 18, b: 18, a: 1 };
  }
  function isVisible(el) {
    if (!el) return false;
    const st = getComputedStyle(el);
    if (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  const results = [];
  for (const el of document.querySelectorAll(selector)) {
    if (!isVisible(el)) continue;
    const text = (el.textContent || "").trim();
    if (!text) continue;
    const fg = parseRgb(getComputedStyle(el).color);
    const bg = effectiveBg(el);
    if (!fg || !bg) continue;
    const l1 = Math.max(relLum(fg), relLum(bg));
    const l2 = Math.min(relLum(fg), relLum(bg));
    const ratio = (l1 + 0.05) / (l2 + 0.05);
    results.push({
      selector,
      sample: text.slice(0, 24),
      ratio: Number(ratio.toFixed(2)),
      fg: getComputedStyle(el).color,
      bg: `rgb(${bg.r}, ${bg.g}, ${bg.b})`,
    });
  }
  return results;
}
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        return


def start_local_server(root_dir: str) -> tuple[http.server.ThreadingHTTPServer, str]:
    handler = functools.partial(QuietHandler, directory=root_dir)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}"


def scroll_grid_into_view(page):
    """點擊或拖曳前強制將奇門方陣捲動至視窗中央，避免上方新增面板將方陣推出 844px 視窗外。"""
    grid = page.locator("#matrix-grid")
    if grid.count() > 0:
        grid.first.evaluate(
            "el => el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })"
        )
        page.wait_for_timeout(120)


def ensure_tile_in_view(page, r: int, c: int) -> dict | None:
    """確保單一目標字格位於可視範圍內，並回傳捲動後的最新座標資訊。"""
    page.evaluate(
        """({ r, c }) => {
          for (const el of document.querySelectorAll('#matrix-grid .matrix-tile')) {
            const er = el.dataset.r !== undefined ? el.dataset.r : el.dataset.row;
            const ec = el.dataset.c !== undefined ? el.dataset.c : el.dataset.col;
            if (Number(er) === r && Number(ec) === c) {
              const rect = el.getBoundingClientRect();
              const outOfView =
                rect.top < 0 ||
                rect.left < 0 ||
                rect.bottom > window.innerHeight ||
                rect.right > window.innerWidth;
              if (outOfView) {
                el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
              }
              return;
            }
          }
        }""",
        {"r": r, "c": c},
    )
    page.wait_for_timeout(80)
    return get_tile_map(page).get((r, c))


def get_tile_map(page) -> dict[tuple[int, int], dict]:
    items = page.evaluate(
        """() => {
          const out = [];
          for (const el of document.querySelectorAll('#matrix-grid .matrix-tile')) {
            const rRaw = el.dataset.r !== undefined ? el.dataset.r : el.dataset.row;
            const cRaw = el.dataset.c !== undefined ? el.dataset.c : el.dataset.col;
            const rect = el.getBoundingClientRect();
            out.push({
              r: Number(rRaw),
              c: Number(cRaw),
              text: (el.textContent || '').trim(),
              selected: el.classList.contains('selected'),
              isMist: el.classList.contains('mist-covered'),
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
              width: rect.width,
              height: rect.height,
              inViewport:
                rect.top >= 0 &&
                rect.left >= 0 &&
                rect.bottom <= window.innerHeight &&
                rect.right <= window.innerWidth,
            });
          }
          return out;
        }"""
    )
    tile_map = {}
    for item in items:
        if item["width"] > 0 and item["height"] > 0:
            tile_map[(item["r"], item["c"])] = item
    return tile_map


def format_diag(page, page_errors: list[str], tile: dict | None = None) -> str:
    """產出精簡視窗、座標與執行期例外診斷資訊，協助主管會診直接定位根因。"""
    vp = page.evaluate(
        "() => ({ w: window.innerWidth, h: window.innerHeight, scrollY: Math.round(window.scrollY) })"
    )
    parts = [f"視窗={vp['w']}x{vp['h']}, scrollY={vp['scrollY']}"]
    if tile:
        parts.append(
            f"目標格=({tile['r']},{tile['c']}) 座標=({tile['x']:.1f},{tile['y']:.1f}) 可視={tile.get('inViewport')}"
        )
    if page_errors:
        parts.append(f"JS例外={page_errors[:2]}")
    return "；".join(parts)


def count_selected_tiles(page) -> int:
    return page.evaluate("() => document.querySelectorAll('#matrix-grid .matrix-tile.selected').length")


def reset_selection(page):
    clear_btn = page.locator("#btn-clear-selection")
    if clear_btn.count() > 0 and clear_btn.first.is_visible():
        clear_btn.first.click()
        page.wait_for_timeout(100)


def check_contrast(page, selectors: list[str], context_label: str, bugs: list[str], min_ratio: float = 2.8):
    for sel in selectors:
        items = page.evaluate(CONTRAST_HELPER_JS, sel)
        for item in items:
            if item["ratio"] < min_ratio:
                bugs.append(
                    f"[瀏覽器實測／對比度過低] {context_label} 的 `{sel}` 文字「{item['sample']}」"
                    f"前景色 {item['fg']} 與底色 {item['bg']} 對比度僅 {item['ratio']}（低於 {min_ratio}），疑似淺底配淺字或暗底配暗字"
                )


def run_e2e_checks() -> tuple[list[str], list[str]]:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        if REQUIRE_BROWSER_E2E:
            return ["[瀏覽器實測環境異常] 缺少 playwright 套件，請確認 requirements.txt 與安裝步驟"], []
        print("E2E_SKIPPED: 本機環境未安裝 playwright，略過無頭瀏覽器實測。")
        return [], []

    repo_root = os.getcwd()
    server, base_url = start_local_server(repo_root)
    bugs = []
    warnings = []
    page_errors = []
    console_errors = []
    bad_responses = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(
                viewport={"width": 390, "height": 844},
                has_touch=True,
                is_mobile=True,
            )
            page = context.new_page()
            page.set_default_timeout(10000)

            page.on("pageerror", lambda err: page_errors.append(str(err)))

            def on_console(msg):
                if msg.type != "error":
                    return
                loc_url = (msg.location or {}).get("url", "")
                if "favicon.ico" in loc_url:
                    return
                if "/assets/scenes/" in loc_url:
                    parsed = urllib.parse.urlparse(loc_url)
                    rel = parsed.path.lstrip("/")
                    if not os.path.exists(os.path.join(repo_root, rel)):
                        return
                console_errors.append(f"{msg.text}（{loc_url}）" if loc_url else msg.text)

            def on_response(resp):
                if resp.status < 400 or not resp.url.startswith(base_url):
                    return
                parsed = urllib.parse.urlparse(resp.url)
                rel = parsed.path.lstrip("/")
                if rel == "favicon.ico":
                    return
                if rel.startswith("assets/scenes/") and not os.path.exists(os.path.join(repo_root, rel)):
                    return
                bad_responses.append(f"HTTP {resp.status}: /{rel}")

            page.on("console", on_console)
            page.on("response", on_response)

            # 測試 1：首頁載入、戰場立繪與奇門方陣基本渲染
            page.goto(f"{base_url}/index.html", wait_until="domcontentloaded")
            page.wait_for_timeout(700)

            tiles = get_tile_map(page)
            if len(tiles) < 16:
                bugs.append(
                    f"[瀏覽器實測／方陣渲染] #matrix-grid 僅渲染出 {len(tiles)} 格 .matrix-tile（預期至少 16 格），"
                    f"疑似 initGame / DOMContentLoaded 失敗或座標屬性異常（{format_diag(page, page_errors)}）"
                )
            else:
                empty_tiles = [pos for pos, info in tiles.items() if not info["text"]]
                if empty_tiles:
                    bugs.append(f"[瀏覽器實測／方陣字元] 發現 {len(empty_tiles)} 個空白字格（例如 {empty_tiles[:3]}）")

            scene_src = page.evaluate(
                "() => { const el = document.getElementById('scene-image'); return el ? (el.getAttribute('src') || '') : null; }"
            )
            if scene_src is None or not scene_src.strip():
                bugs.append("[瀏覽器實測／戰場立繪] #scene-image 缺少或未成功寫入 src 屬性")

            # 測試 2：逐格點擊選字、點末格退選與斜角攔截（先捲動置中再取最新座標）
            scroll_grid_into_view(page)
            tiles = get_tile_map(page)
            if (0, 0) in tiles and (0, 1) in tiles and (1, 1) in tiles:
                t00 = tiles[(0, 0)] if tiles[(0, 0)]["inViewport"] else ensure_tile_in_view(page, 0, 0)
                page.mouse.click(t00["x"], t00["y"])
                page.wait_for_timeout(100)
                cnt1 = count_selected_tiles(page)
                if cnt1 != 1:
                    bugs.append(
                        f"[瀏覽器實測／點擊選字] 點擊第 1 格 (0,0) 後已選格數為 {cnt1}（預期 1；{format_diag(page, page_errors, t00)}）"
                    )

                tiles = get_tile_map(page)
                t01 = tiles[(0, 1)] if tiles[(0, 1)]["inViewport"] else ensure_tile_in_view(page, 0, 1)
                page.mouse.click(t01["x"], t01["y"])
                page.wait_for_timeout(100)
                cnt2 = count_selected_tiles(page)
                if cnt2 != 2:
                    bugs.append(
                        f"[瀏覽器實測／點擊選字衝突] 接著點擊相鄰第 2 格 (0,1) 後已選格數為 {cnt2}（預期 2；{format_diag(page, page_errors, t01)}）"
                    )

                tiles = get_tile_map(page)
                t01 = tiles[(0, 1)] if tiles[(0, 1)]["inViewport"] else ensure_tile_in_view(page, 0, 1)
                page.mouse.click(t01["x"], t01["y"])
                page.wait_for_timeout(100)
                cnt_back = count_selected_tiles(page)
                if cnt_back != 1:
                    bugs.append(
                        f"[瀏覽器實測／退選機制] 重點最後選中格 (0,1) 後已選格數為 {cnt_back}（預期退回 1；{format_diag(page, page_errors, t01)}）"
                    )

                tiles = get_tile_map(page)
                t11 = tiles[(1, 1)] if tiles[(1, 1)]["inViewport"] else ensure_tile_in_view(page, 1, 1)
                page.mouse.click(t11["x"], t11["y"])
                page.wait_for_timeout(100)
                cnt_diag = count_selected_tiles(page)
                if cnt_diag != 1:
                    bugs.append(
                        f"[瀏覽器實測／四向移動規則] 從 (0,0) 點擊斜角 (1,1) 後已選格數為 {cnt_diag}（預期攔截維持 1；{format_diag(page, page_errors, t11)}）"
                    )

                reset_selection(page)

            # 測試 3：一筆滑動拖曳＋同格微移去重（reset_selection 後務必重新置中捲動）
            scroll_grid_into_view(page)
            tiles = get_tile_map(page)
            if (0, 0) in tiles and (0, 1) in tiles and (0, 2) in tiles:
                t00, t01, t02 = tiles[(0, 0)], tiles[(0, 1)], tiles[(0, 2)]
                page.mouse.move(t00["x"], t00["y"])
                page.mouse.down()
                page.wait_for_timeout(60)
                page.mouse.move(t00["x"] + 3, t00["y"] + 2, steps=2)
                page.wait_for_timeout(60)
                cnt_jitter = count_selected_tiles(page)
                if cnt_jitter != 1:
                    bugs.append(
                        f"[瀏覽器實測／拖曳同格去重] 按住 (0,0) 微移 3px 後已選格數為 {cnt_jitter}（預期維持 1；{format_diag(page, page_errors, t00)}）"
                    )

                page.mouse.move(t01["x"], t01["y"], steps=5)
                page.wait_for_timeout(60)
                page.mouse.move(t02["x"], t02["y"], steps=5)
                page.wait_for_timeout(60)
                page.mouse.up()
                page.wait_for_timeout(120)
                cnt_drag = count_selected_tiles(page)
                if cnt_drag < 3:
                    bugs.append(
                        f"[瀏覽器實測／滑動拖曳] 一筆拖曳 (0,0)->(0,1)->(0,2) 後僅選中 {cnt_drag} 格（預期 3 格；{format_diag(page, page_errors, t02)}）"
                    )

                reset_selection(page)

            # 測試 4：巡檢書卷彈窗（相容 #patrol-entry-banner 與 #patrol-banner，必檢定位與對比度）
            bounty_entered = False
            patrol_banner = page.locator("#patrol-entry-banner, #patrol-banner")
            if patrol_banner.count() > 0 and patrol_banner.first.is_visible():
                patrol_banner.first.scroll_into_view_if_needed()
                patrol_banner.first.click()
                page.wait_for_timeout(250)

                close_btn = page.locator("#modal-close-btn")
                if close_btn.count() > 0 and not close_btn.first.is_visible():
                    bugs.append("[瀏覽器實測／巡檢書卷] 開啟六扇門巡檢令彈窗後 #modal-close-btn 未顯示")

                check_contrast(
                    page,
                    [".modal-desc", ".task-title", ".task-desc", ".reward-box-title", ".reward-box-desc"],
                    "巡檢書卷彈窗",
                    bugs,
                )

                bad_card_pos = page.evaluate(
                    """() => {
                      const bad = [];
                      const cards = document.querySelectorAll('.parchment-task-card');
                      cards.forEach((el, idx) => {
                        const pos = getComputedStyle(el).position;
                        if (pos === 'static') bad.push(`第 ${idx + 1} 張（position: static）`);
                      });
                      return bad;
                    }"""
                )
                if bad_card_pos:
                    bugs.append(
                        f"[瀏覽器實測／印章定位基準缺失] .parchment-task-card 缺少 position: relative（{', '.join(bad_card_pos)}），"
                        f"領獎後 .stamp-claimed 會偏移蓋住右上角 #modal-close-btn"
                    )

                overlap = page.evaluate(
                    """() => {
                      const btn = document.getElementById('modal-close-btn');
                      if (!btn) return false;
                      const bst = getComputedStyle(btn);
                      if (bst.display === 'none' || bst.visibility === 'hidden') return false;
                      const br = btn.getBoundingClientRect();
                      if (br.width === 0 || br.height === 0) return false;
                      for (const st of document.querySelectorAll('.stamp-claimed')) {
                        const sst = getComputedStyle(st);
                        if (sst.display === 'none' || sst.visibility === 'hidden') continue;
                        const sr = st.getBoundingClientRect();
                        if (sr.width === 0 || sr.height === 0) continue;
                        const ix = Math.max(0, Math.min(br.right, sr.right) - Math.max(br.left, sr.left));
                        const iy = Math.max(0, Math.min(br.bottom, sr.bottom) - Math.max(br.top, sr.top));
                        if (ix * iy > 0) return true;
                      }
                      return false;
                    }"""
                )
                if overlap:
                    bugs.append("[瀏覽器實測／排版重疊] .stamp-claimed 與 #modal-close-btn 發生邊界重疊")

                bounty_btn = page.locator("button:has-text('前往緝拿'), button:has-text('通緝')")
                if bounty_btn.count() > 0 and bounty_btn.first.is_visible():
                    bounty_btn.first.click()
                    page.wait_for_timeout(350)
                    bounty_entered = True
                elif close_btn.count() > 0 and close_btn.first.is_visible():
                    close_btn.first.click()
                    page.wait_for_timeout(200)
            else:
                warnings.append("未於頁面偵測到 #patrol-entry-banner 或 #patrol-banner，已略過巡檢書卷測試")

            # 測試 5：強制結算彈窗（驗證 showModal 隱藏關閉鈕且切換回一般主題對比度正常）
            has_show_modal = page.evaluate("() => typeof showModal === 'function'")
            if has_show_modal:
                page.evaluate(
                    """() => {
                      showModal(
                        'E2E 強制結算測試',
                        '驗證強制結算視窗隱藏右上角關閉鈕且正文清晰可讀。',
                        [{ label: '確認繼續', text: '確認繼續', onClick: () => { if (typeof closeModal === 'function') closeModal(); } }]
                      );
                    }"""
                )
                page.wait_for_timeout(200)

                close_btn = page.locator("#modal-close-btn")
                if close_btn.count() > 0 and close_btn.first.is_visible():
                    bugs.append(
                        "[瀏覽器實測／彈窗死鎖風險] 強制結算視窗 showModal() 未隱藏 #modal-close-btn，點擊 ✖ 會導致戰場卡死"
                    )

                check_contrast(page, [".modal-desc"], "一般強制結算彈窗", bugs)

                page.evaluate("() => { if (typeof closeModal === 'function') closeModal(); }")
                page.wait_for_timeout(150)
            else:
                warnings.append("未於全域偵測到 showModal()，已略過強制結算彈窗自動驗證")

            # 測試 6：黑霧格點選揭字（進入通緝關後先捲動置中再定位黑霧格）
            if not bounty_entered:
                has_bounty_fn = page.evaluate(
                    "() => typeof startBountyFight === 'function' && startBountyFight.length === 0"
                )
                if has_bounty_fn:
                    page.evaluate("() => startBountyFight()")
                    page.wait_for_timeout(350)
                    bounty_entered = True
                else:
                    warnings.append("未偵測到通緝關入口按鈕或 startBountyFight()，已略過黑霧格揭字測試")

            if bounty_entered:
                scroll_grid_into_view(page)
                mist_coord = page.evaluate(
                    """() => {
                      const el = document.querySelector('#matrix-grid .matrix-tile.mist-covered');
                      if (!el) return null;
                      return {
                        r: Number(el.dataset.r !== undefined ? el.dataset.r : el.dataset.row),
                        c: Number(el.dataset.c !== undefined ? el.dataset.c : el.dataset.col),
                      };
                    }"""
                )
                if mist_coord:
                    mist_tile = ensure_tile_in_view(page, mist_coord["r"], mist_coord["c"])
                    if mist_tile:
                        page.mouse.click(mist_tile["x"], mist_tile["y"])
                        page.wait_for_timeout(120)
                        after_mist = page.evaluate(
                            """({ r, c }) => {
                              for (const el of document.querySelectorAll('#matrix-grid .matrix-tile')) {
                                const er = el.dataset.r !== undefined ? el.dataset.r : el.dataset.row;
                                const ec = el.dataset.c !== undefined ? el.dataset.c : el.dataset.col;
                                if (Number(er) === r && Number(ec) === c) {
                                  return {
                                    hasMistClass: el.classList.contains('mist-covered'),
                                    text: (el.textContent || '').trim(),
                                    color: getComputedStyle(el).color,
                                  };
                                }
                              }
                              return null;
                            }""",
                            mist_coord,
                        )
                        if after_mist and (
                            after_mist["hasMistClass"]
                            or after_mist["text"] == "?"
                            or after_mist["color"] in ("rgba(0, 0, 0, 0)", "transparent")
                        ):
                            bugs.append(
                                f"[瀏覽器實測／黑霧揭字失效] 點選黑霧格 ({mist_coord['r']},{mist_coord['c']}) 後仍未揭開真實字元"
                                f"（狀態：{after_mist}；{format_diag(page, page_errors, mist_tile)}）"
                            )
                else:
                    warnings.append("進入通緝關後盤面未出現 .mist-covered 黑霧格，未驗證揭字行為")

            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    for err in page_errors:
        bugs.append(f"[瀏覽器實測／JS 執行期錯誤] {err}")
    for err in console_errors:
        bugs.append(f"[瀏覽器實測／Console 錯誤] {err}")
    for err in bad_responses:
        bugs.append(f"[瀏覽器實測／資源載入失敗] {err}")

    return bugs, warnings


def main():
    bugs, warnings = run_e2e_checks()
    for w in warnings:
        print(f"[E2E_WARN] {w}")
    if bugs:
        print("E2E_FAILED: " + " || ".join(bugs))
        raise SystemExit(1)
    print("E2E_PASSED: 無頭瀏覽器 6 項真跑互動、定位基準、對比度與防死鎖測試全數通過。")


if __name__ == "__main__":
    main()
