/* Tareas — inspirada en Recordatorios: listas inteligentes, lista agrupada, tablero y detalle editable. */
(function () {
  const ME = 'e1';
  const RECUR = { Semanal: 7, Mensual: 30 };
  const isMac = () => matchMedia('(min-width:900px)').matches;
  const pl = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
  const X = { bubble: '<path d="M5 6.500A2.500 2.500 0 0 1 7.500 4h9A2.500 2.500 0 0 1 19 6.500v6a2.500 2.500 0 0 1-2.500 2.500H12l-4 3.500V15h-.5A2.500 2.500 0 0 1 5 12.500z"/>' };
  const ic = (n) => (X[n] ? `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${X[n]}</svg>` : A.icon(n));
  const opts = (list, v) => list.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${A.esc(ov)}" ${String(ov) === String(v ?? '') ? 'selected' : ''}>${A.esc(ol)}</option>`; }).join('');
  const meta = (t) => { const p = A.get.proyecto(t.proyectoId); return { tipo: 'tarea', proyectoId: t.proyectoId || '', clienteId: p ? p.clienteId : '' }; };
  const esperando = (t) => (t.dependeDe || []).map(A.get.tarea).filter((d) => d && d.estado !== 'Hecha');

  /* ---------- listas inteligentes ---------- */
  const SMART = [
    ['hoy', 'Hoy', (t, h) => t.limite === h, 'calendar', 'blue'],
    ['atrasadas', 'Atrasadas', (t) => A.calc.tareaAtrasada(t), 'alert', 'red'],
    ['semana', 'Esta semana', (t, h) => t.limite && t.limite >= h && t.limite <= A.addDays(h, 7), 'clock', 'orange'],
    ['mias', 'Mías', (t) => t.responsableId === ME, 'person', 'green'],
    ['bloqueadas', 'Bloqueadas', (t) => t.estado === 'Bloqueada', 'shield', 'purple'],
    ['todas', 'Todas', () => true, 'list', 'gray'],
  ];
  const ESTADO_COLOR = { Pendiente: 'var(--f-gray)', 'En curso': 'var(--f-blue)', Bloqueada: 'var(--f-red)', Hecha: 'var(--f-green)' };
  const FECHA_COLOR = { Atrasadas: 'var(--f-red)', Hoy: 'var(--f-blue)', 'Esta semana': 'var(--f-orange)', 'Después': 'var(--f-indigo)', 'Sin fecha': 'var(--f-gray)', Hechas: 'var(--f-green)' };
  const PRIO_COLOR = { Alta: 'var(--f-red)', Media: 'var(--f-orange)', Baja: 'var(--f-blue)' };
  const colorDe = (t) => { const p = A.get.proyecto(t.proyectoId); return (p && A.SERV_COLOR[p.servicio]) || 'var(--f-gray)'; };
  const abiertas = () => A.data.tareas.filter((t) => t.estado !== 'Hecha');
  function avisos() {
    const h = A.today(), ab = abiertas(), out = [];
    ab.filter((t) => t.limite === h).forEach((t) => out.push({ t, k: 'hoy', f: h, icon: 'calendar', s: 'Vence hoy' }));
    ab.filter((t) => t.recordatorio && t.recordatorio <= A.addDays(h, 7)).forEach((t) => out.push({ t, k: 'rec', f: t.recordatorio, icon: 'bell', s: t.recordatorio < h ? 'Recordatorio de ' + A.fmt.rel(t.recordatorio) : 'Recordatorio ' + A.fmt.rel(t.recordatorio) }));
    return out.sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : 0));
  }

  /* ---------- cambios de estado ---------- */
  function setEstado(t, estado) {
    if (t.estado === estado) return;
    const antes = t.estado; t.estado = estado;
    if (estado !== 'Hecha') { A.commit(); return; }
    let extra = '';
    if (RECUR[t.recurrente]) {
      const n = RECUR[t.recurrente], mv = (d) => (d ? A.addDays(d, n) : '');
      const sig = Object.assign({}, t, { id: A.id('t'), estado: 'Pendiente', real: 0, inicio: mv(t.inicio), limite: mv(t.limite), recordatorio: mv(t.recordatorio), subtareas: t.subtareas.map((s) => ({ t: s.t, hecha: false })), comentarios: [], archivos: [], dependeDe: [] });
      A.data.tareas.push(sig); t.recurrente = '';
      extra = sig.limite ? 'Siguiente ocurrencia creada para el ' + A.fmt.date(sig.limite) : 'Siguiente ocurrencia creada';
    }
    A.commit('Tarea completada: ' + t.nombre, meta(t));
    A.toast(extra || (antes === 'Hecha' ? '' : 'Tarea completada'));
  }
  const toggle = (t) => setEstado(t, t.estado === 'Hecha' ? 'Pendiente' : 'Hecha');

  /* ---------- renglón y tarjeta ---------- */
  const prio = (t) => (t.prioridad === 'Alta' ? '<b class="pr a" title="Prioridad alta">!!</b>' : t.prioridad === 'Media' ? '<b class="pr" title="Prioridad media">!</b>' : '');
  function marks(t) {
    const m = [], w = esperando(t);
    if (t.estado === 'Bloqueada') m.push(`<span class="mk down">${A.icon('alert')}Bloqueada</span>`);
    if (w.length) m.push(`<span class="mk warn" title="Depende de tareas sin terminar">${A.icon('link')}Espera ${w.length}</span>`);
    if (t.subtareas.length) m.push(`<span class="mk" title="Subtareas">${A.icon('list')}${t.subtareas.filter((s) => s.hecha).length}/${t.subtareas.length}</span>`);
    if (t.comentarios.length) m.push(`<span class="mk" title="Comentarios">${ic('bubble')}${t.comentarios.length}</span>`);
    if (t.recurrente) m.push(`<span class="mk" title="Se repite: ${A.esc(t.recurrente.toLowerCase())}">${A.icon('repeat')}</span>`);
    if (t.recordatorio) m.push(`<span class="mk" title="Recordatorio: ${A.esc(A.fmt.date(t.recordatorio))}">${A.icon('bell')}</span>`);
    return m.join('');
  }
  function row(t, grupo) {
    const done = t.estado === 'Hecha', late = A.calc.tareaAtrasada(t), per = A.name.persona(t.responsableId);
    const ctx = grupo === 'proyecto' ? (t.estado === 'En curso' ? 'En curso' : '') : (t.proyectoId ? A.name.proyecto(t.proyectoId) : 'Sin proyecto');
    const fecha = t.limite ? A.fmt.rel(t.limite) : '';
    const m = marks(t);
    return `<div class="tr ${done ? 'done' : ''}" data-go="tareas-${t.id}" ${grupo === 'proyecto' ? '' : `style="--gc:${colorDe(t)}"`}>
      <button class="tk" data-check="${t.id}" aria-label="${done ? 'Marcar como pendiente' : 'Marcar como hecha'}: ${A.esc(t.nombre)}"><span class="check ${done ? 'on' : ''}"></span></button>
      <div class="tb"><div class="tn">${prio(t)}<span>${A.esc(t.nombre)}</span></div>
        <div class="tm">${fecha ? `<span class="only-m ${late ? 'down' : ''}">${A.esc(fecha)}</span>` : ''}${ctx ? `<span class="clip">${grupo !== 'proyecto' ? '<i class="dot" style="--lc:var(--gc)"></i>' : ''}${A.esc(ctx)}</span>` : ''}${m}</div></div>
      <span class="td num only-d ${late ? 'down' : ''}">${A.esc(fecha)}</span>
      ${grupo === 'responsable' || A.esencial() ? '' : A.avatar(per, 'sm')}
    </div>`;
  }
  function card(t) {
    const late = A.calc.tareaAtrasada(t);
    return `<div class="card ${t.estado === 'Hecha' ? 'done' : ''}" draggable="true" data-id="${t.id}" data-go="tareas-${t.id}" tabindex="0" style="--gc:${colorDe(t)}">
      <div class="t">${prio(t)}${A.esc(t.nombre)}</div><div class="s clip"><i class="dot" style="--lc:var(--gc)"></i>${A.esc(t.proyectoId ? A.name.proyecto(t.proyectoId) : 'Sin proyecto')}</div>
      <div class="f"><span class="num ${late ? 'down' : ''}">${A.esc(t.limite ? A.fmt.rel(t.limite) : 'Sin fecha')}</span><span class="tm">${marks(t).replace(/<span class="mk down">.*?<\/span>/, '')}</span><span class="grow"></span>${A.avatar(A.name.persona(t.responsableId), 'sm')}</div>
    </div>`;
  }

  /* ---------- agrupación ---------- */
  function grupos(list, por) {
    const h = A.today(); let orden, key, titulo = (k) => k, go = () => '', nota = () => '', col = (k) => FECHA_COLOR[k];
    if (por === 'responsable') { orden = A.data.equipo.map((e) => e.id).concat(''); key = (t) => (A.get.persona(t.responsableId) ? t.responsableId : ''); titulo = (k) => (k ? A.name.persona(k) : 'Sin asignar'); nota = (k) => (k ? A.get.persona(k).puesto : ''); col = (k) => A.palette[Math.max(0, A.data.equipo.findIndex((e) => e.id === k)) % 7]; }
    else if (por === 'fecha') { orden = ['Atrasadas', 'Hoy', 'Esta semana', 'Después', 'Sin fecha', 'Hechas']; key = (t) => (t.estado === 'Hecha' ? 'Hechas' : !t.limite ? 'Sin fecha' : t.limite < h ? 'Atrasadas' : t.limite === h ? 'Hoy' : t.limite <= A.addDays(h, 7) ? 'Esta semana' : 'Después'); }
    else if (por === 'prioridad') { orden = ['Alta', 'Media', 'Baja']; key = (t) => (orden.includes(t.prioridad) ? t.prioridad : 'Baja'); titulo = (k) => 'Prioridad ' + k.toLowerCase(); col = (k) => PRIO_COLOR[k]; }
    else { orden = A.data.proyectos.map((p) => p.id).concat(''); key = (t) => (A.get.proyecto(t.proyectoId) ? t.proyectoId : ''); titulo = (k) => (k ? A.name.proyecto(k) : 'Sin proyecto'); go = (k) => (k ? 'proyectos-' + k : ''); nota = (k) => (k ? A.name.cliente(A.get.proyecto(k).clienteId) : 'Tareas internas'); col = (k) => (k && A.SERV_COLOR[A.get.proyecto(k).servicio]) || 'var(--f-gray)'; }
    const ord = (a, b) => (a.estado === 'Hecha') - (b.estado === 'Hecha') || (a.limite || '9') .localeCompare(b.limite || '9');
    return orden.map((k) => ({ k, col: col(k), titulo: titulo(k), go: go(k), nota: nota(k), items: list.filter((t) => key(t) === k).sort(ord) })).filter((g) => g.items.length);
  }

  /* ---------- índice ---------- */
  function index(root) {
    const u = A.ui.tareas, h = A.today(), ab = abiertas(), S = A.esencial(), SM = S ? SMART.filter((x) => !['mias', 'bloqueadas'].includes(x[0])) : SMART;
    if (S) { u.vista = 'lista'; u.grupo = 'proyecto'; u.q = ''; if (!SM.some((x) => x[0] === u.filtro)) u.filtro = 'todas'; }
    const cnt = Object.fromEntries(SMART.map(([k, , f]) => [k, ab.filter((t) => f(t, h)).length]));
    const av = avisos(), nRec = av.filter((a) => a.k === 'rec').length;
    const frase = [cnt.atrasadas ? pl(cnt.atrasadas, 'tarea atrasada', 'tareas atrasadas') : '', cnt.hoy ? pl(cnt.hoy, 'vence hoy', 'vencen hoy') : '', nRec ? pl(nRec, 'recordatorio', 'recordatorios') + ' esta semana' : ''].filter(Boolean).join(' · ') || 'Todo al corriente. Nada vence hoy.';
    const f = SMART.find((s) => s[0] === u.filtro) || SMART[5], q = u.q.trim().toLowerCase();
    const base = A.data.tareas.filter((t) => f[2](t, h) && (!q || (t.nombre + ' ' + A.name.proyecto(t.proyectoId) + ' ' + A.name.persona(t.responsableId)).toLowerCase().includes(q)));
    const nHechas = base.filter((t) => t.estado === 'Hecha').length;
    let body;
    if (u.vista === 'tablero') {
      body = `<div class="board">${A.ESTADOS_TAREA.map((e) => { let it = base.filter((t) => t.estado === e).sort((a, b) => (a.limite || '9').localeCompare(b.limite || '9')); const tot = it.length; if (e === 'Hecha') { it.reverse(); if (!u.hechas) it = it.slice(0, 4); }
        return `<div class="lane" data-estado="${e}" style="--gc:${ESTADO_COLOR[e]}"><div class="lane-h"><i class="dot" style="--lc:var(--gc)"></i><b>${A.esc(e)}</b> <span class="c">${tot}</span><span class="sum">${A.fmt.hours(A.sum(base.filter((t) => t.estado === e), (t) => (e === 'Hecha' ? t.real : Math.max(0, t.est - t.real))))} ${e === 'Hecha' ? 'registradas' : 'por hacer'}</span></div>${it.map(card).join('') || '<p class="lane-e">Sin tareas</p>'}${tot > it.length ? `<button class="btn plain small" data-hechas>Ver las ${tot}</button>` : ''}</div>`; }).join('')}</div><p class="foot-note only-d">Arrastra una tarjeta a otro carril para cambiar su estado.</p><p class="foot-note only-m">Abre una tarea para cambiar su estado.</p>`;
    } else {
      const list = u.hechas ? base : base.filter((t) => t.estado !== 'Hecha');
      const gs = grupos(list, u.grupo);
      body = gs.length ? gs.map((g) => `<section class="tg" style="--gc:${g.col}"><h3 class="gh">${g.go ? `<a data-go="${g.go}">${A.esc(g.titulo)}</a>` : `<span>${A.esc(g.titulo)}</span>`}<span class="c num">${g.items.length}</span>${g.nota ? `<span class="n clip">${A.esc(g.nota)}</span>` : ''}</h3><div class="group">${g.items.map((t) => row(t, u.grupo)).join('')}</div></section>`).join('')
        : `<div class="group">${q ? A.empty('search', 'Sin resultados', 'Ninguna tarea coincide con “' + u.q.trim() + '”.') : nHechas ? A.empty('check', 'Todo hecho', pl(nHechas, 'tarea hecha', 'tareas hechas') + ' en esta lista. Activa “Mostrar hechas” para verlas.') : A.empty('check', 'Nada por aquí', S && !A.data.tareas.length ? 'Las tareas salen solas de los pasos de cada proyecto. También puedes agregar una con el botón +.' : 'No hay tareas en ' + f[1].toLowerCase() + '.')}</div>`;
    }
    const aside = `<aside class="av"><div class="cap">Avisos</div>${av.length ? `<div class="group">${av.map((a) => `<div class="row has-lead" data-go="tareas-${a.t.id}"><span class="lead ${a.k === 'rec' ? (a.f < h ? 'red' : 'orange') : ''}">${A.icon(a.icon)}</span><div class="grow"><div class="t clip">${A.esc(a.t.nombre)}</div><div class="s">${A.esc(a.s)} · ${A.esc(A.name.persona(a.t.responsableId).split(' ')[0])}</div></div></div>`).join('')}</div>` : `<div class="group">${A.empty('bell', 'Sin avisos', 'Nada vence hoy ni hay recordatorios esta semana.')}</div>`}<p class="foot-note">Se calculan con las fechas de tus tareas. Este prototipo no envía notificaciones.</p></aside>`;
    root.innerHTML = `<div class="v-tareas"><h1 class="lt">Tareas</h1><p class="lt-sub">${A.esc(frase)}</p>
      <div class="smart ${S ? 's4' : ''}">${SM.map(([k, l, , i, c]) => `<button class="smc ${u.filtro === k ? 'on' : ''}" style="--lc:var(--f-${c})" data-filtro="${k}" aria-pressed="${u.filtro === k}"><span class="ic">${A.icon(i)}</span><span class="v num">${cnt[k]}</span><span class="l">${l}</span></button>`).join('')}</div>
      ${S ? `<div class="tools"><button class="chip ${u.hechas ? 'on' : ''}" data-hechas aria-pressed="${u.hechas}">Mostrar hechas</button><span class="grow"></span>${ab.some((t) => t.limite) ? `<button class="btn more" data-cal>${A.icon('bell')}Recordármelo</button>` : ''}</div>` : `<div class="tools">${A.seg('vista', [['lista', 'Lista'], ['tablero', 'Tablero']], u.vista)}
        ${u.vista === 'lista' ? `<label class="gsel"><span class="only-d muted small">Agrupar por</span><select class="field" data-grupo aria-label="Agrupar por">${opts([['proyecto', 'Proyecto'], ['responsable', 'Responsable'], ['fecha', 'Fecha'], ['prioridad', 'Prioridad']], u.grupo)}</select></label>` : ''}
        <span class="grow only-d"></span><button class="chip ${u.hechas ? 'on' : ''}" data-hechas aria-pressed="${u.hechas}">Mostrar hechas</button>
        <input class="field q" type="search" placeholder="Buscar tarea, proyecto o persona" value="${A.esc(u.q)}" aria-label="Buscar tareas"></div>`}
      ${u.vista === 'tablero' || S ? body : `<div class="lay"><div class="main">${body}</div>${aside}</div>`}</div>`;
    const el = root.firstElementChild;
    if (u._focus && el.querySelector('.q')) { const i = el.querySelector('.q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); u._focus = 0; }
    el.addEventListener('input', (e) => { if (e.target.matches('.q')) { u.q = e.target.value; u._focus = 1; A.render(); } });
    el.addEventListener('change', (e) => { if (e.target.matches('[data-grupo]')) { u.grupo = e.target.value; A.render(); } });
    el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-check]'), s = e.target.closest('[data-seg] button'), k = e.target.closest('[data-filtro]');
      if (c) { e.stopPropagation(); if (c.dataset.busy) return; c.dataset.busy = 1; const t = A.get.tarea(c.dataset.check); c.firstElementChild.classList.toggle('on'); c.closest('.tr').classList.toggle('done'); setTimeout(() => toggle(t), 420); }
      else if (s) { u.vista = s.dataset.v; A.render(); }
      else if (k) { u.filtro = k.dataset.filtro; A.render(); }
      else if (e.target.closest('[data-hechas]')) { u.hechas = !u.hechas; A.render(); }
      else if (e.target.closest('[data-cal]')) A.calendario(A.pendientes().filter((x) => A.data.tareas.some((t) => t.id === x.id)), 'am-os-tareas');
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.card')) A.go('tareas', e.target.dataset.id); });
    // arrastrar y soltar (Mac)
    let drag = null;
    el.addEventListener('dragstart', (e) => { const c = e.target.closest('.card'); if (!c) return; drag = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', drag); requestAnimationFrame(() => c.classList.add('drag')); });
    el.addEventListener('dragend', () => { drag = null; el.querySelectorAll('.drag,.over').forEach((x) => x.classList.remove('drag', 'over')); });
    el.addEventListener('dragover', (e) => { const l = e.target.closest('.lane'); if (!l || !drag) return; e.preventDefault(); el.querySelectorAll('.lane.over').forEach((x) => x !== l && x.classList.remove('over')); l.classList.add('over'); });
    el.addEventListener('drop', (e) => { const l = e.target.closest('.lane'); if (!l || !drag) return; e.preventDefault(); const t = A.get.tarea(drag); drag = null; if (t) { if (t.estado === l.dataset.estado) A.render(); else setEstado(t, l.dataset.estado); } });
  }

  /* ---------- detalle ---------- */
  function detailHtml(t, page) {
    const u = A.ui.tareas, p = A.get.proyecto(t.proyectoId), done = t.estado === 'Hecha', late = A.calc.tareaAtrasada(t);
    const deps = (t.dependeDe || []).map(A.get.tarea).filter(Boolean), pend = deps.filter((d) => d.estado !== 'Hecha');
    const sd = t.subtareas.filter((s) => s.hecha).length, over = t.est > 0 && t.real > t.est;
    const cand = A.data.tareas.filter((x) => x.id !== t.id && !t.dependeDe.includes(x.id) && !(x.dependeDe || []).includes(t.id) && (x.estado !== 'Hecha' || x.proyectoId === t.proyectoId)).sort((a, b) => (b.proyectoId === t.proyectoId) - (a.proyectoId === t.proyectoId));
    const fr = (l, ctl, i, c) => `<div class="frow"><span class="lead" style="--lc:${c}">${A.icon(i)}</span><label>${l}</label>${ctl}</div>`;
    return `${page ? '<div class="v-tareas">' : ''}<div class="v-tareas-d ${page ? 'page' : ''}" style="--gc:${colorDe(t)}">
      ${page ? `<h1 class="lt vh">${A.esc(t.nombre)}</h1>` : ''}
      <div class="hd"><button class="tk" data-check aria-label="${done ? 'Marcar como pendiente' : 'Marcar como hecha'}"><span class="check ${done ? 'on' : ''}"></span></button>
        <div class="grow"><textarea class="name" data-f="nombre" rows="1" aria-label="Nombre de la tarea">${A.esc(t.nombre)}</textarea>
        <div class="st">${A.pill(t.estado)}${late ? `<span class="down small">Venció ${A.esc(A.fmt.rel(t.limite))}</span>` : t.limite && !done ? `<span class="muted small">Vence ${A.esc(A.fmt.rel(t.limite))}</span>` : ''}${p ? `<a class="small" data-go="proyectos-${p.id}">${A.esc(p.nombre)}</a>` : ''}</div></div></div>
      ${pend.length && !done ? `<div class="note warn">${A.icon('alert')}<span>Depende de ${pl(pend.length, 'tarea que no está hecha', 'tareas que no están hechas')}: ${pend.map((d) => A.esc(d.nombre)).join(', ')}.</span></div>` : ''}
      <div class="group"><div class="frow block"><label>Descripción</label><textarea data-f="descripcion" placeholder="Agrega contexto, criterios de aceptación o enlaces">${A.esc(t.descripcion)}</textarea></div></div>
      <div class="group">
        ${fr('Estado', `<select data-f="estado">${opts(A.ESTADOS_TAREA, t.estado)}</select>`, 'check', ESTADO_COLOR[t.estado])}
        ${fr('Responsable', `<select data-f="responsableId">${opts(A.data.equipo.map((e) => [e.id, e.nombre]), t.responsableId)}</select>`, 'person', 'var(--f-cyan)')}
        ${fr('Proyecto', `<select data-f="proyectoId">${opts([['', 'Sin proyecto']].concat(A.data.proyectos.map((x) => [x.id, x.nombre])), t.proyectoId)}</select>`, 'folder', 'var(--gc)')}
        ${fr('Prioridad', `<select data-f="prioridad">${opts(['Alta', 'Media', 'Baja'], t.prioridad)}</select>`, 'flag', PRIO_COLOR[t.prioridad] || 'var(--f-gray)')}
        ${fr('Fecha de inicio', `<input type="date" data-f="inicio" value="${A.esc(t.inicio)}">`, 'calendar', 'var(--f-green)')}
        ${fr('Fecha límite', `<input type="date" data-f="limite" value="${A.esc(t.limite)}" class="${late ? 'down' : ''}">`, 'calendar', 'var(--f-red)')}
      </div>
      <div class="cap pro">Tiempo</div>
      <div class="group pro">
        ${fr('Tiempo estimado', `<input type="number" min="0" step="any" inputmode="decimal" data-f="est" value="${t.est || 0}" aria-label="Horas estimadas"><span class="unit">h</span>`, 'gauge', 'var(--f-purple)')}
        <div class="frow"><span class="lead" style="--lc:var(--f-teal)">${A.icon('clock')}</span><label>Tiempo real</label><span class="grow right num ${over ? 'warn' : ''}">${A.fmt.hours(t.real)}</span>${u.log ? '' : '<button class="btn" data-log>+ Registrar tiempo</button>'}</div>
        ${u.log ? `<div class="frow log"><label>Horas trabajadas</label><input type="number" min="0" step="any" inputmode="decimal" data-loginput placeholder="0" aria-label="Horas a registrar"><span class="unit">h</span><button class="btn plain" data-logx>Cancelar</button><button class="btn pri" data-logok>Registrar</button></div>` : ''}
        ${t.est > 0 ? `<div class="frow bar">${A.progress(t.real / t.est, over ? 'orange' : '')}<span class="small ${over ? 'warn' : 'muted'} num">${over ? A.fmt.hours(t.real - t.est) + ' sobre lo estimado' : A.fmt.pct(t.real / t.est) + ' del estimado'}</span></div>` : ''}
      </div>
      ${p ? `<p class="foot-note pro">Las horas registradas se suman al costo de ${A.esc(p.nombre)}: ${A.fmt.money(A.calc.proyCostoPersonal(p))} de personal hasta hoy.</p>` : ''}
      <div class="cap">Subtareas${t.subtareas.length ? ` · ${sd} de ${t.subtareas.length}` : ''}</div>
      <div class="group">${t.subtareas.length ? `<div class="frow bar solo">${A.progress(sd / t.subtareas.length, sd === t.subtareas.length ? 'green' : '')}</div>` : ''}
        ${t.subtareas.map((s, i) => `<div class="frow sub ${s.hecha ? 'done' : ''}"><button class="tk" data-sub="${i}" aria-label="${s.hecha ? 'Desmarcar' : 'Marcar'}: ${A.esc(s.t)}"><span class="check ${s.hecha ? 'on' : ''}"></span></button><span class="grow">${A.esc(s.t)}</span><button class="xb" data-subx="${i}" aria-label="Quitar subtarea">${A.icon('x')}</button></div>`).join('')}
        <div class="frow add"><span class="plus">${A.icon('plus')}</span><input data-addsub placeholder="Agregar subtarea" aria-label="Agregar subtarea" enterkeyhint="done"></div></div>
      <div class="cap pro">Depende de</div>
      <div class="group pro">${deps.map((d) => `<div class="frow dep"><a class="grow clip" data-go="tareas-${d.id}">${A.esc(d.nombre)}</a>${A.pill(d.estado)}<button class="xb" data-depx="${d.id}" aria-label="Quitar dependencia">${A.icon('x')}</button></div>`).join('')}
        ${cand.length ? `<div class="frow add"><span class="plus">${A.icon('plus')}</span><select data-adddep aria-label="Agregar dependencia"><option value="">Agregar una tarea de la que depende</option>${cand.map((x) => `<option value="${x.id}">${A.esc(x.nombre)}${x.proyectoId && x.proyectoId !== t.proyectoId ? ' — ' + A.esc(A.name.proyecto(x.proyectoId)) : ''}</option>`).join('')}</select></div>` : ''}</div>
      <div class="cap">Recordatorio y repetición</div>
      <div class="group">
        ${fr('Recordatorio', `<input type="date" data-f="recordatorio" value="${A.esc(t.recordatorio)}">`, 'bell', 'var(--f-orange)')}
        ${fr('Repetir', `<select data-f="recurrente">${opts([['', 'No'], 'Semanal', 'Mensual'], t.recurrente)}</select>`, 'repeat', 'var(--f-indigo)')}
      </div>
      <p class="foot-note pro">El recordatorio aparece en Avisos ese día; no se envían notificaciones. ${t.recurrente ? 'Al marcarla como hecha se crea la siguiente ocurrencia ' + (t.recurrente === 'Semanal' ? '7' : '30') + ' días después.' : ''}</p>
      ${t.archivos && t.archivos.length ? `<div class="cap">Archivos</div><div class="group">${t.archivos.map((a) => `<div class="row has-lead"><span class="lead" style="--lc:var(--f-brown)">${A.icon('paperclip')}</span><span class="t">${A.esc(typeof a === 'string' ? a : a.nombre || a.t)}</span></div>`).join('')}</div>` : ''}
      <div class="cap pro">Comentarios</div>
      <div class="group cm pro">${t.comentarios.map((c) => `<div class="c">${A.avatar(A.name.persona(c.autorId), 'sm')}<div class="grow"><div class="small"><b>${A.esc(A.name.persona(c.autorId))}</b> <span class="faint">${A.esc(A.fmt.rel(c.fecha))}</span></div><div>${A.esc(c.texto)}</div></div></div>`).join('')}
        <div class="frow add">${A.avatar(A.name.persona(ME), 'sm')}<input data-addcom placeholder="Escribe un comentario" aria-label="Escribe un comentario" enterkeyhint="send"><button class="send" data-sendcom aria-label="Agregar comentario">${A.icon('send')}</button></div></div>
      <div class="group del">${u.del ? `<div class="frow"><span class="grow">¿Eliminar esta tarea?</span><button class="btn plain" data-delx>Cancelar</button><button class="btn danger" data-delok>Eliminar</button></div>` : '<button class="row" data-del><span class="t down">Eliminar tarea</span></button>'}</div>
    </div>${page ? '</div>' : ''}`;
  }
  function mount(box, id) {
    const t = A.get.tarea(id), u = A.ui.tareas; if (!t) return;
    const y = box.scrollTop; box.innerHTML = detailHtml(t, box.id === 'view'); box.scrollTop = y;
    const el = box.firstElementChild, name = el.querySelector('.name');
    const fit = () => { name.style.height = 'auto'; name.style.height = name.scrollHeight + 'px'; }; fit(); name.addEventListener('input', fit);
    if (u._f) { const i = el.querySelector(u._f); if (i) i.focus(); u._f = ''; }
    const save = (txt) => A.commit(txt || '', txt ? meta(t) : undefined);
    const addSub = (i) => { const v = i.value.trim(); if (!v) return; i.value = ''; t.subtareas.push({ t: v, hecha: false }); u._f = '[data-addsub]'; save(); };
    const addCom = () => { const i = el.querySelector('[data-addcom]'), v = i.value.trim(); if (!v) return i.focus(); t.comentarios.push({ autorId: ME, fecha: A.today(), texto: v }); u._f = '[data-addcom]'; save('Comentario en “' + t.nombre + '”'); };
    const logOk = () => { const h = Number(el.querySelector('[data-loginput]').value); if (!(h > 0)) return A.toast('Escribe las horas trabajadas'); t.real = Math.round((t.real + h) * 10) / 10; u.log = 0; save('Se registraron ' + A.fmt.hours(h) + ' en “' + t.nombre + '”'); A.toast(A.fmt.hours(h) + ' registradas'); };
    el.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      if (e.target.matches('.name')) { e.preventDefault(); e.target.blur(); }
      else if (e.target.matches('[data-addsub]')) addSub(e.target);
      else if (e.target.matches('[data-addcom]')) addCom();
      else if (e.target.matches('[data-loginput]')) logOk();
    });
    el.addEventListener('change', (e) => {
      const f = e.target.dataset.f, v = e.target.value;
      if (e.target.matches('[data-adddep]')) { if (v) { t.dependeDe.push(v); save(); } return; }
      if (e.target.matches('[data-addsub]')) return addSub(e.target);
      if (!f) return;
      if (f === 'estado') return setEstado(t, v);
      if (f === 'nombre') { if (!v.trim()) { e.target.value = t.nombre; return; } t.nombre = v.trim().replace(/\s+/g, ' '); }
      else if (f === 'est') t.est = Math.max(0, Number(v) || 0);
      else t[f] = f === 'descripcion' ? v.trim() : v;
      save();
    });
    el.addEventListener('click', (e) => {
      const b = (s) => e.target.closest(s); let x;
      if (b('[data-go]')) { if (!b('[data-go^="tareas-"]')) closeSheet(); return; }
      if (b('[data-check]')) { const c = b('[data-check]'); if (c.dataset.busy) return; c.dataset.busy = 1; c.firstElementChild.classList.toggle('on'); setTimeout(() => toggle(t), 320); }
      else if ((x = b('[data-sub]'))) { const s = t.subtareas[+x.dataset.sub]; s.hecha = !s.hecha; save(); }
      else if ((x = b('[data-subx]'))) { t.subtareas.splice(+x.dataset.subx, 1); save(); }
      else if ((x = b('[data-depx]'))) { t.dependeDe = t.dependeDe.filter((d) => d !== x.dataset.depx); save(); }
      else if (b('[data-sendcom]')) addCom();
      else if (b('[data-log]')) { u.log = 1; u._f = '[data-loginput]'; A.render(); }
      else if (b('[data-logx]')) { u.log = 0; A.render(); }
      else if (b('[data-logok]')) logOk();
      else if (b('[data-del]')) { u.del = 1; A.render(); }
      else if (b('[data-delx]')) { u.del = 0; A.render(); }
      else if (b('[data-delok]')) { u.del = 0; A.data.tareas = A.data.tareas.filter((x) => x !== t); A.data.tareas.forEach((x) => { x.dependeDe = (x.dependeDe || []).filter((d) => d !== t.id); }); closeSheet(); A.persist(); A.go('tareas'); A.toast('Tarea eliminada'); }
    });
  }
  let open = null; // hoja de detalle abierta en Mac: { id, el, scrim }
  function closeSheet() { if (open) { const s = open.scrim; open = null; s.remove(); } }
  function showSheet(id) {
    if (open && open.id === id && document.body.contains(open.scrim)) return mount(open.el, id);
    closeSheet(); A.ui.tareas.log = A.ui.tareas.del = 0;
    A.sheet({ title: 'Tarea', wide: true, html: '', onOpen(el) {
      const scrim = el.closest('.scrim'); open = { id, el, scrim }; mount(el, id);
      const mo = new MutationObserver(() => { if (document.body.contains(scrim)) return; mo.disconnect(); if (open && open.scrim === scrim) { open = null; const r = A.route(); if (r.name === 'tareas' && r.param === id) A.go('tareas'); } });
      mo.observe(document.body, { childList: true });
      setTimeout(() => { if (scrim.contains(document.activeElement)) document.activeElement.blur(); });
    } });
  }
  window.addEventListener('hashchange', () => { if (A.route().name !== 'tareas') closeSheet(); });

  let lastParam = null;
  A.view('tareas', { title: 'Tareas', icon: 'check',
    render(root, param) {
      const u = A.ui.tareas, t = param && A.get.tarea(param);
      if (param !== lastParam) { u.log = u.del = 0; lastParam = param; }
      if (param && !t) { root.innerHTML = `<div class="v-tareas"><h1 class="lt">Tareas</h1><div class="group">${A.empty('check', 'No encontramos esa tarea', 'Puede que se haya eliminado.')}</div><p style="margin-top:16px"><button class="btn" data-go="tareas">Ver todas las tareas</button></p></div>`; closeSheet(); return; }
      if (t && !isMac()) { closeSheet(); root.innerHTML = ''; return mount(root, param); }
      index(root);
      if (t) showSheet(param); else closeSheet();
    },
    add() {
      const h = A.today(), S = A.esencial();
      A.sheet({ title: 'Nueva tarea', ok: 'Agregar', html: A.form(S ? [{ name: 'nombre', label: 'Qué hay que hacer', placeholder: 'Mandar fotos al cliente' }, { name: 'proyectoId', label: 'Proyecto', type: 'select', options: [['', 'Sin proyecto']].concat(A.data.proyectos.filter(A.calc.proyActivo).map((p) => [p.id, p.nombre])) }, { name: 'limite', label: 'Para cuándo', type: 'date' }, { name: 'descripcion', label: 'Nota', type: 'textarea', placeholder: 'Opcional' }] : [
        { name: 'nombre', label: 'Nombre', placeholder: 'Qué hay que hacer' }, { name: 'proyectoId', label: 'Proyecto', type: 'select', options: [['', 'Sin proyecto']].concat(A.data.proyectos.filter(A.calc.proyActivo).map((p) => [p.id, p.nombre])) },
        { name: 'responsableId', label: 'Responsable', type: 'select', options: A.data.equipo.map((e) => [e.id, e.nombre]) }, { name: 'prioridad', label: 'Prioridad', type: 'select', options: ['Alta', 'Media', 'Baja'] }, '—',
        { name: 'inicio', label: 'Fecha de inicio', type: 'date' }, { name: 'limite', label: 'Fecha límite', type: 'date' }, { name: 'est', label: 'Tiempo estimado (h)', type: 'number', placeholder: '0' }, '—',
        { name: 'recurrente', label: 'Repetir', type: 'select', options: [['', 'No'], 'Semanal', 'Mensual'] }, { name: 'recordatorio', label: 'Recordatorio', type: 'date' }, '—',
        { name: 'descripcion', label: 'Descripción', type: 'textarea', placeholder: 'Contexto o criterios de aceptación' },
      ], { responsableId: ME, prioridad: 'Media', inicio: h, limite: S ? h : '' }),
        onOk(el) {
          const v = A.readForm(el); if (!v.nombre) { A.toast('Escribe el nombre de la tarea'); el.querySelector('[name=nombre]').focus(); return false; }
          if (v.limite && v.inicio && v.limite < v.inicio) { A.toast('La fecha límite es anterior al inicio'); return false; }
          const t = Object.assign({ id: A.id('t'), estado: 'Pendiente', real: 0, dependeDe: [], subtareas: [], comentarios: [], archivos: [], responsableId: ME, prioridad: 'Media', inicio: h, recurrente: '', recordatorio: '' }, v, { est: Math.max(0, v.est || 0) });
          A.data.tareas.push(t); A.commit('Nueva tarea: ' + t.nombre, meta(t)); A.toast('Tarea agregada');
        } });
    },
  });
  Object.assign(A.ui.tareas, Object.assign({ vista: 'lista', grupo: 'proyecto', filtro: 'todas', q: '', hechas: false }, A.ui.tareas));
})();
