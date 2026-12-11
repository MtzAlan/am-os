/* AM OS — nube opcional (Supabase): inicio de sesión, datos sincronizados entre equipos y carga de lotes diarios.
   Solo se activa si js/config.js trae URL y clave. Sin eso, la app arranca igual que siempre. */
(function () {
  const C = window.AM_CONFIG || {}, T = 'am_docs';
  const standalone = !window.claude && window.top === window && location.protocol === 'https:';
  if (standalone && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  /* ---------- aviso de versión nueva ---------- */
  if ((standalone || window.AM_UPDATE_TEST) && C.version) {
    let shown = false;
    const banner = () => {
      if (shown) return; shown = true;
      const d = document.createElement('div'); d.id = 'upd'; d.setAttribute('role', 'status');
      d.innerHTML = '<span>Hay una versión nueva de AM OS</span><button type="button">Actualizar</button>';
      document.body.appendChild(d);
      d.querySelector('button').addEventListener('click', async (e) => {
        e.target.disabled = true; e.target.textContent = 'Actualizando…';
        try {
          const urls = ['./', 'index.html', ...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((n) => n.src || n.href).filter((u) => u.startsWith(location.origin))];
          await Promise.all(urls.map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
          if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
        } catch (err) {}
        location.reload();
      });
    };
    const check = async () => {
      if (shown || document.hidden) return;
      try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const j = await r.json(); if (j && j.v && String(j.v) !== String(C.version)) banner(); } catch (e) {}
    };
    setTimeout(check, 4000); setInterval(check, 5 * 60000);
    document.addEventListener('visibilitychange', check); window.addEventListener('online', check);
  }
  if (!C.supabaseUrl || !C.supabaseKey) return;

  let sb = null, uid = null;
  const lib = () => new Promise((ok, no) => { if (window.supabase) return ok(); const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const must = (r) => { if (r.error) throw r.error; return r.data; };

  A.cloud = {
    async list(col) { return must(await sb.from(T).select('id,data').eq('coleccion', col)).map((r) => Object.assign({}, r.data, { id: r.id })); },
    async get(col, id) { const d = must(await sb.from(T).select('data').eq('coleccion', col).eq('id', id).maybeSingle()); return d ? d.data : null; },
    async set(col, id, data) { must(await sb.from(T).upsert({ owner: uid, coleccion: col, id, data, updated_at: new Date().toISOString() }, { onConflict: 'owner,coleccion,id' })); },
    async addMissing(col, rows) { if (rows.length) must(await sb.from(T).upsert(rows.map((r) => ({ owner: uid, coleccion: col, id: r.id, data: r.data })), { onConflict: 'owner,coleccion,id', ignoreDuplicates: true })); },
    async del(col, id) { must(await sb.from(T).delete().eq('coleccion', col).eq('id', id)); },
    watch(col, fn) {
      try { sb.channel('am-' + col).on('postgres_changes', { event: '*', schema: 'public', table: T, filter: 'coleccion=eq.' + col }, () => fn()).subscribe(); } catch (e) {}
      document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); });
    },
    async signOut() { await sb.auth.signOut(); location.reload(); },
  };

  /* ---------- avisos (notificaciones push) ---------- */
  const FN = C.supabaseUrl + '/functions/v1/avisos';
  const b64 = (t) => { const p = '='.repeat((4 - (t.length % 4)) % 4), r = atob((t + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))); };
  const ab = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  A.cloud.avisos = {
    soportado: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    // 'activo' | 'inactivo' | 'bloqueado' | 'no' (este equipo no puede recibir avisos)
    async estado() {
      if (!this.soportado()) return 'no'; if (Notification.permission === 'denied') return 'bloqueado';
      try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && (await reg.pushManager.getSubscription()); return sub && Notification.permission === 'granted' ? 'activo' : 'inactivo'; } catch (e) { return 'inactivo'; }
    },
    async activar() {
      if (!this.soportado()) throw new Error(/iPhone|iPad/.test(navigator.userAgent) ? 'En iPhone los avisos solo funcionan con la app instalada en la pantalla de inicio (Compartir, Agregar a inicio) y iOS 16.4 o más nuevo.' : 'Este navegador no permite avisos.');
      const perm = await Notification.requestPermission(); // primero, mientras sigue vivo el toque del usuario
      if (perm !== 'granted') throw new Error('No diste permiso para los avisos. Puedes cambiarlo en Ajustes del iPhone, Notificaciones, AM OS.');
      const reg = await navigator.serviceWorker.ready;
      const k = await (await fetch(FN + '?clave=1')).json(); if (!k || !k.clave) throw new Error('El servidor de avisos no respondió. Intenta de nuevo en un momento.');
      let sub = await reg.pushManager.getSubscription();
      if (sub && sub.options && sub.options.applicationServerKey && ab(sub.options.applicationServerKey) !== k.clave) { await sub.unsubscribe(); sub = null; }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.clave) });
      const j = sub.toJSON();
      must(await sb.from('am_push').upsert({ owner: uid, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, equipo: /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Mac/.test(navigator.userAgent) ? 'Mac' : 'Otro' }, { onConflict: 'endpoint' }));
      const ses = (await sb.auth.getSession()).data.session;
      const r = await (await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ses.access_token }, body: JSON.stringify({ test: true }) })).json();
      if (!r || !r.ok) throw new Error('Quedó registrado, pero el aviso de prueba no salió' + (r && (r.error || (r.errores || []).join(', ')) ? ' (' + (r.error || r.errores.join(', ')) + ')' : '') + '.');
      return r;
    },
    async desactivar() { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && (await reg.pushManager.getSubscription()); if (sub) { try { await sb.from('am_push').delete().eq('endpoint', sub.endpoint); } catch (e) {} await sub.unsubscribe(); } },
  };
  const sinGlobo = () => { if (!document.hidden && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {}); };
  document.addEventListener('visibilitychange', sinGlobo); sinGlobo();

  /* ---------- pantalla de acceso ---------- */
  function gate(msg, alta) {
    document.getElementById('app').style.display = 'none'; const tabs = document.getElementById('tabs'); if (tabs) tabs.style.display = 'none';
    let g = document.getElementById('gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; document.body.appendChild(g); }
    const txt = alta ? 'Crear mi cuenta' : 'Entrar';
    g.innerHTML = `<form class="gate-c" autocomplete="on"><span class="gate-logo">${A.logo}</span><h1>AM OS</h1><p>${alta ? 'Elige el correo y la contraseña con los que vas a entrar.' : 'Entra con tu cuenta para ver tus datos.'}</p>
      <div class="group"><div class="frow"><label for="g-e">Correo</label><input id="g-e" name="email" type="email" autocomplete="username" required></div><div class="frow"><label for="g-p">Contraseña</label><input id="g-p" name="password" type="password" minlength="8" autocomplete="${alta ? 'new-password' : 'current-password'}" required></div></div>
      <p class="gate-err" role="alert">${A.esc(msg || '')}</p><button class="btn gate-b" type="submit">${txt}</button>
      <button class="gate-alt" type="button">${alta ? 'Ya tengo cuenta' : 'Es mi primera vez: crear mi cuenta'}</button></form>`;
    g.querySelector('.gate-alt').addEventListener('click', () => gate('', !alta));
    g.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault(); const f = e.target, b = f.querySelector('.gate-b'), err = f.querySelector('.gate-err');
      const cred = { email: f.email.value.trim(), password: f.password.value };
      b.disabled = true; b.textContent = alta ? 'Creando…' : 'Entrando…'; err.textContent = '';
      const fail = (m) => { b.disabled = false; b.textContent = txt; err.textContent = m; };
      if (alta) {
        const s = await sb.auth.signUp(cred);
        if (s.error) return fail(/registered|exists/i.test(s.error.message) ? 'Ese correo ya tiene cuenta. Toca "Ya tengo cuenta".' : 'No se pudo crear la cuenta. Usa una contraseña de 8 caracteres o más.');
        if (s.data && s.data.session) return enter(s.data.session);
      }
      const r = await sb.auth.signInWithPassword(cred);
      if (r.error) return fail(alta ? 'Esta app ya tiene dueño y no acepta cuentas nuevas.' : 'Correo o contraseña incorrectos.');
      enter(r.data.session);
    });
  }

  /* ---------- arranque con sesión ---------- */
  let entered = false, pushT = null, pulling = false;
  async function enter(session) {
    if (entered) return; entered = true; uid = session.user.id;
    const g = document.getElementById('gate'); if (g) g.remove();
    document.getElementById('app').style.display = ''; const tabs = document.getElementById('tabs'); if (tabs) tabs.style.display = '';
    A.start();
    // estado general (clientes, proyectos, tareas…): se baja al entrar y se sube con cada cambio; gana el último cambio.
    const persist = A.persist;
    A.persist = () => { persist(); if (pulling) return; clearTimeout(pushT); pushT = setTimeout(() => A.cloud.set('estado', 'main', { v: window.AIDEN_SEED_VERSION, data: A.data }).catch(() => A.toast('Sin conexión: el cambio se guardó solo en este equipo.')), 900); };
    const pull = async () => { try { const d = await A.cloud.get('estado', 'main'); if (d && d.data && d.v === window.AIDEN_SEED_VERSION && JSON.stringify(d.data) !== JSON.stringify(A.data)) { pulling = true; A.data = d.data; persist(); pulling = false; if (!document.querySelector('.scrim')) A.render(); } } catch (e) {} };
    await pull(); A.cloud.watch('estado', pull);
    lotes();
  }
  // lotes diarios: archivos lotes/AAAA-MM-DD.json listados en lotes/index.json. Cada prospecto se agrega una sola vez:
  // los ya importados se anotan en la nube (meta/lotes), así un lote que crece se completa y lo que el dueño elimina no regresa.
  async function lotes() {
    try {
      const idx = await (await fetch('lotes/index.json', { cache: 'no-store' })).json();
      const meta = (await A.cloud.get('meta', 'lotes')) || {}; const seen = new Set(meta.ids || []); const nuevos = [];
      for (const f of idx.slice(-14)) {
        const rows = await (await fetch('lotes/' + f, { cache: 'no-store' })).json();
        rows.forEach((p) => { if (!p || !p.id || seen.has(p.id)) return; seen.add(p.id); const d = Object.assign({}, p); delete d.id; nuevos.push({ id: p.id, data: d }); });
      }
      if (!nuevos.length) return;
      await A.cloud.addMissing('prospectos', nuevos);
      await A.cloud.set('meta', 'lotes', { ids: [...seen].slice(-5000) });
      if (A.prospectos && A.prospectos.reload) A.prospectos.reload();
      A.toast(nuevos.length === 1 ? 'Llegó 1 prospecto nuevo.' : 'Llegaron ' + nuevos.length + ' prospectos nuevos.');
    } catch (e) {}
  }

  A.boot = async function () {
    try { await lib(); sb = window.supabase.createClient(C.supabaseUrl, C.supabaseKey); }
    catch (e) { document.body.insertAdjacentHTML('beforeend', '<div id="gate"><div class="gate-c"><h1>AM OS</h1><p>No hay conexión para iniciar. Revisa tu internet y vuelve a abrir la app.</p></div></div>'); document.getElementById('app').style.display = 'none'; return; }
    const { data } = await sb.auth.getSession();
    if (data && data.session) enter(data.session); else gate();
  };
})();
