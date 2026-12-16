# 学びの絵札 ～知識のダンジョン～

**公開ページ： https://yukii1021.github.io/manabi-no-ehuda/**

問題を解いた「絵札」で敵を倒し、階を下って絵札を集める、勉強×カードバトルのダンジョンRPGです。
HTML / CSS / JavaScript だけで動く静的サイト（ビルド不要）。GitHub Pages にそのまま置けます。

- 手札の絵札を使うには、その絵札の教科の問題に正解する必要があります（正解＝攻撃、不正解＝被ダメージ）
- 正解でたまる知識の石で絵札を召喚（ガチャ）し、修行で育て、デッキを組んで次の階へ
- まちがえた問題は教科の札に「ひび」として残り、復習で正解すると消えて札が育ちます

## 遊び方（ひとつのループ）

1. **ダンジョンへ** — 階ごとに ザコ2体＋ボス の3部屋。手札から絵札をタップすると、その札の教科の問題が出る
2. **問題に答える** — 正解すると絵札が攻撃（連続正解・教科一致・図鑑コンプ・会心でダメージアップ）。間違えると敵の攻撃を受ける
3. **報酬** — 階を踏破すると知識の石と、初踏破なら新しい絵札。正解するたびに知識の石が1個たまる
4. **育てる・集める** — 絵札をタップして「修行」（その教科の正解で経験値→レベルアップ）、「召喚」で新しい札、デッキ編成で4枚まで
5. **つぎの階へ** — 踏破すると次の階が開放。間違えた問題は「復習ダンジョン」でひびを消せる

### 絵札（カード）

- 15枚：5教科（英語・数学・歴史・理科・IT用語）× N / R / SR の3枚ずつ
- 絵札をタップすると「デッキに入れる」「修行する」「復習ダンジョンへ」ができます（絵札がメニュー）
- **修行**：その札の教科の問題に正解すると経験値 +1。溜まるとレベルアップ（必要経験値は Lv+1）。攻撃力は1レベルごとに +18%
- **会心**：N 0% / R 8% / SR 18% でダメージ2倍
- **図鑑コンプ**：同じ教科の3枚を所持していると、その教科の絵札の攻撃 +10%
- **ひび**：間違えた問題は教科の絵札に表示され、その教科の復習ダンジョンに挑めます。正解するとひびが消えて札の経験値が +1
- 同じ絵札を召喚で引くとレベルアップ（最大 Lv.10、最大後はお守り石 +5）
- 未所持の絵札は「英語の札」のような手がかりだけ見えます（イラストがある場合はシルエット表示）

### ダンジョン

- 第1〜5階（それぞれ 英語 / 数学 / 歴史 / 理科 / IT用語 が得意教科）。同じ教科の絵札はダメージ +30%
- 第5階の先は「知識の塔」（階が上がるほど敵の HP・攻撃力・報酬もアップ）
- **日替わりダンジョン**：1日1回、報酬多め
- **復習ダンジョン**：間違えた問題だけ出題。敵の HP はひびの数に応じて決まり、正解するとひびが消える

## 画面写真

| ホーム（絵札師の部屋） | 絵札帖 | ダンジョン |
|---|---|---|
| ![home](docs/screenshots/01-home.png) | ![cards](docs/screenshots/02-cards.png) | ![dungeon](docs/screenshots/03-dungeon.png) |

| バトル | 問題 | 正解のフィードバック |
|---|---|---|
| ![battle](docs/screenshots/04-battle.png) | ![question](docs/screenshots/05-question.png) | ![feedback](docs/screenshots/06-feedback.png) |

| 踏破報酬 | 絵札の詳細 | デッキ編成 |
|---|---|---|
| ![victory](docs/screenshots/07-victory.png) | ![card](docs/screenshots/08-card-detail.png) | ![deck](docs/screenshots/09-deck.png) |

| 召喚結果 | スマホ: ホーム | スマホ: バトル |
|---|---|---|
| ![gacha](docs/screenshots/10-gacha-result.png) | ![mobile home](docs/screenshots/11-mobile-home.png) | ![mobile battle](docs/screenshots/12-mobile-battle.png) |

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

