// A dedicated document per Telegram destination, with a matching manifest and iOS touch icon.
(() => {
  const page = new URL(location.href);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const ru = document.documentElement.lang === 'ru';
  const byId = id => document.getElementById(id);
  const launch = byId('launch');
  const install = byId('install');
  const result = byId('result');
  const setup = byId('setup');
  const guide = byId('guide');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  byId('ios').hidden = !ios && /Android/.test(navigator.userAgent);
  byId('android').hidden = ios;

  function showInstructions(visible) {
    setup.hidden = !visible;
    byId('opening').hidden = visible;
    guide.hidden = visible;
  }

  let pending;
  window.addEventListener('beforeinstallprompt', event => {
    if (standalone) return;
    event.preventDefault();
    pending = event;
    install.hidden = false;
  });
  install.onclick = async () => {
    if (!pending) return;
    const event = pending;
    pending = null;
    install.hidden = true;
    try {
      await event.prompt();
      if ((await event.userChoice).outcome === 'dismissed') {
        result.textContent = ru ? 'Добавление отменено. Можно воспользоваться меню браузера.' : 'Canceled. You can also use the browser menu.';
      }
    } catch {
      result.textContent = ru ? 'Добавьте значок через меню браузера.' : 'Use the browser menu to add the icon.';
    }
  };
  window.addEventListener('appinstalled', () => {
    result.textContent = ru ? 'Приложение установлено.' : 'App installed.';
    install.hidden = true;
    byId('instructions').hidden = true;
  });
  byId('copy').onclick = async () => {
    const link = page.origin + page.pathname + '?setup=1&lang=' + (ru ? 'ru' : 'en');
    try {
      await navigator.clipboard.writeText(link);
      byId('copy').textContent = ru ? 'Ссылка скопирована' : 'Link copied';
    } catch {
      const field = byId('address');
      field.hidden = false;
      field.value = link;
      field.select();
    }
  };
  guide.onclick = () => {
    showInstructions(true);
    history.replaceState(null, '', page.pathname + '?setup=1&lang=' + (ru ? 'ru' : 'en'));
  };
  if (standalone || page.searchParams.get('open') === '1') {
    showInstructions(false);
    // Telegram uses the same tg:// hand-off for iOS home screen shortcuts.
    // Keep an explicit HTTPS action for platforms requiring a fresh tap.
    const handoff = document.createElement('a');
    handoff.href = launch.dataset.protocol;
    handoff.hidden = true;
    document.body.appendChild(handoff);
    handoff.click();
    handoff.remove();
  } else if (!ios && /Android/.test(navigator.userAgent) && !/; wv\)|Telegram/i.test(navigator.userAgent)) {
    // Chrome's "Create shortcut" may save this URL. Preserve setup in embedded
    // browsers so that forwarding the page to Safari/Chrome doesn't launch Telegram.
    history.replaceState(null, '', page.pathname + '?open=1');
  }
})();
