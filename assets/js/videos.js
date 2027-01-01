/**
 * MaviŞeftali - Data-Driven Pixel-Art Videos Module
 *
 * Yeni bir video eklemek için aşağıdaki VIDEOS dizisine bir nesne eklemeniz yeterlidir.
 * Dizi boşken otomatik olarak tatlı retro CRT televizyon "Çok yakında" görünümü gösterilir.
 * Video eklendiğinde 16:9 piksel kart ızgarası ve tıklayınca açılan Modal Lightbox otomatik aktif olur.
 */

const VIDEOS = [
  /*
  // --- YOUTUBE ÖRNEĞİ ---
  {
    title: 'AeroVersus Oynanış Fragmanı',
    platform: 'youtube', // 'youtube' | 'tiktok' | 'instagram'
    thumbnail: 'https://img.youtube.com/vi/VIDEO_ID/hqdefault.jpg',
    url: 'https://www.youtube.com/watch?v=VIDEO_ID',
    embedUrl: 'https://www.youtube.com/embed/VIDEO_ID?autoplay=1&rel=0',
  },

  // --- TIKTOK ÖRNEĞİ ---
  {
    title: 'Draw Memory Geliştirme Günlüğü',
    platform: 'tiktok',
    thumbnail: 'assets/images/tiktok-kapak.png',
    url: 'https://www.tiktok.com/@gorkemulker/video/VIDEO_ID',
    embedUrl: 'https://www.tiktok.com/embed/v2/VIDEO_ID',
  },

  // --- INSTAGRAM ÖRNEĞİ ---
  {
    title: 'Yeni Uçak Tasarımı Piksel Art',
    platform: 'instagram',
    thumbnail: 'assets/images/instagram-kapak.png',
    url: 'https://www.instagram.com/reel/REEL_CODE/',
    embedUrl: '', // Gömme kısıtlıysa boş bırakın; modal doğrudan "Instagram'da Aç" butonu gösterir.
  },
  */
];

