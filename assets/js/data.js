/* Blade & Beard — спільні дані та логіка слотів (використовується index.html та admin.html) */
(function () {
  'use strict';

  var IMG = 'https://images.unsplash.com/photo-';
  function u(id, w) {
    return IMG + id + '?auto=format&fit=crop&w=' + (w || 800) + '&q=75';
  }

  var SERVICES = [
    { id: 'cut', name: 'Чоловіча стрижка', price: 600, min: 60,
      desc: 'Консультація, миття голови, стрижка ножицями або машинкою та укладка.' },
    { id: 'combo', name: 'Стрижка + борода', price: 950, min: 90,
      desc: 'Повний образ: стрижка, моделювання бороди та гарячий рушник.' },
    { id: 'fade', name: 'Skin fade', price: 700, min: 60,
      desc: 'Плавний перехід до шкіри, чіткі лінії та деталізація контуру.' },
    { id: 'beard', name: 'Оформлення бороди', price: 400, min: 40,
      desc: 'Форма під овал обличчя, контур, догляд оліями та бальзамом.' },
    { id: 'shave', name: 'Королівське гоління', price: 550, min: 45,
      desc: 'Класичне гоління небезпечною бритвою з гарячим рушником.' },
    { id: 'kids', name: 'Дитяча стрижка', price: 450, min: 45,
      desc: 'Для хлопчиків до 12 років. Терпляче та без сліз.' },
    { id: 'duo', name: 'Батько + син', price: 1000, min: 100,
      desc: 'Дві стрижки поспіль в один візит — зручно та приємніше разом.' },
    { id: 'style', name: 'Укладка та догляд', price: 250, min: 20,
      desc: 'Миття, професійна укладка та поради щодо домашнього догляду.' }
  ];

  var MASTERS = [
    { id: 'andriy', name: 'Андрій Коваленко', role: 'Засновник · топ-барбер',
      desc: '12 років у професії. Класичні стрижки, робота ножицями та гоління небезпечною бритвою. Вважає, що гарна стрижка — це тиха впевненість.',
      tags: ['Класика', 'Ножиці', 'Гоління'], photo: u('1507003211169-0a1dd7228f2d', 700) },
    { id: 'maksym', name: 'Максим Бондар', role: 'Барбер-стиліст',
      desc: 'Фахівець із фейдів і сучасних форм. Щороку відвідує міжнародні семінари та привозить у Київ свіжі тренди.',
      tags: ['Skin fade', 'Текстура', 'Укладка'], photo: u('1500648767791-00dcc994a43e', 700) },
    { id: 'dmytro', name: 'Дмитро Мельник', role: 'Майстер бороди',
      desc: 'Борода — його мистецтво. Підбирає форму під риси обличчя, працює з професійними оліями та бальзамами.',
      tags: ['Борода', 'Контури', 'Догляд'], photo: u('1519085360753-af0119f7cbe7', 700) }
  ];

  var GALLERY = [
    { id: '1503951914875-452162b0f3f1', alt: 'Барбер працює з клієнтом' },
    { id: '1585747860715-2ba37e788b70', alt: 'Стрижка машинкою' },
    { id: '1599351431202-1e0f0137899a', alt: 'Майстер за роботою' },
    { id: '1621605815971-fbc98d665033', alt: 'Чітка лінія контуру' },
    { id: '1605497788044-5a32c7078486', alt: 'Оформлення бороди' },
    { id: '1622286342621-4bd786c2447c', alt: 'Класична чоловіча стрижка' },
    { id: '1532710093739-9470acff878f', alt: 'Інтер’єр барбершопу' },
    { id: '1512690459411-b9245aed614b', alt: 'Інструменти барбера' }
  ].map(function (g) { return { alt: g.alt, thumb: u(g.id, 700), full: u(g.id, 1600) }; });

  var HERO_IMG = u('1503951914875-452162b0f3f1', 1920);

  var DAYS_SHORT = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  var DAYS_LONG = ['неділя', 'понеділок', 'вівторок', 'середа', 'четвер', 'пʼятниця', 'субота'];
  var MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня',
    'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];

  var KEY = 'bladebeard.bookings.v1';
  var STEP = 30;            // крок слотів, хв
  var DAYS_AHEAD = 14;      // скільки днів доступно для запису
  var LEAD_MIN = 30;        // мінімум хвилин до початку для сьогоднішніх слотів

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmtISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) {
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function toMin(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function toTime(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function money(n) { return n + ' ₴'; }
  function dateLong(iso) {
    var d = parseISO(iso);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + DAYS_LONG[d.getDay()];
  }

  // Графік роботи: пн–сб 10:00–21:00, нд 11:00–18:00
  function hoursFor(d) {
    return d.getDay() === 0 ? [11 * 60, 18 * 60] : [10 * 60, 21 * 60];
  }

  function loadBookings() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function saveBookings(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch (e) { return false; }
  }

  // Детермінований "зайнятий" розклад, щоб демо виглядало живим
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }
  function seededBusy(masterId, iso, open, close) {
    var out = [];
    for (var t = open; t < close; t += 60) {
      if (hash(masterId + '|' + iso + '|' + t) % 100 < 24) out.push([t, t + 60]);
    }
    return out;
  }

  /** Повертає список слотів [{time, free}] для майстра, дати та тривалості послуги */
  function slotsFor(masterId, iso, duration, bookings) {
    var d = parseISO(iso);
    var hrs = hoursFor(d);
    var open = hrs[0], close = hrs[1];
    var busy = seededBusy(masterId, iso, open, close);
    (bookings || loadBookings()).forEach(function (b) {
      if (b.masterId === masterId && b.date === iso && b.status !== 'cancelled') {
        var s = toMin(b.time);
        busy.push([s, s + (b.duration || 60)]);
      }
    });
    var now = new Date();
    var isToday = fmtISO(now) === iso;
    var nowMin = now.getHours() * 60 + now.getMinutes() + LEAD_MIN;
    var slots = [];
    for (var t = open; t + duration <= close; t += STEP) {
      var end = t + duration;
      var free = !busy.some(function (r) { return t < r[1] && end > r[0]; });
      if (isToday && t < nowMin) free = false;
      slots.push({ time: toTime(t), free: free });
    }
    return slots;
  }

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  window.BB = {
    SERVICES: SERVICES, MASTERS: MASTERS, GALLERY: GALLERY, HERO_IMG: HERO_IMG,
    DAYS_SHORT: DAYS_SHORT, MONTHS: MONTHS, DAYS_AHEAD: DAYS_AHEAD, KEY: KEY,
    pad: pad, fmtISO: fmtISO, parseISO: parseISO, toMin: toMin, money: money, dateLong: dateLong,
    loadBookings: loadBookings, saveBookings: saveBookings, slotsFor: slotsFor, byId: byId
  };
})();
