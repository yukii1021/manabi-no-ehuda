# 学びの絵札 ～知識のダンジョン～

**公開ページ： https://yukii1021.github.io/manabi-no-ehuda/**

問題を解いた「絵札」で敵を倒し、階を下って絵札を集める、勉強×カードバトルのダンジョンRPGです。
HTML / CSS / JavaScript だけで動く静的サイト（ビルド不要）。GitHub Pages にそのまま置けます。

- 手札の絵札を使うには、その絵札の教科の問題に正解する必要があります（正解＝攻撃、不正解＝被ダメージ）
- 正解でたまる知識の石で絵札を召喚（ガチャ）し、修行で育て、デッキを組んで次の階へ
- 絵札は最大 **Lv.60**。10レベルごとに姿の段階が上がり（Lv.1 / 11 / 21 / 31 / 41 / 51 の6段階）、出題の難易度も6段階で上がっていきます
- 問題は大学入試共通テストレベル（**国語・英語・数学・地理・理科（物理・化学のみ）・情報I** の6教科×24問＝144問）。国語と英語には単語・語彙問題を収録
- まちがえた問題は教科の札に「ひび」として残り、復習で正解すると消えて札が育ちます

## 遊び方（ひとつのループ）

1. **ホーム（絵札師の部屋）** — 中央の絵札師の立ち絵のまわりに、各コンテンツへのアイコンが並びます。右の「つぎの挑戦」で次の階へ、左右のアイコンから「ダンジョン／復習／日替わり／絵札帖／デッキ／召喚」へすぐ飛べます
2. **ダンジョン** — 階ごとに ザコ2体＋ボス の3部屋。手札から絵札をタップすると、その札の教科の問題が出る
3. **問題に答える** — 正解すると絵札が攻撃（連続正解・教科一致・図鑑コンプ・会心でダメージアップ）。間違えると敵の攻撃を受ける
4. **報酬** — 階を踏破すると知識の石と、初踏破なら新しい絵札。正解するたびに知識の石が1個たまる
5. **育てる・集める** — 絵札をタップして「修行」（その教科の正解で経験値→レベルアップ。10レベルごとに姿が変化）、「召喚」で新しい札、デッキ編成で4枚まで
6. **つぎの階へ** — 踏破すると次の階が開放。間違えた問題は「復習ダンジョン」でひびを消せる

### 絵札（カード）

- 18枚：6教科（国語・英語・数学・地理・理科・情報I）× N / R / SR の3枚ずつ（すべてにイラストあり）
- 絵札をタップすると「デッキに入れる」「修行する」「復習ダンジョンへ」ができます（絵札がメニュー）
- **修行**：その札の教科の問題に正解すると経験値 +1。必要経験値はレベル帯ごとに 1→2→3→4→5→6（Lv.1〜10 は1、Lv.11〜20 は2…）。攻撃力は1レベルごとに +6%
- **出題難易度**：絵札のレベルで難易度が決まります。Lv.1〜10 が難易度1、Lv.11〜20 が難易度2、…、Lv.51〜60 が難易度6。レベルを上げるほど難しい問題が出ます
- **姿の変化**：最大 Lv.60。`data/cards.json` の `evolveLevels`（今は 1 / 11 / 21 / 31 / 41 / 51 の6段階）で段階が上がり、カードの枠・光り方とイラストが変わります。段階ごとの画像を `assets/cards/` に置けば画像も差し替わります
- **会心**：N 0% / R 8% / SR 18% でダメージ2倍
- **図鑑コンプ**：同じ教科の3枚を所持していると、その教科の絵札の攻撃 +10%
- **ひび**：間違えた問題は教科の絵札に表示され、その教科の復習ダンジョンに挑めます。正解するとひびが消えて札の経験値が +1
- 同じ絵札を召喚で引くとレベルアップ（最大 Lv.60、最大後はお守り石 +5）
- 未所持の絵札は「英語の札」のような手がかりだけ見えます（イラストがある場合はシルエット表示）

### ダンジョン

- 第1〜6階（それぞれ 英語 / 数学 / 地理 / 理科 / 情報I / 国語 が得意教科）。同じ教科の絵札はダメージ +30%
- 第6階の先は「知識の塔」（階が上がるほど敵の HP・攻撃力・報酬もアップ）
- **日替わりダンジョン**：1日1回、報酬多め
- **復習ダンジョン**：間違えた問題だけ出題。敵の HP はひびの数に応じて決まり、正解するとひびが消える

## 画面写真

| ホーム（絵札師の部屋） | 絵札帖 | ダンジョン |
|---|---|---|
| ![home](docs/screenshots/01-home.png) | ![cards](docs/screenshots/02-cards.png) | ![dungeon](docs/screenshots/03-dungeon.png) |

