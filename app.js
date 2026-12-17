(() => {
  const root = document.documentElement;
  const isZh = (root.lang || '').toLowerCase().startsWith('zh');

  // Theme toggle (shared localStorage key with Pebble Bot site)
  const themeBtn = document.getElementById('theme-toggle');
  const syncThemeLabel = () => {
    if (!themeBtn) return;
    const isDark = root.getAttribute('data-theme') === 'dark';
    if (isZh) {
      themeBtn.textContent = isDark ? '浅色' : '深色';
      themeBtn.setAttribute('aria-label', isDark ? '切换到浅色模式' : '切换到深色模式');
    } else {
      themeBtn.textContent = isDark ? 'Light' : 'Dark';
      themeBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    }
  };
  syncThemeLabel();

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('pebble-site-theme', next);
      } catch (_) {}
      syncThemeLabel();
    });
  }

  // Sticky navbar elevation on scroll
  const navWrap = document.querySelector('.nav-wrap');
  const onScroll = () => {
    if (!navWrap) return;
    navWrap.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile nav drawer
  const menuBtn = document.getElementById('mobile-menu-toggle');
  const drawer = document.getElementById('mobile-nav-drawer');
  if (menuBtn && drawer) {
    const iconOpen = menuBtn.querySelector('.mobile-menu-icon-open');
    const iconClose = menuBtn.querySelector('.mobile-menu-icon-close');
    const setOpen = (open) => {
      menuBtn.setAttribute('aria-expanded', String(open));
      drawer.hidden = !open;
      drawer.classList.toggle('is-open', open);
      if (iconOpen) iconOpen.style.display = open ? 'none' : '';
      if (iconClose) iconClose.style.display = open ? '' : 'none';
    };
    menuBtn.addEventListener('click', () => setOpen(drawer.hidden));
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !drawer.hidden) setOpen(false);
    });
  }

  // Category filter pills
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));
  if (filterBtns.length && projectCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-filter') || 'all';
        filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        projectCards.forEach((card) => {
          const cardCat = card.getAttribute('data-category') || '';
          const match = cat === 'all' || cardCat === cat;
          card.hidden = !match;
        });
      });
    });
  }

  // Subtle scroll reveal
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  if (reveals.length && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '80px 0px 120px 0px', threshold: 0.01 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // Optional live GitHub star refresh with 15-min sessionStorage cache
  const starNodes = Array.from(document.querySelectorAll('[data-repo-stars]'));
  if (starNodes.length) {
    const cacheKey = 'jarvisluk-stars-v1';
    const applyStars = (map) => {
      starNodes.forEach((el) => {
        const repo = el.getAttribute('data-repo-stars');
        if (repo && typeof map[repo] === 'number' && map[repo] > 0) {
          el.textContent = `★ ${map[repo]}`;
          el.hidden = false;
        }
      });
    };
    try {
      const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
      if (cached && Date.now() - cached.ts < 15 * 60 * 1000 && cached.map) {
        applyStars(cached.map);
        return;
      }
    } catch (_) {}

    fetch('https://api.github.com/users/jarvisluk/repos?per_page=100&type=owner', {
      headers: { Accept: 'application/vnd.github+json' }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((repos) => {
        if (!Array.isArray(repos)) return;
        const map = {};
        repos.forEach((r) => {
          if (r && r.name) map[r.name] = r.stargazers_count || 0;
        });
        applyStars(map);
        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), map }));
        } catch (_) {}
      })
      .catch(() => {});
  }
})();
