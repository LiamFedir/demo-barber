(function () {
  'use strict';
  var BB = window.BB;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- Фото з запасним варіантом, якщо Unsplash недоступний ---------- */
  function guardImage(img) {
    function broken() {
      img.classList.add('is-broken');
      if (img.parentElement && !img.classList.contains('hero__img')) img.parentElement.classList.add('img-fallback');
    }
    img.addEventListener('error', broken);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) broken();
  }
  function photo(src, alt, eager) {
    var i = new Image();
    i.alt = alt || '';
    if (!eager) i.loading = 'lazy';
    i.decoding = 'async';
    i.src = src;
    guardImage(i);
    return i;
  }

  /* ---------- Шапка, меню ---------- */
  var nav = $('#nav'), burger = $('#burger');
  function onScroll() { nav.classList.toggle('nav--solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  burger.addEventListener('click', function () {
    var open = nav.classList.toggle('nav--open');
    burger.setAttribute('aria-expanded', open);
    document.body.classList.toggle('lock', open);
  });
  $$('#menu a').forEach(function (a) {
    a.addEventListener('click', function () {
      nav.classList.remove('nav--open');
      burger.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('lock');
    });
  });

  /* ---------- Hero ---------- */
  var hero = $('#heroImg');
  hero.src = BB.HERO_IMG;
  guardImage(hero);
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Послуги ---------- */
  var serviceList = $('#serviceList');
  BB.SERVICES.forEach(function (s, i) {
    var c = el('article', 'service reveal');
    c.style.setProperty('--d', (i % 4) * 70 + 'ms');
    var top = el('div', 'service__top');
    top.appendChild(el('h3', null, s.name));
    top.appendChild(el('span', 'service__dots'));
    top.appendChild(el('b', 'service__price', BB.money(s.price)));
    c.appendChild(top);
    c.appendChild(el('p', 'service__desc', s.desc));
    var bot = el('div', 'service__bot');
    bot.appendChild(el('span', 'service__time', '⏱ ' + s.min + ' хв'));
    var b = el('button', 'link', 'Записатися →');
    b.type = 'button';
    b.addEventListener('click', function () { state.service = s.id; resetTime(); renderAll(); goBooking(); });
    bot.appendChild(b);
    c.appendChild(bot);
    serviceList.appendChild(c);
  });

  /* ---------- Майстри ---------- */
  var masterList = $('#masterList');
  BB.MASTERS.forEach(function (m, i) {
    var c = el('article', 'master reveal');
    c.style.setProperty('--d', i * 90 + 'ms');
    var ph = el('div', 'master__photo');
    ph.appendChild(photo(m.photo, 'Майстер ' + m.name));
    c.appendChild(ph);
    var body = el('div', 'master__body');
    body.appendChild(el('p', 'master__role', m.role));
    body.appendChild(el('h3', null, m.name));
    body.appendChild(el('p', 'master__desc', m.desc));
    var tags = el('ul', 'tags');
    m.tags.forEach(function (t) { tags.appendChild(el('li', null, t)); });
    body.appendChild(tags);
    var b = el('button', 'btn btn--ghost btn--sm', 'Записатися до майстра');
    b.type = 'button';
    b.addEventListener('click', function () { state.master = m.id; resetTime(); renderAll(); goBooking(); });
    body.appendChild(b);
    c.appendChild(body);
    masterList.appendChild(c);
  });

  /* ---------- Галерея + лайтбокс ---------- */
  var grid = $('#galleryGrid'), lb = $('#lightbox'), lbImg = $('#lbImg'), lbIdx = 0, lastFocus = null;
  BB.GALLERY.forEach(function (g, i) {
    var b = el('button', 'shot reveal');
    b.type = 'button';
    b.style.setProperty('--d', (i % 4) * 60 + 'ms');
    b.setAttribute('aria-label', 'Відкрити фото: ' + g.alt);
    b.appendChild(photo(g.thumb, g.alt));
    b.addEventListener('click', function () { openLb(i); });
    grid.appendChild(b);
  });
  function showLb() {
    var g = BB.GALLERY[lbIdx];
    lbImg.src = g.full; lbImg.alt = g.alt;
  }
  function openLb(i) {
    lastFocus = document.activeElement;
    lbIdx = i; showLb();
    lb.hidden = false; document.body.classList.add('lock');
    $('#lbClose').focus();
  }
  function closeLb() {
    lb.hidden = true; document.body.classList.remove('lock');
    if (lastFocus) lastFocus.focus();
  }
  function stepLb(d) { lbIdx = (lbIdx + d + BB.GALLERY.length) % BB.GALLERY.length; showLb(); }
  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', function () { stepLb(-1); });
  $('#lbNext').addEventListener('click', function () { stepLb(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });

  /* ---------- Онлайн-запис ---------- */
  var state = { service: null, master: null, date: null, time: null };
  var fService = $('#fService'), fMaster = $('#fMaster'), fDate = $('#fDate'), fTime = $('#fTime');
  var timeHint = $('#timeHint'), formError = $('#formError');
  var nameInput = $('#fName'), phoneInput = $('#fPhone');

  function resetTime() { state.time = null; }
  function goBooking() { $('#booking').scrollIntoView({ behavior: 'smooth', block: 'start' }); }

  function radio(group, value, checked, onChange) {
    var l = el('label', 'opt');
    var i = document.createElement('input');
    i.type = 'radio'; i.name = group; i.value = value; i.checked = checked;
    i.addEventListener('change', function () { onChange(value); });
    l.appendChild(i);
    return { label: l, input: i };
  }

  function renderServices() {
    fService.textContent = '';
    BB.SERVICES.forEach(function (s) {
      var r = radio('service', s.id, state.service === s.id, function (v) { state.service = v; resetTime(); renderAll(); });
      var box = el('span', 'opt__box');
      box.appendChild(el('span', 'opt__name', s.name));
      box.appendChild(el('span', 'opt__meta', s.min + ' хв · ' + BB.money(s.price)));
      r.label.appendChild(box);
      fService.appendChild(r.label);
    });
  }

  function renderMasters() {
    fMaster.textContent = '';
    BB.MASTERS.forEach(function (m) {
      var r = radio('master', m.id, state.master === m.id, function (v) { state.master = v; resetTime(); renderAll(); });
      var box = el('span', 'opt__box opt__box--master');
      var av = el('span', 'avatar');
      av.appendChild(photo(m.photo, ''));
      box.appendChild(av);
      var t = el('span', 'opt__txt');
      t.appendChild(el('span', 'opt__name', m.name));
      t.appendChild(el('span', 'opt__meta', m.role.split(' · ').pop()));
      box.appendChild(t);
      r.label.appendChild(box);
      fMaster.appendChild(r.label);
    });
  }

  function renderDates() {
    fDate.textContent = '';
    var today = new Date();
    for (var i = 0; i < BB.DAYS_AHEAD; i++) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      var iso = BB.fmtISO(d);
      var r = radio('date', iso, state.date === iso, function (v) { state.date = v; resetTime(); renderAll(); });
      r.label.className = 'opt opt--date';
      var box = el('span', 'opt__box');
      box.appendChild(el('span', 'dow', i === 0 ? 'сьогодні' : BB.DAYS_SHORT[d.getDay()]));
      box.appendChild(el('span', 'dnum', String(d.getDate())));
      box.appendChild(el('span', 'dmon', BB.MONTHS[d.getMonth()].slice(0, 3) + '.'));
      r.label.appendChild(box);
      fDate.appendChild(r.label);
    }
  }

  function currentSlots() {
    var s = BB.byId(BB.SERVICES, state.service);
    if (!s || !state.master || !state.date) return null;
    return BB.slotsFor(state.master, state.date, s.min);
  }

  function renderTimes() {
    fTime.textContent = '';
    var slots = currentSlots();
    if (!slots) {
      timeHint.textContent = 'Спершу оберіть послугу, майстра та дату — і ми покажемо вільний час.';
      return;
    }
    var freeCount = slots.filter(function (s) { return s.free; }).length;
    if (state.time && !slots.some(function (s) { return s.time === state.time && s.free; })) state.time = null;
    if (!freeCount) {
      timeHint.textContent = 'На цю дату вільних місць немає. Спробуйте іншу дату або майстра.';
    } else {
      timeHint.textContent = 'Вільних вікон: ' + freeCount + '. Недоступний час позначено сірим.';
    }
    slots.forEach(function (s) {
      var r = radio('time', s.time, state.time === s.time, function (v) { state.time = v; renderSummary(); });
      r.label.className = 'opt opt--time' + (s.free ? '' : ' is-taken');
      r.input.disabled = !s.free;
      r.label.appendChild(el('span', 'opt__box', s.time));
      fTime.appendChild(r.label);
    });
  }

  function renderSummary() {
    var s = BB.byId(BB.SERVICES, state.service), m = BB.byId(BB.MASTERS, state.master);
    $('#sService').textContent = s ? s.name : '—';
    $('#sMaster').textContent = m ? m.name : '—';
    $('#sDate').textContent = state.date ? BB.dateLong(state.date) : '—';
    $('#sTime').textContent = state.time || '—';
    $('#sDur').textContent = s ? s.min + ' хв' : '—';
    $('#sPrice').textContent = s ? BB.money(s.price) : '—';
  }

  function renderAll() {
    renderServices(); renderMasters(); renderDates(); renderTimes(); renderSummary();
    showError('');
  }

  function showError(msg) { formError.textContent = msg; formError.hidden = !msg; }

  /* Телефон у форматі +380 XX XXX XX XX */
  function phoneDigits(v) {
    var d = v.replace(/\D/g, '');
    if (/^3(8(0)?)?$/.test(d)) return '';
    if (d.indexOf('380') === 0) d = d.slice(3);
    else if (d.indexOf('80') === 0) d = d.slice(2);
    else if (d.charAt(0) === '0') d = d.slice(1);
    return d.slice(0, 9);
  }
  function phoneFmt(d) {
    if (!d) return '';
    var s = '+380 ' + d.slice(0, 2);
    if (d.length > 2) s += ' ' + d.slice(2, 5);
    if (d.length > 5) s += ' ' + d.slice(5, 7);
    if (d.length > 7) s += ' ' + d.slice(7, 9);
    return s;
  }
  phoneInput.addEventListener('input', function () { phoneInput.value = phoneFmt(phoneDigits(phoneInput.value)); });

  function newId() {
    return 'BB-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  }

  $('#bookForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var s = BB.byId(BB.SERVICES, state.service), m = BB.byId(BB.MASTERS, state.master);
    var name = nameInput.value.trim().replace(/\s+/g, ' ');
    var digits = phoneDigits(phoneInput.value);

    if (!s) return showError('Оберіть послугу.');
    if (!m) return showError('Оберіть майстра.');
    if (!state.date) return showError('Оберіть дату.');
    if (!state.time) return showError('Оберіть вільний час.');
    if (name.length < 2) { nameInput.focus(); return showError('Вкажіть, будь ласка, ваше імʼя.'); }
    if (digits.length !== 9) { phoneInput.focus(); return showError('Вкажіть повний номер телефону у форматі +380 XX XXX XX XX.'); }

    // повторна перевірка: слот міг зайняти запис з іншої вкладки
    var list = BB.loadBookings();
    var slot = BB.slotsFor(m.id, state.date, s.min, list).filter(function (x) { return x.time === state.time; })[0];
    if (!slot || !slot.free) {
      resetTime(); renderTimes(); renderSummary();
      return showError('Цей час уже зайнято. Оберіть, будь ласка, інший.');
    }

    var booking = {
      id: newId(), createdAt: new Date().toISOString(), status: 'new',
      serviceId: s.id, serviceName: s.name, price: s.price, duration: s.min,
      masterId: m.id, masterName: m.name, date: state.date, time: state.time,
      name: name, phone: phoneFmt(digits)
    };
    list.push(booking);
    if (!BB.saveBookings(list)) return showError('Не вдалося зберегти запис: браузер блокує локальне сховище.');

    showConfirm(booking);
    state = { service: null, master: null, date: null, time: null };
    nameInput.value = ''; phoneInput.value = '';
    renderAll();
  });

  // оновлюємо слоти, якщо запис створено в іншій вкладці
  window.addEventListener('storage', function (e) { if (e.key === BB.KEY) renderTimes(); });

  /* ---------- Модальне вікно підтвердження ---------- */
  var modal = $('#confirmModal');
  function showConfirm(b) {
    $('#cLead').textContent = 'Дякуємо, ' + b.name + '! Ми зарезервували для вас час.';
    var dl = $('#cList'); dl.textContent = '';
    [['Номер запису', b.id], ['Послуга', b.serviceName], ['Майстер', b.masterName],
     ['Дата', BB.dateLong(b.date)], ['Час', b.time], ['Вартість', BB.money(b.price)],
     ['Телефон', b.phone]].forEach(function (r) {
      var row = el('div');
      row.appendChild(el('dt', null, r[0]));
      row.appendChild(el('dd', null, r[1]));
      dl.appendChild(row);
    });
    lastFocus = document.activeElement;
    modal.hidden = false; document.body.classList.add('lock');
    $('#cClose').focus();
  }
  function closeModal() {
    modal.hidden = true; document.body.classList.remove('lock');
    if (lastFocus && document.body.contains(lastFocus)) lastFocus.focus();
  }
  $('#cClose').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!modal.hidden) closeModal();
      else if (!lb.hidden) closeLb();
    } else if (!lb.hidden) {
      if (e.key === 'ArrowLeft') stepLb(-1);
      if (e.key === 'ArrowRight') stepLb(1);
    }
  });

  renderAll();

  /* ---------- Анімація появи ---------- */
  var items = $$('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (n) { io.observe(n); });
  } else {
    items.forEach(function (n) { n.classList.add('in'); });
  }
})();
