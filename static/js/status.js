(function () {
  var SITES = [
    ['website', 'Website', 'lasikar.com', 'https://lasikar.com/'],
    ['signin', 'Sign-in', 'Sign in, register, billing', 'https://auth.lasikar.com/static/images/icon.png'],
    ['fit', 'Fit', 'fit.lasikar.com', 'https://fit.lasikar.com/healthz'],
    ['move', 'Move', 'move.lasikar.com', 'https://move.lasikar.com/healthz']
  ];
  var DATA = 'https://raw.githubusercontent.com/Lasikar/Lasikar-Status/data/status.json';
  var DAYS = 90, OLD = 45 * 60000, data = null, drawn = false, reach = {}, close = [];
  var WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var $ = function (id) { return document.getElementById(id); };
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function names(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; }
  function long(ms) {
    var m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60), d = Math.floor(h / 24);
    function n(x, w) { return x + ' ' + w + (x === 1 ? '' : 's'); }
    return m < 60 ? n(m, 'minute') : h < 24 ? n(h, 'hour') + (m % 60 ? ' ' + n(m % 60, 'minute') : '') : n(d, 'day') + (h % 24 ? ' ' + n(h % 24, 'hour') : '');
  }
  // 25/12/26 and 2:20 pm, the way every Lasikar product writes them
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function date(t) { t = new Date(t); return two(t.getDate()) + '/' + two(t.getMonth() + 1) + '/' + two(t.getFullYear() % 100); }
  function hour(t) { t = new Date(t); var h = t.getHours(), m = t.getMinutes(); return (h % 12 || 12) + ':' + two(m) + (h < 12 ? ' am' : ' pm'); }
  function when(t) { return date(t) + ', ' + hour(t); }
  // milliseconds a site was down between two moments
  function down(site, a, b) {
    return data.problems.reduce(function (sum, p) {
      if (p.site !== site) return sum;
      return sum + Math.max(0, Math.min(b, p.to ? Date.parse(p.to) : Date.now()) - Math.max(a, Date.parse(p.from)));
    }, 0);
  }

  function headline() {
    var age = data ? Date.now() - Date.parse(data.checked) : 0, off = [], kind, title, text;
    if (data) off = SITES.filter(function (s) { return data.sites[s[0]] && !data.sites[s[0]].up; });
    var here = SITES.filter(function (s) { return reach[s[0]] === false; }), tried = SITES.filter(function (s) { return s[0] in reach; }).length === SITES.length;
    if (off.length) {
      kind = off.length === SITES.length ? 'bad' : 'some';
      title = off.length === SITES.length ? 'Lasikar is not working right now' : names(off.map(function (s) { return s[1]; })) + (off.length > 1 ? ' are' : ' is') + ' not working right now';
      text = 'We are alerted automatically and are looking into it.';
      if (age <= OLD) text += ' Last check at ' + hour(data.checked) + '.';
    } else if (here.length) {
      kind = 'some';
      title = names(here.map(function (s) { return s[1]; })) + ' cannot be reached from your device';
      text = data && age <= OLD ? 'Our last check, at ' + hour(data.checked) + ', found no problem. It may be a new problem, or your internet connection.' : 'It may be a problem on our side, or your internet connection.';
    } else if (data && age <= OLD) {
      kind = 'ok'; title = 'Everything is working'; text = 'Last check at ' + hour(data.checked) + '.';
    } else if (tried) {
      kind = 'ok'; title = 'Lasikar can be reached';
      text = data ? 'Your device reaches every part. The last full check was on ' + when(data.checked) + '.' : 'Your device reaches every part. The history cannot be loaded right now.';
    } else return;
    if ($('title').textContent === title && $('text').textContent === text) return;
    $('now').className = 'now ' + kind; $('title').textContent = title; $('text').textContent = text;
  }

  // the note on one day: with the mouse, a finger or the arrow keys
  function notes(bars, days, row) {
    var tip = make('div', 'tip'), said = make('span', 'sr'), at = -1; tip.hidden = true; said.setAttribute('aria-live', 'polite');
    function show(i) {
      if (i === at) return;
      if (at >= 0) bars.children[at].classList.remove('on');
      at = i; tip.hidden = i < 0; if (i < 0) return;
      var bar = bars.children[i], line = make('span', '', days[i][2]);
      bar.classList.add('on'); line.insertBefore(make('i', 'key ' + days[i][0]), line.firstChild);
      tip.textContent = ''; tip.appendChild(make('b', '', days[i][1])); tip.appendChild(line);
      tip.style.left = Math.min(Math.max(0, bar.offsetLeft + bar.offsetWidth / 2 - tip.offsetWidth / 2), bars.clientWidth - tip.offsetWidth) + 'px';
    }
    function point(e) { var r = bars.getBoundingClientRect(); show(Math.max(0, Math.min(DAYS - 1, Math.floor((e.clientX - r.left) / r.width * DAYS)))); }
    bars.addEventListener('pointermove', point); bars.addEventListener('pointerdown', point);
    // a finger that is lifted leaves the note open; it closes with a tap somewhere else or when the page is scrolled
    bars.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') show(-1); }); bars.addEventListener('pointercancel', function () { show(-1); });
    close.push(function (e) { if (!bars.contains(e.target)) show(-1); });
    bars.addEventListener('blur', function () { show(-1); });
    bars.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') return show(-1);
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); show(Math.max(0, Math.min(DAYS - 1, at < 0 ? DAYS - 1 : at + (e.key === 'ArrowRight' ? 1 : -1))));
      said.textContent = days[at][1] + ', ' + days[at][2];
    });
    bars.appendChild(tip); row.appendChild(said);
  }

  // before the history arrives the rows are already there, so the page does not jump
  function sites() {
    var today = new Date(), checked = {}, since = data ? Date.parse(data.since) : 0, box = $('sites'); today.setHours(0, 0, 0, 0);
    if (data) data.days.forEach(function (d) { checked[d] = 1; });
    if (drawn && (box.contains(document.activeElement) || box.querySelector('.bars > i.on'))) return; // not while someone is reading a day
    drawn = !!data; close = []; box.textContent = ''; box.parentNode.classList.remove('gone');
    SITES.forEach(function (s) {
      var row = make('div', 'site'), name = make('div', 'two'), bars = make('div', 'bars'), days = [], now = data && data.sites[s[0]], pct = '';
      name.appendChild(make('b', '', s[1])); name.appendChild(make('small', '', s[2]));
      for (var i = DAYS - 1; i >= 0; i--) {
        var a = new Date(today); a.setDate(a.getDate() - i); var b = new Date(a); b.setDate(b.getDate() + 1);
        // the days in the file are UTC days: a local day was checked when one of the UTC days it touches was
        var seen = data && b > since && (checked[a.toISOString().slice(0, 10)] || checked[new Date(b - 1).toISOString().slice(0, 10)]);
        var ms = seen ? down(s[0], +a, +b) : 0, kind = !seen ? 'none' : !ms ? 'ok' : ms <= 3600000 ? 'some' : 'bad';
        days.push([kind, WEEK[a.getDay()] + ', ' + date(a), !seen ? 'Not checked' : ms ? 'Down for ' + long(ms) : 'No problem']);
        bars.appendChild(make('i', kind));
      }
      if (data) {
        var from = Math.max(since, +today - (DAYS - 1) * 864e5), all = Date.now() - from, part = all > 0 ? 100 * (1 - down(s[0], from, Date.now()) / all) : 100;
        pct = (part === 100 ? '100' : (Math.floor(part * 100) / 100).toFixed(2)) + '%';
        bars.setAttribute('role', 'img'); bars.setAttribute('aria-label', s[1] + ' worked ' + pct + ' of the time. Use the arrow keys to read each day.'); bars.tabIndex = 0;
        notes(bars, days, row);
      }
      row.appendChild(name); row.appendChild(bars); row.appendChild(make('span', 'part', pct));
      var state = make('span'); state.appendChild(make('span', 'pill ' + (!now ? '' : now.up ? 'ok' : 'bad'), !data ? 'Checking' : !now ? 'Not known' : now.up ? 'Working' : 'Not working'));
      row.appendChild(state); box.appendChild(row);
    });
  }

  function past() {
    // problems that began together are one entry
    var box = $('past'), groups = []; box.textContent = '';
    data.problems.slice().sort(function (a, b) { return a.from < b.from ? 1 : -1; }).forEach(function (p) {
      var g = groups.filter(function (g) { return g.from === p.from && g.to === p.to; })[0];
      if (g) g.sites.push(p.site); else groups.push({ from: p.from, to: p.to, sites: [p.site] });
    });
    if (!groups.length) { box.appendChild(make('p', 'empty', 'No problems since ' + date(data.since) + ', when this page began.')); return; }
    var table = make('table'), head = table.createTHead().insertRow(), body = table.createTBody();
    [['What', ''], ['Started', 'when'], ['How long', 'long'], ['Now', '']].forEach(function (c) { var th = make('th', c[1], c[0]); th.scope = 'col'; head.appendChild(th); });
    groups.slice(0, 20).forEach(function (g) {
      var l = SITES.filter(function (s) { return g.sites.indexOf(s[0]) >= 0; }).map(function (s) { return s[1]; }), row = body.insertRow(), what = row.insertCell();
      var time = long((g.to ? Date.parse(g.to) : Date.now()) - Date.parse(g.from)) + (g.to ? '' : ' so far'), many = l.length > 1 && l.length < SITES.length;
      what.appendChild(make('b', '', (l.length === SITES.length ? 'Lasikar' : names(l)) + (g.to ? (many ? ' were' : ' was') : (many ? ' are' : ' is')) + ' not working'));
      what.appendChild(make('small', '', when(g.from))); what.appendChild(make('small', '', time.charAt(0).toUpperCase() + time.slice(1)));
      row.appendChild(make('td', 'when', when(g.from))); row.appendChild(make('td', 'long', time));
      row.insertCell().appendChild(make('span', 'pill ' + (g.to ? 'ok' : 'bad'), g.to ? 'Fixed' : 'Not working'));
    });
    box.appendChild(table);
  }

  function load() {
    var minute = Math.floor(Date.now() / 60000);
    fetch(DATA + '?t=' + minute, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { data = d; sites(); past(); headline(); }).catch(function () {
      if (data) return;
      ['sites', 'past'].forEach(function (id) { $(id).textContent = ''; $(id).appendChild(make('p', 'empty', 'The history cannot be loaded right now.')); });
      $('sites').parentNode.classList.add('gone'); headline();
    });
    fetch('message.txt?t=' + minute, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { $('message').querySelector('p').textContent = t.trim(); $('message').hidden = !t.trim(); }).catch(function () {});
    // from the visitor's own device: tells at once when an address cannot be reached at all
    SITES.forEach(function (s) {
      var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 12000);
      fetch(s[3], { mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal }).then(function () { reach[s[0]] = true; }, function () { reach[s[0]] = false; }).then(function () { clearTimeout(timer); headline(); });
    });
  }
  sites(); load(); setInterval(function () { if (!document.hidden) load(); }, 120000);

  document.addEventListener('pointerdown', function (e) { close.forEach(function (f) { f(e); }); });
  $('year').textContent = new Date().getFullYear();
  Array.prototype.forEach.call(document.querySelectorAll('.theme'), function (b) {
    b.addEventListener('click', function () {
      var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', h = location.hostname.split('.');
      document.documentElement.setAttribute('data-theme', t); $('bar').content = t === 'dark' ? '#0F0F0F' : '#F5F5F5';
      try { localStorage.setItem('lsk_theme', t); } catch (e) {}
      if (h.slice(-2).join('.') === 'lasikar.com') document.cookie = 'lsk_theme=' + t + '; domain=.lasikar.com; path=/; max-age=31536000; SameSite=Lax; Secure';
    });
  });
})();
