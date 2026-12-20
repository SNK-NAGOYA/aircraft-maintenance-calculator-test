'use strict';
(() => {
  // 保存領域は配信先とURLが一致する場合のみ本番・テストになる。
  const id = STORE_KEY === 'amc_test_v2' ? 'G-77NDB6XD3G'
           : STORE_KEY === 'amc_v2' ? 'G-F7JX98JZMC' : null;
  if (!id) return;

  const common = {
    app_version: document.querySelector('meta[name="amc-version"]').content,
    launch_mode: navigator.standalone || matchMedia('(display-mode: standalone)').matches
      ? 'standalone' : 'browser'
  };
  let started = false;
  let hiddenAt = null;
  function gtag() { window.dataLayer.push(arguments); }

  function start() {
    if (started || !navigator.onLine) return;
    window.dataLayer = window.dataLayer || [];
    gtag('js', new Date());
    gtag('config', id, {
      ...common,
      page_location: new URL('./', location.href).href,
      page_referrer: '',
      page_title: document.title,
      cookie_prefix: STORE_KEY,
      cookie_path: new URL('./', location.href).pathname,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.referrerPolicy = 'no-referrer';
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(tag);
    started = true;
  }

  window.amcTrack = (event, fields) => {
    if (navigator.onLine && started) gtag('event', event, {...common, ...fields, send_to:id});
  };
  function hide() {
    hiddenAt ??= Date.now();
  }
  function resume() {
    if (document.hidden || hiddenAt === null) return;
    const elapsed = Date.now() - hiddenAt;
    hiddenAt = null;
    if (elapsed >= 30 * 60 * 1000) track('amc_open');
  }
  document.addEventListener('visibilitychange', () => document.hidden ? hide() : resume());
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', resume);
  window.addEventListener('online', start);
  start();
  const navigation = performance.getEntriesByType('navigation')[0];
  if (navigation?.type === 'navigate' && ('serviceWorker' in navigator || !new URL(location.href).searchParams.has('v'))) {
    track('amc_open');
  }
})();
