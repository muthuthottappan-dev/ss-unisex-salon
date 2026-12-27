/**
 * SS Unisex Salon — Client-Side Application Script (jQuery)
 * Loads editable data dynamically from ./catalog.json (services, categories, stylists, reviews, gallery).
 * 100% client-side / zero backend — ready for Cloudflare Pages & GitHub Pages.
 */

$(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. STATE & DEFAULTS (Populated from ./catalog.json)
     ------------------------------------------------------------------------ */
  const DEFAULT_SALON_CONFIG = {
    name: 'SS Unisex Salon',
    address: 'Aruppukottai Rd, Villapuram, Madurai, Tamil Nadu 625012',
    plusCode: 'V4X9+4P Villapuram, Tamil Nadu',
    whatsappNumber: '919342936371',
    displayPhone: '+91 93429 36371',
    weekdayOpenMinutes: 8 * 60,        // Mon–Sat 8:00 AM
    sundayOpenMinutes: 8 * 60 + 30,    // Sunday 8:30 AM
    closeMinutes: 22 * 60,             // Daily 10:00 PM
  };

  let SALON_CONFIG = { ...DEFAULT_SALON_CONFIG };
  let SERVICES = [];
  let CATEGORIES = [];
  let STYLISTS = [
    { value: "Surya (Men's Hair & Beard Stylist)", label: "Surya — Men's Hair & Beard Stylist", defaultFor: 'Men' },
    { value: "Sangeetha (Women's Hair & Skincare Stylist)", label: "Sangeetha — Women's Hair & Skincare Stylist", defaultFor: 'Women' },
    { value: 'Any Available Stylist', label: 'Any Available Stylist (Surya / Sangeetha)', defaultFor: 'Unisex' },
  ];
  let GALLERY_ITEMS = [];

  const TIME_SLOTS = [
    { label: '08:00 AM', minutes: 8 * 60, weekdayOnly: true },
    { label: '08:30 AM', minutes: 8 * 60 + 30 },
    { label: '09:30 AM', minutes: 9 * 60 + 30 },
    { label: '10:30 AM', minutes: 10 * 60 + 30 },
    { label: '11:30 AM', minutes: 11 * 60 + 30 },
    { label: '12:30 PM', minutes: 12 * 60 + 30 },
    { label: '02:00 PM', minutes: 14 * 60 },
    { label: '03:00 PM', minutes: 15 * 60 },
    { label: '04:00 PM', minutes: 16 * 60 },
    { label: '05:00 PM', minutes: 17 * 60 },
    { label: '06:00 PM', minutes: 18 * 60 },
    { label: '07:00 PM', minutes: 19 * 60 },
    { label: '08:00 PM', minutes: 20 * 60 },
    { label: '09:00 PM', minutes: 21 * 60 },
    { label: '09:30 PM', minutes: 21 * 60 + 30 },
  ];

  // Crisp inline SVG icons for editorial Lookbook cards (no AI images)
  const LOOKBOOK_ICONS = {
    scissors: '<svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path stroke-linecap="round" d="M20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12"/></svg>',
    sparkle: '<svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3l1.9 5.8a2 2 0 001.3 1.3L21 12l-5.8 1.9a2 2 0 00-1.3 1.3L12 21l-1.9-5.8a2 2 0 00-1.3-1.3L3 12l5.8-1.9a2 2 0 001.3-1.3L12 3z"/></svg>',
    wave: '<svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" d="M3 8c2.5-3 5.5-3 8 0s5.5 3 8 0M3 16c2.5-3 5.5-3 8 0s5.5 3 8 0"/></svg>',
    razor: '<svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 20l10-10m0 0l3-3a2.828 2.828 0 014 4l-3 3m-4-4l4 4M7 13l4 4"/></svg>',
    lotus: '<svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3c2.5 3.5 3.5 6.8 3.5 9.5a3.5 3.5 0 01-7 0C8.5 9.8 9.5 6.5 12 3z"/><path stroke-linecap="round" stroke-linejoin="round" d="M4 13c3 .3 5.6 1.8 8 5 2.4-3.2 5-4.7 8-5-1.2 4.4-4.2 7-8 7s-6.8-2.6-8-7z"/></svg>',
    crown: '<svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 18h18L19.5 7l-4.5 4.5L12 5l-3 6.5L4.5 7 3 18z"/></svg>',
  };

  /* ------------------------------------------------------------------------
     2. HELPERS
     ------------------------------------------------------------------------ */
  const formatINR = (amount) => '₹' + Number(amount).toLocaleString('en-IN');

  const formatServicePrice = (svc) => {
    if (!svc) return '—';
    const base = formatINR(svc.price);
    return svc.priceSuffix ? `${base} ${svc.priceSuffix}` : base;
  };

  const parseTimeToMinutes = (hhmm, fallback) => {
    if (typeof hhmm !== 'string' || !/^\d{1,2}:\d{2}$/.test(hhmm.trim())) return fallback;
    const [h, m] = hhmm.trim().split(':').map(Number);
    return h * 60 + m;
  };

  const formatMinutesToLabel = (totalMins) => {
    const h24 = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${String(m).padStart(2, '0')} ${period}`;
  };

  const getLocalTodayISO = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };

  const formatDisplayDate = (isoDate) => {
    if (!isoDate) return '';
    const [y, m, d] = isoDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const getDefaultStylistForCategory = (category) => {
    const match = STYLISTS.find((st) => st.defaultFor === category);
    if (match) return match.value;
    if (category === 'Men') return "Surya (Men's Hair & Beard Stylist)";
    if (category === 'Women') return "Sangeetha (Women's Hair & Skincare Stylist)";
    return 'Any Available Stylist';
  };

  let toastTimer = null;
  const showToast = (message) => {
    const $toast = $('#toast');
    $toast.text(message).removeClass('hidden').stop(true, true).fadeIn(200);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      $toast.fadeOut(280, function () {
        $(this).addClass('hidden');
      });
    }, 2600);
  };

  /* ------------------------------------------------------------------------
     3. FOOTER YEAR & LIVE IST OPEN/CLOSED STATUS BADGE
     ------------------------------------------------------------------------ */
  $('#currentYear').text(new Date().getFullYear());

  const updateOpenStatus = () => {
    const $badge = $('#openStatusBadge');
    try {
      const istParts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(new Date());
      const isSunday = istParts.find((p) => p.type === 'weekday').value === 'Sun';
      const openMins = isSunday ? SALON_CONFIG.sundayOpenMinutes : SALON_CONFIG.weekdayOpenMinutes;
      const openLabel = formatMinutesToLabel(openMins);
      const closeLabel = formatMinutesToLabel(SALON_CONFIG.closeMinutes);
      const h = parseInt(istParts.find((p) => p.type === 'hour').value, 10);
      const m = parseInt(istParts.find((p) => p.type === 'minute').value, 10);
      const isOpen = h * 60 + m >= openMins && h * 60 + m < SALON_CONFIG.closeMinutes;

      if (isOpen) {
        $badge.html(
          '<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>' +
          '<span class="text-emerald-300">Open Now</span>' +
          `<span class="text-silk/70">&bull; Closes ${closeLabel}</span>`
        );
      } else {
        $badge.html(
          '<span class="w-2 h-2 rounded-full bg-amber-400"></span>' +
          '<span class="text-amber-200">Closed Now</span>' +
          `<span class="text-silk/70">&bull; Opens ${openLabel}</span>`
        );
      }
    } catch (e) {
      $badge.html(
        '<span class="w-2 h-2 rounded-full bg-copper-light"></span>' +
        '<span>Mon&ndash;Sat 8 AM &bull; Sun 8:30 AM &ndash; 10 PM</span>'
      );
    }
  };
  updateOpenStatus();

  /* ------------------------------------------------------------------------
     4. STICKY GLASS NAVBAR, ACTIVE LINKS & MOBILE MENU
     ------------------------------------------------------------------------ */
  const $navbar = $('#navbar');
  const $mobileMenuBtn = $('#mobileMenuBtn');
  const $mobileMenu = $('#mobileMenu');

  const updateNavbarState = () => {
    $navbar.toggleClass('scrolled', (window.scrollY || window.pageYOffset) > 40);

    const sections = ['services', 'gallery', 'reviews', 'location'];
    let current = '';
    sections.forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= 160 && rect.bottom >= 160) current = id;
      }
    });
    $('.nav-link').removeClass('active');
    if (current) $(`.nav-link[href="#${current}"]`).addClass('active');
  };

  $mobileMenuBtn.on('click', function () {
    const isOpen = $(this).hasClass('open');
    $(this).toggleClass('open', !isOpen).attr('aria-expanded', String(!isOpen));
    $mobileMenu.stop(true, true).slideToggle(260);
  });

  $('.mobile-nav-link').on('click', function () {
    $mobileMenuBtn.removeClass('open').attr('aria-expanded', 'false');
    $mobileMenu.slideUp(220);
  });

  /* ------------------------------------------------------------------------
     5. SMOOTH GPU-ACCELERATED PARALLAX (CSS Shapes & Typography, iOS-Safe)
     ------------------------------------------------------------------------ */
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $parallaxLayers = $('.parallax-layer');
  let ticking = false;

  const updateParallax = () => {
    ticking = false;
    if (prefersReducedMotion || !$parallaxLayers.length) return;

    const winH = window.innerHeight;
    const deviceScale = window.innerWidth < 640 ? 0.55 : 1;

    $parallaxLayers.each(function () {
      const el = this;
      const stage = el.parentElement;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > winH + 120) return;

      const speed = parseFloat(el.dataset.parallaxSpeed || '0.18') * deviceScale;
      const progress = (rect.top + rect.height / 2 - winH / 2) / winH;
      const shiftY = -progress * 180 * speed;

      if (el.classList.contains('banner-marquee')) {
        const shiftX = progress * 120 * speed;
        el.style.transform = `translate3d(${shiftX.toFixed(2)}px, calc(-50% + ${shiftY.toFixed(2)}px), 0)`;
      } else {
        el.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0)`;
      }
    });
  };

  const onScrollOrResize = () => {
    updateNavbarState();
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateParallax);
    }
  };

  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });
  updateNavbarState();
  updateParallax();

  /* ------------------------------------------------------------------------
     6. REVEAL-ON-SCROLL ANIMATIONS
     ------------------------------------------------------------------------ */
  const revealElements = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );
    revealElements.forEach((el) => revealObserver.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  }

  /* ------------------------------------------------------------------------
     7. SERVICES & PRICING MENU (2-tier Audience + Category Chips + Pagination)
     ------------------------------------------------------------------------ */
  let currentAudience = 'all';
  let currentServiceFilter = 'all';
  let showAllInGrid = false;
  const getInitialLimit = () => (window.innerWidth < 640 ? 6 : 12);

  const getFilteredServices = () => {
    let list = SERVICES;
    if (currentAudience !== 'all') {
      list = list.filter((s) => s.bookingCategory === currentAudience);
    }
    if (currentServiceFilter !== 'all') {
      list = list.filter((s) => s.filterCategory === currentServiceFilter);
    }
    return list;
  };

  const renderServices = () => {
    const filtered = getFilteredServices();
    const limit = getInitialLimit();
    const shouldClamp = currentServiceFilter === 'all' && !showAllInGrid && filtered.length > limit;
    const visible = shouldClamp ? filtered.slice(0, limit) : filtered;

    const html = visible
      .map((s, idx) => {
        const delay = Math.min(idx * 30, 240);
        const badgeHtml = s.badge
          ? `<span class="text-[10px] uppercase tracking-[0.18em] px-2.5 py-0.5 rounded-full bg-copper/15 text-copper-dark border border-copper/30 font-semibold whitespace-nowrap shrink-0">${escapeHtml(s.badge)}</span>`
          : '';
        const stylistHint =
          s.bookingCategory === 'Men'
            ? 'Surya'
            : s.bookingCategory === 'Women'
            ? 'Sangeetha'
            : 'Either Stylist';

        return `
          <article class="service-card light-glass-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between" style="animation-delay:${delay}ms">
            <div>
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="text-[10px] uppercase tracking-[0.18em] text-tealbrand font-semibold truncate">${escapeHtml(s.categoryLabel)} &bull; ${stylistHint}</span>
                ${badgeHtml}
              </div>
              <h3 class="font-serif text-lg sm:text-xl font-medium text-tealbrand-deep leading-snug">${escapeHtml(s.name)}</h3>
              <p class="text-sm text-inkmuted mt-2 leading-relaxed">${escapeHtml(s.description)}</p>
            </div>

            <div class="mt-5 pt-4 border-t border-tealbrand/10 flex items-end justify-between gap-3">
              <div class="min-w-0">
                <p class="font-serif text-xl sm:text-2xl text-copper-dark font-semibold leading-none">
                  ${formatINR(s.price)}
                  ${s.priceSuffix ? `<span class="font-sans text-[11px] font-medium text-inkmuted ml-1">${escapeHtml(s.priceSuffix)}</span>` : ''}
                </p>
                <p class="inline-flex items-center gap-1.5 text-xs text-inkmuted mt-1.5">
                  <svg class="w-3.5 h-3.5 text-copper shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
                  </svg>
                  ${escapeHtml(s.duration)}
                </p>
              </div>
              <button type="button" class="book-service-btn whitespace-nowrap shrink-0" data-service-id="${escapeHtml(s.id)}">
                <span>Book This</span>
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    $('#servicesGrid').html(html);

    // Update Show All / Show Less toggle cleanly
    const $toggleWrap = $('#servicesToggleWrap');
    if (currentServiceFilter === 'all' && filtered.length > limit) {
      $toggleWrap.removeClass('hidden');
      $('#toggleAllServicesLabel').text(
        showAllInGrid ? 'Show Fewer Services' : `Show All ${filtered.length} Services`
      );
    } else {
      $toggleWrap.addClass('hidden');
    }

    const catObj = CATEGORIES.find((c) => c.id === currentServiceFilter);
    const scopeText =
      currentServiceFilter !== 'all'
        ? catObj
          ? catObj.label
          : currentServiceFilter
        : currentAudience === 'all'
        ? 'services'
        : `${currentAudience}'s services`;

    $('#serviceCountLabel').text(
      shouldClamp
        ? `Showing ${visible.length} of ${filtered.length} ${scopeText}`
        : `Showing ${filtered.length} ${scopeText}`
    );
  };

  const renderCategoryTabs = (categories) => {
    const visibleCats =
      currentAudience === 'all'
        ? categories
        : categories.filter((cat) => cat.id === 'all' || cat.bookingCategory === currentAudience);

    if (!visibleCats.some((c) => c.id === currentServiceFilter)) {
      currentServiceFilter = 'all';
    }

    const html = visibleCats
      .map((cat) => {
        const isActive = cat.id === currentServiceFilter;
        const count =
          cat.id === 'all'
            ? SERVICES.filter((s) => currentAudience === 'all' || s.bookingCategory === currentAudience).length
            : SERVICES.filter((s) => s.filterCategory === cat.id).length;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${isActive ? 'true' : 'false'}"
            data-filter="${escapeHtml(cat.id)}"
            class="service-tab${isActive ? ' active' : ''} px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-200"
          >${escapeHtml(cat.label)} <span class="opacity-65 text-[11px] ml-0.5">${count}</span></button>
        `;
      })
      .join('');
    $('#serviceTabs').html(html);
  };

  const renderStylistOptions = (stylists) => {
    if (!Array.isArray(stylists) || !stylists.length) return;
    STYLISTS = stylists;
    const html = stylists
      .map((st) => `<option value="${escapeHtml(st.value)}">${escapeHtml(st.label)}</option>`)
      .join('');
    $('#bookingStylist').html(html);
  };

  /* ------------------------------------------------------------------------
     7B. SIGNATURE LOOKBOOK CARDS & SPOTLIGHT MODAL (NO AI IMAGES)
     ------------------------------------------------------------------------ */
  let currentLightboxIdx = 0;

  const renderGallery = () => {
    if (!GALLERY_ITEMS.length) return;
    const html = GALLERY_ITEMS.map((item, idx) => {
      const themeClass = `lookbook-${escapeHtml(item.theme || 'teal')}`;
      const iconSvg = LOOKBOOK_ICONS[item.icon] || LOOKBOOK_ICONS.sparkle;
      const photoHtml = item.image
        ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="lookbook-photo-bg" loading="lazy" />
           <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/15"></div>`
        : '';

      return `
        <button type="button" class="lookbook-card ${themeClass} reveal is-visible" data-category="${escapeHtml(item.category)}" data-index="${idx}" aria-label="View ${escapeHtml(item.title)}">
          ${photoHtml}
          <div class="relative z-10 flex items-center justify-between w-full">
            <span class="w-12 h-12 rounded-2xl bg-white/14 border border-white/25 backdrop-blur-sm flex items-center justify-center text-silk">
              ${iconSvg}
            </span>
            <span class="text-[10px] uppercase tracking-[0.22em] px-3 py-1 rounded-full bg-white/14 border border-white/25 backdrop-blur-sm font-semibold">
              ${escapeHtml(item.tag)}
            </span>
          </div>

          <div class="relative z-10 mt-10">
            <h3 class="font-serif text-2xl sm:text-[1.65rem] font-medium leading-tight text-silk">${escapeHtml(item.title)}</h3>
            <p class="text-sm text-silk/80 mt-2 leading-relaxed font-light">${escapeHtml(item.desc)}</p>
            <span class="inline-flex items-center gap-1.5 mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-copper-light">
              View &amp; Book &rarr;
            </span>
          </div>
        </button>
      `;
    }).join('');
    $('#galleryGrid').html(html);
  };

  $('#galleryTabs').on('click', '.gallery-tab', function () {
    const $btn = $(this);
    const filter = $btn.data('gfilter');
    $('#galleryTabs .gallery-tab').removeClass('active');
    $btn.addClass('active');
    $('#galleryGrid .lookbook-card').each(function () {
      $(this).toggleClass('is-hidden', !(filter === 'all' || $(this).data('category') === filter));
    });
  });

  const openLightbox = (index) => {
    if (!GALLERY_ITEMS.length) return;
    currentLightboxIdx = (index + GALLERY_ITEMS.length) % GALLERY_ITEMS.length;
    const item = GALLERY_ITEMS[currentLightboxIdx];
    const themeClass = `lookbook-${item.theme || 'teal'}`;
    const iconSvg = LOOKBOOK_ICONS[item.icon] || LOOKBOOK_ICONS.sparkle;

    $('#lightboxVisual')
      .attr('class', `relative p-10 sm:p-14 flex flex-col items-center justify-center text-center text-silk min-h-[240px] ${themeClass}`)
      .html(
        item.image
          ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="w-full max-h-[45vh] object-cover rounded-2xl" />`
          : `<span class="w-20 h-20 rounded-3xl bg-white/15 border border-white/30 flex items-center justify-center mb-4">${iconSvg}</span>
             <p class="font-serif text-3xl italic text-silk/95">${escapeHtml(item.title)}</p>`
      );

    $('#lightboxTag').text(item.tag);
    $('#lightboxTitle').text(item.title);
    $('#lightboxDesc').text(item.desc);
    $('#lightboxCounter').text(`${currentLightboxIdx + 1} / ${GALLERY_ITEMS.length}`);
    $('#lightboxBookBtn').data('service-id', item.serviceId || '');

    $('#lightboxModal').removeClass('hidden');
    $('body').addClass('overflow-hidden');
  };

  const closeLightbox = () => {
    $('#lightboxModal').addClass('hidden');
    $('body').removeClass('overflow-hidden');
  };

  $('#galleryGrid').on('click', '.lookbook-card', function () {
    openLightbox(parseInt($(this).data('index'), 10));
  });
  $('#lightboxClose').on('click', closeLightbox);
  $('#lightboxPrev').on('click', () => openLightbox(currentLightboxIdx - 1));
  $('#lightboxNext').on('click', () => openLightbox(currentLightboxIdx + 1));
  $('#lightboxModal').on('click', function (e) {
    if (e.target === this) closeLightbox();
  });
  $('#lightboxBookBtn').on('click', function () {
    const svcId = $(this).data('service-id');
    closeLightbox();
    if (svcId) jumpToBookingWithService(svcId);
  });

  /* ------------------------------------------------------------------------
     7C. DYNAMIC GOOGLE REVIEWS (from catalog.json + optional liveFeedUrl)
     ------------------------------------------------------------------------ */
  const buildStarString = (rating) => {
    const filled = Math.max(0, Math.min(5, Math.round(Number(rating) || 5)));
    return '★'.repeat(filled) + '☆'.repeat(5 - filled);
  };

  const getInitials = (name) => {
    const parts = String(name || 'G').trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0][0].toUpperCase();
  };

  const normalizeReviewsPayload = (raw, fallback = {}) => {
    if (!raw || typeof raw !== 'object') return fallback;
    const source = raw.result && Array.isArray(raw.result.reviews) ? raw.result : raw;
    const rating = Number(source.rating ?? fallback.rating ?? 5.0);
    const totalReviews = Number(source.totalReviews ?? source.user_ratings_total ?? source.userRatingCount ?? fallback.totalReviews ?? 0);
    const googleMapsUrl = source.googleMapsUrl || source.url || source.googleMapsUri || fallback.googleMapsUrl || '';
    const rawItems = Array.isArray(source.items) ? source.items : Array.isArray(source.reviews) ? source.reviews : [];

    const items = rawItems
      .map((item, idx) => {
        const author = item.author || item.author_name || (item.authorAttribution && item.authorAttribution.displayName) || 'Verified Guest';
        const text = item.text && typeof item.text === 'object' ? item.text.text || '' : item.text || '';
        const dateLabel = item.dateLabel || item.relative_time_description || item.relativePublishTimeDescription || '';
        return {
          author,
          initials: item.initials || getInitials(author),
          rating: Number(item.rating ?? 5),
          tag: item.tag || (idx === 0 ? 'Featured • Google' : 'Google Review'),
          subtitle: item.subtitle || (dateLabel ? `Google Review • ${dateLabel}` : 'Google Review'),
          meta: item.meta || '',
          dateLabel,
          featured: typeof item.featured === 'boolean' ? item.featured : idx === 0,
          text: String(text).trim(),
        };
      })
      .filter((r) => r.text.length > 0);

    return { rating, totalReviews, googleMapsUrl, items };
  };

  const renderReviews = (reviewsData) => {
    const { rating = 5.0, totalReviews = 0, googleMapsUrl = '', items = [] } = reviewsData || {};

    $('#reviewsAvgRating').text(Number(rating).toFixed(1));
    $('#reviewsAvgStars').text(buildStarString(rating)).attr('aria-label', `${Number(rating).toFixed(1)} out of 5 stars`);
    $('#reviewsTotalLabel').text(totalReviews > 0 ? `${totalReviews} Google review${totalReviews === 1 ? '' : 's'} →` : 'View on Google Maps →');
    $('#viewAllReviewsText').text(totalReviews > 0 ? `Read All ${totalReviews} Reviews on Google` : 'Read All Reviews on Google');
    if (googleMapsUrl) $('#reviewsSummaryLink, #viewAllReviewsLink').attr('href', googleMapsUrl);

    const $container = $('#reviewsContainer');
    if (!items.length) {
      $container.html('<div class="lg:col-span-12 py-10 text-center text-sm text-inkmuted">No reviews available yet. Tap below to view our Google profile.</div>');
      return;
    }

    const featuredIdx = Math.max(0, items.findIndex((r) => r.featured));
    const featured = items[featuredIdx];
    const others = items.filter((_, i) => i !== featuredIdx);

    const featuredHtml = `
      <article class="lg:col-span-5 rounded-3xl p-7 sm:p-8 bg-gradient-to-br from-tealbrand-deep via-tealbrand to-tealbrand-soft text-silk shadow-xl border border-copper-light/30 flex flex-col justify-between reveal is-visible">
        <div>
          <div class="flex items-center justify-between gap-2 mb-6">
            <div class="flex gap-1 text-copper-light text-base" aria-label="${featured.rating} stars">${buildStarString(featured.rating)}</div>
            <span class="text-[10px] uppercase tracking-[0.2em] px-2.5 py-0.5 rounded-full bg-white/12 text-copper-light border border-copper-light/35">${escapeHtml(featured.tag)}</span>
          </div>
          <blockquote class="font-serif text-xl sm:text-2xl text-silk leading-snug font-normal italic">
            &ldquo;${escapeHtml(featured.text)}&rdquo;
          </blockquote>
          ${featured.meta ? `<p class="text-xs text-copper-light/90 mt-4">${escapeHtml(featured.meta)}</p>` : ''}
        </div>
        <div class="flex items-center justify-between gap-3 mt-8 pt-5 border-t border-white/15">
          <div class="flex items-center gap-3">
            <span class="w-10 h-10 rounded-full bg-copper-light text-tealbrand-deep text-xs font-bold flex items-center justify-center shrink-0">${escapeHtml(featured.initials)}</span>
            <div>
              <p class="text-sm font-semibold text-silk">${escapeHtml(featured.author)}</p>
              <p class="text-xs text-silk/70">${escapeHtml(featured.subtitle)}</p>
            </div>
          </div>
          ${featured.dateLabel ? `<span class="text-[11px] text-silk/65 shrink-0">${escapeHtml(featured.dateLabel)}</span>` : ''}
        </div>
      </article>
    `;

    const gridColsClass = others.length === 1 ? 'sm:grid-cols-1' : 'sm:grid-cols-2';
    const othersHtml = others.length
      ? `
        <div class="lg:col-span-7 flex overflow-x-auto snap-x snap-mandatory gap-4 -mx-5 px-5 pb-2 no-scrollbar sm:mx-0 sm:px-0 sm:pb-0 sm:overflow-visible sm:grid ${gridColsClass} sm:gap-6">
          ${others
            .map(
              (r) => `
                <article class="review-snap-card light-glass-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between reveal is-visible">
                  <div>
                    <div class="flex items-center justify-between gap-2 mb-4">
                      <div class="flex gap-1 text-copper text-sm" aria-label="${r.rating} stars">${buildStarString(r.rating)}</div>
                      <span class="text-[10px] uppercase tracking-[0.18em] text-tealbrand font-semibold">${escapeHtml(r.tag)}</span>
                    </div>
                    <p class="text-sm text-ink leading-relaxed">
                      &ldquo;${escapeHtml(r.text)}&rdquo;
                    </p>
                  </div>
                  <div class="flex items-center justify-between gap-2 mt-5 pt-4 border-t border-tealbrand/10">
                    <div class="flex items-center gap-3 min-w-0">
                      <span class="w-9 h-9 rounded-full bg-tealbrand/10 border border-tealbrand/20 text-tealbrand text-xs font-bold flex items-center justify-center shrink-0">${escapeHtml(r.initials)}</span>
                      <div class="min-w-0">
                        <p class="text-sm font-semibold text-tealbrand-deep truncate">${escapeHtml(r.author)}</p>
                        <p class="text-xs text-inkmuted truncate">${escapeHtml(r.subtitle)}</p>
                      </div>
                    </div>
                    ${r.dateLabel ? `<span class="text-[10px] text-inkmuted shrink-0">${escapeHtml(r.dateLabel)}</span>` : ''}
                  </div>
                </article>
              `
            )
            .join('')}
        </div>
      `
      : '';

    $container.html(others.length ? featuredHtml + othersHtml : featuredHtml.replace('lg:col-span-5', 'lg:col-span-12'));
  };

  const loadLiveReviewsIfConfigured = async (fallbackReviews) => {
    const liveUrl = fallbackReviews && typeof fallbackReviews.liveFeedUrl === 'string' ? fallbackReviews.liveFeedUrl.trim() : '';
    if (!liveUrl) return;
    try {
      const res = await fetch(liveUrl, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const liveJson = await res.json();
      const normalized = normalizeReviewsPayload(liveJson, fallbackReviews);
      if (normalized.items.length) renderReviews(normalized);
    } catch (err) {
      console.warn('Live reviews feed unavailable, keeping catalog.json reviews:', err);
    }
  };

  const showCatalogLoading = () => {
    $('#serviceCountLabel').text('Loading menu from catalog.json...');
    $('#servicesGrid').html('<div class="col-span-full py-12 text-center text-sm text-inkmuted">Loading services catalog...</div>');
  };

  const showCatalogError = () => {
    $('#serviceCountLabel').text('Unable to load catalog.json');
    $('#servicesGrid').html(`
      <div class="col-span-full light-glass-panel rounded-2xl p-8 text-center">
        <p class="font-serif text-xl text-tealbrand-deep">Could not load <code>catalog.json</code></p>
        <p class="text-sm text-inkmuted mt-2 max-w-md mx-auto">
          Ensure <code>catalog.json</code> sits alongside <code>index.html</code> and preview over HTTP (local server, GitHub Pages, or Cloudflare Pages).
        </p>
        <button type="button" id="retryCatalogBtn" class="btn-outline-teal mt-5 px-6 py-2.5 rounded-full text-xs font-semibold">Retry Loading</button>
      </div>
    `);
  };

  $('#audienceTabs').on('click', '.audience-tab', function () {
    const $btn = $(this);
    currentAudience = $btn.data('audience');
    currentServiceFilter = 'all';
    showAllInGrid = false;
    $('#audienceTabs .audience-tab').removeClass('active').attr('aria-selected', 'false');
    $btn.addClass('active').attr('aria-selected', 'true');
    renderCategoryTabs(CATEGORIES);
    renderServices();
  });

  $('#serviceTabs').on('click', '.service-tab', function () {
    const $btn = $(this);
    currentServiceFilter = $btn.data('filter');
    showAllInGrid = false;
    $('#serviceTabs .service-tab').removeClass('active').attr('aria-selected', 'false');
    $btn.addClass('active').attr('aria-selected', 'true');
    renderServices();
  });

  $('#toggleAllServicesBtn').on('click', function () {
    showAllInGrid = !showAllInGrid;
    renderServices();
  });

  $('#servicesGrid').on('click', '#retryCatalogBtn', () => loadCatalog());

  /* ------------------------------------------------------------------------
     8. BOOKING FORM — AUTO-DEFAULT STYLIST (SURYA=MEN, SANGEETHA=WOMEN)
     ------------------------------------------------------------------------ */
  const $bookingCategory = $('#bookingCategory');
  const $bookingService = $('#bookingService');
  const $bookingDate = $('#bookingDate');
  const $bookingTime = $('#bookingTime');
  const $bookingStylist = $('#bookingStylist');

  const todayISO = getLocalTodayISO();
  $bookingDate.attr('min', todayISO).val(todayISO);

  const populateBookingServices = (category, preferredServiceId = '') => {
    const primary = SERVICES.filter((s) => s.bookingCategory === category);
    const others = SERVICES.filter((s) => s.bookingCategory !== category);

    let html = '<option value="">Choose a service...</option>';
    html += `<optgroup label="${escapeHtml(category)} Services">`;
    primary.forEach((s) => {
      html += `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} — ${formatServicePrice(s)} (${escapeHtml(s.duration)})</option>`;
    });
    html += '</optgroup>';

    if (others.length) {
      html += '<optgroup label="Other Salon Services">';
      others.forEach((s) => {
        html += `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} [${escapeHtml(s.categoryLabel)}] — ${formatServicePrice(s)}</option>`;
      });
      html += '</optgroup>';
    }

    $bookingService.html(html);
    $bookingService.val(preferredServiceId && SERVICES.some((s) => s.id === preferredServiceId) ? preferredServiceId : '');
    updateLiveSummary();
  };

  const applyDefaultStylist = (category) => {
    const targetVal = getDefaultStylistForCategory(category);
    if ($bookingStylist.find(`option[value="${targetVal}"]`).length) {
      $bookingStylist.val(targetVal);
    }
    updateLiveSummary();
  };

  const SLOT_CUTOFF_MINUTES = 5; // Each slot stays open until 5 minutes before start time (e.g. 8:00 PM closes at 7:55 PM)
  let slotCutoffTimer = null;

  const stopSlotTimer = () => {
    if (slotCutoffTimer) {
      clearTimeout(slotCutoffTimer);
      slotCutoffTimer = null;
    }
  };

  const isSlotOpenForDate = (slot, isoDate) => {
    if (!slot) return false;
    if (isoDate !== getLocalTodayISO()) return true;
    const now = new Date();
    const nowSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const cutoffSeconds = (slot.minutes - SLOT_CUTOFF_MINUTES) * 60;
    return nowSeconds < cutoffSeconds;
  };

  // Schedules an automatic refresh at the exact next cutoff moment (e.g., 7:55:00 PM) and stops when none remain
  const scheduleNextSlotCutoff = (availableSlots, isToday) => {
    stopSlotTimer();
    if (!isToday || !availableSlots.length) return;

    const now = new Date();
    const nextSlot = availableSlots[0];
    const cutoffDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, nextSlot.minutes - SLOT_CUTOFF_MINUTES, 0, 150);
    const delayMs = cutoffDate.getTime() - now.getTime();
    if (delayMs > 0) {
      slotCutoffTimer = setTimeout(() => {
        renderTimeSlots();
      }, delayMs);
    }
  };

  const renderTimeSlots = () => {
    const selectedDate = $bookingDate.val();
    const isToday = selectedDate === getLocalTodayISO();
    const selectedIsSunday = (() => {
      if (!selectedDate) return false;
      const [y, m, d] = selectedDate.split('-').map(Number);
      return new Date(y, m - 1, d).getDay() === 0;
    })();
    const activeTime = $bookingTime.val();
    let activeStillValid = false;

    const daySlots = TIME_SLOTS.filter((slot) => !(selectedIsSunday && slot.weekdayOnly));
    // Dynamically hide any slot whose 5-minute cutoff has passed today
    const availableSlots = daySlots.filter((slot) => isSlotOpenForDate(slot, selectedDate));

    if (!availableSlots.length) {
      $('#timeSlotsGrid').html(
        '<div class="col-span-full rounded-xl border border-tealbrand/15 bg-sand/70 px-4 py-3 text-center text-xs font-medium text-inkmuted">All slots for today have closed. Please choose tomorrow or a future date.</div>'
      );
    } else {
      const html = availableSlots
        .map((slot) => {
          const isSelected = slot.label === activeTime;
          if (isSelected) activeStillValid = true;
          return `<button type="button" class="time-slot-btn${isSelected ? ' selected' : ''}" data-time="${escapeHtml(slot.label)}" role="radio" aria-checked="${isSelected ? 'true' : 'false'}">${escapeHtml(slot.label)}</button>`;
        })
        .join('');
      $('#timeSlotsGrid').html(html);
    }

    if (!activeStillValid && activeTime) {
      $bookingTime.val('');
      showToast(`The ${activeTime} slot just closed (5-min cutoff). Please pick another slot.`);
    }

    $('#slotHint').text(
      isToday
        ? availableSlots.length === 0
          ? 'No slots left today — pick tomorrow'
          : `${availableSlots.length} left today (closes 5 min before)`
        : selectedIsSunday
        ? 'Sunday: 8:30 AM – 10:00 PM'
        : 'Mon–Sat: 8:00 AM – 10:00 PM'
    );

    scheduleNextSlotCutoff(availableSlots, isToday);
    updateLiveSummary();
  };

  const updateLiveSummary = () => {
    const svc = SERVICES.find((s) => s.id === $bookingService.val());
    const dateVal = $bookingDate.val();
    const timeVal = $bookingTime.val();
    const stylistVal = $bookingStylist.val() || getDefaultStylistForCategory($bookingCategory.val());

    $('#liveServiceName').text(svc ? svc.name : 'Select a service');
    $('#liveServiceMeta').text(svc ? `${svc.duration} • ${formatServicePrice(svc)}` : '—');
    $('#liveDateTime').text(
      dateVal && timeVal ? `${formatDisplayDate(dateVal)} • ${timeVal}` : dateVal ? `${formatDisplayDate(dateVal)} • Pick time` : 'Not selected yet'
    );
    $('#liveStylist').text(stylistVal.split(' (')[0]);

    const ready = Boolean(svc && dateVal && timeVal);
    $('#liveSummaryBadge')
      .text(ready ? 'Ready to book' : 'In progress')
      .toggleClass('bg-emerald-500/25 text-emerald-200 border-emerald-300/40', ready)
      .toggleClass('bg-white/12 text-copper-light border-copper-light/35', !ready);
  };

  const jumpToBookingWithService = (serviceId) => {
    const svc = SERVICES.find((s) => s.id === serviceId);
    if (!svc) return;

    $bookingCategory.val(svc.bookingCategory);
    populateBookingServices(svc.bookingCategory, svc.id);
    applyDefaultStylist(svc.bookingCategory);
    clearFieldError('bookingService');

    const bookingSection = document.getElementById('booking');
    if (bookingSection) bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const $form = $('#bookingForm');
    $form.removeClass('highlight-pulse');
    void $form[0].offsetWidth;
    $form.addClass('highlight-pulse');

    const shortStylist = getDefaultStylistForCategory(svc.bookingCategory).split(' (')[0];
    showToast(`Selected: ${svc.name} • Stylist: ${shortStylist}`);
  };

  // Hero quick stylist buttons (Surya / Sangeetha)
  $('.quick-stylist-btn').on('click', function () {
    const cat = $(this).data('quick-category');
    const stylist = $(this).data('quick-stylist');
    $bookingCategory.val(cat);
    populateBookingServices(cat);
    $bookingStylist.val(stylist);
    updateLiveSummary();
    document.getElementById('booking').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast(`Booking for ${cat} with ${stylist.split(' (')[0]}`);
  });

  // Category switch -> syncs services AND auto-selects default stylist (Surya=Men, Sangeetha=Women)
  $bookingCategory.on('change', function () {
    const cat = $(this).val();
    populateBookingServices(cat);
    applyDefaultStylist(cat);
    clearFieldError('bookingService');
  });

  $bookingService.on('change', function () {
    const svc = SERVICES.find((s) => s.id === $(this).val());
    if (svc && svc.bookingCategory !== $bookingCategory.val()) {
      $bookingCategory.val(svc.bookingCategory);
      populateBookingServices(svc.bookingCategory, svc.id);
      applyDefaultStylist(svc.bookingCategory);
    }
    clearFieldError('bookingService');
    updateLiveSummary();
  });

  $bookingDate.on('change', function () {
    renderTimeSlots();
    clearFieldError('bookingDate');
  });

  $bookingStylist.on('change', updateLiveSummary);

  $('#timeSlotsGrid').on('click', '.time-slot-btn', function () {
    if ($(this).is(':disabled')) return;
    $bookingTime.val($(this).data('time'));
    $('#timeSlotsGrid .time-slot-btn').removeClass('selected').attr('aria-checked', 'false');
    $(this).addClass('selected').attr('aria-checked', 'true');
    clearFieldError('bookingTime');
    updateLiveSummary();
  });

  $('#servicesGrid').on('click', '.book-service-btn', function () {
    jumpToBookingWithService($(this).data('service-id'));
  });

  /* Validation & Modals */
  const setFieldError = (fieldName, message) => {
    $(`.field-error[data-error-for="${fieldName}"]`).text(message);
    const $input = $(`[name="${fieldName}"]`);
    if ($input.hasClass('form-input')) $input.addClass('invalid');
  };

  const clearFieldError = (fieldName) => {
    $(`.field-error[data-error-for="${fieldName}"]`).text('');
    $(`[name="${fieldName}"]`).removeClass('invalid');
  };

  $('#customerName, #customerPhone').on('input', function () {
    clearFieldError($(this).attr('name'));
  });

  let lastPlainSummary = '';

  const closeConfirmModal = () => {
    $('#confirmationModal').addClass('hidden');
    $('body').removeClass('overflow-hidden');
  };

  $('#confirmClose, #confirmDoneBtn').on('click', closeConfirmModal);
  $('#confirmationModal').on('click', function (e) {
    if (e.target === this) closeConfirmModal();
  });

  $('#copyBookingBtn').on('click', async function () {
    if (!lastPlainSummary) return;
    try {
      await navigator.clipboard.writeText(lastPlainSummary);
    } catch (err) {
      const $temp = $('<textarea>').val(lastPlainSummary).appendTo('body').select();
      document.execCommand('copy');
      $temp.remove();
    }
    $('#copyBookingLabel').text('Copied!');
    showToast('Booking details copied to clipboard');
    setTimeout(() => $('#copyBookingLabel').text('Copy Details'), 2200);
  });

  $(document).on('keydown', function (e) {
    if (!$('#lightboxModal').hasClass('hidden')) {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') openLightbox(currentLightboxIdx - 1);
      if (e.key === 'ArrowRight') openLightbox(currentLightboxIdx + 1);
    } else if (!$('#confirmationModal').hasClass('hidden') && e.key === 'Escape') {
      closeConfirmModal();
    }
  });

  $('#bookingForm').on('submit', function (e) {
    e.preventDefault();
    ['customerName', 'customerPhone', 'bookingCategory', 'bookingService', 'bookingDate', 'bookingTime'].forEach(clearFieldError);

    const name = $('#customerName').val().trim();
    const rawPhone = $('#customerPhone').val().trim();
    const digitsOnly = rawPhone.replace(/\D/g, '');
    const category = $bookingCategory.val();
    const service = SERVICES.find((s) => s.id === $bookingService.val());
    const dateVal = $bookingDate.val();
    const timeVal = $bookingTime.val();
    const stylist = $bookingStylist.val() || getDefaultStylistForCategory(category);
    const notes = $('#bookingNotes').val().trim();

    let isValid = true;
    let firstInvalidEl = null;
    const flagError = (field, msg, $el) => {
      setFieldError(field, msg);
      isValid = false;
      if (!firstInvalidEl && $el && $el.length) firstInvalidEl = $el[0];
    };

    if (name.length < 2) flagError('customerName', 'Please enter your full name.', $('#customerName'));

    const validPhone =
      (digitsOnly.length === 10 && /^[6-9]/.test(digitsOnly)) ||
      (digitsOnly.length === 12 && digitsOnly.startsWith('91') && /^[6-9]/.test(digitsOnly.slice(2))) ||
      (digitsOnly.length === 11 && digitsOnly.startsWith('0') && /^[6-9]/.test(digitsOnly.slice(1)));

    if (!validPhone) flagError('customerPhone', 'Please enter a valid 10-digit mobile number.', $('#customerPhone'));
    if (!service) flagError('bookingService', 'Please select a service.', $bookingService);
    if (!dateVal) flagError('bookingDate', 'Please choose a preferred date.', $bookingDate);
    else if (dateVal < getLocalTodayISO()) flagError('bookingDate', 'Please select today or a future date.', $bookingDate);
    if (!timeVal) {
      flagError('bookingTime', 'Please choose a preferred time slot.', $('#timeSlotsGrid'));
    } else {
      const slotObj = TIME_SLOTS.find((s) => s.label === timeVal);
      if (!isSlotOpenForDate(slotObj, dateVal)) {
        renderTimeSlots();
        flagError('bookingTime', `The ${timeVal} slot just closed (5-minute cutoff). Please pick another slot.`, $('#timeSlotsGrid'));
      }
    }

    if (!isValid) {
      if (firstInvalidEl) firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast('Please complete the highlighted fields.');
      return;
    }

    const refId = `SS-${Math.floor(1000 + Math.random() * 9000)}`;
    const readableDate = formatDisplayDate(dateVal);

    const messageLines = [
      `Hello ${SALON_CONFIG.name}! ✨`,
      `I would like to book an appointment:`,
      ``,
      `• Ref: ${refId}`,
      `• Name: ${name}`,
      `• Phone: ${rawPhone}`,
      `• Category: ${category}`,
      `• Service: ${service.name} (${formatServicePrice(service)} | ${service.duration})`,
      `• Date: ${readableDate}`,
      `• Time: ${timeVal}`,
      `• Stylist: ${stylist}`,
    ];
    if (notes) messageLines.push(`• Notes: ${notes}`);
    messageLines.push(``, `Please confirm my slot. Thank you!`);

    const plainMessage = messageLines.join('\n');
    lastPlainSummary = plainMessage;
    const whatsappUrl = `https://wa.me/${SALON_CONFIG.whatsappNumber}?text=${encodeURIComponent(plainMessage)}`;

    const win = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    const popupBlocked = !win || win.closed || typeof win.closed === 'undefined';

    $('#confirmPopupNotice').html(
      popupBlocked
        ? 'Your browser blocked the automatic WhatsApp popup. Tap <strong>&ldquo;Send on WhatsApp&rdquo;</strong> below to send your appointment details directly.'
        : 'WhatsApp has been opened in a new tab with your booking details ready to send. If you didn&rsquo;t see it, use the backup button below.'
    );

    const summaryRows = [
      ['Booking Ref', refId],
      ['Name', name],
      ['Phone', rawPhone],
      ['Service', `${service.name} (${service.duration})`],
      ['Estimated Price', formatServicePrice(service)],
      ['Date & Time', `${readableDate} at ${timeVal}`],
      ['Stylist', stylist],
    ];
    if (notes) summaryRows.push(['Notes', notes]);

    $('#confirmSummaryBody').html(
      summaryRows
        .map(
          ([k, v]) => `
            <div class="flex justify-between gap-4 border-b border-tealbrand/10 pb-2 last:border-b-0 last:pb-0">
              <span class="text-inkmuted shrink-0">${escapeHtml(k)}</span>
              <span class="text-tealbrand-deep text-right font-semibold break-words">${escapeHtml(v)}</span>
            </div>
          `
        )
        .join('')
    );

    $('#confirmWhatsAppLink').attr('href', whatsappUrl);
    $('#confirmationModal').removeClass('hidden');
    $('body').addClass('overflow-hidden');
  });

  /* ------------------------------------------------------------------------
     9. LOAD CATALOG JSON (Single Source of Truth)
     ------------------------------------------------------------------------ */
  const loadCatalog = async () => {
    showCatalogLoading();
    try {
      const response = await fetch('./catalog.json', { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();

      if (data.salon) {
        SALON_CONFIG = {
          ...DEFAULT_SALON_CONFIG,
          ...data.salon,
          weekdayOpenMinutes: parseTimeToMinutes(data.salon.hours && data.salon.hours.weekdayOpen, DEFAULT_SALON_CONFIG.weekdayOpenMinutes),
          sundayOpenMinutes: parseTimeToMinutes(data.salon.hours && data.salon.hours.sundayOpen, DEFAULT_SALON_CONFIG.sundayOpenMinutes),
          closeMinutes: parseTimeToMinutes(data.salon.hours && data.salon.hours.close, DEFAULT_SALON_CONFIG.closeMinutes),
        };
        updateOpenStatus();
      }

      if (data.specialOffer && data.specialOffer.active && data.specialOffer.text) {
        $('#specialOfferLabel').text(data.specialOffer.label || 'Special Offer');
        $('#specialOfferText').text(data.specialOffer.text);
        $('#specialOfferBanner').removeClass('hidden');
      } else {
        $('#specialOfferBanner').addClass('hidden');
      }

      if (Array.isArray(data.stylists) && data.stylists.length) {
        renderStylistOptions(data.stylists);
      }

      SERVICES = Array.isArray(data.services) ? data.services.filter((s) => s && s.active !== false) : [];
      GALLERY_ITEMS = Array.isArray(data.gallery) ? data.gallery : [];

      if (Array.isArray(data.categories) && data.categories.length) {
        CATEGORIES = data.categories;
        renderCategoryTabs(CATEGORIES);
      }

      renderServices();
      renderGallery();
      populateBookingServices($bookingCategory.val());
      applyDefaultStylist($bookingCategory.val());
      renderTimeSlots();

      if (data.reviews) {
        const normalizedReviews = normalizeReviewsPayload(data.reviews);
        renderReviews(normalizedReviews);
        loadLiveReviewsIfConfigured(data.reviews);
      }
    } catch (err) {
      console.error('Failed to load catalog.json:', err);
      showCatalogError();
    }
  };

  renderTimeSlots();
  loadCatalog();
});
