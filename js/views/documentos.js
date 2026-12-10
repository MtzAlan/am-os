/* Documentos — repositorio por cliente y proyecto, al estilo de Archivos / Finder.
   Prototipo sin servidor: se registran metadatos y enlaces; no hay carga ni descarga de archivos. */
(function () {
  const TIPOS = ['Contrato', 'Propuesta', 'Cotización', 'Factura', 'Diseño', 'Documentación técnica', 'Manual', 'Entregable', 'Referencia'];
  const FORMATO = { pdf: 'PDF', fig: 'Figma', zip: 'Archivo ZIP', link: 'Enlace', doc: 'Registro sin archivo' };
  const TIPO = { Contrato: ['doc', 'indigo'], Propuesta: ['sparkles', 'blue'], 'Cotización': ['dollar', 'orange'], Factura: ['card', 'green'], 'Diseño': ['layers', 'purple'], 'Documentación técnica': ['cpu', 'teal'], Manual: ['list', 'brown'], Entregable: ['box', 'pink'], Referencia: ['paperclip', 'gray'] };
  const EXTC = { pdf: 'red', fig: 'purple', zip: 'brown', link: 'blue' };
  const tc = (t) => 'var(--f-' + (TIPO[t] || ['', 'gray'])[1] + ')';
  const tlead = (t, cls) => `<span class="lead ${cls || ''}" style="--lc:${tc(t)}">${A.icon((TIPO[t] || ['doc'])[0])}</span>`;
  const tdot = (t) => `<i class="dot" style="--lc:${tc(t)}"></i>`;
  const cliColor = (id) => A.palette[Math.max(0, A.data.clientes.findIndex((c) => c.id === id)) % 9];
  const pl = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
  const opts = (list, v) => list.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${A.esc(ov)}" ${String(ov) === String(v ?? '') ? 'selected' : ''}>${A.esc(ol)}</option>`; }).join('');
  const FOLDER = '<svg class="fo" viewBox="0 0 64 52" aria-hidden="true"><path class="b" d="M3 9a6 6 0 0 1 6-6h14.500a4 4 0 0 1 3 1.300L30.500 9H55a6 6 0 0 1 6 6v6H3z"/><path class="f" d="M3 19a5 5 0 0 1 5-5h48a5 5 0 0 1 5 5v24a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z"/></svg>';
  const fico = (d, cls) => `<span class="fi ${cls || ''}" style="--xc:var(--f-${EXTC[d.ext] || 'gray'})"><svg viewBox="0 0 32 40" aria-hidden="true"><path class="pg" d="M4.500 3.500a3 3 0 0 1 3-3H19l8.500 8.500v27.500a3 3 0 0 1-3 3h-17a3 3 0 0 1-3-3z"/><path class="fd" d="M19 .5V6a3 3 0 0 0 3 3h5.500"/></svg>${d.ext === 'link' ? A.icon('link') : d.ext && d.ext !== 'doc' ? `<b>${A.esc(d.ext.toUpperCase())}</b>` : ''}</span>`;
  const meta = (d) => ({ tipo: 'documento', clienteId: d.clienteId || '', proyectoId: d.proyectoId || '' });
  const proyDe = (d) => (d.proyectoId && A.get.proyecto(d.proyectoId) ? A.name.proyecto(d.proyectoId) : 'General');
  const bytes = (s) => { const m = /([\d.]+)\s*(KB|MB|GB)/i.exec(s || ''); return m ? Number(m[1]) * { KB: 1, MB: 1024, GB: 1048576 }[m[2].toUpperCase()] : -1; };
  const SORT = { nombre: (d) => d.nombre.toLowerCase(), tipo: (d) => d.tipo, cliente: (d) => A.name.cliente(d.clienteId).toLowerCase(), proyecto: (d) => proyDe(d).toLowerCase(), fecha: (d) => d.fecha, peso: (d) => bytes(d.peso), visible: (d) => (d.visibleCliente ? 1 : 0) };

  function scope(param) {
    if (!param) return {};
    const [c, ...r] = param.split('-'), cl = A.get.cliente(c), sub = r.join('-');
    if (!cl || (sub && sub !== 'general' && !(A.get.proyecto(sub) && A.get.proyecto(sub).clienteId === c))) return { bad: true };
    return { cl, sub };
  }
  const inScope = (sc) => A.data.documentos.filter((d) => !sc.cl || (d.clienteId === sc.cl.id && (!sc.sub || (sc.sub === 'general' ? !A.get.proyecto(d.proyectoId) : d.proyectoId === sc.sub))));

  /* ---------- piezas ---------- */
  function folders(items) { // [{go, nombre, n, nota}]
    return `<div class="folders">${items.map((f) => `<a class="fd-i" data-go="${f.go}" href="#${f.go}" style="--fc:${f.c || 'var(--f-blue)'}">${FOLDER}<span class="nm">${A.esc(f.nombre)}</span><span class="ct">${f.n ? pl(f.n, 'documento', 'documentos') : 'Vacía'}</span></a>`).join('')}</div>`;
  }
  function docs(list, o = {}) { // tabla ordenable o cuadrícula en Mac; lista en iPhone
    const u = A.ui.documentos, k = SORT[u.sort] ? u.sort : 'fecha', f = SORT[k];
    list = list.slice().sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * u.dir || a.nombre.localeCompare(b.nombre); });
    if (!list.length) return `<div class="group">${A.empty('doc', o.vacio || 'Sin documentos', o.vacioTxt || 'Registra uno con el botón +.')}</div>`;
    const th = (key, l, cls) => `<th data-sort="${key}" class="${cls || ''} ${k === key ? 'sorted' : ''}" aria-sort="${k === key ? (u.dir > 0 ? 'ascending' : 'descending') : 'none'}">${l}${k === key ? `<span class="ar">${u.dir > 0 ? '↑' : '↓'}</span>` : ''}</th>`;
    const vis = (d) => (d.visibleCliente ? `<span class="vis">${A.icon('eye')}Visible</span>` : `<span class="vis no">${A.icon('shield')}Interno</span>`);
    const mac = u.modo === 'iconos'
      ? `<div class="grid">${list.map((d) => `<button class="it" data-doc="${d.id}">${fico(d, 'lg')}<span class="nm">${A.esc(d.nombre)}</span><span class="ct">${A.esc(d.tipo)} · ${A.esc(A.fmt.date(d.fecha))}</span>${d.visibleCliente ? '' : '<span class="ct faint">Interno</span>'}</button>`).join('')}</div>`
      : `<div class="table-wrap"><table class="t"><thead><tr>${th('nombre', 'Nombre')}${th('tipo', 'Tipo')}${o.sinCliente ? '' : th('cliente', 'Cliente')}${o.sinProyecto ? '' : th('proyecto', 'Proyecto')}${th('fecha', 'Fecha', 'n')}${th('peso', 'Tamaño', 'n')}${th('visible', 'Portal')}</tr></thead><tbody>${list.map((d) => `<tr data-doc="${d.id}" tabindex="0">
          <td><div class="dn">${fico(d)}<b class="clip">${A.esc(d.nombre)}</b></div></td><td class="muted clip">${tdot(d.tipo)}${A.esc(d.tipo)}</td>${o.sinCliente ? '' : `<td class="muted clip">${A.esc(A.name.cliente(d.clienteId))}</td>`}${o.sinProyecto ? '' : `<td class="muted clip">${A.esc(proyDe(d))}</td>`}
          <td class="n muted">${A.esc(A.fmt.date(d.fecha))}</td><td class="n muted">${A.esc(d.peso || '—')}</td><td>${vis(d)}</td></tr>`).join('')}</tbody></table></div>`;
    const phone = `<div class="group">${list.map((d) => `<button class="row" data-doc="${d.id}">${fico(d)}<div class="grow"><div class="t clip">${A.esc(d.nombre)}</div><div class="s clip">${tdot(d.tipo)}${A.esc([d.tipo, o.sinCliente ? (o.sinProyecto ? '' : proyDe(d)) : A.name.cliente(d.clienteId)].filter(Boolean).join(' · '))}</div></div><span class="v small">${A.esc(A.fmt.date(d.fecha))}${d.visibleCliente ? '' : '<br><span class="faint xs">Interno</span>'}</span>${A.icon('chev', 'chev')}</button>`).join('')}</div>`;
    return `<div class="only-d">${mac}</div><div class="only-m">${phone}</div>`;
  }

  /* ---------- vista ---------- */
  function render(root, param) {
    const u = A.ui.documentos, sc = scope(param), all = A.data.documentos, h = A.today();
    if (param && sc.bad) {
      const d = A.get.documento(param);
      if (d) { setTimeout(() => { A.go('documentos', d.clienteId ? d.clienteId + (d.proyectoId ? '-' + d.proyectoId : '-general') : ''); openDoc(d.id); }); root.innerHTML = '<div class="v-documentos"><h1 class="lt">Documentos</h1></div>'; return; }
      root.innerHTML = `<div class="v-documentos"><h1 class="lt">Documentos</h1><div class="group">${A.empty('folder', 'No encontramos esa carpeta', 'Puede que el cliente o el proyecto ya no existan.')}</div><p style="margin-top:16px"><button class="btn" data-go="documentos">Ver todos los documentos</button></p></div>`; return;
    }
    const q = u.q.trim().toLowerCase(), base = inScope(sc);
    const list = base.filter((d) => (!u.tipo || d.tipo === u.tipo) && (!q || (d.nombre + ' ' + d.tipo + ' ' + A.name.cliente(d.clienteId) + ' ' + proyDe(d)).toLowerCase().includes(q)));
    const filtrando = !!(q || u.tipo), tOpts = { sinCliente: !!sc.cl, sinProyecto: !!sc.sub };
    const internos = base.filter((d) => !d.visibleCliente).length;
    let title = 'Documentos', sub, crumb = '', body;
    if (!sc.cl) sub = `${pl(all.length, 'documento', 'documentos')} de ${pl(new Set(all.map((d) => d.clienteId)).size, 'cliente', 'clientes')} · ${internos ? pl(internos, 'interno, oculto', 'internos, ocultos') + ' en el portal' : 'todos visibles en el portal'}`;
    else {
      title = sc.sub ? (sc.sub === 'general' ? 'General' : A.name.proyecto(sc.sub)) : sc.cl.nombre;
      sub = base.length ? `${pl(base.length, 'documento', 'documentos')} · ${pl(base.length - internos, 'visible', 'visibles')} en el portal del cliente${internos ? ' · ' + pl(internos, 'interno', 'internos') : ''}` : 'Carpeta vacía';
      crumb = `<nav class="crumb" aria-label="Ruta"><a data-go="documentos" href="#documentos">Documentos</a>${A.icon('chev')}${sc.sub ? `<a data-go="documentos-${sc.cl.id}" href="#documentos-${sc.cl.id}">${A.esc(sc.cl.nombre)}</a>${A.icon('chev')}<span>${A.esc(title)}</span>` : `<span>${A.esc(title)}</span>`}</nav>`;
    }
    if (filtrando) body = `<div class="cap">${pl(list.length, 'resultado', 'resultados')}${sc.cl ? ' en ' + A.esc(title) : ''}</div>${docs(list, Object.assign({ vacio: 'Sin resultados', vacioTxt: 'Prueba con otro nombre o quita el filtro de tipo.' }, tOpts))}`;
    else if (sc.sub) body = docs(list, Object.assign({ vacio: 'Carpeta vacía', vacioTxt: 'Registra un documento con el botón +; quedará en esta carpeta.' }, tOpts));
    else if (sc.cl) {
      const ps = A.data.proyectos.filter((p) => p.clienteId === sc.cl.id), gen = base.filter((d) => !A.get.proyecto(d.proyectoId)).length;
      body = folders(ps.map((p) => ({ go: `documentos-${sc.cl.id}-${p.id}`, nombre: p.nombre, c: A.SERV_COLOR[p.servicio], n: base.filter((d) => d.proyectoId === p.id).length })).concat({ go: `documentos-${sc.cl.id}-general`, nombre: 'General', c: 'var(--f-gray)', n: gen })) + `<div class="cap">Todo lo de ${A.esc(sc.cl.nombre)}</div>` + docs(list, { sinCliente: true, vacio: 'Sin documentos', vacioTxt: 'Este cliente aún no tiene documentos registrados.' });
    } else if (u.vista === 'tipo') body = TIPOS.concat([...new Set(all.map((d) => d.tipo))].filter((t) => !TIPOS.includes(t))).map((t) => [t, list.filter((d) => d.tipo === t)]).filter((x) => x[1].length).map(([t, l]) => `<div class="cap tcap">${tlead(t)}${A.esc(t)} <span class="faint">${l.length}</span></div>${docs(l)}`).join('');
    else if (u.vista === 'recientes') body = [['Últimos 7 días', (d) => d.fecha >= A.addDays(h, -7)], ['Últimos 30 días', (d) => d.fecha < A.addDays(h, -7) && d.fecha >= A.addDays(h, -30)], ['Anteriores', (d) => d.fecha < A.addDays(h, -30)]].map(([l, f]) => [l, list.filter(f)]).filter((x) => x[1].length).map(([l, x]) => `<div class="cap">${l} · ${x.length}</div>${docs(x)}`).join('');
    else {
      const cs = A.data.clientes.map((c) => ({ go: 'documentos-' + c.id, nombre: c.nombre, c: cliColor(c.id), n: all.filter((d) => d.clienteId === c.id).length })).filter((c) => c.n);
      body = folders(cs) + '<div class="cap">Agregados recientemente</div>' + docs(all.slice().sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).slice(0, 6));
    }
    if (!body) body = `<div class="group">${A.empty('doc', 'Sin documentos', 'Registra el primero con el botón +.')}</div>`;
    root.innerHTML = `<div class="v-documentos">${crumb}<h1 class="lt">${A.esc(title)}</h1><p class="lt-sub">${A.esc(sub)}</p>
      ${sc.sub ? '' : `<div class="wg"><div class="widget w-teal"><span class="l">${A.icon('doc')}Documentos</span><span class="v">${base.length}</span><span class="d">${sc.cl ? pl(new Set(base.map((d) => d.proyectoId || 'g')).size, 'carpeta', 'carpetas') : 'de ' + pl(new Set(all.map((d) => d.clienteId)).size, 'cliente', 'clientes')}</span></div><div class="widget w-green"><span class="l">${A.icon('eye')}Visibles en el portal</span><span class="v">${base.length - internos}</span><span class="d">${sc.cl ? 'los ve ' + A.esc(sc.cl.nombre) : 'compartidos con clientes'}</span></div><div class="widget w-indigo"><span class="l">${A.icon('shield')}Internos</span><span class="v">${internos}</span><span class="d">solo para tu equipo</span></div><div class="widget w-orange"><span class="l">${A.icon('calendar')}Últimos 30 días</span><span class="v">${base.filter((d) => d.fecha >= A.addDays(h, -30)).length}</span><span class="d">agregados recientemente</span></div></div>`}
      <div class="tools">${sc.cl ? '' : A.seg('vista', [['cliente', 'Por cliente'], ['tipo', 'Por tipo'], ['recientes', 'Recientes']], u.vista)}
        <input class="field q" type="search" placeholder="Buscar${sc.cl ? ' en ' + A.esc(title) : ' documentos'}" value="${A.esc(u.q)}" aria-label="Buscar documentos">
        <select class="field" data-tipo aria-label="Filtrar por tipo">${opts([['', 'Todos los tipos']].concat(TIPOS), u.tipo)}</select>
        <span class="grow only-d"></span><span class="only-d">${A.seg('modo', [['lista', 'Lista'], ['iconos', 'Iconos']], u.modo)}</span></div>
      ${body}<p class="foot-note">Aquí se registran y clasifican los documentos; los archivos viven en su enlace de origen.</p></div>`;
    const el = root.firstElementChild;
    if (u._focus) { const i = el.querySelector('.q'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); u._focus = 0; }
    el.addEventListener('input', (e) => { if (e.target.matches('.q')) { u.q = e.target.value; u._focus = 1; A.render(); } });
    el.addEventListener('change', (e) => { if (e.target.matches('[data-tipo]')) { u.tipo = e.target.value; A.render(); } });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('tr[data-doc]')) openDoc(e.target.dataset.doc); });
    el.addEventListener('click', (e) => {
      const s = e.target.closest('[data-seg] button'), th = e.target.closest('th[data-sort]'), d = e.target.closest('[data-doc]');
      if (s) { u[s.parentNode.dataset.seg] = s.dataset.v; A.render(); }
      else if (th) { if (u.sort === th.dataset.sort) u.dir = -u.dir; else { u.sort = th.dataset.sort; u.dir = ['fecha', 'peso', 'visible'].includes(u.sort) ? -1 : 1; } A.render(); }
      else if (d) openDoc(d.dataset.doc);
    });
  }

  /* ---------- detalle en hoja ---------- */
  function docHtml(d, del) {
    const c = A.get.cliente(d.clienteId), p = A.get.proyecto(d.proyectoId), url = /^https:\/\//i.test(d.url || '') ? d.url : '';
    const r = (l, v, i, co) => `<div class="row has-lead"><span class="lead" style="--lc:var(--f-${co})">${A.icon(i)}</span><span class="t">${l}</span><span class="v">${v}</span></div>`;
    return `<div class="v-documentos-s"><div class="hero">${fico(d, 'xl')}<h3>${A.esc(d.nombre)}</h3><p class="muted small">${tdot(d.tipo)}${A.esc(d.tipo)} · ${A.esc(A.fmt.date(d.fecha, true))}</p></div>
      <div class="group">${c ? `<button class="row has-lead" data-go="clientes-${c.id}"><span class="lead cyan">${A.icon('people')}</span><span class="t">Cliente</span><span class="v">${A.esc(c.nombre)}</span>${A.icon('chev', 'chev')}</button>` : r('Cliente', 'Sin cliente', 'people', 'cyan')}
        ${p ? `<button class="row has-lead" data-go="proyectos-${p.id}"><span class="lead" style="--lc:${A.SERV_COLOR[p.servicio] || 'var(--f-indigo)'}">${A.icon('folder')}</span><span class="t">Proyecto</span><span class="v">${A.esc(p.nombre)}</span>${A.icon('chev', 'chev')}</button>` : r('Proyecto', 'General', 'folder', 'gray')}</div>
      <div class="group"><div class="row has-lead">${tlead(d.tipo)}<span class="t">Tipo</span><span class="v">${A.esc(d.tipo)}</span></div>${r('Formato', A.esc(FORMATO[d.ext] || (d.ext || '').toUpperCase() || '—'), 'doc', EXTC[d.ext] || 'gray')}${r('Fecha', A.esc(A.fmt.date(d.fecha, true)), 'calendar', 'red')}${r('Tamaño', A.esc(d.peso || '—'), 'box', 'brown')}
        ${url ? `<a class="row has-lead" href="${A.esc(url)}" target="_blank" rel="noopener noreferrer"><span class="lead">${A.icon('link')}</span><span class="t">Enlace</span><span class="v acc clip">${A.esc(url.replace(/^https:\/\//i, ''))}</span></a>` : r('Enlace', '<span class="faint">Sin enlace registrado</span>', 'link', 'blue')}</div>
      <div class="group"><div class="row has-lead"><span class="lead ${d.visibleCliente ? 'green' : 'gray'}">${A.icon('eye')}</span><div class="grow"><div class="t">Visible en el portal del cliente</div><div class="s">${d.visibleCliente ? (c ? A.esc(c.nombre) + ' lo ve en su portal.' : 'Se muestra en el portal.') : 'Solo lo ve tu equipo.'}</div></div><button class="sw ${d.visibleCliente ? 'on' : ''}" role="switch" aria-checked="${!!d.visibleCliente}" aria-label="Visible en el portal del cliente" data-vis></button></div></div>
      <div class="group">${del ? `<div class="row"><span class="t grow">¿Eliminar este registro?</span><button class="btn plain" data-delx>Cancelar</button><button class="btn danger" data-delok>Eliminar</button></div>` : `<button class="row" data-edit><span class="t acc">Editar datos</span></button><button class="row" data-del><span class="t down">Eliminar documento</span></button>`}</div></div>`;
  }
  function openDoc(id) {
    let del = false;
    A.sheet({ title: 'Documento', html: '', onOpen(el, close) {
      const paint = () => { const d = A.get.documento(id); if (!d) return close(); el.innerHTML = docHtml(d, del); };
      paint();
      el.addEventListener('click', (e) => {
        const d = A.get.documento(id), b = (s) => e.target.closest(s); if (!d) return;
        if (b('[data-go]')) return close();
        if (b('[data-vis]')) { d.visibleCliente = !d.visibleCliente; A.commit(`“${d.nombre}” ${d.visibleCliente ? 'ahora es visible en el portal del cliente' : 'dejó de mostrarse en el portal del cliente'}`, meta(d)); paint(); }
        else if (b('[data-edit]')) { close(); form(d); }
        else if (b('[data-del]')) { del = true; paint(); }
        else if (b('[data-delx]')) { del = false; paint(); }
        else if (b('[data-delok]')) { A.data.documentos = A.data.documentos.filter((x) => x !== d); close(); A.commit('Documento eliminado: ' + d.nombre, meta(d)); A.toast('Documento eliminado'); }
      });
    } });
  }

  /* ---------- registrar / editar ---------- */
  function form(d, pre) {
    const v = d ? Object.assign({}, d, { visible: d.visibleCliente ? 'si' : 'no' }) : Object.assign({ tipo: 'Contrato', fecha: A.today(), visible: 'no', clienteId: A.data.clientes[0].id, proyectoId: '' }, pre);
    const pOpts = (cid) => [['', 'General']].concat(A.data.proyectos.filter((p) => p.clienteId === cid).map((p) => [p.id, p.nombre]));
    A.sheet({ title: d ? 'Editar documento' : 'Registrar documento', ok: d ? 'Guardar' : 'Registrar', html: A.form([
      { name: 'nombre', label: 'Nombre', placeholder: 'Contrato de servicios' }, { name: 'tipo', label: 'Tipo', type: 'select', options: TIPOS.includes(v.tipo) ? TIPOS : TIPOS.concat(v.tipo) }, '—',
      { name: 'clienteId', label: 'Cliente', type: 'select', options: A.data.clientes.map((c) => [c.id, c.nombre]) }, { name: 'proyectoId', label: 'Proyecto', type: 'select', options: pOpts(v.clienteId) }, { name: 'fecha', label: 'Fecha', type: 'date' }, '—',
      { name: 'url', label: 'Enlace', type: 'url', placeholder: 'https:// (opcional)' }, { name: 'visible', label: 'Visible para el cliente', type: 'select', options: [['no', 'No, solo interno'], ['si', 'Sí, en su portal']] },
    ], v) + '<p class="foot-note">Se guarda el registro y su enlace; este prototipo no almacena archivos.</p>',
      onOpen(el) { el.querySelector('[name=clienteId]').addEventListener('change', (e) => { el.querySelector('[name=proyectoId]').innerHTML = opts(pOpts(e.target.value), ''); }); },
      onOk(el) {
        const f = A.readForm(el);
        if (!f.nombre) { A.toast('Escribe el nombre del documento'); el.querySelector('[name=nombre]').focus(); return false; }
        if (f.url && !/^https:\/\/\S+\.\S+/i.test(f.url)) { A.toast('El enlace debe empezar con https://'); el.querySelector('[name=url]').focus(); return false; }
        const x = d || { id: A.id('d'), peso: '—' };
        const ext = f.url ? (/\.pdf($|\?)/i.test(f.url) ? 'pdf' : /figma\.com|\.fig($|\?)/i.test(f.url) ? 'fig' : /\.zip($|\?)/i.test(f.url) ? 'zip' : 'link') : (d && d.ext && !(d.url && d.ext === 'link') ? d.ext : 'doc');
        Object.assign(x, { nombre: f.nombre, tipo: f.tipo, clienteId: f.clienteId, proyectoId: f.proyectoId, fecha: f.fecha || A.today(), url: f.url, visibleCliente: f.visible === 'si', ext: d && f.url === (d.url || '') ? d.ext : ext });
        if (!d) A.data.documentos.push(x);
        A.commit((d ? 'Documento actualizado: ' : 'Documento registrado: ') + x.nombre, meta(x)); A.toast(d ? 'Cambios guardados' : 'Documento registrado');
      } });
  }

  A.view('documentos', { title: 'Documentos', icon: 'doc', render,
    add(param) { const sc = scope(param); form(null, sc.cl ? { clienteId: sc.cl.id, proyectoId: sc.sub && sc.sub !== 'general' ? sc.sub : '' } : {}); },
  });
  Object.assign(A.ui.documentos, Object.assign({ vista: 'cliente', modo: 'lista', q: '', tipo: '', sort: 'fecha', dir: -1 }, A.ui.documentos));
})();
