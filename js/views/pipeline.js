/* Pipeline comercial — tablero Kanban con arrastre, lista ordenable y detalle de oportunidad. */
(function () {
  'use strict';
  const E = (s) => A.esc(s), $ = (n, c) => A.fmt.money(n, c);
  const PROB = [0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 1, 0]; // probabilidad sugerida por etapa, en el orden de A.ETAPAS
  const today = () => A.today();
  const due = (f) => (!f ? '' : f < today() ? 'down' : f === today() ? 'warn' : '');
  const first = (n) => String(n).split(' ')[0];
  const dash = '<span class="faint">—</span>';
  const FIELDS = () => [
    { name: 'titulo', label: 'Título', placeholder: 'Obligatorio' },
    { name: 'clienteId', label: 'Cliente', type: 'select', options: A.data.clientes.map((c) => [c.id, c.nombre]) },
    { name: 'servicio', label: 'Servicio solicitado', type: 'select', options: A.SERVICIOS }, '—',
    { name: 'valor', label: 'Valor estimado', type: 'money' }, { name: 'probPct', label: 'Probabilidad %', type: 'number' },
    { name: 'cierre', label: 'Cierre estimado', type: 'date' }, '—',
    { name: 'responsableId', label: 'Responsable', type: 'select', options: A.data.equipo.map((e) => [e.id, e.nombre]) },
    { name: 'etapa', label: 'Etapa', type: 'select', options: A.ETAPAS }, '—',
    { name: 'proxTexto', label: 'Próxima actividad', placeholder: 'Llamar, enviar propuesta…' }, { name: 'proxFecha', label: 'Fecha de la actividad', type: 'date' }, '—',
    { name: 'notas', label: 'Notas', type: 'textarea' },
  ];
  const toForm = (o) => Object.assign({}, o, { probPct: Math.round(o.prob * 100), proxTexto: o.proxima ? o.proxima.texto : '', proxFecha: o.proxima ? o.proxima.fecha : '' });
  function fromForm(v, o) {
    Object.assign(o, { titulo: v.titulo, clienteId: v.clienteId, servicio: v.servicio, valor: Math.max(0, v.valor), prob: Math.max(0, Math.min(100, v.probPct)) / 100, cierre: v.cierre, responsableId: v.responsableId, etapa: v.etapa, proxima: { texto: v.proxTexto, fecha: v.proxFecha }, notas: v.notas });
    return o;
  }
  // Mover de etapa: ajusta la probabilidad sugerida y deja rastro en la actividad del cliente.
  function move(o, etapa) {
    if (!o || o.etapa === etapa || !A.ETAPAS.includes(etapa)) return;
    o.etapa = etapa; o.prob = PROB[A.ETAPAS.indexOf(etapa)];
    if (!A.calc.opAbierta(o)) o.cierre = today();
    A.commit(`Oportunidad ${o.titulo} movida a ${etapa}`, { tipo: 'nota', clienteId: o.clienteId });
    A.toast(`Movida a ${etapa} · ${A.fmt.pct(o.prob)}`);
  }
  const EC = (e) => A.ETAPA_COLOR[A.ETAPAS.indexOf(e)] || 'var(--f-gray)', SC = (s) => A.SERV_COLOR[s] || 'var(--f-gray)';
  const probColor = (p) => (p >= 0.7 ? 'var(--f-green)' : p >= 0.4 ? 'var(--f-orange)' : 'var(--f-cyan)');
  const ring = (p, size, label) => A.chart.ring(p, { size: size || 20, stroke: size > 40 ? 6 : 3, label: label || '', color: probColor(p) });
  const wg = (cls, icon, l, v, d) => `<div class="widget ${cls}"><div class="l">${A.icon(icon)}${E(l)}</div><div class="v">${v}</div><div class="d">${d || '&nbsp;'}</div></div>`;
  const DOC_COLOR = { Propuesta: 'pink', 'Cotización': 'orange' };

  /* ---------- tablero ---------- */
  function card(o) {
    const open = A.calc.opAbierta(o), px = o.proxima && o.proxima.texto ? o.proxima : null;
    return `<a class="card ${open ? '' : 'closed'}" draggable="true" href="#pipeline-${o.id}" data-go="pipeline-${o.id}" data-id="${o.id}">
      <div class="sv"><i class="dot" style="--lc:${SC(o.servicio)}"></i>${E(o.servicio)}</div>
      <div class="t">${E(o.titulo)}</div><div class="s clip">${E(A.name.cliente(o.clienteId))}</div>
      <div class="m"><b class="num">${$(o.valor)}</b>${open ? `<span class="p num" title="Probabilidad de cierre">${ring(o.prob)}${A.fmt.pct(o.prob)}</span>` : ''}</div>
      ${open ? `<div class="nx ${px ? due(px.fecha) : 'faint'}">${A.icon(px ? 'clock' : 'alert')}<span class="clip">${px ? E(px.texto) : 'Sin próxima actividad'}</span>${px && px.fecha ? `<span class="when">${E(A.fmt.rel(px.fecha))}</span>` : ''}</div>` : ''}
      <div class="f">${A.avatar(A.name.persona(o.responsableId), 'sm')}<span class="clip">${E(first(A.name.persona(o.responsableId)))}</span><span class="grow"></span><span class="${open ? due(o.cierre) === 'down' ? 'down' : '' : ''}">${open ? 'Cierre ' + E(A.fmt.rel(o.cierre)) : (o.etapa === 'Ganado' ? 'Ganada ' : 'Perdida ') + E(A.fmt.date(o.cierre))}</span></div></a>`;
  }
  function board() {
    return `<div class="board">${A.ETAPAS.map((e) => { const os = A.data.oportunidades.filter((o) => o.etapa === e).sort((a, b) => b.valor - a.valor);
      return `<section class="lane ${e === 'Ganado' || e === 'Perdido' ? 'end' : ''}" data-etapa="${E(e)}" aria-label="${E(e)}" style="--ec:${EC(e)}"><div class="lane-h"><i class="dot" style="--lc:${EC(e)}"></i><span>${E(e)}</span><span class="c">${os.length}</span><span class="sum">${os.length ? $(A.sum(os, (o) => o.valor), true) : ''}</span></div>${os.map(card).join('') || '<div class="hole">Suelta aquí</div>'}</section>`; }).join('')}</div>`;
  }

  /* ---------- lista ---------- */
  function list() {
    const u = A.ui.pipeline, f = u.filtro || 'abiertas', k = u.sort || 'cierre', dir = u.dir || 1;
    let os = A.data.oportunidades.filter((o) => (f === 'todas' ? true : f === 'abiertas' ? A.calc.opAbierta(o) : f === 'ganadas' ? o.etapa === 'Ganado' : o.etapa === 'Perdido'));
    const val = { titulo: (o) => o.titulo.toLowerCase(), cliente: (o) => A.name.cliente(o.clienteId).toLowerCase(), etapa: (o) => A.ETAPAS.indexOf(o.etapa), valor: (o) => o.valor, prob: (o) => o.prob, pond: (o) => o.valor * o.prob, cierre: (o) => o.cierre || '9', resp: (o) => A.name.persona(o.responsableId), prox: (o) => (o.proxima && o.proxima.fecha) || '9' }[k];
    os = os.slice().sort((a, b) => { const x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
    const th = (key, l, cls) => `<th data-sort="${key}" class="${cls || ''} ${k === key ? 'sorted' : ''}">${l}${k === key ? `<span class="ar">${dir > 0 ? '↑' : '↓'}</span>` : ''}</th>`;
    const n = (fn) => A.data.oportunidades.filter(fn).length;
    const chips = `<div class="chips scroll">${[['abiertas', 'Abiertas', n(A.calc.opAbierta)], ['ganadas', 'Ganadas', n((o) => o.etapa === 'Ganado')], ['perdidas', 'Perdidas', n((o) => o.etapa === 'Perdido')], ['todas', 'Todas', A.data.oportunidades.length]].map(([v, l, c]) => `<button class="chip all ${f === v ? 'on' : ''}" data-filtro="${v}">${l} <i>${c}</i></button>`).join('')}</div>`;
    if (!os.length) return chips + `<div class="group">${A.empty('funnel', 'Sin oportunidades', 'No hay oportunidades en este grupo.')}</div>`;
    return chips + `<div class="table-wrap"><table class="t stack"><thead><tr>${th('titulo', 'Oportunidad')}${th('cliente', 'Cliente')}${th('etapa', 'Etapa')}${th('valor', 'Valor', 'n')}${th('prob', 'Prob.', 'n')}${th('pond', 'Ponderado', 'n')}${th('cierre', 'Cierre', 'n')}${th('resp', 'Resp.')}${th('prox', 'Próxima actividad')}</tr></thead><tbody>${os.map((o) => { const px = o.proxima && o.proxima.texto ? o.proxima : null, open = A.calc.opAbierta(o), rn = A.name.persona(o.responsableId);
      return `<tr data-go="pipeline-${o.id}"><td class="ti"><b>${E(o.titulo)}</b><div class="small muted only-d sv"><i class="dot" style="--lc:${SC(o.servicio)}"></i>${E(o.servicio)}</div></td><td class="sub cl">${E(A.name.cliente(o.clienteId))}<span class="only-m"> · ${E(o.etapa)}${open ? ' · ' + A.fmt.pct(o.prob) : ''}</span></td>
        <td class="hide-m"><span class="pill dotc" style="--pd:${EC(o.etapa)}">${E(o.etapa)}</span></td><td class="n val">${$(o.valor)}</td><td class="n hide-m">${A.fmt.pct(o.prob)}</td><td class="n hide-m">${$(o.valor * o.prob)}</td>
        <td class="n hide-m ${open ? due(o.cierre) : 'muted'}">${E(open ? A.fmt.rel(o.cierre) : A.fmt.date(o.cierre))}</td><td class="hide-m">${A.avatar(rn, 'sm')}</td>
        <td class="hide-m px" title="${px ? E(px.texto) : ''}">${px ? `<span class="clip">${E(px.texto)}</span><span class="small ${due(px.fecha) || 'faint'}">${E(A.fmt.rel(px.fecha))}</span>` : dash}</td></tr>`; }).join('')}</tbody>
      <tfoot><tr><td class="ti"><b>${os.length} ${os.length === 1 ? 'oportunidad' : 'oportunidades'}</b></td><td class="sub only-m">Ponderado ${$(A.sum(os, (o) => o.valor * o.prob))}</td><td class="hide-m" colspan="2"></td><td class="n val"><b>${$(A.sum(os, (o) => o.valor))}</b></td><td class="n hide-m"></td><td class="n hide-m"><b>${$(A.sum(os, (o) => o.valor * o.prob))}</b></td><td class="hide-m" colspan="3"></td></tr></tfoot></table></div>`;
  }

  /* ---------- índice ---------- */
  function index(root) {
    const u = A.ui.pipeline, D = A.data, open = D.oportunidades.filter(A.calc.opAbierta), ym = A.ym(today());
    const total = A.calc.pipeline(), pond = A.calc.pipelinePonderado(), mes = open.filter((o) => A.ym(o.cierre) === ym);
    const g = D.oportunidades.filter((o) => o.etapa === 'Ganado').length, p = D.oportunidades.filter((o) => o.etapa === 'Perdido').length;
    const vista = u.vista || 'tablero', stages = A.ETAPAS.slice(0, 6), max = Math.max(1, ...stages.map((e) => A.sum(open.filter((o) => o.etapa === e), (o) => o.valor)));
    const vencidas = open.filter((o) => o.proxima && o.proxima.fecha && o.proxima.fecha < today()).length;
    root.innerHTML = `<div class="v-pipeline"><h1 class="lt">Pipeline</h1>
      <p class="lt-sub">${open.length} ${open.length === 1 ? 'oportunidad abierta' : 'oportunidades abiertas'} · ${mes.length ? mes.length + (mes.length === 1 ? ' cierra' : ' cierran') + ' este mes' : 'ningún cierre este mes'}${vencidas ? ` · <span class="down">${vencidas} con seguimiento vencido</span>` : ''}</p>
      <div class="top">
        <div class="hero">
          <div class="widget w-orange big"><div class="l">${A.icon('target')}Valor ponderado</div><div class="v">${$(pond)}</div><div class="d">${total ? A.fmt.pct(pond / total) : '0%'} de ${$(total)} en oportunidades abiertas</div></div>
          <div class="minis">${wg('w-blue', 'layers', 'Valor abierto', $(total, true), open.length + ' oportunidades')}${wg('w-purple', 'calendar', 'Cierran este mes', $(A.sum(mes, (o) => o.valor), true), mes.length + (mes.length === 1 ? ' oportunidad' : ' oportunidades'))}${wg('w-green', 'tick', 'Tasa de cierre', g + p ? A.fmt.pct(g / (g + p)) : '—', `${g} de ${g + p} cerradas`)}</div></div>
        <div class="panel funnel-p"><div class="panel-h"><h3>Embudo por etapa</h3></div><div class="funnel" role="img" aria-label="Valor abierto por etapa">${stages.map((e) => { const os = open.filter((o) => o.etapa === e), v = A.sum(os, (o) => o.valor); return `<span class="nm"><i class="dot" style="--lc:${EC(e)}"></i><span class="clip">${E(e)}</span></span><div class="bar"><i style="width:${(v / max) * 100}%;background:${EC(e)}"></i></div><span class="num c">${os.length}</span><span class="num v">${v ? $(v, true) : '—'}</span>`; }).join('')}</div></div>
      </div>
      <div class="tools">${A.seg('vista', [['tablero', 'Tablero'], ['lista', 'Lista']], vista)}<span class="grow"></span><span class="hint only-d">${vista === 'tablero' ? 'Arrastra una tarjeta para cambiarla de etapa' : ''}</span></div>
      ${!D.oportunidades.length ? `<div class="group">${A.empty('funnel', 'Sin oportunidades', 'Crea la primera con el botón + de la barra.')}</div>` : vista === 'tablero' ? board() : list()}</div>`;

    root.firstElementChild.addEventListener('click', (e) => {
      const b = e.target.closest('[data-seg="vista"] button'), th = e.target.closest('th[data-sort]'), f = e.target.closest('[data-filtro]');
      if (b) { u.vista = b.dataset.v; A.render(); }
      else if (f) { u.filtro = f.dataset.filtro; A.render(); }
      else if (th) { const k = th.dataset.sort; if ((u.sort || 'cierre') === k) u.dir = -(u.dir || 1); else { u.sort = k; u.dir = ['valor', 'prob', 'pond'].includes(k) ? -1 : 1; } A.render(); }
    });
    const bd = root.querySelector('.board'); if (!bd) return;
    let dragId = null; const clear = () => bd.querySelectorAll('.lane.over').forEach((l) => l.classList.remove('over'));
    bd.addEventListener('dragstart', (e) => { const c = e.target.closest('.card'); if (!c) return; dragId = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); requestAnimationFrame(() => c.classList.add('drag')); bd.classList.add('dragging'); });
    bd.addEventListener('dragend', () => { dragId = null; clear(); bd.classList.remove('dragging'); bd.querySelectorAll('.card.drag').forEach((c) => c.classList.remove('drag')); });
    bd.addEventListener('dragover', (e) => {
      if (!dragId) return; const l = e.target.closest('.lane'); const r = bd.getBoundingClientRect();
      if (e.clientX > r.right - 70) bd.scrollLeft += 14; else if (e.clientX < r.left + 70) bd.scrollLeft -= 14; // desplaza el tablero al acercarse a la orilla
      if (!l) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (!l.classList.contains('over')) { clear(); l.classList.add('over'); }
    });
    bd.addEventListener('dragleave', (e) => { if (!bd.contains(e.relatedTarget)) clear(); });
    bd.addEventListener('drop', (e) => { const l = e.target.closest('.lane'); if (!l || !dragId) return; e.preventDefault(); const o = A.get.oportunidad(dragId); dragId = null; clear(); move(o, l.dataset.etapa); });
  }

  /* ---------- detalle ---------- */
  function detail(root, id) {
    const o = A.get.oportunidad(id);
    if (!o) { root.innerHTML = `<div class="v-pipeline"><h1 class="lt">Pipeline</h1>${A.empty('funnel', 'Oportunidad no encontrada', 'Puede que se haya eliminado.')}<p style="text-align:center"><button class="btn" data-go="pipeline">Ver el pipeline</button></p></div>`; return; }
    const D = A.data, c = A.get.cliente(o.clienteId), open = A.calc.opAbierta(o), idx = A.ETAPAS.indexOf(o.etapa), px = o.proxima && o.proxima.texto ? o.proxima : null;
    const cot = D.cotizaciones.filter((q) => q.oportunidadId === o.id), docs = D.documentos.filter((d) => d.clienteId === o.clienteId && !d.proyectoId && ['Propuesta', 'Cotización'].includes(d.tipo));
    const qt = { Aceptada: 'green', Rechazada: 'red', Pendiente: 'orange' };
    const path = A.ETAPAS.slice(0, 7).map((e, i) => `<button class="${o.etapa === 'Perdido' ? 'lost' : i < idx ? 'done' : i === idx ? 'on' : ''}" data-move="${E(e)}" style="--ec:${EC(e)}" title="Mover a ${E(e)}" ${i === idx ? 'aria-current="step"' : ''}><i></i><span>${E(e)}</span></button>`).join('');
    root.innerHTML = `<div class="v-pipeline det">
      <a class="crumb only-d" href="#pipeline" data-go="pipeline">${A.icon('back')}Pipeline</a>
      <header class="hd"><div class="grow"><h1 class="lt">${E(o.titulo)}</h1>
        <p class="lt-sub"><a href="#clientes-${E(o.clienteId)}" data-go="clientes-${E(o.clienteId)}">${E(c ? c.nombre : '—')}</a> · ${E(o.servicio)}</p></div>
        <div class="acts"><label class="btn mv"><i class="dot" style="--lc:${EC(o.etapa)}"></i><span>${E(o.etapa)}</span>${A.icon('down')}<select data-move-sel aria-label="Mover a otra etapa"><optgroup label="Mover a…">${A.ETAPAS.map((e) => `<option ${e === o.etapa ? 'selected' : ''}>${E(e)}</option>`).join('')}</optgroup></select></label><button class="btn" data-edit>${A.icon('edit')}Editar</button></div></header>
      <div class="path ${open ? '' : o.etapa === 'Ganado' ? 'won' : 'lost'}" role="group" aria-label="Etapa">${path}</div>
      ${o.etapa === 'Perdido' ? `<p class="closed-note down">${A.icon('x')}Oportunidad perdida el ${E(A.fmt.date(o.cierre, true))}</p>` : o.etapa === 'Ganado' ? `<p class="closed-note up">${A.icon('tick')}Oportunidad ganada el ${E(A.fmt.date(o.cierre, true))}</p>` : ''}
      <div class="cols c21 main"><div>
        <div class="money">
          ${wg('w-indigo', 'dollar', 'Valor estimado', $(o.valor), open ? 'Cierre ' + E(A.fmt.rel(o.cierre)) : 'Cerrada el ' + E(A.fmt.date(o.cierre)))}
          <div class="widget w-orange"><div class="l">${A.icon('target')}Valor ponderado</div><div class="v" data-wv>${$(o.valor * o.prob)}</div><div class="d">Valor × probabilidad</div></div>
          <div class="panel prob"><span data-ring>${ring(o.prob, 58, A.fmt.pct(o.prob))}</span><div class="grow"><div class="pl">Probabilidad de cierre</div><div class="pd">${open ? 'Sugerida para la etapa: ' + A.fmt.pct(PROB[idx]) : o.etapa === 'Ganado' ? 'Oportunidad ganada' : 'Oportunidad perdida'}</div>
            <label class="slider" ${open ? '' : 'hidden'}><input type="range" min="0" max="100" step="5" value="${Math.round(o.prob * 100)}" data-prob aria-label="Probabilidad de cierre" style="--p:${o.prob * 100}%;--pc:${probColor(o.prob)}"></label></div></div></div>
        <div class="${open || px ? '' : 'gone'}"><div class="cap">Próxima actividad</div>
        <div class="group">${px ? `<div class="row has-lead"><span class="lead ${due(px.fecha) === 'down' ? 'red' : 'orange'}">${A.icon('calendar')}</span><div class="grow"><div class="t">${E(px.texto)}</div><div class="s ${due(px.fecha)}">${px.fecha ? E(A.fmt.date(px.fecha)) + ' · ' + E(A.fmt.rel(px.fecha)) + (due(px.fecha) === 'down' ? ' · vencida' : '') : 'Sin fecha'}</div></div><button class="btn" data-done>${A.icon('tick')}Hecha</button></div>` : `<button class="row has-lead" data-edit><span class="lead gray">${A.icon('calendar')}</span><div class="grow"><div class="t">Sin próxima actividad</div><div class="s">${open ? 'Programa el siguiente paso para no perder el hilo.' : 'La oportunidad está cerrada.'}</div></div>${A.icon('chev', 'chev')}</button>`}</div></div>
        <div class="cap">Detalles</div>
        <div class="panel flat"><dl class="kv"><dt>Cliente</dt><dd><a href="#clientes-${E(o.clienteId)}" data-go="clientes-${E(o.clienteId)}">${E(c ? c.nombre : '—')}</a>${c && c.contacto ? `<span class="muted"> · ${E(c.contacto)}</span>` : ''}</dd>
          <dt>Servicio solicitado</dt><dd>${E(o.servicio)}</dd><dt>Valor estimado</dt><dd class="num">${$(o.valor)}</dd>
          <dt>${open ? 'Cierre estimado' : 'Fecha de cierre'}</dt><dd>${E(A.fmt.date(o.cierre, true))}${open && o.cierre ? ` <span class="${due(o.cierre) || 'muted'}">· ${E(A.fmt.rel(o.cierre))}</span>` : ''}</dd>
          <dt>Responsable</dt><dd><span class="who">${A.avatar(A.name.persona(o.responsableId), 'sm')}${E(A.name.persona(o.responsableId))}</span></dd>
          <dt>Creada</dt><dd>${E(A.fmt.date(o.creada, true))}${o.creada ? ` <span class="muted">· ${A.days(o.creada, open ? today() : o.cierre)} días en el pipeline</span>` : ''}</dd></dl></div>
        <div class="cap">Notas</div><div class="panel flat note">${o.notas ? E(o.notas) : '<span class="faint">Sin notas. Usa Editar para agregar contexto.</span>'}</div>
      </div><div>
        <div class="cap first">Cotización relacionada</div>
        ${cot.length ? `<div class="group">${cot.map((q) => `<div class="row has-lead"><span class="lead orange">${A.icon('doc')}</span><div class="grow"><div class="t">${E(q.folio)}</div><div class="s clip">${E(q.concepto)} · ${E(A.fmt.date(q.fecha))}</div></div><div class="qv"><b class="num">${$(q.monto)}</b>${A.pill(q.estado, qt[q.estado] || '')}</div></div>`).join('')}</div>` : `<div class="group">${A.empty('doc', 'Sin cotización', 'Aún no se ha cotizado esta oportunidad.')}</div>`}
        <div class="cap">Documentos adjuntos</div>
        ${docs.length ? `<div class="group">${docs.map((d) => `<div class="row has-lead"><span class="lead ${DOC_COLOR[d.tipo] || 'gray'}">${A.icon('doc')}</span><div class="grow"><div class="t clip">${E(d.nombre)}</div><div class="s clip">${E(d.tipo)} · ${E(A.fmt.date(d.fecha))} · ${E(d.peso)}</div></div></div>`).join('')}</div>` : `<div class="group">${A.empty('paperclip', 'Sin documentos', 'Las propuestas y cotizaciones del cliente aparecerán aquí.')}</div>`}
        <div class="cap">Resultado</div>
        <div class="group">${open ? `<button class="row has-lead" data-move="Ganado"><span class="lead green">${A.icon('tick')}</span><span class="t up">Marcar como ganada</span></button><button class="row has-lead" data-move="Perdido"><span class="lead red">${A.icon('x')}</span><span class="t down">Marcar como perdida</span></button>` : `<button class="row has-lead" data-move="Negociación"><span class="lead orange">${A.icon('repeat')}</span><span class="t acc">Reabrir en Negociación</span></button>`}</div>
        <p class="foot-note">${open ? 'Al cerrarla sale del valor abierto y cuenta para la tasa de cierre.' : 'Reabrirla la regresa al valor abierto del pipeline.'}</p>
      </div></div></div>`;

    root.firstElementChild.addEventListener('click', (e) => {
      const m = e.target.closest('[data-move]');
      if (m) move(o, m.dataset.move);
      else if (e.target.closest('[data-edit]')) edit(o);
      else if (e.target.closest('[data-done]')) { const t = o.proxima.texto; o.proxima = { texto: '', fecha: '' }; A.commit('Actividad completada: ' + t, { tipo: 'nota', clienteId: o.clienteId }); A.toast('Actividad completada'); }
    });
    root.querySelector('[data-move-sel]').addEventListener('change', (e) => move(o, e.target.value));
    const r = root.querySelector('[data-prob]');
    r.addEventListener('input', () => { const pr = r.value / 100; r.style.setProperty('--p', r.value + '%'); r.style.setProperty('--pc', probColor(pr)); root.querySelector('[data-ring]').innerHTML = ring(pr, 58, r.value + '%'); root.querySelector('[data-wv]').textContent = $(o.valor * pr); });
    r.addEventListener('change', () => { o.prob = r.value / 100; A.commit(); });
  }
  function edit(o) {
    A.sheet({ title: 'Editar oportunidad', ok: 'Guardar', wide: true, html: A.form(FIELDS(), toForm(o)), onOk(el) {
      const v = A.readForm(el); if (!v.titulo) { A.toast('Escribe un título'); return false; }
      const prev = o.etapa; fromForm(v, o);
      A.commit(prev !== o.etapa ? `Oportunidad ${o.titulo} movida a ${o.etapa}` : 'Oportunidad actualizada: ' + o.titulo, { tipo: 'nota', clienteId: o.clienteId });
    } });
  }

  A.view('pipeline', { title: 'Pipeline', icon: 'funnel',
    render(root, param) { if (param) detail(root, param); else index(root); },
    add() {
      if (!A.data.clientes.length) { A.toast('Primero registra un cliente'); return; }
      const r = A.route(), cur = r.name === 'pipeline' && r.param ? A.get.oportunidad(r.param) : null;
      A.sheet({ title: 'Nueva oportunidad', ok: 'Crear', wide: true, html: A.form(FIELDS(), { clienteId: cur ? cur.clienteId : A.data.clientes[0].id, servicio: A.SERVICIOS[0], probPct: 10, etapa: A.ETAPAS[0], responsableId: A.data.equipo[0].id, cierre: A.addDays(A.today(), 30), valor: '' }),
        onOpen(el) { const et = el.querySelector('[name=etapa]'), pr = el.querySelector('[name=probPct]'); et.addEventListener('change', () => { pr.value = Math.round(PROB[A.ETAPAS.indexOf(et.value)] * 100); }); },
        onOk(el) {
          const v = A.readForm(el); if (!v.titulo) { A.toast('Escribe un título'); return false; }
          const o = fromForm(v, { id: A.id('o'), docs: [], creada: A.today() });
          A.data.oportunidades.push(o); A.commit('Nueva oportunidad: ' + o.titulo, { tipo: 'nota', clienteId: o.clienteId }); A.toast('Oportunidad creada');
        } });
    },
  });
})();
