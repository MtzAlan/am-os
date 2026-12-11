/* AM OS — interacción táctil estilo iOS: respuesta al presionar, menú al mantener presionado
   y selección deslizando sobre la barra de pestañas. Las vistas registran sus menús con
   A.ctx.add(selector, (elemento) => [{ t, ic, run, href, danger, sep }]). */
(function () {
  const A = window.A, REG = [];
  A.ctx = { add: (sel, fn) => REG.push([sel, fn]) };
  const PRESS = '.row[data-go],a.row,button.row,.card,.widget,.kpi,.pr-row,.tr[data-go],.fin-c,.smc,.sg-now,.rm,.hc,.wc,.ex,[data-go].ex-card,tbody tr[data-go],.pill[data-go],.chip';
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} };

  /* ---------- respuesta al presionar ---------- */
  let pEl = null, sx = 0, sy = 0, hold = 0, opened = false;
  const release = () => { if (pEl) pEl.classList.remove('is-press'); pEl = null; clearTimeout(hold); };
  document.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || document.querySelector('.cx')) return;
    opened = false; sx = e.clientX; sy = e.clientY;
    const el = e.target.closest(PRESS);
    if (el && !e.target.closest('input,select,textarea')) { pEl = el; const b = el.getBoundingClientRect(); el.style.setProperty('--ry', (((e.clientX - b.left) / b.width - 0.5) * 2).toFixed(2)); el.style.setProperty('--rx', ((0.5 - (e.clientY - b.top) / b.height) * 2).toFixed(2)); el.classList.add('is-press'); }
    const m = find(e.target);
    if (m && e.pointerType !== 'mouse') hold = setTimeout(() => { opened = true; buzz(10); open(m, sx, sy); }, 430);
  }, { passive: true });
  document.addEventListener('pointermove', (e) => { if (Math.abs(e.clientX - sx) > 9 || Math.abs(e.clientY - sy) > 9) release(); }, { passive: true });
  ['pointerup', 'pointercancel', 'scroll'].forEach((n) => document.addEventListener(n, release, { passive: true, capture: true }));
  // Tras abrir el menú con el dedo, el clic que sigue no debe activar la fila.
  document.addEventListener('click', (e) => { if (opened) { opened = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', (e) => { const m = find(e.target); if (!m || e.target.closest('input,textarea')) return; e.preventDefault(); if (!document.querySelector('.cx')) open(m, e.clientX, e.clientY); });

  function find(t) {
    for (const [sel, fn] of REG) { const el = t.closest && t.closest(sel); if (el) { let items = null; try { items = fn(el); } catch (e) {} if (items && items.length) return { el, items: items.filter(Boolean), peek: items.peek, pop: items.pop }; } }
    return null;
  }

  /* ---------- menú contextual ---------- */
  function open(m, x, y) {
    release(); close(true);
    let r = m.el.getBoundingClientRect(); const vw = innerWidth, vh = innerHeight;
    const cx = document.createElement('div'); cx.className = 'cx'; cx.setAttribute('role', 'presentation');
    // Vista previa: una copia del elemento, levantada sobre el fondo atenuado.
    const pv = m.plain ? document.createElement('i') : m.el.cloneNode(true); pv.classList.remove('is-press'); pv.classList.add('cx-pv'); pv.removeAttribute('data-go'); pv.setAttribute('aria-hidden', 'true');
    const host = document.createElement('div'); host.className = 'cx-host ' + (m.el.closest('[class*="v-"]')?.className.split(' ').filter((c) => c.startsWith('v-')).join(' ') || '');
    let ph = Math.min(r.height, vh * 0.34), pr = r;
    if (m.peek) { // Peek: una tarjeta con el resumen del elemento que crece desde donde presionaste (como 3D Touch).
      host.className = 'cx-host cx-peek'; host.innerHTML = `<div class="pk">${m.peek}</div>`; const pw = Math.min(vw - 32, 372);
      host.style.cssText = `left:${(vw - pw) / 2}px;top:0;width:${pw}px;visibility:hidden`; cx.appendChild(host); document.body.appendChild(cx);
      ph = host.offsetHeight; const mhEst = m.items.length * 46 + 30, top = Math.max(16 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0), Math.min(r.top - ph * 0.3, vh - ph - mhEst - 20));
      host.style.top = Math.max(44, top) + 'px'; host.style.visibility = '';
      pr = host.getBoundingClientRect(); host.style.setProperty('--fx', (r.left + r.width / 2 - (pr.left + pr.width / 2)) + 'px'); host.style.setProperty('--fy', (r.top + r.height / 2 - (pr.top + pr.height / 2)) + 'px'); host.style.setProperty('--fs', Math.max(0.3, Math.min(1, r.width / pr.width)));
      document.documentElement.classList.add('peeking');
      if (m.pop) host.addEventListener('click', (e) => { e.stopPropagation(); close(); setTimeout(() => m.pop(m.el), 140); });
    } else if (m.plain) { ph = r.height; cx.classList.add('cx-plain'); } else { host.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${ph}px`; host.appendChild(pv); cx.appendChild(host); }
    const r0 = r; r = pr; if (m.peek) x = pr.left + pr.width / 2;
    const menu = document.createElement('div'); menu.className = 'cx-menu'; menu.setAttribute('role', 'menu');
    const below = !!m.peek || r.top + ph + 12 + m.items.length * 46 < vh - 20 || r.top < vh * 0.4;
    const items = below ? m.items : m.items.slice().reverse(); // lo más usado, cerca del dedo
    menu.innerHTML = items.map((it, i) => `${it.sep && i ? '<i class="cx-sep"></i>' : ''}<${it.href ? `a href="${A.esc(it.href)}" target="_blank" rel="noopener"` : 'button type="button"'} class="cx-it ${it.danger ? 'danger' : ''}" role="menuitem" data-i="${m.items.indexOf(it)}">${A.icon(it.ic || 'chev')}<span>${A.esc(it.t)}</span></${it.href ? 'a' : 'button'}>`).join('');
    cx.appendChild(menu); if (!cx.isConnected) document.body.appendChild(cx);
    const mw = Math.min(260, vw - 24), mh = menu.offsetHeight;
    let left = Math.min(Math.max(12, x - mw / 2), vw - mw - 12), top = below ? r.top + ph + 10 : r.top - mh - 10;
    top = Math.min(Math.max(12, top), vh - mh - 12);
    menu.style.cssText = `left:${left}px;top:${top}px;width:${mw}px;transform-origin:${Math.round(x - left)}px ${below ? 'top' : 'bottom'}`;
    requestAnimationFrame(() => cx.classList.add('in'));
    const pick = (el) => { const it = m.items[+el.dataset.i]; close(); if (it && it.run) setTimeout(() => it.run(m.el), 120); };
    // Deslizar sin soltar hasta una opción y soltar la elige, como en iPhone.
    let cur = null; const at = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); const it = el && el.closest('.cx-it'); if (it !== cur) { if (cur) cur.classList.remove('hot'); cur = it; if (cur) { cur.classList.add('hot'); buzz(4); } } };
    cx.addEventListener('pointermove', at);
    cx.addEventListener('click', (e) => { const it = e.target.closest('.cx-it'); if (it) { if (it.tagName === 'A') { close(); return; } e.preventDefault(); pick(it); } else close(); });
    const up = (e) => { document.removeEventListener('pointerup', up, true); const el = document.elementFromPoint(e.clientX, e.clientY), it = el && el.closest('.cx-it'); if (it && cur) { if (it.tagName === 'A') it.click(); else pick(it); } };
    if (opened) { document.addEventListener('pointermove', at, { passive: true }); document.addEventListener('pointerup', up, true); cx._off = () => { document.removeEventListener('pointermove', at); document.removeEventListener('pointerup', up, true); }; }
    cx._key = (e) => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', cx._key);
    const first = menu.querySelector('.cx-it'); if (!opened && first) first.focus({ preventScroll: true });
  }
  function close(now) {
    const cx = document.querySelector('.cx'); if (!cx) return; document.documentElement.classList.remove('peeking');
    document.removeEventListener('keydown', cx._key); if (cx._off) cx._off();
    if (now) return cx.remove(); cx.classList.remove('in'); cx.classList.add('out'); setTimeout(() => cx.remove(), 220);
  }
  A.ctx.close = close; A.ctx.open = (m, x, y) => { opened = false; open(m, x, y); };
  addEventListener('hashchange', () => close(true)); addEventListener('resize', () => close(true));

  /* ---------- barra de pestañas: mantener y deslizar para cambiar ---------- */
  addEventListener('DOMContentLoaded', () => {
    const tabs = document.getElementById('tabs'); if (!tabs) return;
    let on = false, t0 = 0, hot = null, timer = 0;
    const tabAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('#tabs a'); };
    const set = (a) => { if (a === hot) return; if (hot) hot.classList.remove('hot'); hot = a; if (hot) { hot.classList.add('hot'); buzz(5); } };
    tabs.addEventListener('pointerdown', (e) => { clearTimeout(timer); const a = e.target.closest('a'); timer = setTimeout(() => { on = true; tabs.classList.add('sliding'); set(a); buzz(8); }, 260); }, { passive: true });
    tabs.addEventListener('touchmove', (e) => { if (!on) { clearTimeout(timer); return; } e.preventDefault(); const t = e.touches[0]; set(tabAt(t.clientX, tabs.getBoundingClientRect().top + 20)); }, { passive: false });
    const end = () => { clearTimeout(timer); if (!on) return; on = false; tabs.classList.remove('sliding'); const a = hot; set(null); if (a) { t0 = Date.now(); a.click(); } };
    tabs.addEventListener('pointerup', end); tabs.addEventListener('pointercancel', end); tabs.addEventListener('touchend', end);
    tabs.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  /* ---------- teclado: esconder la barra mientras se escribe y reacomodar al cerrar ---------- */
  const typing = (el) => el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=date]),textarea');
  document.addEventListener('focusin', (e) => { if (typing(e.target) && A.phone()) document.documentElement.classList.add('kb'); });
  document.addEventListener('focusout', () => setTimeout(() => { if (typing(document.activeElement)) return; document.documentElement.classList.remove('kb'); if (A.phone()) { window.scrollTo(0, 0); document.body.scrollTop = 0; } }, 120));
  if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!typing(document.activeElement) && A.phone()) { window.scrollTo(0, 0); document.documentElement.classList.remove('kb'); } });

  /* ---------- movimiento: entrada en cascada, aparición al desplazar, luz que sigue al dedo ---------- */
  const BLOCKS = '.wc,.rm,.hc,.smc,.sg-now,.pd-hero,.fin,.pd-aside>.group,.rs-health,.group,.panel,.widget,.kpi,.card,.pr-row,.tg,.cap,.hm-sec,.sec,table.t,.fz-cost';
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Nivel de movimiento elegido en Ajustes: 'sutil' | 'dinamico' | 'maximo'.
  A.movimiento = (m) => { const k = 'aiden-os-v1-movimiento'; if (m) { try { localStorage.setItem(k, m); } catch (e) {} } let s = 'dinamico'; try { s = localStorage.getItem(k) || 'dinamico'; } catch (e) {} const c = document.documentElement.classList; c.toggle('mo-sutil', s === 'sutil'); c.toggle('mo-max', s === 'maximo'); return s; };
  A.movimiento();
  // En "Máximo" las tarjetas se inclinan en 3D siguiendo el dedo o el cursor.
  document.addEventListener('pointermove', (e) => { if (!document.documentElement.classList.contains('mo-max')) return; const el = e.target.closest && e.target.closest('.wc,.rm,.smc,.hc,.pd-hero'); document.querySelectorAll('.tilt').forEach((x) => { if (x !== el) x.classList.remove('tilt'); }); if (!el) return; const b = el.getBoundingClientRect(); el.style.setProperty('--ry', (((e.clientX - b.left) / b.width - 0.5) * 2).toFixed(2)); el.style.setProperty('--rx', ((0.5 - (e.clientY - b.top) / b.height) * 2).toFixed(2)); el.classList.add('tilt'); }, { passive: true });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => document.addEventListener(n, () => document.querySelectorAll('.tilt').forEach((x) => x.classList.remove('tilt')), { passive: true, capture: true }));
  let io = null;
  A.motion = (root, changed) => {
    moveInd();
    if (!changed || still()) return;
    if (io) io.disconnect();
    const els = [...root.querySelectorAll(BLOCKS)].filter((el) => !el.parentElement.closest(BLOCKS) || el.matches('.rm,.smc,.pr-row,.hc')).slice(0, 90);
    if (!els.length || !('IntersectionObserver' in window)) return;
    els.forEach((el) => el.classList.add('mv'));
    let batch = 0, last = 0;
    io = new IntersectionObserver((ents) => { const now = performance.now(); if (now - last > 260) batch = 0; last = now;
      ents.forEach((en) => { if (!en.isIntersecting) return; const el = en.target; io.unobserve(el); el.style.setProperty('--d', Math.min(batch++, 12) * 42 + 'ms'); el.classList.add('mv-in'); el.addEventListener('animationend', () => el.classList.remove('mv', 'mv-in'), { once: true }); }); },
      { root: A.phone() ? root : null, rootMargin: '0px 0px -4% 0px', threshold: 0.01 });
    els.forEach((el) => io.observe(el));
    // Por si algo falla, nada se queda oculto.
    setTimeout(() => els.forEach((el) => { if (el.classList.contains('mv') && !el.classList.contains('mv-in')) { const r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.remove('mv'); } }), 1400);
  };
  // La pastilla de la pestaña activa se desliza de una a otra.
  function moveInd() {
    const tabs = document.getElementById('tabs'); if (!tabs || !tabs.offsetParent) return;
    let ind = tabs.querySelector('.ind'); if (!ind) { ind = document.createElement('i'); ind.className = 'ind'; tabs.prepend(ind); }
    const on = tabs.querySelector('a.on'); if (!on) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1; ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`;
  }
  addEventListener('resize', moveInd);
  // Luz que sigue al dedo o al cursor sobre las tarjetas principales.
  document.addEventListener('pointermove', (e) => { const el = e.target.closest && e.target.closest('.wc,.rm,.smc,.pd-hero'); if (!el) return; const r = el.getBoundingClientRect(); el.style.setProperty('--lx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); el.style.setProperty('--ly', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%'); }, { passive: true });

  /* ---------- menús generales (proyectos, tareas, clientes) ---------- */
  const idOf = (el, pre) => { const g = el.dataset.go || ''; return g.startsWith(pre + '-') ? g.slice(pre.length + 1) : ''; };
  const url = (s) => (/^https?:\/\//i.test(s) ? s : 'https://' + s);
  A.ctx.add('[data-go^="proyectos-"]', (el) => {
    const p = A.get.proyecto(idOf(el, 'proyectos')); if (!p) return null;
    const its = [{ t: 'Abrir proyecto', ic: 'folder', run: () => A.go('proyectos', p.id) },
      p.enlace && { t: 'Abrir el trabajo', ic: 'globe', href: url(p.enlace) },
      p.enlace && { t: 'Copiar enlace', ic: 'link', run: () => navigator.clipboard.writeText(url(p.enlace)).then(() => A.toast('Enlace copiado'), () => A.toast('No se pudo copiar')) },
      A.calc.proyDebe(p) > 0 && { t: 'Registrar cobro', ic: 'dollar', sep: true, run: () => A.cobrar(p) },
      { t: 'Ver el dinero', ic: 'chart', sep: !(A.calc.proyDebe(p) > 0), run: () => { A.ui.proyectos = A.ui.proyectos || {}; A.ui.proyectos.sec = 'finanzas'; A.go('proyectos', p.id); } },
      p.estado !== 'Finalizado' && { t: 'Marcar como finalizado', ic: 'check', sep: true, run: () => { p.estado = 'Finalizado'; p.avance = 1; p.historial.push({ fecha: A.today(), t: 'Proyecto finalizado' }); A.commit(`Proyecto finalizado: ${p.nombre}`, { tipo: 'proyecto', proyectoId: p.id, clienteId: p.clienteId }); A.toast(p.codigo + ' finalizado'); } }];
    const sig = A.data.tareas.filter((x) => x.proyectoId === p.id && x.estado !== 'Hecha').sort((a, b) => ((a.limite || '9') < (b.limite || '9') ? -1 : 1))[0], av = Math.round(p.avance * 100);
    its.peek = `<div class="pk-k" style="--lc:var(--f-indigo)">${A.icon('folder')}${A.esc(p.codigo)} · ${A.esc(p.estado)}</div><div class="pk-n">${A.esc(p.nombre)}</div><div class="pk-s">${A.esc(A.name.cliente(p.clienteId))} · entrega ${A.esc(A.fmt.rel(p.entrega))}</div>
      <div class="pk-big"><b class="num">${av}%</b><span>de avance</span><b class="num r">${A.esc(A.fmt.money(A.calc.proyUtilidad(p)))}</b><span>neto</span></div><div class="pk-bar"><i style="width:${av}%"></i></div>
      ${sig ? `<div class="pk-box"><i>Ahora toca</i><b>${A.esc(sig.nombre)}</b><span>${A.esc(A.porquePaso(sig))}</span></div>` : '<div class="pk-box"><i>Seguimiento</i><b>Sin pasos pendientes</b></div>'}<div class="pk-hint">Toca la tarjeta para abrir</div>`;
    its.pop = () => A.go('proyectos', p.id); return its;
  });
  A.ctx.add('[data-go^="tareas-"]', (el) => {
    const t = A.data.tareas.find((x) => x.id === idOf(el, 'tareas')); if (!t) return null; const done = t.estado === 'Hecha';
    const setE = (e) => () => { t.estado = e; const p = A.get.proyecto(t.proyectoId); if (p) { const ts = A.data.tareas.filter((x) => x.proyectoId === p.id); p.avance = ts.filter((x) => x.estado === 'Hecha').length / ts.length; } A.commit(e === 'Hecha' ? `Tarea hecha: ${t.nombre}` : '', { tipo: 'tarea', proyectoId: t.proyectoId }); A.toast(e === 'Hecha' ? 'Tarea hecha' : 'Tarea: ' + e.toLowerCase()); };
    const its = [{ t: done ? 'Marcar como pendiente' : 'Marcar como hecha', ic: 'check', run: setE(done ? 'Pendiente' : 'Hecha') },
      !done && t.estado !== 'En curso' && { t: 'Empezar ahora', ic: 'bolt', run: setE('En curso') },
      { t: 'Abrir tarea', ic: 'list', run: () => A.go('tareas', t.id) },
      t.proyectoId && A.get.proyecto(t.proyectoId) && { t: 'Ir al proyecto', ic: 'folder', sep: true, run: () => A.go('proyectos', t.proyectoId) }];
    const late = A.calc.tareaAtrasada(t), why = A.porquePaso(t);
    its.peek = `<div class="pk-k" style="--lc:var(--f-${late ? 'red' : 'orange'})">${A.icon('check')}${A.esc(t.estado)} · ${late ? 'venció ' : 'límite '}${A.esc(A.fmt.rel(t.limite))}</div><div class="pk-n">${A.esc(t.nombre)}</div><div class="pk-s">${A.esc(A.name.proyecto(t.proyectoId))}</div>${why ? `<div class="pk-box"><i>Por qué</i><span>${A.esc(why)}</span></div>` : ''}<div class="pk-hint">Toca la tarjeta para abrir</div>`;
    its.pop = () => A.go('tareas', t.id); return its;
  });
  A.ctx.add('[data-go^="clientes-"]', (el) => {
    const c = A.data.clientes.find((x) => x.id === idOf(el, 'clientes')); if (!c) return null; const d = String(c.telefono || '').replace(/\D/g, '').slice(-10);
    const its = [{ t: 'Abrir cliente', ic: 'person', run: () => A.go('clientes', c.id) },
      d.length === 10 && { t: 'Enviar WhatsApp', ic: 'send', href: 'https://wa.me/52' + d },
      d.length === 10 && { t: 'Llamar', ic: 'phone', href: 'tel:+52' + d },
      c.correo && { t: 'Enviar correo', ic: 'mail', href: 'mailto:' + c.correo }];
    const ps = A.data.proyectos.filter((x) => x.clienteId === c.id);
    its.peek = `<div class="pk-k" style="--lc:var(--f-teal)">${A.icon('person')}${A.esc(c.estado || 'Cliente')}</div><div class="pk-n">${A.esc(c.nombre)}</div><div class="pk-s">${A.esc([c.industria, c.telefono].filter(Boolean).join(' · '))}</div>
      <div class="pk-big"><b class="num">${ps.length}</b><span>${ps.length === 1 ? 'proyecto' : 'proyectos'}</span><b class="num r">${A.esc(A.fmt.money(A.sum(ps, A.calc.proyContratado)))}</b><span>vendido</span></div>${c.direccion ? `<div class="pk-box"><i>Dirección</i><span>${A.esc(c.direccion)}</span></div>` : ''}<div class="pk-hint">Toca la tarjeta para abrir</div>`;
    its.pop = () => A.go('clientes', c.id); return its;
  });
  // Acciones rápidas al mantener presionado el botón "+", como en el icono de una app.
  A.ctx.add('#bar [data-add], #bar .ibtn', () => {
    const nuevo = (v) => () => { A.go(v); setTimeout(() => A.views[v] && A.views[v].add && A.views[v].add(), 420); };
    return [A.views.prospectos && A.views.prospectos.add && { t: 'Nuevo prospecto', ic: 'target', run: nuevo('prospectos') }, A.views.proyectos && A.views.proyectos.add && { t: 'Nuevo proyecto', ic: 'folder', run: nuevo('proyectos') },
      A.views.tareas && A.views.tareas.add && { t: 'Nueva tarea', ic: 'check', run: nuevo('tareas') }, A.views.clientes && A.views.clientes.add && { t: 'Nuevo cliente', ic: 'person', run: nuevo('clientes') },
      A.views.finanzas && A.views.finanzas.add && { t: 'Registrar cobro o gasto', ic: 'dollar', sep: true, run: nuevo('finanzas') }];
  });
})();
