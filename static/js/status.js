(function () {
  var SITES = [
    ['website', 'Website', 'lasikar.com', 'https://lasikar.com/'],
    ['signin', 'Sign-in', 'sign in, register, billing', 'https://auth.lasikar.com/static/images/icon.png'],
    ['fit', 'Fit', 'fit.lasikar.com', 'https://fit.lasikar.com/healthz'],
    ['move', 'Move', 'move.lasikar.com', 'https://move.lasikar.com/healthz']
  ];
  var DATA = 'https://raw.githubusercontent.com/Lasikar/Lasikar-Status/data/status.json';
  var DAYS = 90, OLD = 45 * 60000, data = null, failed = false, reach = {};
  var $ = function (id) { return document.getElementById(id); };
  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function names(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; }
  function long(ms) {
    var m = Math.max(1, Math.round(ms / 60000)), h = Math.floor(m / 60), d = Math.floor(h / 24);
    function n(x, w) { return x + ' ' + w + (x === 1 ? '' : 's'); }
    return m < 60 ? n(m, 'minute') : h < 24 ? n(h, 'hour') + (m % 60 ? ' ' + n(m % 60, 'minute') : '') : n(d, 'day') + (h % 24 ? ' ' + n(h % 24, 'hour') : '');
  }
  function when(t) { return new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function hour(t) { return new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
  // milliseconds a site was down between two moments
  function down(site, a, b) {
    return data.problems.reduce(function (sum, p) {
      if (p.site !== site) return sum;
      return sum + Math.max(0, Math.min(b, p.to ? Date.parse(p.to) : Date.now()) - Math.max(a, Date.parse(p.from)));
    }, 0);
  }

  function headline() {
    var box = $('now'), age = data ? Date.now() - Date.parse(data.checked) : 0, off = [], kind, title, text;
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
    box.className = 'now ' + kind; box.querySelector('strong').textContent = title; box.querySelector('p').textContent = text;
  }

  function lists() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var checked = {}; data.days.forEach(function (d) { checked[d] = 1; });
    var since = Date.parse(data.since), box = $('sites'); box.textContent = '';
    SITES.forEach(function (s) {
      var row = make('div', 'site'), head = make('header'), left = make('div'), bars = make('div', 'bars'), tip = make('div', 'tip'), now = data.sites[s[0]];
      left.appendChild(make('b', '', s[1])); left.appendChild(make('small', '', s[2]));
      head.appendChild(left); head.appendChild(make('span', 'state ' + (!now ? 'none' : now.up ? 'ok' : 'bad'), !now ? 'Not known' : now.up ? 'Working' : 'Not working')); row.appendChild(head);
      tip.hidden = true;
      for (var i = DAYS - 1; i >= 0; i--) (function (i) {
        var a = new Date(today); a.setDate(a.getDate() - i); var b = new Date(a); b.setDate(b.getDate() + 1);
        // the days in the file are UTC days: a local day was checked when one of the UTC days it touches was
        var seen = b > since && (checked[a.toISOString().slice(0, 10)] || checked[new Date(b - 1).toISOString().slice(0, 10)]);
        var ms = seen ? down(s[0], +a, +b) : 0, bar = make('i', !seen ? 'none' : !ms ? 'ok' : ms <= 3600000 ? 'some' : 'bad');
        var day = a.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
        bar.addEventListener('pointerenter', function () {
          tip.textContent = day + ': ' + (!seen ? 'not checked' : ms ? 'down for ' + long(ms) : 'no problem'); tip.hidden = false;
          tip.style.left = Math.min(Math.max(6, bar.offsetLeft + bar.offsetWidth / 2 - tip.offsetWidth / 2), row.clientWidth - tip.offsetWidth - 6) + 'px';
        });
        bar.addEventListener('pointerleave', function () { tip.hidden = true; });
        bars.appendChild(bar);
      })(i);
      var from = Math.max(since, +today - (DAYS - 1) * 864e5), all = Date.now() - from, part = all > 0 ? 100 * (1 - down(s[0], from, Date.now()) / all) : 100;
      var pct = part === 100 ? '100' : (Math.floor(part * 100) / 100).toFixed(2);
      bars.setAttribute('role', 'img'); bars.setAttribute('aria-label', s[1] + ' worked ' + pct + '% of the time');
      var ends = make('div', 'ends'); ends.appendChild(make('span', '', '90 days ago')); ends.appendChild(make('span', '', 'Working ' + pct + '% of the time')); ends.appendChild(make('span', '', 'Today'));
      row.appendChild(bars); row.appendChild(ends); row.appendChild(tip); box.appendChild(row);
    });

    // problems that began together are one entry
    var past = $('past'), groups = []; past.textContent = '';
    data.problems.slice().sort(function (a, b) { return a.from < b.from ? 1 : -1; }).forEach(function (p) {
      var g = groups.filter(function (g) { return g.from === p.from && g.to === p.to; })[0];
      if (g) g.sites.push(p.site); else groups.push({ from: p.from, to: p.to, sites: [p.site] });
    });
    if (!groups.length) past.appendChild(make('p', 'empty', 'No problems since ' + new Date(data.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + ', when this page began.'));
    groups.slice(0, 20).forEach(function (g) {
      var e = make('div', 'problem'), l = SITES.filter(function (s) { return g.sites.indexOf(s[0]) >= 0; }).map(function (s) { return s[1]; });
      e.appendChild(make('b', '', (l.length === SITES.length ? 'Lasikar' : names(l)) + (l.length > 1 && l.length < SITES.length ? (g.to ? ' were' : ' are') : (g.to ? ' was' : ' is')) + ' not working'));
      e.appendChild(make('span', '', g.to ? when(g.from) + ', for about ' + long(Date.parse(g.to) - Date.parse(g.from)) : 'Since ' + when(g.from) + ', still open'));
      past.appendChild(e);
    });
  }

  function load() {
    var minute = Math.floor(Date.now() / 60000);
    fetch(DATA + '?t=' + minute, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { data = d; lists(); headline(); }).catch(function () {
      if (data) return;
      $('sites').textContent = ''; $('sites').appendChild(make('p', 'empty', 'The history cannot be loaded right now.'));
      $('past').textContent = ''; $('past').appendChild(make('p', 'empty', 'The history cannot be loaded right now.')); headline();
    });
    fetch('message.txt?t=' + minute, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { $('message').textContent = t.trim(); $('message').hidden = !t.trim(); }).catch(function () {});
    // from the visitor's own device: tells at once when an address cannot be reached at all
    SITES.forEach(function (s) {
      var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 12000);
      fetch(s[3], { mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal }).then(function () { reach[s[0]] = true; }, function () { reach[s[0]] = false; }).then(function () { clearTimeout(timer); headline(); });
    });
  }
  load(); setInterval(function () { if (!document.hidden) load(); }, 120000);

  $('year').textContent = new Date().getFullYear();
  function edge() { $('nav').classList.toggle('solid', window.scrollY > 40); }
  window.addEventListener('scroll', edge); edge();
  $('theme').addEventListener('click', function () {
    var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', h = location.hostname.split('.');
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('lsk_theme', t); } catch (e) {}
    if (h.slice(-2).join('.') === 'lasikar.com') document.cookie = 'lsk_theme=' + t + '; domain=.lasikar.com; path=/; max-age=31536000; SameSite=Lax; Secure';
  });
})();