## イラスト（女の子）の差し替え

ホームの「絵札師の女の子」と、絵札15枚それぞれのイラストを、あとから画像に差し替えられます。
画像を置くだけで表示が切り替わります（置いていない間は今の一文字の意匠／仮枠のままです）。

### 絵札のイラスト — `assets/cards/`

1. 画像を `assets/cards/` に置く（ファイル名は何でもOK。例: `en-n.png`）
2. `assets/cards/manifest.json` に「絵札ID → ファイル名」を書く

```json
{
  "en-n": "en-n.png",
  "en-r": "en-r.png",
  "math-n": "math-n.png"
}
```

| 絵札ID | 教科 | レア | 名前 |
|---|---|---|---|
| `en-n` / `en-r` / `en-sr` | 英語 | N / R / SR | ことばの見習い / 綴りの騎士 / 万語の魔導師 |
| `math-n` / `math-r` / `math-sr` | 数学 | N / R / SR | 数の見習い / 計算の騎士 / 幾何の魔導師 |
| `his-n` / `his-r` / `his-sr` | 歴史 | N / R / SR | 年号の見習い / 歴史の騎士 / 時代の語り部 |
| `sci-n` / `sci-r` / `sci-sr` | 理科 | N / R / SR | 観察の見習い / 実験の騎士 / 法則の解き手 |
| `it-n` / `it-r` / `it-sr` | IT用語 | N / R / SR | コードの見習い / 論理の騎士 / 情報の魔導師 |

おすすめ仕様：**縦長（5:7 くらい、例 600×840px 以上）**、PNG / JPG / WebP。カード全面に敷き詰めて表示し、下側は名前用に暗くグラデーションがかかります（顔は上寄りに描くと映えます）。

### ホームの絵札師の女の子 — `assets/character/`

1. 画像を `assets/character/` に置く
2. `assets/character/manifest.json` に書く

```json
{
  "normal": "girl-normal.png",
  "happy": "girl-happy.png",
  "sad": "girl-sad.png"
}
```

- `normal`（ふつう）は必須、`happy`（うれしいとき）と `sad`（がっかりしたとき）は任意。無い表情は `normal` が使われます
- おすすめ仕様：**背景が透明なPNG**、縦長（3:4くらい）、幅800px以上、全身または膝上
- セリフの吹き出しは、ひびの数・知識の石の数・次の階が開いているかで自動で変わります

画像を置いたら、1ファイル版も作り直してください（画像が埋め込まれます）。

```bash
node tools/bundle.mjs && git add -A && git commit -m "絵札イラストを追加" && git push
```

## データの差し替え方

データは `data/` の3つの JSON に分かれています。アプリのコードを触らずに問題や絵札を差し替えられます。

### `data/questions.json` — 問題

```json
{
  "subjects": [
    { "id": "english", "name": "英語", "short": "英" }
  ],
  "questions": [
    {
      "id": "eng-01",
      "subject": "english",
      "difficulty": 1,
      "q": "「apple」の意味は？",
      "choices": ["りんご", "みかん", "ぶどう", "いちご"],
      "answer": 0,
      "explain": "apple は「りんご」。果物の基本単語です。"
    }
  ]
}
```

- `answer` は `choices` の正解の位置（0始まり）
- `id` は問題ごとに一意。復習や正答率の記録は `id` で保存されます
- `difficulty` は 1〜3（今のところ表示用のデータとして保持）
- 科目を増やすには `subjects` に追加し、`cards.json` にその `subject` の絵札、`css/style.css` に配色 `--sub`（`.sub-<id>`）を追加します

### `data/cards.json` — 絵札

