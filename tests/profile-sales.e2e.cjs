const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const site = new URL(process.env.PROFILE_TEST_URL || 'http://127.0.0.1:5000/');
const sampleDraft = {
  step: 2, templateId: 'ecommerce-basic', storeCategory: 'clothes',
  extras: ['favorites'], projectName: '', planId: null, annual: false,
  referenceProject: 'muraka-fashion',
};

async function run(browser, mode) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    locale: 'ru-RU', colorScheme: 'dark', reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  // Existing users may still have the retired dark setting on a dark device.
  await page.addInitScript(() => localStorage.setItem('app-theme', 'dark'));
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const test = id => page.getByTestId(id);
  const tap = async id => test(id).tap();
  const pick = async id => page.locator('.pj-picker [data-choice="' + id + '"]').tap();
  // Keep the entire test inside one isolated context, without messages or live customer records.
  await page.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== site.origin) return route.abort();
    if (url.pathname === '/test-avatar.svg') {
      return route.fulfill({ contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#ddd"/></svg>' });
    }
    if (url.pathname.startsWith('/api/')) {
      const json = url.pathname.includes('/user-projects/') ? [
        { id: 1, name: 'Завершён', status: 'Готово', progress: 100 },
        { id: 2, name: 'Тестовый проект', status: 'В разработке', progress: 42 },
      ] : { success: true, referralCode: 'TEST' };
      return route.fulfill({ json });
    }
    return req.method() === 'GET' ? route.continue() : route.abort();
  });
  if (mode === 'draft') {
    await page.addInitScript(draft => localStorage.setItem('web4tg:order-draft:v1',
      JSON.stringify({ version: 1, savedAt: Date.now(), draft })), sampleDraft);
  }
  if (mode === 'client') {
    await page.addInitScript(() => {
      const user = { id: 12345, first_name: 'Тест', language_code: 'ru', photo_url: location.origin + '/test-avatar.svg' };
      sessionStorage.setItem('__telegram__initParams', JSON.stringify({
        tgWebAppData: 'user=' + encodeURIComponent(JSON.stringify(user)),
        tgWebAppVersion: '9.0', tgWebAppPlatform: 'ios',
      }));
    });
  }
  try {
    await page.goto(new URL('/#/profile', site).href, { waitUntil: 'domcontentloaded' });
    if (mode === 'guest') {
      // These controls must be available on first render, even below the fold.
      const settings = test('profile-preferences');
      const language = page.locator('#profile-language');
      await settings.waitFor();
      assert.ok(await settings.evaluate(el => el.matches('h1,h2,h3,[role="heading"]')));
      const controls = [
        'profile-shortcuts', 'profile-business-shortcuts',
        'profile-help', 'profile-review', 'profile-instagram', 'profile-tiktok',
        'profile-referral-program', 'profile-rewards', 'profile-earning',
        'button-share-app', 'input-friend-referral',
      ];
      for (const control of [language, ...controls.map(test)]) {
        assert.ok(await control.isVisible(), String(control));
        assert.ok(await control.evaluate(el => !el.closest('details:not([open])')), String(control));
      }
      assert.equal(await test('profile-theme').count(), 0);
      assert.equal(await page.locator('.pj-settings [role="switch"]').count(), 0);
      assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
      assert.equal(await page.locator('html.light:not(.dark)').count(), 1);
      assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el).colorScheme), 'light');
      assert.equal(await language.inputValue(), 'ru');
      for (const lang of ['en', 'ru']) {
        await language.selectOption(lang);
        assert.equal(await page.locator('html').getAttribute('lang'), lang);
        assert.equal(await language.inputValue(), lang);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
          'Horizontal overflow on profile in ' + lang);
      }
      await tap('profile-directory');
      assert.equal(await page.locator('.pj-picker [data-choice]').count(), 13);
      await pick('furniture-studio');
      await test('profile-feature').nth(1).tap();
      const request = new URL(await test('profile-discuss').getAttribute('href'));
      assert.equal(request.origin + request.pathname, 'https://t.me/web4tgs');
      assert.match(request.searchParams.get('text'), /Примерка мебели в 3D/);
      assert.doesNotMatch(request.searchParams.get('text'), /Планировщик/);
      assert.equal(await test('profile-calculate').count(), 0);
      await tap('profile-save');
      await test('profile-saved').waitFor();
      await tap('profile-switch');
      await pick('china-buyer');
      assert.doesNotMatch(decodeURIComponent(await test('profile-discuss').getAttribute('href')), /Примерка/);
      await tap('profile-saved');
      await pick('furniture-studio');
      assert.equal(await test('profile-feature').nth(1).getAttribute('aria-pressed'), 'true');
      await tap('nav-showcase');
      await test('home-exhibit').waitFor();
      assert.equal(await test('home-exhibit').getAttribute('data-project'), 'furniture-studio');
      await page.locator('.hd-all').tap();
      await page.locator('.hd-hero [data-choice="muraka-fashion"]').tap();
      await tap('nav-profile');
      await tap('profile-calculate');
      await page.waitForURL('**#/constructor?project=muraka-fashion');
      await tap('order-reference-continue');
      await page.locator('.order-sticky-bar').waitFor();
      await page.goBack();
      await test('profile-resume').waitFor();
      assert.equal(await page.locator('dialog[open]').count(), 0);
    } else if (mode === 'draft') {
      await test('profile-resume').waitFor();
      assert.match(await test('profile-estimate').innerText(), /162\s000/);
      await tap('profile-resume');
      await page.locator('.order-sticky-bar').waitFor();
      assert.equal(await page.locator('dialog[open]').count(), 0);
      await page.goBack();
      await test('profile-resume').waitFor();
    } else {
      await test('profile-client').waitFor();
      const photo = test('nav-profile').locator('img');
      await photo.waitFor({ state: 'visible' });
      // No exposed gradient around the photo, even when the profile tab is selected.
      assert.ok(await photo.evaluate(img => {
        const avatar = img.parentElement;
        const css = getComputedStyle(avatar);
        return img.offsetWidth === avatar.offsetWidth && img.offsetHeight === avatar.offsetHeight
          && css.borderWidth === '0px' && css.backgroundImage === 'none' && css.boxShadow === 'none';
      }));
      assert.match(await page.locator('.pj-client').innerText(), /Тестовый проект/);
      assert.equal(await page.locator('.pj-status').innerText(), 'В разработке');
      assert.equal(await page.locator('.pj-client-progress progress').getAttribute('value'), '42');
    }
    assert.deepEqual(errors, []);
    console.log('PASS profile', mode);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    for (const mode of ['guest', 'draft', 'client']) await run(browser, mode);
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
