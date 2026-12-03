(function () {
  'use strict';

  var yearEl = document.getElementById('footYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  document.getElementById('logoLink').addEventListener('click', function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  var scrollBtn = document.getElementById('scrollTopBtn');
  scrollBtn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  var menuToggle = document.getElementById('menuToggle');
  var mobileNav  = document.getElementById('mobileNav');

  menuToggle.addEventListener('click', function () {
    var isOpen = mobileNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  });

  mobileNav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      mobileNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('click', function (e) {
    if (!mobileNav.contains(e.target) && e.target !== menuToggle) {
      mobileNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });

  var siteHeader = document.getElementById('site-header');

  function onScrollUI() {
    var scrollY = window.scrollY;
    scrollBtn.classList.toggle('show', scrollY > 320);
    siteHeader.classList.toggle('scrolled', scrollY > 10);
  }
  window.addEventListener('scroll', onScrollUI, { passive: true });
  onScrollUI();

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      mobileNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  });

}());

/* ============================================================
   SCROLL-VIDEO SCRUB SCRIPT
============================================================ */
(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var section  = document.getElementById('scroll-video-hero');
  var video    = document.getElementById('svhVideo');
  var progress = document.getElementById('svhProgress');
  var content  = document.getElementById('svhContent');

  if (!section || !video) return;

  var revealObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        content.classList.add('is-visible');
        revealObs.disconnect();
      }
    });
  }, { threshold: 0.1 });
  revealObs.observe(section);

  var videoReady    = false;
  var videoDuration = 0;
  var pendingSeek   = null;

  function unlockAndPrepare() {
    if (videoReady) return;
    var playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.then(function () {
        video.pause();
        video.currentTime = 0;
        videoReady = true;
        videoDuration = video.duration || 0;
        if (pendingSeek !== null) { video.currentTime = pendingSeek; pendingSeek = null; }
      }).catch(function () {
        videoReady = true;
        videoDuration = video.duration || 0;
      });
    } else {
      video.pause();
      videoReady = true;
      videoDuration = video.duration || 0;
    }
  }

  function onMeta() { videoDuration = video.duration || 0; unlockAndPrepare(); }

  if (video.readyState >= 1) { onMeta(); }
  else { video.addEventListener('loadedmetadata', onMeta, { passive: true, once: true }); }

  video.addEventListener('canplaythrough', function () {
    if (!videoReady) unlockAndPrepare();
  }, { passive: true, once: true });

  var ticking = false;

  function scrub() {
    ticking = false;
    var rect       = section.getBoundingClientRect();
    var sectionH   = section.offsetHeight;
    var viewH      = window.innerHeight;
    var scrolled   = -rect.top;
    var scrollable = sectionH - viewH;
    var pct = Math.max(0, Math.min(1, scrolled / scrollable));

    if (progress) progress.style.transform = 'scaleX(' + pct.toFixed(4) + ')';

    if (videoDuration > 0) {
      var target = pct * videoDuration;
      var delta  = Math.abs(video.currentTime - target);
      if (delta > 0.02) {
        if (videoReady) { video.currentTime = target; }
        else { pendingSeek = target; }
      }
    }
  }

  function onScroll() {
    if (!ticking) { requestAnimationFrame(scrub); ticking = true; }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  scrub();

}());

