// 3GTAPP site: role tabs, the auto-playing carousels, the live news feed, the AI support bubble,
// and closing the header pop-ups.
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  for (const root of document.querySelectorAll('[data-tabs]')) {
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const panes = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
    const select = (i, focus) => {
      tabs.forEach((tab, j) => {
        tab.setAttribute('aria-selected', String(i === j));
        tab.tabIndex = i === j ? 0 : -1;
        if (panes[j]) panes[j].hidden = i !== j;
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i, false));
      tab.addEventListener('keydown', (e) => {
        const last = tabs.length - 1;
        const next = { ArrowDown: i === last ? 0 : i + 1, ArrowRight: i === last ? 0 : i + 1, ArrowUp: i === 0 ? last : i - 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        select(next, true);
      });
    });
    select(0, false);
  }

  // Latest news, from the company's admin API: POST only, the newest articles first ("-BuildDate").
  // The track starts with placeholder cards; the status line below it reports a failed request or an empty list.
  const NEWS_TIMEOUT = 12000;
  const loadLatestNews = async (api, limit) => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), NEWS_TIMEOUT);
    try {
      const res = await fetch(api, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page: 1, limit, sort: '-BuildDate' }),
        signal: ctl.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const articles = Array.isArray(json?.data?.data) ? json.data.data : [];
      return { articles, total: Number(json?.data?.total) || 0 };
    } finally {
      clearTimeout(timer);
    }
  };
  // 2026-12-03 06:58:31 -> 2026/12/03 (read from the text itself, so no time zone can shift the day).
  const newsDate = (value) => {
    const m = String(value ?? '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    const d = m ? null : new Date(value);
    const parts = m ? [m[1], m[2], m[3]] : d && !Number.isNaN(d.getTime()) ? [String(d.getFullYear()), String(d.getMonth() + 1), String(d.getDate())] : null;
    return parts ? parts.map((x, i) => (i ? x.padStart(2, '0') : x)) : null;
  };
  const cut = (text, max) => {
    const chars = Array.from(String(text ?? '').replace(/\s+/g, ' ').trim());
    return chars.length > max ? chars.slice(0, max).join('').trimEnd() + '…' : chars.join('');
  };
  // A relative address is read against the company site; http is upgraded to https and anything else is dropped.
  const absUrl = (value, site) => {
    const raw = String(value ?? '').trim();
    if (!raw) return '';
    try {
      const url = new URL(raw, site);
      if (url.protocol === 'http:') url.protocol = 'https:';
      return url.protocol === 'https:' ? url.href : '';
    } catch { return ''; }
  };
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const newsCard = (a, opts) => {
    const li = document.createElement('li');
    const link = el('a', 'ncard');
    link.href = absUrl(a?.url, opts.site) || opts.all;
    link.target = '_blank';
    link.rel = 'noopener';
    if (opts.lang) link.lang = opts.lang;
    const fig = el('figure', 'ncard__img');
    const placeholder = () => {
      fig.textContent = '';
      fig.classList.add('ncard__img--ph');
      if (opts.ph) { const logo = el('img'); logo.src = opts.ph; logo.alt = ''; logo.width = 244; logo.height = 256; fig.append(logo); }
    };
    const cover = absUrl(a?.fileInfo?.[0]?.files?.[0]?.url, opts.site);
    if (cover) {
      const img = el('img');
      img.src = cover; img.alt = ''; img.width = 800; img.height = 500; img.loading = 'lazy'; img.decoding = 'async';
      img.addEventListener('error', placeholder, { once: true });
      fig.append(img);
    } else placeholder();
    link.append(fig);
    const ymd = newsDate(a?.buildDate);
    if (ymd) { const time = el('time', '', ymd.join('/')); time.dateTime = ymd.join('-'); link.append(time); }
    link.append(el('h3', '', String(a?.title ?? '').trim()));
    const intro = cut(a?.introduction, 54);
    if (intro) link.append(el('p', '', intro));
    li.append(link);
    return li;
  };
  const showNews = async (track) => {
    const state = track.closest('section')?.querySelector('[data-news-state]');
    const say = (msg) => { track.hidden = true; track.removeAttribute('aria-busy'); if (state) { state.textContent = msg; state.classList.add('is-shown'); } };
    const opts = { site: track.dataset.newsSite || 'https://www.itainctw.com/', all: track.dataset.newsAll || '', ph: track.dataset.newsPh || '', lang: track.dataset.newsLang || '' };
    let articles;
    try {
      ({ articles } = await loadLatestNews(track.dataset.newsApi, Number(track.dataset.newsLimit) || 5));
    } catch {
      say(state?.dataset.msgError || '');
      return false;
    }
    const list = articles.filter((a) => a && String(a.title ?? '').trim());
    if (!list.length) { say(state?.dataset.msgEmpty || ''); return false; }
    track.replaceChildren(...list.map((a) => newsCard(a, opts)));
    track.removeAttribute('aria-busy');
    if (state) state.textContent = '';
    return true;
  };

  // Carousels: a native scroller that advances itself every few seconds. Each slide's place is measured from the
  // first slide, so the result never depends on how the browser reports the CSS scroll padding.
  for (const car of document.querySelectorAll('[data-car]')) {
    const track = car.querySelector('.car__track');
    const btns = car.querySelector('.car__btns');
    const dotsBox = car.querySelector('.car__dots');
    const play = car.querySelector('[data-car-play]');
    if (!track || !btns) continue;
    const isNews = 'newsApi' in track.dataset;
    let ready = !isNews;
    btns.hidden = !ready;
    let paused = reduce.matches, hold = false, visible = !('IntersectionObserver' in window), timer = 0, dots = [];
    const slides = () => [...track.children];
    const max = () => Math.max(0, track.scrollWidth - track.clientWidth);
    const pos = (el) => { const s = slides(); return s.length ? Math.min(max(), Math.max(0, el.offsetLeft - s[0].offsetLeft)) : 0; };
    const current = () => {
      let best = 0, d = Infinity;
      slides().forEach((el, i) => { const x = Math.abs(pos(el) - track.scrollLeft); if (x < d - 1) { d = x; best = i; } });
      return best;
    };
    const atEnd = () => track.scrollLeft >= max() - 4;
    const go = (i) => {
      const s = slides();
      if (!s.length) return;
      const k = (i + s.length) % s.length, left = pos(s[k]), from = track.scrollLeft;
      track.scrollTo({ left, behavior: reduce.matches ? 'auto' : 'smooth' });
      // If a host page swallows smooth scrolling, jump instead.
      setTimeout(() => { if (Math.abs(track.scrollLeft - from) < 2 && Math.abs(left - from) > 2) track.scrollLeft = left; }, 700);
    };
    const step = (dir) => {
      const s = slides();
      if (dir > 0 && atEnd()) return go(0);
      if (dir < 0 && track.scrollLeft <= 2) return go(s.length - 1);
      let k = current() + dir;
      while (dir > 0 && k < s.length - 1 && pos(s[k]) <= track.scrollLeft + 2) k++;
      go(k);
    };
    const buildDots = () => {
      dotsBox.innerHTML = '';
      dots = slides().map((el, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        const name = el.querySelector('h3');
        b.setAttribute('aria-label', `${i + 1} / ${slides().length}${name ? ' ' + name.textContent : ''}`);
        b.addEventListener('click', () => { go(i); tick(); });
        dotsBox.append(b);
        return b;
      });
      dotsBox.hidden = false;
      mark();
    };
    const mark = () => { const c = atEnd() ? slides().length - 1 : current(); dots.forEach((b, i) => b.setAttribute('aria-current', String(i === c))); };
    const setPlay = () => {
      play.setAttribute('aria-pressed', String(paused));
      play.setAttribute('aria-label', paused ? play.dataset.labelPlay : play.dataset.labelPause);
      play.querySelectorAll('svg')[0].style.display = paused ? 'none' : '';
      play.querySelectorAll('svg')[1].style.display = paused ? '' : 'none';
    };
    const tick = () => { clearTimeout(timer); if (ready && !paused && !hold && visible && !document.hidden) timer = setTimeout(() => { step(1); tick(); }, 4000); };
    btns.addEventListener('click', (e) => {
      const b = e.target.closest('[data-car-step]');
      if (b) { step(Number(b.dataset.carStep)); tick(); }
    });
    play.addEventListener('click', () => { paused = !paused; setPlay(); tick(); });
    track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); tick(); } });
    // Pause while someone reads with the keyboard or swipes; the pause button stops it for good.
    const holdOn = () => { hold = true; clearTimeout(timer); };
    const holdOff = () => { hold = false; tick(); };
    track.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) holdOn(); });
    track.addEventListener('focusout', (e) => { if (!track.contains(e.relatedTarget)) holdOff(); });
    track.addEventListener('touchstart', holdOn, { passive: true }); track.addEventListener('touchend', () => setTimeout(holdOff, 2500), { passive: true });
    let raf = 0;
    track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(mark); }, { passive: true });
    if (!visible) new IntersectionObserver((en) => { visible = en[0].isIntersecting; tick(); }, { threshold: 0.2 }).observe(track);
    // Slides with nothing to click (the review cards) are hidden while wholly outside the track, so a screen reader
    // reads the cards on screen; each one shows again as it scrolls into view.
    if (!isNews && !track.querySelector('a, button, input') && 'IntersectionObserver' in window) {
      const off = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-off', !e.isIntersecting)), { root: track, rootMargin: '0px 32px' });
      slides().forEach((el) => off.observe(el));
    }
    document.addEventListener('visibilitychange', tick);
    setPlay();
    if (ready) { buildDots(); tick(); }
    if (isNews) showNews(track).then((ok) => { if (!ok) return; ready = true; btns.hidden = false; track.scrollLeft = 0; buildDots(); tick(); });
  }

  // Banner figures: once the row is in view, each number climbs from 0 in its own steps (50, 50, 5 and 1) and all of
  // them land together, five seconds after they start. Reduced motion shows the final figures straight away.
  const statsRow = document.querySelector('[data-stats]');
  if (statsRow) {
    const COUNT_MS = 5000;
    const nums = [...statsRow.querySelectorAll('[data-count-to]')].map((el) => {
      const to = Number(el.dataset.countTo) || 0, step = Number(el.dataset.countStep) || 1;
      return { el, to, step, steps: Math.max(1, Math.ceil(to / step)) };
    });
    const reveal = () => statsRow.querySelectorAll('.stats__val').forEach((v) => v.classList.add('is-live'));
    const paint = (elapsed) => nums.forEach((n) => {
      const k = elapsed >= COUNT_MS ? n.steps : Math.floor((elapsed * n.steps) / COUNT_MS);
      n.el.textContent = String(Math.min(n.to, k * n.step));
    });
    if (reduce.matches || !('IntersectionObserver' in window)) { paint(COUNT_MS); reveal(); }
    else {
      paint(0); reveal();
      const run = () => {
        if (document.hidden) { document.addEventListener('visibilitychange', run, { once: true }); return; }
        const t0 = performance.now();
        const frame = (now) => { const e = now - t0; paint(e); if (e < COUNT_MS) requestAnimationFrame(frame); };
        requestAnimationFrame(frame);
      };
      const io = new IntersectionObserver((es) => { if (!es[0].isIntersecting) return; io.disconnect(); run(); }, { threshold: 0.5 });
      io.observe(statsRow);
    }
  }

  // Review cards: a long quote steps its type down, half a pixel at a time, until the name line fits at the foot of
  // the square card. Measured again when the fonts arrive and when the window changes size.
  const quotes = [...document.querySelectorAll('.review blockquote')];
  if (quotes.length) {
    const fitQuotes = () => {
      for (const q of quotes) {
        const p = q.firstElementChild;
        if (!p) continue;
        p.style.fontSize = '';
        let size = parseFloat(getComputedStyle(p).fontSize);
        const min = Math.max(11, size * 0.6);
        while (q.scrollHeight > q.clientHeight + 1 && size > min) { size -= 0.5; p.style.fontSize = `${size}px`; }
      }
    };
    let fitRaf = 0;
    const refit = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitQuotes); };
    fitQuotes();
    document.fonts?.ready.then(refit);
    addEventListener('resize', refit, { passive: true });
  }

  // AI support bubble: the chat page loads in a panel the first time it opens.
  const chat = document.querySelector('[data-chat]');
  if (chat) {
    const fab = chat.querySelector('.chat__fab');
    const panel = chat.querySelector('.chat__panel');
    const frame = panel.querySelector('iframe');
    const set = (open) => {
      panel.hidden = !open;
      fab.setAttribute('aria-expanded', String(open));
      chat.toggleAttribute('data-open', open);
      if (open && !frame.src) frame.src = frame.dataset.src;
      if (open) panel.querySelector('[data-chat-close]').focus(); else fab.focus();
    };
    fab.addEventListener('click', () => set(panel.hidden));
    panel.querySelector('[data-chat-close]').addEventListener('click', () => set(false));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) set(false); });
  }

  const pops = () => document.querySelectorAll('details.pop[open]');
  document.addEventListener('click', (e) => { for (const d of pops()) if (!d.contains(e.target)) d.open = false; });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    for (const d of pops()) { d.open = false; d.querySelector('summary').focus(); }
  });
  for (const a of document.querySelectorAll('.menu a')) a.addEventListener('click', () => { a.closest('details').open = false; });
}