```json
{
  "rarities": { "N": { "name": "N", "crit": 0.0, "label": "常" }, "...": {} },
  "maxLevel": 10,
  "levelPowerStep": 0.18,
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
- `hint` は未所持のときに表示される名前（`英語の札` など）
- 召喚の排出率は `data/game.json` の `gacha.rates`、会心率は `cards.json` の `rarities.<N|R|SR>.crit`

### `data/game.json` — ゲーム全体の設定

- `player`: 自分の最大HP・手札枚数・部屋クリア時の回復量・連続正解ボーナス・教科一致ボーナス・図鑑コンプボーナス
- `start`: 初期の絵札・初期デッキ・デッキ最大枚数
- `gacha`: 召喚コスト・排出率・最大レベル時の変換石
- `floors`: 第1〜5階の敵（名前・一文字・HP・攻撃力）と報酬（知識の石）、初踏破で手に入る絵札
- `tower` / `daily` / `review`: 知識の塔の成長式、日替わり・復習ダンジョンの設定

サンプル問題は `tools/build_data.py` にもとデータ（Python のリスト）が入っていて、`python3 tools/build_data.py` で `data/*.json` を作り直せます（JSON を直接編集してもOK）。

## ファイル構成

```
index.html                  画面の枠
css/style.css               見た目（配色・絵札・バトル・モーダル・スマホ対応）
js/app.js                   ゲームのロジックと画面描画（バニラJS、依存なし）
data/questions.json         サンプル問題 80問（5教科×16問）
data/cards.json             絵札 15枚（5教科×3枚）
data/game.json              ダンジョン・召喚などの設定
assets/favicon.svg          サイトのアイコン
assets/cards/               絵札のイラスト置き場（manifest.json で対応づけ）
assets/character/           ホームの絵札師の画像置き場（manifest.json で対応づけ）
docs/screenshots/           動作確認の画面写真
tools/build_data.py         サンプルデータの生成スクリプト
tools/bundle.mjs            1ファイル版（dist/）を作るスクリプト
tools/e2e_test.py           ひととおり遊べるかを確かめる自動テスト
dist/manabi-ehuda-standalone.html  1ファイル版（オフラインで開ける）
```

## 確認したこと

`tools/e2e_test.py` で、実際の Chrome を自動操作して最初から最後まで通しました（すべて通過）。

- ホーム表示（絵札15枚・タブ3つ・学習預金なし）
- 第1階踏破：正解=攻撃（連続正解・教科一致・会心の計算）、初踏破で R「綴りの騎士」を獲得、知識の石が増える
- 修行：正解2回で Lv.1 → Lv.2（攻撃力アップ）
- デッキ編成：4枚目に追加
- 召喚：10連でSR以上1枚、石90消費
- 不正解：敵の攻撃でHP減少、問題が復習（ひび）に追加 → 復習ダンジョンで正解してひび消去
- 日替わりダンジョン：踏破後に「今日は済み」になり再挑戦不可
- スマホ幅 390px：横スクロールなし、バトル・問題シートの表示確認
- アプリ由来のコンソールエラー 0
- 1ファイル版（`dist/manabi-ehuda-standalone.html`）を `file://` で開いて第1階を踏破できること

## 設計メモ（なぜこの形か）

- **絵札がハブ**：問題に正解する→攻撃・石・札の成長・ひび が同時に動く。別々の機能を並べず、1つの行動が全部につながるようにしています
- **絵札をタップすると全部できる**：デッキに入れる・修行する・復習ダンジョンへ、がその場で選べる
- **通貨は知識の石だけ**：召喚に使う1種類。増やしすぎない（学習預金は廃止して、コインもなくしました）
- **絵札のイラストは後から差し替え**：`assets/cards/manifest.json` にファイルを対応づけるだけで、枠・グラデーション・名前プレートはそのままに絵が切り替わります
- **静的サイト・ビルド不要**：GitHub Pages に置くだけ、データは JSON で差し替え可能

## 今後の拡張候補

- 絵札のイラスト1枚ずつ差し替え（`assets/cards/` と manifest）
- 問題の追加（`data/questions.json` に追記するだけ）／科目の追加
- 効果音・BGM
- セーブデータの書き出し・読み込み（今はブラウザの localStorage のみ）
