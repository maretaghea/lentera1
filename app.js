/* ============================================================
   LIS Kleteran — shared logic for the four pages
   Data transcribed from EXCEL SIP.xlsx. Charts are inline SVG.
   ============================================================ */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     1. Data (source: EXCEL SIP.xlsx, uploaded 22 Nov 2026)
  --------------------------------------------------------- */
  const DATA = {
    meta: {
      village: 'Kleteran',
      district: 'Grabag',
      regency: 'Magelang',
      areaHa: 130.028,
      rw: 5,
      rt: 21,
      population: 2503,
      male: 1268,
      female: 1235,
      sexYear: 2025,
      sexMale: 1277,
      sexFemale: 1262,
      sexRatio: 101.19
    },
    hamlets: [
      { name: 'Janggelan', male: 181, female: 171, value: 352 },
      { name: 'Paingan', male: 350, female: 322, value: 672 },
      { name: 'Kleteran I', male: 298, female: 330, value: 628 },
      { name: 'Kleteran II', male: 222, female: 214, value: 436 },
      { name: 'Jetis', male: 217, female: 198, value: 415 }
    ],
    occupations: [
      { label: 'Petani', value: 120, color: '#4f7c5e' },
      { label: 'Buruh Tani', value: 282, color: '#6f9a5f' },
      { label: 'Pengusaha', value: 67, color: '#c9a45e' },
      { label: 'Buruh', value: 421, color: '#5f8fa3' },
      { label: 'Buruh Pabrik', value: 105, color: '#7fa8b5' },
      { label: 'Buruh bangunan', value: 353, color: '#b07a55' },
      { label: 'PNS', value: 62, color: '#3f7d68' },
      { label: 'TNI/POLRI', value: 15, color: '#8b93b8' },
      { label: 'Pensiunan', value: 41, color: '#a58bb5' },
      { label: 'Sopir', value: 43, color: '#d0a24b' },
      { label: 'Pedagang', value: 203, color: '#c8755a' },
      { label: 'Tukang', value: 54, color: '#9a8468' },
      { label: 'Jasa', value: 86, color: '#6fa8a0' },
      { label: 'Lainnya', value: 653, color: '#9aa39b' }
    ],
    religions: [
      { label: 'Islam', value: 2550, color: '#3f7d68' },
      { label: 'Kristen', value: 29, color: '#6fa8a0' },
      { label: 'Khatolik', value: 15, color: '#c3a15b' },
      { label: 'Hindu', value: 0, color: '#b05c43' },
      { label: 'Budha', value: 0, color: '#8b93b8' },
      { label: 'Konghucu', value: 0, color: '#9aa39b' }
    ],
    // Excel has no age sheet — these counts are illustrative only.
    age: { children: 528, working: 1730, elderly: 245 }
  };

  const SHEET = {
    hamlet: 'EXCEL SIP.xlsx · Jumlah Penduduk Menurut Dusun',
    occupation: 'EXCEL SIP.xlsx · JP berdasarkan mata pencaharian',
    religion: 'EXCEL SIP.xlsx · Penduduk Menurut Agama',
    sex: 'EXCEL SIP.xlsx · SEX RATIO (2025)',
    illustrative: 'Ilustratif · belum tersedia di Excel'
  };

  /* ---------------------------------------------------------
     2. Utilities
  --------------------------------------------------------- */
  const NS = 'http://www.w3.org/2000/svg';
  const nf = new Intl.NumberFormat('id-ID');
  const fmt = n => nf.format(n);
  const pct = (n, total) => (n / total * 100).toFixed(1).replace('.', ',') + '%';
  const dec = n => n.toFixed(1).replace('.', ',');

  function svg(tag, attrs, text) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, value));
    if (text != null) node.textContent = text;
    return node;
  }
  function frame(w, h, label) {
    return svg('svg', { viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'xMidYMid meet', role: 'img', 'aria-label': label });
  }
  function titled(shape, title) {
    shape.appendChild(svg('title', {}, title));
    return shape;
  }
  function toast(message, kind) {
    const box = document.getElementById('toast');
    if (!box) return;
    box.textContent = message;
    box.className = 'toast' + (kind ? ' ' + kind : '');
    box.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { box.hidden = true; }, 3800);
  }
  function download(name, content, type) {
    const url = URL.createObjectURL(new Blob([content], { type: type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ---------------------------------------------------------
     3. KPI strip
  --------------------------------------------------------- */
  function renderKpis() {
    const mount = document.getElementById('kpiStrip');
    if (!mount) return;
    const age = DATA.age;
    const dep = (age.children + age.elderly) / age.working * 100;
    const icons = {
      people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.5-3 2.6-4.6 5.5-4.6s5 1.6 5.5 4.6"/><path d="M16 6.6a3 3 0 0 1 0 5.6M17 14.8c2 .5 3.2 1.9 3.5 4.2"/></svg>',
      balance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3v17M5 20h14M4 7h16M6 7 3.5 13h5L6 7ZM18 7l-2.5 6h5L18 7Z"/></svg>',
      depend: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
      area: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v14H4z"/><path d="M4 10h5v9M9 10l5.5-5M14.5 5V19M9 15h10"/></svg>'
    };
    const items = [
      [icons.people, 'Jumlah penduduk', fmt(DATA.meta.population) + ' jiwa', 'tabel dusun · Excel'],
      [icons.balance, 'Rasio jenis kelamin', dec(DATA.meta.sexRatio), DATA.meta.sexYear + ' · per 100 perempuan'],
      [icons.depend, 'Rasio ketergantungan', dec(dep), 'ilustratif · per 100 usia kerja'],
      [icons.area, 'Luas wilayah', DATA.meta.areaHa.toFixed(2).replace('.', ',') + ' ha', DATA.meta.rt + ' RT · ' + DATA.meta.rw + ' RW']
    ];
    mount.innerHTML = items.map(([icon, label, value, sub]) =>
      '<div class="kpi"><div class="kpi-icon">' + icon + '</div><div><span>' + label + '</span><strong>' + value + '</strong><small>' + sub + '</small></div></div>'
    ).join('');
  }

  /* ---------------------------------------------------------
     4. Bar chart — population by hamlet
  --------------------------------------------------------- */
  function renderBar(mount) {
    if (!mount) return;
    const data = DATA.hamlets;
    const w = 640, h = 330, m = { top: 26, right: 20, bottom: 56, left: 52 };
    const iw = w - m.left - m.right, ih = h - m.top - m.bottom;
    const total = data.reduce((s, d) => s + d.value, 0);
    const max = Math.ceil(Math.max.apply(null, data.map(d => d.value)) / 200) * 200;
    const chart = frame(w, h, 'Grafik batang penduduk per dusun');

    for (let i = 0; i <= 4; i++) {
      const value = max / 4 * i;
      const y = m.top + ih - (value / max) * ih;
      chart.appendChild(svg('line', {
        x1: m.left, y1: y, x2: w - m.right, y2: y,
        stroke: i === 0 ? '#cbd3c6' : '#e6e9de',
        'stroke-width': i === 0 ? 1.5 : 1,
        'stroke-dasharray': i === 0 ? '0' : '4 5'
      }));
      chart.appendChild(svg('text', { x: m.left - 9, y: y + 4, 'text-anchor': 'end', class: 'tick' }, fmt(value)));
    }

    const band = iw / data.length;
    const barW = Math.min(72, band * 0.5);
    data.forEach((d, i) => {
      const x = m.left + band * i + (band - barW) / 2;
      const barH = d.value / max * ih;
      const y = m.top + ih - barH;
      chart.appendChild(titled(
        svg('rect', { x: x, y: y, width: barW, height: barH, rx: 5, fill: '#3f7d68', class: 'bar' }),
        d.name + ': ' + fmt(d.value) + ' jiwa (L ' + fmt(d.male) + ' / P ' + fmt(d.female) + ')'
      ));
      chart.appendChild(svg('text', { x: x + barW / 2, y: y - 8, 'text-anchor': 'middle', class: 'bar-val' }, fmt(d.value)));
      chart.appendChild(svg('text', { x: m.left + band * i + band / 2, y: h - 24, 'text-anchor': 'middle', class: 'axis' }, d.name));
      chart.appendChild(svg('text', { x: m.left + band * i + band / 2, y: h - 8, 'text-anchor': 'middle', class: 'tick' }, pct(d.value, total)));
    });
    mount.replaceChildren(chart);
  }

  /* ---------------------------------------------------------
     5. Donut chart — occupation & religion
  --------------------------------------------------------- */
  function renderDonut(mount, data, opts) {
    if (!mount) return;
    const w = opts.w || 520, h = opts.h || 300;
    const cx = opts.cx || 138, cy = opts.cy || 150, r = opts.r || 96, inner = opts.inner || 60;
    const legendX = opts.legendX || 270, startY = opts.startY || 44, step = opts.step || 46;
    const labelSize = opts.labelSize || 11;
    const total = data.reduce((s, d) => s + d.value, 0);
    const chart = frame(w, h, opts.aria);
    let angle = -Math.PI / 2;

    data.forEach(d => {
      const sweep = d.value / total * Math.PI * 2;
      const end = angle + sweep;
      const x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
      const x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
      const xi2 = cx + inner * Math.cos(end), yi2 = cy + inner * Math.sin(end);
      const xi1 = cx + inner * Math.cos(angle), yi1 = cy + inner * Math.sin(angle);
      const large = sweep > Math.PI ? 1 : 0;
      const path = 'M' + x1 + ' ' + y1 + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x2 + ' ' + y2 +
        ' L' + xi2 + ' ' + yi2 + ' A' + inner + ' ' + inner + ' 0 ' + large + ' 0 ' + xi1 + ' ' + yi1 + ' Z';
      chart.appendChild(titled(
        svg('path', { d: path, fill: d.color, stroke: '#fff', 'stroke-width': 1.8, class: 'slice' }),
        d.label + ': ' + fmt(d.value) + ' (' + pct(d.value, total) + ')'
      ));
      angle = end;
    });

    chart.appendChild(svg('text', { x: cx, y: cy - 3, 'text-anchor': 'middle', class: 'donut-total' }, fmt(total)));
    chart.appendChild(svg('text', { x: cx, y: cy + 17, 'text-anchor': 'middle', class: 'donut-cap' }, opts.centerLabel));

    data.forEach((d, i) => {
      const y = startY + i * step;
      chart.appendChild(svg('rect', { x: legendX, y: y - 10, width: 11, height: 11, rx: 3, fill: d.color }));
      chart.appendChild(svg('text', { x: legendX + 18, y: y, class: 'legend-label', 'font-size': labelSize }, d.label));
      chart.appendChild(svg('text', { x: legendX + 18, y: y + 14, class: 'legend-sub', 'font-size': labelSize - 1 }, fmt(d.value) + ' · ' + pct(d.value, total)));
    });
    mount.replaceChildren(chart);
  }

  /* ---------------------------------------------------------
     6. Sex ratio diagram
  --------------------------------------------------------- */
  function renderSex(mount) {
    if (!mount) return;
    const male = DATA.meta.sexMale, female = DATA.meta.sexFemale;
    const w = 560, h = 250, cx = 280, max = Math.max(male, female), barW = 205;
    const maleW = male / max * barW, femaleW = female / max * barW;
    const chart = frame(w, h, 'Rasio jenis kelamin ' + DATA.meta.sexYear);

    chart.appendChild(svg('line', { x1: cx, y1: 26, x2: cx, y2: 116, stroke: '#ccd4c7', 'stroke-dasharray': '4 4' }));
    chart.appendChild(titled(svg('rect', { x: cx - maleW, y: 40, width: maleW, height: 28, rx: 5, fill: '#4f7c9e' }), 'Laki-laki: ' + fmt(male)));
    chart.appendChild(titled(svg('rect', { x: cx, y: 78, width: femaleW, height: 28, rx: 5, fill: '#c47f8e' }), 'Perempuan: ' + fmt(female)));
    chart.appendChild(svg('text', { x: cx - maleW - 10, y: 59, 'text-anchor': 'end', class: 'diagram-label' }, 'Laki-laki · ' + fmt(male)));
    chart.appendChild(svg('text', { x: cx + femaleW + 10, y: 97, 'text-anchor': 'start', class: 'diagram-label' }, 'Perempuan · ' + fmt(female)));
    chart.appendChild(svg('rect', { x: cx - 92, y: 132, width: 184, height: 82, rx: 11, fill: '#eaf1e5' }));
    chart.appendChild(svg('text', { x: cx, y: 174, 'text-anchor': 'middle', class: 'ratio-num' }, dec(DATA.meta.sexRatio)));
    chart.appendChild(svg('text', { x: cx, y: 195, 'text-anchor': 'middle', class: 'ratio-cap' }, 'laki-laki per 100 perempuan'));
    chart.appendChild(svg('text', { x: cx, y: 235, 'text-anchor': 'middle', class: 'diagram-note' }, 'Tahun ' + DATA.meta.sexYear + ' · laki-laki sedikit lebih banyak.'));
    mount.replaceChildren(chart);
  }

  /* ---------------------------------------------------------
     7. Dependency ratio diagram (illustrative)
  --------------------------------------------------------- */
  function renderDependency(mount) {
    if (!mount) return;
    const age = DATA.age;
    const total = age.children + age.working + age.elderly;
    const segments = [
      { label: '0–14 tahun', short: 'Anak', value: age.children, color: '#d9b46a' },
      { label: '15–64 tahun', short: 'Usia kerja', value: age.working, color: '#3f7d68' },
      { label: '65 tahun+', short: 'Lansia', value: age.elderly, color: '#9b7bb5' }
    ];
    const w = 560, h = 250, x = 30, barW = 500, y = 44, barH = 42;
    const chart = frame(w, h, 'Rasio ketergantungan (ilustratif)');
    let cursor = x;

    segments.forEach(seg => {
      const segW = seg.value / total * barW;
      chart.appendChild(titled(svg('rect', { x: cursor, y: y, width: segW, height: barH, fill: seg.color, class: 'bar' }), seg.label + ': ' + fmt(seg.value) + ' jiwa'));
      if (segW > 52) chart.appendChild(svg('text', { x: cursor + segW / 2, y: y + 26, 'text-anchor': 'middle', fill: '#fff', 'font-size': 11, 'font-weight': 700 }, seg.value > 999 ? fmt(seg.value) : seg.short));
      cursor += segW;
    });

    segments.forEach((seg, i) => {
      const colX = 30 + i * 176;
      chart.appendChild(svg('rect', { x: colX, y: 108, width: 12, height: 12, rx: 3, fill: seg.color }));
      chart.appendChild(svg('text', { x: colX + 19, y: 119, class: 'diagram-label' }, seg.short + ' (' + seg.label + ')'));
      chart.appendChild(svg('text', { x: colX, y: 140, class: 'diagram-value' }, fmt(seg.value) + ' jiwa'));
      chart.appendChild(svg('text', { x: colX, y: 156, class: 'diagram-note' }, pct(seg.value, total) + ' dari total'));
    });

    const dep = (age.children + age.elderly) / age.working * 100;
    const child = age.children / age.working * 100;
    const old = age.elderly / age.working * 100;
    chart.appendChild(svg('rect', { x: x, y: 174, width: barW, height: 62, rx: 10, fill: '#f2f4ea', stroke: '#dfe3d7' }));
    chart.appendChild(svg('text', { x: x + 16, y: 198, class: 'diagram-label' }, 'Rasio ketergantungan total'));
    chart.appendChild(svg('text', { x: x + 16, y: 220, class: 'diagram-note' }, 'Anak ' + dec(child) + ' · Lansia ' + dec(old)));
    chart.appendChild(svg('text', { x: x + barW - 16, y: 216, 'text-anchor': 'end', class: 'ratio-lg' }, dec(dep) + ' / 100'));
    mount.replaceChildren(chart);
  }

  /* ---------------------------------------------------------
     8. CSV export
  --------------------------------------------------------- */
  function exportCsv() {
    const rows = [['Kategori', 'Item', 'Laki-laki', 'Perempuan', 'Jumlah', 'Status', 'Sumber']];
    DATA.hamlets.forEach(d => rows.push(['Dusun', d.name, d.male, d.female, d.value, 'Excel', SHEET.hamlet]));
    DATA.occupations.forEach(d => rows.push(['Mata pencaharian', d.label, '', '', d.value, 'Excel', SHEET.occupation]));
    DATA.religions.forEach(d => rows.push(['Agama', d.label, '', '', d.value, 'Excel', SHEET.religion]));
    rows.push(['Jenis kelamin', 'Laki-laki', DATA.meta.sexMale, '', DATA.meta.sexMale, 'Excel', SHEET.sex]);
    rows.push(['Jenis kelamin', 'Perempuan', '', DATA.meta.sexFemale, DATA.meta.sexFemale, 'Excel', SHEET.sex]);
    rows.push(['Umur', 'Anak (0–14)', '', '', DATA.age.children, 'Ilustrasi', SHEET.illustrative]);
    rows.push(['Umur', 'Usia kerja (15–64)', '', '', DATA.age.working, 'Ilustrasi', SHEET.illustrative]);
    rows.push(['Umur', 'Lansia (65+)', '', '', DATA.age.elderly, 'Ilustrasi', SHEET.illustrative]);
    const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    download('ringkasan-kleteran.csv', '\uFEFF' + csv, 'text/csv;charset=utf-8');
    toast('Ringkasan data berhasil diunduh.');
  }

  /* ---------------------------------------------------------
     9. Page: profile
  --------------------------------------------------------- */
  function initProfile() {
    renderKpis();
    renderBar(document.getElementById('chartHamlet'));
    renderDonut(document.getElementById('chartOccupation'), DATA.occupations, {
      w: 560, h: 520, cx: 124, cy: 184, r: 92, inner: 58,
      legendX: 245, startY: 32, step: 32, labelSize: 10.5,
      centerLabel: 'jiwa', aria: 'Diagram lingkaran penduduk menurut mata pencaharian'
    });
    renderDonut(document.getElementById('chartReligion'), DATA.religions.filter(d => d.value > 0), {
      centerLabel: 'jiwa', aria: 'Diagram lingkaran penduduk menurut agama'
    });
    renderSex(document.getElementById('chartSex'));
    renderDependency(document.getElementById('chartDependency'));

    const btn = document.getElementById('downloadCsv');
    if (btn) btn.addEventListener('click', exportCsv);
  }

  /* ---------------------------------------------------------
     10. Page: login
  --------------------------------------------------------- */
  function initLogin() {
    const forms = { login: document.getElementById('loginForm'), register: document.getElementById('registerForm') };
    const tabs = Array.from(document.querySelectorAll('.auth-tab'));
    let authApiPromise = null;

    function show(which) {
      Object.entries(forms).forEach(([key, form]) => { if (form) form.hidden = key !== which; });
      tabs.forEach(tab => {
        const active = tab.dataset.form === which;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
      });
    }
    tabs.forEach(tab => tab.addEventListener('click', () => show(tab.dataset.form)));
    document.querySelectorAll('[data-switch]').forEach(btn => btn.addEventListener('click', () => show(btn.dataset.switch)));

    function loadScript(src, errorMessage) {
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(new Error(errorMessage));
        document.head.appendChild(script);
      });
    }

    function getAuthApi() {
      if (window.SIP_AUTH && typeof window.SIP_AUTH.authenticate === 'function') {
        return Promise.resolve(window.SIP_AUTH);
      }

      if (!authApiPromise) {
        authApiPromise = (async () => {
          if (!window.SUPABASE_CONFIG) {
            await loadScript(
              'supabase-config.js?v=2',
              'Konfigurasi Supabase tidak ditemukan. Pastikan supabase-config.js sudah dipublikasikan.'
            );
          }
          if (!window.supabase || typeof window.supabase.createClient !== 'function') {
            await loadScript(
              'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0',
              'Pustaka Supabase gagal dimuat. Periksa koneksi internet.'
            );
          }
          if (!window.SIP_AUTH || typeof window.SIP_AUTH.authenticate !== 'function') {
            await loadScript(
              'assets/js/supabase-auth.js?v=5',
              'Modul autentikasi tidak ditemukan. Pastikan assets/js/supabase-auth.js sudah dipublikasikan.'
            );
          }
          if (!window.SIP_AUTH || typeof window.SIP_AUTH.authenticate !== 'function') {
            throw new Error('Modul autentikasi gagal dijalankan. Periksa berkas yang dipublikasikan.');
          }
          return window.SIP_AUTH;
        })().catch(error => {
          authApiPromise = null;
          throw error;
        });
      }

      return authApiPromise;
    }

    async function authenticate(action, payload) {
      try {
        const auth = await getAuthApi();
        const result = await auth.authenticate(action, payload);
        toast(result.message, 'ok');
        if (result.session) {
          const next = new URLSearchParams(window.location.search).get('next');
          const destination = next === 'admin.html' || next === 'peta.html'
            ? next
            : 'peta.html';
          window.location.assign(destination);
        }
      } catch (error) {
        toast(error.message || 'Tidak dapat terhubung ke server. Silakan coba lagi.', 'error');
      }
    }

    if (new URLSearchParams(window.location.search).get('auth_error') === 'supabase') {
      toast('Sesi Supabase gagal diverifikasi. Periksa URL dan publishable key, serta jalankan migrasi role pada proyek yang sama.', 'error');
    }

    if (forms.login) forms.login.addEventListener('submit', e => {
      e.preventDefault();
      if (!forms.login.reportValidity()) return;
      authenticate('login', {
        identity: forms.login.elements.identity.value.trim(),
        password: forms.login.elements.password.value
      });
    });
    if (forms.register) forms.register.addEventListener('submit', e => {
      e.preventDefault();
      const form = forms.register;
      if (!form.reportValidity()) return;
      const password = form.elements.password.value;
      const confirm = form.elements.confirm.value;
      if (password.length < 8) { toast('Kata sandi minimal 8 karakter.', 'error'); return; }
      if (password !== confirm) { toast('Konfirmasi kata sandi tidak cocok.', 'error'); return; }
      authenticate('register', {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        password: password,
        confirm: confirm
      });
    });
  }

  /* ---------------------------------------------------------
     11. Page: contact
  --------------------------------------------------------- */
  function initContact() {
    const form = document.getElementById('contactForm');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      toast('Pesan tercatat (prototipe). Belum dikirim ke server.', 'ok');
      form.reset();
    });
  }

  /* ---------------------------------------------------------
     12. Boot
  --------------------------------------------------------- */
  const page = document.body.dataset.page;
  if (page === 'profile') initProfile();
  else if (page === 'login') initLogin();
  else if (page === 'contact') initContact();

  // Console handle for checking the numbers in integration tests.
  window.LISKleteran = { DATA, exportCsv };
})();
