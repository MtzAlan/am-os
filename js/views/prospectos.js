/* AM OS — Prospectos: seguimiento diario tipo tablero (enviado, respondió, estado), con datos reales.
   Los prospectos viven en la base de la página (colección `prospectos`, id = "p" + teléfono de 10 dígitos):
   el lote diario se carga ahí y los checks de Alan se guardan ahí. Sin base (vista previa local) se usa localStorage. */
(function () {
  const esc = A.esc, hoy = () => A.today();
  const PAQ = [['', 'Por definir', 0], ['menu', 'Menú Digital $3,000', 3000], ['arranque', 'Arranque $3,900', 3900], ['negocio', 'Negocio $8,200', 8200], ['citas', 'Web + Citas $13,000 + $650/mes', 13000], ['mensual', 'Mensual $749 × 12', 8988], ['sistema', 'Sistema CRM/ERP $9,900 + $1,900/mes', 9900]];
  const ETAPAS = [['nuevo', 'Por enviar'], ['contactado', 'Enviado'], ['respondio', 'Respondió'], ['propuesta', 'Propuesta'], ['ganado', 'Ganado'], ['descartado', 'Descartado']];
  // estado visible: [clave, texto, color]
  const EST = { porenviar: ['Por enviar', 'gray'], esperando: ['Esperando respuesta', 'blue'], respondio: ['Respondió', 'green'], sinresp: ['Sin respuesta', 'orange'], propuesta: ['Propuesta', 'purple'], ganado: ['Ganado', 'mint'], descartado: ['Descartado', 'red'] };
  const SMART = [['porenviar', 'Por enviar', 'send', 'blue'], ['esperando', 'Esperando', 'clock', 'orange'], ['respondio', 'Respondieron', 'tick', 'green'], ['sinresp', 'Sin respuesta', 'alert', 'red'], ['seguir', 'Seguimiento hoy', 'bell', 'purple'], ['todos', 'Todos', 'list', 'gray']];
  const digits = (s) => String(s || '').replace(/\D/g, '').slice(-10);
  const paqOf = (k) => PAQ.find((p) => p[0] === k) || PAQ[0];
  const enviado = (p) => p.enviado === true || (p.enviado == null && ['contactado', 'respondio', 'propuesta', 'ganado'].includes(p.etapa));
  const resp = (p) => p.respondio || (p.etapa === 'respondio' || p.etapa === 'propuesta' || p.etapa === 'ganado' ? 'si' : '');
  const estado = (p) => (p.etapa === 'descartado' ? 'descartado' : p.etapa === 'ganado' ? 'ganado' : p.etapa === 'propuesta' ? 'propuesta' : resp(p) === 'si' ? 'respondio' : resp(p) === 'no' ? 'sinresp' : enviado(p) ? 'esperando' : 'porenviar');
  const activo = (p) => !['descartado', 'ganado'].includes(p.etapa);
  const toca = (p) => activo(p) && p.seguimiento && p.seguimiento <= hoy();

  function mensajeBase(p) {
    const n = p.negocio || 'su negocio', g = (p.giro || '').toLowerCase();
    if (/restaur|marisc|comida|fonda|taquer|cafe/.test(g)) return `Hola, buen día. Soy Alan, hago páginas web para negocios de la zona. Vi ${n} y le puedo armar gratis una muestra con su menú digital y un código QR para las mesas, usando sus propias fotos. Si le gusta, la publicamos por $3,000, y si no, no pasa nada. ¿Se la mando?`;
    if (/taller|mec[aá]n|auto/.test(g)) return `Hola, buen día. Soy Alan, hago páginas web para negocios de la zona. Vi ${n} y noté que no tiene página web. Hoy mucha gente busca "taller cerca de mí" y elige al que tiene servicios y precios a la vista. Le preparo gratis una muestra con sus servicios, reseñas y un botón para cotizar por WhatsApp. Si le convence, desde $749 al mes. ¿Le interesa verla?`;
    if (/lavador|refri|l[ií]nea blanca|electrodom/.test(g)) return `Hola, buen día. Soy Alan, hago páginas web para negocios de Guadalajara. Vi ${n} y noté que no tiene página propia. Cuando a alguien se le descompone la lavadora o el refri busca "reparación cerca de mí" y le habla al primero que muestra servicios y precios. Le preparo gratis una muestra de su página con sus servicios y un botón para cotizar por WhatsApp. Si le gusta, desde $3,900. ¿Se la mando?`;
    if (/consult|dent|m[eé]dic|doctor|cl[ií]nica/.test(g)) return `Hola, buen día. Soy Alan, hago páginas web y sistemas de citas para consultorios. Vi ${n} y no encontré una página donde los pacientes puedan agendar. Le puedo mostrar gratis una muestra con agenda en línea y recordatorios por WhatsApp, que ayudan a que no le fallen citas. ¿Le mando la muestra?`;
    return `¡Hola! Soy Alan, hago páginas web para negocios de la zona. Vi ${n} y no encontré una página con sus servicios y precios. Le preparo gratis una muestra con su catálogo, galería de trabajos y botón para agendar por WhatsApp. Si le gusta, la publicamos desde $3,900. ¿Se la comparto?`;
  }
  const msg = (p) => p.mensaje || mensajeBase(p);
  const wa = (p) => { const t = digits(p.telefono); return t.length === 10 ? `https://wa.me/52${t}?text=${encodeURIComponent(msg(p))}` : ''; };
  /* muestra personalizada (plantillas en /muestra/ del sitio): enlace con los datos del prospecto y mensaje para WhatsApp */
  const giroM = (g) => { g = String(g || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); if (/comput|laptop/.test(g)) return 'computadoras'; if (/celular|telefon/.test(g)) return 'celulares'; if (/lavador|refri|linea blanca|electrodom|secador/.test(g)) return 'lineablanca'; if (/cafe/.test(g)) return 'cafe'; if (/restaur|marisc|comida|fonda|taquer/.test(g)) return 'restaurante'; if (/estetic|barber|una|salon|belleza/.test(g)) return 'estetica'; if (/taller|mecan|auto/.test(g)) return 'taller'; return 'celulares'; };
  const muestra = (p) => `https://mtzalan.github.io/am-os/muestra/?g=${giroM(p.giro)}&n=${encodeURIComponent(p.negocio || '')}&tel=${digits(p.telefono)}&dir=${encodeURIComponent(p.direccion || '')}`;
  const msgM = (p) => `Hola, buen día. Soy Alan, hago páginas web para negocios de Guadalajara. Le preparé una muestra gratis de cómo se vería la página de ${p.negocio || 'su negocio'}: ${muestra(p)} Si le gusta, la dejamos lista con sus fotos y precios reales. ¿Qué le parece?`;
  // los prospectos de sistema (CRM/ERP) no llevan muestra de página web
  const conMuestra = (p) => p.paquete !== 'sistema';
  const waM = (p) => { const t = digits(p.telefono); return conMuestra(p) && t.length === 10 ? `https://wa.me/52${t}?text=${encodeURIComponent(msgM(p))}` : ''; };
  const tel = (t) => { const d = digits(t); return d.length === 10 ? `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}` : t || ''; };

  /* ---------- almacén ---------- */
  const S = { items: [], ready: false, mode: '', err: '', started: false };
  const LS = window.AM_DEMO ? 'am-os-demo-prospectos' : 'am-os-prospectos';
  const repaint = () => { if (['prospectos', 'inicio'].includes(A.route().name) && !document.querySelector('.scrim')) A.render(); };
  // Resumen para la pantalla de Inicio.
  A.prosp = { ready: () => S.ready, start: () => init(), cnt: (k) => (k === 'seguir' ? S.items.filter(toca).length : S.items.filter((p) => estado(p) === k).length), lista: (k) => S.items.filter((p) => (k === 'todos' ? true : k === 'seguir' ? toca(p) : estado(p) === k)) };
  async function init() {
    if (S.started) return; S.started = true;
    if (A.cloud) { // versión instalable: datos en la nube propia
      S.mode = 'cloud';
      const load = async () => { try { S.items = await A.cloud.list('prospectos'); S.err = ''; } catch (e) { S.err = 'No pude leer tus prospectos. Revisa tu conexión.'; } S.ready = true; repaint(); };
      S.reload = load; await load(); A.cloud.watch('prospectos', load); return;
    }
    let db = null; try { db = window.claude ? await window.claude.use('db') : null; } catch (e) { db = null; }
    if (!db) {
      S.mode = 'local';
      try { S.items = JSON.parse(localStorage.getItem(LS) || 'null') || (window.AM_PROSPECTOS_DEMO || []); } catch (e) { S.items = window.AM_PROSPECTOS_DEMO || []; }
      S.ready = true; return repaint();
    }
    S.mode = 'db'; S.db = db;
    const slow = setTimeout(() => { if (!S.ready) { S.ready = true; S.err = 'No puedo alcanzar la base todavía. Lo que ves puede estar desactualizado.'; repaint(); } }, 9000);
    db.collection('prospectos').onSnapshot((s) => {
      S.items = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
      if (!(s.metadata && s.metadata.fromCache)) { clearTimeout(slow); S.err = ''; }
      S.ready = true; repaint();
    }, () => { clearTimeout(slow); S.ready = true; S.err = 'Se perdió la conexión con la base. Recarga la página para volver a intentar.'; repaint(); });
  }
  async function save(id, patch, nota) {
    const i = S.items.findIndex((p) => p.id === id), prev = i >= 0 ? S.items[i] : null;
    const next = Object.assign({}, prev || {}, patch, { actualizado: new Date().toISOString() });
    if (nota) next.historial = (next.historial || []).concat([{ f: hoy(), t: nota }]).slice(-30);
    next.id = id; if (i >= 0) S.items[i] = next; else S.items.push(next);
    if (S.mode === 'cloud') {
      const data = Object.assign({}, next); delete data.id;
      try { await A.cloud.set('prospectos', id, data); } catch (e) { if (prev) S.items[i] = prev; else S.items = S.items.filter((p) => p.id !== id); A.toast('No se pudo guardar. Revisa tu conexión.'); repaint(); return false; }
    } else if (S.mode === 'db') {
      const data = Object.assign({}, next); delete data.id;
      try { await S.db.collection('prospectos').doc(id).set(data); } catch (e) { if (prev) S.items[i] = prev; else S.items = S.items.filter((p) => p.id !== id); A.toast('No se pudo guardar. Revisa tu conexión.'); repaint(); return false; }
    } else { try { localStorage.setItem(LS, JSON.stringify(S.items)); } catch (e) {} }
    return true;
  }
  async function remove(id) {
    const prev = S.items.slice(); S.items = S.items.filter((p) => p.id !== id);
    if (S.mode === 'cloud') { try { await A.cloud.del('prospectos', id); } catch (e) { S.items = prev; A.toast('No se pudo eliminar.'); } }
    else if (S.mode === 'db') { try { await S.db.collection('prospectos').doc(id).delete(); } catch (e) { S.items = prev; A.toast('No se pudo eliminar.'); } }
    else { try { localStorage.setItem(LS, JSON.stringify(S.items)); } catch (e) {} }
    repaint();
  }

  /* ---------- acciones de seguimiento ---------- */
  function marcarEnviado(p, on) {
    return on
      ? save(p.id, { enviado: true, etapa: p.etapa === 'nuevo' || !p.etapa ? 'contactado' : p.etapa, ultimoContacto: hoy(), seguimiento: A.addDays(hoy(), 3) }, 'Mensaje enviado')
      : save(p.id, { enviado: false, respondio: '', etapa: 'nuevo', ultimoContacto: '', seguimiento: '' }, 'Se desmarcó el envío');
  }
  function marcarResp(p, v) {
    const cur = resp(p), nv = cur === v ? '' : v;
    if (nv === 'si') return save(p.id, { enviado: true, respondio: 'si', etapa: ['propuesta', 'ganado'].includes(p.etapa) ? p.etapa : 'respondio', ultimoContacto: p.ultimoContacto || hoy(), seguimiento: hoy() }, 'Respondió');
    if (nv === 'no') return save(p.id, { enviado: true, respondio: 'no', etapa: 'contactado', ultimoContacto: p.ultimoContacto || hoy(), seguimiento: A.addDays(hoy(), 4) }, 'Sin respuesta');
    return save(p.id, { respondio: '', etapa: enviado(p) ? 'contactado' : 'nuevo' }, 'Se limpió la respuesta');
  }

  /* ---------- piezas ---------- */
  const pillE = (p) => { const [t, c] = EST[estado(p)]; return `<span class="pr-st" style="--lc:var(--f-${c})">${esc(t)}</span>`; };
  const segResp = (p) => { const r = resp(p); return `<span class="pr-resp" role="group" aria-label="¿Respondió?"><button data-resp="si" class="${r === 'si' ? 'on si' : ''}" aria-pressed="${r === 'si'}">Sí</button><button data-resp="no" class="${r === 'no' ? 'on no' : ''}" aria-pressed="${r === 'no'}">No</button></span>`; };
  function fila(p) {
    const e = enviado(p), w = wa(p), seg = p.seguimiento ? `<span class="${toca(p) ? 'down' : ''}">${toca(p) ? 'Seguimiento: ' : 'Seguir '}${esc(A.fmt.rel ? A.fmt.rel(p.seguimiento) : A.fmt.date(p.seguimiento))}</span>` : '';
    return `<div class="pr-row ${p.etapa === 'descartado' ? 'off' : ''}" data-id="${esc(p.id)}">
      <button class="pr-chk" data-env aria-pressed="${e}" aria-label="${e ? 'Marcar como no enviado' : 'Marcar mensaje enviado'}" title="Mensaje enviado"><span class="check ${e ? 'on' : ''}"></span></button>
      <button class="pr-main" data-open><b class="clip">${esc(p.negocio || 'Sin nombre')}</b><span class="clip">${esc([p.giro, (p.direccion || '').split(',').slice(-1)[0].trim()].filter(Boolean).join(' · '))}</span></button>
      <span class="pr-c pr-wa">${w ? `<a class="pr-wab" href="${esc(w)}" target="_blank" rel="noopener" data-wa title="Abrir WhatsApp con el mensaje listo">${A.icon('send')}<span>WhatsApp</span></a>${waM(p) ? `<a class="pr-wab pr-mb" href="${esc(waM(p))}" target="_blank" rel="noopener" data-wa title="Enviar por WhatsApp la muestra de su página">${A.icon('globe')}<span>Muestra</span></a>` : ''}` : `<span class="faint small">${p.whatsapp === 'No' ? 'Sin WhatsApp' : 'Sin teléfono'}</span>`}</span>
      <span class="pr-c pr-r">${segResp(p)}</span>
      <span class="pr-c pr-e">${pillE(p)}</span>
      <span class="pr-c pr-s small muted">${seg}</span>
      <button class="pr-more" data-open aria-label="Abrir ficha">${A.icon('chev')}</button>
    </div>`;
  }
  function filtra(u) {
    const q = (u.q || '').toLowerCase();
    return S.items.filter((p) => {
      if (q && ![p.negocio, p.giro, p.direccion, p.telefono, p.notas].join(' ').toLowerCase().includes(q)) return false;
      const e = estado(p);
      if (u.f === 'todos') return u.desc || e !== 'descartado';
      if (u.f === 'seguir') return toca(p);
      return e === u.f;
    });
  }

  function index(root) {
    const u = A.ui.prospectos; u.f = u.f || 'porenviar'; u.col = u.col || {};
    const all = S.items, cnt = (k) => (k === 'todos' ? all.filter((p) => estado(p) !== 'descartado').length : k === 'seguir' ? all.filter(toca).length : all.filter((p) => estado(p) === k).length);
    const env = all.filter((p) => enviado(p) && p.etapa !== 'descartado').length, tot = all.filter((p) => p.etapa !== 'descartado').length, rsp = all.filter((p) => resp(p) === 'si').length;
    const list = filtra(u), lotes = [...new Set(list.map((p) => p.lote || p.alta || ''))].sort().reverse();
    const sub = !S.ready ? 'Cargando tus prospectos…' : S.err ? S.err : tot ? `${env} de ${tot} con mensaje enviado · ${rsp} ${rsp === 1 ? 'respondió' : 'respondieron'}${cnt('seguir') ? ' · ' + cnt('seguir') + ' para dar seguimiento hoy' : ''}` : 'Aún no hay prospectos. El lote diario aparecerá aquí.';
    root.innerHTML = `<div class="v-prospectos">
      <h1 class="lt">Prospectos</h1><p class="lt-sub">${esc(sub)}</p>
      <div class="smart">${SMART.map(([k, l, i, c]) => `<button class="smc ${u.f === k ? 'on' : ''}" style="--lc:var(--f-${c})" data-f="${k}" aria-pressed="${u.f === k}"><span class="ic">${A.icon(i)}</span><span class="v num">${cnt(k)}</span><span class="l">${l}</span></button>`).join('')}</div>
      <div class="pr-tools"><label class="pr-q">${A.icon('search')}<input type="search" placeholder="Buscar negocio, giro o zona" value="${esc(u.q || '')}" data-q aria-label="Buscar"></label>${u.f === 'todos' ? `<button class="chip ${u.desc ? 'on' : ''}" data-desc>${u.desc ? 'Ocultar' : 'Mostrar'} descartados</button>` : ''}</div>
      ${S.mode === 'local' && !window.AM_DEMO ? '<p class="foot-note">Vista previa: abre AM OS con tu sesión de Claude para ver y guardar tus prospectos reales.</p>' : ''}
      ${!S.ready ? `<div class="group">${A.empty('clock', 'Cargando', 'Un momento.')}</div>` : !list.length ? `<div class="group">${A.empty('tick', u.q ? 'Sin resultados' : 'Nada en esta lista', u.q ? 'Prueba con otra búsqueda.' : 'Cambia de mosaico para ver el resto.')}</div>` : lotes.map((l, gi) => {
        const g = list.filter((p) => (p.lote || p.alta || '') === l), ge = g.filter(enviado).length, shut = u.col[l];
        return `<section class="pr-g" style="--gc:${A.palette[gi % 7]}"><button class="pr-gh" data-col="${esc(l)}" aria-expanded="${!shut}"><i class="car ${shut ? '' : 'open'}">${A.icon('chev')}</i><b>${l ? 'Lote del ' + esc(A.fmt.date(l)) : 'Sin lote'}</b><span class="c">${g.length}</span><span class="grow"></span><span class="pr-pg"><i style="width:${g.length ? Math.round((ge / g.length) * 100) : 0}%"></i></span><span class="small muted num">${ge} de ${g.length} enviados</span></button>
          ${shut ? '' : `<div class="group"><div class="pr-head"><span></span><span>Negocio</span><span>Mensaje</span><span>¿Respondió?</span><span>Estado</span><span>Seguimiento</span><span></span></div>${g.map(fila).join('')}</div>`}</section>`; }).join('')}
      <p class="foot-note">Marca el círculo cuando ya enviaste el mensaje y después indica si respondió. Cada cambio se guarda al momento.</p></div>`;

    const byId = (el) => S.items.find((p) => p.id === el.closest('[data-id]').dataset.id);
    root.querySelector('.v-prospectos').addEventListener('click', async (e) => {
      const t = e.target, b = (s) => t.closest(s);
      if (b('[data-f]')) { u.f = b('[data-f]').dataset.f; return A.render(); }
      if (b('[data-desc]')) { u.desc = !u.desc; return A.render(); }
      if (b('[data-col]')) { const k = b('[data-col]').dataset.col; u.col[k] = !u.col[k]; return A.render(); }
      if (b('[data-wa]')) { const p = byId(t); if (p && !enviado(p)) A.toast('Cuando lo envíes, marca el círculo de ' + (p.negocio || 'ese prospecto') + '.'); return; }
      if (b('[data-env]')) { const p = byId(t); if (!p) return; const on = !enviado(p); b('[data-env]').querySelector('.check').classList.toggle('on', on); await marcarEnviado(p, on); return setTimeout(repaint, 380); }
      if (b('[data-resp]')) { const p = byId(t); if (!p) return; await marcarResp(p, b('[data-resp]').dataset.resp); return repaint(); }
      if (b('[data-open]')) { const p = byId(t); if (p) ficha(p); }
    });
    const q = root.querySelector('[data-q]'); let qt;
    q.addEventListener('input', () => { u.q = q.value; clearTimeout(qt); qt = setTimeout(() => { A.render(); const n = document.querySelector('.v-prospectos [data-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220); });
  }

  /* ---------- prospecto ganado: crea cliente, proyecto y tareas ---------- */
  const monto = (p) => +String(p.precio || '').replace(/[^\d.]/g, '') || paqOf(p.paquete)[2] || 0;
  const proyDe = (p) => p.proyectoId && (A.data.proyectos || []).find((x) => x.id === p.proyectoId);
  function convertir(p) {
    if (proyDe(p)) return proyDe(p);
    const D = A.data, t = A.today(), e = (D.equipo[0] || {}).id || '', t10 = digits(p.telefono);
    let c = D.clientes.find((x) => (t10 && digits(x.telefono) === t10) || x.nombre.toLowerCase() === String(p.negocio || '').toLowerCase());
    if (!c) { c = { id: A.id('c'), nombre: p.negocio || 'Cliente', razon: '', contacto: '', correo: '', telefono: tel(p.telefono), industria: p.giro || '', direccion: p.direccion || '', web: '', registro: t, ejecutivoId: e, estado: 'Cliente activo', notas: p.notas || '' }; D.clientes.push(c); }
    else c.estado = 'Cliente activo';
    const n = Math.max(2600, ...D.proyectos.map((x) => +(/^AM-(\d+)$/.exec(x.codigo) || [])[1] || 0)) + 1;
    const nom = (paqOf(p.paquete)[1] || '').replace(/\s*\$.*$/, ''), q = p.cot && p.cot.it && p.cot.it.length ? p.cot : null;
    const m = q ? q.it.reduce((s, r) => s + (+r[2] || 0) * (+r[3] || 0), 0) : monto(p), dias = q && q.ent > 0 ? +q.ent : 14;
    const pr = { id: A.id('p'), codigo: 'AM-' + n, nombre: (p.paquete ? nom : 'Página web') + ' · ' + c.nombre, clienteId: c.id, servicio: (A.SERVICIOS || []).includes('Página web') ? 'Página web' : (A.SERVICIOS || [''])[0], responsableId: e, equipo: e ? [e] : [], inicio: t, entrega: A.addDays(t, dias), iva: q && q.iva ? '16' : '', anticipoPct: q && q.ant ? +q.ant : 50, cotFolio: q ? q.f : '', presupuesto: m, presupuestoCosto: 0, avance: 0, prioridad: 'Media', estado: 'Planeación',
      alcance: { vendido: q ? (q.s || nom) : p.paquete ? nom : '', incluye: q ? q.it.map((r) => r[0] + (r[1] ? ': ' + r[1] : '')) : [], noIncluye: [], modulos: 0, unidad: 'módulos', funcionalidades: [], revisiones: { incluidas: 2, usadas: 0 }, hitos: [] },
      entregables: [], riesgos: [], dependencias: [], historial: [{ fecha: t, t: q ? 'Proyecto creado desde la cotización ' + q.f + ' aceptada' : 'Proyecto creado desde el prospecto ganado' }] };
    D.proyectos.push(pr);
    A.crearPasos(pr, dias);
    A.commit('Prospecto ganado: ' + c.nombre + ' pasó a clientes y proyectos', { tipo: 'proyecto', proyectoId: pr.id, clienteId: c.id });
    save(p.id, { proyectoId: pr.id, clienteId: c.id }, 'Se creó el proyecto ' + pr.codigo);
    A.toast(pr.codigo + ' creado con su cliente y 5 tareas');
    return pr;
  }

  /* ---------- cotización: documento limpio que se abre con un enlace ---------- */
  const COT_BASE = 'https://mtzalan.github.io/am-os/cotizacion/';
  const COT_PAQ = {
    menu: ['Menú Digital', 'página con menú y código QR', 'Página web de una sección con menú digital', 'Menú con fotos, código QR para las mesas, pedidos por WhatsApp, mapa y ficha de Google Maps'],
    arranque: ['Paquete Arranque', 'página web de una sección', 'Página web de una sección', 'Botón de WhatsApp, mapa, horarios y fotos del negocio'],
    negocio: ['Paquete Negocio', 'página web de hasta 5 secciones', 'Página web de hasta 5 secciones', 'Galería, formulario de contacto, SEO local y ficha de Google Maps'],
    citas: ['Web + Citas', 'página web con agenda en línea', 'Página web con agenda en línea', 'Agenda de citas, base de clientes y recordatorios automáticos por WhatsApp'],
    mensual: ['Paquete Negocio sin pago inicial', '12 mensualidades', 'Página web de hasta 5 secciones (mensualidad)', 'Galería, formulario de contacto, SEO local y ficha de Google Maps'],
    sistema: ['Sistema de gestión', 'sistema CRM/ERP a la medida', 'Sistema de gestión a la medida', 'Clientes, cotizaciones, trabajos y asistencia del equipo'],
    '': ['Página web', '', 'Página web a la medida', ''],
  };
  const condBase = (iva) => ['Precios en pesos mexicanos (MXN). ' + (iva ? 'El total ya incluye IVA.' : 'No incluyen IVA; si requiere factura se agrega el 16%.'), 'Forma de pago: anticipo para iniciar y el resto contra entrega.', 'El tiempo de entrega corre a partir del anticipo y de recibir fotos, textos y logotipo.', 'Incluye dominio y hosting del primer año. Renovación: $2,500 al año o $300 al mes.', 'Incluye 2 rondas de cambios. Cambios adicionales o secciones nuevas se cotizan aparte.', 'El contenido (fotos, textos y precios) lo proporciona el cliente.'].join('\n');
  const condSis = (iva) => [condBase(iva).split('\n')[0], 'Forma de pago: anticipo para iniciar y el resto al entregar el sistema funcionando.', 'El tiempo de entrega corre a partir del anticipo y de recibir su lista de precios, clientes y personal.', 'La mensualidad cubre hasta 15 personas e incluye alojamiento, respaldos, soporte y mejoras. De 16 a 40 personas: $2,900 al mes.', 'Sin plazo forzoso: puede cancelar cualquier mes y se le entregan sus datos en Excel.', 'Las funciones nuevas a la medida se cotizan aparte.'].join('\n');
  const cotUrl = (q) => COT_BASE + '?d=' + btoa(unescape(encodeURIComponent(JSON.stringify(q)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const cotMsg = (p) => `Hola, buen día. Le comparto la cotización ${p.cot.f} para ${p.negocio || 'su negocio'}: ${cotUrl(p.cot)}\nQuedo atento a cualquier duda.`;
  const waCot = (p) => { const t = digits(p.telefono); return t.length === 10 ? `https://wa.me/52${t}?text=${encodeURIComponent(cotMsg(p))}` : ''; };
  function cotizar(p) {
    const emp = A.data.empresa || (A.data.empresa = {}), k = p.cot, pq = COT_PAQ[p.paquete || ''] || COT_PAQ[''], cBase = p.paquete === 'sistema' ? condSis : condBase, base = monto(p) || 0, mens = p.paquete === 'mensual';
    const it = k ? k.it : [[pq[2], pq[3], mens ? 12 : 1, mens ? 749 : base], [p.paquete === 'sistema' ? 'Carga de precios y clientes, y capacitación del equipo' : 'Dominio y hosting del primer año', '', 1, 0]];
    const v = { cliente: (k && k.c) || p.negocio || '', servicio: (k && k.s) || pq[0], c1: it[0] ? it[0][0] : '', d1: it[0] ? it[0][1] : '', n1: it[0] ? it[0][2] : 1, p1: it[0] ? it[0][3] : 0, c2: it[1] ? it[1][0] : '', p2: it[1] ? it[1][3] : 0, c3: it[2] ? it[2][0] : '', p3: it[2] ? it[2][3] : 0,
      iva: k ? (k.iva ? '1' : '') : '', ant: k ? k.ant : 50, ent: k ? k.ent : 14, vig: k ? k.v : 15, nombre: (k && k.n) || emp.cotNombre || (A.data.equipo[0] || {}).nombre || 'Alan Martínez', tel: (k && k.tel) || emp.cotTel || '', mail: (k && k.mail) || emp.cotMail || '', cond: k ? k.cond.join('\n') : cBase(false) };
    A.sheet({ title: k ? 'Cotización ' + k.f : 'Nueva cotización', ok: 'Crear y ver', wide: true,
      html: `<div class="v-prospectos-f">${A.form([{ name: 'cliente', label: 'Para', placeholder: 'Nombre del negocio' }, { name: 'servicio', label: 'Servicio', placeholder: 'Paquete Negocio' }, '—',
        { name: 'c1', label: 'Concepto 1', placeholder: 'Qué le vas a hacer' }, { name: 'd1', label: 'Detalle', placeholder: 'Qué incluye' }, { name: 'n1', label: 'Cantidad', type: 'number' }, { name: 'p1', label: 'Precio', type: 'money' }, '—',
        { name: 'c2', label: 'Concepto 2', placeholder: 'Opcional' }, { name: 'p2', label: 'Precio', type: 'money' }, { name: 'c3', label: 'Concepto 3', placeholder: 'Opcional' }, { name: 'p3', label: 'Precio', type: 'money' }, '—',
        { name: 'iva', label: 'Factura', type: 'select', options: [['', 'Sin IVA'], ['1', 'Sumar IVA 16%']] }, { name: 'ant', label: 'Anticipo %', type: 'number' }, { name: 'ent', label: 'Entrega (días)', type: 'number' }, { name: 'vig', label: 'Vigencia (días)', type: 'number' }, '—',
        { name: 'nombre', label: 'Cotiza', placeholder: 'Tu nombre' }, { name: 'tel', label: 'Tu WhatsApp', placeholder: 'Aparece al pie' }, { name: 'mail', label: 'Tu correo', placeholder: 'Opcional' }, '—',
        { name: 'cond', label: 'Condiciones (una por línea)', type: 'textarea' }], v)}<p class="foot-note">Un concepto con precio 0 aparece como "Incluido". Tus datos se guardan para la próxima cotización.</p></div>`,
      onOk(el) {
        const f = A.readForm(el); if (!f.cliente) { A.toast('Escribe para quién es.'); return false; } if (!f.c1) { A.toast('Escribe al menos un concepto.'); return false; }
        const items = [[f.c1, f.d1, Math.max(1, f.n1 || 1), f.p1 || 0]]; if (f.c2) items.push([f.c2, '', 1, f.p2 || 0]); if (f.c3) items.push([f.c3, '', 1, f.p3 || 0]);
        let folio = k && k.f; if (!folio) { emp.cotN = (emp.cotN || 0) + 1; folio = 'COT-' + new Date().getFullYear() + '-' + String(emp.cotN).padStart(4, '0'); }
        Object.assign(emp, { cotNombre: f.nombre, cotTel: f.tel, cotMail: f.mail });
        let cond = f.cond.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 12); if (!k && f.iva) cond = cBase(true).split('\n');
        if (f.ent) cond = cond.map((c) => (/^El tiempo de entrega corre/.test(c) ? `Entrega estimada: ${f.ent} días naturales a partir del anticipo y de recibir ${p.paquete === 'sistema' ? 'su lista de precios, clientes y personal' : 'fotos, textos y logotipo'}.` : c));
        const q = { c: f.cliente, f: folio, d: (k && k.d) || hoy(), v: f.vig || 15, n: f.nombre, s: f.servicio, ss: (COT_PAQ[p.paquete || ''] || [])[1] || '', it: items, iva: f.iva ? 1 : 0, ant: f.ant || 0, ent: f.ent || 0, tel: f.tel, mail: f.mail, cond };
        if (p.paquete === 'citas') q.mes = 'Servicio mensual de agenda y recordatorios: $650 al mes a partir de la publicación.';
        if (p.paquete === 'sistema') q.mes = 'Mensualidad: $1,900' + (f.iva ? ' más IVA' : '') + ' hasta 15 personas, a partir de la entrega.';
        window.open(cotUrl(q), '_blank', 'noopener');
        const tot = items.reduce((s, r) => s + r[2] * r[3], 0);
        A.commit('');
        save(p.id, { cot: q, precio: p.precio || String(tot), etapa: ['nuevo', 'contactado', 'respondio'].includes(p.etapa || 'nuevo') ? 'propuesta' : p.etapa, enviado: true, respondio: p.respondio || 'si' }, 'Cotización ' + folio + ' por ' + A.fmt.money(tot * (q.iva ? 1.16 : 1))).then(() => { repaint(); A.toast('Cotización ' + folio + ' lista. Envíala desde la ficha.'); });
      } });
  }

  /* ---------- ficha y alta ---------- */
  const campos = (p) => [
    { name: 'negocio', label: 'Negocio', placeholder: 'Nombre del negocio' }, { name: 'giro', label: 'Giro', placeholder: 'Restaurante, taller, estética…' },
    { name: 'telefono', label: 'WhatsApp', placeholder: '10 dígitos' }, { name: 'direccion', label: 'Dirección', placeholder: 'Calle, colonia, municipio' }, '—',
    { name: 'etapa', label: 'Etapa', type: 'select', options: ETAPAS }, { name: 'paquete', label: 'Paquete', type: 'select', options: PAQ.map((x) => [x[0], x[1]]) },
    { name: 'precio', label: 'Precio cotizado', placeholder: 'Lo que le propusiste, ej. $3,000' },
    { name: 'seguimiento', label: 'Seguimiento', type: 'date' }, '—',
    { name: 'notas', label: 'Notas', type: 'textarea', placeholder: 'Lo que te dijo, horarios, con quién hablar…' },
    { name: 'mensaje', label: 'Mensaje', type: 'textarea', placeholder: p ? mensajeBase(p) : 'Si lo dejas vacío se arma uno según el giro.' },
  ];
  function ficha(p) {
    const hist = (p.historial || []).slice().reverse().slice(0, 8);
    A.sheet({ title: p.negocio || 'Prospecto', ok: 'Guardar', wide: true,
      html: `<div class="v-prospectos-f"><div class="pr-top">${pillE(p)}<span class="muted">${esc([p.giro, tel(p.telefono)].filter(Boolean).join(' · '))}</span></div>
        <div class="pr-qa">${wa(p) ? `<a class="qa" href="${esc(wa(p))}" target="_blank" rel="noopener" style="--lc:var(--f-green)"><span>${A.icon('send')}</span>WhatsApp</a>` : ''}${waM(p) ? `<a class="qa" href="${esc(waM(p))}" target="_blank" rel="noopener" style="--lc:var(--f-blue)"><span>${A.icon('globe')}</span>Muestra</a>` : ''}<button class="qa" data-cot style="--lc:var(--f-indigo)"><span>${A.icon('doc')}</span>Cotización</button><button class="qa" data-mas style="--lc:var(--f-gray)"><span>${A.icon('more')}</span>Más</button></div>
        ${proyDe(p) ? `<button class="btn pr-big plain" data-proy>${A.icon('folder')}Ver su proyecto</button>` : ['propuesta', 'ganado'].includes(p.etapa) ? `<button class="btn pri pr-big" data-conv>${A.icon('folder')}Aceptó: pasar a proyecto</button>` : ''}
        ${A.form(campos(p), Object.assign({}, p, { telefono: tel(p.telefono), etapa: p.etapa || 'nuevo' }))}
        ${hist.length ? `<div class="cap">Historial</div><div class="group">${hist.map((h) => `<div class="row"><span class="grow">${esc(h.t)}</span><span class="small muted">${esc(A.fmt.date(h.f))}</span></div>`).join('')}</div>` : ''}
        <p style="margin-top:18px"><button class="btn plain danger" data-del>${A.icon('trash')}Eliminar prospecto</button></p></div>`,
      onOpen(el, close) {
        const copyM = async () => { try { if (navigator.share) await navigator.share({ title: 'Muestra para ' + (p.negocio || ''), url: muestra(p) }); else { await navigator.clipboard.writeText(muestra(p)); A.toast('Enlace de la muestra copiado.'); } } catch (e) { try { await navigator.clipboard.writeText(muestra(p)); A.toast('Enlace de la muestra copiado.'); } catch (x) {} } };
        el.querySelector('[data-mas]').onclick = (e) => { const r = e.currentTarget.getBoundingClientRect(); A.ctx.open({ el: e.currentTarget, plain: true, items: [{ t: 'Copiar mensaje', ic: 'doc', run: copyMsg }, conMuestra(p) && { t: 'Ver la muestra', ic: 'eye', href: muestra(p) }, conMuestra(p) && { t: 'Compartir enlace de la muestra', ic: 'link', run: copyM }, wa(p) && { t: 'Llamar', ic: 'phone', href: 'tel:+52' + digits(p.telefono) }].filter(Boolean) }, r.left + r.width / 2, r.bottom); };
        const copyMsg = async () => { try { await navigator.clipboard.writeText(el.querySelector('[name=mensaje]').value.trim() || mensajeBase(p)); A.toast('Mensaje copiado.'); } catch (e) { A.toast('No se pudo copiar.'); } };
        el.querySelector('[data-cot]').onclick = (e) => { if (!p.cot) { close(); return setTimeout(() => cotizar(p), 320); } const r = e.currentTarget.getBoundingClientRect();
          A.ctx.open({ el: e.currentTarget, plain: true, items: [waCot(p) && { t: 'Enviar por WhatsApp', ic: 'send', href: waCot(p) }, { t: 'Ver cotización ' + p.cot.f, ic: 'eye', href: cotUrl(p.cot) }, { t: 'Copiar enlace', ic: 'link', run: () => navigator.clipboard.writeText(cotUrl(p.cot)).then(() => A.toast('Enlace de la cotización copiado.'), () => A.toast('No se pudo copiar.')) }, { t: 'Editar cotización', ic: 'edit', sep: true, run: () => { close(); setTimeout(() => cotizar(S.items.find((x) => x.id === p.id) || p), 320); } }].filter(Boolean) }, r.left + r.width / 2, r.bottom); };
        const bp = el.querySelector('[data-proy]'); if (bp) bp.onclick = () => { close(); A.go('proyectos', p.proyectoId); };
        const bc = el.querySelector('[data-conv]'); if (bc) bc.onclick = async () => { const v = A.readForm(el); v.telefono = digits(v.telefono); v.etapa = 'ganado'; await save(p.id, Object.assign(v, { enviado: true, respondio: 'si' }), p.etapa !== 'ganado' ? 'Etapa: Ganado' : ''); close(); const pr = convertir(S.items.find((x) => x.id === p.id) || p); A.go('proyectos', pr.id); };
        let armed = false; const d = el.querySelector('[data-del]');
        d.onclick = () => { if (!armed) { armed = true; d.lastChild.textContent = 'Toca otra vez para eliminar'; return; } close(); remove(p.id); A.toast('Se eliminó ' + (p.negocio || 'el prospecto') + '.'); };
      },
      onOk(el) {
        const v = A.readForm(el); if (!v.negocio) { A.toast('Escribe el nombre del negocio.'); return false; }
        v.telefono = digits(v.telefono);
        const patch = Object.assign({}, v);
        if (v.etapa !== (p.etapa || 'nuevo')) { patch.enviado = v.etapa !== 'nuevo' && v.etapa !== 'descartado' ? true : v.etapa === 'nuevo' ? false : enviado(p); if (v.etapa === 'nuevo' || v.etapa === 'contactado') patch.respondio = ''; if (['respondio', 'propuesta', 'ganado'].includes(v.etapa)) patch.respondio = 'si'; }
        save(p.id, patch, v.etapa !== (p.etapa || 'nuevo') ? 'Etapa: ' + (ETAPAS.find((e) => e[0] === v.etapa) || [])[1] : '').then(() => { if (v.etapa === 'ganado' && p.etapa !== 'ganado') convertir(S.items.find((x) => x.id === p.id) || p); repaint(); });
      },
      onClose: repaint });
  }

  if (A.ctx) A.ctx.add('.v-prospectos .pr-row', (el) => {
    const p = S.items.find((x) => x.id === el.dataset.id); if (!p) return null; const e = enviado(p);
    const its = [wa(p) && { t: 'Abrir WhatsApp', ic: 'send', href: wa(p) },
      { t: e ? 'Marcar como no enviado' : 'Marcar como enviado', ic: 'check', run: () => marcarEnviado(p, !e).then(repaint) },
      waM(p) && { t: 'Enviar muestra', ic: 'globe', href: waM(p) },
      { t: 'Ver ficha', ic: 'doc', sep: true, run: () => ficha(p) },
      p.etapa !== 'descartado' && { t: 'Descartar', ic: 'trash', danger: true, sep: true, run: () => save(p.id, { etapa: 'descartado' }, 'Etapa: Descartado').then(() => { repaint(); A.toast('Se descartó ' + (p.negocio || 'el prospecto') + '.'); }) }];
    const [et, ec] = EST[estado(p)], m = msg(p);
    its.peek = `<div class="pk-k" style="--lc:var(--f-${ec})">${A.icon('target')}${esc(et)}${p.paquete ? ' · ' + esc(paqOf(p.paquete)[1]) : ''}</div><div class="pk-n">${esc(p.negocio || 'Prospecto')}</div><div class="pk-s">${esc([p.giro, tel(p.telefono)].filter(Boolean).join(' · '))}</div>
      ${p.direccion ? `<div class="pk-s">${esc(p.direccion)}</div>` : ''}${p.precio ? `<div class="pk-big"><b class="num">${esc(p.precio)}</b><span>cotizado</span></div>` : ''}
      <div class="pk-box"><i>${p.notas ? 'Notas' : 'Mensaje listo'}</i><span>${esc((p.notas || m).slice(0, 170))}${(p.notas || m).length > 170 ? '…' : ''}</span></div><div class="pk-hint">Toca la tarjeta para abrir la ficha</div>`;
    its.pop = () => ficha(p); return its;
  });

  A.view('prospectos', { title: 'Prospectos', icon: 'target',
    render(root) { init(); index(root); },
    add() {
      A.sheet({ title: 'Nuevo prospecto', ok: 'Agregar', onClose: repaint, html: A.form(campos(null).filter((f) => f === '—' || !['etapa', 'seguimiento'].includes(f.name)), {}),
        onOk(el) {
          const v = A.readForm(el); if (!v.negocio) { A.toast('Escribe el nombre del negocio.'); return false; }
          v.telefono = digits(v.telefono);
          const id = v.telefono.length === 10 ? 'p' + v.telefono : A.id('p');
          if (S.items.some((p) => p.id === id)) { A.toast('Ya tienes un prospecto con ese teléfono.'); return false; }
          save(id, Object.assign(v, { etapa: 'nuevo', enviado: false, respondio: '', whatsapp: v.telefono ? 'Sí' : 'Sin confirmar', fuente: 'Manual', lote: hoy(), alta: hoy() }), 'Agregado a mano').then(() => { A.ui.prospectos.f = 'porenviar'; repaint(); });
        } });
    } });
  A.prospectos = { store: S, estado, enviado, reload: () => S.reload && S.reload() };
})();
