/* AM OS — Finanzas y rentabilidad, conectadas con los proyectos. */
(function () {
  'use strict';
  const { esc, fmt, calc, sum } = A;
  const METODOS = ['Transferencia', 'Tarjeta', 'Depósito', 'Efectivo', 'Cheque'];
  const CATS = ['Servicios cloud', 'Licencias', 'Herramientas', 'APIs', 'Hosting', 'Oficina', 'Marketing', 'Servicios profesionales', 'Subcontratación', 'Otros'];
  const CAT = { 'Servicios cloud': ['cloud', 'cyan'], Licencias: ['key', 'orange'], Herramientas: ['cpu', 'teal'], APIs: ['bolt', 'purple'], Hosting: ['layers', 'blue'], Oficina: ['home', 'brown'], Marketing: ['target', 'pink'], 'Servicios profesionales': ['doc', 'gray'], 'Subcontratación': ['people', 'indigo'], Otros: ['box', 'mint'] };
  const EST_W = { Vencida: 'w-red', Parcial: 'w-orange', Enviada: 'w-blue', Pagada: 'w-green', Borrador: 'w-dark' };
  const ui = () => A.ui.finanzas;
  const ymHoy = () => A.ym(A.today());
  const mesL = (ym) => fmt.month(ym, true).split(' ')[0].toLowerCase();
  const tecMes = () => sum(A.data.recursosTec, (r) => r.costoMes);
  const fijos = () => calc.nominaMes() + tecMes();
  const conSaldo = () => A.data.facturas.filter((f) => calc.factSaldo(f) > 0).sort((a, b) => a.vence.localeCompare(b.vence));
  const mTone = (m) => (m < 0 ? 'down' : m < 0.25 ? 'warn' : '');
  const fig = (l, v, d, cls, ic) => `<div>${ic ? `<span class="ico" style="--lc:var(--f-${ic[1]})">${A.icon(ic[0])}</span>` : ''}<span class="l">${l}</span><span class="v num ${cls || ''}">${v}</span>${d ? `<span class="d">${d}</span>` : ''}</div>`;
  const th = (st, k, l, cls) => `<th data-sort="${k}" class="${cls || ''} ${st.k === k ? 'sorted' : ''}">${l}${st.k === k ? (st.dir > 0 ? ' ↑' : ' ↓') : ''}</th>`;
  const ordena = (rows, st, vals) => { const f = vals[st.k]; return f ? [...rows].sort((a, b) => { const x = f(a), y = f(b); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * st.dir; }) : rows; };
  const proyDe = (f) => A.get.proyecto(f.proyectoId);

  /* ---------- Resumen ---------- */
  function hallazgo() {
    const v = calc.vencido(), pc = calc.porCobrar(), ing = calc.ingresosMes(ymHoy());
    return `${fmt.money(ing)} cobrados en ${mesL(ymHoy())}. ${pc ? `Faltan ${fmt.money(pc)} por cobrar${v ? `, ${fmt.money(v)} ya vencidos` : ', todo al corriente'}.` : 'No hay saldos por cobrar.'}`;
  }
  function resumen() {
    const ms = calc.meses(12), ym = ms[11], prev = ms[10], ing = ms.map(calc.ingresosMes), gas = ms.map(calc.gastosMes), ut = ing.map((v, i) => v - gas[i]);
    const hoy = A.parse(A.today()), dias = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate();
    const pc = calc.porCobrar(), ven = calc.vencido(), mrr = calc.recurrenteMes(), nv = A.data.facturas.filter((f) => calc.factEstado(f) === 'Vencida').length;
    const cerr = ut.slice(0, 11), mejor = cerr.indexOf(Math.max(...cerr));
    // antigüedad de saldos
    const cs = conSaldo(), hoyS = A.today(), b = [['Al corriente', 'var(--f-blue)', cs.filter((f) => f.vence >= hoyS)], ['Vencido de 1 a 30 días', 'var(--f-orange)', cs.filter((f) => f.vence < hoyS && A.days(f.vence, hoyS) <= 30)], ['Vencido más de 30 días', 'var(--f-red)', cs.filter((f) => f.vence < hoyS && A.days(f.vence, hoyS) > 30)]];
    const ant = A.data.pagos.map((g) => ({ g, f: A.get.factura(g.facturaId) })).filter((x) => x.f && /anticipo/i.test(x.f.concepto)).sort((a, c) => c.g.fecha.localeCompare(a.g.fecha));
    const antTot = sum(ant, (x) => x.g.monto);
    return `<section class="ws"><div class="widget w-green"><span class="l">${A.icon('arrowdown')}Ingresos de ${mesL(ym)}</span><span class="v">${fmt.money(ing[11])}</span><span class="d">${fmt.money(ing[10], true)} en ${mesL(prev)} · día ${hoy.getDate()} de ${dias}</span></div>
      <div class="widget w-pink"><span class="l">${A.icon('arrowup')}Gastos del mes</span><span class="v">${fmt.money(gas[11])}</span><span class="d">incluye nómina</span></div>
      <div class="widget w-blue"><span class="l">${A.icon('chart')}Utilidad</span><span class="v">${fmt.money(ut[11])}</span><span class="d">mes en curso, incompleto</span></div>
      <button class="widget w-orange" data-tabgo="facturas"><span class="l">${A.icon('clock')}Por cobrar</span><span class="v">${fmt.money(pc)}</span><span class="d">${cs.length + (cs.length === 1 ? ' factura' : ' facturas')} con saldo</span></button></section>
    <div class="figs three">${fig('Vencido', fmt.money(ven), nv ? nv + (nv === 1 ? ' factura' : ' facturas') : 'nada vencido', ven ? 'down' : '', ['alert', 'red'])}${fig('Recurrente mensual', fmt.money(mrr), fmt.money(mrr * 12, true) + ' al año', '', ['repeat', 'purple'])}${fig('Anticipos recibidos', fmt.money(antTot), ant.length + ' en total', '', ['dollar', 'teal'])}</div>
    <div class="cols c21"><div class="panel"><div class="panel-h"><h3>Ingresos y gastos</h3><span class="small faint">12 meses</span><span class="grow"></span>${A.chart.legend([{ label: 'Ingresos', color: 'var(--f-green)' }, { label: 'Gastos', color: 'var(--f-pink)' }])}</div>
        <div class="cur">${A.chart.line({ series: [{ values: gas, color: 'var(--f-pink)', fill: true }, { values: ing, color: 'var(--f-green)', fill: true }], labels: ms.map((m) => fmt.month(m)), h: 220 })}<span class="band"><em>en curso</em></span></div>
        <p class="foot-note">${fmt.month(ym, true).split(' ')[0]} está incompleto: solo cuenta lo cobrado y gastado hasta hoy.</p></div>
      <div class="panel"><div class="panel-h"><h3>Utilidad mensual</h3></div><div class="ut"><span class="hero-s num">${fmt.money(sum(cerr, (x) => x))}</span><span class="small muted">en los 11 meses cerrados</span></div>
        ${A.chart.cols(ms.map((m, i) => ({ label: fmt.month(m).slice(0, 1).toUpperCase(), value: Math.abs(ut[i]), on: ut[i] < 0 })), { h: 150, fmt: (v) => fmt.money(v) })}
        <p class="foot-note">Mejor mes: ${mesL(ms[mejor])}, ${fmt.money(cerr[mejor])}. Verde es ganancia y rojo, pérdida. ${ut[11] < 0 ? `${fmt.month(ym, true).split(' ')[0]} va en <span class="num">${fmt.money(ut[11])}</span> con el mes abierto.` : ''}</p></div></div>
    <div class="cols c3 low"><div><h2 class="sec">Por cobrar por antigüedad</h2><div class="panel flat aging">
          ${pc ? `<div class="stackbar">${b.map(([, c, fs]) => { const v = sum(fs, calc.factSaldo); return v ? `<i style="flex:${v};background:${c}"></i>` : ''; }).join('')}</div>` : ''}
          ${b.map(([l, c, fs]) => `<div class="ar"><i style="background:${c}"></i><span class="grow">${l}<span class="xs faint"> · ${fs.length}</span></span><span class="num">${fmt.money(sum(fs, calc.factSaldo))}</span></div>`).join('')}</div></div>
      <div><h2 class="sec">Próximos cobros</h2>${cs.length ? `<div class="group">${cs.slice(0, 5).map((f) => { const late = f.vence < hoyS; return `<div class="row has-lead" data-go="finanzas-${esc(f.id)}"><span class="lead ${late ? 'red' : 'orange'}">${A.icon(late ? 'alert' : 'clock')}</span><span class="grow"><span class="t clip">${esc(A.name.cliente(f.clienteId))}</span><span class="s clip">${esc(f.folio)} · <span class="${late ? 'down' : ''}">${late ? 'venció ' : 'vence '}${esc(fmt.rel(f.vence))}</span></span></span><span class="v num">${fmt.money(calc.factSaldo(f))}</span>${A.icon('chev', 'chev')}</div>`; }).join('')}</div>` : `<div class="group">${A.empty('check', 'Nada por cobrar', 'Todas las facturas están pagadas.')}</div>`}</div>
      <div><h2 class="sec">Anticipos recibidos</h2>${ant.length ? `<div class="group">${ant.slice(0, 4).map(({ g, f }) => `<div class="row has-lead" data-go="finanzas-${esc(f.id)}"><span class="lead teal">${A.icon('arrowdown')}</span><span class="grow"><span class="t clip">${esc(A.name.cliente(f.clienteId))}</span><span class="s clip">${esc(f.concepto)} · ${esc(fmt.date(g.fecha))}</span></span><span class="v num">${fmt.money(g.monto)}</span>${A.icon('chev', 'chev')}</div>`).join('')}<div class="row tot"><span class="t">Total de ${ant.length} anticipos</span><span class="v num">${fmt.money(antTot)}</span></div></div>` : `<div class="group">${A.empty('dollar', 'Sin anticipos', 'Aún no se registra ninguno.')}</div>`}</div></div>`;
  }

  /* ---------- Facturas ---------- */
  function facturas() {
    const s = ui(); s.ff = s.ff || 'todas'; s.fs = s.fs || { k: 'emitida', dir: -1 };
    const all = A.data.facturas, est = calc.factEstado;
    const fl = { todas: () => true, cobrar: (f) => calc.factSaldo(f) > 0, Vencida: (f) => est(f) === 'Vencida', Parcial: (f) => est(f) === 'Parcial', Pagada: (f) => est(f) === 'Pagada', Borrador: (f) => est(f) === 'Borrador' };
    const chips = [['todas', 'Todas'], ['cobrar', 'Por cobrar'], ['Vencida', 'Vencidas'], ['Parcial', 'Parciales'], ['Pagada', 'Pagadas'], ['Borrador', 'Borradores']];
    const rows = ordena(all.filter(fl[s.ff]), s.fs, { folio: (f) => f.folio, cliente: (f) => A.name.cliente(f.clienteId), emitida: (f) => f.emitida, vence: (f) => f.vence, monto: (f) => f.monto, pagado: calc.factPagado, saldo: calc.factSaldo, estado: est });
    const T = (k, l, c) => th(s.fs, k, l, c), bor = all.filter(fl.Borrador);
    return `<div class="figs four">${fig('Por cobrar', fmt.money(calc.porCobrar()), all.filter(fl.cobrar).length + ' con saldo', '', ['clock', 'orange'])}${fig('Vencido', fmt.money(calc.vencido()), all.filter(fl.Vencida).length + ' vencidas', calc.vencido() ? 'down' : '', ['alert', 'red'])}${fig('Cobrado este mes', fmt.money(calc.ingresosMes(ymHoy())), mesL(ymHoy()), '', ['arrowdown', 'green'])}${fig('Borradores', fmt.money(sum(bor, (f) => f.monto)), bor.length + ' sin enviar', '', ['doc', 'gray'])}</div>
    <div class="tools"><div class="chips scroll">${chips.map(([k, l]) => `<button class="chip ${s.ff === k ? 'on' : ''}" data-ff="${k}">${l} <span class="c">${all.filter(fl[k]).length}</span></button>`).join('')}</div><span class="grow"></span><button class="btn only-d" data-act="factura">${A.icon('plus')}Nueva factura</button></div>
    ${rows.length ? `<div class="table-wrap"><table class="t stack fact"><thead><tr>${T('folio', 'Folio')}${T('cliente', 'Cliente y proyecto')}<th>Concepto</th>${T('emitida', 'Emitida')}${T('vence', 'Vence')}${T('monto', 'Monto', 'n')}${T('pagado', 'Pagado', 'n')}${T('saldo', 'Saldo', 'n')}${T('estado', 'Estado')}<th></th></tr></thead><tbody>${rows.map((f) => { const e = est(f), sal = calc.factSaldo(f), p = proyDe(f);
      return `<tr data-go="finanzas-${esc(f.id)}"><td class="only-m"><b>${esc(A.name.cliente(f.clienteId))}</b></td><td class="hide-m num"><b>${esc(f.folio)}</b></td><td class="hide-m"><div class="clip">${esc(A.name.cliente(f.clienteId))}</div><div class="small muted clip">${esc(p ? p.nombre : '—')}</div></td><td class="hide-m muted">${esc(f.concepto)}</td><td class="hide-m num">${esc(fmt.date(f.emitida))}</td><td class="hide-m num ${e === 'Vencida' ? 'down' : ''}">${esc(fmt.date(f.vence))}</td>
        <td class="n hide-m">${fmt.money(f.monto)}</td><td class="n hide-m muted">${fmt.money(calc.factPagado(f))}</td><td class="n"><b class="only-d">${sal ? fmt.money(sal) : '<span class="faint">—</span>'}</b><span class="only-m">${fmt.money(sal || f.monto)}</span></td>
        <td class="sub only-m">${esc(f.folio)} · ${esc(f.concepto)} · ${e === 'Pagada' ? 'pagada' : (e === 'Vencida' ? 'venció ' : 'vence ') + esc(fmt.rel(f.vence))}</td><td class="st">${A.pill(e)}</td>
        <td class="n hide-m act">${sal > 0 ? `<button class="btn plain" data-pay="${esc(f.id)}">Registrar pago</button>` : e === 'Borrador' ? `<button class="btn plain" data-send="${esc(f.id)}">Marcar enviada</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>` : `<div class="group">${A.empty('doc', 'Sin facturas en este filtro', 'Prueba con otro estado.')}</div>`}`;
  }
  function facturaDetalle(f) {
    const e = calc.factEstado(f), sal = calc.factSaldo(f), pag = calc.factPagado(f), p = proyDe(f), ps = A.data.pagos.filter((g) => g.facturaId === f.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const late = e === 'Vencida';
    return `<div class="v-finanzas det"><nav class="crumb only-d"><a data-go="finanzas" href="#finanzas">Finanzas</a>${A.icon('chev')}<span>Factura ${esc(f.folio)}</span></nav>
      <div class="head"><div class="grow"><h1 class="lt">Factura ${esc(f.folio)}</h1><p class="lt-sub">${esc(A.name.cliente(f.clienteId))} · ${esc(f.concepto)}</p></div>${A.pill(e)}</div>
      <div class="cols c21"><div><div class="widget big ${EST_W[e]}"><div class="l">${e === 'Borrador' ? 'Monto del borrador' : sal > 0 ? 'Saldo por cobrar' : 'Pagada por completo'}</div><div class="hero-v">${fmt.money(e === 'Borrador' || sal <= 0 ? f.monto : sal)}</div>
            <p class="d">${e === 'Borrador' ? 'Aún no se envía al cliente.' : sal > 0 ? (late ? 'Venció ' : 'Vence ') + esc(fmt.rel(f.vence)) + ' · ' + esc(fmt.date(f.vence, true)) : 'Liquidada' + (ps[0] ? ' el ' + esc(fmt.date(ps[0].fecha, true)) : '')}</p>
            ${e !== 'Borrador' ? `<div class="paid">${A.progress(f.monto ? pag / f.monto : 0)}<div class="small num"><span>Pagado ${fmt.money(pag)}</span><span>de ${fmt.money(f.monto)}</span></div></div>` : ''}
            ${sal > 0 ? `<div class="acts"><button class="btn" data-pay="${esc(f.id)}">Registrar pago</button></div>` : e === 'Borrador' ? `<div class="acts"><button class="btn" data-send="${esc(f.id)}">Marcar como enviada</button></div>` : ''}</div>
          <h2 class="sec">Pagos recibidos</h2>${ps.length ? `<div class="group">${ps.map((g) => `<div class="row has-lead"><span class="lead green">${A.icon('arrowdown')}</span><span class="grow"><span class="t">${esc(fmt.date(g.fecha, true))}</span><span class="s">${esc(g.metodo || 'Transferencia')}</span></span><span class="v num">${fmt.money(g.monto)}</span></div>`).join('')}</div>` : `<div class="group">${A.empty('card', 'Sin pagos todavía', e === 'Borrador' ? 'Envía la factura para poder cobrarla.' : 'Registra el primero cuando llegue.')}</div>`}</div>
        <div><div class="cap first">Datos de la factura</div><div class="group"><div class="row has-lead" data-go="clientes-${esc(f.clienteId)}"><span class="lead cyan">${A.icon('people')}</span><span class="t">Cliente</span><span class="v clip">${esc(A.name.cliente(f.clienteId))}</span>${A.icon('chev', 'chev')}</div>${p ? `<div class="row has-lead" data-go="proyectos-${esc(p.id)}"><span class="lead indigo">${A.icon('folder')}</span><span class="t">Proyecto</span><span class="v clip">${esc(p.nombre)}</span>${A.icon('chev', 'chev')}</div>` : ''}
          <div class="row has-lead"><span class="lead gray">${A.icon('doc')}</span><span class="t">Concepto</span><span class="v">${esc(f.concepto)}</span></div><div class="row has-lead"><span class="lead blue">${A.icon('send')}</span><span class="t">Emitida</span><span class="v">${esc(fmt.date(f.emitida, true))}</span></div><div class="row has-lead"><span class="lead ${late ? 'red' : 'orange'}">${A.icon('calendar')}</span><span class="t">Vence</span><span class="v">${esc(fmt.date(f.vence, true))}</span></div><div class="row has-lead"><span class="lead green">${A.icon('dollar')}</span><span class="t">Monto</span><span class="v">${fmt.money(f.monto)}</span></div></div>
          ${p ? `<div class="cap">Cobranza del proyecto</div><div class="group"><div class="row"><span class="t">Contratado</span><span class="v">${fmt.money(calc.proyContratado(p))}</span></div><div class="row"><span class="t">Facturado</span><span class="v">${fmt.money(calc.proyFacturado(p))}</span></div><div class="row"><span class="t">Cobrado</span><span class="v">${fmt.money(calc.proyCobrado(p))}</span></div></div>` : ''}</div></div></div>`;
  }

  /* ---------- Movimientos ---------- */
  function movimientos() {
    const s = ui(); s.mt = s.mt || 'todos'; s.mm = s.mm || '';
    let ms = [...A.data.pagos.map((g) => { const f = A.get.factura(g.facturaId) || {}; return { fecha: g.fecha, t: 'Pago de ' + A.name.cliente(f.clienteId), cat: f.folio ? f.folio + ' · ' + f.concepto : 'Pago', extra: g.metodo || '', ic: ['arrowdown', 'green'], monto: g.monto, go: f.id ? 'finanzas-' + f.id : '' }; }),
      ...A.data.gastos.map((g) => ({ fecha: g.fecha, t: g.concepto, cat: g.categoria, extra: g.proyectoId ? A.name.proyecto(g.proyectoId) : '', ic: CAT[g.categoria] || CAT.Otros, monto: -g.monto, go: g.proyectoId ? 'proyectos-' + g.proyectoId : '' }))];
    const meses = [...new Set(ms.map((m) => A.ym(m.fecha)))].sort().reverse();
    if (s.mm) ms = ms.filter((m) => A.ym(m.fecha) === s.mm);
    const ent = sum(ms.filter((m) => m.monto > 0), (m) => m.monto), sal = sum(ms.filter((m) => m.monto < 0), (m) => m.monto);
    if (s.mt !== 'todos') ms = ms.filter((m) => (s.mt === 'ing' ? m.monto > 0 : m.monto < 0));
    ms.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return `<div class="figs three">${fig('Entradas', fmt.money(ent), s.mm ? mesL(s.mm) : 'todos los meses', '', ['arrowdown', 'green'])}${fig('Salidas', fmt.money(sal), 'gastos registrados', '', ['arrowup', 'pink'])}${fig('Neto', fmt.money(ent + sal), 'antes de nómina', ent + sal < 0 ? 'down' : '', ['chart', 'blue'])}</div>
    <div class="tools">${A.seg('mt', [['todos', 'Todos'], ['ing', 'Ingresos'], ['gas', 'Gastos']], s.mt)}<select class="field" data-mm aria-label="Mes"><option value="">Todos los meses</option>${meses.map((m) => `<option value="${m}" ${s.mm === m ? 'selected' : ''}>${esc(fmt.month(m, true))}</option>`).join('')}</select><span class="grow"></span><button class="btn only-d" data-act="gasto">${A.icon('plus')}Registrar gasto</button></div>
    ${ms.length ? `<div class="table-wrap"><table class="t stack mov"><thead><tr><th>Fecha</th><th>Concepto</th><th>Categoría o factura</th><th>Detalle</th><th class="n">Monto</th></tr></thead><tbody>${ms.map((m) => `<tr ${m.go ? `data-go="${esc(m.go)}"` : ''}><td class="hide-m num muted">${esc(fmt.date(m.fecha))}</td><td><span class="lead" style="--lc:var(--f-${m.ic[1]})">${A.icon(m.ic[0])}</span><b>${esc(m.t)}</b></td><td class="hide-m muted">${esc(m.cat)}</td><td class="hide-m muted">${esc(m.extra || '—')}</td><td class="n ${m.monto > 0 ? 'up' : ''}">${m.monto > 0 ? '+' : ''}${fmt.money(m.monto)}</td><td class="sub only-m">${esc(fmt.date(m.fecha))} · ${esc(m.cat)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="group">${A.empty('list', 'Sin movimientos', 'No hay registros con estos filtros.')}</div>`}
    <p class="foot-note">La nómina (${fmt.money(calc.nominaMes())} al mes) se suma a los gastos de cada mes y no aparece como movimiento.</p>`;
  }

  /* ---------- Rentabilidad ---------- */
  function rentabilidad() {
    const s = ui(); s.rs = s.rs || { k: 'margen', dir: 1 };
    const ps = A.data.proyectos.filter((p) => p.estado !== 'Cancelado');
    const ing = sum(ps, calc.proyContratado), cos = sum(ps, calc.proyCosto), bajos = ps.filter((p) => calc.proyMargen(p) < 0.25);
    const rows = ordena(ps, s.rs, { nombre: (p) => p.nombre, ing: calc.proyContratado, per: calc.proyCostoPersonal, gas: calc.proyGastos, cos: calc.proyCosto, ut: calc.proyUtilidad, margen: calc.proyMargen, con: calc.proyConsumo });
    const T = (k, l, c) => th(s.rs, k, l, c);
    const bars = (items, col) => { const hi = Math.max(1, ...items.map((x) => x.utilidad)); return `<div class="rb">${items.map((x) => `<div class="rbr" style="--mc:${col(x, items.indexOf(x))}"><span class="clip"><i class="dot" style="--lc:${col(x, items.indexOf(x))}"></i>${esc(x.label)}</span><span class="num"><b>${fmt.money(x.utilidad)}</b></span><span class="num m ${mTone(x.margen)}">${fmt.pct(x.margen)}</span><div class="progress"><i style="width:${Math.max(0, x.utilidad / hi) * 100}%"></i></div></div>`).join('')}</div>`; };
    return `<div class="figs four">${fig('Ingreso contratado', fmt.money(ing), ps.length + ' proyectos', '', ['doc', 'green'])}${fig('Costo real', fmt.money(cos), 'personal y gastos', '', ['people', 'pink'])}${fig('Utilidad bruta', fmt.money(ing - cos), 'contratado menos costo', ing - cos < 0 ? 'down' : '', ['chart', 'blue'])}${fig('Margen', fmt.pct(ing ? (ing - cos) / ing : 0), bajos.length ? bajos.length + ' con margen bajo' : 'ninguno debajo de 25%', bajos.length ? 'warn' : '', ['target', 'purple'])}</div>
    <div class="table-wrap"><table class="t stack rent"><thead><tr>${T('nombre', 'Proyecto')}${T('ing', 'Contratado', 'n')}${T('per', 'Personal', 'n')}${T('gas', 'Gastos', 'n')}${T('cos', 'Costo real', 'n')}${T('ut', 'Utilidad', 'n')}${T('margen', 'Margen', 'n')}${T('con', 'Presupuesto de costo', 'w-bud')}</tr></thead><tbody>${rows.map((p) => { const m = calc.proyMargen(p), k = calc.proyConsumo(p), kt = k > 1 ? 'red' : k >= 0.85 ? 'orange' : '';
      return `<tr data-go="proyectos-${esc(p.id)}" class="${m < 0.25 ? 'low' : ''}"><td><b><i class="dot" style="--lc:${A.SERV_COLOR[p.servicio] || 'var(--f-gray)'}" title="${esc(p.servicio)}"></i>${esc(p.nombre)}</b><div class="small muted only-d">${esc(A.name.cliente(p.clienteId))} · ${esc(p.servicio)}</div></td><td class="n hide-m">${fmt.money(calc.proyContratado(p))}</td><td class="n hide-m muted">${fmt.money(calc.proyCostoPersonal(p))}</td><td class="n hide-m muted">${fmt.money(calc.proyGastos(p))}</td><td class="n hide-m">${fmt.money(calc.proyCosto(p))}</td><td class="n hide-m"><b class="${calc.proyUtilidad(p) < 0 ? 'down' : ''}">${fmt.money(calc.proyUtilidad(p))}</b></td>
        <td class="n"><span class="mg ${mTone(m)}">${fmt.pct(m)}</span></td><td class="hide-m"><div class="bud"><div class="small num"><span class="muted">${fmt.money(calc.proyCosto(p), true)} de ${fmt.money(p.presupuestoCosto, true)}</span><span class="${kt === 'red' ? 'down' : kt === 'orange' ? 'warn' : 'muted'}">${fmt.pct(k)}</span></div>${A.progress(k, kt)}</div></td>
        <td class="sub only-m">Utilidad ${fmt.money(calc.proyUtilidad(p), true)} · costo al <span class="${kt === 'red' ? 'down' : kt === 'orange' ? 'warn' : ''}">${fmt.pct(k)}</span> del presupuesto</td></tr>`; }).join('')}</tbody></table></div>
    <p class="foot-note">Calculado solo: costo real = horas registradas por costo por hora, más gastos del proyecto. Margen menor a 25% en naranja y negativo en rojo. Los proyectos en curso seguirán acumulando costo.</p>
    <div class="cols c2"><div><h2 class="sec">Por cliente</h2><div class="panel flat">${bars(calc.rentaPorCliente().map((x) => Object.assign({ label: x.cliente.nombre }, x)), (x, i) => A.palette[i % A.palette.length])}</div></div>
      <div><h2 class="sec">Por tipo de servicio</h2><div class="panel flat">${(() => { const sv = calc.rentaPorServicio().map((x) => Object.assign({ label: x.servicio }, x)).sort((a, b) => b.utilidad - a.utilidad), col = (x) => A.SERV_COLOR[x.servicio] || 'var(--f-gray)';
        return `<div class="dn">${A.chart.donut(sv.filter((x) => x.utilidad > 0).map((x) => ({ label: x.label, value: x.utilidad, color: col(x) })), { size: 150, stroke: 20, center: `<b class="num">${fmt.money(ing - cos, true)}</b><br><span class="xs muted">utilidad</span>` })}<p class="small muted">${sv[0] ? `${esc(sv[0].label)} aporta ${fmt.pct((ing - cos) > 0 ? sv[0].utilidad / (ing - cos) : 0)} de la utilidad bruta.` : ''}</p></div>${bars(sv, col)}`; })()}</div></div></div>`;
  }

  /* ---------- Recurrentes ---------- */
  function recurrentes() {
    const rs = A.data.recurrentes, mrr = calc.recurrenteMes(), fx = fijos(), ms = calc.meses(12), ult = (calc.ingresosMes(ms[8]) + calc.ingresosMes(ms[9]) + calc.ingresosMes(ms[10])) / 3, mes = calc.ingresosMes(ms[11]);
    const eq = [{ label: 'Recurrentes', value: mrr, text: fmt.pct(fx ? mrr / fx : 0), color: 'var(--f-purple)' }, { label: `Cobrado en ${fmt.month(ms[11])}`, value: mes, text: fmt.pct(fx ? mes / fx : 0), color: 'var(--f-green)' }, { label: 'Promedio 3 meses', value: ult, text: fmt.pct(fx ? ult / fx : 0), color: 'var(--f-blue)' }];
    return `<div class="figs three">${fig('Recurrente al mes', fmt.money(mrr), rs.filter((r) => r.activo).length + ' activos', '', ['repeat', 'purple'])}${fig('Anualizado', fmt.money(mrr * 12), 'si nada cambia', '', ['calendar', 'indigo'])}${fig('Costos fijos', fmt.money(fx), 'nómina y tecnología', '', ['card', 'pink'])}</div>
    <div class="cols c21"><div><h2 class="sec">Ingresos recurrentes<button class="btn more only-d" data-act="recurrente">${A.icon('plus')}Nuevo</button></h2>
        ${rs.length ? `<div class="group">${rs.map((r) => `<div class="row has-lead rec ${r.activo ? '' : 'off'}"><span class="lead ${r.activo ? 'purple' : 'gray'}">${A.icon('repeat')}</span><span class="grow"><span class="t clip">${esc(A.name.cliente(r.clienteId))}</span><span class="s clip">${esc(r.concepto)}</span></span><span class="v num"><b>${fmt.money(r.monto)}</b><span class="xs faint"> / mes</span></span><button class="sw ${r.activo ? 'on' : ''}" role="switch" aria-checked="${!!r.activo}" aria-label="${r.activo ? 'Pausar' : 'Activar'} ${esc(r.concepto)}" data-sw="${esc(r.id)}"><i></i></button></div>`).join('')}<div class="row tot"><span class="t">Total mensual</span><span class="v num">${fmt.money(mrr)}</span></div><div class="row tot"><span class="t">Anualizado</span><span class="v num">${fmt.money(mrr * 12)}</span></div></div>` : `<div class="group">${A.empty('repeat', 'Sin ingresos recurrentes', 'Agrega pólizas, hosting o soporte mensual.')}</div>`}
        <button class="btn only-m wide" data-act="recurrente">${A.icon('plus')}Nuevo ingreso recurrente</button></div>
      <div><h2 class="sec">Punto de equilibrio</h2><div class="panel"><div class="l">Hay que cobrar al mes</div><div class="hero-s num">${fmt.money(fx)}</div><p class="small muted be">para cubrir los costos fijos. Los recurrentes cubren ${fmt.pct(fx ? mrr / fx : 0)}; el resto, ${fmt.money(Math.max(0, fx - mrr))}, debe venir de proyectos.</p>
          ${A.chart.hbar(eq, { max: fx })}</div>
        <div class="cap">Costos operativos fijos al mes</div><div class="group"><div class="row has-lead" data-go="recursos"><span class="lead pink">${A.icon('people')}</span><span class="t">Nómina</span><span class="v">${fmt.money(calc.nominaMes())}</span>${A.icon('chev', 'chev')}</div><div class="row has-lead" data-go="recursos"><span class="lead indigo">${A.icon('cpu')}</span><span class="t">Tecnología</span><span class="v">${fmt.money(tecMes())}</span>${A.icon('chev', 'chev')}</div><div class="row tot"><span class="t">Total</span><span class="v num">${fmt.money(fx)}</span></div></div></div></div>`;
  }

  /* ---------- hojas ---------- */
  function pagoSheet(fid) {
    const pend = conSaldo(); if (!pend.length) { A.toast('No hay facturas con saldo por cobrar'); return; }
    const f0 = pend.find((f) => f.id === fid) || pend[0];
    A.sheet({ title: 'Registrar pago', ok: 'Registrar', html: A.form([{ name: 'facturaId', label: 'Factura', type: 'select', options: pend.map((f) => [f.id, `${f.folio} · ${A.name.cliente(f.clienteId)}`]) }, { name: 'monto', label: 'Monto', type: 'money' }, '—', { name: 'fecha', label: 'Fecha', type: 'date' }, { name: 'metodo', label: 'Método', type: 'select', options: METODOS }], { facturaId: f0.id, monto: calc.factSaldo(f0), fecha: A.today() }) + '<p class="foot-note" data-note></p>',
      onOpen(el) { const sel = el.querySelector('[name=facturaId]'), mo = el.querySelector('[name=monto]');
        const note = () => { const f = A.get.factura(sel.value); el.querySelector('[data-note]').textContent = `${f.concepto}. Saldo de ${fmt.money(calc.factSaldo(f))}; puedes registrar un pago parcial.`; };
        sel.addEventListener('change', () => { mo.value = calc.factSaldo(A.get.factura(sel.value)); note(); }); note(); },
      onOk(el) { const v = A.readForm(el), f = A.get.factura(v.facturaId), sal = calc.factSaldo(f);
        if (!(v.monto > 0)) { A.toast('Escribe un monto mayor a cero'); return false; } if (v.monto > sal + 0.005) { A.toast(`El saldo es de ${fmt.money(sal)}`); return false; } if (!v.fecha) { A.toast('Elige la fecha del pago'); return false; }
        A.data.pagos.push({ id: A.id('g'), facturaId: f.id, monto: v.monto, fecha: v.fecha, metodo: v.metodo });
        A.commit(`Pago recibido de ${A.name.cliente(f.clienteId)} por ${fmt.money(v.monto)}`, { tipo: 'pago', clienteId: f.clienteId, proyectoId: f.proyectoId });
        A.toast(calc.factSaldo(f) <= 0 ? `Factura ${f.folio} pagada` : `Pago parcial registrado. Saldo: ${fmt.money(calc.factSaldo(f))}`); } });
  }
  function gastoSheet() {
    const cats = [...new Set([...CATS, ...A.data.gastos.map((g) => g.categoria)])];
    A.sheet({ title: 'Registrar gasto', ok: 'Registrar', html: A.form([{ name: 'concepto', label: 'Concepto', placeholder: 'Renta de oficina' }, { name: 'categoria', label: 'Categoría', type: 'select', options: cats }, { name: 'monto', label: 'Monto', type: 'money' }, '—', { name: 'fecha', label: 'Fecha', type: 'date' }, { name: 'proyectoId', label: 'Proyecto', type: 'select', options: [['', 'Sin proyecto'], ...A.data.proyectos.map((p) => [p.id, p.nombre])] }], { fecha: A.today(), categoria: 'Oficina' }) + '<p class="foot-note">Si eliges un proyecto, el gasto se suma a su costo real y baja su margen.</p>',
      onOk(el) { const v = A.readForm(el); if (!v.concepto) { A.toast('Escribe el concepto'); return false; } if (!(v.monto > 0)) { A.toast('Escribe un monto mayor a cero'); return false; } if (!v.fecha) { A.toast('Elige la fecha'); return false; }
        A.data.gastos.push(Object.assign({ id: A.id('x') }, v)); const p = A.get.proyecto(v.proyectoId);
        A.commit(`Gasto registrado: ${v.concepto} por ${fmt.money(v.monto)}`, { tipo: 'nota', proyectoId: v.proyectoId, clienteId: p ? p.clienteId : '' }); A.toast('Gasto registrado'); } });
  }
  function facturaSheet() {
    const ps = A.data.proyectos.filter((p) => p.estado !== 'Cancelado'); if (!ps.length) { A.toast('Primero crea un proyecto'); return; }
    const n = Math.max(300, ...A.data.facturas.map((f) => Number((/(\d+)$/.exec(f.folio) || [])[1]) || 0)) + 1, folio = 'A-' + String(n).padStart(4, '0');
    A.sheet({ title: 'Nueva factura', ok: 'Crear', html: A.form([{ name: 'proyectoId', label: 'Proyecto', type: 'select', options: ps.map((p) => [p.id, `${p.nombre} · ${A.name.cliente(p.clienteId)}`]) }, { name: 'concepto', label: 'Concepto', placeholder: 'Anticipo 50%' }, { name: 'monto', label: 'Monto', type: 'money' }, '—', { name: 'emitida', label: 'Emitida', type: 'date' }, { name: 'vence', label: 'Vence', type: 'date' }, { name: 'estado', label: 'Estado', type: 'select', options: ['Borrador', 'Enviada'] }], { emitida: A.today(), vence: A.addDays(A.today(), 15) }) + `<p class="foot-note">Se guardará con el folio ${folio}.</p>`,
      onOk(el) { const v = A.readForm(el), p = A.get.proyecto(v.proyectoId); if (!v.concepto) { A.toast('Escribe el concepto'); return false; } if (!(v.monto > 0)) { A.toast('Escribe un monto mayor a cero'); return false; } if (!v.emitida || !v.vence || v.vence < v.emitida) { A.toast('Revisa las fechas'); return false; }
        A.data.facturas.push(Object.assign({ id: A.id('f'), folio, clienteId: p.clienteId }, v)); ui().tab = 'facturas'; ui().ff = 'todas';
        A.commit(`Factura ${folio} ${v.estado === 'Enviada' ? 'enviada' : 'creada como borrador'} por ${fmt.money(v.monto)}`, { tipo: 'documento', clienteId: p.clienteId, proyectoId: p.id }); A.toast(`Factura ${folio} creada`); } });
  }
  function recurrenteSheet() {
    A.sheet({ title: 'Nuevo ingreso recurrente', ok: 'Agregar', html: A.form([{ name: 'clienteId', label: 'Cliente', type: 'select', options: A.data.clientes.map((c) => [c.id, c.nombre]) }, { name: 'concepto', label: 'Concepto', placeholder: 'Póliza de soporte' }, { name: 'monto', label: 'Monto mensual', type: 'money' }]),
      onOk(el) { const v = A.readForm(el); if (!v.concepto) { A.toast('Escribe el concepto'); return false; } if (!(v.monto > 0)) { A.toast('Escribe un monto mayor a cero'); return false; }
        A.data.recurrentes.push(Object.assign({ id: A.id('m'), activo: true }, v)); A.commit(`Nuevo ingreso recurrente: ${v.concepto} por ${fmt.money(v.monto)} al mes`, { tipo: 'nota', clienteId: v.clienteId }); A.toast('Ingreso recurrente agregado'); } });
  }
  function enviar(f) { f.estado = 'Enviada'; A.commit(`Factura ${f.folio} enviada por ${fmt.money(f.monto)}`, { tipo: 'documento', clienteId: f.clienteId, proyectoId: f.proyectoId }); A.toast(`Factura ${f.folio} marcada como enviada`); }
  const ACT = { pago: pagoSheet, gasto: gastoSheet, factura: facturaSheet, recurrente: recurrenteSheet };
  function elegir() {
    const ops = [['pago', 'arrowdown', 'green', 'Registrar pago', 'Cobro total o parcial de una factura'], ['gasto', 'arrowup', 'pink', 'Registrar gasto', 'Operativo o ligado a un proyecto'], ['factura', 'doc', 'blue', 'Nueva factura', 'Borrador o enviada, con folio correlativo']];
    A.sheet({ title: 'Nuevo', html: `<div class="group">${ops.map(([k, ic, tn, t, d]) => `<button class="row has-lead" data-k="${k}"><span class="lead ${tn}">${A.icon(ic)}</span><span class="grow"><span class="t" style="display:block">${t}</span><span class="s">${d}</span></span>${A.icon('chev', 'chev')}</button>`).join('')}</div>`,
      onOpen(el, close) { el.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { close(); ACT[b.dataset.k](); } }); } });
  }

  /* ---------- Dinero: versión sencilla para quien trabaja solo ---------- */
  function gastoSimple() {
    A.sheet({ title: 'Registrar gasto', ok: 'Guardar', html: A.form([{ name: 'concepto', label: 'En qué gastaste', placeholder: 'Dominio, hosting, internet…' }, { name: 'monto', label: 'Cuánto', type: 'money' }, { name: 'fecha', label: 'Fecha', type: 'date' }, { name: 'proyectoId', label: 'Es de un proyecto', type: 'select', options: [['', 'No, es gasto general'], ...A.data.proyectos.map((p) => [p.id, p.nombre])] }], { fecha: A.today() }) + '<p class="foot-note">Si eliges un proyecto, se resta de su neto.</p>',
      onOk(el) { const v = A.readForm(el); if (!v.concepto) { A.toast('Escribe en qué gastaste'); return false; } if (!(v.monto > 0)) { A.toast('Escribe un monto mayor a cero'); return false; }
        const p = A.get.proyecto(v.proyectoId); A.data.gastos.push({ id: A.id('x'), concepto: v.concepto, categoria: p ? 'Hosting' : 'Otros', monto: v.monto, fecha: v.fecha || A.today(), proyectoId: v.proyectoId });
        A.commit(`Gasto registrado: ${v.concepto} por ${fmt.money(v.monto)}`, { tipo: 'nota', proyectoId: v.proyectoId, clienteId: p ? p.clienteId : '' }); A.toast('Gasto guardado'); } });
  }
  function cobroSimple() {
    const ps = A.data.proyectos.filter((p) => calc.proyDebe(p) > 0);
    if (!ps.length) { A.toast(A.data.proyectos.length ? 'Nadie te debe: todos tus proyectos están pagados.' : 'Primero crea un proyecto para poder cobrarlo.'); return; }
    if (ps.length === 1) return A.cobrar(ps[0]);
    A.sheet({ title: '¿Quién te pagó?', html: `<div class="group">${ps.map((p) => `<button class="row has-lead" data-p="${esc(p.id)}"><span class="lead green">${A.icon('dollar')}</span><span class="grow"><span class="t" style="display:block">${esc(A.name.cliente(p.clienteId))}</span><span class="s">${esc(p.nombre)}</span></span><span class="v num">${fmt.money(calc.proyDebe(p))}</span></button>`).join('')}</div>`,
      onOpen(el, close) { el.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; close(); setTimeout(() => A.cobrar(A.get.proyecto(b.dataset.p)), 300); }); } });
  }
  function elegirSimple() {
    const ops = [['cobro', 'arrowdown', 'green', 'Registrar cobro', 'Un cliente te pagó'], ['gasto', 'arrowup', 'pink', 'Registrar gasto', 'Dominio, hosting u otro gasto']];
    A.sheet({ title: 'Dinero', html: `<div class="group">${ops.map(([k, ic, tn, t, d]) => `<button class="row has-lead" data-k="${k}"><span class="lead ${tn}">${A.icon(ic)}</span><span class="grow"><span class="t" style="display:block">${t}</span><span class="s">${d}</span></span>${A.icon('chev', 'chev')}</button>`).join('')}</div>`,
      onOpen(el, close) { el.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; close(); setTimeout(b.dataset.k === 'cobro' ? cobroSimple : gastoSimple, 300); }); } });
  }
  function dinero(root) {
    const ym = ymHoy(), mes = mesL(ym), cobs = A.cobros(), D = A.data;
    const cobMes = calc.ingresosMes(ym), gasMes = sum(D.gastos.filter((g) => A.ym(g.fecha) === ym), (g) => g.monto), deben = calc.teDeben();
    const ps = D.proyectos.filter((p) => calc.proyDebe(p) > 0).sort((a, b) => a.entrega.localeCompare(b.entrega));
    const mov = cobs.map((x) => ({ f: x.fecha, t: x.concepto + ' · ' + A.name.cliente(x.clienteId), s: A.name.proyecto(x.proyectoId), m: x.monto, in: 1 }))
      .concat(D.pagos.map((x) => { const f = A.get.factura(x.facturaId) || {}; return { f: x.fecha, t: 'Pago · ' + A.name.cliente(f.clienteId), s: f.folio || '', m: x.monto, in: 1 }; }))
      .concat(D.gastos.map((x) => ({ f: x.fecha, t: x.concepto, s: x.proyectoId ? A.name.proyecto(x.proyectoId) : 'Gasto general', m: x.monto, in: 0 }))).sort((a, b) => (a.f < b.f ? 1 : -1));
    const ms = calc.meses(6), serie = ms.map((m) => ({ label: fmt.month(m), value: calc.ingresosMes(m) }));
    root.innerHTML = `<div class="v-finanzas dn rsm"><h1 class="lt">Dinero</h1><p class="lt-sub">${deben ? 'Te deben ' + fmt.money(deben) + '. ' : ''}${cobMes ? 'Cobraste ' + fmt.money(cobMes) + ' en ' + mes + '.' : 'Aún no registras cobros en ' + mes + '.'}</p>
      <div class="wc" role="group"><span class="wk">Te deben<i>${ps.length ? ps.length + (ps.length === 1 ? ' proyecto' : ' proyectos') + ' con saldo' : 'nadie te debe'}</i></span><span class="wv hero-v num">${fmt.money(deben)}</span>
        <span class="wr"><span><i>Cobrado en ${mes}</i><b class="num">${fmt.money(cobMes)}</b></span><span><i>Gastos</i><b class="num">${fmt.money(gasMes)}</b></span><span><i>Te queda</i><b class="num">${fmt.money(cobMes - gasMes)}</b></span></span></div>
      <div class="dn-acts"><button class="btn pri" data-dn="cobro">${A.icon('arrowdown')}Registrar cobro</button><button class="btn" data-dn="gasto">${A.icon('arrowup')}Registrar gasto</button></div>
      <div class="cap">Por cobrar</div>
      ${ps.length ? `<div class="group">${ps.map((p) => { const tot = calc.proyTotal(p), cob = calc.proyCobrado(p); return `<button class="row dn-row" data-cobrar="${esc(p.id)}"><span class="grow"><span class="t">${esc(A.name.cliente(p.clienteId))}</span><span class="s">${esc(p.nombre)} · cobrado ${fmt.money(cob)} de ${fmt.money(tot)}</span><span class="bar"><i style="width:${Math.min(100, Math.round((cob / (tot || 1)) * 100))}%"></i></span></span><span class="v num">${fmt.money(calc.proyDebe(p))}</span><span class="go">Cobrar</span></button>`; }).join('')}</div>` : `<div class="group"><div class="row"><span class="grow"><span class="t" style="display:block">Nadie te debe</span><span class="s">Cuando tengas un proyecto con saldo, aquí lo cobras con un toque.</span></span></div></div>`}
      ${mov.length ? `<div class="cap">Lo que cobraste por mes</div><div class="panel">${A.chart.cols(serie, { h: 130, fmt: (v) => fmt.money(v) })}</div>` : ''}
      <div class="cap">Movimientos</div>
      ${mov.length ? `<div class="group">${mov.slice(0, 30).map((x) => `<div class="row has-lead"><span class="lead ${x.in ? 'green' : 'pink'}">${A.icon(x.in ? 'arrowdown' : 'arrowup')}</span><span class="grow"><span class="t clip" style="display:block">${esc(x.t)}</span><span class="s clip">${esc(fmt.date(x.f, true))}${x.s ? ' · ' + esc(x.s) : ''}</span></span><span class="v num ${x.in ? 'up' : ''}">${x.in ? '+' : '−'}${fmt.money(x.m)}</span></div>`).join('')}</div>` : `<div class="group"><div class="row"><span class="grow"><span class="s">Aquí van a aparecer tus cobros y gastos.</span></span></div></div>`}
      ${D.facturas.length ? '<p class="foot-note"><button class="link" data-dn="full">Ver finanzas completas (facturas y rentabilidad)</button></p>' : ''}</div>`;
    root.firstElementChild.onclick = (e) => { const b = e.target.closest('[data-dn]'), c = e.target.closest('[data-cobrar]');
      if (c) A.cobrar(A.get.proyecto(c.dataset.cobrar)); else if (b) { if (b.dataset.dn === 'cobro') cobroSimple(); else if (b.dataset.dn === 'gasto') gastoSimple(); else { ui().full = true; A.render(); } } };
  }

  const TABS = [['resumen', 'Resumen'], ['facturas', 'Facturas'], ['movimientos', 'Movimientos'], ['rentabilidad', 'Rentabilidad'], ['recurrentes', 'Recurrentes']];
  A.view('finanzas', { title: 'Finanzas', icon: 'chart',
    render(root, param) {
      const s = ui(); s.tab = s.tab || 'resumen';
      if (!param && A.esencial() && !s.full) return dinero(root);
      const f = param && A.get.factura(param);
      if (param && !f) { root.innerHTML = `<div class="v-finanzas">${A.empty('doc', 'No encontramos esta factura', 'Puede que se haya eliminado.')}<p style="text-align:center"><button class="btn" data-go="finanzas">Ver finanzas</button></p></div>`; return; }
      if (f) root.innerHTML = facturaDetalle(f);
      else root.innerHTML = `<div class="v-finanzas"><h1 class="lt">Finanzas</h1><p class="lt-sub">${esc(hallazgo())}</p><div class="tabs">${A.seg('tab', TABS, s.tab)}</div>
        ${{ resumen, facturas, movimientos, rentabilidad, recurrentes }[s.tab]()}</div>`;
      const w = root.firstElementChild, tb = w.querySelector('.tabs'), on = tb && tb.querySelector('.on');
      if (on && tb.scrollWidth > tb.clientWidth) tb.scrollLeft = on.offsetLeft - (tb.clientWidth - on.offsetWidth) / 2;
      w.onclick = (ev) => {
        const q = (sel) => ev.target.closest(sel); let b;
        if ((b = q('[data-seg="tab"] button'))) { s.tab = b.dataset.v; A.render(); }
        else if ((b = q('[data-tabgo]'))) { s.tab = b.dataset.tabgo; A.render(); }
        else if ((b = q('[data-seg="mt"] button'))) { s.mt = b.dataset.v; A.render(); }
        else if ((b = q('[data-ff]'))) { s.ff = b.dataset.ff; A.render(); }
        else if ((b = q('th[data-sort]'))) { const st = s.tab === 'rentabilidad' ? s.rs : s.fs, k = b.dataset.sort; if (st.k === k) st.dir = -st.dir; else { st.k = k; st.dir = ['folio', 'cliente', 'nombre', 'estado'].includes(k) ? 1 : -1; } A.render(); }
        else if ((b = q('[data-pay]'))) pagoSheet(b.dataset.pay);
        else if ((b = q('[data-send]'))) { const x = A.get.factura(b.dataset.send); if (x) enviar(x); }
        else if ((b = q('[data-act]'))) ACT[b.dataset.act]();
        else if ((b = q('[data-sw]'))) { const r = A.data.recurrentes.find((x) => x.id === b.dataset.sw); if (r) { r.activo = !r.activo; A.commit(`Ingreso recurrente ${r.activo ? 'activado' : 'pausado'}: ${r.concepto}`, { tipo: 'nota', clienteId: r.clienteId }); } }
      };
      w.onchange = (ev) => { if (ev.target.matches('[data-mm]')) { s.mm = ev.target.value; A.render(); } };
    },
    add(param) { if (!param && A.esencial() && !ui().full) return elegirSimple(); const f = param && A.get.factura(param); if (f && calc.factSaldo(f) > 0) pagoSheet(f.id); else elegir(); },
  });
})();
