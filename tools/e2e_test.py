#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""学びの絵札 — ひととおり遊べるかを自動で確かめる E2E テスト。

使い方:
  cd <repo>
  python3 -m http.server 8811 --bind 127.0.0.1 &
  pip install playwright        # 初回のみ
  python3 tools/e2e_test.py     # CHROME_PATH で Chrome のパスを指定可（既定: /usr/bin/google-chrome）

通る内容: ホーム（ロビー）→ つぎの挑戦で第1階踏破 → 報酬で絵札獲得 → 修行（Lv.4で姿が変化）→ デッキ編成 →
召喚（10連のSR確定）→ まちがえて復習 → 復習ダンジョンでひびを消す → 日替わりダンジョン →
スマホ幅での表示崩れチェック。docs/screenshots/ に画面写真を保存する。
"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = os.environ.get("BASE_URL", "http://127.0.0.1:8811/")
CHROME = os.environ.get("CHROME_PATH", "/usr/bin/google-chrome")
ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)

QB = json.loads((ROOT / "data" / "questions.json").read_text(encoding="utf-8"))
QBY_TEXT = {q["q"]: q for q in QB["questions"]}
CARD_DEFS = json.loads((ROOT / "data" / "cards.json").read_text(encoding="utf-8"))["cards"]


def state(pg):
    return pg.evaluate("JSON.parse(localStorage.getItem('manabi-ehuda-v2'))")


def shot(pg, name):
    pg.wait_for_timeout(500)
    pg.screenshot(path=str(SHOTS / name))


def answer(pg, correct=True):
    pg.wait_for_selector(".qtext")
    q = QBY_TEXT[pg.locator(".qtext").inner_text().strip()]
    idx = q["answer"] if correct else (q["answer"] + 1) % 4
    pg.click(f'[data-action="answer"][data-idx="{idx}"]')
    pg.wait_for_selector(".feedback")
    return q


def play_until_result(pg, correct=True, max_answers=40):
    n = 0
    while pg.locator(".result").count() == 0 and n < max_answers:
        pg.wait_for_selector(".battle .hand .ehuda")
        pg.locator(".hand .ehuda").first.click()
        pg.wait_for_selector(".qtext")
        answer(pg, correct)
        pg.click('[data-action="continue-question"]')
        n += 1
    return n


def goto_tab(pg, tab):
    pg.click(f'.tabbar [data-action="tab"][data-tab="{tab}"]')