| バトル | 問題 | 正解のフィードバック |
|---|---|---|
| ![battle](docs/screenshots/04-battle.png) | ![question](docs/screenshots/05-question.png) | ![feedback](docs/screenshots/06-feedback.png) |

| 踏破報酬 | 絵札の詳細 | 姿の変化（Lv.11） |
|---|---|---|
| ![victory](docs/screenshots/07-victory.png) | ![card](docs/screenshots/08-card-detail.png) | ![evolve](docs/screenshots/08b-evolve.png) |

| デッキ編成 | 召喚結果 | スマホ: ホーム |
|---|---|---|
| ![deck](docs/screenshots/09-deck.png) | ![gacha](docs/screenshots/10-gacha-result.png) | ![mobile home](docs/screenshots/11-mobile-home.png) |

| スマホ: バトル | スマホ: 問題 |
|---|---|
| ![mobile battle](docs/screenshots/12-mobile-battle.png) | ![mobile question](docs/screenshots/13-mobile-question.png) |

## 動かし方

### GitHub Pages で公開する

1. このリポジトリの **Settings → Pages** を開く
2. Source を「Deploy from a branch」、Branch を `main` / `/ (root)` にして Save
3. `https://<ユーザー名>.github.io/<リポジトリ名>/` で公開されます（ビルドなしでそのまま動きます）

### ローカルで動かす

`fetch` で JSON を読むため、`index.html` を直接ダブルクリックするのではなく HTTP サーバー経由で開きます。

```bash
python3 -m http.server 8000
# ブラウザで http://localhost:8000/ を開く
```

サーバーなしで開きたい場合は、1ファイル版を作れます（オフラインで動く単体 HTML）。

```bash
node tools/bundle.mjs   # dist/manabi-ehuda-standalone.html ができる
```

## イラストの差し替え

ホームの背景・絵札師の立ち絵・ロビーのアイコン・敵モンスター・絵札18枚のイラストは、すべて生成した画像を同梱しています（`assets/` 以下）。
自分好みの画像に差し替えたいときは、画像を置いて manifest を作り直すだけで表示が切り替わります。

### 絵札のイラスト — `assets/cards/`（1キャラにつき最大6段階）

ファイル名の決まり（拡張子は png / jpg / jpeg / webp のどれでもOK）：

- 1段階だけ: `en-n.jpg`（現在は全18枚これ）
- 姿の段階ごとに複数: `en-n-1.jpg`（Lv.1〜10） / `en-n-2.jpg`（Lv.11〜20） / … / `en-n-6.jpg`（Lv.51〜60）

全キャラの6段階を揃えると **18枚 × 6段階 = 108枚** です。いまは各キャラ1枚なので、1〜6段階すべてで同じ画像に枠と光の演出（段階ごとに変化）が付きます。

置いたら manifest を作り直します（ファイル名から自動で対応づけます）。

```bash
node tools/import_images.mjs   # assets/cards/manifest.json を作成/更新
node tools/bundle.mjs          # 1ファイル版にも画像を埋め込む
```

画像を自分で manifest に書く場合は `assets/cards/manifest.json` を直接編集してもOKです：

```json
{
  "en-n": ["en-n-1.jpg", "en-n-2.jpg", "en-n-3.jpg", "en-n-4.jpg", "en-n-5.jpg", "en-n-6.jpg"],
  "en-r": "en-r.jpg"
}
```

| 絵札ID | 教科 | レア | 名前 |
|---|---|---|---|
| `en-n` / `en-r` / `en-sr` | 英語 | N / R / SR | ことばの見習い / 綴りの騎士 / 万語の魔導師 |
| `math-n` / `math-r` / `math-sr` | 数学 | N / R / SR | 数の見習い / 計算の騎士 / 幾何の魔導師 |
| `geo-n` / `geo-r` / `geo-sr` | 地理 | N / R / SR | 地図の見習い / 大陸の騎士 / 世界の魔導師 |
| `ja-n` / `ja-r` / `ja-sr` | 国語 | N / R / SR | ことの葉の見習い / 語彙の騎士 / 万葉の魔導師 |
| `sci-n` / `sci-r` / `sci-sr` | 理科 | N / R / SR | 観察の見習い / 実験の騎士 / 法則の解き手 |
| `it-n` / `it-r` / `it-sr` | 情報I | N / R / SR | コードの見習い / 論理の騎士 / 情報の魔導師 |