// The film: muted autoplay on a loop. It starts once the page has finished loading (so it never slows the first view),
// or as soon as the visitor scrolls near it, whichever comes first.
{
  const film = document.querySelector('.video iframe[data-src]');
  if (film) {
    const start = () => { if (!film.getAttribute('src')) film.src = film.dataset.src; };
    const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 1200));
    if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { start(); io.disconnect(); } }, { rootMargin: '800px 0px' });
      io.observe(film);
    }
  }
}
{
  // The banner animation rests while it is off screen.
  const wl = document.querySelector('[data-wl]');
  if (wl && 'IntersectionObserver' in window) new IntersectionObserver((es) => wl.classList.toggle('wl--paused', !es[0].isIntersecting)).observe(wl);
}
{
  // The AI backdrop rests while it is off screen.
  const ai = document.querySelector('.well.ai');
  if (ai && 'IntersectionObserver' in window) new IntersectionObserver((es) => ai.classList.toggle('ai--paused', !es[0].isIntersecting)).observe(ai);
}

// The device orbit under the outcomes heading rests while it is off screen.
{ const dv = document.querySelector('[data-devs]'); if (dv && 'IntersectionObserver' in window) new IntersectionObserver((es) => dv.classList.toggle('devs--paused', !es[0].isIntersecting)).observe(dv); }
