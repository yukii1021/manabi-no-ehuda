# 学びの絵札 ～知識のダンジョン～

**公開ページ： https://yukii1021.github.io/manabi-no-ehuda/**

問題を解いた「絵札」で敵を倒し、階を下って絵札を集める、勉強×カードバトルのダンジョンRPGです。
HTML / CSS / JavaScript だけで動く静的サイト（ビルド不要）。GitHub Pages にそのまま置けます。

- 手札の絵札をタップするとレベルと能力が見られ、そのまま問題へ。その絵札の教科の問題に正解する必要があります（正解＝攻撃、不正解＝被ダメージ＆札の体力ダウン）
- 正解でたまる知識の石で絵札を召喚（ガチャ）し、修行で育て、デッキを組んで次の階へ
- 絵札は最大 **Lv.60**。**レア度が高い札ほど難しい問題**が出ます（N＝難易度4の難関、R＝難易度5の超難関、SR＝難易度6の最難関）
- 問題は**難関〜超難関レベル**（国語・英語・数学・地理・理科（物理・化学のみ）・情報I の6教科×30問＝**180問**）。各教科、難易度4・5・6を10問ずつ収録
- まちがえた問題は教科の札に「ひび」として残り、復習で正解すると消えて札が育ちます

## 遊び方（ひとつのループ）

1. **ホーム（絵札師の部屋）** — 絵札師の絵を背景ごと全画面に敷き、その上に各コンテンツへのアイコンが並びます。右の「つぎの挑戦」で次の階へ、左右のアイコンから「ダンジョン／復習／日替わり／絵札帖／デッキ／召喚」へすぐ飛べます
2. **ダンジョン** — 階ごとに ザコ2体＋ボス の3部屋。手札から絵札をタップすると、レベルと能力の画面が出て、「問題を解く」でその札の教科の問題へ進む
3. **問題に答える** — 正解すると絵札が攻撃（連続正解・教科一致・図鑑コンプ・会心でダメージアップ）。間違えると敵の攻撃を受け、使った札の体力も減る（0になるとそのバトルでは使えない）
4. **報酬** — 階を踏破すると知識の石と、初踏破なら新しい絵札。正解するたびに知識の石が1個たまる
5. **育てる・集める** — 絵札をタップして「修行」（その教科の正解で経験値→レベルアップ）、「召喚」で新しい札、デッキ編成で4枚まで
6. **つぎの階へ** — 踏破すると次の階が開放。間違えた問題は「復習ダンジョン」でひびを消せる

### 絵札（カード）

- 36枚：6教科（国語・英語・数学・地理・理科・情報I）× N / R / SR の2枚ずつ（各教科6枚）。名前は地理＝国名、国語＝人物、数学＝数学者、理科・英語＝偉人、情報I＝IT偉人
- カード画像は届いたものから追加中です（いまは国語N「紀貫之」・同R「清少納言」・同SR「紫式部」に画像入り。未設定の札は仮枠）
- **カードの表示** — 名前は右端に縦書き、左下に攻撃力（青いダイヤ）、右下に体力（赤いしずく）。絵札をタップするとレベルと能力を見てから「問題を解く」に進めます
- **体力** — その札のHP。バトルで不正解になると、使った札の体力が敵の攻撃力ぶん減り、0になると「撃破」されてそのバトルでは使えなくなります（N 20 / R 26 / SR 32）
- **能力** — 放置少女「運命の絵札」の札の能力文をそのまま採用しています（`data/cards.json` の `ability`）。いまはカード画面での表示のみで、バトルの計算には使っていません
- 絵札をタップすると「問題を解く（修行）」「デッキに入れる／外す」「復習ダンジョンへ」ができます（絵札がメニュー）
- **修行**：その札の教科の問題に正解すると経験値 +1。必要経験値はレベル帯ごとに 1→2→3→4→5→6（Lv.1〜10 は1、Lv.11〜20 は2…）。攻撃力は1レベルごとに +6%
- **出題難易度**：レア度で決まります。N は難易度4（難関）、R は難易度5（超難関）、SR は難易度6（最難関）。レベルでは変わりません
- **姿の変化なし**：レベルアップしてもイラストは変わりません。カードの絵は1枚だけです
- **会心**：N 0% / R 8% / SR 18% でダメージ2倍
- **図鑑コンプ**：同じ教科の6枚を所持していると、その教科の絵札の攻撃 +10%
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

| 踏破報酬 | 絵札の詳細 |
|---|---|
| ![victory](docs/screenshots/07-victory.png) | ![card](docs/screenshots/08-card-detail.png) |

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

届いた画像は `assets/cards/` に置いて `node tools/import_images.mjs` を実行すると、軽量化されてカードに反映されます（いまは国語の3枚に画像入り、ほかは仮枠）。
ホームの背景・立ち絵・アイコン・敵モンスターも同じ仕組みで差し替えられます。

### 絵札のイラスト — `assets/cards/`（1キャラ1枚）