/* ============================================================
   PRODUCT MARQUEE  (auto-scroll + hover pause + manual scroll/drag)
============================================================ */
(function () {
  'use strict';

  var viewport = document.getElementById('bandViewport');
  var track    = document.getElementById('bandTrack');
  if (!viewport || !track) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Typeset each card as a catalog entry: mono material chip + sizes */
  var originals = Array.prototype.slice.call(track.children);
  originals.forEach(function (card) {
    var origin = card.querySelector('.sku-origin');
    if (!origin) return;
    var isPvc = /PVC/i.test(origin.textContent);
    var meta = document.createElement('div');
    meta.className = 'card-meta';
    var matSpan = document.createElement('span');
    matSpan.className = 'mat ' + (isPvc ? 'mat-pvc' : 'mat-eva');
    matSpan.textContent = isPvc ? 'PVC' : 'EVA';
    var idxSpan = document.createElement('span');
    idxSpan.className = 'sku-idx';
    var sz = (card.dataset.sizes || '').split(', ');
    idxSpan.textContent = sz.slice(0, 3).join(', ') + (sz.length > 3 ? ' +' + (sz.length - 3) : '');
    meta.appendChild(matSpan);
    meta.appendChild(idxSpan);
    origin.replaceWith(meta);
  });

  /* Clone cards once for a seamless loop (original set + copy) */
  var halfWidth = 0;
  function buildLoop() {
    var cards = Array.prototype.slice.call(track.children);
    cards.forEach(function (c) {
      var clone = c.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('a').forEach(function (a) { a.setAttribute('tabindex', '-1'); });
      track.appendChild(clone);
    });
    halfWidth = track.scrollWidth / 2;
  }
  buildLoop();
  window.addEventListener('resize', function () { halfWidth = track.scrollWidth / 2; }, { passive: true });

  /* Keep scrollLeft inside [0, halfWidth) so the loop is seamless */
  function normalize() {
    if (halfWidth <= 0) return;
    if (viewport.scrollLeft >= halfWidth) viewport.scrollLeft -= halfWidth;
    else if (viewport.scrollLeft < 0) viewport.scrollLeft += halfWidth;
  }

  /* ── Auto-scroll loop ──
     Browsers round scrollLeft to whole (device) pixels, so adding a
     sub-pixel step each frame gets dropped (e.g. 0.45px/frame on a 120Hz
     screen never moves). Track the position as a float and write it out. */
  var SPEED = 54;           /* px per second */
  var paused = false;
  var mouseInside = false;
  var pos = viewport.scrollLeft;
  var lastTs = 0;

  function tick(ts) {
    var dt = lastTs ? Math.min(ts - lastTs, 100) : 0;
    lastTs = ts;
    /* resync if the user (or momentum scroll) moved it */
    if (paused || Math.abs(viewport.scrollLeft - pos) > 2) pos = viewport.scrollLeft;
    if (!paused && halfWidth > 0) {
      pos += SPEED * dt / 1000;
      if (pos >= halfWidth) pos -= halfWidth;
      viewport.scrollLeft = pos;
    }
    requestAnimationFrame(tick);
  }
  if (!reduce) requestAnimationFrame(tick);

  /* ── Hover pause (real mouse only; touch taps leave a sticky :hover) ── */
  viewport.addEventListener('pointerenter', function (e) {
    if (e.pointerType === 'mouse') { mouseInside = true; paused = true; }
  });
  viewport.addEventListener('pointerleave', function (e) {
    if (e.pointerType === 'mouse') { mouseInside = false; if (!dragging) paused = false; }
  });

  /* ── Manual wheel / touch scroll pause, resume after idle ── */
  var idleTimer = null;
  function pauseTemporarily() {
    paused = true;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (!hovering()) paused = false;
    }, 1500);
  }
  function hovering() { return mouseInside; }

  viewport.addEventListener('wheel', function (e) {
    /* translate vertical wheel into horizontal scroll for trackpads/mice */
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      viewport.scrollLeft += e.deltaY;
      e.preventDefault();
    }
    normalize();
    pauseTemporarily();
  }, { passive: false });

  viewport.addEventListener('scroll', normalize, { passive: true });
  viewport.addEventListener('touchstart', function () { paused = true; }, { passive: true });
  viewport.addEventListener('touchend', pauseTemporarily, { passive: true });

  /* ── Pointer drag to scroll ── */
  var dragging = false, startX = 0, startScroll = 0, dragMoved = false;

  /* Capture the pointer only once it actually moves, so a plain click on a
     card link still navigates but a drag starting on a card still scrolls. */
  viewport.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return; /* touch scrolls natively */
    if (e.target.closest('.card-enquire')) return;
    dragging = true;
    dragMoved = false;
    paused = true;
    startX = e.clientX;
    startScroll = viewport.scrollLeft;
  });
  viewport.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    if (!dragMoved && Math.abs(e.clientX - startX) > 5) {
      dragMoved = true;
      viewport.classList.add('is-dragging');
      viewport.setPointerCapture(e.pointerId);
    }
    if (!dragMoved) return;
    viewport.scrollLeft = startScroll - (e.clientX - startX);
    normalize();
  });
  viewport.addEventListener('dragstart', function (e) { e.preventDefault(); });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove('is-dragging');
    try { viewport.releasePointerCapture(e.pointerId); } catch (_) {}
    pauseTemporarily();
  }
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);

  /* Suppress accidental link clicks after a drag */
  viewport.addEventListener('click', function (e) {
    if (dragMoved && e.target.closest('a')) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  /* Keyboard focus pauses (a11y) */
  viewport.addEventListener('focusin', function () { paused = true; });
  viewport.addEventListener('focusout', function () { if (!hovering()) paused = false; });

}());
