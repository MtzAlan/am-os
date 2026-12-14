/* AM OS — núcleo: datos, formato, iconos, gráficas, hojas, navegación.
   Todo cuelga del global `A`. Las vistas se registran con A.view(nombre, def). */
(function () {
  'use strict';
  const A = (window.A = { views: {}, ui: {}, data: null });
  const DEMO = !!window.AM_DEMO; // demo/: datos de ejemplo, sin nube, guardados aparte
  const KEY = DEMO ? 'am-os-demo' : 'aiden-os-v1';
  const SEED = () => (DEMO ? window.AIDEN_SEED_DEMO() : window.AIDEN_SEED());

  /* ---------- utilidades ---------- */
  A.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  A.iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  A.today = () => A.iso(new Date());
  A.parse = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d || 1); };
  A.addDays = (s, n) => { const d = A.parse(s); d.setDate(d.getDate() + n); return A.iso(d); };
  A.days = (a, b) => Math.round((A.parse(b) - A.parse(a)) / 864e5); // días de a hasta b
  A.ym = (s) => String(s).slice(0, 7);
  A.id = (p) => p + Math.random().toString(36).slice(2, 8);
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  A.fmt = {
    money(n, compact) {
      n = Number(n) || 0; const s = n < 0 ? '−' : ''; const a = Math.abs(n);
      if (compact && a >= 1e6) return s + '$' + (a / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + ' M';
      if (compact && a >= 1e4) return s + '$' + (a / 1e3).toFixed(a >= 1e5 ? 0 : 1).replace(/\.0$/, '') + ' k';
      return s + '$' + Math.round(a).toLocaleString('es-MX');
    },
    num: (n) => (Number(n) || 0).toLocaleString('es-MX'),
    pct: (x, dec) => (x * 100).toFixed(dec || 0) + '%',
    date(s, withYear) { if (!s) return '—'; const d = A.parse(s); return d.getDate() + ' ' + MES[d.getMonth()] + (withYear || d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''); },
    month(ym, long) { const [y, m] = ym.split('-').map(Number); return long ? MESL[m - 1] + ' ' + y : MES[m - 1]; },
    rel(s) { // "hoy", "mañana", "en 5 días", "hace 3 días"
      if (!s) return '—'; const n = A.days(A.today(), s);
      if (n === 0) return 'hoy'; if (n === 1) return 'mañana'; if (n === -1) return 'ayer';
      if (Math.abs(n) > 45) return A.fmt.date(s);
      return n > 0 ? 'en ' + n + ' días' : 'hace ' + -n + ' días';
    },
    hours: (h) => (Math.round(h * 10) / 10).toLocaleString('es-MX') + ' h',
    initials: (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase(),
  };

  /* ---------- iconos (trazo, estilo SF Symbols) ---------- */
  const IC = {
    home: '<path d="M4 11 12 4l8 7v8a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
    sparkles: '<path d="M10 4l1.6 4.4L16 10l-4.4 1.6L10 16l-1.6-4.4L4 10l4.4-1.6z"/><path d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z"/>',
    people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19c.5-3.3 3-5 6-5s5.500 1.700 6 5"/><circle cx="17" cy="9.500" r="2.400"/><path d="M17.500 14.200c2 .3 3.200 1.800 3.500 4.300"/>',
    person: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5 20c.6-3.800 3.500-5.500 7-5.500s6.400 1.700 7 5.500"/>',
    funnel: '<path d="M4 5h16l-6 7.500V19l-4-2v-4.500z"/>',
    folder: '<path d="M3.500 7.500a2 2 0 0 1 2-2h3.700l2 2.300h7.300a2 2 0 0 1 2 2v7.700a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    check: '<circle cx="12" cy="12" r="8.500"/><path d="m8.300 12.300 2.500 2.500 4.900-5.300"/>',
    tick: '<path d="m5 12.500 4.500 4.500L19 7"/>',
    gauge: '<path d="M4 16a8 8 0 1 1 16 0"/><path d="m12 16 3.500-5"/><circle cx="12" cy="16" r="1.200"/>',
    chart: '<path d="M4 19.500h16"/><path d="M7 16v-4"/><path d="M12 16V7"/><path d="M17 16v-6.500"/>',
    doc: '<path d="M7 3.500h7l4 4v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z"/><path d="M14 3.500v4h4"/><path d="M8.500 13h7M8.500 16.500h5"/>',
    globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17"/><path d="M12 3.500c2.500 2.300 3.800 5.200 3.800 8.500s-1.300 6.200-3.800 8.500c-2.500-2.300-3.800-5.200-3.800-8.500S9.500 5.800 12 3.500z"/>',
    more: '<circle cx="5.500" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="18.500" cy="12" r="1.300"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4 4"/>',
    chev: '<path d="m9 5 7 7-7 7"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    arrowup: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
    arrowdown: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
    calendar: '<rect x="4" y="5.500" width="16" height="14.500" rx="2.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',
    clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
    alert: '<path d="M12 4 3.500 19h17z"/><path d="M12 10v4"/><circle cx="12" cy="16.700" r=".6"/>',
    dollar: '<circle cx="12" cy="12" r="8.500"/><path d="M14.500 9.300c-.4-1-1.300-1.500-2.500-1.500-1.500 0-2.500.8-2.500 2 0 2.900 5.200 1.300 5.200 4.300 0 1.200-1.100 2.100-2.700 2.100-1.300 0-2.300-.6-2.700-1.700"/><path d="M12 6.300v1.500M12 16.200v1.500"/>',
    card: '<rect x="3.500" y="6" width="17" height="12.500" rx="2.500"/><path d="M3.500 10.500h17"/><path d="M7 15h3"/>',
    cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3.500V7M14 3.500V7M10 17v3.500M14 17v3.500M3.500 10H7M3.500 14H7M17 10h3.500M17 14h3.500"/>',
    laptop: '<rect x="5" y="5.500" width="14" height="10" rx="1.800"/><path d="M3 18.500h18"/>',
    cloud: '<path d="M7.500 18.500a4 4 0 0 1-.6-7.950A5.500 5.500 0 0 1 17.600 9.600a4.500 4.500 0 0 1-.6 8.900z"/>',
    key: '<circle cx="8.500" cy="14.500" r="3.500"/><path d="m11 12 8-8"/><path d="m16 7 2.500 2.500"/>',
    list: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.800" cy="7" r=".9"/><circle cx="4.800" cy="12" r=".9"/><circle cx="4.800" cy="17" r=".9"/>',
    board: '<rect x="4" y="5" width="4.500" height="14" rx="1.300"/><rect x="9.800" y="5" width="4.500" height="9" rx="1.300"/><rect x="15.500" y="5" width="4.500" height="11.500" rx="1.300"/>',
    gantt: '<path d="M4 7h9M8 12h10M6 17h7"/>',
    flag: '<path d="M6 20.500V4.500"/><path d="M6 5.500c4-2 6 2 11 0v8c-5 2-7-2-11 0"/>',
    bell: '<path d="M6.500 16.500V11a5.500 5.500 0 0 1 11 0v5.500l1.500 2h-14z"/><path d="M10 20.500a2 2 0 0 0 4 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v2.300M12 18.200v2.300M3.500 12h2.300M18.200 12h2.300M6 6l1.600 1.600M16.400 16.400 18 18M6 18l1.600-1.600M16.400 7.600 18 6"/>',
    phone: '<path d="M6 4.500h3l1.500 4-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2 4 1.500v3a1.500 1.500 0 0 1-1.500 1.500A14.500 14.500 0 0 1 4.500 6 1.500 1.500 0 0 1 6 4.500z"/>',
    mail: '<rect x="3.500" y="6" width="17" height="12.500" rx="2.500"/><path d="m4.500 8 7.500 5.500L19.500 8"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1"/>',
    bolt: '<path d="M13 3.500 5.500 13.500H12l-1 7 7.500-10H12z"/>',
    shield: '<path d="M12 3.500 5 6v5.500c0 4.300 2.900 7.400 7 9 4.100-1.600 7-4.700 7-9V6z"/>',
    target: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><circle cx="12" cy="12" r=".8"/>',
    layers: '<path d="m12 4 8.500 4.500L12 13 3.500 8.500z"/><path d="m3.500 12.500 8.500 4.500 8.500-4.500"/><path d="m3.500 16.500 8.500 4.500 8.500-4.500" opacity=".0"/>',
    paperclip: '<path d="M19 11.500 12.200 18.300a4.500 4.500 0 0 1-6.400-6.400l7-7a3 3 0 0 1 4.300 4.300l-7 7a1.500 1.500 0 0 1-2.200-2.200l6.300-6.300"/>',
    send: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    moon: '<path d="M19.500 14.200A8 8 0 0 1 9.800 4.500a8 8 0 1 0 9.700 9.700z"/>',
    trash: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7"/>',
    edit: '<path d="M4.500 19.500h4L19 9l-4-4L4.500 15.500z"/>',
    download: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
    eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
    repeat: '<path d="M5 11V9.500a3 3 0 0 1 3-3h10"/><path d="m15.500 4 2.500 2.500L15.500 9"/><path d="M19 13v1.500a3 3 0 0 1-3 3H6"/><path d="M8.500 20 6 17.500 8.500 15"/>',
    box: '<path d="m12 3.500 8 4.300v8.400l-8 4.300-8-4.300V7.800z"/><path d="m4 7.800 8 4.300 8-4.300"/><path d="M12 12.100v8.400"/>',
  };
  A.icon = (name, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${IC[name] || IC.more}</svg>`;

  /* ---------- piezas de interfaz ---------- */
  const TONE = { // estado → color de pill
    'Cliente activo': 'green', 'Cliente recurrente': 'green', Prospecto: '', Contactado: 'blue', 'En negociación': 'orange', Inactivo: '', Perdido: 'red',
    'En desarrollo': 'blue', 'En revisión': 'purple', 'Esperando al cliente': 'orange', 'En pausa': '', Finalizado: 'green', Cancelado: 'red', Planeación: '', 'Por iniciar': '',
    Pendiente: '', 'En curso': 'blue', Hecha: 'green', Bloqueada: 'red',
    Pagada: 'green', Enviada: 'blue', Vencida: 'red', Borrador: '', Parcial: 'orange',
    Aprobado: 'green', Rechazado: 'red', 'En revisión ': 'purple', Solicitado: 'orange',
    Alta: 'red', Media: 'orange', Baja: '', Ganado: 'green',
  };
  A.pill = (text, tone) => `<span class="pill ${tone ?? TONE[text] ?? ''}">${A.esc(text)}</span>`;
  const AV = ['#5e5ce6', '#0a84ff', '#30a46c', '#bf5af2', '#ff9f0a', '#ff6482', '#64a8d2', '#8e8e93'];
  A.avatar = (name, cls) => { let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const c = AV[h % AV.length]; return `<span class="avatar ${cls || ''}" style="background:linear-gradient(160deg,${c},color-mix(in srgb,${c} 70%,#000))" title="${A.esc(name)}">${A.esc(A.fmt.initials(name))}</span>`; };
  A.trend = (delta, opts) => { // delta fracción (0.12 = +12%); opts.invert: bajar es bueno
    if (delta == null || !isFinite(delta)) return '<span class="trend flat">—</span>';
    const good = (opts && opts.invert) ? delta <= 0 : delta >= 0;
    if (Math.abs(delta) < 0.005) return '<span class="trend flat">sin cambio</span>';
    return `<span class="trend ${good ? 'up' : 'down'}">${delta > 0 ? '↑' : '↓'} ${Math.abs(delta * 100).toFixed(Math.abs(delta) < 0.1 ? 1 : 0)}%</span>`;
  };
  A.progress = (frac, tone) => `<div class="progress ${tone || ''}"><i style="width:${Math.max(0, Math.min(1, frac)) * 100}%"></i></div>`;
  A.seg = (name, options, current) => `<div class="seg" data-seg="${A.esc(name)}" role="tablist">${options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<button role="tab" data-v="${A.esc(v)}" class="${v === current ? 'on' : ''}">${A.esc(l)}</button>`; }).join('')}</div>`;
  A.empty = (icon, title, text) => `<div class="empty">${A.icon(icon)}<b>${A.esc(title)}</b>${A.esc(text || '')}</div>`;

  /* ---------- gráficas (SVG propio, sin librerías) ---------- */
  A.chart = {
    // línea/área: series=[{values:[..], color:'var(--accent)', fill:true, dash:false}], labels opcional (primera/última o todas)
    line({ series, labels, h = 180, min, max }) {
      const all = series.flatMap((s) => s.values); const lo = min ?? Math.min(0, ...all); const hi = (max ?? Math.max(...all)) || 1;
      const W = 600, H = 200, n = Math.max(...series.map((s) => s.values.length));
      const x = (i) => (n <= 1 ? W / 2 : (i / (n - 1)) * W), y = (v) => H - 6 - ((v - lo) / (hi - lo || 1)) * (H - 16);
      const path = (vals) => vals.map((v, i) => { if (i === 0) return `M${x(0)},${y(v)}`; const px = x(i - 1), cx = (px + x(i)) / 2; return `C${cx},${y(vals[i - 1])} ${cx},${y(v)} ${x(i)},${y(v)}`; }).join('');
      const uid = 'g' + Math.random().toString(36).slice(2, 7);
      const body = series.map((s, k) => { const c = s.color || 'var(--accent)'; const p = path(s.values); const last = s.values.length - 1;
        return (s.fill ? `<defs><linearGradient id="${uid}${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><path d="${p}L${x(last)},${H}L0,${H}Z" fill="url(#${uid}${k})"/>` : '') +
          `<path d="${p}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" vector-effect="non-scaling-stroke" ${s.dash ? 'stroke-dasharray="5 5"' : ''}/>`; }).join('');
      const grid = [0.25, 0.5, 0.75].map((f) => `<line x1="0" x2="${W}" y1="${H * f}" y2="${H * f}" stroke="var(--sep)" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('');
      return `<div class="chart"><div style="height:${h}px"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img">${grid}${body}</svg></div>${labels ? `<div class="xl">${labels.map((l) => `<span>${A.esc(l)}</span>`).join('')}</div>` : ''}</div>`;
    },
    spark(values, { w = 84, h = 28, color = 'var(--accent)' } = {}) {
      const lo = Math.min(...values), hi = Math.max(...values), n = values.length;
      const pts = values.map((v, i) => `${(i / (n - 1 || 1)) * w},${h - 2 - ((v - lo) / (hi - lo || 1)) * (h - 4)}`).join(' ');
      return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible;flex:none"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    },
    // columnas: items=[{label, value, on?}]
    cols(items, { h = 150, fmt } = {}) {
      const hi = Math.max(...items.map((d) => d.value), 1);
      return `<div class="colchart" style="height:${h}px">${items.map((d) => `<div class="c ${d.on ? 'on' : ''}" title="${A.esc(d.label)}: ${A.esc(fmt ? fmt(d.value) : d.value)}"><div class="b" style="height:${Math.max(2, (d.value / hi) * (h - 24))}px"></div><span class="x">${A.esc(d.label)}</span></div>`).join('')}</div>`;
    },
    // barras horizontales: items=[{label, value, color?, text?}]
    hbar(items, { max, fmt } = {}) {
      const hi = max || Math.max(...items.map((d) => d.value), 1);
      return `<div class="hbar">${items.map((d) => `<span class="clip">${A.esc(d.label)}</span><div class="bar"><i style="width:${Math.min(100, (d.value / hi) * 100)}%;${d.color ? 'background:' + d.color : ''}"></i></div><span class="num muted">${A.esc(d.text ?? (fmt ? fmt(d.value) : d.value))}</span>`).join('')}</div>`;
    },
    ring(frac, { size = 64, stroke = 7, color = 'var(--accent)', label } = {}) {
      const r = (size - stroke) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac));
      return `<span class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--fill)" stroke-width="${stroke}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" class="arc" style="--arc:${c * f}" stroke-dasharray="${c * f} ${c}"/></svg><span style="font-size:${Math.round(size * 0.26)}px">${A.esc(label ?? Math.round(frac * 100) + '%')}</span></span>`;
    },
    // dona: items=[{label,value,color}]
    donut(items, { size = 150, stroke = 20, center } = {}) {
      const tot = items.reduce((s, d) => s + d.value, 0) || 1, r = (size - stroke) / 2, c = 2 * Math.PI * r; let off = 0;
      const arcs = items.map((d) => { const len = (d.value / tot) * c; const a = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${stroke}" stroke-dasharray="${Math.max(0, len - 2)} ${c}" stroke-dashoffset="${-off}"/>`; off += len; return a; }).join('');
      return `<span class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}">${arcs}</svg><span style="font-size:${Math.round(size * 0.15)}px;text-align:center;line-height:1.1">${center || ''}</span></span>`;
    },
    legend: (items) => `<div class="legend">${items.map((d) => `<span><i style="background:${d.color}"></i>${A.esc(d.label)}</span>`).join('')}</div>`,
  };
  A.logo = '<svg viewBox="-12 -12 257.2 124" aria-hidden="true"><path d="M0 100 L64 0 L128 100 Z M42 100 L86 100 L64 65.62 Z M75 0 L117 0 L154.12 58 L191.24 0 L233.24 0 L233.24 100 L139 100 Z" fill="currentColor" fill-rule="evenodd"/></svg>'; // monograma AM de Alan Martinez (aprobado)
  A.palette = ['var(--f-blue)', 'var(--f-purple)', 'var(--f-orange)', 'var(--f-green)', 'var(--f-pink)', 'var(--f-teal)', 'var(--f-indigo)', 'var(--f-yellow)', 'var(--f-mint)', 'var(--f-gray)'];
  // color propio de cada módulo (como los iconos de Ajustes en iOS)
  A.COLORS = { prospectos: 'green', inicio: 'blue', intelligence: 'purple', clientes: 'cyan', pipeline: 'orange', proyectos: 'indigo', tareas: 'red', recursos: 'pink', finanzas: 'green', documentos: 'teal', portal: 'brown' };
  A.color = (view) => 'var(--f-' + (A.COLORS[view] || 'blue') + ')';
  A.nico = (view) => `<span class="nico ${view === 'intelligence' ? 'ai' : ''}" style="--lc:${A.color(view)}">${A.icon(A.views[view].icon)}</span>`;
  // color por tipo de servicio y por etapa, para puntos, barras y gráficas
  A.SERV_COLOR = { 'Página web': 'var(--f-blue)', CRM: 'var(--f-purple)', 'App / software': 'var(--f-pink)', 'Automatización': 'var(--f-orange)', 'Solución a medida': 'var(--f-teal)', 'Mantenimiento y soporte': 'var(--f-green)' };
  A.ETAPA_COLOR = ['var(--f-gray)', 'var(--f-cyan)', 'var(--f-blue)', 'var(--f-indigo)', 'var(--f-purple)', 'var(--f-orange)', 'var(--f-green)', 'var(--f-red)'];

  /* ---------- hojas, formularios, avisos ---------- */
  A.sheet = function ({ title, html, ok, cancel = 'Cancelar', wide, onOpen, onOk, onClose }) {
    const s = document.createElement('div'); s.className = 'scrim';
    s.innerHTML = `<div class="sheet ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${A.esc(title)}"><div class="grab" aria-hidden="true"></div><div class="sheet-h"><button data-x>${A.esc(ok ? cancel : 'Cerrar')}</button><h2>${A.esc(title)}</h2>${ok ? `<button class="ok" data-ok>${A.esc(ok)}</button>` : '<button aria-hidden="true" tabindex="-1" style="visibility:hidden">·</button>'}</div><div class="sheet-b">${html}</div></div>`;
    let closed = false;
    const close = () => { if (closed) return; closed = true; document.removeEventListener('keydown', esc); s.classList.add('out'); setTimeout(() => { s.remove(); if (onClose) onClose(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 260); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    s.addEventListener('mousedown', (e) => { if (e.target === s) close(); });
    s.querySelector('[data-x]').onclick = close;
    const okb = s.querySelector('[data-ok]'); if (okb) okb.onclick = () => { if (!onOk || onOk(s.querySelector('.sheet-b'), close) !== false) close(); };
    document.addEventListener('keydown', esc); document.body.appendChild(s);
    { // arrastrar hacia abajo para cerrar (iPhone), como las hojas de iOS
      const sh = s.querySelector('.sheet'), body = s.querySelector('.sheet-b'); let y0 = null, dy = 0, t0 = 0;
      sh.addEventListener('touchstart', (e) => { if (e.target.closest('input,textarea,select,[draggable]')) return; if (body.contains(e.target) && body.scrollTop > 0) return; y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); }, { passive: true });
      sh.addEventListener('touchmove', (e) => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; s.style.background = `rgb(0 0 0/${Math.max(0, 0.32 - dy / 1200)})`; } }, { passive: true });
      sh.addEventListener('touchend', () => { if (y0 == null) return; const fast = dy / (Date.now() - t0) > 0.6; sh.style.transition = ''; s.style.background = ''; if (dy > 120 || (fast && dy > 30)) { sh.style.transform = ''; close(); } else sh.style.transform = ''; y0 = null; });
    }
    if (onOpen) onOpen(s.querySelector('.sheet-b'), close);
    const f = s.querySelector('input,select,textarea'); if (f && matchMedia('(min-width:900px)').matches) f.focus();
    return close;
  };
  // campos: [{name,label,type:'text'|'number'|'date'|'select'|'textarea'|'money',options:[..]|[[v,l]..],placeholder}] ; '—' separa grupos
  A.form = function (fields, values = {}) {
    let out = '<div class="form"><div class="group">';
    for (const f of fields) {
      if (f === '—') { out += '</div><div class="group">'; continue; }
      const v = values[f.name] ?? f.value ?? '';
      let ctl;
      if (f.type === 'select') ctl = `<select name="${f.name}">${f.options.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${A.esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${A.esc(ol)}</option>`; }).join('')}</select>`;
      else if (f.type === 'textarea') ctl = `<textarea name="${f.name}" placeholder="${A.esc(f.placeholder || '')}">${A.esc(v)}</textarea>`;
      else ctl = `<input name="${f.name}" type="${f.type === 'money' ? 'number' : f.type || 'text'}" ${f.type === 'money' || f.type === 'number' ? 'inputmode="decimal" step="any"' : ''} value="${A.esc(v)}" placeholder="${A.esc(f.placeholder || (f.type === 'money' ? '$0' : ''))}" data-t="${f.type || 'text'}">`;
      out += `<div class="frow ${f.type === 'textarea' ? 'block' : ''}"><label>${A.esc(f.label)}</label>${ctl}</div>`;
    }
    return out + '</div></div>';
  };
  A.readForm = (root) => { const o = {}; root.querySelectorAll('[name]').forEach((el) => { o[el.name] = el.type === 'number' ? (el.value === '' ? 0 : Number(el.value)) : el.value.trim(); }); return o; };
  let toastT; A.toast = (msg) => { document.querySelector('.toast')?.remove(); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 2600); };

  /* ---------- datos: carga, guardado, consultas, cálculos ---------- */
  A.load = function () {
    let saved = null; try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    A.data = saved && saved.v === window.AIDEN_SEED_VERSION ? saved.data : SEED();
  };
  A.persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: window.AIDEN_SEED_VERSION, data: A.data })); } catch (e) {} };
  // Tras modificar A.data: A.commit('texto para actividad', {tipo, clienteId, proyectoId}) guarda y vuelve a pintar la vista.
  A.commit = function (activity, meta) {
    if (activity) A.data.actividad.unshift(Object.assign({ id: A.id('a'), fecha: A.today(), texto: activity, tipo: 'nota' }, meta || {}));
    A.persist(); A.render();
  };
  A.reset = () => { if (!window.confirm('¿Borrar clientes, proyectos, tareas y finanzas y empezar en blanco? Los prospectos no se tocan.')) return; A.data = SEED(); A.persist(); A.render(); A.toast(DEMO ? 'Demo restablecida' : 'Datos borrados'); };
  const by = (k) => (id) => A.data[k].find((x) => x.id === id);
  A.get = { cliente: by('clientes'), proyecto: by('proyectos'), persona: by('equipo'), oportunidad: by('oportunidades'), tarea: by('tareas'), factura: by('facturas'), documento: by('documentos') };
  A.name = { cliente: (id) => A.get.cliente(id)?.nombre || '—', persona: (id) => A.get.persona(id)?.nombre || 'Sin asignar', proyecto: (id) => A.get.proyecto(id)?.nombre || '—' };
  const sum = (arr, f) => arr.reduce((s, x) => s + (f(x) || 0), 0);
  A.sum = sum;
  A.ETAPAS = ['Nuevo prospecto', 'Primer contacto', 'Reunión', 'Análisis de necesidades', 'Propuesta enviada', 'Negociación', 'Ganado', 'Perdido'];
  A.ESTADOS_PROY = ['Planeación', 'Por iniciar', 'En desarrollo', 'En revisión', 'Esperando al cliente', 'En pausa', 'Finalizado', 'Cancelado'];
  A.ESTADOS_CLIENTE = ['Prospecto', 'Contactado', 'En negociación', 'Cliente activo', 'Cliente recurrente', 'Inactivo', 'Perdido'];
  A.ESTADOS_TAREA = ['Pendiente', 'En curso', 'Bloqueada', 'Hecha'];
  // Pasos sugeridos de un proyecto: [nombre, día de inicio, día límite, prioridad, por qué]
  A.PASOS = [
    ['Cobrar anticipo', 0, 2, 'Alta', 'Cobra antes de empezar: el cliente queda comprometido y cubres tus gastos, como el dominio.'],
    ['Pedir fotos, precios, logo y redes al cliente', 0, 3, 'Alta', 'Sin su contenido la página no avanza. Pídelo desde el primer día para no atrasarte.'],
    ['Armar la página con su contenido', 3, 9, 'Media', 'Es el trabajo en sí. Usa lo que te mandó el cliente y pega el enlace arriba cuando tengas algo que enseñar.'],
    ['Revisión con el cliente y ajustes', 9, 12, 'Media', 'Enséñasela antes de publicar. Así los cambios son pocos y no se alarga la entrega.'],
    ['Publicar y entregar', 12, 14, 'Media', 'Publica, manda el enlace final y cobra lo que falte. Después marca el proyecto como Finalizado.'],
  ];
  A.porquePaso = (t) => t.porque || (A.PASOS.find((x) => x[0] === t.nombre) || [])[4] || t.descripcion || '';
  A.crearPasos = (pr, dias) => { const k = dias > 0 ? dias / 14 : 1, t = A.today(), e = pr.responsableId || (A.data.equipo[0] || {}).id || ''; A.PASOS.forEach((x) => A.data.tareas.push({ id: A.id('t'), proyectoId: pr.id, nombre: x[0], porque: x[4], descripcion: '', responsableId: e, estado: 'Pendiente', prioridad: x[3], inicio: A.addDays(t, Math.round(x[1] * k)), limite: A.addDays(t, Math.max(1, Math.round(x[2] * k))), est: 0, real: 0, dependeDe: [], subtareas: [], comentarios: [], archivos: [], recurrente: '', recordatorio: '' })); };
  A.cobros = () => A.data.cobros || (A.data.cobros = []);
  A.solo = () => (A.data.equipo || []).length <= 1;
  // Modo esencial: trabajando solo se esconden los módulos de empresa con equipo. Se puede cambiar en Ajustes.
  const HIDE = ['intelligence', 'pipeline', 'recursos', 'portal'];
  A.modulos = (v) => { if (v) { try { localStorage.setItem(KEY + '-modulos', v); } catch (e) {} } let s = ''; try { s = localStorage.getItem(KEY + '-modulos') || ''; } catch (e) {} return s === 'todos' || (DEMO && !s) ? 'todos' : 'esencial'; };
  A.esencial = () => A.solo() && A.modulos() === 'esencial';
  const recalc = (p) => { const ts = A.data.tareas.filter((x) => x.proyectoId === p.id); p.avance = ts.length ? ts.filter((x) => x.estado === 'Hecha').length / ts.length : p.avance; };
  // Marcar un paso como hecho (o deshacerlo). Si el paso es de cobro, abre la hoja para anotar cuánto pagó el cliente.
  A.pasoHecho = function (t, ok) {
    if (ok === undefined) ok = t.estado !== 'Hecha';
    t.estado = ok ? 'Hecha' : 'Pendiente'; const p = A.get.proyecto(t.proyectoId);
    if (p) { recalc(p); if (ok && p.estado === 'Planeación') p.estado = 'En desarrollo'; }
    A.commit(ok ? `Paso hecho: ${t.nombre}` : '', { tipo: 'tarea', proyectoId: t.proyectoId, clienteId: p ? p.clienteId : '' });
    if (!ok || !p) return;
    const debe = A.calc.proyDebe(p), ant = /anticipo/i.test(t.nombre), fin = /entregar|cobra/i.test(t.nombre) && !ant;
    if (ant && !A.cobros().some((g) => g.proyectoId === p.id) && debe > 0) setTimeout(() => A.cobrar(p, { concepto: 'Anticipo', nota: 'Marcaste el anticipo como cobrado. Anota cuánto te pagó.' }), 350);
    else if (fin && debe > 0) setTimeout(() => A.cobrar(p, { concepto: 'Pago final', nota: 'Ya entregaste. Si te pagó lo que faltaba, anótalo aquí.' }), 350);
    else A.toast('Hecho. Avance: ' + A.fmt.pct(p.avance));
  };
  // Hoja "Registrar cobro": un toque en el anticipo o en lo que falta y listo.
  A.cobrar = function (p, o) {
    o = o || {}; const c = A.calc, tot = Math.round(c.proyTotal(p)), cob = c.proyCobrado(p), debe = c.proyDebe(p), pct = +p.anticipoPct || 50, ant = Math.round(tot * pct / 100);
    const sug = o.concepto === 'Anticipo' || (!cob && !o.concepto) ? Math.min(ant, debe) : debe;
    const chip = (v, l) => (v > 0 ? `<button type="button" class="chip" data-m="${v}" data-c="${l[1]}">${l[0]} · ${A.fmt.money(v)}</button>` : '');
    A.sheet({ title: 'Registrar cobro', ok: 'Guardar',
      html: `${o.nota ? `<p class="foot-note" style="margin-top:0">${A.esc(o.nota)}</p>` : ''}<div class="cb-sum"><b>${A.esc(p.nombre)}</b><span>Total ${A.fmt.money(tot)}${p.iva ? ' con IVA' : ''} · cobrado ${A.fmt.money(cob)} · falta <b class="num">${A.fmt.money(debe)}</b></span></div>
        <div class="chips cb-chips">${!cob ? chip(Math.min(ant, debe), ['Anticipo ' + pct + '%', 'Anticipo']) : ''}${chip(debe, [cob ? 'Lo que falta' : 'Todo', cob ? 'Pago final' : 'Pago completo'])}</div>
        ${A.form([{ name: 'monto', label: 'Cuánto te pagó', type: 'money' }, { name: 'concepto', label: 'Concepto', type: 'select', options: ['Anticipo', 'Abono', 'Pago final', 'Pago completo'] }, { name: 'metodo', label: 'Cómo pagó', type: 'select', options: ['Transferencia', 'Efectivo', 'Tarjeta', 'Depósito'] }, { name: 'fecha', label: 'Fecha', type: 'date' }], { monto: sug || '', concepto: o.concepto || (cob ? 'Pago final' : 'Anticipo'), metodo: 'Transferencia', fecha: A.today() })}`,
      onOpen(el) { el.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b) return; el.querySelector('[name=monto]').value = b.dataset.m; el.querySelector('[name=concepto]').value = b.dataset.c; el.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('on', x === b)); }); },
      onOk(el) {
        const v = A.readForm(el); if (!(v.monto > 0)) { A.toast('Escribe cuánto te pagó'); return false; }
        A.cobros().push({ id: A.id('k'), proyectoId: p.id, clienteId: p.clienteId, monto: v.monto, concepto: v.concepto, metodo: v.metodo, fecha: v.fecha || A.today() });
        if (v.concepto === 'Anticipo') { const t = A.data.tareas.find((x) => x.proyectoId === p.id && x.estado !== 'Hecha' && /anticipo/i.test(x.nombre)); if (t) { t.estado = 'Hecha'; recalc(p); if (p.estado === 'Planeación') p.estado = 'En desarrollo'; } }
        p.historial && p.historial.push({ fecha: A.today(), t: `Cobro registrado: ${v.concepto} por ${A.fmt.money(v.monto)}` });
        A.commit(`Cobro registrado: ${v.concepto} de ${p.nombre} por ${A.fmt.money(v.monto)}`, { tipo: 'pago', proyectoId: p.id, clienteId: p.clienteId });
        const f = A.calc.proyDebe(p); A.toast(f > 0 ? 'Cobro guardado. Te faltan ' + A.fmt.money(f) + '.' : 'Cobro guardado. Este proyecto ya está pagado completo.');
      } });
  };
  A.SERVICIOS = ['Página web', 'CRM', 'App / software', 'Automatización', 'Solución a medida', 'Mantenimiento y soporte'];
  A.calc = {
    // --- proyectos ---
    proyActivo: (p) => !['Finalizado', 'Cancelado'].includes(p.estado),
    proyAtrasado: (p) => A.calc.proyActivo(p) && p.entrega < A.today(),
    proyHoras: (p) => sum(A.data.tareas.filter((t) => t.proyectoId === p.id), (t) => t.real),
    proyCostoPersonal: (p) => sum(A.data.tareas.filter((t) => t.proyectoId === p.id), (t) => t.real * (A.get.persona(t.responsableId)?.costoHora || 0)),
    proyGastos: (p) => sum(A.data.gastos.filter((g) => g.proyectoId === p.id), (g) => g.monto),
    proyCosto: (p) => A.calc.proyCostoPersonal(p) + A.calc.proyGastos(p),
    proyCambios: (p) => sum(A.data.cambios.filter((c) => c.proyectoId === p.id && c.estado === 'Aprobado'), (c) => c.impactoCosto),
    proyContratado: (p) => p.presupuesto + A.calc.proyCambios(p), // precio vendido + cambios aprobados
    proyFacturado: (p) => sum(A.data.facturas.filter((f) => f.proyectoId === p.id && f.estado !== 'Borrador'), (f) => f.monto),
    proyCobrado: (p) => sum(A.data.pagos.filter((g) => A.get.factura(g.facturaId)?.proyectoId === p.id), (g) => g.monto) + sum(A.cobros().filter((g) => g.proyectoId === p.id), (g) => g.monto),
    proyTotal: (p) => A.calc.proyContratado(p) * (p.iva ? 1.16 : 1), // lo que paga el cliente, con IVA si se factura
    proyDebe: (p) => (p.estado === 'Cancelado' ? 0 : Math.max(0, Math.round(A.calc.proyTotal(p) - A.calc.proyCobrado(p)))),
    teDeben: () => sum(A.data.proyectos, A.calc.proyDebe),
    proyUtilidad: (p) => A.calc.proyContratado(p) - A.calc.proyCosto(p),
    proyMargen: (p) => { const c = A.calc.proyContratado(p); return c ? A.calc.proyUtilidad(p) / c : 0; },
    proyConsumo: (p) => (p.presupuestoCosto ? A.calc.proyCosto(p) / p.presupuestoCosto : 0), // costo real vs costo presupuestado
    proySalud(p) { // 'bien' | 'atención' | 'riesgo'
      if (!A.calc.proyActivo(p)) return 'bien';
      const late = A.calc.proyAtrasado(p), over = A.calc.proyConsumo(p) > 1, burn = A.calc.proyConsumo(p) > p.avance + 0.15;
      const soon = A.days(A.today(), p.entrega) <= 10 && p.avance < 0.75;
      if (late || over) return 'riesgo'; if (burn || soon || p.estado === 'Esperando al cliente') return 'atención'; return 'bien';
    },
    // --- facturación ---
    factPagado: (f) => sum(A.data.pagos.filter((g) => g.facturaId === f.id), (g) => g.monto),
    factSaldo: (f) => (f.estado === 'Borrador' ? 0 : f.monto - A.calc.factPagado(f)),
    factEstado(f) { if (f.estado === 'Borrador') return 'Borrador'; const s = A.calc.factSaldo(f); if (s <= 0) return 'Pagada'; if (f.vence < A.today()) return 'Vencida'; return s < f.monto ? 'Parcial' : 'Enviada'; },
    porCobrar: () => sum(A.data.facturas, A.calc.factSaldo),
    vencido: () => sum(A.data.facturas.filter((f) => A.calc.factEstado(f) === 'Vencida'), A.calc.factSaldo),
    // --- periodos (ym = 'AAAA-MM') ---
    ingresosMes: (ym) => { const h = A.data.historial.find((x) => x.ym === ym); return h ? h.ingresos : sum(A.data.pagos.filter((g) => A.ym(g.fecha) === ym), (g) => g.monto) + sum(A.cobros().filter((g) => A.ym(g.fecha) === ym), (g) => g.monto); },
    gastosMes: (ym) => { const h = A.data.historial.find((x) => x.ym === ym); return h ? h.gastos : sum(A.data.gastos.filter((g) => A.ym(g.fecha) === ym), (g) => g.monto) + A.calc.nominaMes(); },
    nominaMes: () => sum(A.data.equipo, (e) => e.sueldoMes || 0),
    meses(n) { const out = []; const d = new Date(); d.setDate(1); for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(x.getFullYear() + '-' + pad(x.getMonth() + 1)); } return out; },
    ingresosTotales: () => sum(A.data.historial, (h) => h.ingresos) + A.calc.ingresosMes(A.ym(A.today())),
    recurrenteMes: () => sum(A.data.recurrentes.filter((r) => r.activo), (r) => r.monto), // ingresos recurrentes mensuales (MRR)
    // --- comercial ---
    opAbierta: (o) => !['Ganado', 'Perdido'].includes(o.etapa),
    pipeline: () => sum(A.data.oportunidades.filter(A.calc.opAbierta), (o) => o.valor),
    pipelinePonderado: () => sum(A.data.oportunidades.filter(A.calc.opAbierta), (o) => o.valor * o.prob),
    // --- equipo ---
    horasAsignadas: (e) => sum(A.data.asignaciones.filter((a) => a.personaId === e.id && A.calc.proyActivo(A.get.proyecto(a.proyectoId) || { estado: 'Cancelado' })), (a) => a.horasSemana),
    utilizacion: (e) => (e.capacidad ? A.calc.horasAsignadas(e) / e.capacidad : 0),
    capacidadLibre: () => sum(A.data.equipo, (e) => Math.max(0, e.capacidad - A.calc.horasAsignadas(e))),
    // --- tareas ---
    tareaAtrasada: (t) => t.estado !== 'Hecha' && t.limite && t.limite < A.today(),
    // --- rentabilidad agrupada ---
    rentaPorCliente() { return A.data.clientes.map((c) => { const ps = A.data.proyectos.filter((p) => p.clienteId === c.id); const ing = sum(ps, A.calc.proyContratado), cost = sum(ps, A.calc.proyCosto); return { cliente: c, ingresos: ing, costo: cost, utilidad: ing - cost, margen: ing ? (ing - cost) / ing : 0 }; }).filter((x) => x.ingresos > 0).sort((a, b) => b.utilidad - a.utilidad); },
    rentaPorServicio() { return A.SERVICIOS.map((s) => { const ps = A.data.proyectos.filter((p) => p.servicio === s); const ing = sum(ps, A.calc.proyContratado), cost = sum(ps, A.calc.proyCosto); return { servicio: s, proyectos: ps.length, ingresos: ing, costo: cost, utilidad: ing - cost, margen: ing ? (ing - cost) / ing : 0 }; }).filter((x) => x.proyectos); },
  };

  /* ---------- navegación ---------- */
  const NAV = [
    ['', ['inicio', 'intelligence']],
    ['Comercial', ['prospectos', 'clientes', 'pipeline']],
    ['Operación', ['proyectos', 'tareas', 'recursos']],
    ['Administración', ['finanzas', 'documentos']],
    ['Clientes', ['portal']],
  ];
  const TABS = ['inicio', 'prospectos', 'proyectos', 'tareas'];
  const navs = () => NAV.map(([s, n]) => [s, n.filter((x) => A.views[x] && !(A.esencial() && HIDE.includes(x)))]).filter((g) => g[1].length);
  A.view = (name, def) => { A.views[name] = def; A.ui[name] = A.ui[name] || {}; };
  A.route = () => { const h = (location.hash || '#inicio').slice(1); const i = h.indexOf('-'); const name = i < 0 ? h : h.slice(0, i); return A.views[name] ? { name, param: i < 0 ? '' : h.slice(i + 1) } : { name: 'inicio', param: '' }; };
  A.go = (name, param) => { const h = '#' + name + (param ? '-' + param : ''); if (location.hash === h) A.render(); else location.hash = h; };
  A.back = () => { const r = A.route(); A.go(r.name); };
  let lastRoute = '', prevR = null;
  // Cambio de ruta con transición: empujar (índice → detalle), regresar (detalle → índice) o fundido (otro módulo)
  A.navigate = function () {
    const r = A.route(); let dir = 'tab';
    if (prevR && prevR.name === r.name) dir = r.param && !prevR.param ? 'push' : !r.param && prevR.param ? 'pop' : 'tab';
    prevR = r; document.documentElement.dataset.dir = dir;
    const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (document.startViewTransition && !reduce) { try { document.startViewTransition(() => A.render()); return; } catch (e) {} }
    A.render();
  };
  A.render = function () {
    const r = A.route(), v = A.views[r.name], bar = document.getElementById('bar');
    // nodo nuevo en cada pintado: así no se acumulan los listeners que las vistas enlazan sobre root
    // La posición se lee ANTES de vaciar la vista: si no, la página se encoge y el navegador la regresa arriba.
    const key = r.name + '-' + r.param, changed = key !== lastRoute; lastRoute = key;
    const keepY = changed ? 0 : A.scrollY();
    const prev = document.getElementById('view'), root = prev.cloneNode(false); root.style.minHeight = changed ? '' : prev.offsetHeight + 'px'; prev.replaceWith(root);
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('on', a.dataset.nav === r.name || (a.dataset.nav === 'mas' && !TABS.includes(r.name))));
    bar.querySelector('.back').classList.toggle('show', !!r.param);
    bar.querySelector('.back span').textContent = v.title;
    bar.querySelector('[data-add]').style.display = v.add ? '' : 'none';
    root.style.animation = changed && !document.startViewTransition ? '' : 'none'; root.classList.toggle('enter', changed);
    document.documentElement.style.setProperty('--mc', A.color(r.name));
    try { v.render(root, r.param); } catch (e) { console.error(e); root.innerHTML = A.empty('alert', 'No se pudo mostrar esta vista', e.message); }
    const h1 = root.querySelector('.lt'); bar.querySelector('.ttl').textContent = h1 ? h1.textContent : v.title;
    document.title = (h1 ? h1.textContent : v.title) + ' · AM OS';
    root.addEventListener('scroll', onScroll, { passive: true }); A.scrollTo(keepY); root.style.minHeight = ''; onScroll(); updateCounts();
    if (changed) A.countUp(root);
    if (A.motion) A.motion(root, changed);
  };
  // Cifras grandes que cuentan desde cero al abrir una pantalla (solo nodos de texto simple; respeta "reducir movimiento").
  A.countUp = (root) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    root.querySelectorAll('.widget .v, .kpi .v, .hero-v, .rm .v, .hc .big, .smc .v').forEach((el) => {
      const node = [...el.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.nodeValue)); if (!node) return;
      const txt = node.nodeValue, m = /\d[\d,]*(\.\d+)?/.exec(txt); if (!m) return;
      const end = parseFloat(m[0].replace(/,/g, '')), dec = (m[1] || '').length ? m[1].length - 1 : 0, commas = m[0].includes(',');
      if (!isFinite(end) || end === 0) return;
      const pre = txt.slice(0, m.index), post = txt.slice(m.index + m[0].length), t0 = performance.now(), dur = 700;
      const fmtN = (n) => { const f = n.toFixed(dec); return commas ? f.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : f; };
      const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        if (!node.isConnected) return; node.nodeValue = k < 1 ? pre + fmtN(end * e) + post : txt; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  };
  // En teléfono la página no se desplaza: solo #view. Así la barra inferior vive dentro de un marco fijo
  // y no depende de position:fixed, que en iOS 26 queda flotando a media pantalla tras cerrar el teclado.
  A.phone = () => window.matchMedia('(max-width:899px)').matches;
  A.scrollY = () => (A.phone() ? (document.getElementById('view') || {}).scrollTop || 0 : window.scrollY);
  A.scrollTo = (y) => { if (A.phone()) { const v = document.getElementById('view'); if (v) v.scrollTop = y; } else window.scrollTo(0, y); };
  function onScroll() { document.getElementById('bar').classList.toggle('scrolled', A.scrollY() > 34); }
  function updateCounts() {
    const c = { tareas: A.data.tareas.filter((t) => t.estado !== 'Hecha').length, proyectos: A.data.proyectos.filter(A.calc.proyActivo).length, pipeline: A.data.oportunidades.filter(A.calc.opAbierta).length };
    document.querySelectorAll('[data-cnt]').forEach((el) => { el.textContent = c[el.dataset.cnt] ?? ''; });
  }
  // Delegación global: cualquier elemento con data-go="vista" o data-go="vista-id" navega.
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (!g || e.target.closest('[data-stop]')) return;
    if (e.target.closest('button,a,input,select') && e.target.closest('button,a,input,select') !== g) return;
    e.preventDefault(); const [n, ...p] = g.dataset.go.split('-'); A.go(n, p.join('-'));
  });

  /* ---------- apariencia ---------- */
  A.theme = (t) => { if (t) { try { localStorage.setItem(KEY + '-theme', t); } catch (e) {} } let s = 'auto'; try { s = localStorage.getItem(KEY + '-theme') || 'auto'; } catch (e) {} if (t || s !== 'auto') { if (s === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', s); } return s; };

  /* ---------- paleta de comandos (⌘K) ---------- */
  A.palette_open = function () {
    if (document.querySelector('.palette')) return;
    const s = document.createElement('div'); s.className = 'scrim';
    s.innerHTML = `<div class="palette" role="dialog" aria-label="Buscar"><input placeholder="Buscar clientes, proyectos, tareas o ir a…" aria-label="Buscar"><div class="res"></div></div>`;
    const inp = s.querySelector('input'), res = s.querySelector('.res'); let items = [], sel = 0;
    const close = () => s.remove();
    const build = () => {
      const q = inp.value.trim().toLowerCase(); const m = (t) => !q || String(t).toLowerCase().includes(q);
      items = [];
      navs().flatMap((g) => g[1]).forEach((n, i) => { const v = A.views[n]; if (v && m(v.title)) items.push({ icon: v.icon, label: v.title, k: i < 9 ? String(i + 1) : '', go: [n] }); });
      if (q) {
        A.data.clientes.filter((c) => m(c.nombre) || m(c.contacto)).slice(0, 5).forEach((c) => items.push({ icon: 'people', label: c.nombre, k: 'Cliente', go: ['clientes', c.id] }));
        A.data.proyectos.filter((p) => m(p.nombre) || m(p.codigo)).slice(0, 5).forEach((p) => items.push({ icon: 'folder', label: p.nombre, k: p.codigo, go: ['proyectos', p.id] }));
        A.data.tareas.filter((t) => m(t.nombre)).slice(0, 5).forEach((t) => items.push({ icon: 'check', label: t.nombre, k: 'Tarea', go: ['tareas', t.id] }));
        A.data.oportunidades.filter((o) => m(o.titulo)).slice(0, 4).forEach((o) => items.push({ icon: 'funnel', label: o.titulo, k: 'Oportunidad', go: ['pipeline', o.id] }));
      } else {
        items.push({ icon: 'moon', label: 'Cambiar apariencia', k: '', act: () => A.settings() });
      }
      sel = Math.min(sel, Math.max(0, items.length - 1));
      res.innerHTML = items.length ? items.map((it, i) => `<button class="r ${i === sel ? 'on' : ''}" data-i="${i}">${A.icon(it.icon)}<span class="clip">${A.esc(it.label)}</span><span class="k">${A.esc(it.k)}</span></button>`).join('') : '<div class="empty">Sin resultados</div>';
    };
    const run = (i) => { const it = items[i]; if (!it) return; close(); if (it.act) it.act(); else A.go(...it.go); };
    inp.addEventListener('input', () => { sel = 0; build(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { sel = Math.min(items.length - 1, sel + 1); build(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); build(); e.preventDefault(); } else if (e.key === 'Enter') run(sel); else if (e.key === 'Escape') close(); });
    res.addEventListener('click', (e) => { const r = e.target.closest('.r'); if (r) run(+r.dataset.i); });
    s.addEventListener('mousedown', (e) => { if (e.target === s) close(); });
    document.body.appendChild(s); build(); inp.focus();
  };
  A.material = () => { try { localStorage.removeItem(KEY + '-material'); } catch (e) {} return 'solido'; };
  A.settings = function () {
    const cur = A.theme();
    A.sheet({ title: 'Ajustes', html: `<div class="cap">Apariencia</div><div style="text-align:center;margin-bottom:6px">${A.seg('theme', [['auto', 'Automática'], ['light', 'Clara'], ['dark', 'Oscura']], cur)}</div>
      <div class="cap">Movimiento</div><div style="text-align:center;margin-bottom:6px">${A.seg('mov', [['sutil', 'Sutil'], ['dinamico', 'Dinámico'], ['maximo', 'Máximo 3D']], A.movimiento ? A.movimiento() : 'dinamico')}</div><p class="foot-note" style="margin-top:0">Sutil: solo aparece. Dinámico: cascada y resortes. Máximo 3D: las tarjetas giran al entrar y se inclinan con el dedo.</p>
      ${A.solo() ? `<div class="cap">Módulos</div><div style="text-align:center;margin-bottom:6px">${A.seg('mod', [['esencial', 'Lo esencial'], ['todos', 'Todos']], A.modulos())}</div><p class="foot-note" style="margin-top:0">Lo esencial: Prospectos, Clientes, Proyectos, Tareas, Dinero y Documentos, en versión sencilla. Todos: agrega Pipeline, Recursos, Intelligence y Portal.</p>` : ''}
      ${A.cloud && A.cloud.avisos ? `<div class="cap">Avisos</div><div class="group"><button class="row has-lead" data-avisos><span class="lead" style="--lc:var(--f-red)">${A.icon('bell')}</span><span class="grow"><span class="t" style="display:block">Avisos de prospectos nuevos</span><span class="s" data-avs>Revisando…</span></span><span class="v" data-avv></span></button></div><p class="foot-note" style="margin-top:0">Te llega una notificación a este equipo cuando se carga tu lote diario. Actívalo en cada equipo donde quieras recibirla.</p>` : ''}
      <div class="cap">Tus datos</div><div class="group"><button class="row has-lead" data-bak><span class="lead" style="--lc:var(--f-blue)">${A.icon('download')}</span><span class="grow"><span class="t" style="display:block">Descargar respaldo</span><span class="s">Un archivo con todo lo que has capturado</span></span></button>${A.cloud ? `<button class="row has-lead" data-out><span class="lead" style="--lc:var(--f-gray)">${A.icon('key')}</span><span class="t">Cerrar sesión</span></button>` : ''}<button class="row" data-reset><span class="t" style="color:var(--red)">Borrar todo y empezar en blanco</span></button></div>
      <p class="foot-note">Aquí solo aparece lo que tú captures. Versión ${A.esc((window.AM_CONFIG || {}).version || '')}.</p>
      <div class="cap">Atajos en Mac</div><div class="group"><div class="row"><span class="t">Buscar o ir a un módulo</span><span class="v">⌘K o /</span></div><div class="row"><span class="t">Cambiar de módulo</span><span class="v">1 – 9, 0</span></div><div class="row"><span class="t">Nuevo elemento</span><span class="v">N</span></div></div>`,
      onOpen(el, close) {
        const av = el.querySelector('[data-avisos]'), AV = A.cloud && A.cloud.avisos, TX = { activo: ['Activados en este equipo', 'Desactivar'], inactivo: ['Desactivados en este equipo', 'Activar'], bloqueado: ['Bloqueados: permítelos en Ajustes del equipo, Notificaciones', ''], no: [/iPhone|iPad/.test(navigator.userAgent) ? 'Instala la app en tu pantalla de inicio para poder activarlos' : 'Este navegador no los permite', ''] };
        const pintaAv = async () => { if (!av) return; const st = await AV.estado(); av.dataset.st = st; av.querySelector('[data-avs]').textContent = TX[st][0]; av.querySelector('[data-avv]').textContent = TX[st][1]; av.querySelector('[data-avv]').style.color = 'var(--accent)'; };
        if (av) { pintaAv(); av.addEventListener('click', async () => { const st = av.dataset.st; if (av.dataset.busy || !st || st === 'no' || st === 'bloqueado') return; av.dataset.busy = 1; av.querySelector('[data-avv]').textContent = '…';
          try { if (st === 'activo') { await AV.desactivar(); A.toast('Avisos desactivados en este equipo.'); } else { await AV.activar(); A.toast('Avisos activados. Te acaba de llegar uno de prueba.'); } } catch (err) { window.alert(err.message || 'No se pudieron activar los avisos.'); }
          delete av.dataset.busy; pintaAv(); }); }
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-seg] button'); if (b) { if (b.parentNode.dataset.seg === 'mod') { A.modulos(b.dataset.v); A.navPaint(); close(); A.render(); A.toast(b.dataset.v === 'todos' ? 'Se muestran todos los módulos' : 'Se muestra solo lo esencial'); return; } if (b.parentNode.dataset.seg === 'mov') { A.movimiento(b.dataset.v); close(); setTimeout(() => { A.motion && A.motion(document.getElementById('view'), true); A.toast('Movimiento: ' + b.textContent); }, 350); return; } A.theme(b.dataset.v); b.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); } if (e.target.closest('[data-reset]')) { close(); A.reset(); } if (e.target.closest('[data-bak]')) { close(); A.respaldo(); } if (e.target.closest('[data-out]')) { if (window.confirm('¿Cerrar sesión en este equipo? Tus datos siguen guardados en tu cuenta.')) A.salir(); } }); } });
  };
  // Entregar un archivo: en el teléfono por la hoja de compartir (así se puede guardar en Archivos o abrir en Calendario); en Mac, descarga.
  A.archivo = async function (nombre, texto, mime) {
    try { const f = new File([texto], nombre, { type: mime }); if (A.phone() && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nombre }); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
    const u = URL.createObjectURL(new Blob([texto], { type: mime })), a = document.createElement('a'); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return true;
  };
  A.respaldo = async function () {
    let pros = []; try { if (A.cloud) pros = await A.cloud.list('prospectos'); else if (A.prosp && A.prosp.ready()) pros = A.prosp.lista('todos'); } catch (e) {}
    const ok = await A.archivo('am-os-respaldo-' + A.today() + '.json', JSON.stringify({ app: 'AM OS', fecha: new Date().toISOString(), v: window.AIDEN_SEED_VERSION, data: A.data, prospectos: pros }, null, 1), 'application/json');
    if (ok) A.toast('Respaldo listo: ' + A.data.proyectos.length + ' proyectos, ' + A.data.clientes.length + ' clientes y ' + pros.length + ' prospectos.');
  };
  A.salir = function () { try { localStorage.removeItem(KEY); localStorage.removeItem(DEMO ? 'am-os-demo-prospectos' : 'am-os-prospectos'); } catch (e) {} if (A.cloud) A.cloud.signOut(); else location.reload(); };
  // Recordatorios: archivo de calendario (.ics) con una alerta a las 9 de la mañana de cada fecha. El mismo pendiente no se duplica al volver a agregarlo.
  A.calendario = async function (evs, nombre) {
    evs = evs.filter((e) => e && e.fecha); if (!evs.length) { A.toast('No hay pendientes con fecha para agregar.'); return; }
    const d8 = (s) => s.replace(/-/g, ''), x = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n'), now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AM OS//Recordatorios//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'].concat(evs.flatMap((e) => ['BEGIN:VEVENT', 'UID:' + e.id + '@am-os', 'DTSTAMP:' + now, 'DTSTART;VALUE=DATE:' + d8(e.fecha), 'DTEND;VALUE=DATE:' + d8(A.addDays(e.fecha, 1)), 'SUMMARY:' + x(e.titulo), 'DESCRIPTION:' + x(e.nota), 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + x(e.titulo), 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT']), ['END:VCALENDAR']).join('\r\n');
    const ok = await A.archivo((nombre || 'am-os-pendientes') + '.ics', ics, 'text/calendar');
    if (ok) A.toast(A.phone() ? 'Elige Calendario para agregar ' + (evs.length === 1 ? 'el recordatorio' : 'los ' + evs.length + ' recordatorios') + '.' : 'Abre el archivo descargado para agregarlo a tu calendario.');
  };
  // Todos los pendientes con fecha: pasos de proyectos, cobros que faltan y prospectos a los que toca dar seguimiento.
  A.pendientes = function () {
    const out = [], hoy = A.today();
    A.data.tareas.filter((t) => t.estado !== 'Hecha' && t.limite).forEach((t) => { const p = A.get.proyecto(t.proyectoId); out.push({ id: t.id, fecha: t.limite < hoy ? hoy : t.limite, titulo: t.nombre + (p ? ' · ' + A.name.cliente(p.clienteId) : ''), nota: A.porquePaso(t) }); });
    A.data.proyectos.filter((p) => A.calc.proyDebe(p) > 0 && A.calc.proyActivo(p)).forEach((p) => out.push({ id: 'cobro-' + p.id, fecha: p.entrega < hoy ? hoy : p.entrega, titulo: 'Cobrar ' + A.fmt.money(A.calc.proyDebe(p)) + ' a ' + A.name.cliente(p.clienteId), nota: 'Lo que falta de ' + p.nombre + '.' }));
    if (A.prosp && A.prosp.ready()) A.prosp.lista('esperando').concat(A.prosp.lista('seguir')).forEach((q) => { if (out.some((e) => e.id === 'seg-' + q.id)) return; const f = q.seguimiento ? String(q.seguimiento).slice(0, 10) : A.addDays(hoy, 3); out.push({ id: 'seg-' + q.id, fecha: f < hoy ? hoy : f, titulo: 'Dar seguimiento a ' + (q.negocio || 'prospecto'), nota: 'Pasaron 3 días sin respuesta. Escríbele otra vez por WhatsApp' + (q.telefono ? ': ' + q.telefono : '') + '.' }); });
    return out;
  };
  A.moreSheet = function () {
    const rest = navs().flatMap((g) => g[1]).filter((n) => !TABS.includes(n) && A.views[n]);
    A.sheet({ title: 'Más', html: `<div class="group">${rest.map((n) => `<button class="row has-lead" data-n="${n}"><span class="lead ${n === 'intelligence' ? 'ai' : ''}" style="--lc:${A.color(n)}">${A.icon(A.views[n].icon)}</span><span class="t">${A.esc(A.views[n].title)}</span>${A.icon('chev', 'chev')}</button>`).join('')}</div><div class="cap"> </div><div class="group"><button class="row has-lead" data-set><span class="lead gray">${A.icon('gear')}</span><span class="t">Ajustes</span>${A.icon('chev', 'chev')}</button></div>`,
      onOpen(el, close) { el.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { close(); A.go(b.dataset.n); } if (e.target.closest('[data-set]')) { close(); A.settings(); } }); } });
  };

  /* ---------- arranque ---------- */
  A.start = function () {
    A.theme(); A.material(); A.load();
    const link = (n, tab) => { const v = A.views[n]; if (!v) return ''; return `<a href="#${n}" data-nav="${n}" title="${A.esc(v.title)}">${tab ? A.icon(v.icon) : A.nico(n)}<span>${A.esc(tab ? v.short || v.title : v.title)}</span>${!tab && ['tareas', 'proyectos', 'pipeline'].includes(n) ? `<span class="cnt" data-cnt="${n}"></span>` : ''}</a>`; };
    A.navPaint = () => { document.documentElement.classList.toggle('es', A.esencial()); if (A.views.finanzas) { A.views.finanzas.title = A.esencial() ? 'Dinero' : 'Finanzas'; A.views.finanzas.icon = A.esencial() ? 'dollar' : 'chart'; }
    document.getElementById('side').innerHTML = `<div class="brand"><button class="logo" data-side aria-label="Contraer o expandir el menú" title="Contraer o expandir el menú">${A.logo}</button><div><b>AM OS</b><span>Business Operating System</span></div></div><nav class="nav">${navs().map(([sec, names]) => (sec ? `<div class="nav-sec">${sec}</div>` : '') + names.map((n) => link(n)).join('')).join('')}</nav><div class="side-foot nav"><a href="#" data-settings>${A.icon('gear')}<span>Ajustes</span></a></div>`; }; A.navPaint();
    document.getElementById('tabs').innerHTML = TABS.map((n) => link(n, true)).join('') + `<a href="#" data-nav="mas" data-more>${A.icon('more')}<span>Más</span></a>`;
    document.getElementById('bar').innerHTML = `<button class="back" aria-label="Atrás">${A.icon('back')}<span></span></button><span class="ttl"></span><span class="grow"></span><button class="search-btn" data-search aria-label="Buscar">${A.icon('search')}<span>Buscar</span><kbd>⌘K</kbd></button><button class="ibtn solid" data-add aria-label="Nuevo">${A.icon('plus')}</button>`;
    document.addEventListener('click', (e) => {
      if (e.target.closest('button[data-side]')) { A.sideToggle(); return; }
      if (e.target.closest('[data-settings]')) { e.preventDefault(); A.settings(); }
      else if (e.target.closest('[data-more]')) { e.preventDefault(); A.moreSheet(); }
      else if (e.target.closest('[data-search]')) A.palette_open();
      else if (e.target.closest('#bar .back')) A.back();
      else if (e.target.closest('[data-add]')) { const r = A.route(); A.views[r.name].add && A.views[r.name].add(r.param); }
    });
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); A.palette_open(); return; }
      if (e.target.closest('input,textarea,select,[contenteditable]') || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('.scrim')) return;
      if (e.key === '/') { e.preventDefault(); A.palette_open(); }
      else if (/^[0-9]$/.test(e.key)) { const all = navs().flatMap((g) => g[1]); const n = all[e.key === '0' ? 9 : +e.key - 1]; if (n && A.views[n]) A.go(n); }
      else if (e.key.toLowerCase() === 'n') { const r = A.route(); if (A.views[r.name].add) { e.preventDefault(); A.views[r.name].add(r.param); } }
    });
    window.addEventListener('hashchange', A.navigate);
    // gesto de iOS: deslizar desde el borde izquierdo para volver
    let ex = null, ey = 0; document.addEventListener('touchstart', (e) => { const t = e.touches[0]; ex = t.clientX < 24 && A.route().param && !document.querySelector('.scrim') ? t.clientX : null; ey = t.clientY; }, { passive: true });
    document.addEventListener('touchend', (e) => { if (ex == null) return; const t = e.changedTouches[0]; if (t.clientX - ex > 70 && Math.abs(t.clientY - ey) < 60) A.back(); ex = null; }, { passive: true });
    // rebote del icono al tocar una pestaña (como los símbolos de iOS)
    document.getElementById('tabs').addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; const g = a.querySelector('svg'); g.classList.remove('bounce'); void g.getBoundingClientRect(); g.classList.add('bounce'); });
    window.addEventListener('scroll', onScroll, { passive: true });
    // Menú retráctil: en Mac la barra lateral se contrae a solo iconos (se recuerda); en iPhone la barra de pestañas se encoge al bajar.
    A.sideToggle = (v) => { const h = document.documentElement, mini = v === undefined ? h.dataset.side !== 'mini' : v; h.dataset.side = mini ? 'mini' : 'full'; };
    document.documentElement.dataset.side = 'full'; // siempre abre desplegado: solo se contrae cuando la persona le pica al logo
    document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === '\\') { e.preventDefault(); A.sideToggle(); } });
    prevR = A.route(); A.render();
  };
})();
