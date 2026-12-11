/* Clientes — CRM: índice tipo Contactos y expediente ejecutivo por cliente. */
(function () {
  'use strict';
  const E = (s) => A.esc(s), $ = (n, c) => A.fmt.money(n, c);
  // Icono propio (no existe en el núcleo): globo de mensaje para WhatsApp.
  const CHAT = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5a8 8 0 0 1 0 16c-1.3 0-2.600-.3-3.700-.9L4 20l1.300-4.100A8 8 0 0 1 12 3.500z"/></svg>';
  const ACTIVOS = ['Cliente activo', 'Cliente recurrente'], COMERCIAL = ['Prospecto', 'Contactado', 'En negociación'];
  const CORTO = { 'Cliente activo': 'Activo', 'Cliente recurrente': 'Recurrente', 'En negociación': 'Negociación' }; // etiqueta breve para la lista del iPhone
  const SECS = [['resumen', 'Resumen'], ['actividad', 'Actividad'], ['proyectos', 'Proyectos'], ['comercial', 'Comercial'], ['finanzas', 'Finanzas'], ['documentos', 'Documentos'], ['notas', 'Notas']];
  const TIPOS = { // tipo de evento → [etiqueta, grupo del filtro, icono, color]
    llamada: ['Llamada', 'trato', 'phone', 'green'], correo: ['Correo', 'trato', 'mail', ''], reunion: ['Reunión', 'trato', 'people', 'purple'], nota: ['Nota', 'trato', 'edit', 'yellow'],
    pago: ['Pago', 'dinero', 'dollar', 'mint'], factura: ['Factura', 'dinero', 'card', 'teal'], documento: ['Documento', 'docs', 'doc', 'indigo'], cotizacion: ['Cotización', 'docs', 'doc', 'orange'],
    proyecto: ['Proyecto', 'proy', 'folder', 'cyan'], cambio: ['Cambio de alcance', 'proy', 'repeat', 'pink'], tarea: ['Tarea', 'proy', 'check', 'red'],
  };
  // Color por clasificación: [token de texto, color vivo para punto y fondo]
  const EST = { Prospecto: ['indigo', 'f-indigo'], Contactado: ['accent', 'f-blue'], 'En negociación': ['orange', 'f-orange'], 'Cliente activo': ['green', 'f-green'], 'Cliente recurrente': ['teal', 'f-teal'], Inactivo: ['ink2', 'f-gray'], Perdido: ['red', 'f-red'] };
  const estVars = (e) => { const [t, d] = EST[e] || EST.Inactivo; return `--pt:var(--${t});--pd:var(--${d})`; };
  const pill = (e, label) => `<span class="pill est" style="${estVars(e)}">${E(label || e)}</span>`;
  const DOC_COLOR = { Contrato: 'indigo', Propuesta: 'pink', 'Cotización': 'orange', Factura: 'green', 'Diseño': 'purple', 'Documentación técnica': 'gray', Entregable: 'teal', Manual: 'brown', Referencia: 'cyan' };
  const FACT_COLOR = { Pagada: 'green', Vencida: 'red', Enviada: '', Parcial: 'orange', Borrador: 'gray' };
  const dotPill = (text, color) => `<span class="pill dotc" style="--pd:${color}">${E(text)}</span>`;
  const wg = (cls, icon, l, v, d) => `<div class="widget ${cls}"><div class="l">${A.icon(icon)}${E(l)}</div><div class="v">${v}</div><div class="d">${d || '&nbsp;'}</div></div>`;
  const debeC = (c) => A.sum(A.data.proyectos.filter((p) => p.clienteId === c.id), A.calc.proyDebe);
  const FIELDS = () => A.esencial() ? [{ name: 'nombre', label: 'Negocio', placeholder: 'Obligatorio' }, { name: 'contacto', label: 'Con quién tratas' }, { name: 'telefono', label: 'WhatsApp', type: 'tel', placeholder: '10 dígitos' }, { name: 'correo', label: 'Correo', type: 'email' }, '—', { name: 'industria', label: 'Giro' }, { name: 'direccion', label: 'Dirección' }, { name: 'web', label: 'Su página', type: 'url', placeholder: 'https://' }] : [
    { name: 'nombre', label: 'Nombre comercial', placeholder: 'Obligatorio' }, { name: 'razon', label: 'Razón social' }, '—',
    { name: 'contacto', label: 'Contacto principal' }, { name: 'correo', label: 'Correo', type: 'email', placeholder: 'nombre@empresa.com' }, { name: 'telefono', label: 'Teléfono', type: 'tel', placeholder: '10 dígitos' }, '—',
    { name: 'industria', label: 'Industria' }, { name: 'direccion', label: 'Dirección' }, { name: 'web', label: 'Sitio web', type: 'url', placeholder: 'https://' }, '—',
    { name: 'ejecutivoId', label: 'Ejecutivo responsable', type: 'select', options: A.data.equipo.map((e) => [e.id, e.nombre]) },
    { name: 'estado', label: 'Estado comercial', type: 'select', options: A.ESTADOS_CLIENTE },
  ];

  /* ---------- cifras por cliente ---------- */
  function stats(c, renta) {
    const D = A.data, ps = D.proyectos.filter((p) => p.clienteId === c.id), fs = D.facturas.filter((f) => f.clienteId === c.id);
    const r = (renta || A.calc.rentaPorCliente()).find((x) => x.cliente.id === c.id);
    const contratado = A.sum(ps, A.calc.proyContratado);
    return {
      ps, fs, contratado, cobrado: A.sum(ps, A.calc.proyCobrado), saldo: A.esencial() ? A.sum(ps, A.calc.proyDebe) : A.sum(fs, A.calc.factSaldo),
      vencido: A.sum(fs.filter((f) => A.calc.factEstado(f) === 'Vencida'), A.calc.factSaldo),
      margen: r ? r.margen : null, utilidad: r ? r.utilidad : 0, activos: ps.filter(A.calc.proyActivo).length,
      mrr: A.sum(D.recurrentes.filter((x) => x.clienteId === c.id && x.activo), (x) => x.monto),
      ult: D.actividad.filter((a) => a.clienteId === c.id).reduce((m, a) => (a.fecha > m ? a.fecha : m), ''),
    };
  }
  const dash = '<span class="faint">—</span>';
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // búsqueda sin acentos
  const first = (name) => String(name).split(' ')[0];

  /* ---------- índice ---------- */
  function rows() {
    const u = A.ui.clientes, q = norm((u.q || '').trim()), renta = A.calc.rentaPorCliente();
    let list = A.data.clientes.map((c) => ({ c, s: stats(c, renta) }));
    if (u.estado) list = list.filter((x) => x.c.estado === u.estado);
    if (q) list = list.filter(({ c }) => [c.nombre, c.contacto, c.industria].some((t) => norm(t).includes(q)));
    const k = u.sort || 'nombre', dir = u.dir || 1;
    const val = { nombre: (x) => x.c.nombre.toLowerCase(), contacto: (x) => (x.c.contacto || '').toLowerCase(), estado: (x) => A.ESTADOS_CLIENTE.indexOf(x.c.estado), ejecutivo: (x) => A.name.persona(x.c.ejecutivoId), activos: (x) => x.s.activos, contratado: (x) => x.s.contratado, saldo: (x) => x.s.saldo, ult: (x) => x.s.ult }[k];
    return list.sort((a, b) => { const va = val(a), vb = val(b); return (va < vb ? -1 : va > vb ? 1 : a.c.nombre.localeCompare(b.c.nombre, 'es')) * dir; });
  }
  function listHTML() {
    const u = A.ui.clientes, list = rows();
    if (!list.length) return `<div class="group">${A.empty('people', 'Sin resultados', u.q ? 'Ningún cliente coincide con «' + u.q + '».' : 'No hay clientes con esta clasificación.')}</div>`;
    const th = (k, l, cls) => `<th data-sort="${k}" class="${cls || ''} ${(u.sort || 'nombre') === k ? 'sorted' : ''}">${l}${(u.sort || 'nombre') === k ? `<span class="ar">${(u.dir || 1) > 0 ? '↑' : '↓'}</span>` : ''}</th>`;
    const mac = `<div class="table-wrap only-d"><table class="t"><thead><tr>${th('nombre', 'Cliente')}${th('contacto', 'Contacto')}${th('estado', 'Estado')}${th('ejecutivo', 'Ejecutivo')}${th('activos', 'Proyectos activos', 'n')}${th('contratado', 'Contratado', 'n')}${th('saldo', 'Por cobrar', 'n')}${th('ult', 'Última interacción', 'n')}</tr></thead><tbody>${list.map(({ c, s }) => `
      <tr data-go="clientes-${c.id}"><td><div class="who">${A.avatar(c.nombre)}<div><b>${E(c.nombre)}</b><div class="small muted">${E(c.industria || '')}</div></div></div></td>
      <td>${E(c.contacto || '—')}</td><td>${pill(c.estado)}</td>
      <td><div class="who sm">${A.avatar(A.name.persona(c.ejecutivoId), 'sm')}<span>${E(first(A.name.persona(c.ejecutivoId)))}</span></div></td>
      <td class="n">${s.activos || dash}</td><td class="n">${s.contratado ? $(s.contratado) : dash}</td>
      <td class="n">${s.saldo ? `<span class="${s.vencido ? 'down' : ''}">${$(s.saldo)}</span>` : dash}</td>
      <td class="n muted">${s.ult ? A.fmt.rel(s.ult) : dash}</td></tr>`).join('')}</tbody></table></div>`;
    const ios = `<div class="group only-m">${list.map(({ c, s }) => `<a class="row has-lead" href="#clientes-${c.id}" data-go="clientes-${c.id}">${A.avatar(c.nombre)}<div class="grow"><div class="t clip">${E(c.nombre)}</div><div class="s clip">${E([c.contacto, c.industria].filter(Boolean).join(' · '))}</div></div>${A.esencial() ? (s.saldo ? `<span class="v num down">${$(s.saldo)}</span>` : '') : pill(c.estado, CORTO[c.estado])}${A.icon('chev', 'chev')}</a>`).join('')}</div>`;
    return (A.esencial() ? ios.replace('group only-m', 'group') : mac + ios) + `<p class="foot-note">${list.length} de ${A.data.clientes.length} clientes${u.estado || u.q ? ' · <button class="link" data-clear>Quitar filtros</button>' : ''}</p>`;
  }
  function index(root) {
    const u = A.ui.clientes, cs = A.data.clientes, n = (f) => cs.filter(f).length;
    const act = n((c) => ACTIVOS.includes(c.estado)), com = n((c) => COMERCIAL.includes(c.estado));
    const contratado = A.sum(A.data.proyectos, A.calc.proyContratado), venc = A.calc.vencido();
    const S = A.esencial(), deben = A.calc.teDeben(); if (S) u.estado = '';
    if (S) root.innerHTML = `<div class="v-clientes simple"><h1 class="lt">Clientes</h1><p class="lt-sub">${cs.length ? cs.length + (cs.length === 1 ? ' cliente' : ' clientes') + (deben ? ' · te deben ' + $(deben) : ' · nadie te debe') : 'Cuando un prospecto acepte, aquí queda como cliente.'}</p>
      ${cs.length > 5 ? `<div class="tools"><label class="search">${A.icon('search')}<input class="field" type="search" placeholder="Buscar cliente" aria-label="Buscar clientes" value="${E(u.q || '')}"></label></div>` : ''}
      <div data-list>${cs.length ? listHTML() : `<div class="group">${A.empty('people', 'Aún no tienes clientes', 'Se crean solos al marcar un prospecto como Ganado, o con el botón +.')}</div>`}</div></div>`;
    else root.innerHTML = `<div class="v-clientes"><h1 class="lt">Clientes</h1>
      <p class="lt-sub">${act} ${act === 1 ? 'cliente activo' : 'clientes activos'} · ${com} en proceso comercial</p>
      <div class="wgs">
        ${wg('w-teal', 'dollar', 'Ingresos contratados', $(contratado), n((c) => A.data.proyectos.some((p) => p.clienteId === c.id)) + ' clientes con proyecto')}
        ${wg(venc ? 'w-orange' : 'w-blue', 'clock', 'Por cobrar', $(A.calc.porCobrar()), venc ? $(venc) + ' vencido' : 'Sin saldo vencido')}
        ${wg('w-green', 'repeat', 'Recurrente mensual', $(A.calc.recurrenteMes()), A.data.recurrentes.filter((r) => r.activo).length + ' pólizas activas')}
        ${wg('w-purple', 'funnel', 'En proceso comercial', com, $(A.sum(A.data.oportunidades.filter(A.calc.opAbierta), (o) => o.valor), true) + ' en oportunidades')}
      </div>
      <div class="tools"><label class="search">${A.icon('search')}<input class="field" type="search" placeholder="Buscar por nombre, contacto o industria" aria-label="Buscar clientes" value="${E(u.q || '')}"></label></div>
      <div class="chips scroll" role="tablist"><button class="chip all ${!u.estado ? 'on' : ''}" data-estado="">Todos <i>${cs.length}</i></button>${A.ESTADOS_CLIENTE.map((s) => `<button class="chip est ${u.estado === s ? 'on' : ''}" style="${estVars(s)}" data-estado="${E(s)}"><span class="dot"></span>${E(s)} <i>${n((c) => c.estado === s)}</i></button>`).join('')}</div>
      <div data-list>${listHTML()}</div></div>`;
    const list = root.querySelector('[data-list]');
    const qi = root.querySelector('.search input'); if (qi) qi.addEventListener('input', (e) => { u.q = e.target.value; list.innerHTML = listHTML(); });
    root.firstElementChild.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-estado]'), th = e.target.closest('th[data-sort]');
      if (chip) { u.estado = chip.dataset.estado; A.render(); }
      else if (th) { const k = th.dataset.sort; if ((u.sort || 'nombre') === k) u.dir = -(u.dir || 1); else { u.sort = k; u.dir = ['nombre', 'contacto', 'estado', 'ejecutivo'].includes(k) ? 1 : -1; } list.innerHTML = listHTML(); }
      else if (e.target.closest('[data-clear]')) { u.estado = ''; u.q = ''; A.render(); }
    });
  }

  /* ---------- expediente: historial fusionado ---------- */
  function feed(c, st) {
    const D = A.data, pid = new Set(st.ps.map((p) => p.id)), out = [];
    D.actividad.filter((a) => a.clienteId === c.id).forEach((a) => out.push({ fecha: a.fecha, tipo: a.tipo, texto: a.texto, sub: [a.autorId && A.name.persona(a.autorId), a.proyectoId && A.name.proyecto(a.proyectoId)].filter(Boolean).join(' · ') }));
    const dup = (needle) => out.some((x) => x.texto.includes(needle));
    st.fs.filter((f) => f.estado !== 'Borrador').forEach((f) => {
      if (!dup(f.folio)) out.push({ fecha: f.emitida, tipo: 'factura', texto: `Factura ${f.folio} emitida por ${$(f.monto)}`, sub: f.concepto + ' · ' + A.name.proyecto(f.proyectoId) });
      D.pagos.filter((g) => g.facturaId === f.id).forEach((g) => { if (!out.some((x) => x.tipo === 'pago' && x.fecha === g.fecha)) out.push({ fecha: g.fecha, tipo: 'pago', texto: `Pago recibido por ${$(g.monto)}`, sub: `Factura ${f.folio} · ${g.metodo}` }); });
    });
    D.cotizaciones.filter((q) => q.clienteId === c.id).forEach((q) => { if (!dup(q.folio)) out.push({ fecha: q.fecha, tipo: 'cotizacion', texto: `Cotización ${q.folio} por ${$(q.monto)}`, sub: q.concepto + ' · ' + q.estado }); });
    D.documentos.filter((d) => d.clienteId === c.id && !['Factura', 'Cotización'].includes(d.tipo)).forEach((d) => out.push({ fecha: d.fecha, tipo: 'documento', texto: `Documento agregado: ${d.nombre}`, sub: d.tipo + (d.proyectoId ? ' · ' + A.name.proyecto(d.proyectoId) : '') }));
    D.cambios.filter((k) => pid.has(k.proyectoId)).forEach((k) => out.push({ fecha: k.fecha, tipo: 'cambio', texto: `Cambio de alcance (${k.estado.trim().toLowerCase()}): ${k.descripcion}`, sub: `${k.impactoCosto ? '+' + $(k.impactoCosto) : 'Sin costo'} · +${k.impactoDias} días · ${A.name.proyecto(k.proyectoId)}` }));
    st.ps.forEach((p) => (p.historial || []).forEach((h) => { if (!out.some((x) => x.fecha === h.fecha && x.tipo === 'proyecto')) out.push({ fecha: h.fecha, tipo: 'proyecto', texto: h.t, sub: p.nombre }); }));
    return out.sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
  }
  const tl = (x) => `<div class="tl"><span class="lead ${(TIPOS[x.tipo] || TIPOS.nota)[3]}">${A.icon((TIPOS[x.tipo] || TIPOS.nota)[2])}</span><div class="grow"><div class="t">${E(x.texto)}</div><div class="s">${E((TIPOS[x.tipo] || ['Nota'])[0])}${x.sub ? ' · ' + E(x.sub) : ''}</div></div><time title="${E(A.fmt.date(x.fecha, true))}">${E(A.fmt.rel(x.fecha))}</time></div>`;
  const none = (icon, t, s) => `<div class="group">${A.empty(icon, t, s)}</div>`;
  const link = (go, inner, cls) => `<a class="row ${cls || ''}" href="#${go}" data-go="${go}">${inner}${A.icon('chev', 'chev')}</a>`;

  /* ---------- expediente: secciones ---------- */
  const SEC = {
    resumen(c, st, items) {
      const ops = A.data.oportunidades.filter((o) => o.clienteId === c.id && A.calc.opAbierta(o) && o.proxima && o.proxima.fecha).sort((a, b) => (a.proxima.fecha < b.proxima.fecha ? -1 : 1));
      const ent = st.ps.filter(A.calc.proyActivo).sort((a, b) => (a.entrega < b.entrega ? -1 : 1))[0];
      const due = (f) => (f < A.today() ? 'down' : f === A.today() ? 'warn' : '');
      const next = ops.slice(0, 2).map((o) => link('pipeline-' + o.id, `<span class="lead ${o.proxima.fecha < A.today() ? 'red' : 'orange'}">${A.icon('calendar')}</span><div class="grow"><div class="t">${E(o.proxima.texto)}</div><div class="s clip">${E(o.titulo)}</div></div><span class="v ${due(o.proxima.fecha)}">${E(A.fmt.rel(o.proxima.fecha))}</span>`, 'has-lead')).join('') +
        (ent ? link('proyectos-' + ent.id, `<span class="lead ${A.calc.proyAtrasado(ent) ? 'red' : 'indigo'}">${A.icon('flag')}</span><div class="grow"><div class="t">Entrega del proyecto</div><div class="s clip">${E(ent.nombre)}</div></div><span class="v ${A.calc.proyAtrasado(ent) ? 'down' : ''}">${E(A.fmt.rel(ent.entrega))}</span>`, 'has-lead') : '');
      const web = /^https:\/\//.test(c.web || '') ? `<a href="${E(c.web)}" target="_blank" rel="noopener">${E(c.web.replace(/^https:\/\//, ''))}</a>` : '—';
      return `<div class="cols c2 res">
        <div><div class="cap first">Datos generales</div><div class="panel flat"><dl class="kv">
          <dt>Contacto principal</dt><dd>${E(c.contacto || '—')}</dd><dt>Correo</dt><dd>${c.correo ? `<a href="mailto:${E(c.correo)}">${E(c.correo)}</a>` : '—'}</dd>
          <dt>Teléfono</dt><dd class="num">${E(c.telefono || '—')}</dd><dt>Industria</dt><dd>${E(c.industria || '—')}</dd>
          <dt>Dirección</dt><dd>${E(c.direccion || '—')}</dd><dt>Sitio web</dt><dd>${web}</dd>
          <dt>Fecha de registro</dt><dd>${E(A.fmt.date(c.registro, true))}</dd>
          <dt>Ejecutivo responsable</dt><dd><span class="who sm">${A.avatar(A.name.persona(c.ejecutivoId), 'sm')}<span>${E(A.name.persona(c.ejecutivoId))}</span></span></dd>
          <dt>Estado</dt><dd>${pill(c.estado)}</dd></dl>
          <div class="panel-foot"><button class="btn" data-edit>${A.icon('edit')}Editar</button></div></div></div>
        <div><div class="cap first">Próxima actividad</div>${next ? `<div class="group">${next}</div>` : none('calendar', 'Nada programado', 'No hay actividades ni entregas próximas.')}
          <div class="cap">Lo más reciente <button class="link" data-sec="actividad">Ver todo</button></div>
          ${items.length ? `<div class="panel flat"><div class="timeline">${items.slice(0, 4).map(tl).join('')}</div></div>` : none('clock', 'Sin actividad', 'Registra la primera interacción con este cliente.')}</div></div>`;
    },
    actividad(c, st, items) {
      const f = A.ui.clientes.actF || '', list = f ? items.filter((x) => (TIPOS[x.tipo] || TIPOS.nota)[1] === f) : items;
      const months = []; list.forEach((x) => { const ym = A.ym(x.fecha); let m = months[months.length - 1]; if (!m || m.ym !== ym) months.push((m = { ym, items: [] })); m.items.push(x); });
      return `<div class="tools"><div class="chips scroll">${[['', 'Todo'], ['trato', 'Interacciones'], ['dinero', 'Cobranza'], ['docs', 'Documentos'], ['proy', 'Proyectos']].map(([v, l]) => `<button class="chip all ${f === v ? 'on' : ''}" data-actf="${v}">${l}</button>`).join('')}</div><span class="grow"></span><button class="btn pri" data-log>${A.icon('plus')}Registrar interacción</button></div>
        ${months.length ? months.map((m) => `<div class="cap">${E(A.fmt.month(m.ym, true))}</div><div class="panel flat"><div class="timeline">${m.items.map(tl).join('')}</div></div>`).join('') : none('clock', 'Sin actividad', 'Aquí aparecerán llamadas, correos, pagos y documentos.')}`;
    },
    proyectos(c, st) {
      if (!st.ps.length) return none('folder', 'Sin proyectos', 'Cuando una oportunidad se gane, su proyecto aparecerá aquí.');
      const tone = { bien: 'green', 'atención': 'orange', riesgo: 'red' };
      return `<div class="group">${st.ps.map((p) => link('proyectos-' + p.id, `<span class="lead" style="--lc:${A.SERV_COLOR[p.servicio] || 'var(--f-gray)'}">${A.icon('folder')}</span><div class="grow"><div class="t clip">${E(p.nombre)}</div><div class="s clip">${E(p.codigo)} · ${E(p.servicio)}<span class="only-m"> · ${E(p.estado)}</span></div></div>
        <span class="c w-pill only-d">${A.pill(p.estado)}</span><span class="c only-d ${A.calc.proyAtrasado(p) ? 'down' : ''}">Entrega ${E(A.fmt.rel(p.entrega))}</span><span class="c only-d num">${$(A.calc.proyContratado(p))}</span>
        <span class="av"><b class="num">${A.fmt.pct(p.avance)}</b>${A.progress(p.avance, tone[A.calc.proySalud(p)])}</span>`, 'has-lead')).join('')}</div>
        <p class="foot-note">${st.activos} ${st.activos === 1 ? 'proyecto activo' : 'proyectos activos'} de ${st.ps.length} · ${$(st.contratado)} contratados</p>`;
    },
    comercial(c) {
      const D = A.data, ops = D.oportunidades.filter((o) => o.clienteId === c.id), cot = D.cotizaciones.filter((q) => q.clienteId === c.id), con = D.documentos.filter((d) => d.clienteId === c.id && d.tipo === 'Contrato');
      const qt = { Aceptada: 'green', Rechazada: 'red', Pendiente: 'orange' };
      return `<div class="cap first">Oportunidades</div>${ops.length ? `<div class="group">${ops.map((o) => link('pipeline-' + o.id, `<span class="lead" style="--lc:${A.ETAPA_COLOR[A.ETAPAS.indexOf(o.etapa)]}">${A.icon('funnel')}</span><div class="grow"><div class="t clip">${E(o.titulo)}</div><div class="s clip">${E(o.servicio)}<span class="only-m"> · ${E(o.etapa)}</span></div></div>
          <span class="c w-pill only-d">${dotPill(o.etapa, A.ETAPA_COLOR[A.ETAPAS.indexOf(o.etapa)])}</span><span class="c only-d">${A.calc.opAbierta(o) ? 'Cierre ' + E(A.fmt.rel(o.cierre)) : E(A.fmt.date(o.cierre))}</span><span class="c only-d num">${A.fmt.pct(o.prob)}</span><span class="v strong">${$(o.valor)}</span>`, 'has-lead')).join('')}</div>` : none('funnel', 'Sin oportunidades', 'Crea una desde Pipeline para darle seguimiento.')}
        <div class="cap">Cotizaciones</div>${cot.length ? `<div class="group">${cot.map((q) => `<div class="row has-lead"><span class="lead orange">${A.icon('doc')}</span><div class="grow"><div class="t clip">${E(q.concepto)}</div><div class="s">${E(q.folio)} · ${E(A.fmt.date(q.fecha))}</div></div><span class="c w-pill">${A.pill(q.estado, qt[q.estado] || '')}</span><span class="v strong">${$(q.monto)}</span></div>`).join('')}</div>` : none('doc', 'Sin cotizaciones', 'Aún no se le ha cotizado nada.')}
        <div class="cap">Contratos</div>${con.length ? `<div class="group">${con.map(docRow).join('')}</div>` : none('doc', 'Sin contratos', 'No hay contratos firmados en el expediente.')}`;
    },
    finanzas(c, st) {
      const D = A.data, pagos = D.pagos.filter((g) => st.fs.some((f) => f.id === g.facturaId)).sort((a, b) => (a.fecha < b.fecha ? 1 : -1)), rec = D.recurrentes.filter((r) => r.clienteId === c.id);
      return `<div class="cap first">Facturas</div>${st.fs.length ? `<div class="group">${st.fs.slice().sort((a, b) => (a.emitida < b.emitida ? 1 : -1)).map((f) => { const e = A.calc.factEstado(f), s = A.calc.factSaldo(f); return `<div class="row has-lead"><span class="lead ${FACT_COLOR[e] || ''}">${A.icon('card')}</span><div class="grow"><div class="t clip">${E(f.folio)} · ${E(f.concepto)}</div><div class="s clip">${E(A.name.proyecto(f.proyectoId))} · ${e === 'Borrador' ? 'Sin enviar' : e === 'Pagada' ? 'Emitida ' + E(A.fmt.date(f.emitida)) : (e === 'Vencida' ? 'Venció ' : 'Vence ') + E(A.fmt.rel(f.vence))}</div></div>
          <span class="c only-d ${e === 'Vencida' ? 'down' : ''}">${s > 0 ? 'Saldo ' + $(s) : ''}</span><span class="c w-pill">${A.pill(e)}</span><span class="v strong">${$(f.monto)}</span></div>`; }).join('')}</div>
          <p class="foot-note">${$(st.saldo)} por cobrar${st.vencido ? ` · <span class="down">${$(st.vencido)} vencido</span>` : ''}</p>` : none('card', 'Sin facturas', 'Todavía no se le ha facturado.')}
        <div class="cap">Pagos recibidos</div>${pagos.length ? `<div class="group">${pagos.map((g) => `<div class="row has-lead"><span class="lead mint">${A.icon('arrowdown')}</span><div class="grow"><div class="t">${E(A.fmt.date(g.fecha, true))}</div><div class="s">Factura ${E(A.get.factura(g.facturaId).folio)} · ${E(g.metodo)}</div></div><span class="v strong up">${$(g.monto)}</span></div>`).join('')}</div>` : none('dollar', 'Sin pagos', 'No se han registrado pagos de este cliente.')}
        <div class="cap">Ingresos recurrentes</div>${rec.length ? `<div class="group">${rec.map((r) => `<div class="row has-lead"><span class="lead ${r.activo ? 'green' : 'gray'}">${A.icon('repeat')}</span><div class="grow"><div class="t clip">${E(r.concepto)}</div><div class="s">Cobro mensual</div></div><span class="c w-pill">${A.pill(r.activo ? 'Activo' : 'Pausado', r.activo ? 'green' : '')}</span><span class="v strong">${$(r.monto)}<span class="per"> / mes</span></span></div>`).join('')}</div>` : none('repeat', 'Sin ingresos recurrentes', 'No tiene pólizas ni mensualidades.')}`;
    },
    documentos(c) {
      const docs = A.data.documentos.filter((d) => d.clienteId === c.id).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
      if (!docs.length) return none('doc', 'Sin documentos', 'Los contratos, propuestas y entregables de este cliente aparecerán aquí.');
      const tipos = [...new Set(docs.map((d) => d.tipo))];
      return tipos.map((t, i) => `<div class="cap ${i ? '' : 'first'}">${E(t)}</div><div class="group">${docs.filter((d) => d.tipo === t).map(docRow).join('')}</div>`).join('') + `<p class="foot-note">${docs.length} documentos. Se administran desde el módulo Documentos.</p>`;
    },
    notas(c) {
      return `<div class="cap first">Notas internas <span class="pill plain">${A.icon('shield')}Solo interno</span></div>
        <div class="panel flat notes"><textarea data-notas aria-label="Notas internas" placeholder="Contexto, preferencias, acuerdos verbales…">${E(c.notas || '')}</textarea></div>
        <p class="foot-note" data-saved>Se guardan al salir del campo. El cliente nunca ve estas notas en su portal.</p>`;
    },
  };
  function docRow(d) {
    return `<div class="row has-lead"><span class="lead ${DOC_COLOR[d.tipo] || 'gray'}">${A.icon('doc')}</span><div class="grow"><div class="t clip">${E(d.nombre)}</div><div class="s clip">${E(A.fmt.date(d.fecha, true))} · ${E(String(d.ext || '').toUpperCase())} · ${E(d.peso)}${d.proyectoId ? ' · ' + E(A.name.proyecto(d.proyectoId)) : ''}</div></div><span class="v small only-d">${d.visibleCliente ? 'Visible en el portal' : 'Solo interno'}</span></div>`;
  }

  /* ---------- expediente ---------- */
  function detail(root, id) {
    const c = A.get.cliente(id), u = A.ui.clientes;
    if (!c) { root.innerHTML = `<div class="v-clientes"><h1 class="lt">Clientes</h1>${A.empty('people', 'Cliente no encontrado', 'Puede que se haya eliminado.')}<p style="text-align:center"><button class="btn" data-go="clientes">Ver todos los clientes</button></p></div>`; return; }
    if (u.cid !== id) { u.cid = id; u.sec = 'resumen'; u.actF = ''; }
    const S = A.esencial(), secs = S ? SECS.filter((x) => ['resumen', 'proyectos', 'actividad', 'notas'].includes(x[0])) : SECS; if (S && !secs.some((x) => x[0] === u.sec)) u.sec = 'resumen';
    const sec = SEC[u.sec] ? u.sec : 'resumen', st = stats(c), items = feed(c, st);
    const tel = String(c.telefono || '').replace(/\D/g, '').slice(-10), web = /^https:\/\//.test(c.web || '') ? c.web : '';
    const act = (href, icon, label, color, ext) => (href ? `<a class="qa" style="--lc:var(--f-${color})" href="${E(href)}" ${ext ? 'target="_blank" rel="noopener"' : ''}><i>${icon}</i><span>${label}</span></a>` : `<span class="qa off" aria-disabled="true"><i>${icon}</i><span>${label}</span></span>`);
    root.innerHTML = `<div class="v-clientes det">
      <a class="crumb only-d" href="#clientes" data-go="clientes">${A.icon('back')}Clientes</a>
      <header class="hd">${A.avatar(c.nombre, 'lg')}
        <div class="hd-id"><h1 class="lt">${E(c.nombre)}</h1><p class="rz">${E(c.razon || c.industria || '')}</p>
          <div class="hd-meta"><label class="pill est st" style="${estVars(c.estado)}" title="Cambiar estado">${E(c.estado)}${A.icon('down')}<select data-estado-sel aria-label="Estado comercial">${A.ESTADOS_CLIENTE.map((s) => `<option ${s === c.estado ? 'selected' : ''}>${E(s)}</option>`).join('')}</select></label>
            <span class="ct num">${E(c.telefono || '')}</span><span class="ct">${E(c.correo || '')}</span></div></div>
        <nav class="qas" aria-label="Acciones rápidas">${act(tel.length === 10 ? 'tel:+52' + tel : '', A.icon('phone'), 'Llamar', 'green')}${act(c.correo ? 'mailto:' + c.correo : '', A.icon('mail'), 'Correo', 'blue')}${act(tel.length === 10 ? 'https://wa.me/52' + tel : '', CHAT, 'WhatsApp', 'green', true)}${web ? act(web, A.icon('globe'), 'Sitio web', 'indigo', true) : ''}</nav>
      </header>
      <div class="wgs">
        ${wg('w-teal', 'dollar', S ? 'Vendido' : 'Ingresos contratados', $(st.contratado), st.ps.length ? `${st.activos} ${st.activos === 1 ? 'proyecto activo' : 'proyectos activos'} de ${st.ps.length}` : 'Sin proyectos')}
        ${wg('w-green', 'tick', 'Cobrado', $(st.cobrado), (st.contratado ? A.fmt.pct(st.cobrado / st.contratado) + ' de lo contratado' : 'Sin cobros') + (st.mrr ? `<span class="only-d"> · ${$(st.mrr)} al mes</span>` : ''))}
        ${wg(st.vencido ? 'w-red' : st.saldo ? 'w-orange' : 'w-dark', 'clock', S ? 'Te debe' : 'Por cobrar', $(st.saldo), st.vencido ? $(st.vencido) + ' vencido' : st.saldo ? (S ? 'Regístralo al cobrar' : 'Al corriente') : 'Sin saldo')}
        ${S ? '' : wg('w-purple', 'chart', 'Margen', st.margen == null ? '—' : A.fmt.pct(st.margen), st.margen == null ? 'Sin proyectos' : $(st.utilidad) + ' de utilidad')}
      </div>
      <div class="secnav">${A.seg('sec', secs, sec)}</div>
      <section class="body">${SEC[sec](c, st, items)}</section></div>`;

    const nav = root.querySelector('.secnav'), on = nav.querySelector('.on'); if (on) { const r = on.getBoundingClientRect(), n = nav.getBoundingClientRect(); nav.scrollLeft += r.left - n.left - (n.width - r.width) / 2; }
    root.firstElementChild.addEventListener('click', (e) => {
      const b = e.target.closest('[data-seg="sec"] button'), go = e.target.closest('[data-sec]'), f = e.target.closest('[data-actf]');
      if (b) { u.sec = b.dataset.v; A.render(); } else if (go) { u.sec = go.dataset.sec; A.render(); }
      else if (f) { u.actF = f.dataset.actf; A.render(); }
      else if (e.target.closest('[data-edit]')) edit(c);
      else if (e.target.closest('[data-log]')) logSheet(c);
    });
    root.querySelector('[data-estado-sel]').addEventListener('change', (e) => { c.estado = e.target.value; A.commit('Estado cambiado a ' + c.estado, { tipo: 'nota', clienteId: c.id }); A.toast('Estado: ' + c.estado); });
    const ta = root.querySelector('[data-notas]');
    if (ta) {
      const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.max(160, ta.scrollHeight + 2) + 'px'; }; fit(); ta.addEventListener('input', fit);
      ta.addEventListener('blur', () => { const v = ta.value.trim(); if (v !== (c.notas || '')) { c.notas = v; A.commit(); A.toast('Notas guardadas'); } });
    }
  }
  function edit(c) {
    A.sheet({ title: 'Editar cliente', ok: 'Guardar', html: A.form(FIELDS(), c), onOk(el) {
      const v = A.readForm(el); if (!v.nombre) { A.toast('Escribe el nombre comercial'); return false; }
      const prev = c.estado; Object.assign(c, v);
      A.commit(prev !== c.estado ? 'Estado cambiado a ' + c.estado : 'Datos del cliente actualizados', { tipo: 'nota', clienteId: c.id });
    } });
  }
  function logSheet(c) {
    A.sheet({ title: 'Registrar interacción', ok: 'Guardar', html: A.form([
      { name: 'tipo', label: 'Tipo', type: 'select', options: [['llamada', 'Llamada'], ['correo', 'Correo'], ['reunion', 'Reunión'], ['nota', 'Nota']] }, { name: 'fecha', label: 'Fecha', type: 'date' }, '—',
      { name: 'texto', label: 'Qué pasó', type: 'textarea', placeholder: 'Acuerdos, pendientes, siguiente paso…' }], { tipo: 'llamada', fecha: A.today() }), onOk(el) {
      const v = A.readForm(el); if (!v.texto) { A.toast('Describe la interacción'); return false; }
      A.ui.clientes.sec = 'actividad'; A.ui.clientes.actF = '';
      A.commit(v.texto, { tipo: v.tipo, clienteId: c.id, fecha: v.fecha || A.today(), autorId: A.data.equipo[0].id }); A.toast('Interacción registrada');
    } });
  }

  A.view('clientes', { title: 'Clientes', icon: 'people',
    render(root, param) { if (param) detail(root, param); else index(root); },
    add() {
      A.sheet({ title: 'Nuevo cliente', ok: 'Crear', html: A.form(FIELDS(), { estado: 'Prospecto', ejecutivoId: A.data.equipo[0].id }), onOk(el) {
        const v = A.readForm(el); if (!v.nombre) { A.toast('Escribe el nombre comercial'); return false; }
        const c = Object.assign({ id: A.id('c'), registro: A.today(), notas: '', razon: '', estado: 'Cliente activo', ejecutivoId: A.data.equipo[0].id }, v);
        A.data.clientes.push(c); A.commit('Cliente registrado: ' + c.nombre, { tipo: 'nota', clienteId: c.id }); A.go('clientes', c.id);
      } });
    },
  });
})();
