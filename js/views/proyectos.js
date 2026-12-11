/* AM OS — Proyectos: cartera (6 visualizaciones) y ficha completa del proyecto.
   Orden del archivo: utilidades · índice (ejecutiva, lista, kanban, calendario, cronograma, gantt)
   · detalle (cabecera, cifras, 8 secciones) · hojas · eventos · registro. */
(function () {
  'use strict';
  const { esc, fmt, calc, icon } = A;
  const VISTAS = [['ejecutiva', 'Ejecutiva'], ['lista', 'Lista'], ['kanban', 'Kanban'], ['calendario', 'Calendario'], ['cronograma', 'Cronograma'], ['gantt', 'Gantt']];
  const SECS = [['resumen', 'Resumen'], ['alcance', 'Alcance'], ['cambios', 'Cambios'], ['entregables', 'Entregables'], ['tareas', 'Tareas'], ['equipo', 'Equipo'], ['finanzas', 'Finanzas'], ['historial', 'Historial']];
  // Modo sencillo: cuando trabajas solo se muestra lo esencial y en palabras simples.
  const solo = () => (A.data.equipo || []).length <= 1;
  const SECS_SOLO = [['resumen', 'Seguimiento'], ['tareas', 'Tareas'], ['entregables', 'Entregas'], ['finanzas', 'Dinero'], ['alcance', 'Qué incluye'], ['cambios', 'Cambios'], ['historial', 'Historial']];
  const SALUD = { bien: ['green', 'Bien'], 'atención': ['orange', 'Atención'], riesgo: ['red', 'En riesgo'] };
  const EST_ENT = ['Pendiente', 'En curso', 'Entregado', 'Aprobado', 'Bloqueado'];
  const TONO_ENT = { Pendiente: '', 'En curso': 'blue', Entregado: 'purple', Aprobado: 'green', Bloqueado: 'red' };
  const ENT_COLOR = { Pendiente: 'gray', 'En curso': 'blue', Entregado: 'purple', Aprobado: 'green', Bloqueado: 'red' };
  const CAM_COLOR = { Solicitado: 'orange', 'En revisión': 'purple', Aprobado: 'green', Rechazado: 'red' };
  const PRIOS = ['Alta', 'Media', 'Baja'];
  const DOW = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
  const ST = { hecho: ['Hecho', 'green'], vencido: ['Vencido', 'red'], bloqueado: ['Bloqueado', 'red'], pendiente: ['Pendiente', ''] };
  const TIPO = { entrega: 'Entrega', hito: 'Hito', entregable: 'Entregable' };

  const SERV_ICON = { 'Página web': 'globe', CRM: 'people', 'App / software': 'laptop', 'Automatización': 'bolt', 'Solución a medida': 'layers', 'Mantenimiento y soporte': 'shield' };
  const EST_COLOR = { 'Planeación': 'gray', 'Por iniciar': 'cyan', 'En desarrollo': 'blue', 'En revisión': 'purple', 'Esperando al cliente': 'orange', 'En pausa': 'brown', Finalizado: 'green', Cancelado: 'red' };

  /* ---------- utilidades ---------- */
  const sc = (p) => A.SERV_COLOR[p.servicio] || 'var(--f-gray)'; // color del proyecto = color de su tipo de servicio
  const slead = (p, cls) => `<span class="lead ${cls || ''}" style="--lc:${sc(p)}" title="${esc(p.servicio)}">${icon(SERV_ICON[p.servicio] || 'folder')}</span>`;
  const lead = (ic, color, cls) => `<span class="lead ${cls || ''}" style="--lc:var(--f-${color})">${icon(ic)}</span>`;
  const bar = (frac, color) => `<div class="progress"><i style="width:${Math.max(0, Math.min(1, frac)) * 100}%;background:${color}"></i></div>`;
  const wid = (tone, ic, l, v, d) => `<div class="widget w-${tone}"><span class="l">${icon(ic)}${l}</span><span class="v">${v}</span><span class="d">${d || '&nbsp;'}</span></div>`;
  const hoy = () => A.today();
  const movil = () => matchMedia('(max-width:899px)').matches;
  const pl = (n, s, p) => n + ' ' + (n === 1 ? s : p || s + 's');
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const nombre1 = (id) => A.name.persona(id).split(' ')[0];
  const cliente = (p) => A.get.cliente(p.clienteId) || { nombre: '—', contacto: '' };
  const tareasDe = (p) => A.data.tareas.filter((t) => t.proyectoId === p.id);
  const cambiosDe = (p) => A.data.cambios.filter((c) => c.proyectoId === p.id);
  const pendiente = (c) => c.estado === 'Solicitado' || c.estado === 'En revisión';
  const dot = (tone) => `<i class="dot ${tone}"></i>`;
  const lineas = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
  function ui() {
    const u = A.ui.proyectos;
    u.vista = u.vista || 'ejecutiva'; u.sec = u.sec || 'resumen'; u.zoom = u.zoom || 'mes'; u.mes = u.mes || A.ym(hoy());
    u.sort = u.sort || { k: 'entrega', dir: 1 }; u.q = u.q || ''; u.gx = u.gx || {};
    return u;
  }
  function salud(p) {
    if (!calc.proyActivo(p)) return { k: 'cerrado', tone: 'gray', txt: p.estado };
    const k = calc.proySalud(p); return { k, tone: SALUD[k][0], txt: SALUD[k][1] };
  }
  // Por qué el proyecto está en riesgo o atención (mismas reglas que A.calc.proySalud).
  function motivos(p) {
    const out = []; if (!calc.proyActivo(p)) return out;
    const c = calc.proyConsumo(p), d = A.days(hoy(), p.entrega), r = p.alcance.revisiones;
    if (d < 0) out.push(`la entrega venció hace ${pl(-d, 'día')}`);
    if (c > 1) out.push(`el costo real ya rebasó el presupuestado (${fmt.pct(c)})`);
    else if (c > p.avance + 0.15) out.push(`se consumió ${fmt.pct(c)} del costo presupuestado con ${fmt.pct(p.avance)} de avance`);
    if (d >= 0 && d <= 10 && p.avance < 0.75) out.push(`${d === 0 ? 'se entrega hoy' : 'faltan ' + pl(d, 'día') + ' para la entrega'} y el avance es de ${fmt.pct(p.avance)}`);
    if (p.estado === 'Esperando al cliente') out.push('está detenido en espera del cliente');
    if (r.usadas > r.incluidas) out.push(`se usaron ${r.usadas} revisiones de ${r.incluidas} incluidas`);
    return out;
  }
  function banderas(p) {
    const out = []; if (!calc.proyActivo(p)) return out;
    const c = calc.proyConsumo(p), d = A.days(hoy(), p.entrega);
    if (d < 0) out.push('Atrasado');
    if (c > 1) out.push('Sobrecosto'); else if (c > p.avance + 0.15) out.push('El costo va más rápido que el avance');
    if (d >= 0 && d <= 10 && p.avance < 0.75) out.push('Entrega cercana');
    if (p.estado === 'Esperando al cliente') out.push('Esperando al cliente');
    return out;
  }
  function plazo(p) { // texto y tono del tiempo restante
    if (p.estado === 'Finalizado') return { txt: 'Entregado', tone: '' };
    if (p.estado === 'Cancelado') return { txt: 'Cancelado', tone: '' };
    const d = A.days(hoy(), p.entrega);
    if (d < 0) return { txt: pl(-d, 'día') + ' de atraso', tone: 'down' };
    if (d === 0) return { txt: 'Se entrega hoy', tone: 'warn' };
    return { txt: d > 45 ? 'Faltan ' + Math.round(d / 7) + ' semanas' : 'Falta' + (d === 1 ? ' ' : 'n ') + pl(d, 'día'), tone: '' };
  }
  const tonoConsumo = (p) => { const c = calc.proyConsumo(p); return c > 1 ? 'red' : c > p.avance + 0.15 ? 'orange' : ''; };
  const equipoAv = (p, max) => { const ids = p.equipo || []; const m = max || 4; return `<span class="avatars">${ids.slice(0, m).map((id) => A.avatar(A.name.persona(id), 'sm')).join('')}${ids.length > m ? `<span class="avatar sm more">+${ids.length - m}</span>` : ''}</span>`; };
  const pillSel = (attr, opciones, actual, tone, label) => `<label class="psel">${A.pill(actual, tone).replace('</span>', icon('down') + '</span>')}<select ${attr} aria-label="${esc(label)}">${opciones.map((o) => `<option ${o === actual ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  // Hitos, entregables y entregas de un conjunto de proyectos, en orden de fecha.
  function eventos(ps) {
    const out = [], t = hoy();
    for (const p of ps) {
      if (p.estado === 'Cancelado') continue;
      let cubierta = false;
      p.alcance.hitos.forEach((h) => { const ent = h.fecha === p.entrega; if (ent) cubierta = true; out.push({ fecha: h.fecha, tipo: ent ? 'entrega' : 'hito', t: h.t, p, st: h.hecho ? 'hecho' : h.fecha < t ? 'vencido' : 'pendiente' }); });
      if (!cubierta) out.push({ fecha: p.entrega, tipo: 'entrega', t: 'Entrega del proyecto', gen: true, p, st: p.estado === 'Finalizado' ? 'hecho' : p.entrega < t ? 'vencido' : 'pendiente' });
      p.entregables.forEach((e) => { const ok = e.estado === 'Entregado' || e.estado === 'Aprobado'; out.push({ fecha: e.fecha, tipo: 'entregable', t: e.t, p, estado: e.estado, st: ok ? 'hecho' : e.estado === 'Bloqueado' ? 'bloqueado' : e.fecha < t ? 'vencido' : 'pendiente' }); });
    }
    return out.sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
  }
  const evPill = (e) => (e.tipo === 'entregable' && e.st !== 'vencido' ? A.pill(e.estado, TONO_ENT[e.estado]) : A.pill(ST[e.st][0], ST[e.st][1]));
  const gl = (e) => `<i class="gl sv ${e.tipo} ${e.st}" style="--gc:${sc(e.p)}"></i>`;

  /* =====================================================================
     ÍNDICE
     ===================================================================== */
  function filtrados() {
    const u = ui(), q = u.q.trim().toLowerCase();
    return A.data.proyectos.filter((p) => (!u.fEstado || u.vista === 'kanban' || p.estado === u.fEstado) && (!u.fServicio || p.servicio === u.fServicio) && (!u.fResp || p.responsableId === u.fResp)
      && (!q || [p.nombre, p.codigo, cliente(p).nombre].some((s) => s.toLowerCase().includes(q))));
  }
  function renderIndex(root) {
    const u = ui(), act = A.data.proyectos.filter(calc.proyActivo);
    const late = act.filter(calc.proyAtrasado).length, att = act.filter((p) => calc.proySalud(p) !== 'bien' && !calc.proyAtrasado(p)).length;
    const frase = [pl(act.length, 'activo'), late ? pl(late, 'atrasado') : 'ninguno atrasado', att ? (att === 1 ? '1 necesita atención' : att + ' necesitan atención') : ''].filter(Boolean).join(' · ');
    const sel = (k, label, ops) => `<select class="field pj-f ${u[k] ? 'on' : ''}" data-f="${k}" aria-label="${label}"><option value="">${label}</option>${ops.map(([v, l]) => `<option value="${esc(v)}" ${u[k] === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    root.innerHTML = `<div class="v-proyectos">
      <h1 class="lt">Proyectos</h1><p class="lt-sub">${frase}</p>
      <div class="pj-tools">${A.seg('vista', VISTAS, u.vista)}
        <div class="pj-filters"><label class="pj-search">${icon('search')}<input class="field" type="search" placeholder="Buscar" value="${esc(u.q)}" aria-label="Buscar proyecto"></label>
          ${u.vista === 'kanban' ? '' : sel('fEstado', 'Estado', A.ESTADOS_PROY.map((e) => [e, e]))}${sel('fServicio', 'Servicio', A.SERVICIOS.map((s) => [s, s]))}${sel('fResp', 'Responsable', A.data.equipo.map((e) => [e.id, e.nombre]))}</div>
      </div>
      <div class="pj-body"></div></div>`;
    const el = root.firstElementChild, body = el.querySelector('.pj-body');
    const paint = () => {
      const ps = filtrados();
      body.innerHTML = ({ ejecutiva: vEjecutiva, lista: vLista, kanban: vKanban, calendario: vCalendario, cronograma: vCronograma, gantt: vGantt }[u.vista] || vEjecutiva)(ps);
      if (u.vista === 'gantt') ganttScroll(body);
    };
    paint(); wireIndex(el, paint);
  }

  /* ---------- Ejecutiva ---------- */
  function vEjecutiva(todos) {
    const u = ui(), ps = u.fEstado ? todos : todos.filter(calc.proyActivo);
    if (!ps.length) return A.empty('folder', 'Sin proyectos', 'Ningún proyecto coincide con los filtros.');
    const con = A.sum(ps, calc.proyContratado), cos = A.sum(ps, calc.proyCosto), cam = A.sum(ps, calc.proyCambios), pre = A.sum(ps, (p) => p.presupuestoCosto), uti = con - cos;
    const orden = { riesgo: 0, 'atención': 1, bien: 2, cerrado: 3 };
    const rows = ps.slice().sort((a, b) => orden[salud(a).k] - orden[salud(b).k] || (a.entrega < b.entrega ? -1 : 1));
    const ocultos = u.fEstado ? 0 : todos.length - ps.length;
    return `<div class="ex-totals">
        ${wid('indigo', 'folder', 'Contratado', fmt.money(con), cam ? 'incluye ' + fmt.money(cam) + ' en cambios' : pl(ps.length, 'proyecto'))}
        ${wid('orange', 'card', 'Costo real', fmt.money(cos), pre ? fmt.pct(cos / pre) + ' del costo presupuestado' : '')}
        ${wid(uti < 0 ? 'red' : 'green', 'dollar', 'Utilidad a la fecha', fmt.money(uti), 'contratado menos costo real')}
        ${wid('purple', 'gauge', 'Margen promedio', fmt.pct(con ? uti / con : 0), 'sobre lo contratado')}
      </div>
      <div class="group ex-list">
        <div class="ex-h only-d"><span>Proyecto</span><span>Salud</span><span>Avance y costo consumido</span><span>Entrega</span><span class="right">Margen</span><span></span></div>
        ${rows.map((p) => { const s = salud(p), f = banderas(p), pz = plazo(p), c = calc.proyConsumo(p), tc = tonoConsumo(p);
          return `<a class="ex-row" data-go="proyectos-${p.id}" href="#proyectos-${p.id}">
            <div class="ex-name">${slead(p)}<div class="grow"><div class="t clip">${esc(p.nombre)}</div><div class="s clip"><span class="num">${esc(p.codigo)}</span> · ${esc(cliente(p).nombre)}</div></div></div>
            <div class="ex-salud"><div class="st ${s.tone}">${dot(s.tone)}${esc(s.txt)}</div>${f.length ? `<div class="s">${esc(f.slice(0, 2).join(' · '))}</div>` : ''}</div>
            <div class="ex-bars"><span class="k">Avance</span>${bar(p.avance, sc(p))}<span class="num">${fmt.pct(p.avance)}</span>
              <span class="k">Costo</span>${A.progress(c, tc || 'neutral')}<span class="num ${tc === 'red' ? 'down' : tc === 'orange' ? 'warn' : ''}">${fmt.pct(c)}</span></div>
            <div class="ex-ent"><div class="num">${fmt.date(p.entrega)}</div><div class="s ${pz.tone}">${esc(pz.txt)}</div></div>
            <div class="ex-mar"><div class="num">${fmt.pct(calc.proyMargen(p))}</div><div class="s only-m">margen</div></div>
            ${icon('chev', 'chev')}</a>`; }).join('')}
      </div>
      ${ocultos ? `<p class="foot-note">${pl(ocultos, 'proyecto cerrado', 'proyectos cerrados')} no aparece${ocultos === 1 ? '' : 'n'} en este resumen. Consúltalos en Lista o filtra por estado.</p>` : ''}`;
  }

  /* ---------- Lista ---------- */
  const SORT = { codigo: (p) => p.codigo, nombre: (p) => p.nombre.toLowerCase(), cliente: (p) => cliente(p).nombre.toLowerCase(), servicio: (p) => p.servicio, resp: (p) => A.name.persona(p.responsableId),
    estado: (p) => A.ESTADOS_PROY.indexOf(p.estado), prioridad: (p) => PRIOS.indexOf(p.prioridad), inicio: (p) => p.inicio, entrega: (p) => p.entrega, avance: (p) => p.avance, presupuesto: (p) => p.presupuesto, costo: (p) => calc.proyCosto(p), margen: (p) => calc.proyMargen(p) };
  // Cada encabezado ordena; código y servicio comparten celda con proyecto y cliente para que las 13 columnas quepan sin scroll.
  const HEAD = [[['nombre', 'Proyecto'], ['codigo', 'Código']], [['cliente', 'Cliente'], ['servicio', 'Servicio']], [['resp', 'Responsable']], [['estado', 'Estado']], [['prioridad', 'Prioridad']], [['inicio', 'Inicio']], [['entrega', 'Entrega']], [['avance', 'Avance'], 1], [['presupuesto', 'Presupuesto'], 1], [['costo', 'Costo real'], 1], [['margen', 'Margen'], 1]];
  function vLista(ps) {
    if (!ps.length) return A.empty('folder', 'Sin proyectos', 'Ningún proyecto coincide con los filtros.');
    const u = ui(), val = SORT[u.sort.k] || SORT.entrega;
    const rows = ps.slice().sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * u.sort.dir; });
    const sb = ([k, l]) => `<button data-sort="${k}" class="${u.sort.k === k ? 'sorted' : ''}" aria-label="Ordenar por ${l.toLowerCase()}">${l}${u.sort.k === k ? `<span class="ar">${u.sort.dir > 0 ? '↑' : '↓'}</span>` : ''}</button>`;
    return `<div class="table-wrap"><table class="t stack pj-table"><thead><tr>${HEAD.map((h) => `<th class="${h[h.length - 1] === 1 ? 'n' : ''}">${h.filter(Array.isArray).map(sb).join('<i>·</i>')}</th>`).join('')}</tr></thead><tbody>
      ${rows.map((p) => { const s = salud(p), pz = plazo(p), m = calc.proyMargen(p), tc = tonoConsumo(p);
        return `<tr data-go="proyectos-${p.id}">
          <td class="pj-n"><div class="pj-nw"><i class="pj-bar" style="background:${sc(p)}" title="${esc(p.servicio)}"></i><div class="grow"><b class="clip" title="${esc(p.nombre)}">${esc(p.nombre)}</b><span class="s num only-d">${esc(p.codigo)}</span></div></div></td>
          <td class="n only-m">${A.pill(p.estado)}</td>
          <td class="sub only-m">${esc(cliente(p).nombre)} · <span class="${pz.tone}">${esc(pz.txt.toLowerCase())}</span></td>
          <td class="n only-m muted">${fmt.pct(p.avance)}</td>
          <td class="hide-m pj-c"><span class="clip">${esc(cliente(p).nombre)}</span><span class="s clip"><i class="dot" style="background:${sc(p)}"></i><span class="clip">${esc(p.servicio)}</span></span></td>
          <td class="hide-m nowrap"><span class="pj-resp">${A.avatar(A.name.persona(p.responsableId), 'sm')}${esc(nombre1(p.responsableId))}</span></td>
          <td class="hide-m">${A.pill(p.estado)}</td>
          <td class="hide-m">${A.pill(p.prioridad)}</td>
          <td class="hide-m num muted">${fmt.date(p.inicio)}</td>
          <td class="hide-m num ${pz.tone === 'down' ? 'down' : ''}" title="${esc(pz.txt)}">${fmt.date(p.entrega)}</td>
          <td class="hide-m n"><span class="pj-av">${bar(p.avance, sc(p))}${fmt.pct(p.avance)}</span></td>
          <td class="hide-m n">${fmt.money(p.presupuesto)}</td>
          <td class="hide-m n ${tc === 'red' ? 'down' : ''}">${fmt.money(calc.proyCosto(p))}</td>
          <td class="hide-m n ${m < 0 ? 'down' : ''}">${fmt.pct(m)}</td></tr>`; }).join('')}
      </tbody></table></div>
      <p class="foot-note">${pl(rows.length, 'proyecto')} · contratado ${fmt.money(A.sum(rows, calc.proyContratado))} · costo real ${fmt.money(A.sum(rows, calc.proyCosto))}</p>`;
  }

  /* ---------- Kanban ---------- */
  function vKanban(ps) {
    return `<div class="board">${A.ESTADOS_PROY.map((e) => { const l = ps.filter((p) => p.estado === e);
      return `<section class="lane" data-lane="${esc(e)}" style="--lc:var(--f-${EST_COLOR[e] || 'gray'})"><div class="lane-h"><i class="dot"></i><span class="clip">${esc(e)}</span><span class="c">${l.length}</span>${l.length ? `<span class="sum">${fmt.money(A.sum(l, calc.proyContratado), true)}</span>` : ''}</div>
        ${l.map((p) => { const s = salud(p), pz = plazo(p);
          return `<div class="card" draggable="true" data-id="${p.id}" data-go="proyectos-${p.id}" tabindex="0" role="link" style="--sc:${sc(p)}">
            <div class="kb-code"><span class="kb-sv clip">${esc(p.servicio)}</span><span class="grow"></span><span class="st ${s.tone}" title="Salud">${dot(s.tone)}${s.k === 'cerrado' ? '' : esc(s.txt)}</span></div>
            <div class="t">${esc(p.nombre)}</div><div class="s clip"><span class="num">${esc(p.codigo)}</span> · ${esc(cliente(p).nombre)}</div>
            <div class="kb-av">${bar(p.avance, sc(p))}<span class="num">${fmt.pct(p.avance)}</span></div>
            <div class="f"><span class="${pz.tone} grow">${fmt.date(p.entrega)}${pz.tone ? ' · ' + esc(pz.txt.toLowerCase()) : ''}</span>${equipoAv(p, 3)}</div></div>`; }).join('') || '<div class="kb-empty">Sin proyectos</div>'}
      </section>`; }).join('')}</div>
      <p class="foot-note only-d">Arrastra una tarjeta a otro carril para cambiar su estado.</p><p class="foot-note only-m">Abre un proyecto para cambiar su estado.</p>`;
  }

  /* ---------- Calendario ---------- */
  function vCalendario(ps) {
    const u = ui(), t = hoy(), d0 = A.parse(u.mes + '-01'), y = d0.getFullYear(), m = d0.getMonth();
    const off = (d0.getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate(), n = Math.ceil((off + dim) / 7) * 7;
    const evs = eventos(ps), porDia = {}; evs.forEach((e) => (porDia[e.fecha] = porDia[e.fecha] || []).push(e));
    let cells = '';
    for (let i = 0; i < n; i++) {
      const iso = A.iso(new Date(y, m, i - off + 1)), dd = A.parse(iso), l = porDia[iso] || [], fuera = dd.getMonth() !== m;
      cells += `<div class="cal-d ${fuera ? 'out' : ''} ${iso === t ? 'today' : ''} ${i % 7 > 4 ? 'we' : ''} ${l.length ? 'has' : ''}" data-d="${iso}"><span class="n">${dd.getDate()}</span><div class="evs">${l.slice(0, 4).map((e) => `<a class="ev ${e.tipo} ${e.st}" style="--gc:${sc(e.p)}" data-go="proyectos-${e.p.id}" href="#proyectos-${e.p.id}" title="${esc(TIPO[e.tipo] + ': ' + e.t + ' · ' + e.p.nombre)}">${gl(e)}<span class="clip"><b>${esc(e.gen ? 'Entrega' : e.t)}</b> ${esc(e.p.nombre)}</span></a>`).join('')}${l.length > 4 ? `<span class="ev-more">+${l.length - 4} más</span>` : ''}</div></div>`;
    }
    const delMes = evs.filter((e) => A.ym(e.fecha) === u.mes), dias = [...new Set(delMes.map((e) => e.fecha))];
    const venc = delMes.filter((e) => e.st === 'vencido' || e.st === 'bloqueado').length;
    return `<div class="cal-bar"><h2 class="cal-t">${fmt.month(u.mes, true)}</h2><span class="cal-s muted">${delMes.length ? pl(delMes.length, 'fecha') + (venc ? ` · <span class="down">${pl(venc, 'vencida')}</span>` : '') : 'Sin fechas'}</span><span class="grow"></span>
        <button class="btn" data-act="cal-hoy">Hoy</button><button class="ibtn" data-act="cal-prev" aria-label="Mes anterior">${icon('back')}</button><button class="ibtn" data-act="cal-next" aria-label="Mes siguiente">${icon('chev')}</button></div>
      <div class="cal"><div class="cal-dow">${DOW.map((d) => `<span>${d}</span>`).join('')}</div><div class="cal-grid">${cells}</div></div>
      <div class="cal-leg">${servLeg(ps)}<span class="sep"></span><span><i class="gl entrega"></i>Entrega</span><span><i class="gl hito"></i>Hito</span><span><i class="gl entregable"></i>Entregable</span><span class="sep"></span><span><i class="lg-v"></i>Vencido</span><span><i class="lg-h"></i>Hecho</span></div>
      <div class="cal-list">${dias.length ? dias.map((d) => `<div class="cal-day" id="cal-${d}"><div class="cap ${d === t ? 'acc' : ''}">${d === t ? 'Hoy · ' : ''}${DOW[(A.parse(d).getDay() + 6) % 7]} ${fmt.date(d)}</div><div class="group">${porDia[d].map(evRow).join('')}</div></div>`).join('') : A.empty('calendar', 'Mes libre', 'No hay entregas, hitos ni entregables en este mes.')}</div>`;
  }
  const servLeg = (ps) => A.SERVICIOS.filter((x) => ps.some((p) => p.servicio === x)).map((x) => `<span><i class="dot" style="background:${A.SERV_COLOR[x]}"></i>${esc(x)}</span>`).join('');
  const evRow = (e) => `<a class="row ev-row" data-go="proyectos-${e.p.id}" href="#proyectos-${e.p.id}"><span class="gl-w">${gl(e)}</span><div class="grow"><div class="t">${esc(e.t)}</div><div class="s clip">${TIPO[e.tipo]} · ${esc(e.p.nombre)}</div></div>${evPill(e)}</a>`;

  /* ---------- Cronograma ---------- */
  function vCronograma(ps) {
    const u = ui(), t = hoy(), evs = eventos(ps);
    const venc = evs.filter((e) => e.st === 'vencido' || (e.st === 'bloqueado' && e.fecha < t));
    const prox = evs.filter((e) => e.st !== 'hecho' && !venc.includes(e)), hechos = evs.filter((e) => e.st === 'hecho').reverse();
    const meses = [...new Set(prox.map((e) => A.ym(e.fecha)))];
    const item = (e, mes) => { const d = A.parse(e.fecha);
      return `<a class="cr-it ${e.st}" style="--gc:${sc(e.p)}" data-go="proyectos-${e.p.id}" href="#proyectos-${e.p.id}"><div class="cr-date"><b class="num">${d.getDate()}</b><span>${mes ? fmt.month(A.ym(e.fecha)) : DOW[(d.getDay() + 6) % 7]}</span></div><div class="cr-node">${gl(e)}</div>
        <div class="cr-body"><div class="t">${esc(e.t)}</div><div class="s clip">${TIPO[e.tipo]} · <b>${esc(e.p.nombre)}</b> · ${esc(cliente(e.p).nombre)}</div></div>
        <div class="cr-st">${e.st === 'pendiente' && e.tipo !== 'entregable' ? '' : evPill(e)}<span class="xs ${e.st === 'vencido' ? 'down' : 'faint'}">${e.st === 'hecho' ? fmt.date(e.fecha) : fmt.rel(e.fecha)}</span></div></a>`; };
    const grupo = (titulo, sub, items, cls) => `<section class="cr-g ${cls || ''}"><div class="cr-h"><h2>${titulo}</h2><span>${sub}</span></div><div class="cr-list">${items.map((e) => item(e, !!cls)).join('')}</div></section>`;
    if (!evs.length) return A.empty('calendar', 'Sin fechas', 'Los proyectos mostrados no tienen hitos ni entregables.');
    return `<div class="cr-top"><p class="muted">${venc.length ? `<b class="down">${pl(venc.length, 'fecha vencida', 'fechas vencidas')}</b> · ` : ''}${pl(prox.length, 'próxima', 'próximas')} en ${pl(new Set(prox.map((e) => e.p.id)).size, 'proyecto')}</p><span class="grow"></span><div class="cal-leg only-d">${servLeg(ps)}</div><button class="chip ${u.hechos ? 'on' : ''}" data-act="cr-hechos" aria-pressed="${!!u.hechos}">Completados</button></div>
      <div class="cr">${venc.length ? grupo('Vencidos', 'requieren acción', venc, 'late') : ''}
      ${meses.map((ym) => { const l = prox.filter((e) => A.ym(e.fecha) === ym); return grupo(fmt.month(ym, true), pl(l.length, 'fecha'), l); }).join('')}
      ${u.hechos && hechos.length ? grupo('Completados', 'del más reciente al más antiguo', hechos, 'done') : ''}</div>`;
  }

  /* ---------- Gantt ---------- */
  function vGantt(ps) {
    if (!ps.length) return A.empty('gantt', 'Sin proyectos', 'Ningún proyecto coincide con los filtros.');
    const u = ui(), t = hoy(), sem = u.zoom === 'sem', pxd = sem ? 9 : 3.2;
    const rows = ps.slice().sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
    const min = rows.reduce((m, p) => (p.inicio < m ? p.inicio : m), t), max = rows.reduce((m, p) => (p.entrega > m ? p.entrega : m), t);
    const a = A.parse(A.addDays(min, -10)), b = A.parse(A.addDays(max, 30));
    const ini = A.iso(new Date(a.getFullYear(), a.getMonth(), 1)), fin = A.iso(new Date(b.getFullYear(), b.getMonth() + 1, 0));
    const W = Math.round((A.days(ini, fin) + 1) * pxd), x = (d) => Math.round(A.days(ini, d) * pxd * 10) / 10;
    const top = [], bot = [], lines = [];
    for (let d = A.parse(ini); A.iso(d) <= fin; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      const s = A.iso(d), w = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() * pxd;
      if (sem) top.push([x(s), w, cap(fmt.month(A.ym(s), true))]);
      else { bot.push([x(s), w, fmt.month(A.ym(s))]); if (d.getMonth() === 0 || s === ini) top.push([x(s), 0, d.getFullYear()]); }
      lines.push([x(s), 'm']);
    }
    if (sem) { const d = A.parse(ini); d.setDate(d.getDate() + ((8 - d.getDay()) % 7)); for (; A.iso(d) <= fin; d.setDate(d.getDate() + 7)) { const s = A.iso(d); bot.push([x(s), 7 * pxd, d.getDate()]); if (d.getDate() > 7) lines.push([x(s), 'w']); } }
    const xt = x(t) + pxd / 2;
    const cell = ([l, w, txt]) => `<span style="left:${l}px;${w ? 'width:' + w + 'px' : ''}">${txt}</span>`;
    return `<div class="g-bar"><div class="g-leg">${servLeg(ps)}<span class="sep"></span><span><i class="gl hito"></i>Hito</span><span><i class="g-tk"></i>Hoy</span></div><span class="grow"></span>
        <button class="btn" data-act="g-hoy">Hoy</button>${A.seg('zoom', [['mes', 'Meses'], ['sem', 'Semanas']], u.zoom)}</div>
      <div class="gantt"><div class="g-names"><div class="g-nh">Proyecto</div>${rows.map((p) => { const s = salud(p);
        return `<a class="g-name" data-go="proyectos-${p.id}" href="#proyectos-${p.id}"><i class="g-sv" style="background:${sc(p)}"></i><div class="grow"><div class="t clip">${esc(p.nombre)}</div><div class="s clip"><span class="st ${s.tone}">${dot(s.tone)}${esc(s.txt)}</span><span class="only-d"> · ${esc(p.codigo)}</span></div></div></a>`; }).join('')}</div>
        <div class="g-scroll" data-today="${xt}"><div class="g-area" style="width:${W}px">
          <div class="g-head"><div class="g-top">${top.map(cell).join('')}</div><div class="g-bot ${sem ? 'sem' : ''}">${bot.map(cell).join('')}</div></div>
          <div class="g-lines">${lines.map(([l, k]) => `<i class="${k}" style="left:${l}px"></i>`).join('')}</div>
          ${rows.map((p) => { const s = salud(p), l = x(p.inicio), w = Math.max(8, x(p.entrega) + pxd - l), pz = plazo(p);
            return `<a class="g-row" data-go="proyectos-${p.id}" href="#proyectos-${p.id}" title="${esc(p.nombre + ' · ' + fmt.date(p.inicio) + ' → ' + fmt.date(p.entrega) + ' · ' + pz.txt)}">
              <span class="g-b ${s.k === 'cerrado' ? 'off' : ''}" style="--c:${sc(p)};left:${l}px;width:${w}px"><i style="width:${p.avance * 100}%"></i></span>
              ${p.alcance.hitos.map((h) => `<b class="g-ms ${h.hecho ? 'hecho' : h.fecha < t ? 'vencido' : ''}" style="left:${x(h.fecha) + pxd / 2}px" title="${esc(h.t + ' · ' + fmt.date(h.fecha))}"></b>`).join('')}
              <span class="g-l num" style="left:${l + w + 16}px">${fmt.pct(p.avance)}${pz.tone === 'down' ? ` · <span class="down">${esc(pz.txt)}</span>` : ''}</span></a>`; }).join('')}
          <div class="g-today" style="left:${xt}px"></div>
        </div></div></div>
      <p class="foot-note">El color es el tipo de servicio; la parte sólida de la barra es el avance y la salud va junto al nombre. Desliza para recorrer el tiempo.</p>`;
  }
  function ganttScroll(body) {
    const u = ui(), sc = body.querySelector('.g-scroll'); if (!sc) return;
    const home = Math.max(0, +sc.dataset.today - sc.clientWidth * 0.32);
    sc.scrollLeft = u.gx[u.zoom] == null ? home : u.gx[u.zoom];
    sc.addEventListener('scroll', () => { u.gx[u.zoom] = sc.scrollLeft; }, { passive: true });
  }

  function wireIndex(el, paint) {
    const u = ui(); let dragId = null;
    el.addEventListener('input', (e) => { if (e.target.matches('.pj-search input')) { u.q = e.target.value; paint(); } });
    el.addEventListener('change', (e) => { const f = e.target.closest('[data-f]'); if (f) { u[f.dataset.f] = f.value; A.render(); } });
    el.addEventListener('click', (e) => {
      const sg = e.target.closest('[data-seg] button'); if (sg) { u[sg.parentNode.dataset.seg] = sg.dataset.v; A.render(); return; }
      const th = e.target.closest('[data-sort]'); if (th) { const k = th.dataset.sort; u.sort = { k, dir: u.sort.k === k ? -u.sort.dir : 1 }; paint(); return; }
      const day = e.target.closest('.cal-d');
      if (day && movil()) { // en iPhone el día se selecciona y la lista baja a ese día
        e.preventDefault(); e.stopPropagation();
        el.querySelectorAll('.cal-d.sel').forEach((x) => x.classList.remove('sel')); day.classList.add('sel');
        const g = el.querySelector('#cal-' + day.dataset.d); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const act = e.target.closest('[data-act]'); if (!act) return;
      const k = act.dataset.act, mv = (n) => { const d = A.parse(u.mes + '-01'); u.mes = A.ym(A.iso(new Date(d.getFullYear(), d.getMonth() + n, 1))); paint(); };
      if (k === 'cal-prev') mv(-1); else if (k === 'cal-next') mv(1); else if (k === 'cal-hoy') { u.mes = A.ym(hoy()); paint(); }
      else if (k === 'cr-hechos') { u.hechos = !u.hechos; paint(); }
      else if (k === 'g-hoy') { const sc = el.querySelector('.g-scroll'); sc.scrollTo({ left: Math.max(0, +sc.dataset.today - sc.clientWidth * 0.32), behavior: 'smooth' }); }
    });
    // Kanban: arrastrar y soltar entre carriles
    const clear = () => el.querySelectorAll('.lane.over').forEach((l) => l.classList.remove('over'));
    el.addEventListener('dragstart', (e) => { const c = e.target.closest('.card[draggable]'); if (!c) return; dragId = c.dataset.id; c.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); });
    el.addEventListener('dragend', () => { dragId = null; clear(); el.querySelectorAll('.card.drag').forEach((c) => c.classList.remove('drag')); });
    el.addEventListener('dragover', (e) => { const l = e.target.closest('.lane'); if (!l || !dragId) return; e.preventDefault(); if (!l.classList.contains('over')) { clear(); l.classList.add('over'); } });
    el.addEventListener('drop', (e) => { const l = e.target.closest('.lane'); if (!l || !dragId) return; e.preventDefault(); const p = A.get.proyecto(dragId); dragId = null; if (p) cambiarEstado(p, l.dataset.lane); else clear(); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.card[data-go]')) e.target.click(); });
  }
  function cambiarEstado(p, estado) {
    if (p.estado === estado) { A.render(); return; }
    p.estado = estado; if (estado === 'Finalizado') p.avance = 1;
    const txt = `Proyecto ${p.nombre} pasó a ${estado}`;
    p.historial.push({ fecha: hoy(), t: txt });
    A.commit(txt, { tipo: 'proyecto', proyectoId: p.id, clienteId: p.clienteId }); A.toast(`${p.codigo} pasó a ${estado}`);
  }

  /* =====================================================================
     DETALLE
     ===================================================================== */
  function renderDetalle(root, id) {
    const p = A.get.proyecto(id);
    if (!p) { root.innerHTML = `<div class="v-proyectos"><h1 class="lt">Proyecto no encontrado</h1>${A.empty('folder', 'No existe este proyecto', 'Puede que se haya eliminado.')}<p style="text-align:center"><button class="btn" data-go="proyectos">Ver todos los proyectos</button></p></div>`; return; }
    const u = ui(), c = cliente(p), s = salud(p), pz = plazo(p), con = calc.proyConsumo(p), over = con > 1;
    const cam = calc.proyCambios(p), nCam = cambiosDe(p).filter((x) => x.estado === 'Aprobado').length, contr = calc.proyContratado(p), costo = calc.proyCosto(p), fact = calc.proyFacturado(p), cob = calc.proyCobrado(p), uti = calc.proyUtilidad(p);
    const pend = cambiosDe(p).filter(pendiente).length;
    const fig = (ic, col, l, v, d, cls, dcls) => `<div class="fin-c"><span class="l"><span class="ico" style="--lc:var(--f-${col})">${icon(ic)}</span>${l}</span><span class="v num ${cls || ''}">${v}</span><span class="d ${dcls || ''}">${d || '&nbsp;'}</span></div>`;
    const gdir = calc.proyGastos(p), debe = calc.proyDebe(p), total = Math.round(calc.proyTotal(p));
    const cbar = !solo() || !total ? '' : `<div class="cb-bar ${debe ? '' : 'ok'}"><div class="grow"><span class="k">${debe ? 'Te deben' : 'Pagado completo'}</span><span class="v num">${fmt.money(debe || cob)}</span><span class="s">${debe ? `Cobrado ${fmt.money(cob)} de ${fmt.money(total)}${p.iva ? ' con IVA' : ''}` : 'Ya no te deben nada de este proyecto'}</span><span class="bar"><i style="width:${Math.min(100, Math.round((cob / total) * 100))}%"></i></span></div>${debe ? `<button class="btn pri" data-act="cobro">${icon('dollar')}Registrar cobro</button>` : `<span class="okc">${icon('tick')}</span>`}</div>`; if (solo() && u.sec === 'equipo') u.sec = 'resumen';
    const secs = (solo() ? SECS_SOLO : SECS).map(([k, l]) => [k, k === 'cambios' && pend ? `${l} · ${pend}` : l]);
    const body = ({ resumen: sResumen, alcance: sAlcance, cambios: sCambios, entregables: sEntregables, tareas: sTareas, equipo: sEquipo, finanzas: sFinanzas, historial: sHistorial }[u.sec] || sResumen)(p);
    const row = (ic, col, l, v, cls) => `<div class="row has-lead">${lead(ic, col)}<span class="t">${l}</span><span class="v ${cls || ''}">${v}</span></div>`;
    root.innerHTML = `<div class="v-proyectos pd" style="--sc:${sc(p)}">
      <nav class="crumb only-d"><a data-go="proyectos" href="#proyectos">Proyectos</a>${icon('chev')}<span class="num">${esc(p.codigo)}</span></nav>
      <header class="pd-hero"><div class="pd-hl">
          <div class="pd-code"><span class="pd-ic">${icon(SERV_ICON[p.servicio] || 'folder')}</span><span><span class="num">${esc(p.codigo)}</span> · ${esc(p.servicio)}</span></div>
          <h1 class="lt">${esc(p.nombre)}</h1>
          <p class="pd-cli"><a data-go="clientes-${p.clienteId}" href="#clientes-${p.clienteId}">${esc(c.nombre)}</a>${c.contacto ? ` · ${esc(c.contacto)}` : ''}</p>
          ${p.enlace ? `<p class="pd-link"><a href="${esc(/^https?:\/\//i.test(p.enlace) ? p.enlace : 'https://' + p.enlace)}" target="_blank" rel="noopener">${icon('globe')}<span>Abrir el trabajo</span></a><button data-act="copy-link" aria-label="Copiar enlace">${icon('doc')}Copiar</button></p>` : `<p class="pd-link"><button data-act="edit">${icon('plus')}Agregar enlace del trabajo</button></p>`}
          <div class="pd-meta">${pillSel('data-estado', A.ESTADOS_PROY, p.estado, 'plain', 'Cambiar estado')}${A.pill('Prioridad ' + p.prioridad.toLowerCase(), 'plain')}<span class="pill pd-st ${s.tone}">${esc(s.k === 'cerrado' ? s.txt : 'Salud: ' + s.txt.toLowerCase())}</span></div>
        </div>
        <div class="pd-hr">${A.chart.ring(p.avance, { size: 96, stroke: 10, color: '#fff' })}<div><div class="t">${esc(pz.txt)}</div><div class="s">${fmt.date(p.inicio)} → ${fmt.date(p.entrega)}</div></div></div>
        <button class="pd-edit" data-act="edit">${icon('edit')}Editar</button></header>
      <div class="pd-grid">
        <aside class="pd-aside"><div class="group">
          <div class="row has-lead">${lead('person', 'blue')}<span class="t">Responsable</span><span class="v pd-who">${A.avatar(A.name.persona(p.responsableId), 'sm')}${esc(nombre1(p.responsableId))}</span></div>
          ${solo() ? '' : row('people', 'indigo', 'Equipo', equipoAv(p, 6))}
          ${row('calendar', 'green', 'Inicio', fmt.date(p.inicio, true))}
          ${row('flag', 'pink', 'Entrega', fmt.date(p.entrega, true), pz.tone === 'down' ? 'down' : '')}
          ${row('clock', 'orange', 'Duración', pl(A.days(p.inicio, p.entrega), 'día'))}
          ${solo() ? '' : row('gauge', 'purple', 'Costo consumido', fmt.pct(con), over ? 'down' : '')}
        </div></aside>
        <section class="fin" aria-label="Cifras del proyecto">
          ${solo() ? fig('doc', 'blue', 'Precio', fmt.money(contr), p.iva ? 'con IVA: ' + fmt.money(contr * 1.16) : cam ? 'incluye cambios' : 'lo que cobras')
            + fig('card', 'pink', 'Gastos', fmt.money(costo), gdir ? 'dominio, hosting y otros' : 'sin gastos todavía')
            + fig('chart', 'mint', 'Neto para ti', fmt.money(uti), 'precio − gastos', uti < 0 ? 'down' : '')
            + fig('dollar', 'green', 'Cobrado', fmt.money(cob), debe > 0 ? fmt.money(debe) + ' por cobrar' : cob ? 'pagado completo' : 'aún sin cobros')
          : `          ${fig('doc', 'blue', 'Presupuesto aprobado', fmt.money(p.presupuesto), p.iva ? 'con IVA: ' + fmt.money(contr * 1.16) : 'precio vendido')}
          ${fig('repeat', 'orange', 'Cambios aprobados', (cam ? '+' : '') + fmt.money(cam), nCam ? pl(nCam, 'cambio') : 'sin cambios')}
          ${fig('check', 'indigo', 'Contratado total', fmt.money(contr), 'presupuesto + cambios')}
          ${fig('card', 'pink', 'Costos reales', fmt.money(costo), over ? 'Sobrecosto de ' + fmt.money(costo - p.presupuestoCosto) : fmt.pct(con) + ' del presupuestado', over ? 'down' : '', over ? 'down b' : '')}
          ${fig('mail', 'teal', 'Facturado', fmt.money(fact), fmt.pct(contr ? fact / contr : 0) + ' del contratado')}
          ${fig('dollar', 'green', 'Cobrado', fmt.money(cob), fact - cob > 0 ? fmt.money(fact - cob) + ' por cobrar' : fact ? 'al corriente' : 'sin facturas emitidas')}
          ${fig('chart', 'mint', 'Neto para ti', fmt.money(uti), 'precio sin IVA − gastos', uti < 0 ? 'down' : '')}
          ${fig('gauge', 'purple', 'Margen de utilidad', fmt.pct(calc.proyMargen(p)), 'sobre lo contratado', uti < 0 ? 'down' : '')}`}
        </section>
        <div class="pd-main">${cbar}<div class="pd-seg">${A.seg('sec', secs, u.sec)}</div><div class="pd-sec s-${u.sec}">${body}</div></div>
      </div></div>`;
    wireDetalle(root.firstElementChild, p);
  }

  /* ---------- Resumen ---------- */
  function sSeguimiento(p) {
    const ts = tareasDe(p).slice().sort((a, b) => ((a.limite || '9') < (b.limite || '9') ? -1 : 1)), hechas = ts.filter((x) => x.estado === 'Hecha').length, sig = ts.find((x) => x.estado !== 'Hecha');
    if (!ts.length) return `<div class="sg-now"><div class="k">Seguimiento</div><div class="n">Este proyecto aún no tiene pasos</div><p>Con los pasos sugeridos la app te dice qué sigue y por qué: anticipo, contenido, armado, revisión y entrega.</p><button class="btn pri" data-act="pasos">${icon('plus')}Usar pasos sugeridos</button></div>`;
    const late = sig && calc.tareaAtrasada(sig), why = sig ? A.porquePaso(sig) : '';
    const now = sig ? `<div class="sg-now ${late ? 'late' : ''}"><div class="k">Ahora toca · paso ${ts.indexOf(sig) + 1} de ${ts.length}</div><div class="n">${esc(sig.nombre)}</div>${why ? `<p><b>Por qué:</b> ${esc(why)}</p>` : ''}<div class="f"><span class="${late ? 'down' : 'muted'}">${late ? 'Venció ' : 'Fecha límite: '}${fmt.rel(sig.limite)}</span><button class="btn pri" data-act="paso" data-id="${sig.id}">${icon('check')}Ya lo hice</button></div></div>`
      : `<div class="sg-now done"><div class="k">Seguimiento</div><div class="n">Todos los pasos están hechos</div><p>${p.estado === 'Finalizado' ? 'El proyecto está entregado y cerrado.' : 'Revisa en Dinero que ya esté cobrado y cambia el estado a Finalizado.'}</p></div>`;
    return `${now}<div class="sec cb-sec">Todos los pasos · ${hechas} de ${ts.length}${sig ? `<button class="btn more" data-act="cal">${icon('calendar')}Al calendario</button>` : ''}</div><div class="group sg-list">${ts.map((x, i) => { const ok = x.estado === 'Hecha'; return `<div class="row ${ok ? 'ok' : ''}"><button class="hit" data-act="paso" data-id="${x.id}" aria-label="${ok ? 'Marcar como pendiente' : 'Marcar como hecho'}" aria-pressed="${ok}"><span class="check ${ok ? 'on' : ''}"></span></button><a class="grow" data-go="tareas-${x.id}" href="#tareas-${x.id}"><div class="t">${i + 1}. ${esc(x.nombre)}</div><div class="s ${!ok && calc.tareaAtrasada(x) ? 'down' : ''}">${ok ? 'Hecho' : (calc.tareaAtrasada(x) ? 'Venció ' : 'Límite ') + fmt.rel(x.limite)}</div></a></div>`; }).join('')}</div>`;
  }
  function sResumen(p) {
    if (solo()) return sSeguimiento(p) + (p.riesgos.length ? `<div class="cap">Riesgos</div><div class="group">${p.riesgos.map((r) => `<div class="row has-lead">${lead('alert', 'orange')}<div class="grow t rs-t">${esc(r.t)}</div></div>`).join('')}</div>` : '');
    const s = salud(p), mot = motivos(p), t = hoy();
    const frase = s.k === 'cerrado' ? (p.estado === 'Finalizado' ? 'El proyecto se entregó y está cerrado.' : 'El proyecto se canceló.') : mot.length ? cap(mot.join('; ')) + '.' : (solo() ? 'Va en tiempo.' : 'Va en tiempo y dentro del costo presupuestado.');
    const hitos = p.alcance.hitos.filter((h) => !h.hecho).sort((a, b) => (a.fecha < b.fecha ? -1 : 1)).slice(0, 4);
    const abiertas = tareasDe(p).filter((x) => x.estado !== 'Hecha').sort((a, b) => (a.limite < b.limite ? -1 : 1)).slice(0, 5);
    return `<div class="rs-health ${s.tone}"><span class="lead ${s.tone}">${icon(s.k === 'bien' || s.k === 'cerrado' ? 'check' : 'alert')}</span><div><div class="h">${s.k === 'cerrado' ? esc(s.txt) : 'Salud: ' + esc(s.txt.toLowerCase())}</div><p>${esc(frase)}</p></div></div>
      <div class="cols c2 rs-cols">
        <div><div class="cap">${solo() ? 'Fechas importantes' : 'Próximos hitos'}</div>${hitos.length ? `<div class="group">${hitos.map((h) => { const v = h.fecha < t; return `<div class="row has-lead">${lead('flag', v ? 'red' : 'purple')}<div class="grow"><div class="t">${esc(h.t)}</div><div class="s ${v ? 'down' : ''}">${fmt.date(h.fecha)} · ${v ? 'vencido ' : ''}${fmt.rel(h.fecha)}</div></div></div>`; }).join('')}</div>` : (solo() ? '<p class="rs-none">Sin fechas comprometidas.</p>' : '<p class="rs-none">Todos los hitos están cumplidos o no hay fechas comprometidas.</p>')}</div>
        <div><div class="cap">${solo() ? 'Lo que sigue' : 'Tareas abiertas más urgentes'}</div>${abiertas.length ? `<div class="group">${abiertas.map((x) => { const late = calc.tareaAtrasada(x); return `<a class="row" data-go="tareas-${x.id}" href="#tareas-${x.id}">${A.avatar(A.name.persona(x.responsableId), 'sm')}<div class="grow"><div class="t clip">${esc(x.nombre)}</div><div class="s ${late ? 'down' : ''}">${esc(x.estado)} · ${late ? 'venció ' : 'límite '}${fmt.rel(x.limite)}</div></div>${icon('chev', 'chev')}</a>`; }).join('')}</div>` : '<p class="rs-none">No hay tareas abiertas.</p>'}</div>
        ${solo() && !p.riesgos.length && !p.dependencias.length ? '' : `<div><div class="cap">Riesgos</div>${p.riesgos.length ? `<div class="group">${p.riesgos.slice().sort((a, b) => PRIOS.indexOf(a.nivel) - PRIOS.indexOf(b.nivel)).map((r) => `<div class="row has-lead">${lead('alert', r.nivel === 'Alta' ? 'red' : r.nivel === 'Media' ? 'orange' : 'gray')}<div class="grow t rs-t">${esc(r.t)}</div>${A.pill(r.nivel)}</div>`).join('')}</div>` : '<p class="rs-none">Sin riesgos registrados.</p>'}</div>
        <div><div class="cap">Dependencias</div>${p.dependencias.length ? `<div class="group">${p.dependencias.map((d) => `<div class="row has-lead">${lead('link', 'teal')}<div class="grow t rs-t">${esc(d)}</div></div>`).join('')}</div>` : '<p class="rs-none">No depende de nada externo.</p>'}</div>`}
      </div>`;
  }

  /* ---------- Alcance ---------- */
  function sAlcance(p) {
    const a = p.alcance, r = a.revisiones, t = hoy(), extra = Math.max(0, r.usadas - r.incluidas);
    const li = (x, ic) => `<li>${icon(ic)}<span>${esc(x)}</span></li>`;
    const segs = Array.from({ length: Math.max(r.incluidas, r.usadas) }, (_, i) => `<i class="${i < r.usadas ? (i >= r.incluidas ? 'x' : 'on') : ''}"></i>`).join('');
    const revTxt = !r.incluidas && !r.usadas ? 'Este proyecto no incluye rondas de revisión.' : extra ? `${cap(pl(extra, 'revisión', 'revisiones'))} fuera de lo contratado. Cotízala${extra === 1 ? '' : 's'} como cambio antes de continuar.` : r.usadas === r.incluidas ? 'Se agotaron las revisiones incluidas. La siguiente se cotiza como cambio.' : `Queda${r.incluidas - r.usadas === 1 ? '' : 'n'} ${pl(r.incluidas - r.usadas, 'revisión', 'revisiones')} sin costo.`;
    return `<div class="al-sold"><div class="al-k">Qué se vendió</div><p>${esc(a.vendido || 'Sin descripción del alcance vendido.')}</p>
        <div class="al-facts"><div style="--lc:var(--sc)"><b class="num">${fmt.num(a.modulos)}</b><span>${esc(a.unidad)}</span></div><div style="--lc:var(--f-purple)"><b class="num">${a.funcionalidades.length}</b><span>${a.funcionalidades.length === 1 ? 'funcionalidad' : 'funcionalidades'}</span></div><div style="--lc:var(--f-orange)"><b class="num">${r.incluidas}</b><span>${r.incluidas === 1 ? 'revisión incluida' : 'revisiones incluidas'}</span></div><div style="--lc:var(--f-teal)"><b class="num">${p.entregables.length}</b><span>${p.entregables.length === 1 ? 'entregable' : 'entregables'}</span></div><span class="grow"></span><button class="btn" data-act="alcance">${icon('edit')}Editar alcance</button></div></div>
      <div class="cols c2 al-io">
        <div><div class="cap">Incluye</div>${a.incluye.length ? `<ul class="al-list si">${a.incluye.map((x) => li(x, 'tick')).join('')}</ul>` : '<p class="rs-none">Aún no se define lo incluido.</p>'}</div>
        <div><div class="cap">No incluye</div>${a.noIncluye.length ? `<ul class="al-list no">${a.noIncluye.map((x) => li(x, 'x')).join('')}</ul><p class="foot-note">Cualquier solicitud de esta lista entra como cambio con costo y tiempo.</p>` : '<p class="rs-none">No hay exclusiones escritas. Conviene dejarlas claras.</p>'}</div>
      </div>
      <div class="cap">Revisiones</div>
      <div class="panel flat rev ${extra ? 'over' : ''}"><div class="rev-h"><div><span class="rev-n num">${r.usadas}</span><span class="rev-of"> de ${r.incluidas} usadas</span></div>${extra ? A.pill('Excedidas', 'red') : r.incluidas && r.usadas === r.incluidas ? A.pill('Agotadas', 'orange') : ''}</div>
        ${segs ? `<div class="rev-m">${segs}</div>` : ''}<p>${esc(revTxt)}</p></div>
      <div class="cols c2">
        <div><div class="cap">Funcionalidades contratadas</div>${a.funcionalidades.length ? `<div class="group">${a.funcionalidades.map((x, i) => `<div class="row has-lead"><span class="lead soft al-num num" style="--lc:var(--f-purple)">${i + 1}</span><span class="t rs-t">${esc(x)}</span></div>`).join('')}</div>` : '<p class="rs-none">Sin funcionalidades específicas contratadas.</p>'}</div>
        <div><div class="cap">Entregables acordados</div>${p.entregables.length ? `<div class="group">${p.entregables.map((e) => `<div class="row has-lead">${lead('box', ENT_COLOR[e.estado] || 'gray')}<div class="grow"><div class="t rs-t">${esc(e.t)}</div><div class="s">${fmt.date(e.fecha)}</div></div>${A.pill(e.estado, TONO_ENT[e.estado])}</div>`).join('')}</div>` : '<p class="rs-none">Sin entregables acordados.</p>'}</div>
      </div>
      <div class="cap">Fechas comprometidas</div>
      ${a.hitos.length ? `<div class="group al-hitos">${a.hitos.map((h, i) => { const st = h.hecho ? 'hecho' : h.fecha < t ? 'vencido' : 'pendiente';
        return `<div class="row"><button class="hit" data-act="hito" data-i="${i}" aria-label="${h.hecho ? 'Marcar como pendiente' : 'Marcar como hecho'}" aria-pressed="${!!h.hecho}"><span class="check ${h.hecho ? 'on' : ''}"></span></button><div class="grow"><div class="t ${h.hecho ? 'muted' : ''}">${esc(h.t)}</div><div class="s ${st === 'vencido' ? 'down' : ''}">${fmt.date(h.fecha, true)}${h.hecho ? '' : ' · ' + fmt.rel(h.fecha)}</div></div>${A.pill(ST[st][0], ST[st][1])}</div>`; }).join('')}</div>` : '<p class="rs-none">Sin fechas comprometidas con el cliente.</p>'}`;
  }

  /* ---------- Cambios ---------- */
  function sCambios(p) {
    const cs = cambiosDe(p).slice().sort((a, b) => (pendiente(b) - pendiente(a)) || (a.fecha < b.fecha ? 1 : -1));
    const pen = cs.filter(pendiente), apr = cs.filter((c) => c.estado === 'Aprobado');
    const $apr = A.sum(apr, (c) => c.impactoCosto), $pen = A.sum(pen, (c) => c.impactoCosto), dApr = A.sum(apr, (c) => c.impactoDias), dPen = A.sum(pen, (c) => c.impactoDias), contr = calc.proyContratado(p);
    return `<div class="cb-sum">
        ${wid('orange', 'bell', 'Solicitudes pendientes', pen.length, pen.length ? 'esperan decisión' : 'nada por decidir')}
        ${wid('green', 'dollar', 'Aprobado', ($apr ? '+' : '') + fmt.money($apr), pl(apr.length, 'cambio') + ' al contrato')}
        ${wid('purple', 'clock', 'Por aprobar', fmt.money($pen), $pen ? 'aún no se puede facturar' : 'sin importe pendiente')}
        ${wid('teal', 'calendar', 'Impacto en tiempo', (dApr ? '+' : '') + pl(dApr, 'día'), dPen ? `y ${pl(dPen, 'día')} por aprobar` : dApr ? 'ya sumados a la entrega' : 'la entrega no se ha movido')}
      </div>
      <p class="cb-goal">${pen.length ? `Si se aprueba todo lo pendiente, el contratado pasa de ${fmt.money(contr)} a <b class="num">${fmt.money(contr + $pen)}</b> y la entrega se mueve al <b>${fmt.date(A.addDays(p.entrega, dPen), true)}</b>. ` : ''}Cada cambio se cotiza y se aprueba antes de hacerse, para que el proyecto no crezca sin control.</p>
      <div class="sec cb-sec">Solicitudes de cambio<button class="btn more" data-act="cambio-new">${icon('plus')}Nuevo cambio</button></div>
      ${cs.length ? `<div class="group cb-list"><div class="cb-h only-d"><span></span><span>Cambio</span><span class="right">Tiempo</span><span class="right">Importe</span><span>Estado</span><span></span></div>
        ${cs.map((c) => `<div class="cb-row ${pendiente(c) ? 'pen' : ''} ${c.estado === 'Rechazado' ? 'rej' : c.estado === 'Aprobado' ? 'apr' : ''}">
          ${lead(c.estado === 'Aprobado' ? 'check' : c.estado === 'Rechazado' ? 'x' : 'repeat', CAM_COLOR[c.estado] || 'gray')}<div class="cb-d"><div class="t">${esc(c.descripcion)}</div><div class="s">Solicitó ${esc(c.solicitante || '—')} · ${fmt.date(c.fecha)}${c.aprobacion ? ` · ${c.estado === 'Rechazado' ? 'rechazó' : 'aprobó'} ${esc(c.aprobacion)}` : ''}</div></div>
          <div class="cb-n num"><span class="only-m k">Tiempo</span>+${pl(c.impactoDias, 'día')}</div>
          <div class="cb-n num"><span class="only-m k">Importe</span>+${fmt.money(c.impactoCosto)}</div>
          <div class="cb-st">${A.pill(c.estado)}</div>
          <div class="cb-a">${pendiente(c) ? `<button class="btn danger" data-act="cambio-no" data-id="${c.id}">Rechazar</button><button class="btn pri" data-act="cambio-ok" data-id="${c.id}">Aprobar</button>` : ''}</div></div>`).join('')}</div>`
      : A.empty('repeat', 'Sin cambios solicitados', 'El proyecto sigue con el alcance original.')}`;
  }

  /* ---------- Entregables ---------- */
  function sEntregables(p) {
    const t = hoy(), ok = p.entregables.filter((e) => e.estado === 'Entregado' || e.estado === 'Aprobado').length;
    return `<div class="sec cb-sec">${ok} de ${pl(p.entregables.length, 'entregable')} ${ok === 1 ? 'entregado' : 'entregados'}<button class="btn more" data-act="ent-new">${icon('plus')}Agregar</button></div>
      ${p.entregables.length ? `${A.progress(p.entregables.length ? ok / p.entregables.length : 0, 'green')}<div class="group en-list">${p.entregables.map((e, i) => { const done = e.estado === 'Entregado' || e.estado === 'Aprobado', late = !done && e.fecha < t;
        return `<div class="row has-lead">${lead(done ? 'check' : e.estado === 'Bloqueado' ? 'alert' : 'box', late ? 'red' : ENT_COLOR[e.estado] || 'gray')}<div class="grow"><div class="t">${esc(e.t)}</div><div class="s ${late ? 'down' : ''}">${fmt.date(e.fecha, true)}${done ? '' : ' · ' + (late ? 'vencido ' : '') + fmt.rel(e.fecha)}</div></div>${pillSel(`data-ent="${i}"`, EST_ENT, e.estado, TONO_ENT[e.estado], 'Estado del entregable')}</div>`; }).join('')}</div>`
      : A.empty('box', 'Sin entregables', 'Agrega lo que se le va a entregar al cliente y cuándo.')}`;
  }

  /* ---------- Tareas ---------- */
  function sTareas(p) {
    const ts = tareasDe(p).slice().sort((a, b) => ((a.estado === 'Hecha') - (b.estado === 'Hecha')) || (a.limite < b.limite ? -1 : 1));
    if (!ts.length) return A.empty('check', 'Sin tareas', 'Este proyecto aún no tiene tareas.');
    const est = A.sum(ts, (x) => x.est), real = A.sum(ts, (x) => x.real), ab = ts.filter((x) => x.estado !== 'Hecha').length;
    return `<div class="tk-sum"><div><b class="num ${real > est ? 'down' : ''}">${fmt.hours(real)}</b><span>registradas de ${fmt.hours(est)} estimadas</span></div>${A.progress(est ? real / est : 0, real > est ? 'red' : '')}<p class="s">${pl(ab, 'tarea abierta', 'tareas abiertas')} de ${ts.length}${real > est ? ` · <span class="down">${fmt.hours(real - est)} por encima de lo estimado</span>` : ''}</p></div>
      <div class="table-wrap"><table class="t stack"><thead><tr><th>Tarea</th><th>Responsable</th><th>Estado</th><th>Límite</th><th class="n">Estimado</th><th class="n">Real</th></tr></thead><tbody>
      ${ts.map((x) => { const late = calc.tareaAtrasada(x);
        return `<tr data-go="tareas-${x.id}"><td><b class="${x.estado === 'Hecha' ? 'muted' : ''}">${esc(x.nombre)}</b></td>
          <td class="n only-m">${A.pill(x.estado)}</td><td class="sub only-m">${esc(nombre1(x.responsableId))} · <span class="${late ? 'down' : ''}">${fmt.rel(x.limite)}</span></td><td class="n only-m ${x.real > x.est ? 'down' : 'muted'}">${fmt.hours(x.real)} / ${fmt.hours(x.est)}</td>
          <td class="hide-m nowrap"><span class="pj-resp">${A.avatar(A.name.persona(x.responsableId), 'sm')}${esc(nombre1(x.responsableId))}</span></td><td class="hide-m">${A.pill(x.estado)}</td>
          <td class="hide-m num ${late ? 'down' : 'muted'}">${fmt.rel(x.limite)}</td><td class="hide-m n muted">${fmt.hours(x.est)}</td><td class="hide-m n ${x.real > x.est ? 'down' : ''}">${fmt.hours(x.real)}</td></tr>`; }).join('')}
      <tr class="tk-tot hide-m"><td class="hide-m"><b>Total</b></td><td class="hide-m"></td><td class="hide-m"></td><td class="hide-m"></td><td class="hide-m n"><b>${fmt.hours(est)}</b></td><td class="hide-m n ${real > est ? 'down' : ''}"><b>${fmt.hours(real)}</b></td></tr>
      </tbody></table></div>`;
  }

  /* ---------- Equipo ---------- */
  function personasDe(p) {
    const ts = tareasDe(p), ids = [...new Set([...(p.equipo || []), ...A.data.asignaciones.filter((a) => a.proyectoId === p.id).map((a) => a.personaId), ...ts.map((x) => x.responsableId)])].filter((id) => A.get.persona(id));
    return ids.map((id) => { const e = A.get.persona(id), h = A.sum(ts.filter((x) => x.responsableId === id), (x) => x.real);
      return { e, h, costo: h * (e.costoHora || 0), sem: A.sum(A.data.asignaciones.filter((a) => a.proyectoId === p.id && a.personaId === id), (a) => a.horasSemana) }; });
  }
  function sEquipo(p) {
    const ps = personasDe(p); if (!ps.length) return A.empty('people', 'Sin equipo asignado', 'Edita el proyecto para asignar un responsable.');
    const sem = A.sum(ps, (x) => x.sem), h = A.sum(ps, (x) => x.h);
    return `<div class="sec cb-sec">${pl(ps.length, 'persona')} · ${fmt.hours(sem)} por semana</div>
      <div class="table-wrap"><table class="t stack"><thead><tr><th>Integrante</th><th class="n">Asignado por semana</th><th class="n">Horas reales</th><th class="n">Costo</th></tr></thead><tbody>
      ${ps.map((x) => `<tr data-go="recursos-${x.e.id}"><td><span class="eq-p">${A.avatar(x.e.nombre)}<span><b>${esc(x.e.nombre)}</b>${x.e.id === p.responsableId ? ' <span class="pill plain">Responsable</span>' : ''}<span class="s">${esc(x.e.puesto)}</span></span></span></td>
        <td class="n only-m">${fmt.hours(x.h)}</td><td class="sub only-m eq-sub">${x.sem ? fmt.hours(x.sem) + ' por semana' : 'Sin horas asignadas'}</td>
        <td class="hide-m n ${x.sem ? '' : 'faint'}">${x.sem ? fmt.hours(x.sem) : '—'}</td><td class="hide-m n">${fmt.hours(x.h)}</td><td class="hide-m n muted">${fmt.money(x.costo)}</td></tr>`).join('')}
      <tr class="tk-tot hide-m"><td class="hide-m"><b>Total</b></td><td class="hide-m n"><b>${fmt.hours(sem)}</b></td><td class="hide-m n"><b>${fmt.hours(h)}</b></td><td class="hide-m n"><b>${fmt.money(calc.proyCostoPersonal(p))}</b></td></tr>
      </tbody></table></div><p class="foot-note">Las horas reales salen de las tareas registradas; el costo es horas por el costo por hora de cada persona.</p>`;
  }

  /* ---------- Finanzas ---------- */
  function sFinanzas(p) {
    const cp = calc.proyCostoPersonal(p), g = calc.proyGastos(p), costo = cp + g, pre = p.presupuestoCosto, max = Math.max(pre, costo, 1), over = costo > pre && pre > 0;
    const fs = A.data.facturas.filter((f) => f.proyectoId === p.id), pagos = A.data.pagos.filter((x) => A.get.factura(x.facturaId)?.proyectoId === p.id).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
    const gastos = A.data.gastos.filter((x) => x.proyectoId === p.id).sort((a, b) => (a.fecha < b.fecha ? 1 : -1)), per = personasDe(p).filter((x) => x.h > 0);
    const cobs = A.cobros().filter((x) => x.proyectoId === p.id).sort((a, b) => (a.fecha < b.fecha ? 1 : -1)), simple = solo() && !fs.length, debe = calc.proyDebe(p), cob = calc.proyCobrado(p);
    const cobrosH = `<div class="sec cb-sec">Cobros${debe ? `<button class="btn more" data-act="cobro">${icon('plus')}Registrar cobro</button>` : ''}</div>${cobs.length ? `<div class="group">${cobs.map((x) => `<div class="row has-lead">${lead('dollar', 'green')}<div class="grow"><div class="t">${esc(x.concepto)}</div><div class="s">${fmt.date(x.fecha, true)} · ${esc(x.metodo || '')}</div></div><span class="v up num">+${fmt.money(x.monto)}</span><button class="cb-del" data-act="cobro-del" data-id="${x.id}" aria-label="Quitar cobro">${icon('x')}</button></div>`).join('')}<div class="row"><span class="t grow"><b>${debe ? 'Falta por cobrar' : 'Pagado completo'}</b></span><span class="v num ${debe ? 'down' : 'up'}"><b>${fmt.money(debe || cob)}</b></span></div></div>` : `<p class="rs-none">Aún no registras cobros. Te deben ${fmt.money(debe)}.</p>`}`;
    const contr = calc.proyContratado(p), iva = p.iva ? contr * 0.16 : 0, ln = (l, v, cls) => `<div class="row"><span class="t grow">${l}</span><span class="v num ${cls || ''}">${v}</span></div>`;
    return `<div class="sec cb-sec">Neto del proyecto<button class="btn more" data-act="gasto-new">${icon('plus')}Agregar gasto</button></div>
      <div class="group">${ln('Precio del proyecto', fmt.money(contr))}${p.iva ? ln('IVA 16%', '+' + fmt.money(iva), 'muted') + ln('<b>Total a cobrar con IVA</b>', '<b>' + fmt.money(contr + iva) + '</b>') : ''}${gastos.length ? gastos.map((x) => ln('Gasto: ' + esc(x.concepto), '−' + fmt.money(x.monto), 'down')).join('') : ln('Gastos (dominio, hosting…)', fmt.money(0), 'muted')}${cp ? ln('Costo de personal', '−' + fmt.money(cp), 'down') : ''}${ln('<b>Neto para ti</b>', '<b>' + fmt.money(contr - costo) + '</b>', contr - costo < 0 ? 'down' : 'up')}</div>
      <p class="foot-note">${p.iva ? 'El IVA lo cobras y lo entregas al SAT, por eso no cuenta como ganancia tuya.' : 'Si vas a facturar este proyecto, toca Editar y elige "Con factura" para ver el total con IVA.'}</p>
      ${cobrosH}
      ${solo() && !pre ? '<!--' : ''}<div class="cap">Costo presupuestado contra real</div>
      <div class="panel flat fz-cost"><div class="fz-h"><div><span class="fz-v num ${over ? 'down' : ''}">${fmt.money(costo)}</span><span class="muted"> de ${fmt.money(pre)} presupuestados</span></div>${over ? A.pill('Sobrecosto de ' + fmt.money(costo - pre), 'red') : `<span class="muted num">${fmt.money(pre - costo)} disponibles</span>`}</div>
        <div class="fz-bar"><i class="a" style="width:${(cp / max) * 100}%"></i><i class="b" style="width:${(g / max) * 100}%"></i>${over ? `<s style="left:${(pre / max) * 100}%"></s><em style="left:${(pre / max) * 100}%"></em>` : ''}</div>
        <div class="fz-leg"><span><i class="a"></i>Personal <b class="num">${fmt.money(cp)}</b></span><span><i class="b"></i>Gastos directos <b class="num">${fmt.money(g)}</b></span>${over ? '<span><i class="m"></i>Límite presupuestado</span>' : ''}</div></div>${solo() && !pre ? '-->' : ''}
      ${simple ? '<!--' : ''}<div class="cap">Facturas</div>
      ${fs.length ? `<div class="table-wrap"><table class="t stack"><thead><tr><th>Folio</th><th>Concepto</th><th>Emitida</th><th>Vence</th><th class="n">Importe</th><th class="n">Saldo</th><th>Estado</th></tr></thead><tbody>
        ${fs.map((f) => { const st = calc.factEstado(f), saldo = calc.factSaldo(f);
          return `<tr><td class="hide-m num muted">${esc(f.folio)}</td><td><b>${esc(f.concepto)}</b></td><td class="n only-m">${fmt.money(f.monto)}</td><td class="sub only-m">${esc(f.folio)} · vence ${fmt.date(f.vence)}${saldo > 0 ? ' · saldo ' + fmt.money(saldo) : ''}</td><td class="n only-m">${A.pill(st)}</td>
            <td class="hide-m num muted">${fmt.date(f.emitida)}</td><td class="hide-m num ${st === 'Vencida' ? 'down' : 'muted'}">${fmt.date(f.vence)}</td><td class="hide-m n">${fmt.money(f.monto)}</td><td class="hide-m n ${saldo > 0 ? (st === 'Vencida' ? 'down' : '') : 'faint'}">${saldo > 0 ? fmt.money(saldo) : '—'}</td><td class="hide-m">${A.pill(st)}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="rs-none">Aún no se factura este proyecto.</p>'}${simple ? '-->' : ''}
      <div class="cols c2">
        <div ${simple ? 'hidden' : ''}><div class="cap">Pagos recibidos</div>${pagos.length ? `<div class="group">${pagos.map((x) => `<div class="row has-lead">${lead('dollar', 'green')}<div class="grow"><div class="t">${esc(A.get.factura(x.facturaId).folio)} · ${esc(x.metodo)}</div><div class="s">${fmt.date(x.fecha, true)}</div></div><span class="v up">${fmt.money(x.monto)}</span></div>`).join('')}</div>` : '<p class="rs-none">Sin pagos registrados.</p>'}</div>
        <div><div class="cap">${simple ? 'Gastos de este proyecto' : 'Gastos directos'}</div>${gastos.length ? `<div class="group">${gastos.map((x) => `<div class="row has-lead">${lead('card', 'orange')}<div class="grow"><div class="t rs-t">${esc(x.concepto)}</div><div class="s">${esc(x.categoria)} · ${fmt.date(x.fecha, true)}</div></div><span class="v">${fmt.money(x.monto)}</span></div>`).join('')}</div>` : '<p class="rs-none">Sin gastos directos.</p>'}</div>
      </div>
      ${solo() && !per.length ? '' : '<div class="cap">Costo de personal</div>'}
      ${solo() && !per.length ? '' : per.length ? `<div class="group">${per.map((x) => `<div class="row">${A.avatar(x.e.nombre)}<div class="grow"><div class="t">${esc(x.e.nombre)}</div><div class="s num">${fmt.hours(x.h)} × ${fmt.money(x.e.costoHora)} por hora</div></div><span class="v">${fmt.money(x.costo)}</span></div>`).join('')}<div class="row"><span class="t grow">Total de personal</span><span class="v fz-tot">${fmt.money(cp)}</span></div></div>` : '<p class="rs-none">Sin horas registradas.</p>'}`;
  }

  /* ---------- Historial ---------- */
  function sHistorial(p) {
    const seen = new Set(), items = [...p.historial.map((h) => ({ fecha: h.fecha, t: h.t })), ...A.data.actividad.filter((a) => a.proyectoId === p.id).map((a) => ({ fecha: a.fecha, t: a.texto, autor: a.autorId }))]
      .filter((x) => { const k = x.fecha + x.t; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
    if (!items.length) return A.empty('clock', 'Sin historial', 'Aquí aparecerán los cambios del proyecto.');
    return `<div class="panel flat"><div class="timeline">${items.map((x) => `<div class="tl"><div class="t">${esc(x.t)}</div><time>${fmt.date(x.fecha, true)}${Math.abs(A.days(hoy(), x.fecha)) > 45 ? '' : ' · ' + fmt.rel(x.fecha)}${x.autor ? ' · ' + esc(nombre1(x.autor)) : ''}</time></div>`).join('')}</div></div>`;
  }

  /* =====================================================================
     HOJAS
     ===================================================================== */
  const camposBase = () => [
    { name: 'nombre', label: 'Nombre', placeholder: 'Nombre del proyecto' },
    { name: 'clienteId', label: 'Cliente', type: 'select', options: A.data.clientes.map((c) => [c.id, c.nombre]) },
    { name: 'servicio', label: 'Tipo de servicio', type: 'select', options: A.SERVICIOS },
    { name: 'responsableId', label: 'Responsable', type: 'select', options: A.data.equipo.map((e) => [e.id, e.nombre]) },
    { name: 'enlace', label: 'Enlace del trabajo', placeholder: 'https://… la página o app que hiciste' }, '—',
    { name: 'inicio', label: 'Inicio', type: 'date' }, { name: 'entrega', label: 'Entrega', type: 'date' }, '—',
    { name: 'presupuesto', label: solo() ? 'Precio que cobras' : 'Presupuesto aprobado', type: 'money' }, { name: 'presupuestoCosto', label: solo() ? 'Gastos que esperas (opcional)' : 'Costo presupuestado', type: 'money' },
    { name: 'iva', label: 'Factura', type: 'select', options: [['', 'Sin factura (sin IVA)'], ['16', 'Con factura: precio + IVA 16%']] }, '—',
    { name: 'prioridad', label: 'Prioridad', type: 'select', options: PRIOS }, { name: 'estado', label: 'Estado', type: 'select', options: A.ESTADOS_PROY },
  ];
  function validar(v) {
    if (!v.nombre) { A.toast('Escribe el nombre del proyecto'); return false; }
    if (!v.inicio || !v.entrega) { A.toast('Indica las fechas de inicio y entrega'); return false; }
    if (v.entrega < v.inicio) { A.toast('La entrega no puede ser antes del inicio'); return false; }
    if (v.presupuesto < 0 || v.presupuestoCosto < 0) { A.toast('Los importes no pueden ser negativos'); return false; }
    return true;
  }
  function hojaNuevo() {
    A.sheet({ title: 'Nuevo proyecto', ok: 'Crear', html: A.form(camposBase(), { clienteId: A.data.clientes[0]?.id, servicio: A.SERVICIOS[0], responsableId: A.data.equipo[0]?.id, inicio: hoy(), entrega: A.addDays(hoy(), 45), prioridad: 'Media', estado: 'Planeación' }),
      onOk(el) {
        const v = A.readForm(el); if (!validar(v)) return false;
        const n = Math.max(2600, ...A.data.proyectos.map((p) => +(/^AM-(\d+)$/.exec(p.codigo) || [])[1] || 0)) + 1;
        const p = Object.assign(v, { id: A.id('p'), codigo: 'AM-' + n, equipo: [v.responsableId], avance: v.estado === 'Finalizado' ? 1 : 0,
          alcance: { vendido: '', incluye: [], noIncluye: [], modulos: 0, unidad: 'módulos', funcionalidades: [], revisiones: { incluidas: 2, usadas: 0 }, hitos: [] },
          entregables: [], riesgos: [], dependencias: [], historial: [{ fecha: hoy(), t: 'Proyecto creado' }] });
        A.data.proyectos.push(p); A.ui.proyectos.sec = 'resumen';
        A.commit(`Proyecto creado: ${p.nombre}`, { tipo: 'proyecto', proyectoId: p.id, clienteId: p.clienteId });
        A.toast(`${p.codigo} creado`); A.go('proyectos', p.id);
      } });
  }
  function hojaGasto(p) {
    A.sheet({ title: 'Agregar gasto', ok: 'Agregar', html: A.form([{ name: 'concepto', label: 'Concepto', placeholder: 'Dominio, hosting, licencia…' }, { name: 'monto', label: 'Monto', type: 'money' }, { name: 'fecha', label: 'Fecha', type: 'date' }], { fecha: hoy() }) + '<p class="foot-note">Se resta del precio para darte el neto de este proyecto.</p>',
      onOk(el) { const v = A.readForm(el); if (!v.concepto) { A.toast('Escribe el concepto'); return false; } if (!(v.monto > 0)) { A.toast('Escribe un monto mayor a cero'); return false; }
        A.data.gastos.push({ id: A.id('x'), concepto: v.concepto, categoria: 'Hosting', monto: v.monto, fecha: v.fecha || hoy(), proyectoId: p.id }); A.ui.proyectos.sec = 'finanzas';
        A.commit(`Gasto registrado: ${v.concepto} por ${fmt.money(v.monto)}`, { tipo: 'nota', proyectoId: p.id, clienteId: p.clienteId }); A.toast('Gasto restado del proyecto'); } });
  }
  function hojaEditar(p) {
    A.sheet({ title: 'Editar proyecto', ok: 'Guardar',
      html: A.form(camposBase(), p) + `<div class="form"><div class="group"><div class="frow v-proyectos-range"><label for="pj-av">Avance</label><input id="pj-av" type="range" name="avance" min="0" max="100" step="1" value="${Math.round(p.avance * 100)}"><output>${Math.round(p.avance * 100)}%</output></div></div></div>`,
      onOpen(el) { const r = el.querySelector('[name=avance]'); r.addEventListener('input', () => { r.nextElementSibling.textContent = r.value + '%'; }); },
      onOk(el) {
        const v = A.readForm(el); if (!validar(v)) return false;
        v.avance = Math.max(0, Math.min(100, +v.avance || 0)) / 100;
        const antes = p.estado, av = p.avance; Object.assign(p, v);
        if (!p.equipo.includes(p.responsableId)) p.equipo.unshift(p.responsableId);
        if (antes !== p.estado) p.historial.push({ fecha: hoy(), t: `Proyecto ${p.nombre} pasó a ${p.estado}` });
        if (av !== p.avance) p.historial.push({ fecha: hoy(), t: `Avance actualizado a ${fmt.pct(p.avance)}` });
        A.commit(`Proyecto actualizado: ${p.nombre}`, { tipo: 'proyecto', proyectoId: p.id, clienteId: p.clienteId }); A.toast('Proyecto guardado');
      } });
  }
  function hojaAlcance(p) {
    const a = p.alcance;
    A.sheet({ title: 'Editar alcance', ok: 'Guardar', wide: true,
      html: A.form([{ name: 'vendido', label: 'Qué se vendió', type: 'textarea', placeholder: 'Describe en una frase lo que compró el cliente' }, '—',
        { name: 'incluye', label: 'Incluye (una línea por elemento)', type: 'textarea' }, { name: 'noIncluye', label: 'No incluye (una línea por elemento)', type: 'textarea' }, '—',
        { name: 'modulos', label: 'Cantidad', type: 'number' }, { name: 'unidad', label: 'Unidad', placeholder: 'páginas, módulos…' },
        { name: 'incluidas', label: 'Revisiones incluidas', type: 'number' }, { name: 'usadas', label: 'Revisiones usadas', type: 'number' }, '—',
        { name: 'funcionalidades', label: 'Funcionalidades contratadas (una por línea)', type: 'textarea' },
        { name: 'hitos', label: 'Fechas comprometidas (una por línea: AAAA-MM-DD y el nombre)', type: 'textarea', placeholder: hoy() + ' Entrega final' }],
      { vendido: a.vendido, incluye: a.incluye.join('\n'), noIncluye: a.noIncluye.join('\n'), modulos: a.modulos, unidad: a.unidad, incluidas: a.revisiones.incluidas, usadas: a.revisiones.usadas, funcionalidades: a.funcionalidades.join('\n'), hitos: a.hitos.map((h) => h.fecha + ' ' + h.t).join('\n') }),
      onOk(el) {
        const v = A.readForm(el), hitos = [];
        for (const l of lineas(v.hitos)) { const m = /^(\d{4}-\d{2}-\d{2})\s+(.+)$/.exec(l); if (!m || isNaN(A.parse(m[1]))) { A.toast('Revisa las fechas: cada línea empieza con AAAA-MM-DD'); return false; } hitos.push({ t: m[2], fecha: m[1], hecho: !!a.hitos.find((h) => h.t === m[2])?.hecho }); }
        Object.assign(a, { vendido: v.vendido, incluye: lineas(v.incluye), noIncluye: lineas(v.noIncluye), modulos: Math.max(0, v.modulos), unidad: v.unidad || 'módulos', funcionalidades: lineas(v.funcionalidades), revisiones: { incluidas: Math.max(0, Math.round(v.incluidas)), usadas: Math.max(0, Math.round(v.usadas)) }, hitos: hitos.sort((x, y) => (x.fecha < y.fecha ? -1 : 1)) });
        p.historial.push({ fecha: hoy(), t: 'Alcance actualizado' });
        A.commit(`Alcance actualizado: ${p.nombre}`, { tipo: 'proyecto', proyectoId: p.id, clienteId: p.clienteId }); A.toast('Alcance guardado');
      } });
  }
  function hojaCambio(p) {
    A.sheet({ title: 'Nuevo cambio', ok: 'Registrar',
      html: A.form([{ name: 'descripcion', label: 'Qué se pide', type: 'textarea', placeholder: 'Describe el cambio solicitado' }, '—',
        { name: 'solicitante', label: 'Solicitante' }, { name: 'fecha', label: 'Fecha', type: 'date' }, '—',
        { name: 'impactoDias', label: 'Impacto en tiempo (días)', type: 'number' }, { name: 'impactoCosto', label: 'Impacto económico', type: 'money' }, '—',
        { name: 'estado', label: 'Estado', type: 'select', options: ['Solicitado', 'En revisión'] }], { solicitante: cliente(p).contacto, fecha: hoy(), estado: 'Solicitado' })
        + '<p class="foot-note">La aprobación se registra después, desde la lista de cambios.</p>',
      onOk(el) {
        const v = A.readForm(el); if (!v.descripcion) { A.toast('Describe el cambio'); return false; }
        if (v.impactoDias < 0 || v.impactoCosto < 0) { A.toast('Los impactos no pueden ser negativos'); return false; }
        A.data.cambios.push({ id: A.id('k'), proyectoId: p.id, descripcion: v.descripcion, fecha: v.fecha || hoy(), solicitante: v.solicitante, impactoDias: Math.round(v.impactoDias), impactoCosto: v.impactoCosto, estado: v.estado, aprobacion: '' });
        A.commit(`Nueva solicitud de cambio: ${v.descripcion}`, { tipo: 'cambio', proyectoId: p.id, clienteId: p.clienteId }); A.toast('Cambio registrado');
      } });
  }
  function aprobarCambio(p, c) {
    const contr = calc.proyContratado(p), nueva = A.addDays(p.entrega, c.impactoDias), quien = cliente(p).contacto || cliente(p).nombre;
    A.sheet({ title: 'Aprobar cambio', ok: 'Aprobar',
      html: `<div class="v-proyectos-ok"><div class="widget w-green"><span class="l">${icon('check')}Cambio por aprobar</span><span class="q">${esc(c.descripcion)}</span><span class="d">+${fmt.money(c.impactoCosto)} · +${pl(c.impactoDias, 'día')}</span></div><div class="group">
        <div class="row"><span class="t">Contratado total</span><span class="v">${fmt.money(contr)} → <b>${fmt.money(contr + c.impactoCosto)}</b></span></div>
        <div class="row"><span class="t">Entrega</span><span class="v">${fmt.date(p.entrega)} → <b>${fmt.date(nueva)}</b></span></div>
        <div class="row"><span class="t">Aprueba</span><span class="v">${esc(quien)}</span></div></div>
        <p class="foot-note">Al aprobar, el importe se suma al contrato y la fecha de entrega se recorre ${pl(c.impactoDias, 'día')}.</p></div>`,
      onOk() {
        c.estado = 'Aprobado'; c.aprobacion = quien; p.entrega = nueva;
        const txt = `Cambio aprobado: ${c.descripcion} (+${fmt.money(c.impactoCosto)}, +${pl(c.impactoDias, 'día')})`;
        p.historial.push({ fecha: hoy(), t: txt });
        A.commit(txt, { tipo: 'cambio', proyectoId: p.id, clienteId: p.clienteId }); A.toast('Cambio aprobado y sumado al contrato');
      } });
  }
  function rechazarCambio(p, c) {
    c.estado = 'Rechazado'; c.aprobacion = cliente(p).contacto || cliente(p).nombre;
    const txt = `Cambio rechazado: ${c.descripcion}`; p.historial.push({ fecha: hoy(), t: txt });
    A.commit(txt, { tipo: 'cambio', proyectoId: p.id, clienteId: p.clienteId }); A.toast('Cambio rechazado');
  }
  function hojaEntregable(p) {
    A.sheet({ title: 'Nuevo entregable', ok: 'Agregar',
      html: A.form([{ name: 't', label: 'Entregable', placeholder: 'Qué se entrega' }, { name: 'fecha', label: 'Fecha', type: 'date' }, { name: 'estado', label: 'Estado', type: 'select', options: EST_ENT }], { fecha: p.entrega > hoy() ? p.entrega : hoy(), estado: 'Pendiente' }),
      onOk(el) {
        const v = A.readForm(el); if (!v.t) { A.toast('Escribe el nombre del entregable'); return false; } if (!v.fecha) { A.toast('Indica la fecha'); return false; }
        p.entregables.push(v); p.entregables.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
        A.commit(`Entregable agregado: ${v.t}`, { tipo: 'proyecto', proyectoId: p.id, clienteId: p.clienteId }); A.toast('Entregable agregado');
      } });
  }

  function wireDetalle(el, p) {
    const u = ui(), meta = { tipo: 'proyecto', proyectoId: p.id, clienteId: p.clienteId };
    el.addEventListener('click', (e) => {
      const sg = e.target.closest('[data-seg] button'); if (sg) { u[sg.parentNode.dataset.seg] = sg.dataset.v; A.render(); return; }
      const act = e.target.closest('[data-act]'); if (!act) return;
      const k = act.dataset.act, c = act.dataset.id && A.data.cambios.find((x) => x.id === act.dataset.id);
      if (k === 'edit') hojaEditar(p); else if (k === 'alcance') hojaAlcance(p); else if (k === 'cambio-new') hojaCambio(p); else if (k === 'ent-new') hojaEntregable(p); else if (k === 'gasto-new') hojaGasto(p);
      else if (k === 'pasos') { A.crearPasos(p); A.commit('Se agregaron los pasos sugeridos', meta); }
      else if (k === 'paso') { const t = A.data.tareas.find((x) => x.id === act.dataset.id); if (t) A.pasoHecho(t); }
      else if (k === 'cobro') A.cobrar(p);
      else if (k === 'cobro-del') { const cs = A.cobros(), i = cs.findIndex((x) => x.id === act.dataset.id); if (i < 0 || !window.confirm('¿Quitar este cobro de ' + fmt.money(cs[i].monto) + '?')) return; cs.splice(i, 1); A.commit('Se quitó un cobro', meta); A.toast('Cobro quitado'); }
      else if (k === 'cal') A.calendario(A.pendientes().filter((e) => A.data.tareas.some((t) => t.id === e.id && t.proyectoId === p.id) || e.id === 'cobro-' + p.id), 'am-os-' + p.codigo);
      else if (k === 'copy-link') navigator.clipboard.writeText(/^https?:\/\//i.test(p.enlace) ? p.enlace : 'https://' + p.enlace).then(() => A.toast('Enlace copiado'), () => A.toast('No se pudo copiar'));
      else if (k === 'cambio-ok' && c) aprobarCambio(p, c); else if (k === 'cambio-no' && c) rechazarCambio(p, c);
      else if (k === 'hito') { const h = p.alcance.hitos[+act.dataset.i]; if (!h) return; h.hecho = !h.hecho; A.commit(h.hecho ? `Hito cumplido: ${h.t}` : '', meta); }
    });
    el.addEventListener('change', (e) => {
      if (e.target.matches('[data-estado]')) cambiarEstado(p, e.target.value);
      else if (e.target.matches('[data-ent]')) { const x = p.entregables[+e.target.dataset.ent]; if (!x) return; x.estado = e.target.value; A.commit(`Entregable «${x.t}» pasó a ${x.estado}`, meta); }
    });
  }

  A.view('proyectos', { title: 'Proyectos', icon: 'folder',
    render(root, param) { if (param) renderDetalle(root, param); else renderIndex(root); },
    add() { hojaNuevo(); },
  });
})();