(() => {
  const root = document.getElementById('videos-root');
  if (!root) {
    return;
  }

  const SOCIAL_URLS = {
    youtube: 'https://www.youtube.com/@gorkemulker',
    tiktok: 'https://www.tiktok.com/@gorkemulker?lang=tr-TR',
    instagram: 'https://www.instagram.com/gorkemulkeeer/',
  };

  const PLATFORM_META = {
    youtube: { label: 'YouTube', cls: 'is-youtube' },
    tiktok: { label: 'TikTok', cls: 'is-tiktok' },
    instagram: { label: 'Instagram', cls: 'is-instagram' },
  };

  const I18N = {
    tr: {
      emptyTitle: 'Yeni videolar çok yakında burada!',
      emptyDesc: 'Oyun fragmanları, geliştirici günlükleri ve piksel art paylaşımları için kanallarıma göz atabilirsin.',
      noSignal: 'SİNYAL YOK',
      openOn: (platformLabel) => `${platformLabel}'da Aç`,
      playVideo: (title) => `${title} videosunu oynat`,
      closeModal: 'Video penceresini kapat',
      fallbackNote: 'Bu platform videoyu sayfa içinde gömmeye izin vermiyor olabilir. Aşağıdaki butonla doğrudan orijinal gönderiyi açabilirsin.',
    },
    en: {
      emptyTitle: 'Videos coming soon!',
      emptyDesc: 'Follow my channels for upcoming game trailers, devlogs, and pixel-art peeks.',
      noSignal: 'NO SIGNAL',
      openOn: (platformLabel) => `Open on ${platformLabel}`,
      playVideo: (title) => `Play video: ${title}`,
      closeModal: 'Close video dialog',
      fallbackNote: 'This platform may restrict inline embedding. Use the button below to open the original post directly.',
    },
  };

  const getLang = () => (document.documentElement.lang === 'tr' ? 'tr' : 'en');

  const getPlatformMeta = (platform) => {
    const key = String(platform || '').toLowerCase().trim();
    return PLATFORM_META[key] || { label: 'Video', cls: 'is-youtube' };
  };

  const deriveEmbedUrl = (video) => {
    if (video.embedUrl && String(video.embedUrl).trim()) {
      return String(video.embedUrl).trim();
    }
    const raw = String(video.url || '').trim();
    if (!raw) {
      return '';
    }
    // Auto-convert common YouTube links
    const ytMatch = raw.match(
      /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
    );
    if (ytMatch && ytMatch[1]) {
      return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
    }
    return '';
  };

  const escapeHtml = (value) =>
    String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  // CRT Static Canvas Animation (only active when VIDEOS is empty)
  let crtRafId = null;
  let crtLastTick = 0;

  const stopCrtAnimation = () => {
    if (crtRafId !== null) {
      window.cancelAnimationFrame(crtRafId);
      crtRafId = null;
    }
  };

  const startCrtAnimation = (crtCanvas) => {
    stopCrtAnimation();
    if (!crtCanvas || !crtCanvas.getContext) {
      return;
    }
    const ctx = crtCanvas.getContext('2d');
    if (!ctx) {
      return;
    }
    const w = crtCanvas.width;
    const h = crtCanvas.height;
    const bars = ['#0F5A78', '#23A8C4', '#5CE1E6', '#FFD23F', '#FF7E54', '#FF5E8E', '#D95BFF'];
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const drawCrtFrame = (tick) => {
      // Soft retro stepped color bars
      const barW = Math.ceil(w / bars.length);
      for (let i = 0; i < bars.length; i++) {
        ctx.fillStyle = bars[i];
        ctx.fillRect(i * barW, 0, barW, h);
      }

      // Cozy subtle static speckles
      for (let s = 0; s < 42; s++) {
        const sx = Math.floor(Math.random() * w);
        const sy = Math.floor(Math.random() * h);
        ctx.fillStyle = s % 2 === 0 ? 'rgba(255, 251, 242, 0.55)' : 'rgba(29, 34, 56, 0.25)';
        ctx.fillRect(sx, sy, 2, 1);
      }

      // Scanline bars
      ctx.fillStyle = 'rgba(29, 34, 56, 0.14)';
      for (let y = 0; y < h; y += 2) {
        ctx.fillRect(0, y, w, 1);
      }

      // Dark center signal ribbon
      ctx.fillStyle = '#1D2238';
      ctx.fillRect(8, Math.floor(h / 2) - 5, w - 16, 11);

      // Blinking peach indicator dot
      const blink = Math.floor(tick / 550) % 2 === 0;
      ctx.fillStyle = blink ? '#FF9666' : '#5EC47F';
      ctx.fillRect(11, Math.floor(h / 2) - 2, 4, 4);

      // Simple pixel "bars" next to dot to echo "NO SIGNAL" cleanly at tiny res
      ctx.fillStyle = '#FFFBF2';
      for (let bx = 19; bx < w - 12; bx += 4) {
        ctx.fillRect(bx, Math.floor(h / 2) - 1, 2, 2);
      }
    };

    drawCrtFrame(0);
    if (reduced) {
      return;
    }

    const loop = (now) => {
      if (!document.body.contains(crtCanvas)) {
        stopCrtAnimation();
        return;
      }
      if (now - crtLastTick > 110) {
        crtLastTick = now;
        drawCrtFrame(now);
      }
      crtRafId = window.requestAnimationFrame(loop);
    };
    crtRafId = window.requestAnimationFrame(loop);
  };

  // Modal Lightbox management
  const modalBackdrop = document.getElementById('video-modal-backdrop');
  const modal = document.getElementById('video-modal');
  const modalTitle = document.getElementById('video-modal-title');
  const modalBadge = document.getElementById('video-modal-badge');
  const modalClose = document.getElementById('video-modal-close');
  const modalStage = document.getElementById('video-modal-stage');
  const modalOpenLink = document.getElementById('video-modal-open-link');
  let lastTriggerEl = null;

  const isModalOpen = () => modal && modal.classList.contains('is-open');

  const closeModal = () => {
    if (!modal || !modalBackdrop || !isModalOpen()) {
      return;
    }
    modal.classList.remove('is-open');
    modalBackdrop.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    modalBackdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');

    // Clear iframe immediately to stop playback
    if (modalStage) {
      const iframe = modalStage.querySelector('iframe');
      if (iframe) {
        iframe.src = '';
      }
      modalStage.innerHTML = '';
    }

    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus({ preventScroll: true });
      lastTriggerEl = null;
    }
  };

  const openModal = (video, triggerEl) => {
    if (!modal || !modalBackdrop || !modalStage) {
      return;
    }
    const lang = getLang();
    const copy = I18N[lang];
    const meta = getPlatformMeta(video.platform);
    const embedUrl = deriveEmbedUrl(video);
    const originalUrl = String(video.url || '').trim();

    lastTriggerEl = triggerEl || null;

    if (modalTitle) {
      modalTitle.textContent = video.title || meta.label;
    }
    if (modalBadge) {
      modalBadge.textContent = meta.label;
      modalBadge.className = `video-platform-badge ${meta.cls}`;
    }
    if (modalClose) {
      modalClose.setAttribute('aria-label', copy.closeModal);
    }

    modalStage.innerHTML = '';
    if (embedUrl) {
      const iframe = document.createElement('iframe');
      iframe.className = 'video-modal-iframe';
      iframe.src = embedUrl;
      iframe.title = video.title || meta.label;
      iframe.allow =
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      modalStage.appendChild(iframe);
    } else {
      const fallback = document.createElement('div');
      fallback.className = 'video-modal-fallback';
      if (video.thumbnail) {
        const img = document.createElement('img');
        img.src = video.thumbnail;
        img.alt = video.title || meta.label;
        img.className = 'video-modal-fallback-img';
        fallback.appendChild(img);
      }
      const p = document.createElement('p');
      p.className = 'video-modal-fallback-text';
      p.textContent = copy.fallbackNote;
      fallback.appendChild(p);
      modalStage.appendChild(fallback);
    }

    if (modalOpenLink) {
      if (originalUrl) {
        modalOpenLink.href = originalUrl;
        modalOpenLink.textContent = copy.openOn(meta.label);
        modalOpenLink.hidden = false;
      } else {
        modalOpenLink.hidden = true;
      }
    }

    modal.classList.add('is-open');
    modalBackdrop.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    modalBackdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    if (modalClose) {
      window.setTimeout(() => modalClose.focus({ preventScroll: true }), 40);
    }
  };

  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', closeModal);
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isModalOpen()) {
      event.preventDefault();
      closeModal();
    }
  });

  // Render either Empty CRT State or Video Card Grid
  const render = () => {
    const lang = getLang();
    const copy = I18N[lang];

    if (!Array.isArray(VIDEOS) || VIDEOS.length === 0) {
      root.innerHTML = `
        <div class="crt-empty-card">
          <div class="crt-tv-wrap" aria-hidden="true">
            <div class="crt-antennas">
              <span class="crt-antenna crt-antenna--left"></span>
              <span class="crt-antenna crt-antenna--right"></span>
            </div>
            <div class="crt-bezel">
              <div class="crt-screen-frame">
                <canvas class="crt-screen-canvas" width="64" height="42"></canvas>
                <span class="crt-signal-tag">${escapeHtml(copy.noSignal)}</span>
              </div>
              <div class="crt-controls">
                <span class="crt-knob crt-knob--peach"></span>
                <span class="crt-knob crt-knob--green"></span>
                <span class="crt-speaker"></span>
              </div>
            </div>
            <div class="crt-feet">
              <span class="crt-foot"></span>
              <span class="crt-foot"></span>
            </div>
          </div>

          <h3 class="crt-empty-title">${escapeHtml(copy.emptyTitle)}</h3>
          <p class="crt-empty-desc">${escapeHtml(copy.emptyDesc)}</p>

          <div class="crt-channel-badges">
            <a href="${SOCIAL_URLS.youtube}" class="px-btn px-btn--sm px-btn--youtube" target="_blank" rel="noopener noreferrer">YouTube</a>
            <a href="${SOCIAL_URLS.tiktok}" class="px-btn px-btn--sm px-btn--tiktok" target="_blank" rel="noopener noreferrer">TikTok</a>
            <a href="${SOCIAL_URLS.instagram}" class="px-btn px-btn--sm px-btn--instagram" target="_blank" rel="noopener noreferrer">Instagram</a>
          </div>
        </div>
      `;
      startCrtAnimation(root.querySelector('.crt-screen-canvas'));
      return;
    }

    stopCrtAnimation();
    const grid = document.createElement('div');
    grid.className = 'videos-grid';

    VIDEOS.forEach((video) => {
      const meta = getPlatformMeta(video.platform);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'video-card';
      card.setAttribute('aria-label', copy.playVideo(video.title || meta.label));

      const thumbHtml = video.thumbnail
        ? `<img src="${escapeHtml(video.thumbnail)}" alt="${escapeHtml(video.title || meta.label)}" class="video-thumb-img" loading="lazy">`
        : `<div class="video-thumb-placeholder" aria-hidden="true"></div>`;

      card.innerHTML = `
        <div class="video-thumb-wrap">
          ${thumbHtml}
          <span class="video-platform-badge ${meta.cls}">${escapeHtml(meta.label)}</span>
          <span class="video-play-btn" aria-hidden="true">
            <svg viewBox="0 0 16 16" shape-rendering="crispEdges">
              <rect x="4" y="2" width="2" height="12" fill="#1d2238"/>
              <rect x="6" y="3" width="2" height="10" fill="#1d2238"/>
              <rect x="8" y="4" width="2" height="8" fill="#1d2238"/>
              <rect x="10" y="5" width="2" height="6" fill="#1d2238"/>
              <rect x="12" y="6" width="2" height="4" fill="#1d2238"/>
              <rect x="5" y="4" width="2" height="8" fill="#fffbf2"/>
              <rect x="7" y="5" width="2" height="6" fill="#fffbf2"/>
              <rect x="9" y="6" width="2" height="4" fill="#fffbf2"/>
              <rect x="11" y="7" width="1" height="2" fill="#fffbf2"/>
            </svg>
          </span>
        </div>
        <div class="video-card-title">${escapeHtml(video.title || meta.label)}</div>
      `;

      card.addEventListener('click', () => openModal(video, card));
      grid.appendChild(card);
    });

    root.innerHTML = '';
    root.appendChild(grid);
  };

  document.addEventListener('maviseftali:langchange', render);
  render();
})();
