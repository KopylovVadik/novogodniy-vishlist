(() => {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // На iPhone без этого не срабатывает :active у ссылок (эффект нажатия на карточку).
  document.addEventListener('touchstart', () => {}, { passive: true });

  /* ================= Снег ================= */

  function initSnow() {
    const canvas = $('#snow');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let flakes = [];
    let last = 0;
    let running = true;

    const makeFlake = (anywhere) => {
      const r = Math.pow(Math.random(), 2) * 2.3 + 0.6;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -r * 2,
        r,
        vy: (14 + r * 14 + Math.random() * 10) * (reduceMotion ? 0.35 : 1),
        sway: 8 + Math.random() * 22,
        freq: 0.35 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.3 + Math.random() * 0.6,
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const nw = Math.round(rect.width);
      const nh = Math.round(rect.height);
      // На iPhone высота «прыгает» при скрытии адресной строки: не пересоздаём холст по мелочам.
      if (flakes.length && nw === w && Math.abs(nh - h) < 160) return;
      w = nw;
      h = nh;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const target = Math.round(Math.max(40, Math.min(140, (w * h) / 6500)) * (reduceMotion ? 0.4 : 1));
      while (flakes.length < target) flakes.push(makeFlake(true));
      flakes.length = target;
    };

    const frame = (t) => {
      if (!running) return;
      const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
      last = t;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.phase += f.freq * dt;
        if (f.y - f.r > h) {
          f.y = -f.r * 2;
          f.x = Math.random() * w;
        }
        const x = f.x + Math.sin(f.phase) * f.sway;
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    };

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
      running = !document.hidden;
      if (running) {
        last = 0;
        requestAnimationFrame(frame);
      }
    });
    requestAnimationFrame(frame);
  }

  /* ================= Гирлянда ================= */

  function initGarland() {
    const host = $('#garland');
    const sags = 2;
    const depth = 20;
    const bulbs = 16;
    const colors = ['#f5d48b', '#ff5a5f', '#4fd1a0', '#7cc4ff', '#ffb35c'];

    let path = 'M0,2';
    for (let i = 0; i < sags; i++) {
      const x0 = (100 / sags) * i;
      const x1 = (100 / sags) * (i + 1);
      path += ` Q${(x0 + x1) / 2},${2 + depth * 2} ${x1},2`;
    }
    host.innerHTML =
      `<svg viewBox="0 0 100 34" preserveAspectRatio="none">` +
      `<path d="${path}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>` +
      `</svg>`;

    for (let k = 0; k < bulbs; k++) {
      const x = (k + 0.5) / bulbs;
      const u = (x * sags) % 1;
      const y = 2 + depth * 4 * u * (1 - u);
      const b = document.createElement('span');
      b.className = 'bulb';
      b.style.left = `${x * 100}%`;
      b.style.top = `${y + 1}px`;
      b.style.setProperty('--c', colors[k % colors.length]);
      b.style.setProperty('--t', `${1.6 + Math.random() * 1.6}s`);
      b.style.setProperty('--delay', `${-Math.random() * 3}s`);
      host.appendChild(b);
    }
  }

  /* ================= Отсчёт до Нового года ================= */

  function plural(n, one, few, many) {
    const m10 = n % 10;
    const m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }

  function initCountdown() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const newYear = new Date(now.getFullYear() + 1, 0, 1);
    const days = Math.round((newYear - today) / 86400000);

    let text;
    if (now.getMonth() === 0 && now.getDate() <= 10) text = '🥂 С Новым годом!';
    else if (days === 1) text = '🥂 Новый год уже этой ночью!';
    else text = `🎄 До Нового года ${days} ${plural(days, 'день', 'дня', 'дней')}`;
    $('#countdown').textContent = text;
  }

  /* ================= Список желаний ================= */

  const ARROW_SVG =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  let musicTitle = '';

  function span(className, text) {
    const el = document.createElement('span');
    el.className = className;
    el.textContent = text;
    return el;
  }

  function renderTitle(title) {
    const h1 = $('#title');
    const words = String(title).trim().split(/\s+/);
    const last = words.pop();
    h1.textContent = words.length ? `${words.join(' ')} ` : '';
    const em = document.createElement('em');
    em.textContent = last;
    h1.appendChild(em);
  }

  function render(data) {
    if (data.title) {
      renderTitle(data.title);
      document.title = `${data.title} 🎄`;
    }
    if (data.subtitle) $('#subtitle').textContent = data.subtitle;
    if (data.musicTitle) musicTitle = data.musicTitle;
    if (data.youtube) setupMusic(data.youtube);

    const list = $('#wishes');
    list.textContent = '';
    const wishes = Array.isArray(data.wishes) ? data.wishes : [];

    if (!wishes.length) {
      const li = document.createElement('li');
      li.className = 'wish wishes-empty';
      li.textContent = 'Список скоро появится ✨';
      list.appendChild(li);
      return;
    }

    wishes.forEach((wish, i) => {
      const link = typeof wish.link === 'string' ? wish.link.trim() : '';
      const isLink = /^https?:\/\//i.test(link);

      const li = document.createElement('li');
      li.className = 'wish';
      li.style.setProperty('--i', i);

      const card = document.createElement(isLink ? 'a' : 'div');
      card.className = 'wish-link';
      card.style.setProperty('--i', i);
      if (isLink) {
        card.href = link;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
      }

      card.appendChild(span('wish-emoji', wish.emoji || '🎁'));

      const body = document.createElement('span');
      body.className = 'wish-body';
      body.appendChild(span('wish-title', wish.title || 'Без названия'));
      if (wish.note) body.appendChild(span('wish-note', wish.note));
      if (wish.price) body.appendChild(span('wish-price', wish.price));
      card.appendChild(body);

      if (isLink) {
        const arrow = document.createElement('span');
        arrow.className = 'wish-arrow';
        arrow.innerHTML = ARROW_SVG;
        card.appendChild(arrow);
      }

      li.appendChild(card);
      list.appendChild(li);
    });
  }

  async function loadWishes() {
    try {
      const res = await fetch('wishes.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      render(await res.json());
    } catch (err) {
      console.error('Не удалось загрузить wishes.json:', err);
      render({ wishes: [] });
    }
  }

  /* ================= Музыка (YouTube) ================= */

  const musicBtn = $('#music');
  const toast = $('#toast');
  const playerCard = $('#playerCard');

  let ytIds = [];
  let ytIndex = 0;
  let player = null;
  let playerReady = false;
  let wantPlay = false;
  let isPlaying = false;
  let everPlayed = false;
  let resumeOnReturn = false;
  let tapCheckTimer = 0;

  function parseYouTubeId(value) {
    const s = String(value || '').trim();
    if (/^[\w-]{11}$/.test(s)) return s;
    const m = s.match(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
    return m ? m[1] : null;
  }

  function showToast() {
    if (!musicTitle) return;
    $('#toastText').textContent = musicTitle;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 4500);
  }

  function hidePlayer() {
    playerCard.hidden = true;
    musicBtn.classList.remove('visible');
  }

  function setupMusic(youtube) {
    const list = (Array.isArray(youtube) ? youtube : [youtube]).map(parseYouTubeId).filter(Boolean);
    if (!list.length) return;
    ytIds = list;
    $('#playerTitle').textContent = musicTitle || 'Новогодняя музыка';
    playerCard.hidden = false;

    window.onYouTubeIframeAPIReady = createPlayer;
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = hidePlayer; // YouTube недоступен: страница работает без музыки
    document.head.appendChild(script);
  }

  function createPlayer() {
    player = new window.YT.Player('ytPlayer', {
      host: 'https://www.youtube-nocookie.com',
      videoId: ytIds[0],
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1, fs: 0 },
      events: { onReady, onStateChange, onError },
    });
  }

  function onReady() {
    playerReady = true;
    if (wantPlay) tryPlay();
  }

  function onStateChange(e) {
    const S = window.YT.PlayerState;
    if (e.data === S.PLAYING) {
      isPlaying = true;
      clearTimeout(tapCheckTimer);
      playerCard.classList.remove('needs-tap');
      playerCard.classList.add('playing');
      musicBtn.classList.add('visible');
      musicBtn.classList.remove('paused');
      if (!everPlayed) {
        everPlayed = true;
        showToast();
      }
    } else if (e.data === S.PAUSED || e.data === S.ENDED) {
      isPlaying = false;
      playerCard.classList.remove('playing');
      musicBtn.classList.add('paused');
      if (e.data === S.ENDED) {
        // по кругу
        player.seekTo(0, true);
        player.playVideo();
      }
    }
  }

  // 100: видео удалено, 101/150: владелец запретил встраивание, 2/5: прочие ошибки
  function onError() {
    if (ytIndex < ytIds.length - 1) {
      ytIndex += 1;
      if (wantPlay) player.loadVideoById(ytIds[ytIndex]);
      else player.cueVideoById(ytIds[ytIndex]);
      if (wantPlay) scheduleTapCheck();
    } else {
      hidePlayer();
    }
  }

  // Если звук так и не пошёл (обычно на iPhone), просим нажать ▶ в самом плеере.
  function scheduleTapCheck() {
    clearTimeout(tapCheckTimer);
    tapCheckTimer = setTimeout(() => {
      if (!isPlaying && !playerCard.hidden) playerCard.classList.add('needs-tap');
    }, 1800);
  }

  function tryPlay() {
    if (!playerReady) return;
    try {
      player.unMute();
      player.setVolume(100);
      player.playVideo();
    } catch (err) {
      console.error(err);
    }
    scheduleTapCheck();
  }

  // Вызывается при открытии подарка.
  function startMusic() {
    if (!ytIds.length) return;
    wantPlay = true;
    if (playerReady) tryPlay();
    else scheduleTapCheck();
  }

  musicBtn.addEventListener('click', () => {
    if (!playerReady) return;
    if (isPlaying) player.pauseVideo();
    else player.playVideo();
  });

  // Музыка затихает, когда друг ушёл по ссылке, и продолжается, когда он вернулся.
  document.addEventListener('visibilitychange', () => {
    if (!playerReady) return;
    if (document.hidden) {
      resumeOnReturn = isPlaying;
      if (isPlaying) player.pauseVideo();
    } else if (resumeOnReturn) {
      resumeOnReturn = false;
      player.playVideo();
    }
  });

  /* ================= Открытие подарка ================= */

  function launchConfetti() {
    if (reduceMotion) return;
    const host = $('#confetti');
    const rect = $('#gift').getBoundingClientRect();
    host.style.left = `${rect.left + rect.width / 2}px`;
    host.style.top = `${rect.top + rect.height * 0.35}px`;

    const colors = ['#f5d48b', '#ff5a5f', '#4fd1a0', '#ffffff', '#7cc4ff', '#ffb35c'];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 42; i++) {
      const piece = document.createElement('i');
      const angle = ((-90 + (Math.random() - 0.5) * 170) * Math.PI) / 180;
      const dist = 110 + Math.random() * 220;
      piece.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      piece.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      piece.style.setProperty('--r', `${(Math.random() - 0.5) * 900}deg`);
      piece.style.setProperty('--c', colors[i % colors.length]);
      piece.style.setProperty('--w', `${5 + Math.random() * 5}px`);
      piece.style.setProperty('--h', `${8 + Math.random() * 7}px`);
      piece.style.setProperty('--delay', `${0.12 + Math.random() * 0.12}s`);
      frag.appendChild(piece);
    }
    host.appendChild(frag);
    setTimeout(() => { host.textContent = ''; }, 2000);
  }

  function initIntro() {
    const intro = $('#intro');
    let opened = false;

    const open = () => {
      if (opened) return;
      opened = true;

      startMusic();
      intro.classList.add('opening');
      launchConfetti();

      setTimeout(() => {
        document.body.classList.add('opened');
        document.body.classList.remove('locked');
        $('#page').removeAttribute('aria-hidden');
      }, 500);
      setTimeout(() => {
        intro.classList.add('hide');
        intro.setAttribute('aria-hidden', 'true');
      }, 650);
      setTimeout(() => intro.remove(), 1400);
    };

    intro.addEventListener('click', open);
    intro.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  }

  initSnow();
  initGarland();
  initCountdown();
  initIntro();
  loadWishes();
})();
