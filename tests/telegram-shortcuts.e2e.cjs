const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const site = new URL(process.env.SHORTCUT_TEST_URL || 'http://127.0.0.1:5000/');
const ids = [
  'web4tg', 'furniture-studio', 'flower-store', 'takt-coffee', 'china-buyer',
  'medical-center', 'lumi-studio', 'opt-market', 'apple-store', 'muraka-fashion',
  'women-fashion', 'jewelry-store', 'nike-sneakers', 'skincare-aura',
];

async function isolated(browser, run) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    locale: 'ru-RU', reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => errors.push(e.message));
  // No external SDK, API traffic, real Telegram launches, clipboard or device installs.
  await page.context().route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== site.origin) return route.abort();
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { success: true } });
    return req.method() === 'GET' ? route.continue() : route.abort();
  });
  try {
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function launchers(page) {
  await page.addInitScript(() => {
    window.handoffs = [];
    document.addEventListener('click', event => {
      const href = event.target.closest('a')?.href;
      if (href?.startsWith('tg:')) {
        event.preventDefault();
        window.handoffs.push(href);
      }
    }, true);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async link => { window.copied = link; } },
    });
  });
  const names = new Set();
  for (const id of ids) {
    const path = '/launch/' + id + '/';
    const setup = new URL(path + '?setup=1&lang=ru', site);
    const start = id === 'web4tg' ? 'startapp' : 'startapp=demo_' + id;
    const target = 'tg://resolve?domain=w4tg_bot&appname=w4tg&' + start;
    const response = await page.goto(setup.href);
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('#setup').isVisible(), true);
    assert.deepEqual(await page.evaluate(() => window.handoffs), []);
    assert.equal(await page.locator('#launch').getAttribute('href'), 'https://t.me/w4tg_bot/w4tg?' + start);
    assert.equal(await page.locator('#launch').getAttribute('data-protocol'), target);
    const manifestPath = await page.locator('link[rel=manifest]').getAttribute('href');
    assert.equal(manifestPath, path + 'manifest.webmanifest');
    const res = await page.request.get(new URL(manifestPath, site).href);
    assert.match(res.headers()['content-type'], /^application\/manifest\+json/);
    const manifest = await res.json();
    assert.equal(manifest.scope, path);
    assert.equal(manifest.id, path);
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.start_url, path + '?open=1');
    assert.equal(manifest.short_name, await page.title());
    names.add(manifest.short_name);

    const files = { 180: await page.locator('link[rel=apple-touch-icon]').getAttribute('href') };
    for (const size of [192, 512]) {
      const icons = manifest.icons.filter(icon => icon.sizes === size + 'x' + size);
      assert.deepEqual(icons.map(icon => icon.purpose).sort(), ['any', 'maskable']);
      assert.ok(icons.every(icon => icon.src === icons[0].src && icon.type === 'image/png'));
      files[size] = icons[0].src;
    }
    for (const [size, file] of Object.entries(files)) {
      assert.equal(file, '/shortcut-icons/' + id + '/' + size + '.png?v=objects1');
      const dimensions = await page.evaluate(async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
      }, file);
      assert.deepEqual(dimensions, [Number(size), Number(size)]);
    }

    if (id === 'furniture-studio') {
      await page.locator('#copy').tap();
      assert.equal(await page.evaluate(() => window.copied), setup.href);
      await page.evaluate(() => {
        const event = new Event('beforeinstallprompt', { cancelable: true });
        event.prompt = async () => { window.prompted = true; };
        event.userChoice = Promise.resolve({ outcome: 'dismissed' });
        window.dispatchEvent(event);
      });
      await page.locator('#install').tap();
      assert.equal(await page.evaluate(() => window.prompted), true);
      assert.match(await page.locator('#result').innerText(), /отменено/i);
      assert.equal(await page.locator('#instructions').isVisible(), true);
      await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
      assert.equal(await page.locator('#instructions').isVisible(), false);
    }

    await page.goto(new URL(manifest.start_url, site).href);
    assert.deepEqual(await page.evaluate(() => window.handoffs), [target]);
    assert.equal(await page.locator('#launch').isVisible(), true);
    assert.equal(await page.locator('#setup').isVisible(), false);
  }
  assert.equal(names.size, ids.length);
  for (const id of ['constructor', 'unknown', '__proto__']) {
    const res = await page.request.get(new URL('/launch/' + id + '/', site).href);
    assert.equal(res.status(), 404);
  }
  console.log('PASS shortcut manifests, icons, Telegram links, handoffs and cancellation');
}

async function destination(page, id) {
  await page.goto(new URL('/?tgWebAppStartParam=demo_' + id, site).href, { waitUntil: 'domcontentloaded' });
  await page.waitForURL(url => url.hash === '#/demos/' + id + '/app', { waitUntil: 'domcontentloaded' });
  if (['takt-coffee', 'skincare-aura', 'china-buyer'].includes(id)) {
    if (id === 'skincare-aura') await page.getByTestId('nav-profile').tap();
    else await page.getByRole('button', { name: id === 'china-buyer' ? 'Моё' : 'Профиль' }).first().tap();
    await page.getByRole('button', { name: 'Добавить на экран' }).first().tap();
  } else {
    await page.getByTestId('button-hamburger').tap();
    await page.getByTestId('menu-add-home').tap();
  }
  const install = page.getByTestId('shortcut-browser');
  await install.waitFor();
  assert.equal(await install.getAttribute('href'), new URL('/launch/' + id + '/?setup=1&lang=ru', site).href);
  assert.equal(await page.getByTestId('shortcut-native').count(), 0);
}