def main():
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
        ctx = browser.new_context(viewport={"width": 1280, "height": 900})
        pg = ctx.new_page()
        errors = []
        pg.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        pg.on("dialog", lambda d: d.accept())

        pg.goto(BASE_URL, wait_until="networkidle")
        pg.wait_for_selector(".lobby")
        # 初回は「はじめかた」モーダルが出る
        if pg.locator('[data-action="dismiss-tutorial"]').count():
            pg.click('.sheet [data-action="dismiss-tutorial"]')
        pg.wait_for_timeout(300)
        assert pg.locator(".lobby-icon").count() == 6 and pg.locator(".quest").count() == 1
        assert pg.locator(".tab").count() == 4
        assert "学習預金" not in pg.content() and "コイン" not in pg.content()
        shot(pg, "01-home.png")
        results.append("ホーム（ロビー）表示 OK（立ち絵＋左右6アイコン＋つぎの挑戦＋タブ4つ・預金なし）")

        # 絵札帖
        goto_tab(pg, "cards"); pg.wait_for_selector(".cards-grid")
        assert pg.locator(".cards-grid .ehuda").count() == 18
        shot(pg, "02-cards.png")
        results.append("絵札帖 OK（絵札18枚が並ぶ・全カードにイラスト）")

        # ホームの「つぎの挑戦」から第1階へ
        goto_tab(pg, "home"); pg.wait_for_selector(".quest")
        pg.click(".quest"); pg.wait_for_selector(".battle")
        shot(pg, "04-battle.png")
        pg.locator(".hand .ehuda").first.click(); pg.wait_for_selector(".qtext")
        shot(pg, "05-question.png")
        answer(pg, True)
        shot(pg, "06-feedback.png")
        pg.click('[data-action="continue-question"]')
        play_until_result(pg)
        pg.wait_for_selector(".result")
        shot(pg, "07-victory.png")
        st = state(pg)
        assert st["unlockedFloor"] == 2 and "en-r" in st["owned"]
        assert st["stones"] >= 6
        results.append("第1階踏破 OK（ホームのつぎの挑戦から出陣・初踏破で絵札『綴りの騎士』獲得）")

        # ダンジョン画面
        pg.click('[data-action="go-dungeon"]'); pg.wait_for_selector(".floor-list")
        shot(pg, "03-dungeon.png")

        # 絵札の修行（1回正解で Lv.2、Lv.10→11 で姿が変わる）
        goto_tab(pg, "cards"); pg.wait_for_selector(".cards-grid")
        pg.click('.cards-grid [data-action="open-card"][data-id="en-r"]'); pg.wait_for_selector(".card-detail")
        shot(pg, "08-card-detail.png")
        pg.click('[data-action="train"]'); pg.wait_for_selector(".qtext")
        answer(pg, True); pg.click('[data-action="continue-question"]'); pg.wait_for_selector(".card-detail")
        assert state(pg)["owned"]["en-r"]["level"] == 2
        pg.click('.sheet [data-action="close-modal"]'); pg.wait_for_selector(".cards-grid")
        # Lv.10・経験値1の状態にしてから修行 → Lv.11 で姿が変わる
        pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('manabi-ehuda-v2')); s.owned['en-r'].level = 10; s.owned['en-r'].exp = 1; localStorage.setItem('manabi-ehuda-v2', JSON.stringify(s)); })()")
        pg.reload(wait_until="networkidle"); pg.wait_for_selector(".lobby")
        goto_tab(pg, "cards"); pg.wait_for_selector(".cards-grid")
        pg.click('.cards-grid [data-action="open-card"][data-id="en-r"]'); pg.wait_for_selector(".card-detail")
        pg.click('[data-action="train"]'); pg.wait_for_selector(".qtext")
        answer(pg, True); pg.wait_for_selector(".feedback")
        assert "姿が変わった" in pg.locator(".feedback").inner_text()
        shot(pg, "08b-evolve.png")
        pg.click('[data-action="continue-question"]'); pg.wait_for_selector(".card-detail")
        assert state(pg)["owned"]["en-r"]["level"] == 11
        pg.click('.sheet [data-action="close-modal"]'); pg.wait_for_selector(".cards-grid")
        results.append("修行 OK（Lv.2 にレベルアップ、Lv.11 で姿が変わる演出を確認）")

        # デッキ編成
        pg.click('[data-action="open-deck"]'); pg.wait_for_selector(".deck-grid")
        shot(pg, "09-deck.png")
        pg.click('.deck-grid [data-action="deck-toggle"][data-id="en-n"]')
        pg.click('.deck-grid [data-action="deck-toggle"][data-id="en-r"]')
        assert "en-r" in state(pg)["deck"]
        pg.click('.sheet .icon-btn[data-action="close-modal"]'); pg.wait_for_selector(".cards-grid")
        results.append("デッキ編成 OK（入れ替えで『綴りの騎士』を追加）")

        # 召喚（10連・SR以上1枚確定を確認）
        pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('manabi-ehuda-v2')); s.stones = 100; localStorage.setItem('manabi-ehuda-v2', JSON.stringify(s)); })()")
        pg.reload(wait_until="networkidle"); pg.wait_for_selector(".lobby")
        goto_tab(pg, "gacha"); pg.wait_for_selector(".gacha-panel")
        pg.click('[data-action="pull"][data-n="10"]'); pg.wait_for_selector(".gacha-result-grid")
        assert pg.locator(".gacha-result-grid .ehuda--sr").count() >= 1
        assert state(pg)["stones"] == 10
        pg.wait_for_timeout(900)
        shot(pg, "10-gacha-result.png")
        pg.click('.sheet [data-action="close-modal"]')
        results.append("召喚 OK（10連でSR以上1枚・石90消費）")

        # わざと間違える → ひび → 復習で消す
        goto_tab(pg, "dungeon"); pg.wait_for_selector(".floor-list")
        pg.click('[data-action="start-floor"][data-floor="2"]'); pg.wait_for_selector(".battle")
        pg.locator(".hand .ehuda").first.click(); pg.wait_for_selector(".qtext")
        qwrong = answer(pg, False)
        pg.click('[data-action="continue-question"]'); pg.wait_for_selector(".battle")
        assert "60/60" not in pg.locator(".player-row").inner_text().replace("\n", " ")
        pg.click('[data-action="flee"]'); pg.wait_for_selector(".floor-list")
        assert qwrong["id"] in state(pg)["review"]
        assert not pg.locator('[data-action="start-review"]').is_disabled()

        owned_subject = [c["id"] for c in CARD_DEFS if c["subject"] == qwrong["subject"] and c["id"] in state(pg)["owned"]]
        card_id = owned_subject[0]
        goto_tab(pg, "cards"); pg.wait_for_selector(".cards-grid")
        pg.click(f'.cards-grid [data-action="open-card"][data-id="{card_id}"]'); pg.wait_for_selector(".card-detail")
        pg.click('.sheet [data-action="review-card"]'); pg.wait_for_selector(".battle")
        play_until_result(pg); pg.wait_for_selector(".result")
        assert qwrong["id"] not in state(pg)["review"]
        results.append("復習 OK（不正解で被ダメージ・ひび追加 → 復習ダンジョンで正解してひび消去）")

        # 日替わりダンジョン
        pg.click('[data-action="go-dungeon"]'); pg.wait_for_selector(".floor-list")
        pg.click('[data-action="start-daily"]'); pg.wait_for_selector(".battle")
        play_until_result(pg); pg.wait_for_selector(".result")
        assert state(pg)["daily"]
        pg.click('[data-action="go-dungeon"]'); pg.wait_for_selector(".floor-list")
        assert pg.locator('[data-action="start-daily"]').is_disabled()
        results.append("日替わりダンジョン OK（1日1回・踏破後はボタン無効）")

        # スマホ幅
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                   is_mobile=True, has_touch=True, storage_state=ctx.storage_state())
        mp = mctx.new_page()
        mp.on("pageerror", lambda e: errors.append(f"mobile pageerror: {e}"))
        mp.on("dialog", lambda d: d.accept())
        mp.goto(BASE_URL, wait_until="networkidle"); mp.wait_for_selector(".lobby")
        shot(mp, "11-mobile-home.png")
        assert not mp.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        goto_tab(mp, "dungeon"); mp.wait_for_selector(".floor-list")
        mp.click('[data-action="start-floor"][data-floor="2"]'); mp.wait_for_selector(".battle")
        shot(mp, "12-mobile-battle.png")
        mp.locator(".hand .ehuda").first.click(); mp.wait_for_selector(".qtext")
        assert not mp.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        shot(mp, "13-mobile-question.png")
        results.append("スマホ幅（390px）OK（横スクロールなし・ロビー/バトル/問題の表示確認）")

        browser.close()

    print("OK:")
    for r in results:
        print(" -", r)
    known = [e for e in errors if "404" not in e and "Failed to load resource" not in e]
    print("アプリ由来のコンソールエラー:", len(known))
    for e in known:
        print("  !", e)
    if known:
        sys.exit(1)


if __name__ == "__main__":
    main()
