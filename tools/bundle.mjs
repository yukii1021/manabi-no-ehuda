// 1ファイル版（オフラインで開ける単体HTML）を作る。Node 18+ / 依存なし。
//   node tools/bundle.mjs
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFile(path.join(root, p), 'utf8');

const [html, css, js, questions, cards, game] = await Promise.all([
  read('index.html'), read('css/style.css'), read('js/app.js'),
  read('data/questions.json'), read('data/cards.json'), read('data/game.json')
]);

// キャラクター画像があれば data URI で埋め込む
const character = {};
const charDir = path.join(root, 'assets/character');
if (existsSync(charDir)) {
  for (const mood of ['normal', 'happy', 'sad']) {
    const f = path.join(charDir, `girl-${mood}.png`);
    if (existsSync(f)) {
      const buf = await readFile(f);
      character[mood] = `data:image/png;base64,${buf.toString('base64')}`;
    }
  }
}

// 1ファイル版ではファイル読み込み（loadFiles）を使わないので取り除く
const a = js.indexOf('  async function loadFiles() {');
const b = js.indexOf('  function setupData(q, c, g) {');
const jsInline = (a >= 0 && b > a) ? js.slice(0, a) + "  async function loadFiles() { throw new Error('inline data only'); }\n\n" + js.slice(b) : js;

const safeJson = (obj) => JSON.stringify(obj).replace(/<\/script/gi, '<\\/script');

const inline = `window.__INLINE_DATA__ = ${safeJson({
  questions: JSON.parse(questions),
  cards: JSON.parse(cards),
  game: JSON.parse(game),
  character
})};`;

const favicon = existsSync(path.join(root, 'assets/favicon.svg'))
  ? 'data:image/svg+xml;base64,' + (await readFile(path.join(root, 'assets/favicon.svg'))).toString('base64')
  : null;

let out = html
  .replace(/<link rel="stylesheet" href="css\/style\.css">/, `<style>\n${css}\n</style>`)
  .replace('<script src="js/app.js"></script>', `<script>\n${inline}\n</script>\n<script>\n${jsInline}\n</script>`);
if (favicon) out = out.replace('href="assets/favicon.svg"', `href="${favicon}"`);

await mkdir(path.join(root, 'dist'), { recursive: true });
const dest = path.join(root, 'dist/manabi-ehuda-standalone.html');
await writeFile(dest, out, 'utf8');
console.log('wrote', dest, (out.length / 1024).toFixed(1) + ' KB');
