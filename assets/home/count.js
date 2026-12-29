/* Visit counting, small enough not to slow the page down (PostHog's own script is 120 KB). No cookies: an anonymous
   number lives in this tab only, and is forgotten when the tab closes. Nothing is sent from previews or test browsers. */
(() => {
  const me = document.currentScript, {key, api} = me.dataset, ua = navigator.userAgent;
  if (!key || (location.hostname !== 'montty.dev' && !me.dataset.test) || (!me.dataset.test && navigator.webdriver) || /bot|crawl|spider|preview|facebookexternalhit|headless|lighthouse/i.test(ua)) return;
  /* a session number has to start with the time it began */
  const id = () => { const b = crypto.getRandomValues(new Uint8Array(16)); let t = Date.now(); for (let i = 5; i >= 0; i--) { b[i] = t % 256; t = Math.floor(t / 256); } b[6] = b[6] & 15 | 112; b[8] = b[8] & 63 | 128; return [...b].map((n) => n.toString(16).padStart(2, '0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-'); };
  /* the switch in the visits note */
  const out = () => { if (window.uncounted !== undefined) return window.uncounted; try { return localStorage.getItem('uncounted') === '1'; } catch { return false; } };
  /* addresses are sent without the tracking codes that Instagram and Facebook add to them */
  const clean = (u) => { try { const x = new URL(u); for (const k of [...x.searchParams.keys()]) if (!/^utm_/.test(k)) x.searchParams.delete(k); return x.href; } catch { return u; } };
  let mem = null;
  const visit = () => { let v = mem; try { v = JSON.parse(sessionStorage.getItem('visit')) || mem; } catch {} const now = Date.now(); if (!v || now - v.last > 18e5) v = {session: id(), who: v?.who || id()}; v.last = now; mem = v; try { sessionStorage.setItem('visit', JSON.stringify(v)); } catch {} return v; };
  const is = (list) => (list.find(([, r]) => r.test(ua)) || [])[0];
  const os = navigator.maxTouchPoints > 1 && /Macintosh/.test(ua) ? 'iOS' : is([['iOS', /iPhone|iPad/], ['Android', /Android/], ['Mac OS X', /Mac/], ['Windows', /Windows/], ['Linux', /Linux/]]);
  const browser = is([['Instagram', /Instagram/], ['Facebook Mobile', /FBAN|FBAV/], ['Microsoft Edge', /Edg/], ['Firefox', /Firefox|FxiOS/], ['Chrome iOS', /CriOS/], ['Samsung Internet', /SamsungBrowser/], ['Chrome', /Chrome/], ['Mobile Safari', /Mobile.*Safari/], ['Safari', /Safari/]]);
  const from = document.referrer, q = new URLSearchParams(location.search), utm = {};
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) if (q.get(k)) utm[k] = q.get(k);
  let domain = '$direct'; try { if (from) domain = new URL(from).hostname; } catch {}
  const send = (event, more) => { if (out()) return; const v = visit(); try { fetch(api + '/i/v0/e/', {method: 'POST', keepalive: true, credentials: 'omit', body: JSON.stringify({api_key: key, event, distinct_id: v.who, timestamp: new Date().toISOString(), properties: {
    $process_person_profile: false, $session_id: v.session, $window_id: v.session, $lib: 'web', $current_url: clean(location.href), $host: location.host, $pathname: location.pathname, $referrer: from ? clean(from) : '$direct', $referring_domain: domain,
    $os: os, $browser: browser, $device_type: /iPad|Tablet/.test(ua) ? 'Tablet' : /Mobi|iPhone|Android/.test(ua) ? 'Mobile' : 'Desktop', $screen_width: screen.width, $screen_height: screen.height, $viewport_width: innerWidth, $viewport_height: innerHeight, ...utm, ...more}})}).catch(() => {}); } catch {} };
  const t0 = performance.now(); let deep = 0, left = false;
  const look = () => { deep = Math.max(deep, Math.min(1, (scrollY + innerHeight) / document.documentElement.scrollHeight)); };
  addEventListener('pageshow', (e) => { if (e.persisted) { left = false; send('$pageview'); } });
  addEventListener('pagehide', () => { if (left) return; left = true; look(); send('$pageleave', {$prev_pageview_pathname: location.pathname, $prev_pageview_duration: (performance.now() - t0) / 1000, $prev_pageview_max_scroll_percentage: +deep.toFixed(2)}); });
  setInterval(look, 1500);
  document.addEventListener('click', (e) => { const n = e.target.closest?.('a, .why, .theme-toggle'); if (!n) return; const a = n.closest('a');
    send('site_button_tapped', {button: n.matches('.why') ? 'the real reason' : n.matches('.theme-toggle') ? 'light switch' : (n.getAttribute('aria-label') || n.textContent).trim().slice(0, 60), app: n.closest('.scene')?.id || n.getAttribute('aria-describedby')?.replace('why-', ''), goes_to: a ? clean(a.href) : undefined}); }, true);
  send('$pageview');
})();