おすすめ仕様：**縦長（5:7 くらい、例 600×840px 以上）**。カード全面に敷き詰めて表示し、下側は名前用に暗くグラデーションがかかります（顔は上寄りに描くと映えます）。
段階の切り替えレベルは `data/cards.json` の `evolveLevels` で変えられます（今は `[1, 11, 21, 31, 41, 51]` の6段階）。

### ホームの絵札師の女の子 — `assets/character/`

- `girl-normal.png`（ふつう・必須）
- `girl-happy.png`（うれしいとき・任意）
- `girl-sad.png`（がっかりしたとき・任意）

`node tools/import_images.mjs` を実行すると `assets/character/manifest.json` が作られます。
おすすめ仕様：**背景が透明なPNG**、縦長（3:4くらい）、幅800px以上、全身または膝上。ホームでは中央に大きく立ちます。
セリフの吹き出しは、ひびの数・知識の石の数・次の階が開いているかで自動で変わります。

### ホームの背景 — `assets/home/`

`assets/home/bg.jpg`（または png / webp）を置くと、ホームとバトル画面の背景に使われます（無い場合は夜空と灯りのグラデーション）。`node tools/import_images.mjs` で manifest が作られます。

### ロビー・タブのアイコンと敵モンスター — `assets/icons/`

- `dungeon` / `review` / `daily` / `cards` / `deck` / `summon` … ロビーの6アイコンとタブの絵柄
- `monster-goblin` / `monster-slime` / `monster-ghost` / `monster-dragon` / `monster-mage` / `monster-boss` … バトル画面の敵の絵
- `assets/icons/manifest.json` で対応づけ（`node tools/import_images.mjs` は絵札・キャラ・背景のみ更新するので、アイコンは manifest を直接編集）

画像を置いたら、1ファイル版も作り直してから commit・push します。

```bash
node tools/import_images.mjs && node tools/bundle.mjs && git add -A && git commit -m "絵札のイラストを追加" && git push
```

## データの差し替え方

データは `data/` の3つの JSON に分かれています。アプリのコードを触らずに問題や絵札を差し替えられます。

### `data/questions.json` — 問題

大学入試共通テストレベルの4択問題です（国語・英語・数学・地理・理科（物理・化学）・情報I の6教科×24問＝144問、各教科とも難易度1〜6が4問ずつ）。

```json
{
  "subjects": [
    { "id": "japanese", "name": "国語", "short": "国" },
    { "id": "english", "name": "英語", "short": "英" },
    { "id": "math", "name": "数学", "short": "数" },
    { "id": "geography", "name": "地理", "short": "地" },
    { "id": "science", "name": "理科", "short": "理" },
    { "id": "it", "name": "情報I", "short": "情" }
  ],
  "questions": [
    {
      "id": "english-01",
      "subject": "english",
      "difficulty": 1,
      "q": "「borrow」の意味は？",
      "choices": ["借りる", "貸す", "買う", "置く"],
      "answer": 0,
      "explain": "borrow＝（無料で）借りる。lend は貸す。"
    }
  ]
}
```

- `answer` は `choices` の正解の位置（0始まり）
- `id` は問題ごとに一意。復習や正答率の記録は `id` で保存されます
- `difficulty` は 1〜6。絵札のレベル帯に対応します（1＝Lv.1〜10、2＝Lv.11〜20、…、6＝Lv.51〜60）。レベル帯に問題が無い場合は近い難易度から選ばれます
- 科目を増やすには `subjects` に追加し、`cards.json` にその `subject` の絵札、`css/style.css` に配色 `--sub`（`.sub-<id>`）を追加します

### `data/cards.json` — 絵札

```json
{
  "rarities": { "N": { "name": "N", "crit": 0.0, "label": "常" }, "...": {} },
  "maxLevel": 60,
  "levelPowerStep": 0.06,
  "evolveLevels": [1, 11, 21, 31, 41, 51],
  "cards": [
    {
      "id": "en-r",
      "name": "綴りの騎士",
      "subject": "english",
      "rarity": "R",
      "glyph": "綴",
      "power": 16,
      "flavor": "正しい綴りだけが刃になる。",
      "hint": "英語の札"
    }
  ]
}
```

- `glyph` は画像を置かないときに札の中央に描かれる一文字、`power` が基本攻撃力
- `evolveLevels` は姿の段階が切り替わるレベル（画像を置く場合は最大この数＝6枚まで対応）
- `hint` は未所持のときに表示される名前（`英語の札` など）
- 召喚の排出率は `data/game.json` の `gacha.rates`、会心率は `cards.json` の `rarities.<N|R|SR>.crit`

### `data/game.json` — ゲーム全体の設定

