(function () {
  'use strict';

  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !window.__smoothNav
  ) {
    return;
  }

  const smoothNav = window.__smoothNav;
  const STACK_KEY = 'wincDocsReturnStack';
  const RESTORE_KEY = 'wincDocsReturnRestore';
  const MAX_STACK = 10;
  const MAX_ACTIVE_NAV_IDS = 20;
  const FLASH_CLASS = 'return-heading-flash';
  const FLASH_DURATION_MS = 1250;
  const HIDE_DURATION_MS = 200;

  let stack = [];
  let isReturning = false;
  let returnGuardTimer = null;
  let lastClickWasHeadingAnchor = false;
  let sameHashFrame = null;
  let activeFlashHeading = null;
  let activeFlashTimer = null;

  let chipEl = null;
  let actionBtn = null;
  let labelEl = null;
  let closeBtn = null;
  let hideTimer = null;

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function decodeHash(hash) {
    if (!hash || hash === '#') return '';
    const raw = hash.charAt(0) === '#' ? hash.slice(1) : hash;
    try {
      return decodeURIComponent(raw);
    } catch (_) {
      return raw;
    }
  }

  function findHashTarget(hash) {
    if (!hash || hash === '#') return null;
    const raw = hash.charAt(0) === '#' ? hash.slice(1) : hash;
    let target = null;
    try {
      target = document.getElementById(decodeURIComponent(raw));
    } catch (_) {
      // Ignore invalid percent-encoding
    }
    if (!target) {
      target = document.getElementById(raw);
    }
    return target;
  }

  function loadStack() {
    try {
      const raw = window.sessionStorage.getItem(STACK_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const valid = [];
      for (let i = 0; i < parsed.length; i++) {
        const item = parsed[i];
        if (
          item &&
          typeof item === 'object' &&
          typeof item.url === 'string' &&
          typeof item.scrollY === 'number' &&
          typeof item.label === 'string' &&
          typeof item.fromNavId === 'string'
        ) {
          valid.push({
            url: item.url,
            scrollY: item.scrollY,
            label: item.label,
            fromNavId: item.fromNavId,
            toNavId: typeof item.toNavId === 'string' ? item.toNavId : null,
            toDocKey: typeof item.toDocKey === 'string' ? item.toDocKey : '',
            toHash: typeof item.toHash === 'string' ? item.toHash : '',
            activeNavIds: Array.isArray(item.activeNavIds)
              ? item.activeNavIds.filter(function (id) {
                  return typeof id === 'string';
                })
              : [],
            samePage: Boolean(item.samePage),
            sameHistoryEntry: Boolean(item.sameHistoryEntry),
            pending: Boolean(item.pending)
          });
        }
      }
      if (valid.length > MAX_STACK) {
        return valid.slice(valid.length - MAX_STACK);
      }
      return valid;
    } catch (_) {
      return [];
    }
  }

  function saveStack() {
    try {
      if (stack.length === 0) {
        window.sessionStorage.removeItem(STACK_KEY);
      } else {
        window.sessionStorage.setItem(STACK_KEY, JSON.stringify(stack));
      }
    } catch (_) {
      // Ignore sessionStorage errors
    }
  }

  function savePendingRestore(data) {
    try {
      window.sessionStorage.setItem(RESTORE_KEY, JSON.stringify(data));
    } catch (_) {
      // Ignore sessionStorage errors
    }
  }

  function clearPendingRestore() {
    try {
      window.sessionStorage.removeItem(RESTORE_KEY);
    } catch (_) {
      // Ignore sessionStorage errors
    }
  }

  function consumePendingRestore(navId) {
    try {
      const raw = window.sessionStorage.getItem(RESTORE_KEY);
      if (!raw) return null;
      window.sessionStorage.removeItem(RESTORE_KEY);
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.scrollY === 'number' &&
        (!parsed.navId || parsed.navId === navId)
      ) {
        return parsed.scrollY;
      }
    } catch (_) {
      // Ignore sessionStorage errors
    }
    return null;
  }

  function isClearingNavAnchor(anchor) {
    if (!anchor || typeof anchor.closest !== 'function') return false;
    if (
      anchor.closest(
        '#sidebar, #breadcrumbs, #doc-nav, #suggestions, #FlexSearchCollapse, .DocSearch, #top-header, #list-item, .card'
      )
    ) {
      return true;
    }
    if (typeof anchor.querySelector === 'function' && anchor.querySelector('.card')) {
      return true;
    }
    return false;
  }

  function isCrossReferenceAnchor(anchor, url, samePage) {
    const contentEl = document.getElementById('content');
    if (!contentEl || !anchor || !contentEl.contains(anchor)) return false;
    if (isClearingNavAnchor(anchor)) return false;
    if (anchor.classList.contains('anchor')) return false;

    if (samePage) {
      if (!url.hash || url.hash.length <= 1) return false;
      return Boolean(findHashTarget(url.hash));
    }
    return true;
  }

  function getHeadingText(heading) {
    const clone = heading.cloneNode(true);
    clone
      .querySelectorAll('a.anchor, .material-icons, [aria-hidden="true"]')
      .forEach(function (el) {
        el.remove();
      });
    return (clone.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function getPageTitle() {
    const titleEl = document.querySelector('.docs-content .content-title');
    if (titleEl) {
      const clone = titleEl.cloneNode(true);
      clone
        .querySelectorAll('.badge, .material-icons, [aria-hidden="true"]')
        .forEach(function (el) {
          el.remove();
        });
      const text = (clone.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) return text;
    }
    const docTitle = (document.title || '').split(' | ')[0].trim();
    return docTitle || document.title || '上一页';
  }

  function getOriginLabel(anchor) {
    const contentEl = document.getElementById('content');
    if (contentEl && anchor) {
      const headings = contentEl.querySelectorAll('h2, h3, h4');
      let nearest = null;
      for (let i = 0; i < headings.length; i++) {
        const pos = headings[i].compareDocumentPosition(anchor);
        if (
          (pos & window.Node.DOCUMENT_POSITION_FOLLOWING) &&
          !(pos & window.Node.DOCUMENT_POSITION_CONTAINED_BY)
        ) {
          nearest = headings[i];
        } else {
          break;
        }
      }
      if (nearest) {
        const text = getHeadingText(nearest);
        if (text) return text;
      }
    }
    return getPageTitle();
  }

  function clearFlash() {
    if (activeFlashTimer !== null) {
      window.clearTimeout(activeFlashTimer);
      activeFlashTimer = null;
    }
    if (activeFlashHeading) {
      activeFlashHeading.classList.remove(FLASH_CLASS);
      activeFlashHeading = null;
    }
  }

  function flashHeading(hash) {
    if (!hash || hash === '#' || prefersReducedMotion()) return;
    const target = findHashTarget(hash);
    if (!target || !/^H[1-6]$/.test(target.tagName)) return;

    clearFlash();
    activeFlashHeading = target;
    void target.offsetWidth;
    target.classList.add(FLASH_CLASS);

    const onEnd = function () {
      if (activeFlashHeading === target) {
        clearFlash();
      }
    };
    target.addEventListener('animationend', onEnd, { once: true });
    activeFlashTimer = window.setTimeout(onEnd, FLASH_DURATION_MS);
  }

  function stripPending() {
    while (stack.length > 0 && stack[stack.length - 1].pending) {
      stack.pop();
    }
  }

  function isNavIdActive(entry, navId) {
    if (!entry || !navId) return false;
    if (entry.toNavId === navId) return true;
    return Array.isArray(entry.activeNavIds) && entry.activeNavIds.indexOf(navId) !== -1;
  }

  function addActiveNavId(entry, navId) {
    if (!entry || !navId) return;
    if (!Array.isArray(entry.activeNavIds)) {
      entry.activeNavIds = [];
    }
    if (entry.activeNavIds.indexOf(navId) === -1) {
      entry.activeNavIds.push(navId);
      if (entry.activeNavIds.length > MAX_ACTIVE_NAV_IDS) {
        entry.activeNavIds.splice(0, entry.activeNavIds.length - MAX_ACTIVE_NAV_IDS);
      }
    }
  }

  function getVisibleTop() {
    for (let i = stack.length - 1; i >= 0; i--) {
      if (!stack[i].pending) {
        return stack[i];
      }
    }
    return null;
  }

  function syncSidebarState() {
    if (!chipEl) return;
    const wrapper = document.querySelector('.page-wrapper');
    const isSidebarOpen = Boolean(wrapper && wrapper.classList.contains('toggled'));
    chipEl.classList.toggle('return-chip--sidebar-open', isSidebarOpen);
  }

  function ensureChip() {
    if (chipEl) return;

    chipEl = document.createElement('div');
    chipEl.className = 'return-chip';
    chipEl.setAttribute('role', 'region');
    chipEl.setAttribute('aria-label', '返回提示');
    chipEl.hidden = true;

    actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'return-chip-action';

    const arrowSpan = document.createElement('span');
    arrowSpan.className = 'return-chip-arrow';
    arrowSpan.setAttribute('aria-hidden', 'true');
    arrowSpan.textContent = '←';

    const prefixSpan = document.createElement('span');
    prefixSpan.className = 'return-chip-prefix';
    prefixSpan.textContent = '返回';

    labelEl = document.createElement('span');
    labelEl.className = 'return-chip-label';

    actionBtn.appendChild(arrowSpan);
    actionBtn.appendChild(prefixSpan);
    actionBtn.appendChild(labelEl);

    closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'return-chip-close';
    closeBtn.setAttribute('aria-label', '关闭返回提示');
    closeBtn.title = '关闭返回提示';

    const closeIcon = document.createElement('span');
    closeIcon.setAttribute('aria-hidden', 'true');
    closeIcon.textContent = '×';
    closeBtn.appendChild(closeIcon);

    chipEl.appendChild(actionBtn);
    chipEl.appendChild(closeBtn);
    document.body.appendChild(chipEl);

    syncSidebarState();

    const wrapper = document.querySelector('.page-wrapper');
    if (wrapper && typeof window.MutationObserver === 'function') {
      const observer = new window.MutationObserver(syncSidebarState);
      observer.observe(wrapper, { attributes: true, attributeFilter: ['class'] });
    }

    actionBtn.addEventListener('click', onReturnClick);
    closeBtn.addEventListener('click', onCloseClick);
  }

  function renderChip() {
    const top = getVisibleTop();
    if (!top) {
      if (!chipEl || chipEl.hidden) return;
      if (hideTimer !== null) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
      actionBtn.tabIndex = -1;
      closeBtn.tabIndex = -1;
      chipEl.classList.remove('is-visible');
      if (prefersReducedMotion()) {
        chipEl.hidden = true;
      } else {
        hideTimer = window.setTimeout(function () {
          hideTimer = null;
          if (chipEl && !chipEl.classList.contains('is-visible')) {
            chipEl.hidden = true;
          }
        }, HIDE_DURATION_MS);
      }
      return;
    }

    ensureChip();
    syncSidebarState();

    if (hideTimer !== null) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }

    labelEl.textContent = top.label;
    actionBtn.title = top.label;
    actionBtn.setAttribute('aria-label', '返回 ' + top.label);
    actionBtn.tabIndex = 0;
    closeBtn.tabIndex = 0;

    if (chipEl.hidden) {
      chipEl.hidden = false;
      if (!prefersReducedMotion()) {
        void chipEl.offsetWidth;
      }
    }
    chipEl.classList.add('is-visible');
  }

  function releaseReturnGuard() {
    isReturning = false;
    if (returnGuardTimer !== null) {
      window.clearTimeout(returnGuardTimer);
      returnGuardTimer = null;
    }
  }

  function onCloseClick() {
    if (sameHashFrame !== null) {
      window.cancelAnimationFrame(sameHashFrame);
      sameHashFrame = null;
    }
    stack = [];
    saveStack();
    renderChip();
  }

  function onReturnClick() {
    if (isReturning) return;
    if (sameHashFrame !== null) {
      window.cancelAnimationFrame(sameHashFrame);
      sameHashFrame = null;
    }

    stripPending();
    if (stack.length === 0) {
      saveStack();
      renderChip();
      return;
    }

    const entry = stack.pop();
    saveStack();
    renderChip();

    let entryUrl = null;
    try {
      entryUrl = new URL(entry.url, window.location.href);
    } catch (_) {
      entryUrl = null;
    }

    if (entry.sameHistoryEntry && entryUrl && smoothNav.isSameDocument(entryUrl)) {
      window.scrollTo(0, entry.scrollY);
      if (typeof window.scrollFunction === 'function') {
        try {
          window.scrollFunction();
        } catch (_) {
          // Ignore
        }
      }
      return;
    }

    const curNavId = smoothNav.getStateId();
    const curPrevNavId = smoothNav.getPrevStateId();
    const canHistoryBack = Boolean(
      entry.fromNavId &&
        curNavId === entry.toNavId &&
        curPrevNavId === entry.fromNavId &&
        entry.fromNavId !== curNavId
    );

    isReturning = true;
    returnGuardTimer = window.setTimeout(releaseReturnGuard, 600);

    if (canHistoryBack) {
      smoothNav.setPendingPopRestore(entry.fromNavId, entry.scrollY);
      savePendingRestore({
        navId: entry.fromNavId,
        url: entry.url,
        scrollY: entry.scrollY
      });
      window.history.back();
    } else {
      smoothNav.navigateTo(entry.url, {
        restoreScrollY: entry.scrollY,
        source: 'return'
      });
    }
  }

  function reconcileHistoryPosition(navId, prevNavId) {
    if (stack.length === 0) return;

    for (let i = stack.length - 1; i >= 0; i--) {
      if (!stack[i].sameHistoryEntry && stack[i].fromNavId === navId) {
        stack.length = i;
        return;
      }
    }

    const top = stack[stack.length - 1];
    if (isNavIdActive(top, navId)) {
      return;
    }

    if (prevNavId && isNavIdActive(top, prevNavId)) {
      addActiveNavId(top, navId);
      return;
    }

    stack = [];
  }

  function restoreScrollRobust(targetY) {
    window.scrollTo(0, targetY);
    window.requestAnimationFrame(function () {
      window.scrollTo(0, targetY);
      if (typeof window.scrollFunction === 'function') {
        try {
          window.scrollFunction();
        } catch (_) {
          // Ignore
        }
      }
    });
    if (document.readyState !== 'complete') {
      window.addEventListener(
        'load',
        function () {
          window.scrollTo(0, targetY);
        },
        { once: true }
      );
    }
  }

  function reconcileOnLoad() {
    stack = loadStack();
    const curNavId = smoothNav.getStateId();
    const curPrevNavId = smoothNav.getPrevStateId();

    const restoredY = consumePendingRestore(curNavId);
    if (typeof restoredY === 'number') {
      restoreScrollRobust(restoredY);
    }

    if (stack.length === 0) {
      renderChip();
      return;
    }

    const top = stack[stack.length - 1];
    if (top.pending) {
      const curDocKey = smoothNav.getDocKey(window.location);
      const curHash = decodeHash(window.location.hash);
      const hashMatches = !top.toHash || top.toHash === curHash;
      if (top.toDocKey === curDocKey && hashMatches) {
        top.pending = false;
        top.toNavId = curNavId;
        top.activeNavIds = [curNavId];
        smoothNav.setPrevStateId(top.fromNavId);
        saveStack();
        renderChip();
        if (window.location.hash) {
          flashHeading(window.location.hash);
        }
        return;
      }
      stripPending();
    }

    reconcileHistoryPosition(curNavId, curPrevNavId);
    saveStack();
    renderChip();
  }

  window.addEventListener('smoothnav:will-navigate', function (event) {
    const detail = event && event.detail;
    if (!detail) return;

    if (sameHashFrame !== null) {
      window.cancelAnimationFrame(sameHashFrame);
      sameHashFrame = null;
    }

    const anchor = detail.anchor;
    const url = detail.url;
    const samePage = Boolean(detail.samePage);
    lastClickWasHeadingAnchor = Boolean(anchor && anchor.classList.contains('anchor'));

    if (isClearingNavAnchor(anchor)) {
      stack = [];
      saveStack();
      renderChip();
      return;
    }

    if (!isCrossReferenceAnchor(anchor, url, samePage)) {
      return;
    }

    stripPending();

    const entry = {
      url: detail.currentUrl || window.location.href,
      scrollY: window.scrollY || 0,
      label: getOriginLabel(anchor),
      fromNavId: detail.currentNavId || smoothNav.getStateId(),
      toNavId: null,
      toDocKey: smoothNav.getDocKey(url),
      toHash: decodeHash(url.hash),
      activeNavIds: [],
      samePage: samePage,
      sameHistoryEntry: false,
      pending: true
    };

    stack.push(entry);
    if (stack.length > MAX_STACK) {
      stack.splice(0, stack.length - MAX_STACK);
    }
    saveStack();

    if (samePage && decodeHash(url.hash) === decodeHash(window.location.hash)) {
      const targetHash = url.hash;
      sameHashFrame = window.requestAnimationFrame(function () {
        sameHashFrame = null;
        if (stack.length === 0 || stack[stack.length - 1] !== entry) return;
        const curId = smoothNav.getStateId();
        entry.pending = false;
        entry.toNavId = curId;
        entry.sameHistoryEntry = true;
        entry.activeNavIds = [curId];
        saveStack();
        renderChip();
        flashHeading(targetHash);
      });
    }
  });

  window.addEventListener('smoothnav:navigate', function (event) {
    const detail = event && event.detail;
    if (!detail) return;

    releaseReturnGuard();

    const source = detail.source;
    const newNavId = detail.newNavId;
    const prevNavId = detail.prevNavId || null;
    const samePage = Boolean(detail.samePage);

    let parsedNew = null;
    try {
      parsedNew = new URL(detail.newUrl, window.location.href);
    } catch (_) {
      parsedNew = null;
    }

    if (source === 'return') {
      clearPendingRestore();
      if (stack.length > 0) {
        addActiveNavId(stack[stack.length - 1], newNavId);
      }
      saveStack();
      renderChip();
      return;
    }

    if (source === 'popstate') {
      clearPendingRestore();
      stripPending();
      reconcileHistoryPosition(newNavId, prevNavId);
      saveStack();
      renderChip();
      return;
    }

    if (source === 'link' || source === 'hash') {
      if (stack.length > 0 && stack[stack.length - 1].pending) {
        const top = stack[stack.length - 1];
        top.pending = false;
        top.toNavId = newNavId;
        top.activeNavIds = [newNavId];
        saveStack();
        renderChip();
      } else if (samePage && source === 'hash' && stack.length > 0) {
        addActiveNavId(stack[stack.length - 1], newNavId);
        saveStack();
      }

      if (parsedNew && parsedNew.hash && !lastClickWasHeadingAnchor) {
        flashHeading(parsedNew.hash);
      }
      lastClickWasHeadingAnchor = false;
    }
  });

  window.addEventListener('pageshow', function (event) {
    if (event && event.persisted) {
      releaseReturnGuard();
      reconcileOnLoad();
    }
  });

  reconcileOnLoad();
})();
