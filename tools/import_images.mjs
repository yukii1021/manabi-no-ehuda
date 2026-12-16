// assets/cards・assets/character・assets/home の画像ファイルを走査して manifest.json を作る。
//   node tools/import_images.mjs
// 絵札: <cardId>.png（1枚）または <cardId>-1.png, <cardId>-2.png, ...（進化順）
// キャラ: girl-normal.png / girl-happy.png / girl-sad.png
// 背景:  assets/home/bg.png
import { readdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 先に画像を軽量WebPへ変換する（Pillow が必要）
try {
  execFileSync('python3', [path.join(root, 'tools/optimize_images.py')], { stdio: 'inherit' });
} catch (e) {
  console.warn('optimize_images.py could not run; using files as they are.');
}
const cardsJson = JSON.parse(await readFile(path.join(root, 'data/cards.json'), 'utf8'));
const ids = cardsJson.cards.map(c => c.id);
const exts = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const base = (f) => path.basename(f, path.extname(f).toLowerCase());

// --- cards
const cardDir = path.join(root, 'assets/cards');
const files = existsSync(cardDir) ? (await readdir(cardDir)).filter(f => exts.has(path.extname(f).toLowerCase())) : [];
const cardManifest = {};
for (const id of ids) {
  const staged = files
    .map(f => ({ f, m: base(f).match(new RegExp('^' + id + '-(\\d+)$')) }))
    .filter(x => x.m)
    .sort((a, b) => Number(a.m[1]) - Number(b.m[1]))
    .map(x => x.f);
  if (staged.length) { cardManifest[id] = staged; continue; }
  const single = files.find(f => base(f) === id);
  if (single) cardManifest[id] = single;
}
await writeFile(path.join(cardDir, 'manifest.json'), JSON.stringify(cardManifest, null, 2) + '\n');

// --- character
const charDir = path.join(root, 'assets/character');
const charFiles = existsSync(charDir) ? (await readdir(charDir)).filter(f => exts.has(path.extname(f).toLowerCase())) : [];
const charManifest = {};
for (const mood of ['normal', 'happy', 'sad']) {
  const hit = charFiles.find(f => base(f).toLowerCase() === 'girl-' + mood);
  if (hit) charManifest[mood] = hit;
}
await writeFile(path.join(charDir, 'manifest.json'), JSON.stringify(charManifest, null, 2) + '\n');

// --- home bg
const homeDir = path.join(root, 'assets/home');
const homeFiles = existsSync(homeDir) ? (await readdir(homeDir)).filter(f => exts.has(path.extname(f).toLowerCase())) : [];
const bg = homeFiles.find(f => base(f).toLowerCase() === 'bg');
const homeManifest = bg ? { bg } : {};
await writeFile(path.join(homeDir, 'manifest.json'), JSON.stringify(homeManifest, null, 2) + '\n');

console.log('cards:', Object.keys(cardManifest).length, '| character:', Object.keys(charManifest).join(',') || 'none', '| homeBg:', bg || 'none');