ファイル名の決まり（拡張子は png / jpg / jpeg / webp のどれでもOK）：

1キャラにつき1枚です（全部で36枚）。ファイル名は `en-n.jpg` のようにカードIDと同じ名前にします。

置いたら `node tools/import_images.mjs` を実行します。この中で **自動的に軽量化** され、manifest も更新されます。

- 絵札：5:7にセンタークロップして **480×672px / WebP品質76**（1枚およそ50〜80KB）
- 立ち絵：最大 800×1300px / WebP品質82
- 背景：最大 1200×2000px / WebP品質80
- アイコン：最大 320×320px / WebP品質82

```bash
node tools/import_images.mjs   # 軽量化 → assets/cards/manifest.json を作成/更新
node tools/bundle.mjs          # 1ファイル版にも画像を埋め込む
# 軽量化だけを単独で行う場合
python3 tools/optimize_images.py
```

画像を自分で manifest に書く場合は `assets/cards/manifest.json` を直接編集してもOKです：

```json
{
  "en-n": "en-n.jpg",
  "en-r": "en-r.jpg"
}
```

各教科、`-n` / `-r` / `-sr` と `-n2` / `-r2` / `-sr2` の6枚です。

| 教科 | 絵札ID |
|---|---|
| 国語 | `ja-n` `ja-r` `ja-sr` / `ja-n2` `ja-r2` `ja-sr2` |
| 英語 | `en-n` `en-r` `en-sr` / `en-n2` `en-r2` `en-sr2` |
| 数学 | `math-n` `math-r` `math-sr` / `math-n2` `math-r2` `math-sr2` |
| 地理 | `geo-n` `geo-r` `geo-sr` / `geo-n2` `geo-r2` `geo-sr2` |
| 理科 | `sci-n` `sci-r` `sci-sr` / `sci-n2` `sci-r2` `sci-sr2` |
| 情報I | `it-n` `it-r` `it-sr` / `it-n2` `it-r2` `it-sr2` |

おすすめ仕様：**縦長（5:7 くらい、例 600×840px 以上）**。カード全面に敷き詰めて表示します。右端に名前（縦書き）、左下に攻撃力、右下に体力を重ねるので、右端と下側は暗めに描くと読みやすいです（顔は上寄りに描くと映えます）。
イラストは1枚だけなので、レベルアップで絵は変わりません。

### ホームの絵札師の女の子 — `assets/character/`

- `girl-normal.png`（ふつう・必須）
- `girl-happy.png`（うれしいとき・任意）
- `girl-sad.png`（がっかりしたとき・任意）

`node tools/import_images.mjs` を実行すると `assets/character/manifest.json` が作られます。
ホームでは、この画像を**背景ごと全画面**に表示します（`object-fit: cover`）。透過PNGでも背景つきの画像でもそのまま使えます。
おすすめ仕様：縦長（3:4〜2:3くらい）、幅800px以上、全身。顔が上寄りだと映えます。1枚の絵を背景いっぱいに敷くので、画面の余白がなくなります。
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

