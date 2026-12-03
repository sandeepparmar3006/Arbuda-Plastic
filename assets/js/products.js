(function () {
  'use strict';

  var yearEl = document.getElementById('footYear');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  function encodePath(raw) {
    if (raw.startsWith('http')) return raw;
    return raw.split('/').map(encodeURIComponent).join('/');
  }

  /* nav shadow */
  var siteHeader = document.getElementById('site-header');
  window.addEventListener('scroll', function () {
    siteHeader.classList.toggle('scrolled', window.scrollY > 10);
  }, { passive: true });

  /* mobile nav */
  var menuToggle = document.getElementById('menuToggle');
  var mobileNav  = document.getElementById('mobileNav');
  menuToggle.addEventListener('click', function () {
    var open = mobileNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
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

  /* state */
  var allProducts   = [];
  var activeFilters = [];
  var activeSize    = 'all';
  var activeProduct = null;
  var activePhoto   = 0;

  /* DOM */
  var grid          = document.getElementById('productGrid');
  var emptyState    = document.getElementById('emptyState');
  var filterBtns    = document.querySelectorAll('.filter-btn');
  var backdrop      = document.getElementById('modalBackdrop');
  var galleryMain   = document.getElementById('galleryMain');
  var galleryThumbs = document.getElementById('galleryThumbs');
  var galleryPrev   = document.getElementById('galleryPrev');
  var galleryNext   = document.getElementById('galleryNext');
  var modalName     = document.getElementById('modalProductName');
  var modalBadge    = document.getElementById('modalBadge');
  var modalSizes    = document.getElementById('modalSizes');
  var modalCount    = document.getElementById('modalPhotoCount');
  var modalColours  = document.getElementById('modalColours');
  var modalColoursLabel = document.getElementById('modalColoursLabel');
  var modalWA       = document.getElementById('modalWhatsApp');
  var modalClose    = document.getElementById('modalClose');

  /* load — inline data works on file:// and HTTP alike */
  try {
    allProducts = JSON.parse(document.getElementById('products-data').textContent);
    renderGrid();
    injectProductSchema();
  } catch (e) {
    emptyState.textContent = 'Unable to load products. Please refresh or contact us directly.';
    emptyState.classList.add('visible');
  }

  /* ItemList schema built from the same inline data — no duplicated product list to keep in sync */
  function injectProductSchema() {
    var base = 'https://www.arbudaplastic.co.in/';
    var el = document.createElement('script');
    el.type = 'application/ld+json';
    el.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Arbuda Plastic PVC & EVA Footwear Range',
      numberOfItems: allProducts.length,
      itemListElement: allProducts.map(function (p, i) {
        return {
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'Thing',
            name: p.name,
            image: base + encodePath(p.thumbnail),
            material: p.material,
            category: (p.type || []).join(', '),
            brand: { '@type': 'Brand', name: 'KABP' },
            manufacturer: { '@id': base + '#business' }
          }
        };
      })
    });
    document.head.appendChild(el);
  }

  /* filters: OR within a group (EVA + PVC), AND across groups (EVA + Women) */
  function matchesFilters(p) {
    var groups = {};
    activeFilters.forEach(function (f) { (groups[f.group] = groups[f.group] || []).push(f.value); });
    return Object.keys(groups).every(function (g) {
      return groups[g].some(function (v) {
        return p.material === v || (p.type && p.type.indexOf(v) !== -1);
      });
    });
  }

  /* render grid */
  function renderGrid() {
    Array.from(grid.querySelectorAll('.product-card')).forEach(function (c) { c.remove(); });
    var visible = 0;

    allProducts.forEach(function (p, idx) {
      var show = matchesFilters(p) &&
                 (activeSize === 'all' || (p.sizes && p.sizes.indexOf(activeSize) !== -1));
      var card = document.createElement('div');
      card.className = 'product-card';
      card.setAttribute('role', 'listitem');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', p.name + ', ' + p.material + ' footwear');
      if (!show) { card.hidden = true; } else { visible++; }

      var thumb = document.createElement('div');
      thumb.className = 'card-thumb';
      var img = document.createElement('img');
      img.src     = encodePath(p.thumbnail);
      img.alt     = p.name + ' ' + p.material + ' footwear by Arbuda Plastic';
      img.width   = 300;
      img.height  = 300;
      img.loading = idx < 8 ? 'eager' : 'lazy';
      thumb.appendChild(img);

      var body = document.createElement('div');
      body.className = 'card-body';
      var nameEl = document.createElement('p');
      nameEl.className = 'card-name';
      nameEl.textContent = p.name;
      var meta = document.createElement('div');
      meta.className = 'card-meta';
      var badge = document.createElement('span');
      badge.className = 'badge badge-' + p.material.toLowerCase();
      badge.textContent = p.material;
      meta.appendChild(badge);
      if (p.sizes && p.sizes.length) {
        var sz = document.createElement('span');
        sz.className = 'card-sizes';
        sz.textContent = p.sizes.slice(0, 3).join(', ') + (p.sizes.length > 3 ? '...' : '');
        meta.appendChild(sz);
      }
      if (p.colours && p.colours.length > 1) {
        var col = document.createElement('span');
        col.className = 'card-colours';
        col.textContent = p.colours.length + ' colours';
        meta.appendChild(col);
      }
      body.appendChild(nameEl);
      body.appendChild(meta);
      card.appendChild(thumb);
      card.appendChild(body);

      (function (product) {
        function open() { openModal(product); }
        card.addEventListener('click', open);
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
        });
      }(p));

      grid.appendChild(card);
    });

    emptyState.classList.toggle('visible', visible === 0);
  }

  /* filter */
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var value = btn.dataset.filter;
      if (value === 'all') {
        activeFilters = [];
      } else {
        var i = activeFilters.findIndex(function (f) { return f.value === value; });
        if (i === -1) activeFilters.push({ group: btn.dataset.group, value: value });
        else activeFilters.splice(i, 1);
      }
      filterBtns.forEach(function (b) {
        var active = b.dataset.filter === 'all'
          ? activeFilters.length === 0
          : activeFilters.some(function (f) { return f.value === b.dataset.filter; });
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      renderGrid();
    });
  });

  /* size filter: options from the data, sorted by first then second number */
  var sizeSelect = document.getElementById('sizeFilter');
  var sizeList = [];
  allProducts.forEach(function (pr) {
    (pr.sizes || []).forEach(function (z) { if (sizeList.indexOf(z) === -1) sizeList.push(z); });
  });
  sizeList.sort(function (a, b) {
    var x = a.split('x').map(Number), y = b.split('x').map(Number);
    return x[0] - y[0] || x[1] - y[1];
  });
  sizeList.forEach(function (z) {
    var opt = document.createElement('option');
    opt.value = opt.textContent = z;
    sizeSelect.appendChild(opt);
  });
  sizeSelect.addEventListener('change', function () {
    activeSize = sizeSelect.value;
    renderGrid();
  });

  var qFilter = new URLSearchParams(location.search).get('filter');
  Array.prototype.forEach.call(filterBtns, function (b) {
    if (qFilter && b.dataset.filter === qFilter) b.click();
  });

  /* open modal */
  function openModal(p) {
    var url = new URL(location.href);
    url.searchParams.set('product', p.id);
    history.replaceState(null, '', url);

    activeProduct = p;
    activePhoto   = 0;

    modalName.textContent = p.name;
    modalBadge.textContent = '';
    var badge = document.createElement('span');
    badge.className = 'badge badge-' + p.material.toLowerCase();
    badge.textContent = p.material + ' Footwear';
    modalBadge.appendChild(badge);

    modalSizes.innerHTML = '';
    if (p.sizes && p.sizes.length) {
      p.sizes.forEach(function (s) {
        var chip = document.createElement('span');
        chip.className = 'size-chip';
        chip.textContent = s;
        modalSizes.appendChild(chip);
      });
    } else {
      var noSz = document.createElement('p');
      noSz.className = 'no-sizes';
      noSz.textContent = 'Contact us for size availability.';
      modalSizes.appendChild(noSz);
    }

    modalColours.innerHTML = '';
    var hasColours = !!(p.colours && p.colours.length);
    modalColours.hidden = modalColoursLabel.hidden = !hasColours;
    (p.colours || []).forEach(function (c) {
      var chip = document.createElement('span');
      chip.className = 'size-chip colour-chip';
      chip.textContent = c;
      modalColours.appendChild(chip);
    });

    var n = (p.photos && p.photos.length) ? p.photos.length : 0;
    modalCount.textContent = n ? n + ' photo' + (n !== 1 ? 's' : '') : '';

    var msg = encodeURIComponent('Hi, I am interested in the ' + p.name + ' (' + p.material + ') footwear. Please share pricing and MOQ details.');
    modalWA.href = 'https://wa.me/919821351511?text=' + msg;

    buildGallery();

    backdrop.classList.add('open');
    backdrop.inert = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { modalClose.focus(); }, 60);
  }

  /* build gallery (on open) */
  function buildGallery() {
    var photos = (activeProduct && activeProduct.photos) ? activeProduct.photos : [];
    galleryThumbs.innerHTML = '';

    if (!photos.length) {
      galleryMain.src = encodePath(activeProduct.thumbnail);
      galleryMain.alt = activeProduct.name;
      galleryPrev.disabled = true;
      galleryNext.disabled = true;
      return;
    }

    photos.forEach(function (src, i) {
      var t = document.createElement('div');
      t.className = 'gallery-thumb' + (i === 0 ? ' active' : '');
      t.setAttribute('role', 'listitem');
      t.setAttribute('tabindex', '0');
      t.setAttribute('aria-label', 'Photo ' + (i + 1));
      var ti = document.createElement('img');
      ti.src = src; ti.alt = ''; ti.width = 52; ti.height = 52; ti.loading = 'lazy';
      t.appendChild(ti);
      (function (index) {
        t.addEventListener('click', function () { setPhoto(index); });
        t.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPhoto(index); }
        });
      }(i));
      galleryThumbs.appendChild(t);
    });

    setPhoto(0);
  }

  function setPhoto(idx) {
    var photos = (activeProduct && activeProduct.photos) ? activeProduct.photos : [];
    if (!photos.length) return;
    activePhoto = idx;
    galleryMain.src = photos[idx];
    galleryMain.alt = activeProduct.name + ', photo ' + (idx + 1) + ' of ' + photos.length;
    galleryPrev.disabled = idx === 0;
    galleryNext.disabled = idx === photos.length - 1;
    Array.from(galleryThumbs.querySelectorAll('.gallery-thumb')).forEach(function (t, i) {
      t.classList.toggle('active', i === idx);
    });
    var active = galleryThumbs.children[idx];
    if (active) active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  galleryPrev.addEventListener('click', function () {
    if (activePhoto > 0) setPhoto(activePhoto - 1);
  });
  galleryNext.addEventListener('click', function () {
    if (activeProduct && activePhoto < activeProduct.photos.length - 1) setPhoto(activePhoto + 1);
  });

  /* close modal */
  function closeModal() {
    backdrop.classList.remove('open');
    backdrop.inert = true;
    document.body.style.overflow = '';
    activeProduct = null;
    var url = new URL(location.href);
    url.searchParams.delete('product');
    history.replaceState(null, '', url);
  }

  /* deep link: products.html?product=<id> opens that product */
  var qProduct = new URLSearchParams(location.search).get('product');
  if (qProduct) {
    var linked = allProducts.find(function (pr) { return pr.id === qProduct; });
    if (linked) openModal(linked);
  }

  modalClose.addEventListener('click', closeModal);
  backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeModal(); });

  document.addEventListener('keydown', function (e) {
    if (!backdrop.classList.contains('open')) return;
    if (e.key === 'Escape') { closeModal(); return; }
    if (e.key === 'ArrowLeft' && activePhoto > 0) { e.preventDefault(); setPhoto(activePhoto - 1); }
    if (e.key === 'ArrowRight' && activeProduct && activePhoto < activeProduct.photos.length - 1) { e.preventDefault(); setPhoto(activePhoto + 1); }
  });

  /* focus trap */
  document.getElementById('modalPanel').addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var els = Array.from(this.querySelectorAll('button:not([disabled]), a[href], [tabindex="0"]')).filter(function (el) { return !el.hidden; });
    if (!els.length) return;
    if (e.shiftKey && document.activeElement === els[0]) { e.preventDefault(); els[els.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === els[els.length - 1]) { e.preventDefault(); els[0].focus(); }
  });

}());
