/* ==========================================================================
   KATO.DSGN — INTERACCIONES VANILLA (< 10 KB, SIN RASTREO)
   ========================================================================== */
(() => {
  'use strict';

  const root = document.documentElement;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canHoverQuery = window.matchMedia('(hover: hover)');
  const isReducedMotion = () => reducedMotionQuery.matches;

  /* 1. TEMA DÍA / NOCHE + VIEW TRANSITIONS */
  const themeToggle = document.getElementById('theme-toggle');
  const metaThemeColor = document.getElementById('meta-theme-color');

  function applyTheme(nextTheme) {
    root.setAttribute('data-theme', nextTheme);
    localStorage.setItem('kato-theme', nextTheme);
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', nextTheme === 'dark' ? '#1A1A1A' : '#2363E5');
    }
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', (e) => {
      const current = root.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';

      root.classList.add('theme-transitioning');
      window.setTimeout(() => root.classList.remove('theme-transitioning'), 340);

      if (document.startViewTransition && !isReducedMotion()) {
        const rect = themeToggle.getBoundingClientRect();
        const x = e.clientX || rect.left + rect.width / 2;
        const y = e.clientY || rect.top + rect.height / 2;
        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );

        const transition = document.startViewTransition(() => applyTheme(next));
        transition.ready.then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`
              ]
            },
            {
              duration: 420,
              easing: 'cubic-bezier(.22, 1, .36, 1)',
              pseudoElement: '::view-transition-new(root)'
            }
          );
        }).catch(() => {});
      } else {
        applyTheme(next);
      }
    });
  }

  /* 2. NAV STICKY + SECCIÓN ACTIVA */
  const header = document.getElementById('site-header');
  const hero = document.getElementById('inicio');
  const navLinks = Array.from(document.querySelectorAll('.nav-link[data-section]'));
  const sections = navLinks
    .map((link) => document.getElementById(link.dataset.section))
    .filter(Boolean);

  if (header && hero && 'IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver(
      ([entry]) => {
        header.classList.toggle('scrolled', !entry.isIntersecting);
      },
      { rootMargin: '-72px 0px 0px 0px', threshold: 0 }
    );
    heroObserver.observe(hero);
  }

  if (sections.length && 'IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.dataset.section === id);
            });
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );
    sections.forEach((sec) => sectionObserver.observe(sec));
  }

  /* 3. BOTTOM SHEET MÓVIL CON FOCUS TRAP Y ESC */
  const openMenuBtn = document.getElementById('mobile-menu-open');
  const closeMenuBtn = document.getElementById('mobile-menu-close');
  const mobileSheet = document.getElementById('mobile-sheet');
  const sheetBackdrop = document.getElementById('sheet-backdrop');
  const sheetLinks = Array.from(document.querySelectorAll('.sheet-link'));
  let lastFocused = null;

  function getFocusable(container) {
    return Array.from(
      container.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function openSheet() {
    if (!mobileSheet || !sheetBackdrop) return;
    lastFocused = document.activeElement;
    mobileSheet.hidden = false;
    sheetBackdrop.hidden = false;
    requestAnimationFrame(() => {
      mobileSheet.classList.add('open');
      sheetBackdrop.classList.add('open');
    });
    if (openMenuBtn) openMenuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    const focusables = getFocusable(mobileSheet);
    if (focusables[0]) focusables[0].focus();
  }

  function closeSheet() {
    if (!mobileSheet || !sheetBackdrop) return;
    mobileSheet.classList.remove('open');
    sheetBackdrop.classList.remove('open');
    if (openMenuBtn) openMenuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    window.setTimeout(() => {
      mobileSheet.hidden = true;
      sheetBackdrop.hidden = true;
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }, 320);
  }

  if (openMenuBtn) openMenuBtn.addEventListener('click', openSheet);
  if (closeMenuBtn) closeMenuBtn.addEventListener('click', closeSheet);
  if (sheetBackdrop) sheetBackdrop.addEventListener('click', closeSheet);
  sheetLinks.forEach((link) => link.addEventListener('click', closeSheet));

  document.addEventListener('keydown', (e) => {
    if (!mobileSheet || mobileSheet.hidden) return;
    if (e.key === 'Escape') {
      closeSheet();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusable(mobileSheet);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* 4. PUPILAS DEL GATO SENTADO (o.o) SIGUIENDO CURSOR (MAX 2PX, SOLO DESKTOP) */
  const sittingCats = Array.from(document.querySelectorAll('.cat-sitting, .contact-cat'));
  if (sittingCats.length && canHoverQuery.matches && !isReducedMotion()) {
    let mouseX = 0;
    let mouseY = 0;
    let ticking = false;

    function updatePupils() {
      ticking = false;
      if (isReducedMotion()) return;

      sittingCats.forEach((cat) => {
        const rect = cat.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;

        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const angle = Math.atan2(mouseY - cy, mouseX - cx);
        const dist = Math.min(2, Math.hypot(mouseX - cx, mouseY - cy) / 90);
        const dx = (Math.cos(angle) * dist).toFixed(2);
        const dy = (Math.sin(angle) * dist).toFixed(2);

        cat.querySelectorAll('.cat-pupil').forEach((pupil) => {
          pupil.style.transform = `translate(${dx}px, ${dy}px)`;
        });
      });
    }

    window.addEventListener(
      'mousemove',
      (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updatePupils);
        }
      },
      { passive: true }
    );
  }

  /* 5. BOTONES DE GOOGLE PLAY */
  document.querySelectorAll('.btn-play').forEach((btn) => {
    const url = (btn.dataset.playUrl || '').trim();
    if (url) {
      btn.href = url;
      btn.target = '_blank';
      btn.rel = 'noopener';
      btn.removeAttribute('aria-disabled');
      btn.textContent = 'Descargar en Google Play ↗';
    }
  });

  /* 6. FILTRADO DE PORTAFOLIO */
  const filterChips = Array.from(document.querySelectorAll('.chip[data-filter]'));
  const projectCards = Array.from(document.querySelectorAll('#portfolio-grid .project-card'));

  filterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const selected = chip.dataset.filter;
      filterChips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));

      projectCards.forEach((card) => {
        const match = selected === 'all' || card.dataset.category === selected;
        if (match) {
          card.hidden = false;
          requestAnimationFrame(() => card.classList.remove('is-filtering-out'));
        } else {
          card.classList.add('is-filtering-out');
          window.setTimeout(() => {
            if (card.classList.contains('is-filtering-out')) {
              card.hidden = true;
            }
          }, 240);
        }
      });
    });
  });

  /* 7. REVEAL GENERAL + HUELLAS + CONTADORES DE FILOSOFÍA */
  const revealTargets = Array.from(
    document.querySelectorAll('.reveal, .paw-trail-vertical, .paw-cluster-bl, .paw-cluster-br, .paw-diagonal-bg')
  );

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    revealTargets.forEach((el) => revealObserver.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-inview'));
  }

  const counters = Array.from(document.querySelectorAll('[data-counter]'));
  function animateCounter(el) {
    const target = parseFloat(el.dataset.counter || '0');
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    if (isReducedMotion() || target === 0) {
      el.textContent = target.toFixed(decimals);
      return;
    }

    const duration = 800;
    const start = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = target.toFixed(decimals);
      }
    }
    requestAnimationFrame(step);
  }

  if (counters.length && 'IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );
    counters.forEach((c) => counterObserver.observe(c));
  }

  /* 8. COPIAR CORREO AL PORTAPAPELES + TOAST "Copiado 🐾" */
  const copyBtn = document.getElementById('copy-email-btn');
  const copyToast = document.getElementById('copy-toast');
  let toastTimer = null;

  function showToast(msg) {
    if (!copyToast) return;
    copyToast.textContent = msg;
    copyToast.classList.add('visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      copyToast.classList.remove('visible');
    }, 1800);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'katodsgn.studio@gmail.com';
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
        } else {
          const temp = document.createElement('textarea');
          temp.value = email;
          temp.setAttribute('readonly', '');
          temp.style.position = 'fixed';
          temp.style.opacity = '0';
          document.body.appendChild(temp);
          temp.select();
          document.execCommand('copy');
          document.body.removeChild(temp);
        }
        showToast('Copiado 🐾');
      } catch {
        showToast('katodsgn.studio@gmail.com');
      }
    });
  }
})();