難関〜超難関レベルの4択問題です（国語・英語・数学・地理・理科（物理・化学）・情報I の6教科×30問＝180問、各教科とも難易度4・5・6が10問ずつ）。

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
      "id": "english-001",
      "subject": "english",
      "difficulty": 4,
      "q": "「alleviate」の意味は？",
      "choices": ["緩和する", "悪化させる", "無視する", "繰り返す"],
      "answer": 0,
      "explain": "alleviate＝（苦痛などを）緩和する。"
    }
  ]
}
```

- `answer` は `choices` の正解の位置（0始まり）
- `id` は問題ごとに一意。復習や正答率の記録は `id` で保存されます
- `difficulty` は 4〜6。Nの札は4、Rの札は5、SRの札は6の問題から出題されます
- 科目を増やすには `subjects` に追加し、`cards.json` にその `subject` の絵札、`css/style.css` に配色 `--sub`（`.sub-<id>`）を追加します

### `data/cards.json` — 絵札

```json
{
  "rarities": { "N": { "name": "N", "crit": 0.0, "label": "常" }, "...": {} },
  "maxLevel": 60,
  "levelPowerStep": 0.06,
  "cards": [
    {
      "id": "en-r",
      "name": "ディケンズ",
      "subject": "english",
      "rarity": "R",
      "glyph": "綴",
      "power": 16,
      "hp": 26,
      "ability": "入場：商店の将札全ては+2/+1。",
      "abilityName": "朱然",
      "flavor": "言葉の力を信じた作家。",
      "hint": "英語の札"
    }
  ]
}
```

- `glyph` は画像を置かないときに札の中央に描かれる一文字、`power` が基本攻撃力、`hp` が体力（N 20 / R 26 / SR 32）
- `ability` は札の能力文（放置少女「運命の絵札」の能力をそのまま）、`abilityName` はその能力の元の札の名前（メモ用）
- `hint` は未所持のときに表示される名前（`英語の札` など）
- 召喚の排出率は `data/game.json` の `gacha.rates`、会心率は `cards.json` の `rarities.<N|R|SR>.crit`

### `data/game.json` — ゲーム全体の設定

- `player`: 自分の最大HP・手札枚数・部屋クリア時の回復量・連続正解ボーナス・教科一致ボーナス・図鑑コンプボーナス
- `start`: 初期の絵札・初期デッキ・デッキ最大枚数
- `gacha`: 召喚コスト・排出率・最大レベル時の変換石
- `floors`: 第1〜6階の敵（名前・一文字・HP・攻撃力）と報酬（知識の石）、初踏破で手に入る絵札
- `tower` / `daily` / `review`: 知識の塔の成長式、日替わり・復習ダンジョンの設定

`data/questions.json` が正本です。`python3 tools/build_data.py` で件数・選択肢・難易度の整合性を検証できます。`cards.json` と `game.json` も直接編集します。

## ファイル構成

```
index.html                  画面の枠
css/style.css               見た目（ロビー・絵札・バトル・モーダル・スマホ対応）
js/app.js                   ゲームのロジックと画面描画（バニラJS、依存なし）
data/questions.json         問題 180問（難関〜超難関・6教科×30問、難易度4〜6）
data/cards.json             絵札 36枚（6教科×6枚）＋最大Lv.60・レア度別難易度
data/game.json              ダンジョン・召喚などの設定
assets/favicon.svg          サイトのアイコン
assets/cards/               絵札36枚のイラスト置き場（ja-n / ja-r / ja-sr が画像入り・manifest.json で対応づけ）
assets/character/           ホームの絵札師の立ち絵（normal / happy / sad）
assets/home/                ホームとバトルの背景画像
assets/icons/               ロビー・タブのアイコンと敵モンスター画像
docs/screenshots/           動作確認の画面写真
tools/build_data.py         問題データの検証スクリプト
tools/import_images.mjs     assets の画像を軽量化して manifest.json を作るスクリプト
tools/optimize_images.py   画像を軽量WebPに変換するスクリプト
tools/bundle.mjs            1ファイル版（dist/）を作るスクリプト
tools/e2e_test.py           ひととおり遊べるかを確かめる自動テスト
dist/manabi-ehuda-standalone.html  1ファイル版（オフラインで開ける）
```

## 確認したこと

`tools/e2e_test.py` で、実際の Chrome を自動操作して最初から最後まで通しました（すべて通過）。

- ホーム（ロビー）：絵札師の絵を背景ごと全画面表示＋6アイコン（ダンジョン／復習／日替わり／絵札帖／デッキ／召喚）・つぎの挑戦・タブ4つ。初回は「はじめかた」モーダルが出る
- 絵札帖：36枚が並び、名前は縦書き、左下に攻撃力・右下に体力。札をタップするとレベルと能力の画面が出る
- バトル：手札の札をタップ → レベルと能力の画面 →「問題を解く」→ 問題へ
- ホームの「つぎの挑戦」から第1階へ出陣 → 第1階踏破：初踏破で R「ディケンズ」を獲得、知識の石が増える
- 修行：正解1回で Lv.1 → Lv.2。イラストは変わらない
- デッキ編成：入れ替えで新しい札を追加
- 召喚：10連でSR以上1枚、石90消費
- 不正解：敵の攻撃でHP減少、使った札の体力も減少（0で撃破）、問題が復習（ひび）に追加 → 復習ダンジョンで正解してひび消去
- 日替わりダンジョン：踏破後に「今日は済み」になり再挑戦不可
- スマホ幅 390px：横スクロールなし、ロビー・バトル・問題シートの表示確認
- アプリ由来のコンソールエラー 0
- 1ファイル版（`dist/manabi-ehuda-standalone.html`）を `file://` で開いて第1階を踏破できること

## 設計メモ（なぜこの形か）

- **ホームは絵札師の部屋**：立ち絵のまわりに円形アイコンを並べ、どこからでも各コンテンツへ1タップ。上部にプロフィールと「つぎの挑戦」を置いて、いま何をすればいいかが分かるようにしています
- **絵札がハブ**：問題に正解する→攻撃・石・札の成長・ひび が同時に動く。絵札をタップすると修行・デッキ・復習がその場で選べます
- **レア度で難易度が変わる**：Nは4、Rは5、SRは6。すべて難関〜最難関
- **画像は本人が用意**：届いた画像を `assets/cards/` に置いて `tools/import_images.mjs` → `tools/bundle.mjs` で反映（ホームの絵は背景ごと全画面に表示）
- **通貨は知識の石だけ**：召喚に使う1種類。学習預金は廃止してコインもなくしました
- **静的サイト・ビルド不要**：GitHub Pages に置くだけ、データは JSON で差し替え可能

## 今後の拡張候補

- 問題の追加（`data/questions.json` に追記するだけ）／科目の追加
- 効果音・BGM
- セーブデータの書き出し・読み込み（今はブラウザの localStorage のみ）
