// =====================================================================
// Efecto al cambiar entre tema claro y oscuro (solo decoración)
// Tinta que cubre la pantalla, un gato gigante que pasa, el círculo de siempre, o «Sorpresa».
// Se elige en Ajustes (página del asesor) o con clic derecho sobre el botón de tema.
// Respeta «Animaciones: Pocas» y el ajuste de la computadora de reducir movimiento.
// =====================================================================
(function () {
    var root = document.documentElement;
    function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function vivo() { try { var a = localStorage.getItem('fxAnim'); return a !== 'pocas' && (!reduce || a === 'todas'); } catch (e) { return !reduce; } }
    var CSS = `
html.fx-vt-tema::view-transition-old(root), html.fx-vt-tema::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
.fx-tema-capa { position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: 2147483000; pointer-events: none; }
.fxg { position: absolute; left: 0; top: calc(var(--h) * -.3); height: calc(var(--h) * 1.6); will-change: transform; }
.fxg-salta { position: absolute; inset: 0; animation: fxgSalta .28s ease-in-out infinite alternate; }
.fxg-cuerpo, .fxg-cola, .fxg-cabeza, .fxg-oreja { background: repeating-linear-gradient(104deg, transparent 0 7px, var(--p) 7px 9px, transparent 9px 15px), var(--c); }
.fxg-cuerpo { position: absolute; top: 0; bottom: 0; left: var(--cola); width: var(--cu); border-radius: calc(var(--h) * .5); box-shadow: inset 0 calc(var(--h) * -.06) calc(var(--h) * .12) rgba(0,0,0,.14); }
.fxg-cola { position: absolute; left: 0; top: 34%; width: calc(var(--cola) + var(--h) * .3); height: calc(var(--h) * .17); border-radius: calc(var(--h) * .1); transform-origin: 100% 50%; animation: fxgCola .45s ease-in-out infinite alternate; }
.fxg-cabeza { position: absolute; left: calc(var(--cola) + var(--cu) - var(--h) * .35); top: calc(var(--h) * .42); width: calc(var(--h) * .9); height: calc(var(--h) * .82); border-radius: 50%; box-shadow: 0 calc(var(--h) * .02) calc(var(--h) * .06) rgba(0,0,0,.18); }
.fxg-cabeza { isolation: isolate; } .fxg-cabeza i { position: absolute; display: block; } .fxg-cabeza .fxg-oreja { z-index: -1; }
.fxg-boca { left: 41%; top: 66%; width: 18%; height: 7%; border: 3px solid var(--b); border-top: 0; border-radius: 0 0 50% 50% / 0 0 100% 100%; clip-path: inset(0 0 0 0); background: none !important; }
.fxg-oreja { left: 8%; top: -14%; width: 32%; height: 40%; clip-path: polygon(0 100%, 30% 0, 100% 100%); }
.fxg-oreja.d { left: auto; right: 8%; clip-path: polygon(0 100%, 70% 0, 100% 100%); }
.fxg-ojo { top: 34%; left: 22%; width: 16%; height: 19%; border-radius: 50%; background: var(--o); box-shadow: inset 0 0 0 3px rgba(0,0,0,.25); animation: fxgParpadea 2.2s infinite; }
.fxg-ojo.d { left: auto; right: 22%; }
.fxg-ojo::after { content: ''; position: absolute; left: 42%; top: 12%; width: 16%; height: 76%; border-radius: 50%; background: #0b0b0d; }
.fxg-nariz { left: 45%; top: 58%; width: 10%; height: 7%; background: #f29bb0; clip-path: polygon(0 0, 100% 0, 50% 100%); }
.fxg-bigotes { top: 60%; left: -14%; width: 40%; height: 13%; background: linear-gradient(var(--b), var(--b)) 0 0 / 100% 3px no-repeat, linear-gradient(var(--b), var(--b)) 0 50% / 100% 3px no-repeat, linear-gradient(var(--b), var(--b)) 0 100% / 100% 3px no-repeat; transform: rotate(-5deg); border-radius: 3px; }
.fxg-bigotes.d { left: auto; right: -14%; transform: rotate(5deg); }
@keyframes fxgSalta { from { transform: translateY(0) rotate(-.4deg); } to { transform: translateY(calc(var(--h) * -.025)) rotate(.4deg); } }
@keyframes fxgCola { from { transform: rotate(-14deg); } to { transform: rotate(10deg); } }
@keyframes fxgParpadea { 0%, 88%, 100% { transform: scaleY(1); } 93% { transform: scaleY(.08); } }
.fx-ef-menu { position: fixed; z-index: 2147483001; min-width: 190px; padding: 6px; border-radius: 12px; background: var(--surface, #fff); color: var(--text, #111); border: 1px solid var(--border, rgba(0,0,0,.1)); box-shadow: 0 12px 36px rgba(0,0,0,.18); font: 13px/1.3 Inter, system-ui, sans-serif; animation: fxEfIn .15s ease both; }
@keyframes fxEfIn { from { opacity: 0; transform: translateY(-4px); } }
.fx-ef-menu p { margin: 4px 8px 6px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; opacity: .6; }
.fx-ef-menu button { display: block; width: 100%; text-align: left; padding: 7px 10px; border: 0; border-radius: 8px; background: none; color: inherit; font: inherit; cursor: pointer; }
.fx-ef-menu button:hover { background: var(--brand-soft, rgba(0,0,0,.05)); }
.fx-ef-menu button.active { background: var(--brand-soft, rgba(0,0,0,.06)); color: var(--brand-text, inherit); font-weight: 600; }
.fx-ef-menu button.active::after { content: '✓'; float: right; }
`;
    // ---------- Cambio de tema con efecto: tinta, gato, círculo o sorpresa ----------
    // Se elige en Ajustes (página del asesor) o con clic derecho sobre el botón de tema. Se guarda en esta computadora.
    var CLAVE_EF = 'fxTema', EFECTOS = { tinta: 'Tinta', gato: 'Gato', circulo: 'Círculo', sorpresa: 'Sorpresa' }, ultimoEf = '';
    function efectoElegido() { try { var v = localStorage.getItem(CLAVE_EF); return EFECTOS[v] ? v : 'sorpresa'; } catch (e) { return 'sorpresa'; } }
    function efectoDeHoy() {
        var v = efectoElegido(); if (v !== 'sorpresa') return v;
        var op = ['tinta', 'gato', 'circulo'].filter(function (x) { return x !== ultimoEf; });
        return (ultimoEf = op[Math.floor(Math.random() * op.length)]);
    }
    window.fxEfectoTema = function (v) { if (EFECTOS[v]) { try { localStorage.setItem(CLAVE_EF, v); } catch (e) {} } pintarEfectos(); };
    function pintarEfectos() { $$('[data-fx-tema]').forEach(function (b) { var on = b.dataset.fxTema === efectoElegido(); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }); }

    // Colores del tema al que vamos (se leen sin que se alcance a pintar nada)
    function coloresDe(oscuro) {
        var tenia = root.classList.contains('dark');
        root.classList.toggle('dark', oscuro);
        var cs = getComputedStyle(root), bg = cs.getPropertyValue('--bg').trim() || (oscuro ? '#0a0d14' : '#f5f6f8');
        var tx = cs.getPropertyValue('--text').trim() || (oscuro ? '#e5e7eb' : '#111827');
        root.classList.toggle('dark', tenia);
        return { bg: bg, tx: tx };
    }
    // ¿A qué tema lleva este botón? null = se queda igual
    function destino(b) {
        var ahora = root.classList.contains('dark'), v = b.dataset && b.dataset.v;
        if (b.closest('[data-pref="tema"]')) {
            var osc = v === 'oscuro' || (v === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
            return osc === ahora ? null : osc;
        }
        return !ahora;
    }
    function capa() { var c = document.createElement('div'); c.className = 'fx-tema-capa'; document.body.appendChild(c); return c; }

    // Tinta: brazos de tinta salen del botón, cubren todo, cambia el tema y la tinta se abre desde el mismo punto
    function tinta(x, y, oscuro, cambiar, fin) {
        var col = coloresDe(oscuro), W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.5);
        var cv = document.createElement('canvas'); cv.className = 'fx-tema-capa'; cv.width = W * dpr; cv.height = H * dpr;
        document.body.appendChild(cv);
        var g = cv.getContext('2d'); g.scale(dpr, dpr); g.lineCap = 'round'; g.lineJoin = 'round';
        var brillo = oscuro ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.035)';
        var R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)), rnd = Math.random;
        var brazos = [];
        function brazo(px, py, ang, ancho, vel, hijo) {
            brazos.push({ x: px, y: py, a: ang, w: ancho, v: vel, f: 2 + rnd() * 5, k: .9 + rnd() * 1.6, fi: rnd() * 6.3, vida: 0, hijo: hijo, rama: hijo ? 9 : .25 + rnd() * .45 });
        }
        for (var i = 0; i < 26; i++) brazo(x, y, (i / 26) * 6.283 + rnd() * .3, 14 + rnd() * 34, (R / 650) * (.75 + rnd() * .6), false);
        var T1 = 1050, T2 = 560, t0 = performance.now(), prev = t0, cambiado = false;
        function borde(r, t, n) { // mancha con orilla ondulada
            g.beginPath();
            for (var j = 0; j <= n; j++) { var a = j / n * 6.283, rr = r * (1 + .07 * Math.sin(a * 5 + t * .004) + .05 * Math.sin(a * 11 - t * .006)); g[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
            g.closePath(); g.fill();
        }
        function cuadro(ahora) {
            var t = ahora - t0, dt = Math.min(40, ahora - prev); prev = ahora;
            if (t < T1) {
                g.fillStyle = col.bg;
                brazos.slice().forEach(function (b) {
                    b.vida += dt / T1;
                    // El brazo se va doblando poco a poco, como tinta que busca camino
                    b.a += (Math.sin(b.vida * b.f + b.fi) * .9 + (rnd() - .5) * .8) * b.k * dt * .0022;
                    var nx = b.x + Math.cos(b.a) * b.v * dt, ny = b.y + Math.sin(b.a) * b.v * dt;
                    var w = Math.max(2.5, b.w * (1 - b.vida * .75) * (1 + .22 * Math.sin(b.vida * 23 + b.fi)));
                    // Se dibuja con círculos muy juntos para que se vea continuo aunque la PC vaya lenta
                    var d = Math.hypot(nx - b.x, ny - b.y), paso = Math.max(1.2, w * .28), n = Math.ceil(d / paso);
                    for (var s2 = 1; s2 <= n; s2++) {
                        var px = b.x + (nx - b.x) * s2 / n, py = b.y + (ny - b.y) * s2 / n;
                        g.fillStyle = col.bg; g.beginPath(); g.arc(px, py, w / 2, 0, 6.283); g.fill();
                        g.fillStyle = brillo; g.beginPath(); g.arc(px - w * .16, py - w * .16, w * .1, 0, 6.283); g.fill();
                    }
                    g.fillStyle = col.bg;
                    if (rnd() < .03) { var ang = b.a + (rnd() < .5 ? -1.57 : 1.57), dd = w * (.8 + rnd()); g.beginPath(); g.arc(nx + Math.cos(ang) * dd, ny + Math.sin(ang) * dd, w * (.18 + rnd() * .3), 0, 6.283); g.fill(); }
                    if (!b.hijo && b.vida > b.rama) { b.rama = 9; brazo(nx, ny, b.a + (rnd() < .5 ? -1 : 1) * (.5 + rnd() * .6), b.w * .55, b.v * .9, true); }
                    b.x = nx; b.y = ny;
                });
                var p = t / T1; g.fillStyle = col.bg; borde(R * 1.12 * p * p * (.4 + .6 * p), t, 90);
                return requestAnimationFrame(cuadro);
            }
            if (!cambiado) { cambiado = true; g.fillStyle = col.bg; g.fillRect(0, 0, W, H); cambiar(); }
            var q = (t - T1) / T2;
            if (q >= 1) { cv.remove(); return fin(); }
            g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
            borde(R * 1.15 * (1 - Math.pow(1 - q, 3)), t, 90);
            g.globalCompositeOperation = 'source-over';
            requestAnimationFrame(cuadro);
        }
        requestAnimationFrame(cuadro);
    }

    // Gato: un gato gigante pasa por la pantalla; cuando su cuerpo la tapa completa, cambia el tema
    function gato(oscuro, cambiar, fin) {
        var col = coloresDe(oscuro), W = innerWidth, H = innerHeight;
        var cola = W * .55, cuerpo = W + H * 1.3, cabeza = H * .55, total = cola + cuerpo + cabeza, D = total + W;
        var ojo = oscuro ? '#f5c542' : '#58b8f0', pelo = oscuro ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.045)', bigote = oscuro ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.4)';
        var c = capa(); c.style.overflow = 'hidden';
        c.innerHTML = '<div class="fxg" style="width:' + total + 'px;--c:' + col.bg + ';--p:' + pelo + ';--o:' + ojo + ';--b:' + bigote + ';--h:' + H + 'px;--cola:' + cola + 'px;--cu:' + cuerpo + 'px">' +
            '<div class="fxg-salta"><div class="fxg-cola"></div><div class="fxg-cuerpo"></div>' +
            '<div class="fxg-cabeza"><i class="fxg-oreja"></i><i class="fxg-oreja d"></i><i class="fxg-ojo"></i><i class="fxg-ojo d"></i><i class="fxg-nariz"></i><i class="fxg-boca"></i><i class="fxg-bigotes"></i><i class="fxg-bigotes d"></i></div></div></div>';
        var el = c.firstChild, dur = Math.max(2200, Math.min(3400, D / 1.9));
        var anim = el.animate({ transform: ['translateX(' + (-total) + 'px)', 'translateX(' + W + 'px)'] }, { duration: dur, easing: 'linear', fill: 'forwards' });
        // El centro del cuerpo pasa por el centro de la pantalla
        var p = (W / 2 - cola - cuerpo / 2 + total) / D;
        setTimeout(cambiar, dur * p);
        anim.finished.then(function () { c.remove(); fin(); }, function () { c.remove(); fin(); });
    }

    // Círculo: el tema nuevo se abre en círculo desde el botón (necesita Chrome o Edge recientes)
    function circulo(x, y, cambiar, fin) {
        if (!document.startViewTransition) { cambiar(); return fin(); }
        var vt = document.startViewTransition(cambiar);
        vt.ready.then(function () {
            var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
            root.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] },
                { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
        }).catch(function () {});
        vt.finished.finally(fin);
    }

    // Menú para elegir el efecto (clic derecho sobre el botón de tema)
    function menuEfectos(b, e) {
        cerrarMenuEf();
        var m = document.createElement('div'); m.className = 'fx-ef-menu'; m.setAttribute('role', 'menu');
        m.innerHTML = '<p>Efecto al cambiar de tema</p>' + Object.keys(EFECTOS).map(function (k) { return '<button type="button" role="menuitemradio" data-fx-tema="' + k + '">' + EFECTOS[k] + '</button>'; }).join('');
        document.body.appendChild(m); pintarEfectos();
        var r = m.getBoundingClientRect();
        m.style.left = Math.max(8, Math.min(e.clientX, innerWidth - r.width - 8)) + 'px';
        m.style.top = Math.max(8, Math.min(e.clientY, innerHeight - r.height - 8)) + 'px';
        m.addEventListener('click', function (ev) { var o = ev.target.closest('[data-fx-tema]'); if (!o) return; fxEfectoTema(o.dataset.fxTema); setTimeout(cerrarMenuEf, 160); });
        setTimeout(function () { document.addEventListener('pointerdown', fueraMenu, true); document.addEventListener('keydown', escMenu); }, 0);
        m.querySelector('.active') && m.querySelector('.active').focus({ preventScroll: true });
    }
    function fueraMenu(e) { if (!e.target.closest('.fx-ef-menu')) cerrarMenuEf(); }
    function escMenu(e) { if (e.key === 'Escape') cerrarMenuEf(); }
    function cerrarMenuEf() { $$('.fx-ef-menu').forEach(function (m) { m.remove(); }); document.removeEventListener('pointerdown', fueraMenu, true); document.removeEventListener('keydown', escMenu); }

    var SEL_TEMA = '[onclick*="toggleTheme"], [data-a="tema"], [data-x="tema"], [data-pref="tema"] button';
    function avisoClicDerecho() {
        $$(SEL_TEMA).forEach(function (b) {
            if (b.__fxT || b.closest('[data-pref="tema"]')) return; b.__fxT = 1;
            b.title = (b.title ? b.title + '. ' : '') + 'Clic derecho: elegir el efecto';
        });
    }


    var SEL_TEMA = '[onclick*="toggleTheme"], [data-a="tema"], [data-x="tema"], [data-pref="tema"] button';
    function avisoClicDerecho() {
        $$(SEL_TEMA).forEach(function (b) {
            if (b.__fxT || b.closest('[data-pref="tema"]')) return; b.__fxT = 1;
            b.title = (b.title ? b.title + '. ' : '') + 'Clic derecho: elegir el efecto';
        });
    }
    function iniciar() {
        var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        avisoClicDerecho(); setTimeout(avisoClicDerecho, 1500); setTimeout(avisoClicDerecho, 5000);
        pintarEfectos();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

    document.addEventListener('contextmenu', function (e) {
        var b = e.target.closest && e.target.closest(SEL_TEMA);
        if (!b || b.closest('[data-pref="tema"]')) return;
        e.preventDefault(); menuEfectos(b, e);
    });
    // Se escucha en captura, antes que el botón: se pausa el clic, corre el efecto y a la mitad se deja pasar el clic
    var pasando = false, ocupado = false;
    document.addEventListener('click', function (e) {
        if (pasando || !vivo()) return;
        var b = e.target.closest && e.target.closest(SEL_TEMA); if (!b || b.disabled) return;
        if (ocupado) { e.preventDefault(); e.stopImmediatePropagation(); return; }
        var va = destino(b); if (va === null) return; // ya está en ese tema
        e.preventDefault(); e.stopImmediatePropagation();
        var r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (!r.width) { x = innerWidth / 2; y = innerHeight / 2; }
        function cambiar() { pasando = true; try { b.click(); } finally { pasando = false; } }
        ocupado = true; root.classList.add('fx-vt-tema');
        function fin() { ocupado = false; root.classList.remove('fx-vt-tema'); }
        var ef = efectoDeHoy();
        try {
            if (ef === 'tinta') tinta(x, y, va, cambiar, fin);
            else if (ef === 'gato') gato(va, cambiar, fin);
            else circulo(x, y, cambiar, fin);
        } catch (err) { fin(); cambiar(); }
    }, true);
})();