- `player`: 自分の最大HP・手札枚数・部屋クリア時の回復量・連続正解ボーナス・教科一致ボーナス・図鑑コンプボーナス
- `start`: 初期の絵札・初期デッキ・デッキ最大枚数
- `gacha`: 召喚コスト・排出率・最大レベル時の変換石
- `floors`: 第1〜6階の敵（名前・一文字・HP・攻撃力）と報酬（知識の石）、初踏破で手に入る絵札
- `tower` / `daily` / `review`: 知識の塔の成長式、日替わり・復習ダンジョンの設定

問題の元データは `tools/build_data.py`（Python のリスト）にあり、`python3 tools/build_data.py` で `data/questions.json` を作り直せます（JSON を直接編集してもOK。`cards.json` と `game.json` は直接編集します）。

## ファイル構成

```
index.html                  画面の枠
css/style.css               見た目（ロビー・絵札・バトル・モーダル・スマホ対応）
js/app.js                   ゲームのロジックと画面描画（バニラJS、依存なし）
data/questions.json         問題 144問（共通テストレベル・6教科×24問、難易度1〜6）
data/cards.json             絵札 18枚（6教科×3枚）＋最大Lv.60・6段階の姿
data/game.json              ダンジョン・召喚などの設定
assets/favicon.svg          サイトのアイコン
assets/cards/               絵札18枚のイラスト（manifest.json で対応づけ）
assets/character/           ホームの絵札師の立ち絵（normal / happy / sad）
assets/home/                ホームとバトルの背景画像
assets/icons/               ロビー・タブのアイコンと敵モンスター画像
docs/screenshots/           動作確認の画面写真
tools/build_data.py         サンプルデータの生成スクリプト
tools/import_images.mjs     assets の画像から manifest.json を作るスクリプト
tools/bundle.mjs            1ファイル版（dist/）を作るスクリプト
tools/e2e_test.py           ひととおり遊べるかを確かめる自動テスト
dist/manabi-ehuda-standalone.html  1ファイル版（オフラインで開ける）
```

## 確認したこと

`tools/e2e_test.py` で、実際の Chrome を自動操作して最初から最後まで通しました（すべて通過）。

- ホーム（ロビー）：立ち絵まわりに6アイコン（ダンジョン／復習／日替わり／絵札帖／デッキ／召喚）・つぎの挑戦・タブ4つ。初回は「はじめかた」モーダルが出る
- ホームの「つぎの挑戦」から第1階へ出陣 → 第1階踏破：初踏破で R「綴りの騎士」を獲得、知識の石が増える
- 修行：正解1回で Lv.1 → Lv.2、Lv.10→11 で「姿が変わった！」と段階が上がる演出を確認
- デッキ編成：入れ替えで新しい札を追加
- 召喚：10連でSR以上1枚、石90消費
- 不正解：敵の攻撃でHP減少、問題が復習（ひび）に追加 → 復習ダンジョンで正解してひび消去
- 日替わりダンジョン：踏破後に「今日は済み」になり再挑戦不可
- スマホ幅 390px：横スクロールなし、ロビー・バトル・問題シートの表示確認
- アプリ由来のコンソールエラー 0
- 1ファイル版（`dist/manabi-ehuda-standalone.html`）を `file://` で開いて第1階を踏破できること

## 設計メモ（なぜこの形か）

- **ホームは絵札師の部屋**：立ち絵のまわりに円形アイコンを並べ、どこからでも各コンテンツへ1タップ。上部にプロフィールと「つぎの挑戦」を置いて、いま何をすればいいかが分かるようにしています
- **絵札がハブ**：問題に正解する→攻撃・石・札の成長・ひび が同時に動く。絵札をタップすると修行・デッキ・復習がその場で選べます
- **レベルで難易度と姿が上がる**：Lv.60まで、10レベルごとに6段階。難易度は `difficulty` 1〜6、姿は `evolveLevels` で切り替わります
- **画像は生成して同梱**：ロビー背景・立ち絵・アイコン・敵モンスター・絵札18枚のイラストをすべて同梱。差し替えも `assets/` に置いて `tools/import_images.mjs` → `tools/bundle.mjs` で公開にも1ファイル版にも反映
- **通貨は知識の石だけ**：召喚に使う1種類。学習預金は廃止してコインもなくしました
- **静的サイト・ビルド不要**：GitHub Pages に置くだけ、データは JSON で差し替え可能

## 今後の拡張候補

- 絵札のイラストを姿の段階ごとに差し替え（`assets/cards/` に `en-n-1.jpg` 〜 `en-n-6.jpg` を置く）
- 問題の追加（`data/questions.json` に追記するだけ）／科目の追加
- 効果音・BGM
- セーブデータの書き出し・読み込み（今はブラウザの localStorage のみ）
