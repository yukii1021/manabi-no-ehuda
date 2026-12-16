#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""学びの絵札 — ひととおり遊べるかを自動で確かめる E2E テスト。

使い方:
  cd <repo>
  python3 -m http.server 8811 --bind 127.0.0.1 &
  pip install playwright        # 初回のみ
  python3 tools/e2e_test.py     # CHROME_PATH で Chrome のパスを指定可（既定: /usr/bin/google-chrome）

通る内容: 預金 → 第1階の踏破 → 報酬で絵札獲得 → 絵札の修行（レベルアップ）→ デッキ編成 →
召喚（1回・10連のSR確定）→ まちがえて復習 → 復習ダンジョンでひびを消す → 日替わりダンジョン →
スマホ幅での表示崩れチェック。docs/screenshots/ に画面写真を保存する。
"""
import json, os, sys, time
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
    return pg.evaluate("JSON.parse(localStorage.getItem('manabi-ehuda-v1'))")


def shot(pg, name):
    pg.wait_for_timeout(450)  # アニメーションが終わってから撮る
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
        pg.wait_for_selector(".hero")
        assert pg.locator(".cards-grid .ehuda").count() == 15
        shot(pg, "01-home.png")
        results.append("ホーム表示 OK（絵札15枚が並ぶ）")

        # 学習預金
        pg.click('[data-action="tab"][data-tab="deposit"]'); pg.wait_for_selector(".plan-list")
        shot(pg, "02-deposit-plans.png")
        pg.click('.plan [data-action="open-collateral"]'); pg.wait_for_selector(".sheet")
        pg.click('[data-action="select-collateral"][data-id="math-n"]')
        pg.wait_for_selector(".collateral-grid .ehuda.is-selected")
        pg.click('[data-action="confirm-deposit"]'); pg.wait_for_selector(".deposit-panel")
        st = state(pg)
        assert st["coins"] == 200 and st["deposit"]["amount"] == 100 and st["deposit"]["collateral"] == "math-n"
        shot(pg, "03-deposit-active.png")
        results.append("預金 OK（100コイン預け、担保に数学の札を選択）")

        # 第1階
        pg.click('[data-action="tab"][data-tab="dungeon"]'); pg.wait_for_selector(".floor-list")
        shot(pg, "04-dungeon.png")
        pg.click('[data-action="start-floor"][data-floor="1"]'); pg.wait_for_selector(".battle")
        shot(pg, "05-battle.png")
        pg.locator(".hand .ehuda").first.click(); pg.wait_for_selector(".qtext")
        shot(pg, "06-question.png")
        answer(pg, True)
        shot(pg, "07-feedback.png")
        pg.click('[data-action="continue-question"]')
        play_until_result(pg)
        pg.wait_for_selector(".result")
        shot(pg, "08-victory.png")
        st = state(pg)
        assert st["unlockedFloor"] == 2 and "en-r" in st["owned"]
        if st["deposit"]:
            assert st["deposit"]["progress"] >= 8 and st["deposit"]["returned"] >= 80
            dep_note = f'{st["deposit"]["progress"]}/10問まで返戻'
        else:
            assert st["depositHistory"] and st["depositHistory"][0]["status"] == "complete"
            dep_note = "10問ぶん全額返還（達成）"
        results.append(f"第1階踏破 OK（初踏破で絵札『綴りの騎士』獲得・預金 {dep_note}）")

        # 絵札の修行（2回正解で Lv.2）
        pg.click('[data-action="go-cards"]'); pg.wait_for_selector(".hero")
        pg.click('.cards-grid [data-action="open-card"][data-id="en-r"]'); pg.wait_for_selector(".card-detail")
        shot(pg, "09-card-detail.png")
        for _ in range(2):
            pg.click('[data-action="train"]'); pg.wait_for_selector(".qtext")
            answer(pg, True); pg.click('[data-action="continue-question"]'); pg.wait_for_selector(".card-detail")
        st = state(pg)
        assert st["owned"]["en-r"]["level"] == 2
        results.append("修行 OK（正解2回で『綴りの騎士』が Lv.2 にレベルアップ）")
        pg.click('.sheet [data-action="close-modal"]'); pg.wait_for_selector(".hero")

        # デッキ編成
        pg.click('[data-action="open-deck"]'); pg.wait_for_selector(".deck-grid")
        shot(pg, "11-deck.png")
        pg.click('.deck-grid [data-action="deck-toggle"][data-id="en-r"]')
        assert "en-r" in state(pg)["deck"]
        pg.click('.sheet .icon-btn[data-action="close-modal"]'); pg.wait_for_selector(".hero")
        results.append("デッキ編成 OK（4枚目に『綴りの騎士』を追加）")

        # 召喚（10連・SR以上1枚確定を確認）
        pg.evaluate("(() => { const s = JSON.parse(localStorage.getItem('manabi-ehuda-v1')); s.stones = 100; localStorage.setItem('manabi-ehuda-v1', JSON.stringify(s)); })()")
        pg.reload(wait_until="networkidle"); pg.wait_for_selector(".hero")
        pg.click('[data-action="tab"][data-tab="gacha"]'); pg.wait_for_selector(".gacha-panel")
        pg.click('[data-action="pull"][data-n="10"]'); pg.wait_for_selector(".gacha-result-grid")
        assert pg.locator(".gacha-result-grid .ehuda--sr").count() >= 1
        assert state(pg)["stones"] == 10
        shot(pg, "10-gacha-result.png")
        pg.click('.sheet [data-action="close-modal"]')
        results.append("召喚 OK（10連でSR以上1枚・石90消費）")

        # わざと間違える → ひび → 復習で消す
        pg.click('[data-action="tab"][data-tab="dungeon"]'); pg.wait_for_selector(".floor-list")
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
        pg.click('[data-action="tab"][data-tab="cards"]'); pg.wait_for_selector(".hero")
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
        mp.goto(BASE_URL, wait_until="networkidle"); mp.wait_for_selector(".hero")
        shot(mp, "12-mobile-home.png")
        assert not mp.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        mp.click('[data-action="tab"][data-tab="dungeon"]'); mp.wait_for_selector(".floor-list")
        mp.click('[data-action="start-floor"][data-floor="2"]'); mp.wait_for_selector(".battle")
        shot(mp, "13-mobile-battle.png")
        mp.locator(".hand .ehuda").first.click(); mp.wait_for_selector(".qtext")
        assert not mp.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        shot(mp, "14-mobile-question.png")
        results.append("スマホ幅（390px）OK（横スクロールなし・バトル/問題の表示確認）")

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
