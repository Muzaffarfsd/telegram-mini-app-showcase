// Run against a production build. Delay network images until the first frame is verified.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const site = new URL(process.env.STUDIO_TEST_URL || 'http://127.0.0.1:5000/');

async function check(browser, path, selector, count, en = false) {
  const page = await browser.newPage({
    isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3, locale: en ? 'en-US' : 'ru-RU', serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  const errors = [], images = [];
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  page.on('pageerror', err => errors.push(err.message));
  await page.addInitScript(lang => localStorage.setItem('app-language', lang), en ? 'en' : 'ru');
  await page.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== site.origin || req.method() !== 'GET') return route.abort();
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
    if (req.resourceType() === 'image' && /\.(webp|jpe?g|png)$/.test(url.pathname)) {
      images.push(url.pathname);
      await gate;
    }
    await route.continue();
  });
  try {
    await page.goto(new URL(path, site).href, { waitUntil: 'domcontentloaded' });
    const covers = page.locator(selector);
    await covers.first().waitFor({ state: 'visible', timeout: 20000 });
    assert.equal(await covers.count(), count);
    // Verify that each occupied slot has real image pixels available without a round trip.
    await covers.evaluateAll(nodes => Promise.all(nodes.map(async img => {
      const match = getComputedStyle(img).backgroundImage.match(/url\(["']?(data:image\/webp[^"')]+)/);
      if (!match) throw Error('Missing cover preview ' + img.src);
      const thumb = new Image();
      thumb.src = match[1];
      await thumb.decode();
      if (!thumb.naturalWidth) throw Error('Broken preview');
    })));
    const preloaded = await page.locator('link[rel="preload"][as="image"]').evaluateAll(
      links => links.filter(l => l.getAttribute('fetchpriority') === 'high').map(l => l.href)
    );
    const center = page.locator(path.includes('/profile') ? '.pj-trio [data-art="muraka-fashion"] img' : '.hd-slide[data-slot="0"] img').first();
    const url = await center.evaluate(img => img.src);
    assert.deepEqual(preloaded, [url]);
    if (en) assert.match(url, /sofas-v9-en/);
    if (!path.includes('/profile')) {
      assert.equal(await page.locator('.hd-slide:disabled img:not([src^="data:"])').count(), 0);
    }
    release();
    await page.waitForFunction(sel => [...document.querySelectorAll(sel)].every(
      img => img.naturalWidth > 200 && img.complete && !img.src.startsWith('data:')
        && getComputedStyle(img).backgroundImage === 'none'
    ), selector, { timeout: 20000 });
    if (path.includes('/profile')) {
      await page.getByTestId('profile-business-shortcuts').tap();
      await page.waitForFunction(() => {
        const icons = document.querySelectorAll('.sc-grid img');
        return icons.length === 13 && [...icons].every(i => i.src.startsWith('data:') && i.naturalWidth >= 100);
      }, undefined, { timeout: 10000 });
    }
    assert.ok(!images.some(name => /profile-icons-selected|\/home-editorial\/fashion-muraka/.test(name)));
    assert.deepEqual(errors, []);
    console.log('PASS', path, 'cover previews, preload and final images');
  } finally {
    release();
    await page.close();
  }
}

(async () => {
  const browser = await (process.env.WEBKIT ? webkit : chromium).launch();
  try {
    await check(browser, '/#/', '.hd-slide:not(:disabled) .ha-art img', 4);
    await check(browser, '/#/profile', '.pj-trio img', 3);
    await check(browser, '/?show=furniture-studio#/', '.hd-slide[data-slot="0"] img', 1, true);
  } finally {
    await browser.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
