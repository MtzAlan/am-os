/* Portal de cliente — vista previa de lo que ve cada cliente.
   Regla de seguridad: todo se filtra por el cliente elegido y nunca se usan costos, márgenes, riesgos,
   notas internas, tareas, historial interno ni documentos con visibleCliente = false. */
(function () {
  const ESTADO = { 'Planeación': ['En planeación', ''], 'Por iniciar': ['Por iniciar', ''], 'En desarrollo': ['En desarrollo', 'blue'], 'En revisión': ['En revisión final', 'purple'], 'Esperando al cliente': ['Esperamos tu respuesta', 'orange'], 'En pausa': ['En pausa', ''], Finalizado: ['Entregado', 'green'], Cancelado: ['Cancelado', ''] };
  const ENTREGABLE = { Aprobado: ['Aprobado', 'green'], Entregado: ['Entregado', 'blue'], 'En curso': ['En preparación', ''], Pendiente: ['Pendiente', ''], Bloqueado: ['En espera', 'orange'] };
  const SOLICITUD = { Abierta: ['Recibida', 'blue'], 'En revisión': ['En revisión', 'purple'], Resuelta: ['Resuelta', 'green'] };
  const FACTURA = { Enviada: ['Por pagar', 'blue'], Parcial: ['Pago parcial', 'orange'], Vencida: ['Vencida', 'red'], Pagada: ['Pagada', 'green'] };
  const PEND = ['Solicitado', 'En revisión'];
  const ENT_LEAD = { Aprobado: ['tick', 'green'], Entregado: ['send', 'blue'], 'En curso': ['clock', 'orange'], Pendiente: ['calendar', 'gray'], Bloqueado: ['alert', 'orange'] };
  const SOL_LEAD = { Abierta: ['mail', 'blue'], 'En revisión': ['eye', 'purple'], Resuelta: ['tick', 'green'] };
  const TIPO = { Contrato: ['doc', 'indigo'], Propuesta: ['sparkles', 'blue'], 'Cotización': ['dollar', 'orange'], Factura: ['card', 'green'], 'Diseño': ['layers', 'purple'], Manual: ['list', 'brown'], Entregable: ['box', 'pink'] };
  const lead = (m, k) => { const [i, c] = m[k] || ['doc', 'gray']; return `<span class="lead ${c}">${A.icon(i)}</span>`; };
  const sc = (p) => (p.estado === 'Finalizado' ? 'var(--f-green)' : A.SERV_COLOR[p.servicio] || 'var(--f-blue)');
  const pl = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
  const pill = (map, k) => A.pill((map[k] || [k])[0], (map[k] || [])[1] || '');
  const nombrePila = (s) => String(s || '').replace(/^(\S+\.\s*)+/, '').split(/\s+/)[0] || 'cliente';
  const opts = (list, v) => list.map(([ov, ol]) => `<option value="${A.esc(ov)}" ${ov === v ? 'selected' : ''}>${A.esc(ol)}</option>`).join('');

  // Todo lo que el portal puede mostrar sale de aquí, ya filtrado por cliente.
  function datos(c) {
    const ps = A.data.proyectos.filter((p) => p.clienteId === c.id), ids = ps.map((p) => p.id);
    const fs = A.data.facturas.filter((f) => f.clienteId === c.id && f.estado !== 'Borrador');
    return { ps, cambios: A.data.cambios.filter((k) => ids.includes(k.proyectoId)), docs: A.data.documentos.filter((d) => d.clienteId === c.id && d.visibleCliente === true),
      sols: A.data.solicitudes.filter((s) => s.clienteId === c.id), fs, pagos: A.data.pagos.filter((g) => fs.some((f) => f.id === g.facturaId)) };
  }
  const hitos = (p) => (p.alcance && p.alcance.hitos) || [];
  const proximo = (p) => hitos(p).filter((x) => !x.hecho).sort((a, b) => (a.fecha < b.fecha ? -1 : 1))[0];
  const entrega = (p) => (p.estado === 'Finalizado' ? 'Entregado el ' + A.fmt.date(p.entrega) : 'Entrega prevista: ' + A.fmt.date(p.entrega));

  /* ---------- secciones ---------- */
  function secProyectos(c, d, u) {
    const p = d.ps.find((x) => x.id === u.proy);
    if (p) return proyecto(p);
    const pend = d.cambios.filter((k) => PEND.includes(k.estado)).length, venc = d.fs.filter((f) => A.calc.factEstado(f) === 'Vencida'), espera = d.ps.filter((x) => x.estado === 'Esperando al cliente');
    const av = [pend ? ['cambios', 'edit orange', pl(pend, 'cambio espera', 'cambios esperan') + ' tu aprobación', 'Revisa el impacto en tiempo y precio'] : 0,
      venc.length ? ['facturas', 'card red', pl(venc.length, 'factura vencida', 'facturas vencidas'), 'Saldo de ' + A.fmt.money(A.sum(venc, A.calc.factSaldo))] : 0,
      espera.length ? ['solicitudes', 'mail blue', 'Necesitamos información tuya', espera.map((x) => x.nombre).join(', ')] : 0].filter(Boolean);
    return `${av.length ? `<div class="cap">Pendiente de tu parte</div><div class="group">${av.map(([s, i, t, x]) => `<button class="row has-lead" data-sec="${s}"><span class="lead ${i.split(' ')[1]}">${A.icon(i.split(' ')[0])}</span><div class="grow"><div class="t">${A.esc(t)}</div><div class="s clip">${A.esc(x)}</div></div>${A.icon('chev', 'chev')}</button>`).join('')}</div>` : ''}
      <div class="cap">Tus proyectos</div><div class="group">${d.ps.map((x) => { const late = A.calc.proyAtrasado(x), nx = proximo(x), fin = x.estado === 'Finalizado';
        return `<button class="row pr" data-proy="${x.id}">${A.chart.ring(x.avance, { size: 58, stroke: 6.5, color: sc(x) })}<div class="grow"><div class="t">${A.esc(x.nombre)}</div><div class="s">${A.esc(entrega(x))}${late ? ' <span class="warn">· con retraso</span>' : ''}</div>${nx ? `<div class="s">Próximo paso: ${A.esc(nx.t)}</div>` : ''}<div class="pl">${pill(ESTADO, x.estado)}</div></div>${A.icon('chev', 'chev')}</button>`; }).join('')}</div>`;
  }
  function proyecto(p) {
    const h = A.today(), hs = hitos(p), nx = proximo(p), late = A.calc.proyAtrasado(p), inc = (p.alcance && p.alcance.incluye) || [];
    return `<button class="bk" data-proy="">${A.icon('back')}Todos los proyectos</button>
      <div class="ph">${A.chart.ring(p.avance, { size: 96, stroke: 10, color: sc(p) })}<div class="grow"><h3>${A.esc(p.nombre)}</h3><p class="muted">${A.esc(entrega(p))}${late ? ' <span class="warn">· con retraso</span>' : ''}</p><p class="pl">${pill(ESTADO, p.estado)}</p></div></div>
      ${p.alcance && p.alcance.vendido ? `<p class="lead-t">${A.esc(p.alcance.vendido)}</p>` : ''}
      <div class="cols c2"><div><div class="cap">Cronograma</div><div class="group pad">${hs.length ? `<div class="timeline">${hs.map((x) => { const st = x.hecho ? 'ok' : x.fecha < h ? 'late' : x === nx ? 'next' : ''; return `<div class="tl ${st}"><div class="t">${A.esc(x.t)}</div><div class="s">${A.esc(A.fmt.date(x.fecha))} · ${x.hecho ? 'Completado' : x.fecha < h ? '<span class="down">Con retraso</span>' : x === nx ? 'Siguiente, ' + A.esc(A.fmt.rel(x.fecha)) : 'Pendiente'}</div></div>`; }).join('')}</div>` : A.empty('calendar', 'Cronograma en preparación', 'Aquí verás las fechas clave del proyecto.')}</div></div>
      <div><div class="cap">Entregables</div><div class="group">${p.entregables && p.entregables.length ? p.entregables.map(entregable).join('') : A.empty('box', 'Aún no hay entregables', '')}</div>
      ${inc.length ? `<div class="cap">Qué incluye</div><div class="group pad"><ul class="inc">${inc.map((x) => `<li>${A.icon('tick')}${A.esc(x)}</li>`).join('')}</ul></div>` : ''}</div></div>`;
  }
  const entregable = (e) => `<div class="row has-lead">${lead(ENT_LEAD, e.estado)}<div class="grow"><div class="t">${A.esc(e.t)}</div><div class="s">${A.esc(A.fmt.date(e.fecha))}</div></div>${pill(ENTREGABLE, e.estado)}</div>`;
  function secEntregables(c, d) {
    const con = d.ps.filter((p) => p.entregables && p.entregables.length);
    return con.length ? con.map((p) => `<div class="cap"><i class="dot" style="--lc:${sc(p)}"></i>${A.esc(p.nombre)}</div><div class="group">${p.entregables.map(entregable).join('')}</div>`).join('') : `<div class="group">${A.empty('box', 'Aún no hay entregables', 'Aquí aparecerá cada entrega de tus proyectos.')}</div>`;
  }
  function secDocumentos(c, d) {
    const tipos = [...new Set(d.docs.map((x) => x.tipo))];
    const fila = (x) => { const url = /^https:\/\//i.test(x.url || '') ? x.url : '', in_ = `${lead(TIPO, x.tipo)}<div class="grow"><div class="t">${A.esc(x.nombre)}</div><div class="s">${A.esc([A.fmt.date(x.fecha), x.peso && x.peso !== '—' ? x.peso : '', x.ext && !['link', 'doc'].includes(x.ext) ? x.ext.toUpperCase() : ''].filter(Boolean).join(' · '))}</div></div>`;
      return url ? `<a class="row has-lead" href="${A.esc(url)}" target="_blank" rel="noopener noreferrer">${in_}<span class="v acc small">Abrir</span></a>` : `<div class="row has-lead">${in_}</div>`; };
    return tipos.length ? tipos.map((t) => `<div class="cap">${A.esc(t)}</div><div class="group">${d.docs.filter((x) => x.tipo === t).sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).map(fila).join('')}</div>`).join('') + '<p class="foot-note">Si necesitas una copia de algún documento, pídela en Solicitudes.</p>'
      : `<div class="group">${A.empty('doc', 'Aún no hay documentos', 'Aquí verás contratos, propuestas y entregables compartidos contigo.')}</div>`;
  }
  function secSolicitudes(c, d) {
    const act = d.ps.filter(A.calc.proyActivo), lista = act.length ? act : d.ps;
    return `<div class="cap">Nueva solicitud</div><div class="group form"><div class="frow"><label for="vp-sp">Proyecto</label><select id="vp-sp" data-sol-proy>${opts(lista.map((p) => [p.id, p.nombre]), '')}</select></div><div class="frow block"><label for="vp-st">¿Qué necesitas?</label><textarea id="vp-st" data-sol-txt placeholder="Cuéntanos con tus palabras. Te respondemos aquí mismo."></textarea></div></div>
      <div class="send"><button class="btn pri" data-sol-ok>Enviar solicitud</button></div>
      <div class="cap">Tus solicitudes</div><div class="group">${d.sols.length ? d.sols.slice().sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).map((s) => `<div class="row sol has-lead">${lead(SOL_LEAD, s.estado)}<div class="grow"><div class="t">${A.esc(s.texto)}</div><div class="s">${A.esc(A.name.proyecto(s.proyectoId))} · ${A.esc(A.fmt.rel(s.fecha))}</div></div>${pill(SOLICITUD, s.estado)}</div>`).join('') : A.empty('mail', 'Sin solicitudes', 'Cuando nos pidas algo, aquí verás en qué va.')}</div>`;
  }
  function secCambios(c, d, u) {
    const pend = d.cambios.filter((k) => PEND.includes(k.estado)), hist = d.cambios.filter((k) => !PEND.includes(k.estado));
    const card = (k) => { const p = A.get.proyecto(k.proyectoId), cf = u.confirm && u.confirm.id === k.id ? u.confirm.a : '';
      return `<div class="chg"><div class="top"><div class="grow"><h4>${A.esc(k.descripcion)}</h4><p class="s">${A.esc(p.nombre)} · solicitado ${A.esc(A.fmt.rel(k.fecha))}</p></div>${A.pill(k.estado === 'Solicitado' ? 'Por aprobar' : 'En revisión', k.estado === 'Solicitado' ? 'orange' : 'purple')}</div>
        <div class="imp"><div><span class="l"><span class="lead orange">${A.icon('clock')}</span>Tiempo adicional</span><b class="num">${k.impactoDias ? '+' + pl(k.impactoDias, 'día', 'días') : 'Sin cambio'}</b><span class="x">Nueva entrega: ${A.esc(A.fmt.date(A.addDays(p.entrega, k.impactoDias || 0)))}</span></div><div><span class="l"><span class="lead green">${A.icon('dollar')}</span>Costo adicional</span><b class="num">${k.impactoCosto ? '+' + A.fmt.money(k.impactoCosto) : 'Sin costo'}</b><span class="x">Se suma al precio del proyecto</span></div></div>
        ${cf ? `<div class="cf"><span class="grow">${cf === 'ok' ? '¿Aprobar este cambio? Se actualizan la fecha y el precio.' : '¿Rechazar este cambio? El proyecto sigue como está.'}</span><button class="btn" data-cf-x>Cancelar</button><button class="btn ${cf === 'ok' ? 'pri' : 'danger'}" data-cf-ok>${cf === 'ok' ? 'Sí, aprobar' : 'Sí, rechazar'}</button></div>` : `<div class="act"><button class="btn danger" data-chg="${k.id}" data-a="no">Rechazar</button><button class="btn pri" data-chg="${k.id}" data-a="ok">Aprobar</button></div>`}</div>`; };
    return `${pend.length ? `<div class="cap">Esperan tu aprobación</div>${pend.map(card).join('')}` : `<div class="group">${A.empty('tick', 'Nada por aprobar', 'Si surge un cambio de alcance, aquí podrás revisarlo y decidir.')}</div>`}
      ${hist.length ? `<div class="cap">Historial</div><div class="group">${hist.map((k) => `<div class="row has-lead"><span class="lead ${k.estado === 'Aprobado' ? 'green' : 'red'}">${A.icon(k.estado === 'Aprobado' ? 'tick' : 'x')}</span><div class="grow"><div class="t">${A.esc(k.descripcion)}</div><div class="s">${A.esc(A.name.proyecto(k.proyectoId))} · ${k.impactoDias ? '+' + pl(k.impactoDias, 'día', 'días') : 'sin cambio de fecha'} · ${k.impactoCosto ? '+' + A.fmt.money(k.impactoCosto) : 'sin costo'}</div></div>${A.pill(k.estado)}</div>`).join('')}</div>` : ''}`;
  }
  function secFacturas(c, d) {
    const pagado = A.sum(d.pagos, (g) => g.monto), saldo = A.sum(d.fs, A.calc.factSaldo), venc = A.sum(d.fs.filter((f) => A.calc.factEstado(f) === 'Vencida'), A.calc.factSaldo);
    if (!d.fs.length) return `<div class="group">${A.empty('card', 'Aún no hay facturas', 'Aquí verás tus facturas y pagos.')}</div>`;
    const fs = d.fs.slice().sort((a, b) => (a.emitida < b.emitida ? 1 : -1));
    return `<div class="tot"><div class="widget ${venc ? 'w-red' : saldo ? 'w-blue' : 'w-mint'}"><span class="l">${A.icon('card')}Saldo pendiente</span><span class="v">${A.fmt.money(saldo)}</span><span class="d">${venc ? A.fmt.money(venc) + ' ya vencieron' : saldo ? 'Al corriente' : 'No debes nada'}</span></div><div class="widget w-green"><span class="l">${A.icon('tick')}Total pagado</span><span class="v">${A.fmt.money(pagado)}</span><span class="d">${pl(d.pagos.length, 'pago', 'pagos')}</span></div></div>
      <div class="cap">Facturas</div><div class="table-wrap"><table class="t stack"><thead><tr><th>Factura</th><th>Emitida</th><th>Vence</th><th class="n">Monto</th><th class="n">Saldo</th><th>Estado</th></tr></thead><tbody>${fs.map((f) => { const e = A.calc.factEstado(f), s = A.calc.factSaldo(f);
        return `<tr><td><b>${A.esc(f.folio)}</b><span class="muted small clip">${A.esc(f.concepto)} · ${A.esc(A.name.proyecto(f.proyectoId))}</span></td><td class="hide-m muted num">${A.esc(A.fmt.date(f.emitida))}</td><td class="sub num ${e === 'Vencida' ? 'down' : ''}"><span class="only-m">Vencimiento: </span>${A.esc(A.fmt.date(f.vence))}</td><td class="n hide-m">${A.fmt.money(f.monto)}</td><td class="n sal">${s > 0 ? A.fmt.money(s) : '<span class="only-d faint">—</span><span class="only-m">' + A.fmt.money(f.monto) + '</span>'}</td><td class="est">${pill(FACTURA, e)}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="cap">Pagos realizados</div><div class="group">${d.pagos.length ? d.pagos.slice().sort((a, b) => (a.fecha < b.fecha ? 1 : -1)).map((g) => `<div class="row has-lead"><span class="lead green">${A.icon('tick')}</span><div class="grow"><div class="t">Factura ${A.esc(A.get.factura(g.facturaId).folio)}</div><div class="s">${A.esc(A.fmt.date(g.fecha, true))} · ${A.esc(g.metodo || 'Pago')}</div></div><span class="v num">${A.fmt.money(g.monto)}</span></div>`).join('') : A.empty('card', 'Sin pagos registrados', '')}</div>`;
  }
  const SEC = [['proyectos', 'Proyectos', secProyectos], ['entregables', 'Entregables', secEntregables], ['documentos', 'Documentos', secDocumentos], ['solicitudes', 'Solicitudes', secSolicitudes], ['cambios', 'Cambios', secCambios], ['facturas', 'Facturas', secFacturas]];

  /* ---------- acciones del cliente ---------- */
  function resolver(c, k, ok) {
    const p = A.get.proyecto(k.proyectoId);
    k.estado = ok ? 'Aprobado' : 'Rechazado'; k.aprobacion = c.contacto;
    if (ok && k.impactoDias) p.entrega = A.addDays(p.entrega, k.impactoDias);
    (p.historial = p.historial || []).push({ fecha: A.today(), t: `Cambio ${ok ? 'aprobado' : 'rechazado'} por el cliente: ${k.descripcion}${ok ? ` (+${k.impactoDias || 0} días, +${A.fmt.money(k.impactoCosto)})` : ''}` });
    A.commit(`Cambio ${ok ? 'aprobado' : 'rechazado'} por ${c.contacto}: ${k.descripcion}`, { tipo: 'cambio', clienteId: c.id, proyectoId: p.id });
    A.toast(ok ? 'Cambio aprobado. Nueva entrega: ' + A.fmt.date(p.entrega) : 'Cambio rechazado');
  }

  A.view('portal', { title: 'Portal de cliente', icon: 'globe',
    render(root) {
      const u = A.ui.portal, cs = A.data.clientes.filter((c) => A.data.proyectos.some((p) => p.clienteId === c.id));
      if (!cs.length) { root.innerHTML = `<div class="v-portal"><h1 class="lt">Portal de cliente</h1><div class="group">${A.empty('globe', 'Aún no hay portales', 'El portal se activa cuando un cliente tiene al menos un proyecto.')}</div></div>`; return; }
      const c = cs.find((x) => x.id === u.clienteId) || cs.find((x) => x.id === 'c4') || cs[0]; u.clienteId = c.id;
      const d = datos(c), sec = SEC.find((s) => s[0] === u.sec) || SEC[0], nPend = d.cambios.filter((k) => PEND.includes(k.estado)).length;
      if (u.proy && !d.ps.some((p) => p.id === u.proy)) u.proy = '';
      root.innerHTML = `<div class="v-portal"><h1 class="lt">Portal de cliente</h1><p class="lt-sub">Así lo verá tu cliente. No se muestran costos, márgenes ni notas internas.</p>
        <div class="admin"><span class="lead soft" style="--lc:var(--mc)">${A.icon('eye')}</span><span class="lbl">Vista previa del portal <span class="faint">·</span> Viendo como</span><select class="field" data-cliente aria-label="Ver el portal como">${opts(cs.map((x) => [x.id, x.nombre]), c.id)}</select><span class="grow"></span><a class="small only-d" data-go="clientes-${c.id}" href="#clientes-${c.id}">Abrir ficha del cliente</a></div>
        <div class="frame"><div class="chrome" aria-hidden="true"><i></i><i></i><i></i><span class="clip">Portal de ${A.esc(c.nombre)}</span></div>
          <div class="pp"><header class="hero widget w-blue"><div class="hi">${A.avatar(c.nombre, 'lg')}<div><h2>Hola, ${A.esc(nombrePila(c.contacto))}</h2><p><b>${A.esc(c.nombre)}</b><span class="sp"> · </span>Portal de proyectos · ${A.esc(A.data.empresa.nombre)}</p></div></div>
              <div class="hs"><button data-sec="proyectos"><b class="num">${d.ps.filter(A.calc.proyActivo).length}</b><span>${d.ps.filter(A.calc.proyActivo).length === 1 ? 'proyecto activo' : 'proyectos activos'}</span></button><button data-sec="cambios"><b class="num">${nPend}</b><span>por aprobar</span></button><button data-sec="facturas"><b class="num">${A.fmt.money(A.sum(d.fs, A.calc.factSaldo), true)}</b><span>saldo pendiente</span></button></div></header>
            <div class="nav"><div class="seg" data-seg="sec" role="tablist">${SEC.map(([k, l]) => `<button role="tab" aria-selected="${k === sec[0]}" data-v="${k}" class="${k === sec[0] ? 'on' : ''}">${l}${k === 'cambios' && nPend ? `<span class="bdg">${nPend}</span>` : ''}</button>`).join('')}</div></div>
            <div class="sc" data-s="${sec[0]}">${sec[2](c, d, u)}</div>
            <p class="foot-note ft">¿Dudas? Escríbenos desde Solicitudes y te respondemos aquí.</p></div></div></div>`;
      const el = root.firstElementChild, seg = el.querySelector('.seg'), on = seg.querySelector('.on');
      seg.scrollLeft = Math.max(0, on.offsetLeft - (seg.clientWidth - on.offsetWidth) / 2);
      el.addEventListener('change', (e) => { if (e.target.matches('[data-cliente]')) { Object.assign(u, { clienteId: e.target.value, proy: '', confirm: null }); A.render(); } });
      el.addEventListener('click', (e) => {
        const b = (s) => e.target.closest(s); let x;
        if ((x = b('[data-seg] button'))) { Object.assign(u, { sec: x.dataset.v, proy: '', confirm: null }); A.render(); }
        else if ((x = b('[data-sec]'))) { Object.assign(u, { sec: x.dataset.sec, proy: '' }); A.render(); window.scrollTo({ top: 0 }); }
        else if ((x = b('[data-proy]'))) { u.proy = x.dataset.proy; A.render(); window.scrollTo({ top: 0 }); }
        else if ((x = b('[data-chg]'))) { u.confirm = { id: x.dataset.chg, a: x.dataset.a }; A.render(); }
        else if (b('[data-cf-x]')) { u.confirm = null; A.render(); }
        else if (b('[data-cf-ok]')) { const k = d.cambios.find((y) => y.id === (u.confirm || {}).id), ok = u.confirm.a === 'ok'; u.confirm = null; if (k && PEND.includes(k.estado)) resolver(c, k, ok); else A.render(); }
        else if (b('[data-sol-ok]')) {
          const t = el.querySelector('[data-sol-txt]'), txt = t.value.trim().replace(/\s+/g, ' '), pid = el.querySelector('[data-sol-proy]').value;
          if (!txt) { A.toast('Escribe tu solicitud'); return t.focus(); }
          if (!d.ps.some((p) => p.id === pid)) return;
          A.data.solicitudes.push({ id: A.id('s'), clienteId: c.id, proyectoId: pid, fecha: A.today(), texto: txt, estado: 'Abierta' });
          A.commit('Solicitud del cliente: ' + txt, { tipo: 'nota', clienteId: c.id, proyectoId: pid }); A.toast('Solicitud enviada');
        }
      });
    },
  });
  Object.assign(A.ui.portal, Object.assign({ clienteId: 'c4', sec: 'proyectos', proy: '', confirm: null }, A.ui.portal));
})();
