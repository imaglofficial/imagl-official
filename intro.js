(() => {
  let seen = false;
  try { seen = sessionStorage.getItem('imagl-intro-seen') === '1'; } catch {}
  if (seen) return;

  const root = document.documentElement;
  root.classList.add('intro-active');
  let overlay;
  let closed = false;
  let timer;
  let flightTimer;

  const close = () => {
    if (closed) return;
    closed = true;
    try { sessionStorage.setItem('imagl-intro-seen', '1'); } catch {}
    root.classList.remove('intro-active');
    clearTimeout(timer);
    clearTimeout(flightTimer);
    if (overlay) {
      overlay.classList.add('is-leaving');
      setTimeout(() => overlay?.remove(), 400);
    }
  };

  document.addEventListener('pointerdown', close, { once: true, capture: true });
  document.addEventListener('keydown', close, { once: true, capture: true });

  document.addEventListener('DOMContentLoaded', () => {
    if (closed) return;
    overlay = document.createElement('div');
    overlay.className = 'brand-intro';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-label', 'IMAGL OFFICIAL loading');
    overlay.innerHTML = '<div class="brand-intro__content"><div class="brand-intro__mark"><img src="assets/imagl-official-logo.jpeg" alt=""></div><div class="brand-intro__title">IMAGL OFFICIAL</div><div class="brand-intro__skip">TAP ANYWHERE TO SKIP</div></div>';
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay?.classList.add('is-visible'));

    const target = document.querySelector('.site-header .brand-logo');
    const mark = overlay.querySelector('.brand-intro__mark');
    if (target && mark && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      flightTimer = setTimeout(() => {
        if (closed) return;
        const from = mark.getBoundingClientRect();
        const image = mark.querySelector('img').getBoundingClientRect();
        const to = target.getBoundingClientRect();
        const scale = Math.min(to.width / image.width, to.height / image.height);
        mark.style.setProperty('--fly-x', `${to.left - from.left - (image.left - from.left) * scale}px`);
        mark.style.setProperty('--fly-y', `${to.top - from.top - (image.top - from.top) * scale}px`);
        mark.style.setProperty('--fly-scale', String(scale));
        overlay.classList.add('is-docking');
        mark.classList.add('is-docking');
        setTimeout(close, 1000);
      }, 780);
    } else {
      timer = setTimeout(close, 1850);
    }
  }, { once: true });
})();
