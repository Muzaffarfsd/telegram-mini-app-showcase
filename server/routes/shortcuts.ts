import { Router } from 'express';
import { isShortcutId, shortcutIcon, shortcutNames, shortcutPath, shortcutTarget } from '../../shared/shortcuts';

export const shortcutRouter = Router();

shortcutRouter.get('/:id/manifest.webmanifest', (req, res) => {
  const { id } = req.params;
  if (!isShortcutId(id)) return res.sendStatus(404);
  const scope = shortcutPath(id);
  res.type('application/manifest+json').set('Cache-Control', 'no-cache').send({
    id: scope, name: shortcutNames[id], short_name: shortcutNames[id],
    start_url: scope + '?open=1', scope, display: 'standalone', background_color: '#ffffff', theme_color: '#ffffff',
    icons: ([192, 512] as const).flatMap(size => ['any', 'maskable'].map(purpose => ({
      src: shortcutIcon(id, size), sizes: size + 'x' + size, type: 'image/png', purpose,
    }))),
  });
});

shortcutRouter.get('/:id/', (req, res) => {
  const { id } = req.params;
  if (!isShortcutId(id)) return res.sendStatus(404);
  const name = shortcutNames[id];
  const icon = shortcutIcon(id);
  const target = shortcutTarget(id);
  const english = req.query.lang === 'en' || (req.query.lang !== 'ru' && /^en/i.test(req.get('accept-language') || ''));
  const word = (ru: string, en: string) => english ? en : ru;
  const title = word('На экран «Домой»', 'Add to Home Screen');
  const launch = word('Открыть в Telegram', 'Open in Telegram');
  const heading = word('Значок откроет ' + name + ' в Telegram.', 'The icon will open ' + name + ' in Telegram.');
  const escape = (value: string) => value.replaceAll('&', '&amp;');
  // The only dynamic values above come from a fixed catalog. No redirect URL is accepted.
  res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' }).type('html').send(`<!doctype html>
<html lang="${english ? 'en' : 'ru'}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${name}</title>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${name}">
<meta name="mobile-web-app-capable" content="yes">
<meta name="theme-color" content="#ffffff">
<link rel="manifest" href="${shortcutPath(id)}manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="${icon}">
<link rel="icon" type="image/png" href="${shortcutIcon(id, 192)}">
<link rel="stylesheet" href="/shortcut-launch.css">
<script src="/shortcut-launch.js" defer></script>
</head>
<body>
<main>
<img width="104" height="104" alt="" src="${icon}">
<h1>${name}</h1>
<section id="setup">
<p>${heading}</p>
<button type="button" id="install" hidden>${title}</button>
<p role="status" id="result"></p>
<div id="instructions">
<div id="ios">
<h2>iPhone · Safari</h2>
<ol>
<li>${word('Откройте эту страницу в Safari.', 'Open this page in Safari.')}</li>
<li>${word('Нажмите «Поделиться» и выберите «На экран Домой».', 'Tap Share, then Add to Home Screen.')}</li>
<li>${word('Если есть переключатель «Открывать как веб-приложение», включите его. Нажмите «Добавить».', 'Enable Open as Web App if shown, then tap Add.')}</li>
</ol>
</div>
<div id="android">
<h2>Android · Chrome</h2>
<ol>
<li>${word('Откройте эту страницу в Chrome.', 'Open this page in Chrome.')}</li>
<li>${word('В меню ⋮ выберите «Добавить на главный экран».', 'In the ⋮ menu, choose Add to Home screen.')}</li>
<li>${word('Нажмите «Установить» или «Создать ярлык» и подтвердите.', 'Choose Install or Create shortcut and confirm.')}</li>
</ol>
</div>
</div>
<button id="copy" class="secondary" type="button">${word('Скопировать ссылку для браузера', 'Copy link for your browser')}</button>
<input id="address" readonly aria-label="URL" hidden>
</section>
<section id="opening" hidden>
<p>${word('Если Telegram не открылся, нажмите кнопку и подтвердите переход.', 'If Telegram did not open, tap below and confirm.')}</p>
</section>
<a href="${target.link}" id="launch" data-protocol="${escape(target.protocol)}">${launch}</a>
<button id="guide" hidden type="button" class="secondary">${word('Как добавить значок', 'How to add the icon')}</button>
</main>
</body></html>`);
});

shortcutRouter.use((_req, res) => res.sendStatus(404));
