// 1ファイル版（オフラインで開ける単体HTML）を作る。Node 18+ / 依存なし。
//   node tools/bundle.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFile(path.join(root, p), 'utf8');
const readJson = async (p, fallback) => { try { return JSON.parse(await read(p)); } catch { return fallback; } };
const mimeOf = (f) => {
  const ext = path.extname(f).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  return 'image/png';
};

const [html, css, js, questions, cards, game] = await Promise.all([
  read('index.html'), read('css/style.css'), read('js/app.js'),
  read('data/questions.json'), read('data/cards.json'), read('data/game.json')
]);

// キャラクター画像（assets/character/manifest.json に載っているもの）を data URI で埋め込む
const character = {};
const charManifest = await readJson('assets/character/manifest.json', {});
for (const mood of ['normal', 'happy', 'sad']) {
  const f = charManifest[mood];
  if (f && existsSync(path.join(root, 'assets/character', f))) {
    const buf = await readFile(path.join(root, 'assets/character', f));
    character[mood] = `data:${mimeOf(f)};base64,${buf.toString('base64')}`;
  }
}
// 絵札のイラスト（assets/cards/manifest.json: { "card-id": "file.png" または ["stage1.png","stage2.png",...] }）を埋め込む
const cardArt = {};
const cardManifest = await readJson('assets/cards/manifest.json', {});
const dataUri = async (file) => {
  const buf = await readFile(file);
  return `data:${mimeOf(file)};base64,${buf.toString('base64')}`;
};
for (const [id, files] of Object.entries(cardManifest)) {
  const isArr = Array.isArray(files);
  const list = isArr ? files : [files];
  const urls = [];
  for (const f of list) {
    if (f && existsSync(path.join(root, 'assets/cards', f))) urls.push(await dataUri(path.join(root, 'assets/cards', f)));
  }
  if (urls.length) cardArt[id] = isArr ? urls : urls[0];
}
// ホームの背景（assets/home/manifest.json: { "bg": "bg.png" }）
const homeManifest = await readJson('assets/home/manifest.json', {});
let homeBg = null;
if (homeManifest.bg && existsSync(path.join(root, 'assets/home', homeManifest.bg))) {
  homeBg = await dataUri(path.join(root, 'assets/home', homeManifest.bg));
}

// ロビー・タブのアイコン（assets/icons/manifest.json）
const icons = {};
const iconManifest = await readJson('assets/icons/manifest.json', {});
for (const [k, f] of Object.entries(iconManifest)) {
  if (f && existsSync(path.join(root, 'assets/icons', f))) {
    icons[k] = await dataUri(path.join(root, 'assets/icons', f));
  }
}

// 1ファイル版ではファイル読み込み（loadFiles）を使わないので取り除く
const a = js.indexOf('  async function loadFiles() {');
let b = js.indexOf('  async function loadAssets() {');
if (b < 0) b = js.indexOf('  function setupData(q, c, g) {');
let jsInline = (a >= 0 && b > a) ? js.slice(0, a) + "  async function loadFiles() { throw new Error('inline data only'); }\n\n" + js.slice(b) : js;
// 1ファイル版では manifest も読み込まない（埋め込みデータだけを使う）
const la = jsInline.indexOf('  async function loadAssets() {');
const lb = jsInline.indexOf('  function setupData(q, c, g) {');
if (la >= 0 && lb > la) {
  jsInline = jsInline.slice(0, la)
    + "  async function loadAssets() {\n"
    + "    const inline = window.__INLINE_DATA__ || {};\n"
    + "    Object.assign(ASSETS.character, inline.character || {});\n"
    + "    Object.assign(ASSETS.cardArt, inline.cardArt || {});\n"
    + "    Object.assign(ASSETS.icons, inline.icons || {});\n"
    + "    if (inline.homeBg) ASSETS.homeBg = inline.homeBg;\n"
    + "  }\n\n"
    + jsInline.slice(lb);
}

const safeJson = (obj) => JSON.stringify(obj).replace(/<\/script/gi, '<\\/script');
const inline = `window.__INLINE_DATA__ = ${safeJson({
  questions: JSON.parse(questions),
  cards: JSON.parse(cards),
  game: JSON.parse(game),
  character,
  cardArt,
  icons,
  homeBg
})};`;

const favicon = existsSync(path.join(root, 'assets/favicon.svg'))
  ? 'data:image/svg+xml;base64,' + (await readFile(path.join(root, 'assets/favicon.svg'))).toString('base64')
  : null;

let out = html
  .replace(/<link rel="stylesheet" href="css\/style\.css(\?[^"]*)?">/, () => `<style>\n${css}\n</style>`)
  .replace(/<script src="js\/app\.js(\?[^"]*)?"><\/script>/, () => `<script>\n${inline}\n</script>\n<script>\n${jsInline}\n</script>`);
if (favicon) out = out.replace('href="assets/favicon.svg"', `href="${favicon}"`);

await mkdir(path.join(root, 'dist'), { recursive: true });
const dest = path.join(root, 'dist/manabi-ehuda-standalone.html');
await writeFile(dest, out, 'utf8');
console.log('wrote', dest, (out.length / 1024).toFixed(1) + ' KB');