// Use the bundled Telegram SDK. Simulate only the native side of its bridge.
async function profile(page, platform, version, status, entry = 'profile-shortcuts') {
  await page.addInitScript(({ platform, version, status }) => {
    window.nativeCalls = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async link => { window.copied = link; } },
    });
    if (!platform) return;
    const user = { id: 12345, first_name: 'Тест', language_code: 'ru' };
    sessionStorage.setItem('__telegram__initParams', JSON.stringify({
      tgWebAppData: 'user=' + encodeURIComponent(JSON.stringify(user)),
      tgWebAppVersion: version, tgWebAppPlatform: platform,
    }));
    window.TelegramWebviewProxy = {
      postEvent(name, json) {
        window.nativeCalls.push({ name, data: JSON.parse(json || 'null') });
        if (name === 'web_app_check_home_screen' && status !== 'pending') {
          queueMicrotask(() => window.Telegram.WebView.receiveEvent('home_screen_checked', { status }));
        }
      },
    };
  }, { platform, version, status });

  const el = id => page.getByTestId('shortcut-' + id);
  const installed = page.locator('[data-testid="profile-shortcuts"][data-installed="true"]');
  const calls = name => page.evaluate(name => window.nativeCalls.filter(c => c.name === name), name);
  const popups = [];
  page.on('popup', popup => popups.push(popup.url()));
  await page.goto(new URL('/#/profile', site).href, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('profile-preferences').waitFor();
  if (status === 'added') await installed.waitFor();
  if (entry === 'profile-add-home') await page.getByTestId('profile-preferences').tap();
  if (entry === 'menu-add-home') await page.getByTestId('button-hamburger').tap();
  const main = page.getByTestId(entry);
  assert.equal((await calls('web_app_add_to_home_screen')).length, 0);
  if (status !== 'added' || await main.isEnabled()) await main.tap();

  const requests = await calls('web_app_add_to_home_screen');
  const shouldRequest = ['unknown', 'missed', 'pending'].includes(status);
  assert.equal(requests.length, shouldRequest ? 1 : 0);
  assert.equal((await calls('web_app_open_link')).length, 0);
  assert.equal((await calls('web_app_open_popup')).length, 0);
  assert.deepEqual(popups, []);
  assert.equal(await el('picker').isVisible(), false);
  assert.equal(await el('browser').count(), 0);
  if (shouldRequest) {
    assert.ok(!requests[0].data);
    assert.equal(await el('unavailable').isVisible(), false);
    assert.equal(await installed.count(), 0);
    await page.evaluate(() => window.Telegram.WebView.receiveEvent('home_screen_added', {}));
    await installed.waitFor();
    if (status === 'pending') {
      // A late reply to the startup check must not override a confirmed installation.
      await page.evaluate(() => window.Telegram.WebView.receiveEvent('home_screen_checked', { status: 'missed' }));
      assert.equal(await installed.count(), 1);
    }
  } else if (status !== 'added') {
    await el('unavailable').waitFor();
    if (!platform) {
      assert.equal(await el('telegram').getAttribute('href'), 'https://t.me/w4tg_bot/w4tg?startapp');
    }
    await el('close').tap();
    await el('unavailable').waitFor({ state: 'hidden' });
  }

  await page.getByTestId('profile-business-shortcuts').tap();
  await el('picker').waitFor();
  assert.equal(await el('web4tg').count(), 0);
  for (const id of ids.slice(1)) assert.equal(await el(id).count(), 1);
  await el('furniture-studio').tap();
  await el('browser').waitFor();
  assert.equal(await el('native').isVisible(), false);
  const icon = page.locator('.sc-install img');
  assert.equal(await icon.getAttribute('src'), '/shortcut-icons/furniture-studio/512.png?v=objects1');
  const setup = new URL('/launch/furniture-studio/?setup=1&lang=ru', site);
  assert.equal(await el('browser').getAttribute('href'), setup.href);
  if (!platform) {
    await page.locator('.sc-copy').tap();
    assert.equal(await page.evaluate(() => window.copied), setup.href);
    await page.locator('.sc-copy svg').waitFor();
  }
  if (platform) {
    await el('browser').tap();
    const opens = await calls('web_app_open_link');
    assert.equal(opens.length, 1);
    assert.equal(opens[0].data.url, setup.href);
    if (platform === 'android') assert.equal(opens[0].data.try_browser, 'chrome');
  }
  assert.deepEqual(await calls('web_app_add_to_home_screen'), requests);
  await el('close').tap();
  await el('picker').waitFor({ state: 'hidden' });
  console.log('PASS', entry, platform || 'browser', version || '', status || 'no API');
}

(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    await isolated(browser, launchers);
    for (const id of ids.slice(1)) await isolated(browser, page => destination(page, id));
    console.log('PASS Telegram startapp routing for 13 business apps');
    for (const mode of [
      [], ['ios', '7.9', undefined, 'profile-add-home'], ['android', '9.0', 'unsupported'], ['ios', '9.0', 'added'],
      ['android', '9.0', 'missed'], ['ios', '9.0', 'unknown'], ['ios', '10.5', 'pending'],
      ['android', '10.5', 'missed', 'menu-add-home'], ['ios', '10.5', 'unknown', 'profile-add-home'],
    ]) {
      await isolated(browser, page => profile(page, ...mode));
    }
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
