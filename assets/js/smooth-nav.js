(function () {
  'use strict';

  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !window.history ||
    typeof window.history.pushState !== 'function' ||
    typeof window.fetch !== 'function' ||
    typeof window.DOMParser !== 'function'
  ) {
    return;
  }

  const scriptEl =
    document.getElementById('smooth-nav-script') || document.currentScript;
  const rawBasePath = (scriptEl && scriptEl.dataset && scriptEl.dataset.basePath) || '/';
  const basePath = normalizeBasePath(rawBasePath);
  const basePathNoSlash = basePath.length > 1 ? basePath.slice(0, -1) : basePath;

  const MAX_CACHE_ENTRIES = 24;
  const PREFETCH_DELAY_MS = 65;
  const NON_HTML_EXT = /\.(?:png|jpe?g|gif|webp|avif|svg|ico|pdf|zip|tar|gz|xml|json|webmanifest|txt|css|js|map|woff2?|ttf|eot)$/i;

  const pageCache = new Map();
  const inflightFetches = new Map();
  const scrollPositions = new Map();

  let stateSeq = 0;
  let currentStateId = initHistoryState();
  let currentDocKey = getDocKey(window.location);
  let currentHref = window.location.href;
  let activeNavToken = 0;
  let fadeTimer = null;
  let pendingPopRestore = null;

  function emitEvent(name, detail) {
    try {
      window.dispatchEvent(new window.CustomEvent(name, { detail: detail }));
    } catch (_) {
      // Ignore event dispatch errors
    }
  }

  function consumePendingPopRestore(navId) {
    if (!pendingPopRestore) return null;
    const target = pendingPopRestore;
    pendingPopRestore = null;
    if (!target.navId || target.navId === navId) {
      return typeof target.scrollY === 'number' ? target.scrollY : null;
    }
    return null;
  }

  // Capture simple-scrollspy instance created by theme's scrollspy-script.js on window.onload
  let desktopScrollSpy = null;
  const rawScrollSpy =
    typeof window.scrollSpy === 'function' ? window.scrollSpy : null;
  if (rawScrollSpy) {
    window.scrollSpy = function (selector, options) {
      if (desktopScrollSpy) {
        refreshDesktopScrollSpy();
        return desktopScrollSpy;
      }
      desktopScrollSpy = rawScrollSpy(selector, options);
      return desktopScrollSpy;
    };
  }

  if ('scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
  }

  function nextStateId() {
    stateSeq += 1;
    return 'sn-' + Date.now() + '-' + stateSeq;
  }

  function initHistoryState() {
    const existing = window.history.state;
    const id = (existing && existing.navId) || nextStateId();
    const state = Object.assign({}, existing && typeof existing === 'object' ? existing : {}, {
      smoothNav: true,
      navId: id,
      scrollY: window.scrollY || 0
    });
    try {
      window.history.replaceState(state, '', window.location.href);
    } catch (_) {
      // Ignore history API restrictions
    }
    scrollPositions.set(id, window.scrollY || 0);
    return id;
  }

  function normalizeBasePath(path) {
    let p = String(path || '/').trim();
    if (!p.startsWith('/')) p = '/' + p;
    if (!p.endsWith('/')) p = p + '/';
    return p;
  }

  function normalizePathname(pathname) {
    if (!pathname) return '/';
    return pathname.endsWith('/') ? pathname : pathname + '/';
  }

  function getDocKey(urlLike) {
    return normalizePathname(urlLike.pathname) + (urlLike.search || '');
  }

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function isUnderBasePath(pathname) {
    if (basePath === '/') return true;
    return pathname === basePathNoSlash || pathname.startsWith(basePath);
  }

  function isEligibleAnchor(anchor) {
    if (!anchor || anchor.tagName !== 'A') return null;
    if (anchor.hasAttribute('download')) return null;

    const target = anchor.getAttribute('target');
    if (target && target !== '_self') return null;

    const rawHref = anchor.getAttribute('href');
    if (!rawHref) return null;
    const trimmed = rawHref.trim();
    if (
      !trimmed ||
      trimmed.startsWith('mailto:') ||
      trimmed.startsWith('tel:') ||
      trimmed.startsWith('javascript:')
    ) {
      return null;
    }

    let url;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch (_) {
      return null;
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (url.origin !== window.location.origin) return null;
    if (!isUnderBasePath(url.pathname)) return null;
    if (NON_HTML_EXT.test(url.pathname)) return null;

    return url;
  }

  function isSameDocument(url) {
    return getDocKey(url) === getDocKey(window.location);
  }

  function cacheGet(key) {
    if (!pageCache.has(key)) return null;
    const entry = pageCache.get(key);
    pageCache.delete(key);
    pageCache.set(key, entry);
    return entry;
  }

  function cacheSet(key, entry) {
    if (pageCache.has(key)) {
      pageCache.delete(key);
    }
    pageCache.set(key, entry);
    if (pageCache.size > MAX_CACHE_ENTRIES) {
      const oldestKey = pageCache.keys().next().value;
      pageCache.delete(oldestKey);
    }
  }

  function fetchPage(url) {
    const fetchHref = url.origin + url.pathname + url.search;
    const cached = cacheGet(fetchHref);
    if (cached) {
      return Promise.resolve(cached);
    }
    if (inflightFetches.has(fetchHref)) {
      return inflightFetches.get(fetchHref);
    }

    const promise = window
      .fetch(fetchHref, {
        method: 'GET',
        credentials: 'same-origin',
        headers: { Accept: 'text/html' }
      })
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        if (!contentType.includes('text/html')) {
          throw new Error('Non-HTML response');
        }
        const finalUrl = new URL(response.url || fetchHref, window.location.href);
        if (
          finalUrl.origin !== window.location.origin ||
          !isUnderBasePath(finalUrl.pathname)
        ) {
          throw new Error('Redirected outside base path');
        }
        return response.text().then(function (html) {
          const result = { html: html, finalUrl: finalUrl.href };
          cacheSet(fetchHref, result);
          const finalKey = finalUrl.origin + finalUrl.pathname + finalUrl.search;
          if (finalKey !== fetchHref) {
            cacheSet(finalKey, result);
          }
          return result;
        });
      })
      .finally(function () {
        inflightFetches.delete(fetchHref);
      });

    inflightFetches.set(fetchHref, promise);
    return promise;
  }

  function shouldSkipPrefetch() {
    const conn = navigator.connection;
    if (!conn) return false;
    if (conn.saveData) return true;
    return conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g';
  }

  function prefetchUrl(url) {
    if (!url || shouldSkipPrefetch() || isSameDocument(url)) return;
    fetchPage(url).catch(function () {
      // Prefetch failures are silent; click navigation will handle fallback
    });
  }

  function saveCurrentScroll() {
    const y = window.scrollY || 0;
    scrollPositions.set(currentStateId, y);
    try {
      const existing = window.history.state;
      const state = Object.assign(
        {},
        existing && typeof existing === 'object' ? existing : {},
        {
          smoothNav: true,
          navId: currentStateId,
          scrollY: y
        }
      );
      window.history.replaceState(state, '', window.location.href);
    } catch (_) {
      // Ignore history API errors
    }
  }

  function scrollToHash(hash) {
    if (!hash || hash === '#') {
      window.scrollTo(0, 0);
      return;
    }
    const rawId = hash.slice(1);
    let target = null;
    try {
      target = document.getElementById(decodeURIComponent(rawId));
    } catch (_) {
      // Invalid percent-encoding; fall back to raw ID
    }
    if (!target) {
      target = document.getElementById(rawId);
    }
    if (target) {
      target.scrollIntoView({ behavior: 'auto' });
    } else {
      window.scrollTo(0, 0);
    }
  }

  function closeSearchUI() {
    const suggestions = document.getElementById('suggestions');
    if (suggestions) {
      suggestions.classList.add('d-none');
    }
    const searchInput = document.getElementById('flexsearch');
    if (searchInput && document.activeElement === searchInput) {
      searchInput.blur();
    }
    const flexCollapse = document.getElementById('FlexSearchCollapse');
    if (flexCollapse && flexCollapse.classList.contains('show')) {
      if (window.Collapse) {
        try {
          window.Collapse.getOrCreateInstance(flexCollapse, { toggle: false }).hide();
        } catch (_) {
          flexCollapse.classList.remove('show');
        }
      } else {
        flexCollapse.classList.remove('show');
      }
    }
  }

  function closeMobileSidebarIfNeeded() {
    if (
      typeof window.matchMedia === 'function' &&
      !window.matchMedia('(min-width: 1024px)').matches
    ) {
      const wrapper = document.querySelector('.page-wrapper');
      if (wrapper && !wrapper.classList.contains('toggled')) {
        wrapper.classList.add('toggled');
      }
    }
  }

  function updateSidebar(finalUrl, nextDoc) {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    const menu = sidebar.querySelector('.sidebar-menu');
    if (!menu) return;

    menu.querySelectorAll('li.current').forEach(function (li) {
      li.classList.remove('current');
    });

    const targetPath = normalizePathname(finalUrl.pathname);
    let matchedLink = false;

    const links = menu.querySelectorAll('a[href]');
    for (let i = 0; i < links.length; i++) {
      let linkUrl;
      try {
        linkUrl = new URL(links[i].href, window.location.href);
      } catch (_) {
        continue;
      }
      if (normalizePathname(linkUrl.pathname) === targetPath) {
        matchedLink = true;
        const item = links[i].closest('li');
        if (item) item.classList.add('current');

        let dropdown = links[i].closest('li.sidebar-dropdown');
        while (dropdown) {
          dropdown.classList.add('current', 'active');
          const submenu = dropdown.querySelector(':scope > .sidebar-submenu');
          if (submenu) submenu.classList.add('d-block');
          dropdown = dropdown.parentElement
            ? dropdown.parentElement.closest('li.sidebar-dropdown')
            : null;
        }
      }
    }

    if (!matchedLink && nextDoc) {
      const curDropdowns = menu.querySelectorAll('li.sidebar-dropdown');
      const nextDropdowns = nextDoc.querySelectorAll(
        '#sidebar .sidebar-menu li.sidebar-dropdown'
      );
      if (curDropdowns.length === nextDropdowns.length) {
        for (let i = 0; i < curDropdowns.length; i++) {
          if (nextDropdowns[i].classList.contains('current')) {
            curDropdowns[i].classList.add('current', 'active');
            const submenu = curDropdowns[i].querySelector(':scope > .sidebar-submenu');
            if (submenu) submenu.classList.add('d-block');
          }
        }
      }
    }
  }

  function disposePageWidgets(docsContent, contentEl) {
    if (window.ScrollSpy && contentEl) {
      try {
        const spy = window.ScrollSpy.getInstance(contentEl);
        if (spy) spy.dispose();
      } catch (_) {
        // Ignore dispose errors
      }
    }

    const tocBtn = document.getElementById('toc-dropdown-btn');
    if (window.Dropdown && tocBtn) {
      try {
        const dd = window.Dropdown.getInstance(tocBtn);
        if (dd) {
          dd.hide();
          dd.dispose();
        }
      } catch (_) {
        // Ignore dispose errors
      }
    }

    if (window.Tooltip && docsContent) {
      docsContent.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(function (el) {
        try {
          const tip = window.Tooltip.getInstance(el);
          if (tip) tip.dispose();
        } catch (_) {
          // Ignore dispose errors
        }
      });
    }
  }

  function refreshDesktopScrollSpy() {
    const tocEl = document.querySelector('toc');
    if (!tocEl) return;

    if (desktopScrollSpy) {
      desktopScrollSpy.menuList = tocEl;
      desktopScrollSpy.sections = document.querySelectorAll('h1,h2,h3,h4');
      tocEl.querySelectorAll('a.active').forEach(function (a) {
        a.classList.remove('active');
      });
      try {
        desktopScrollSpy.onScroll();
      } catch (_) {
        // Ignore scrollspy errors on pages without headings
      }
    } else if (typeof window.scrollSpy === 'function') {
      try {
        window.scrollSpy('toc', {
          sectionClass: 'h1,h2,h3,h4',
          offset: 100
        });
      } catch (_) {
        // Ignore initialization errors
      }
    }
  }

  function reinitPageWidgets(docsContent, contentEl, tocMobileWrap) {
    // 1. Prism highlighting + autoloader + toolbar/copy-to-clipboard buttons
    if (window.Prism && typeof window.Prism.highlightAllUnder === 'function' && contentEl) {
      try {
        window.Prism.highlightAllUnder(contentEl);
      } catch (_) {
        // Ignore Prism errors
      }
    }

    // 2. Desktop TOC ScrollSpy
    refreshDesktopScrollSpy();

    // 3. Mobile TOC Bootstrap ScrollSpy
    if (
      window.ScrollSpy &&
      contentEl &&
      contentEl.hasAttribute('data-bs-spy') &&
      tocMobileWrap &&
      !tocMobileWrap.classList.contains('visually-hidden') &&
      document.getElementById('toc-mobile')
    ) {
      try {
        const spy = window.ScrollSpy.getOrCreateInstance(contentEl);
        spy.refresh();
      } catch (_) {
        // Ignore ScrollSpy errors
      }
    }

    // 4. Bootstrap Tooltips inside swapped content
    if (window.Tooltip && docsContent) {
      docsContent.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(function (el) {
        try {
          new window.Tooltip(el);
        } catch (_) {
          // Ignore tooltip init errors
        }
      });
    }

    // 5. Relative last-modified timestamp (if present)
    const relTimeEl = docsContent && docsContent.querySelector('#relativetime');
    if (relTimeEl && window.dayjs && window.dayjs_plugin_relativeTime) {
      try {
        window.dayjs.extend(window.dayjs_plugin_relativeTime);
        relTimeEl.textContent = window.dayjs(
          relTimeEl.getAttribute('data-authdate')
        ).fromNow();
      } catch (_) {
        // Ignore dayjs errors
      }
    }

    // 6. Sync back-to-top button visibility with new scroll position
    if (typeof window.scrollFunction === 'function') {
      try {
        window.scrollFunction();
      } catch (_) {
        // Ignore
      }
    }
  }

  function parseAndValidate(html) {
    const parser = new window.DOMParser();
    const nextDoc = parser.parseFromString(html, 'text/html');

    // Fall back to full reload if target page loads page-specific scripts (e.g., KaTeX / Mermaid)
    if (nextDoc.querySelector('script[src*="katex"], script[src*="mermaid"]')) {
      return null;
    }

    const curDocsContent = document.querySelector('.docs-content');
    const nextDocsContent = nextDoc.querySelector('.docs-content');
    const curContent = document.getElementById('content');
    const nextContent = nextDoc.getElementById('content');
    const curTitle = document.querySelector('.docs-content .content-title');
    const nextTitle = nextDoc.querySelector('.docs-content .content-title');

    if (
      !curDocsContent ||
      !nextDocsContent ||
      !curContent ||
      !nextContent ||
      !curTitle ||
      !nextTitle
    ) {
      return null;
    }

    return {
      nextDoc: nextDoc,
      curDocsContent: curDocsContent,
      nextDocsContent: nextDocsContent,
      curContent: curContent,
      nextContent: nextContent,
      curTitle: curTitle,
      nextTitle: nextTitle,
      curBreadcrumbs: document.getElementById('breadcrumbs'),
      nextBreadcrumbs: nextDoc.getElementById('breadcrumbs'),
      curTocWrap: document.querySelector('.docs-toc'),
      nextTocWrap: nextDoc.querySelector('.docs-toc'),
      curTocMobileWrap: document.querySelector('.docs-toc-mobile'),
      nextTocMobileWrap: nextDoc.querySelector('.docs-toc-mobile'),
      curDocNav: document.getElementById('doc-nav'),
      nextDocNav: nextDoc.getElementById('doc-nav')
    };
  }

  function syncMetaDescription(nextDoc) {
    const nextMeta = nextDoc.querySelector('meta[name="description"]');
    const curMeta = document.querySelector('meta[name="description"]');
    if (nextMeta) {
      const content = nextMeta.getAttribute('content') || '';
      if (curMeta) {
        curMeta.setAttribute('content', content);
      } else {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        meta.setAttribute('content', content);
        document.head.appendChild(meta);
      }
    } else if (curMeta) {
      curMeta.remove();
    }
  }

  function syncLeadDescription(curDocsContent, nextDocsContent, curContent) {
    const curLead = curDocsContent.querySelector(':scope > p.lead');
    const nextLead = nextDocsContent.querySelector(':scope > p.lead');
    if (nextLead) {
      if (curLead) {
        curLead.innerHTML = nextLead.innerHTML;
      } else {
        const cloned = document.importNode(nextLead, true);
        curDocsContent.insertBefore(cloned, curContent);
      }
    } else if (curLead) {
      curLead.remove();
    }
  }

  function syncMobileToc(curTocMobileWrap, nextTocMobileWrap) {
    if (!curTocMobileWrap || !nextTocMobileWrap) return;

    curTocMobileWrap.className = nextTocMobileWrap.className;

    const curBtn = curTocMobileWrap.querySelector('#toc-dropdown-btn');
    const nextBtn = nextTocMobileWrap.querySelector('#toc-dropdown-btn');
    if (curBtn && nextBtn) {
      curBtn.innerHTML = nextBtn.innerHTML;
      curBtn.classList.remove('show');
      curBtn.setAttribute('aria-expanded', 'false');
      curBtn.style.borderBottom = '';
      curBtn.style.borderRadius = '';
    }

    const curNav = curTocMobileWrap.querySelector('#toc-mobile');
    const nextNav = nextTocMobileWrap.querySelector('#toc-mobile');
    if (curNav && nextNav) {
      curNav.replaceWith(document.importNode(nextNav, true));
    } else if (!curNav && nextNav) {
      curTocMobileWrap.appendChild(document.importNode(nextNav, true));
    } else if (curNav && !nextNav) {
      curNav.remove();
    }
  }

  function syncContentAttributes(curContent, nextContent) {
    curContent.className = nextContent.className;
    ['data-bs-spy', 'data-bs-root-margin', 'data-bs-target'].forEach(function (attr) {
      if (nextContent.hasAttribute(attr)) {
        curContent.setAttribute(attr, nextContent.getAttribute(attr));
      } else {
        curContent.removeAttribute(attr);
      }
    });
  }

  function applySwapAndScroll(parts, finalUrl, scrollTarget) {
    disposePageWidgets(parts.curDocsContent, parts.curContent);

    // Title & meta description
    document.title = parts.nextDoc.title;
    syncMetaDescription(parts.nextDoc);

    // Breadcrumbs
    if (parts.curBreadcrumbs && parts.nextBreadcrumbs) {
      parts.curBreadcrumbs.innerHTML = parts.nextBreadcrumbs.innerHTML;
    }

    // Desktop right-hand TOC
    if (parts.curTocWrap && parts.nextTocWrap) {
      parts.curTocWrap.className = parts.nextTocWrap.className;
      parts.curTocWrap.innerHTML = parts.nextTocWrap.innerHTML;
    }

    // Mobile TOC dropdown (keeps #toc-dropdown-btn in DOM so theme listeners persist)
    syncMobileToc(parts.curTocMobileWrap, parts.nextTocMobileWrap);

    // Main article container (keeps #content in DOM so theme ScrollSpy listener persists)
    parts.curDocsContent.className = parts.nextDocsContent.className;
    parts.curTitle.innerHTML = parts.nextTitle.innerHTML;
    syncLeadDescription(parts.curDocsContent, parts.nextDocsContent, parts.curContent);
    syncContentAttributes(parts.curContent, parts.nextContent);
    parts.curContent.innerHTML = parts.nextContent.innerHTML;

    // Previous / Next doc-nav
    if (parts.curDocNav && parts.nextDocNav) {
      parts.curDocNav.innerHTML = parts.nextDocNav.innerHTML;
    }

    // Sidebar state (stays in DOM, preserves scrollTop)
    updateSidebar(finalUrl, parts.nextDoc);
    closeSearchUI();
    closeMobileSidebarIfNeeded();

    // Scroll positioning
    if (scrollTarget.type === 'restore') {
      window.scrollTo(0, scrollTarget.y);
    } else if (scrollTarget.type === 'hash') {
      scrollToHash(scrollTarget.hash);
    } else {
      window.scrollTo(0, 0);
    }
    scrollPositions.set(currentStateId, window.scrollY || 0);

    // Reinitialize per-page theme widgets
    reinitPageWidgets(parts.curDocsContent, parts.curContent, parts.curTocMobileWrap);
  }

  function performAnimatedSwap(parts, finalUrl, scrollTarget, onSwapped) {
    const reduced = prefersReducedMotion();

    if (!reduced && typeof document.startViewTransition === 'function') {
      try {
        const vt = document.startViewTransition(function () {
          applySwapAndScroll(parts, finalUrl, scrollTarget);
          if (typeof onSwapped === 'function') onSwapped();
        });
        if (vt && vt.ready) vt.ready.catch(function () {});
        if (vt && vt.finished) vt.finished.catch(function () {});
        return;
      } catch (_) {
        // Fall through to opacity fade / direct swap
      }
    }

    if (fadeTimer) {
      window.clearTimeout(fadeTimer);
      fadeTimer = null;
    }

    if (reduced) {
      parts.curDocsContent.classList.remove('nav-swapping', 'nav-fade-in');
      applySwapAndScroll(parts, finalUrl, scrollTarget);
      if (typeof onSwapped === 'function') onSwapped();
      return;
    }

    // Fallback: brief opacity fade of the article only
    applySwapAndScroll(parts, finalUrl, scrollTarget);
    if (typeof onSwapped === 'function') onSwapped();
    parts.curDocsContent.classList.remove('nav-fade-in');
    parts.curDocsContent.classList.add('nav-swapping');
    // Force reflow so opacity: 0 is committed before transitioning to opacity: 1
    void parts.curDocsContent.offsetWidth;
    parts.curDocsContent.classList.remove('nav-swapping');
    parts.curDocsContent.classList.add('nav-fade-in');

    fadeTimer = window.setTimeout(function () {
      parts.curDocsContent.classList.remove('nav-fade-in');
      fadeTimer = null;
    }, 180);
  }

  function fallbackNavigate(urlHref, isPopState) {
    if (isPopState) {
      window.location.reload();
    } else {
      window.location.href = urlHref;
    }
  }

  function navigate(targetUrl, options) {
    const isPopState = Boolean(options && options.isPopState);
    const popStateObj = options && options.popState;
    const source = (options && options.source) || (isPopState ? 'popstate' : 'link');
    const anchor = (options && options.anchor) || null;
    const restoreScrollY =
      options && typeof options.restoreScrollY === 'number' ? options.restoreScrollY : null;
    const token = ++activeNavToken;

    if (!isPopState) {
      saveCurrentScroll();
    }

    fetchPage(targetUrl)
      .then(function (fetched) {
        if (token !== activeNavToken) return;

        const parts = parseAndValidate(fetched.html);
        if (!parts) {
          fallbackNavigate(targetUrl.href, isPopState);
          return;
        }

        const finalUrl = new URL(fetched.finalUrl, window.location.href);
        if (targetUrl.hash) {
          finalUrl.hash = targetUrl.hash;
        }

        const oldUrl = currentHref;
        const oldNavId = currentStateId;
        let prevNavId = null;
        let scrollTarget;

        if (isPopState) {
          const stateNavId = popStateObj && popStateObj.navId;
          const popRestoreY = consumePendingPopRestore(stateNavId);
          prevNavId = (popStateObj && popStateObj.prevNavId) || null;
          if (typeof popRestoreY === 'number') {
            scrollTarget = { type: 'restore', y: popRestoreY };
          } else if (stateNavId && scrollPositions.has(stateNavId)) {
            scrollTarget = { type: 'restore', y: scrollPositions.get(stateNavId) };
          } else if (popStateObj && typeof popStateObj.scrollY === 'number') {
            scrollTarget = { type: 'restore', y: popStateObj.scrollY };
          } else if (finalUrl.hash) {
            scrollTarget = { type: 'hash', hash: finalUrl.hash };
          } else {
            scrollTarget = { type: 'top' };
          }
          currentStateId = stateNavId || nextStateId();
        } else {
          const newId = nextStateId();
          prevNavId = oldNavId;
          window.history.pushState(
            {
              smoothNav: true,
              navId: newId,
              prevNavId: prevNavId,
              scrollY: restoreScrollY !== null ? restoreScrollY : 0
            },
            '',
            finalUrl.href
          );
          currentStateId = newId;
          if (restoreScrollY !== null) {
            scrollTarget = { type: 'restore', y: restoreScrollY };
          } else {
            scrollTarget = finalUrl.hash
              ? { type: 'hash', hash: finalUrl.hash }
              : { type: 'top' };
          }
        }

        currentDocKey = getDocKey(finalUrl);
        currentHref = finalUrl.href;
        performAnimatedSwap(parts, finalUrl, scrollTarget, function () {
          emitEvent('smoothnav:navigate', {
            oldUrl: oldUrl,
            newUrl: finalUrl.href,
            oldNavId: oldNavId,
            newNavId: currentStateId,
            prevNavId: prevNavId,
            source: source,
            samePage: false,
            anchor: anchor
          });
        });
      })
      .catch(function () {
        if (token !== activeNavToken) return;
        fallbackNavigate(targetUrl.href, isPopState);
      });
  }

  function navigateTo(urlInput, options) {
    let url;
    try {
      url = new URL(urlInput, window.location.href);
    } catch (_) {
      return;
    }

    if (
      (url.protocol !== 'http:' && url.protocol !== 'https:') ||
      url.origin !== window.location.origin ||
      !isUnderBasePath(url.pathname)
    ) {
      window.location.href = url.href;
      return;
    }

    const source = (options && options.source) || 'programmatic';
    const restoreScrollY =
      options && typeof options.restoreScrollY === 'number' ? options.restoreScrollY : null;

    if (isSameDocument(url)) {
      saveCurrentScroll();
      const oldUrl = currentHref;
      const oldNavId = currentStateId;
      const newId = nextStateId();
      const targetY = restoreScrollY !== null ? restoreScrollY : 0;
      try {
        window.history.pushState(
          {
            smoothNav: true,
            navId: newId,
            prevNavId: oldNavId,
            scrollY: targetY
          },
          '',
          url.href
        );
      } catch (_) {
        // Ignore history API errors
      }
      currentStateId = newId;
      currentHref = url.href;
      if (restoreScrollY !== null) {
        window.scrollTo(0, restoreScrollY);
      } else if (url.hash) {
        scrollToHash(url.hash);
      } else {
        window.scrollTo(0, 0);
      }
      scrollPositions.set(currentStateId, window.scrollY || 0);
      if (typeof window.scrollFunction === 'function') {
        try {
          window.scrollFunction();
        } catch (_) {
          // Ignore
        }
      }
      emitEvent('smoothnav:navigate', {
        oldUrl: oldUrl,
        newUrl: url.href,
        oldNavId: oldNavId,
        newNavId: currentStateId,
        prevNavId: oldNavId,
        source: source,
        samePage: true,
        anchor: null
      });
      return;
    }

    navigate(url, {
      isPopState: false,
      restoreScrollY: restoreScrollY,
      source: source
    });
  }

  // Track scroll position of active history entry for back/forward restoration
  window.addEventListener(
    'scroll',
    function () {
      const state = window.history.state;
      if (!state || state.navId !== currentStateId) return;
      scrollPositions.set(currentStateId, window.scrollY || 0);
    },
    { passive: true }
  );

  // Assign a history state id to browser-native same-page #hash jumps
  window.addEventListener('hashchange', function (event) {
    const existing = window.history.state;
    if (existing && existing.navId) {
      currentHref = window.location.href;
      return;
    }
    const oldUrl = (event && event.oldURL) || currentHref;
    const oldNavId = currentStateId;
    const newId = nextStateId();
    const y = window.scrollY || 0;
    currentStateId = newId;
    currentHref = window.location.href;
    scrollPositions.set(newId, y);
    try {
      window.history.replaceState(
        {
          smoothNav: true,
          navId: newId,
          prevNavId: oldNavId,
          scrollY: y
        },
        '',
        window.location.href
      );
    } catch (_) {
      // Ignore history API restrictions
    }
    emitEvent('smoothnav:navigate', {
      oldUrl: oldUrl,
      newUrl: currentHref,
      oldNavId: oldNavId,
      newNavId: newId,
      prevNavId: oldNavId,
      source: 'hash',
      samePage: true,
      anchor: null
    });
  });

  // Intercept same-origin in-site link clicks
  document.addEventListener('click', function (event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const anchor = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    const url = isEligibleAnchor(anchor);
    if (!url) return;

    const samePage = isSameDocument(url);
    emitEvent('smoothnav:will-navigate', {
      anchor: anchor,
      url: url,
      currentUrl: window.location.href,
      currentNavId: currentStateId,
      samePage: samePage
    });

    if (samePage) {
      // Keep native browser behavior for same-page #hash links
      if (url.hash) {
        saveCurrentScroll();
        return;
      }

      // Clicking a link to the exact current page without hash: avoid full reload flash
      if (!window.location.hash) {
        event.preventDefault();
        closeSearchUI();
        closeMobileSidebarIfNeeded();
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth'
        });
        return;
      }
    }

    event.preventDefault();
    navigate(url, { isPopState: false, anchor: anchor, source: 'link' });
  });

  // Handle browser Back / Forward navigation
  window.addEventListener('popstate', function (event) {
    const nextUrl = new URL(window.location.href);
    if (!isUnderBasePath(nextUrl.pathname)) {
      window.location.reload();
      return;
    }

    const nextKey = getDocKey(nextUrl);
    if (nextKey === currentDocKey) {
      // Same-document hash change via history
      const oldUrl = currentHref;
      const oldNavId = currentStateId;
      const stateNavId = event.state && event.state.navId;
      if (stateNavId) {
        currentStateId = stateNavId;
      }
      const popRestoreY = consumePendingPopRestore(stateNavId);
      let targetY = null;
      if (typeof popRestoreY === 'number') {
        targetY = popRestoreY;
      } else if (stateNavId && scrollPositions.has(stateNavId)) {
        targetY = scrollPositions.get(stateNavId);
      } else if (event.state && typeof event.state.scrollY === 'number') {
        targetY = event.state.scrollY;
      }

      if (targetY !== null) {
        window.scrollTo(0, targetY);
        const expectedNavId = currentStateId;
        window.requestAnimationFrame(function () {
          if (
            currentStateId === expectedNavId &&
            Math.abs((window.scrollY || 0) - targetY) > 1
          ) {
            window.scrollTo(0, targetY);
          }
        });
      } else if (nextUrl.hash) {
        scrollToHash(nextUrl.hash);
      }

      if (typeof window.scrollFunction === 'function') {
        window.scrollFunction();
      }
      currentHref = nextUrl.href;
      emitEvent('smoothnav:navigate', {
        oldUrl: oldUrl,
        newUrl: currentHref,
        oldNavId: oldNavId,
        newNavId: currentStateId,
        prevNavId: (event.state && event.state.prevNavId) || null,
        source: 'popstate',
        samePage: true,
        anchor: null
      });
      return;
    }

    navigate(nextUrl, { isPopState: true, popState: event.state, source: 'popstate' });
  });

  window.__smoothNav = {
    getStateId: function () {
      return currentStateId;
    },
    getPrevStateId: function () {
      return (window.history.state && window.history.state.prevNavId) || null;
    },
    setPrevStateId: function (prevId) {
      if (!prevId) return;
      try {
        const existing = window.history.state;
        const state = Object.assign(
          {},
          existing && typeof existing === 'object' ? existing : {},
          {
            smoothNav: true,
            navId: currentStateId,
            prevNavId: prevId,
            scrollY: window.scrollY || 0
          }
        );
        window.history.replaceState(state, '', window.location.href);
      } catch (_) {
        // Ignore history API errors
      }
    },
    setPendingPopRestore: function (navId, scrollY) {
      pendingPopRestore = { navId: navId || null, scrollY: scrollY };
    },
    getDocKey: getDocKey,
    isSameDocument: isSameDocument,
    isEligibleAnchor: isEligibleAnchor,
    navigateTo: navigateTo
  };

  // Prefetch on hover (with short delay) and touchstart
  let hoverTimer = null;
  let hoveredAnchor = null;

  function clearHoverTimer() {
    if (hoverTimer !== null) {
      window.clearTimeout(hoverTimer);
      hoverTimer = null;
    }
    hoveredAnchor = null;
  }

  document.addEventListener(
    'pointerover',
    function (event) {
      if (event.pointerType === 'touch') return;
      const anchor = event.target && event.target.closest ? event.target.closest('a[href]') : null;
      if (!anchor || anchor === hoveredAnchor) return;

      const url = isEligibleAnchor(anchor);
      if (!url || isSameDocument(url)) return;

      clearHoverTimer();
      hoveredAnchor = anchor;
      hoverTimer = window.setTimeout(function () {
        hoverTimer = null;
        prefetchUrl(url);
      }, PREFETCH_DELAY_MS);
    },
    { passive: true }
  );

  document.addEventListener(
    'pointerout',
    function (event) {
      if (!hoveredAnchor) return;
      const related = event.relatedTarget;
      if (!related || !hoveredAnchor.contains(related)) {
        clearHoverTimer();
      }
    },
    { passive: true }
  );

  document.addEventListener(
    'touchstart',
    function (event) {
      const anchor = event.target && event.target.closest ? event.target.closest('a[href]') : null;
      const url = isEligibleAnchor(anchor);
      if (!url || isSameDocument(url)) return;
      prefetchUrl(url);
    },
    { passive: true }
  );
})();
