(function () {
  'use strict';
  var BB = window.BB;
  var $ = function (s) { return document.querySelector(s); };
  var STATUS = { new: 'Новий', done: 'Виконано', cancelled: 'Скасовано' };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;   // textContent — дані клієнта ніколи не потрапляють у HTML
    return n;
  }

  var fMaster = $('#fMaster');
  BB.MASTERS.forEach(function (m) {
    var o = el('option', null, m.name); o.value = m.id; fMaster.appendChild(o);
  });

  var filters = { q: $('#q'), date: $('#fDate'), master: fMaster, status: $('#fStatus') };
  Object.keys(filters).forEach(function (k) {
    filters[k].addEventListener('input', render);
    filters[k].addEventListener('change', render);
  });

  function sortKey(b) { return b.date + ' ' + b.time; }

  function filtered(all) {
    var q = filters.q.value.trim().toLowerCase();
    return all.filter(function (b) {
      if (filters.date.value && b.date !== filters.date.value) return false;
      if (filters.master.value && b.masterId !== filters.master.value) return false;
      if (filters.status.value && (b.status || 'new') !== filters.status.value) return false;
      if (q && (b.name + ' ' + b.phone + ' ' + b.id).toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) { return sortKey(b) < sortKey(a) ? 1 : -1; });
  }

  function renderStats(all) {
    var today = BB.fmtISO(new Date());
    var active = all.filter(function (b) { return b.status !== 'cancelled'; });
    var upcoming = active.filter(function (b) { return (b.status || 'new') === 'new' && b.date >= today; });
    var sum = active.reduce(function (s, b) { return s + (b.price || 0); }, 0);
    var box = $('#stats'); box.textContent = '';
    [['Усього записів', all.length],
     ['На сьогодні', active.filter(function (b) { return b.date === today; }).length],
     ['Майбутніх', upcoming.length],
     ['Сума (без скасованих)', BB.money(sum)]].forEach(function (s) {
      var c = el('div', 'stat');
      c.appendChild(el('b', null, String(s[1])));
      c.appendChild(el('span', null, s[0]));
      box.appendChild(c);
    });
  }

  function update(id, fn) {
    var all = BB.loadBookings();
    for (var i = 0; i < all.length; i++) if (all[i].id === id) { fn(all, i); break; }
    BB.saveBookings(all);
    render();
  }

  function render() {
    var all = BB.loadBookings();
    renderStats(all);
    var list = filtered(all);
    var body = $('#rows'); body.textContent = '';
    $('#empty').hidden = list.length > 0;
    $('#empty').textContent = all.length ? 'За вибраними фільтрами нічого не знайдено.' : 'Записів поки немає.';

    list.forEach(function (b) {
      var st = b.status || 'new';
      var tr = el('tr', st === 'cancelled' ? 'is-cancelled' : '');

      var when = el('td', 'when');
      when.appendChild(el('b', null, BB.dateLong(b.date)));
      when.appendChild(el('span', null, b.time + ' · ' + (b.duration || '?') + ' хв'));
      tr.appendChild(when);

      var cl = el('td');
      cl.appendChild(el('b', null, b.name));
      cl.appendChild(document.createElement('br'));
      var digits = String(b.phone || '').replace(/[^\d+]/g, '');
      var a = el('a', null, b.phone || '—');
      if (/^\+?\d{6,15}$/.test(digits)) a.href = 'tel:' + digits;
      cl.appendChild(a);
      tr.appendChild(cl);

      var svc = BB.byId(BB.SERVICES, b.serviceId), mst = BB.byId(BB.MASTERS, b.masterId);
      tr.appendChild(el('td', null, b.serviceName || (svc && svc.name) || '—'));
      tr.appendChild(el('td', null, b.masterName || (mst && mst.name) || '—'));
      tr.appendChild(el('td', null, BB.money(b.price || 0)));

      var idc = el('td'); idc.appendChild(el('small', null, b.id)); tr.appendChild(idc);

      var stc = el('td', 'st-' + st);
      var sel = document.createElement('select');
      sel.setAttribute('aria-label', 'Статус запису ' + b.id);
      Object.keys(STATUS).forEach(function (k) {
        var o = el('option', null, STATUS[k]); o.value = k; if (k === st) o.selected = true; sel.appendChild(o);
      });
      sel.addEventListener('change', function () {
        update(b.id, function (arr, i) { arr[i].status = sel.value; });
      });
      stc.appendChild(sel); tr.appendChild(stc);

      var act = el('td', 'act');
      var del = el('button', 'x', '✕'); del.type = 'button';
      del.title = 'Видалити запис'; del.setAttribute('aria-label', 'Видалити запис ' + b.id);
      del.addEventListener('click', function () {
        if (confirm('Видалити запис ' + b.id + ' (' + b.name + ')?')) {
          update(b.id, function (arr, i) { arr.splice(i, 1); });
        }
      });
      act.appendChild(del); tr.appendChild(act);

      body.appendChild(tr);
    });
  }

  /* Експорт CSV (з захистом від формул у Excel) */
  function cell(v) {
    var s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  $('#csv').addEventListener('click', function () {
    var rows = [['Номер', 'Дата', 'Час', 'Імʼя', 'Телефон', 'Послуга', 'Майстер', 'Хвилин', 'Сума, грн', 'Статус', 'Створено']];
    filtered(BB.loadBookings()).forEach(function (b) {
      rows.push([b.id, b.date, b.time, b.name, b.phone, b.serviceName, b.masterName, b.duration, b.price, STATUS[b.status || 'new'], b.createdAt]);
    });
    var csv = '﻿' + rows.map(function (r) { return r.map(cell).join(';'); }).join('\r\n');
    var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url; a.download = 'bladebeard-zapysy-' + BB.fmtISO(new Date()) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  });

  $('#clear').addEventListener('click', function () {
    var n = BB.loadBookings().length;
    if (!n) return;
    if (confirm('Видалити ВСІ записи (' + n + ')? Дію не можна скасувати.')) {
      BB.saveBookings([]); render();
    }
  });

  window.addEventListener('storage', function (e) { if (e.key === BB.KEY) render(); });
  render();
})();
