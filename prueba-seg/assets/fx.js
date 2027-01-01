// =====================================================================
// FX · Animaciones de omt.godsplan.dev (solo decoración)
// No toca Firebase ni la lógica: observa la página y le pone vida.
// =====================================================================
(function () {
    var root = document.documentElement;
    var CLAVE = 'fxAnim'; // 'todas' | 'pocas'
    function animOn() { try { return localStorage.getItem(CLAVE) !== 'pocas'; } catch (e) { return true; } }
    function aplicarModo() { root.classList.toggle('fx-off', !animOn()); }
    aplicarModo();

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function forzado() { try { return localStorage.getItem(CLAVE) === 'todas'; } catch (e) { return false; } }
    root.classList.toggle('fx-force', forzado());
    function vivo() { return animOn() && (!reduce || forzado()); }
    function brand() { return getComputedStyle(document.body).getPropertyValue('--brand').trim() || '#6366f1'; }
    function $(s, c) { return (c || document).querySelector(s); }
    function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
    function visible(el) { return el && el.offsetParent !== null && getComputedStyle(el).display !== 'none'; }

    window.FX = { vivo: vivo, brand: brand };

    // ---------- Inclinación 3D + luz que sigue al mouse ----------
    function tilt(selector, fuerza) {
        document.addEventListener('pointermove', function (e) {
            if (!vivo() || e.pointerType === 'touch') return;
            var el = e.target.closest && e.target.closest(selector);
            $$(selector + '[data-fx-t]').forEach(function (o) { if (o !== el) { o.style.removeProperty('--rx'); o.style.removeProperty('--ry'); o.removeAttribute('data-fx-t'); } });
            if (!el) return;
            var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            el.setAttribute('data-fx-t', '');
            el.style.setProperty('--mx', (x * 100) + '%'); el.style.setProperty('--my', (y * 100) + '%');
            if (fuerza) el.style.setProperty('--rx', ((.5 - y) * fuerza) + 'deg');
            if (fuerza) el.style.setProperty('--ry', ((x - .5) * fuerza) + 'deg');
        }, { passive: true });
    }

    // ---------- Onda al hacer clic ----------
    document.addEventListener('pointerdown', function (e) {
        if (!vivo()) return;
        var b = e.target.closest && e.target.closest('.btn, .segmented button, .nav-item');
        if (!b || b.disabled) return;
        var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, w = document.createElement('span');
        w.className = 'fx-ripple'; w.style.width = w.style.height = s + 'px';
        w.style.left = (e.clientX - r.left - s / 2) + 'px'; w.style.top = (e.clientY - r.top - s / 2) + 'px';
        if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
        b.style.overflow = 'hidden';
        b.appendChild(w); setTimeout(function () { w.remove(); }, 650);
    });

    // ---------- Rebote cuando cambia un número (KPIs, totales) ----------
    function rebote(el) {
        if (!el || el.__fxBump) return; el.__fxBump = true;
        var prev = el.textContent;
        new MutationObserver(function () {
            if (el.textContent === prev) return; prev = el.textContent;
            if (!vivo()) return;
            el.classList.remove('fx-bump'); void el.offsetWidth; el.classList.add('fx-bump');
        }).observe(el, { childList: true, characterData: true, subtree: true });
    }

    // ---------- Confeti ----------
    function confeti(texto) {
        if (!vivo()) return;
        var L = window.FXLibs; if (!L) return;
        var cols = [brand(), '#ec4899', '#f59e0b', '#10b981', '#38bdf8', '#a78bfa'];
        var o = { colors: cols, zIndex: 200, ticks: 220, disableForReducedMotion: false };
        // Dos cañones desde las esquinas y una lluvia al centro
        L.confetti(Object.assign({}, o, { particleCount: 70, angle: 60, spread: 62, startVelocity: 58, origin: { x: 0, y: .85 } }));
        L.confetti(Object.assign({}, o, { particleCount: 70, angle: 120, spread: 62, startVelocity: 58, origin: { x: 1, y: .85 } }));
        setTimeout(function () { L.confetti(Object.assign({}, o, { particleCount: 50, spread: 110, startVelocity: 32, scalar: .8, origin: { x: .5, y: .35 } })); }, 220);
        if (texto) { var c = document.createElement('div'); c.className = 'fx-cheer'; c.textContent = texto; document.body.appendChild(c); setTimeout(function () { c.remove(); }, 1900); }
    }
    window.fxConfeti = confeti;

    // ---------- Cambios de acomodo con transición fluida (el tema lo maneja tema-fx.js) ----------
    function transiciones() {
        if (!document.startViewTransition) return;
        var pasando = false;
        document.addEventListener('click', function (e) {
            if (pasando || !vivo()) return;
            var b = e.target.closest('[data-pref="primero"] button, [data-pref="densidad"] button');
            if (!b || b.disabled) return;
            e.preventDefault(); e.stopImmediatePropagation();
            root.classList.add('fx-vt-cards');
            var vt = document.startViewTransition(function () { pasando = true; try { b.click(); } finally { pasando = false; } });
            vt.finished.finally(function () { root.classList.remove('fx-vt-cards'); });
        }, true);
    }

    // ---------- Entrada escalonada ----------
    function entrar(lista) {
        if (!vivo()) return;
        lista.filter(function (el) { return el && visible(el); }).forEach(function (el, i) {
            el.style.setProperty('--i', i);
            el.classList.remove('fx-enter'); void el.offsetWidth; el.classList.add('fx-enter');
            setTimeout(function () { el.classList.remove('fx-enter'); }, 1400 + i * 90);
        });
    }

    // ---------- Página del asesor (lo demás de esta página vive en pc-asesor.js, regla.js y entrada.js) ----------
    function paginaAsesor() {
        try { sessionStorage.removeItem('superOK'); sessionStorage.removeItem('panelQuien'); } catch (e) {}
        // Si el ID no existe, el formulario tiembla
        var err = $('#login-error'), form = $('#panel-login');
        if (err && form) new MutationObserver(function () {
            if (err.classList.contains('hidden') || !vivo()) return;
            form.classList.remove('fx-shake'); void form.offsetWidth; form.classList.add('fx-shake');
        }).observe(err, { attributes: true, attributeFilter: ['class'] });
        transiciones();

        // Opción en "Ajustes": Animaciones
        var panel = $('#pers-panel .overflow-y-auto');
        if (panel) {
            var rows = panel.querySelectorAll('.pref-row'), ult = rows[rows.length - 1];
            var fila = document.createElement('div'); fila.className = 'pref-row';
            fila.innerHTML = '<p class="label">Animaciones</p><div class="segmented w-full" id="fx-seg"><button data-fx="todas">Todas</button><button data-fx="pocas">Pocas</button></div><p class="hint">Si tu computadora va lenta, ponlas en «Pocas».</p>';
            panel.insertBefore(fila, ult);
            // Opción en "Ajustes": efecto al cambiar de tema (vive en tema-fx.js)
            if (window.fxEfectoTema) {
                var ef = window.fxEfectosTema || { tinta: 'Tinta', gato: 'Gato', circulo: 'Círculo', sorpresa: 'Sorpresa' }, fila2 = document.createElement('div'); fila2.className = 'pref-row';
                fila2.innerHTML = '<p class="label">Efecto al cambiar de tema</p><div class="segmented w-full" style="flex-wrap:wrap;height:auto;gap:4px">' + Object.keys(ef).map(function (k) { return '<button data-fx-tema="' + k + '" style="flex:1 0 30%">' + ef[k] + '</button>'; }).join('') + '</div><p class="hint">«Sorpresa» cambia cada vez. También puedes darle clic derecho al botón de tema.</p>';
                panel.insertBefore(fila2, ult);
                fila2.addEventListener('click', function (e) { var b = e.target.closest('[data-fx-tema]'); if (b) window.fxEfectoTema(b.dataset.fxTema); });
                window.fxEfectoTema();
            }
            function pintar() { $$('#fx-seg button').forEach(function (b) { var on = (b.dataset.fx === 'todas') === animOn(); b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }); }
            fila.addEventListener('click', function (e) {
                var b = e.target.closest('button[data-fx]'); if (!b) return;
                try { localStorage.setItem(CLAVE, b.dataset.fx); } catch (x) {}
                aplicarModo(); pintar();
                if (b.dataset.fx === 'todas') { root.classList.add('fx-force'); confeti('Listo'); }
            });
            pintar();
        }
    }

    // ---------- Documento OMT ----------
    function paginaDocumento() {
        var editando = function () { return document.body.classList.contains('editando'); };
        tilt('.app-card', 6);
        tilt('#lista-scripts > .card', 0);
        sombraBarra();

        // Marca que se desliza de una sección a otra en el menú
        var menu = $('#menu'), marca = document.createElement('span');
        marca.className = 'fx-marca'; menu.prepend(marca); menu.classList.add('fx-con-marca');
        function mover(sinAnimar) {
            var a = $('.sec-link.active', menu); if (!a || !a.offsetHeight) return;
            if (sinAnimar) marca.style.transition = 'none';
            marca.style.transform = 'translateY(' + a.offsetTop + 'px)'; marca.style.height = a.offsetHeight + 'px';
            if (sinAnimar) { void marca.offsetWidth; marca.style.transition = ''; }
        }
        window.addEventListener('resize', function () { mover(true); });

        // Lo que hay en una sección entra por partes. Solo al abrirla: ni al buscar, ni al editar, ni cuando se actualiza sola.
        function filas(tabla) {
            $$('tbody tr', tabla).slice(0, 30).forEach(function (tr, i) { tr.style.setProperty('--i', i); tr.classList.add('fx-row'); });
            var cods = $$('.cod', tabla);
            if (cods.length < 700) cods.forEach(function (c) {
                var td = c.parentNode; c.style.animationDelay = (Math.min(td.parentNode.rowIndex, 30) * 28 + td.cellIndex * 14 + 160) + 'ms'; c.classList.add('fx-cod');
            });
        }
        var esperando = null;
        function abrir(sec) {
            if (!vivo() || editando()) return;
            var tarjetas = $$('#lista-scripts > *, #lista-apps > *', sec);
            entrar(tarjetas.length ? tarjetas.slice(0, 14) : Array.prototype.slice.call(sec.children));
            $$('table', sec).forEach(filas);
            esperando = $('.spinner', sec) ? sec : null; // los datos de la hoja todavía vienen en camino
            var t = $('#titulo'); t.classList.remove('fx-titulo'); void t.offsetWidth; t.classList.add('fx-titulo');
        }
        var actual = null;
        function revisar() {
            var sec = $('.seccion.activa'); if (!sec || sec === actual) return;
            var primera = !actual; actual = sec; mover(primera); abrir(sec);
        }
        $$('.seccion').forEach(function (s) { new MutationObserver(revisar).observe(s, { attributes: true, attributeFilter: ['class'] }); });
        ['#d-rol', '#d-adherencia', '#d-productividad'].forEach(function (id) {
            var d = $(id); if (!d) return;
            new MutationObserver(function () {
                if (!esperando || !esperando.contains(d) || $('.spinner', d)) return;
                esperando = null; if (vivo()) filas(d);
            }).observe(d, { childList: true });
        });
        revisar();

        // Copiar: el botón se vuelve palomita y el texto destella
        document.addEventListener('documento:copiado', function (e) {
            var b = $('[onclick="copiar(' + e.detail + ')"]'); if (!b || b.__t) return;
            var antes = b.innerHTML; b.innerHTML = '<i class="ph-bold ph-check"></i> Copiado'; b.classList.add('fx-copiado');
            var txt = b.closest('.card').querySelector('.script-txt');
            if (txt && vivo()) { txt.classList.remove('fx-destello'); void txt.offsetWidth; txt.classList.add('fx-destello'); }
            b.__t = setTimeout(function () { b.innerHTML = antes; b.classList.remove('fx-copiado'); b.__t = 0; }, 1500);
        });
    }

    function sombraBarra() {
        var bar = $('.topbar'), sc = $('.page'); if (!bar || !sc) return;
        sc.addEventListener('scroll', function () { bar.classList.toggle('fx-scrolled', sc.scrollTop > 8); }, { passive: true });
    }

    // ---------- Páginas de supervisor (y cualquier otra) ----------
    function paginaGeneral() {
        // Las secciones entran cuando ya se ve la página (en las de supervisor, al confirmar la sesión)
        function entrada() { if (!root.classList.contains('pn')) entrar($$('.page-inner > *').slice(0, 14)); }
        if (document.body.classList.contains('auth-pending')) {
            var ma = new MutationObserver(function () {
                if (document.body.classList.contains('auth-pending')) return;
                ma.disconnect();
                try { sessionStorage.setItem('superOK', '1'); } catch (e) {}
                if (!root.classList.contains('super-ok')) entrada();
            });
            ma.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        } else entrada();
        transiciones();
        $$('.kpi-value').forEach(rebote);
        // KPIs que aparecen después
        var t0 = Date.now();
        var mo = new MutationObserver(function () {
            $$('.kpi-value').forEach(rebote);
            if (Date.now() - t0 > 20000) mo.disconnect();
        });
        mo.observe(document.body, { childList: true, subtree: true });

        sombraBarra();
    }

    function init() {
        tilt('.agent-card', 5);
        if ($('#login-view')) paginaAsesor(); else if ($('.seccion')) paginaDocumento(); else paginaGeneral();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
