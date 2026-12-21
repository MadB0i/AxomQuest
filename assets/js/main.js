/* ============================================================
   AXOMQUEST — shared JS (zero custom mouse cursor animation)
   Every enhancement is optional: no JS, a blocked CDN, or
   prefers-reduced-motion all leave the page fully readable.
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined';
  var hasST = hasGsap && typeof window.ScrollTrigger !== 'undefined';
  if (hasST) { window.gsap.registerPlugin(window.ScrollTrigger); }

  /* ---------- nav shrink + top scroll progress bar ---------- */
  var nav = document.querySelector('.nav');
  var progressBar = document.getElementById('scroll-progress-bar');
  var ticking = false;
  var onScroll = function () {
    var y = window.scrollY || window.pageYOffset || 0;
    if (nav) { nav.classList.toggle('is-scrolled', y > 28); }
    if (progressBar) {
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      var pct = docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0;
      progressBar.style.width = pct.toFixed(1) + '%';
    }
    ticking = false;
  };
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- mobile menu: close after choosing a link ---------- */
  var menu = document.querySelector('.site-menu');
  if (menu) {
    var panel = menu.querySelector('.menu-panel');
    if (panel) {
      Array.prototype.forEach.call(panel.querySelectorAll('a'), function (a) {
        a.addEventListener('click', function () { menu.open = false; });
      });
    }
    document.addEventListener('click', function (e) {
      if (menu.open && !menu.contains(e.target)) { menu.open = false; }
    });
  }

  /* ---------- scroll cue: fade out on first meaningful scroll ---------- */
  var cue = document.querySelector('.hero-scroll');
  if (cue) {
    var onCueScroll = function () {
      if ((window.scrollY || window.pageYOffset) > 90) {
        cue.classList.add('is-gone');
        window.removeEventListener('scroll', onCueScroll);
      }
    };
    window.addEventListener('scroll', onCueScroll, { passive: true });
  }

  /* ---------- scroll-spy: highlight current section in nav (index only) ---------- */
  if (document.querySelector('.hero') && 'IntersectionObserver' in window) {
    var spyLinks = {};
    Array.prototype.forEach.call(document.querySelectorAll('.nav-links a[href^="#"]'), function (a) {
      spyLinks[a.getAttribute('href').slice(1)] = a;
    });
    var spyTargets = ['banner', 'features', 'screens', 'mocks', 'pro']
      .map(function (id) { return document.getElementById(id); })
      .concat([document.querySelector('.hero')])
      .filter(Boolean);
    var clearSpy = function () {
      Object.keys(spyLinks).forEach(function (k) { spyLinks[k].classList.remove('is-active'); });
    };
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var link = spyLinks[en.target.id];
        if (link) {
          clearSpy();
          link.classList.add('is-active');
        } else {
          clearSpy();
        }
      });
    }, { rootMargin: '-32% 0px -55% 0px' });
    spyTargets.forEach(function (t) { spy.observe(t); });
  }

  /* ---------- stat count-up (IntersectionObserver + rAF) ---------- */
  function formatVal(v) { return v.toLocaleString('en-IN'); }
  var counters = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
  counters.forEach(function (el) {
    if (el.getAttribute('data-counted')) return;
    el.setAttribute('data-counted', '1');
    var val = parseInt(el.getAttribute('data-count'), 10) || 0;
    var pre = el.getAttribute('data-prefix') || '';
    var suf = el.getAttribute('data-suffix') || '';
    function setFinal() { el.textContent = pre + formatVal(val) + suf; }
    if (reduceMotion || !('IntersectionObserver' in window)) { setFinal(); return; }
    var started = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || started) return;
        started = true;
        io.unobserve(en.target);
        var dur = 1250, t0 = null;
        function step(ts) {
          if (t0 === null) t0 = ts;
          var p = Math.min((ts - t0) / dur, 1);
          var e = 1 - Math.pow(1 - p, 3);
          el.textContent = pre + formatVal(Math.round(val * e)) + suf;
          if (p < 1) { window.requestAnimationFrame(step); } else { setFinal(); }
        }
        window.requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    io.observe(el);
  });

  /* ---------- hero canvas: subtle drifting coordinate grid ---------- */
  var canvas = document.getElementById('field-canvas');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var GRID = 72, MAJOR = GRID * 4;
    var offX = 0, offY = 0;
    var marks = [];
    var running = false;

    function seedMarks() {
      marks = [];
      var n = Math.max(3, Math.round(W / 420));
      for (var i = 0; i < n; i++) {
        marks.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: -(0.06 + Math.random() * 0.08),
          vy: 0.03 + Math.random() * 0.05,
          label: 'AQ-' + (100 + Math.floor(Math.random() * 880))
        });
      }
    }

    function drawGrid() {
      var mod = function (v, g) { return ((v % g) + g) % g; };
      ctx.lineWidth = 1;

      ctx.strokeStyle = 'rgba(245, 240, 228, 0.04)';
      ctx.beginPath();
      for (var x = mod(offX, GRID); x < W; x += GRID) {
        ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H);
      }
      for (var y = mod(offY, GRID); y < H; y += GRID) {
        ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(212, 175, 55, 0.06)';
      ctx.beginPath();
      for (var x2 = mod(offX, MAJOR); x2 < W; x2 += MAJOR) {
        ctx.moveTo(x2 + 0.5, 0); ctx.lineTo(x2 + 0.5, H);
      }
      for (var y2 = mod(offY, MAJOR); y2 < H; y2 += MAJOR) {
        ctx.moveTo(0, y2 + 0.5); ctx.lineTo(W, y2 + 0.5);
      }
      ctx.stroke();
    }

    function drawMarks() {
      ctx.font = '10px "IBM Plex Mono", monospace';
      ctx.lineWidth = 1;
      for (var i = 0; i < marks.length; i++) {
        var m = marks[i];
        m.x += m.vx; m.y += m.vy;
        if (m.x < -50) m.x = W + 50;
        if (m.y > H + 50) m.y = -50;
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
        ctx.beginPath();
        ctx.moveTo(m.x - 6, m.y + 0.5); ctx.lineTo(m.x + 6, m.y + 0.5);
        ctx.moveTo(m.x + 0.5, m.y - 6); ctx.lineTo(m.x + 0.5, m.y + 6);
        ctx.stroke();
        ctx.fillStyle = 'rgba(178, 195, 187, 0.34)';
        ctx.fillText(m.label, m.x + 10, m.y - 7);
      }
    }

    function frame() {
      offX -= 0.06;
      offY += 0.03;
      ctx.clearRect(0, 0, W, H);
      drawGrid();
      drawMarks();
      if (running) { window.requestAnimationFrame(frame); }
    }

    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      drawGrid();
    }

    function resize() {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedMarks();
      if (reduceMotion) { drawStatic(); }
    }

    function start() {
      if (running || reduceMotion) return;
      running = true;
      window.requestAnimationFrame(frame);
    }
    function stop() { running = false; }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stop(); } else { start(); }
    });
    resize();
    start();
  }

  /* ---------- orchestrated hero entrance (index only) ---------- */
  if (hasGsap && !reduceMotion && document.querySelector('.hero')) {
    var tl = window.gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.fromTo('.nav-inner', { y: -14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.65, delay: 0.04 })
      .fromTo('.hero-badge', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.55 }, 0.16)
      .fromTo('.hero-title .line-inner', { yPercent: 112 }, { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.11 }, 0.25)
      .fromTo('.hero-sub', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.65 }, 0.55)
      .fromTo('.hero-actions', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55 }, 0.68)
      .fromTo('.hero-trust-bar .trust-pill', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.06 }, 0.78)
      .fromTo('.hero-fineprint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.95)
      .fromTo('.hero-preview', { autoAlpha: 0, y: 28, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.85, ease: 'power3.out' }, 0.35)
      .fromTo('.hero-rule', { scaleX: 0 }, { scaleX: 1, duration: 0.85, ease: 'power2.inOut', transformOrigin: 'left center' }, 0.78)
      .fromTo('.hero-stats .stat', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.08 }, 0.85);
  }

  /* ---------- scroll-triggered reveals + banner parallax ---------- */
  if (hasGsap && hasST && !reduceMotion) {
    /* Kaziranga banner gentle scroll parallax zoom */
    var bannerImg = document.querySelector('.banner-img');
    if (bannerImg) {
      window.gsap.fromTo(bannerImg,
        { scale: 1.08, yPercent: -3 },
        {
          scale: 1,
          yPercent: 3,
          ease: 'none',
          scrollTrigger: {
            trigger: '.banner-frame',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8
          }
        }
      );
    }

    window.gsap.utils.toArray('[data-reveal]').forEach(function (el) {
      var type = el.getAttribute('data-reveal');
      var delay = parseFloat(el.getAttribute('data-delay') || '0');

      if (type === 'wipe') {
        var inner = el.querySelector('.line-inner') || el;
        window.gsap.fromTo(inner, { yPercent: 110 }, {
          yPercent: 0, duration: 0.85, ease: 'power4.out', delay: delay,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        });
      } else if (type === 'row') {
        var lineEl = el.querySelector('.row-line');
        if (lineEl) {
          window.gsap.fromTo(lineEl, { scaleX: 0 }, {
            scaleX: 1, duration: 0.75, ease: 'power3.inOut', transformOrigin: 'left center',
            scrollTrigger: { trigger: el, start: 'top 88%', once: true }
          });
        }
        window.gsap.fromTo(el.children, { autoAlpha: 0, x: -14 }, {
          autoAlpha: 1, x: 0, duration: 0.5, stagger: 0.06, delay: delay,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        });
      } else if (type === 'stamp') {
        window.gsap.fromTo(el, { autoAlpha: 0, scale: 1.45, rotation: -18 }, {
          autoAlpha: 1, scale: 1, rotation: -7, duration: 0.65, ease: 'back.out(1.8)',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true }
        });
      } else {
        var from = type === 'fade' ? { autoAlpha: 0, y: 14 } : { autoAlpha: 0, y: 26 };
        window.gsap.fromTo(el, from, {
          autoAlpha: 1, y: 0, duration: type === 'fade' ? 0.55 : 0.75,
          ease: 'power3.out', delay: delay,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        });
      }
    });

    /* feature grid grouped stagger */
    var featGrid = document.querySelector('.feature-grid');
    if (featGrid && featGrid.children.length) {
      window.gsap.fromTo(featGrid.children, { autoAlpha: 0, y: 30 }, {
        autoAlpha: 1, y: 0, duration: 0.75, ease: 'power3.out', stagger: 0.1,
        scrollTrigger: { trigger: featGrid, start: 'top 82%', once: true }
      });
    }

    /* animated score bars */
    var scoreFills = window.gsap.utils.toArray('.score-fill[data-bar]');
    if (scoreFills.length) {
      scoreFills.forEach(function (bar) {
        var target = (bar.getAttribute('data-bar') || '0') + '%';
        window.gsap.fromTo(bar, { width: '0%' }, {
          width: target, duration: 1.1, ease: 'power3.out',
          scrollTrigger: { trigger: bar.closest('.mini-score') || bar, start: 'top 88%', once: true }
        });
      });
    }
  }

  /* ---------- language chips micro-interaction ---------- */
  var chipGroup = document.querySelector('[data-lang-chips]');
  if (chipGroup) {
    var chips = chipGroup.querySelectorAll('button[data-lang]');
    var langCode = chipGroup.querySelector('[data-lang-code]');
    var langCopy = chipGroup.querySelector('[data-lang-copy]');
    var langDemo = {
      en: { code: 'EN', text: 'Translate any question instantly while your countdown timer keeps running.' },
      as: { code: 'অসমীয়া', text: 'টাইমাৰ চলি থাকোঁতেই প্ৰশ্নটো অসমীয়ালৈ তৎক্ষণাত অনুবাদ কৰক।' },
      hi: { code: 'हिन्दी', text: 'टाइमर चलता रहे, सवाल का तुरंत हिन्दी में अनुवाद करें।' }
    };
    Array.prototype.forEach.call(chips, function (c) {
      c.addEventListener('click', function () {
        Array.prototype.forEach.call(chips, function (o) {
          o.classList.remove('is-active');
          o.setAttribute('aria-pressed', 'false');
        });
        c.classList.add('is-active');
        c.setAttribute('aria-pressed', 'true');
        var selected = langDemo[c.getAttribute('data-lang')];
        if (selected && langCode && langCopy) {
          langCode.textContent = selected.code;
          langCopy.textContent = selected.text;
        }
      });
    });
  }

  /* ---------- screenshot gallery lightbox ---------- */
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lightbox-img');
  var lbCap = document.getElementById('lightbox-caption');
  var lbClose = document.getElementById('lightbox-close');
  var lastTrigger = null;

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger && lastTrigger.focus) { lastTrigger.focus(); }
  }

  if (lightbox && lbImg && lbCap) {
    Array.prototype.forEach.call(document.querySelectorAll('.screen-btn[data-zoom]'), function (btn) {
      btn.addEventListener('click', function () {
        lastTrigger = btn;
        lbImg.src = btn.getAttribute('data-zoom');
        var innerImg = btn.querySelector('img');
        lbImg.alt = innerImg ? innerImg.alt : 'AxomQuest screenshot';
        lbCap.textContent = btn.getAttribute('data-caption') || '';
        lightbox.hidden = false;
        document.body.style.overflow = 'hidden';
        if (lbClose) { lbClose.focus(); }
      });
    });
    if (lbClose) { lbClose.addEventListener('click', closeLightbox); }
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) { closeLightbox(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeLightbox(); }
    });
  }

  /* ---------- WhatsApp share: append live page URL at runtime ---------- */
  var waShare = document.getElementById('wa-share');
  if (waShare) {
    var waText = 'AxomQuest — 100% Ad-Free ADRE & Assam Police mock tests in Assamese, English & Hindi. 38 free mocks (incl. 8 Assam Special with explanations), Daily 10 & 19 PYQs!';
    waShare.setAttribute('href', 'https://wa.me/?text=' + encodeURIComponent(waText + ' ' + window.location.href));
  }

  /* ---------- try-one-question quiz ---------- */
  var quiz = document.querySelector('.quiz');
  if (quiz) {
    var answerKey = quiz.getAttribute('data-answer');
    var quizOpts = quiz.querySelectorAll('.quiz-opt');
    var quizFeedback = quiz.querySelector('.quiz-feedback');
    var quizReset = quiz.querySelector('.quiz-reset');
    var quizCta = quiz.querySelector('.quiz-cta');
    var EXPLAIN_OK = 'Correct — Hollong (Dipterocarpus macrocarpus) is the State Tree of Assam.';
    var EXPLAIN_NO = 'Not quite — the State Tree of Assam is Hollong (Dipterocarpus macrocarpus).';
    var NOTE_OK = 'No penalty here — in the app, every correct answer earns +1 and every wrong answer costs −0.25.';
    var NOTE_NO = 'In the real exam paper, a wrong answer costs you −0.25. That is exactly how AxomQuest scores you.';

    function lockQuiz() {
      Array.prototype.forEach.call(quizOpts, function (o) { o.disabled = true; });
    }
    Array.prototype.forEach.call(quizOpts, function (o) {
      o.addEventListener('click', function () {
        if (quiz.classList.contains('is-answered')) return;
        quiz.classList.add('is-answered');
        lockQuiz();
        var isOk = o.getAttribute('data-opt') === answerKey;
        var correctOpt = quiz.querySelector('.quiz-opt[data-opt="' + answerKey + '"]');
        if (correctOpt) { correctOpt.classList.add('is-correct'); }
        if (!isOk) { o.classList.add('is-wrong'); }
        quizFeedback.innerHTML =
          '<p class="quiz-explain">' + (isOk ? EXPLAIN_OK : EXPLAIN_NO) + '</p>' +
          '<p class="quiz-note ' + (isOk ? 'is-ok' : 'is-pen') + '">' + (isOk ? NOTE_OK : NOTE_NO) + '</p>';
        if (quizReset) { quizReset.hidden = false; }
        if (quizCta) { quizCta.hidden = false; }
      });
    });
    if (quizReset) {
      quizReset.addEventListener('click', function () {
        quiz.classList.remove('is-answered');
        Array.prototype.forEach.call(quizOpts, function (o) {
          o.disabled = false;
          o.classList.remove('is-correct', 'is-wrong');
        });
        if (quizFeedback) { quizFeedback.innerHTML = ''; }
        quizReset.hidden = true;
        if (quizCta) { quizCta.hidden = true; }
      });
    }
  }
})();
