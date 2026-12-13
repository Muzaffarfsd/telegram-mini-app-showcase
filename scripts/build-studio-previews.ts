// Run with npx tsx scripts/build-studio-previews.ts after replacing a cover or shortcut.
// All source artwork stays unchanged. Ship only purpose-sized encodes to the UI.
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { demoShareEntries, type DemoShareId } from '../shared/demoShare';
import { editorialSrc } from '../client/src/data/homePreview';

const assets = 'client/src/assets';
const publicDir = process.argv[2] || 'client/public';
const out = path.join(assets, 'quick');
async function webp(file: string, dest: string, width: number, quality: number) {
  const target = path.join(out, dest + '.webp');
  await mkdir(path.dirname(target), { recursive: true });
  await sharp(file).resize({ width, withoutEnlargement: true })
    .webp({ quality, effort: 6, alphaQuality: width < 130 ? 60 : 90, smartSubsample: true }).toFile(target);
}

const ids = Object.keys(demoShareEntries) as DemoShareId[];
for (const id of ids) {
  const src = editorialSrc(id);
  if (id === 'furniture-studio') {
    for (const suffix of ['', '-en']) {
      const file = path.join(publicDir, 'showcase/screens/furniture-studio-v9' + suffix + '.png');
      await webp(file, 'cards/' + id + suffix, 91, 67);
      await webp(file, 'detail/sofas-v9' + suffix, 390, 93);
    }
  } else {
    await webp(src ? path.join(publicDir, src) : assets + '/showcase-art/' + id + '.webp',
      'cards/' + id, id === 'muraka-fashion' ? 216 : 96, id === 'muraka-fashion' ? 76 : 60);
    if (id === 'takt-coffee' || id === 'china-buyer') {
      await webp(assets + '/showcase-localized/' + id + '-en.webp', 'cards/' + id + '-en', 96, 60);
    }
  }
}

const mocha = path.join(publicDir, 'takt-coffee/editorial/cherry-mocha-640.webp');
await webp(mocha, 'cards/mocha', 64, 69);
await webp(mocha, 'detail/mocha', 288, 85);
await webp(assets + '/brand/header-symbol-mask-v1.webp', 'brand', 240, 94);

for (const name of ['help-v7', 'projects-v7', 'contact-v6', 'invite-v6', 'theme-v5', 'review-v5', 'language-v5', 'tasks-v6', 'rewards-v7']) {
  const source = assets + '/profile/' + name + '.webp';
  const base = name.split('-')[0];
  await webp(source, 'profile/' + base, 128, 83);
  if (['help', 'invite', 'review', 'tasks', 'rewards'].includes(base)) {
    await webp(source, 'detail/' + base, 240, 85);
  }
}
for (const id of ['web4tg', ...ids]) {
  await webp('client/public/shortcut-icons/' + id + '/180.png', 'icons/' + id, 120, 82);
}
