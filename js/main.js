(() => {
  'use strict';

  const THEME_KEY = 'muaz-theme-mode';
  const root = document.documentElement;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => reducedMotionQuery.matches;

  // ---------------------------------------------------------------------------
  // 1. Dual-Mode Theme Toggle (Dark-Slate Default + Persistent Light Mode)
  // ---------------------------------------------------------------------------
  const themeToggle = document.getElementById('theme-toggle');

  function applyTheme(mode, persist = false) {
    const safeMode = mode === 'light' ? 'light' : 'dark';
    root.dataset.mode = safeMode;
    if (themeToggle) {
      const isLight = safeMode === 'light';
      themeToggle.setAttribute('aria-pressed', String(isLight));
      themeToggle.setAttribute(
        'aria-label',
        isLight ? 'Switch to dark theme' : 'Switch to light theme',
      );
    }
    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, safeMode);
      } catch (_err) {
        // Ignore storage quota or privacy-mode errors.
      }
    }
  }

  applyTheme(root.dataset.mode === 'light' ? 'light' : 'dark', false);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.dataset.mode === 'light' ? 'dark' : 'light';
      applyTheme(next, true);
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Kelvin6K 4-Robot Accessible Tablist & Multi-Media Switchers
  // ---------------------------------------------------------------------------
  const tablist = document.querySelector('[role="tablist"]');
  const tabs = tablist ? [...tablist.querySelectorAll('[role="tab"]')] : [];
  const panels = tabs
    .map((tab) => document.getElementById(tab.getAttribute('aria-controls') || ''))
    .filter(Boolean);

  function pauseVideosIn(container) {
    if (!container) return;
    container.querySelectorAll('video').forEach((video) => {
      try {
        if (!video.paused) video.pause();
      } catch (_err) {}
    });
  }

  function activateTab(nextTab, moveFocus = false) {
    const targetId = nextTab.getAttribute('aria-controls');
    tabs.forEach((tab) => {
      const selected = tab === nextTab;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });

    panels.forEach((panel) => {
      const isTarget = panel.id === targetId;
      if (!isTarget) {
        pauseVideosIn(panel);
      }
      panel.hidden = !isTarget;
      if (isTarget) {
        panel.classList.add('is-visible');
      }
    });

    if (moveFocus) {
      nextTab.focus();
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab, false));
    tab.addEventListener('keydown', (event) => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;

      if (nextIndex !== null) {
        event.preventDefault();
        activateTab(tabs[nextIndex], true);
      }
    });
  });

  // Per-panel media switchers
  document.querySelectorAll('[data-media-group]').forEach((group) => {
    const panel = group.closest('[role="tabpanel"]');
    if (!panel) return;
    const buttons = [...group.querySelectorAll('[data-media-target]')];
    const items = [...panel.querySelectorAll('[data-media-item]')];

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.mediaTarget;
        buttons.forEach((b) => {
          const active = b === btn;
          b.setAttribute('aria-pressed', String(active));
          b.classList.toggle('is-active', active);
        });
        items.forEach((item) => {
          const show = item.dataset.mediaItem === target;
          if (!show && item.tagName === 'VIDEO') {
            try {
              if (!item.paused) item.pause();
            } catch (_err) {}
          }
          item.hidden = !show;
        });
      });
    });
  });

  // ---------------------------------------------------------------------------
  // 3. ROS 2 Video Lab Playback Coordination
  // ---------------------------------------------------------------------------
  const rosVideos = [...document.querySelectorAll('#ros2 video')];
  rosVideos.forEach((video) => {
    video.addEventListener('play', () => {
      rosVideos.forEach((other) => {
        if (other !== video && !other.paused) {
          try {
            other.pause();
          } catch (_err) {}
        }
      });
    });
  });

  // ---------------------------------------------------------------------------
  // 4. Filterable Project Matrix (All / Embedded & Edge-AI / Software & Full-Stack)
  // ---------------------------------------------------------------------------
  const filterGroup = document.querySelector('[data-filter-group]');
  const filterButtons = filterGroup ? [...filterGroup.querySelectorAll('[data-filter]')] : [];
  const projectCards = [...document.querySelectorAll('[data-project-card]')];
  const filterStatus = document.getElementById('filter-status');

  function applyFilter(filterKey) {
    let visibleCount = 0;
    filterButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === filterKey));
    });

    projectCards.forEach((card) => {
      const categories = (card.dataset.category || '').split(/\s+/).filter(Boolean);
      const match = filterKey === 'all' || categories.includes(filterKey);
      card.hidden = !match;
      if (match) {
        visibleCount += 1;
        card.classList.add('is-visible');
      }
    });

    if (filterStatus) {
      filterStatus.textContent = `Showing ${visibleCount} of ${projectCards.length} verified projects`;
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.filter || 'all');
    });
  });

  // ---------------------------------------------------------------------------
  // 5. Accessible Native <dialog id="project-modal"> Controller
  // ---------------------------------------------------------------------------
  const modal = document.getElementById('project-modal');
  const modalClose = document.getElementById('project-modal-close');
  const modalTitle = document.getElementById('modal-title');
  const modalMedia = document.getElementById('modal-media');
  const modalSummary = document.getElementById('modal-summary');
  const modalHighlights = document.getElementById('modal-highlights');
  const modalStack = document.getElementById('modal-stack');
  const catalogEl = document.getElementById('project-catalog-data');

  let projectCatalog = {};
  if (catalogEl) {
    try {
      projectCatalog = JSON.parse(catalogEl.textContent || '{}');
    } catch (_err) {
      projectCatalog = {};
    }
  }

  let lastModalTrigger = null;

  function openProjectModal(slug, triggerEl) {
    if (!modal || !projectCatalog[slug]) return;
    const item = projectCatalog[slug];
    lastModalTrigger = triggerEl || null;

    if (modalTitle) modalTitle.textContent = item.title || 'Project Details';
    if (modalSummary) modalSummary.textContent = item.summary || '';

    if (modalMedia) {
      modalMedia.replaceChildren();
      if (item.media && item.media.src) {
        const img = document.createElement('img');
        img.src = item.media.src;
        img.alt = item.media.alt || item.title || '';
        img.decoding = 'async';
        modalMedia.appendChild(img);
        modalMedia.hidden = false;
      } else {
        modalMedia.hidden = true;
      }
    }

    if (modalHighlights) {
      modalHighlights.replaceChildren();
      (item.highlights || []).forEach((point) => {
        const li = document.createElement('li');
        li.textContent = point;
        modalHighlights.appendChild(li);
      });
    }

    if (modalStack) {
      modalStack.replaceChildren();
      (item.stack || []).forEach((tech) => {
        const li = document.createElement('li');
        li.textContent = tech;
        modalStack.appendChild(li);
      });
    }

    if (typeof modal.showModal === 'function') {
      if (!modal.open) modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }

    if (modalClose) {
      modalClose.focus();
    }
  }

  function closeProjectModal() {
    if (!modal || !modal.open) return;
    if (typeof modal.close === 'function') {
      modal.close();
    } else {
      modal.removeAttribute('open');
      if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
        lastModalTrigger.focus();
      }
    }
  }

  document.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openProjectModal(btn.dataset.openProject, btn);
    });
  });

  if (modalClose) {
    modalClose.addEventListener('click', closeProjectModal);
  }

  if (modal) {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) {
        closeProjectModal();
      }
    });
    modal.addEventListener('close', () => {
      if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
        lastModalTrigger.focus();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 6. Copy Email with Graceful Clipboard Fallback
  // ---------------------------------------------------------------------------
  document.querySelectorAll('[data-email]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email || 'muazahsan.p@gmail.com';
      const targetId = btn.dataset.copyTarget;
      const statusEl =
        (targetId ? document.getElementById(targetId) : null) ||
        document.getElementById('footer-copy-status') ||
        document.querySelector('[role="status"]');

      let copied = false;
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(email);
          copied = true;
        }
      } catch (_err) {
        copied = false;
      }

      const msg = copied
        ? `Copied ${email} to clipboard.`
        : `Email address: ${email}`;

      document.querySelectorAll('#hero-copy-status, #footer-copy-status').forEach((el) => {
        el.textContent = msg;
      });
      if (statusEl && statusEl.id !== 'hero-copy-status' && statusEl.id !== 'footer-copy-status') {
        statusEl.textContent = msg;
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 7. Scroll Progress Telemetry Bar
  // ---------------------------------------------------------------------------
  const scrollBar = document.querySelector('[data-scroll-progress]');
  let scrollTicking = false;

  function updateScrollProgress() {
    scrollTicking = false;
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    root.style.setProperty('--scroll-p', progress.toFixed(4));
    if (scrollBar) {
      scrollBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(updateScrollProgress);
      }
    },
    { passive: true },
  );
  updateScrollProgress();

  // ---------------------------------------------------------------------------
  // 8. Choreographed Safe Scroll Reveals (Never Stuck at Opacity 0)
  // ---------------------------------------------------------------------------
  const revealNodes = [...document.querySelectorAll('.reveal')];

  function revealAll() {
    revealNodes.forEach((el) => el.classList.add('is-visible'));
  }

  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
    revealAll();
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '400px 0px 400px 0px' },
    );

    revealNodes.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 350) {
        el.classList.add('is-visible');
      } else {
        observer.observe(el);
      }
    });

    // Safety fallback: ensure nothing remains unrevealed during fast scroll
    window.addEventListener(
      'scroll',
      () => {
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight * 0.65) {
          revealAll();
          return;
        }
        revealNodes.forEach((el) => {
          if (!el.classList.contains('is-visible')) {
            const rect = el.getBoundingClientRect();
            if (rect.top < window.innerHeight + 400) {
              el.classList.add('is-visible');
            }
          }
        });
      },
      { passive: true },
    );
  }

  // ---------------------------------------------------------------------------
  // 9. Animated Stat Counters (Immediate Final Target Under Reduced Motion)
  // ---------------------------------------------------------------------------
  const counters = [...document.querySelectorAll('[data-counter-target]')];

  function runCounter(el) {
    const raw = el.dataset.counterTarget || '';
    const match = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!match) {
      el.textContent = raw;
      return;
    }

    const endVal = parseFloat(match[1]);
    const decimals = match[1].includes('.') ? match[1].split('.')[1].length : 0;
    const suffix = match[2] || '';

    if (prefersReducedMotion()) {
      el.textContent = raw;
      return;
    }

    const duration = 60;
    const start = performance.now();

    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = endVal * eased;
      el.textContent = `${current.toFixed(decimals)}${suffix}`;
      if (t < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = raw;
      }
    }

    window.requestAnimationFrame(step);
  }

  counters.forEach((el) => runCounter(el));

  // ---------------------------------------------------------------------------
  // 10. Subtle Kinetic Card Tilt (Pointer Hover Only, Reduced-Motion Safe)
  // ---------------------------------------------------------------------------
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canHover && !prefersReducedMotion()) {
    document.querySelectorAll('.project-card, .ros-card').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 3).toFixed(2)}deg) translateY(-2px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }
  // ---------------------------------------------------------------------------
  // 11. Smooth Anchor Navigation (Reduced-Motion Safe)
  // ---------------------------------------------------------------------------
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    });
  });
})();
