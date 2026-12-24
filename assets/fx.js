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

    // ---------- Partículas conectadas en el login ----------
    function particulas(wrap) {
        var cv = document.createElement('canvas'); cv.id = 'fx-canvas'; wrap.prepend(cv);
        var ctx = cv.getContext('2d'), W, H, dpr, pts = [], mouse = { x: -999, y: -999 }, color = brand(), raf;
        function size() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = wrap.clientWidth; H = wrap.clientHeight;
            cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            var n = Math.min(90, Math.round(W * H / 16000));
            pts = [];
            for (var i = 0; i < n; i++) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: Math.random() * 1.6 + .6 });
        }
        function frame() {
            raf = requestAnimationFrame(frame);
            if (!visible(wrap) || !vivo()) return;
            ctx.clearRect(0, 0, W, H);
            var dark = root.classList.contains('dark');
            for (var i = 0; i < pts.length; i++) {
                var p = pts[i];
                var dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
                if (d2 < 14000) { var f = (14000 - d2) / 14000 * .6; p.vx += dx / 120 * f; p.vy += dy / 120 * f; }
                p.vx *= .985; p.vy *= .985;
                p.vx += (Math.random() - .5) * .02; p.vy += (Math.random() - .5) * .02;
                p.x += p.vx; p.y += p.vy;
                if (p.x < 0) p.x = W; if (p.x > W) p.x = 0; if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
            }
            ctx.lineWidth = 1;
            for (var a = 0; a < pts.length; a++) {
                for (var b = a + 1; b < pts.length; b++) {
                    var ex = pts[a].x - pts[b].x, ey = pts[a].y - pts[b].y, dd = ex * ex + ey * ey;
                    if (dd < 13000) {
                        ctx.globalAlpha = (1 - dd / 13000) * (dark ? .35 : .25);
                        ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(pts[a].x, pts[a].y); ctx.lineTo(pts[b].x, pts[b].y); ctx.stroke();
                    }
                }
            }
            ctx.fillStyle = color;
            for (var k = 0; k < pts.length; k++) { ctx.globalAlpha = dark ? .8 : .55; ctx.beginPath(); ctx.arc(pts[k].x, pts[k].y, pts[k].r, 0, 6.283); ctx.fill(); }
            ctx.globalAlpha = 1;
        }
        wrap.addEventListener('pointermove', function (e) { var r = wrap.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
        wrap.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });
        window.addEventListener('resize', size);
        new MutationObserver(function () { color = brand(); }).observe(root, { attributes: true, attributeFilter: ['class', 'style'] });
        size(); frame();
        // Al entrar al panel ya no hace falta
        new MutationObserver(function () { if (!visible(wrap)) { cancelAnimationFrame(raf); } }).observe(wrap, { attributes: true, attributeFilter: ['style', 'class'] });
    }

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
            el.style.setProperty('--rx', ((.5 - y) * fuerza) + 'deg'); el.style.setProperty('--ry', ((x - .5) * fuerza) + 'deg');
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

    // ---------- Dígitos que ruedan ----------
    function rodar(el) {
        if (!el || el.__fxRoll) return; el.__fxRoll = true;
        var prev = el.textContent;
        var mo = new MutationObserver(function () {
            var now = el.textContent;
            if (now === prev) return;
            if (vivo() && now.length < 12) {
                var out = '';
                for (var i = 0; i < now.length; i++) {
                    var c = now[i];
                    out += (/\d/.test(c) && c !== prev[i]) ? '<span class="fx-roll">' + c + '</span>' : (c === '<' ? '&lt;' : c === '&' ? '&amp;' : c);
                }
                el.innerHTML = out;
                mo.takeRecords();
            }
            prev = now;
        });
        mo.observe(el, { childList: true, characterData: true, subtree: true });
    }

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
        var cols = [brand(), '#ec4899', '#f59e0b', '#10b981', '#38bdf8', '#a78bfa'];
        var n = 90, W = innerWidth, H = innerHeight;
        for (var i = 0; i < n; i++) {
            (function () {
                var p = document.createElement('i'); p.className = 'fx-confetti';
                p.style.background = cols[(Math.random() * cols.length) | 0];
                if (Math.random() < .3) p.style.borderRadius = '50%';
                document.body.appendChild(p);
                var x = W / 2 + (Math.random() - .5) * 120, y = H * .32, vx = (Math.random() - .5) * 18, vy = -Math.random() * 16 - 6;
                var rot = Math.random() * 360, vr = (Math.random() - .5) * 24, t0 = performance.now(), dur = 1800 + Math.random() * 900;
                (function step(t) {
                    var k = (t - t0) / dur; if (k >= 1) { p.remove(); return; }
                    vy += .45; vx *= .985; x += vx; y += vy; rot += vr;
                    p.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + rot + 'deg) rotateY(' + rot * 2 + 'deg)';
                    p.style.opacity = k > .75 ? (1 - k) * 4 : 1;
                    requestAnimationFrame(step);
                })(t0);
            })();
        }
        if (texto) { var c = document.createElement('div'); c.className = 'fx-cheer'; c.textContent = texto; document.body.appendChild(c); setTimeout(function () { c.remove(); }, 1900); }
    }
    window.fxConfeti = confeti;

    // ---------- Entrada escalonada ----------
    function entrar(lista) {
        if (!vivo()) return;
        lista.filter(function (el) { return el && visible(el); }).forEach(function (el, i) {
            el.style.setProperty('--i', i);
            el.classList.remove('fx-enter'); void el.offsetWidth; el.classList.add('fx-enter');
            setTimeout(function () { el.classList.remove('fx-enter'); }, 1400 + i * 90);
        });
    }

    // ---------- Página del asesor ----------
    function paginaAsesor() {
        var login = $('#login-view'), dash = $('#dashboard-view');
        if (login) particulas(login);

        // Error de login → la tarjeta tiembla
        var err = $('#login-error'), card = $('#panel-login');
        if (err && card) new MutationObserver(function () {
            if (err.classList.contains('hidden') || !vivo()) return;
            card.classList.remove('fade-in', 'fx-shake'); void card.offsetWidth; card.classList.add('fx-shake');
        }).observe(err, { attributes: true, attributeFilter: ['class'] });

        // Al entrar al panel: todo aparece en cascada
        if (dash) {
            var yaEntro = false;
            new MutationObserver(function () {
                if (yaEntro || !visible(dash)) return; yaEntro = true;
                var main = $('main', dash);
                entrar([$('.topbar', dash)].concat(main ? Array.prototype.slice.call(main.children) : []));
                setTimeout(function () { entrar($$('#cards-grid > .state-card')); }, 120);
            }).observe(dash, { attributes: true, attributeFilter: ['style', 'class'] });
        }

        // Cronómetros
        ['#hero-timer', '#disp-bath', '#disp-food', '#disp-quality'].forEach(function (s) { rodar($(s)); });
        ['#hist-tot-bath', '#hist-tot-food', '#hist-tot-quality'].forEach(function (s) { rebote($(s)); });

        // Cambio de estado del banner
        var hero = $('#hero-banner');
        if (hero) {
            var estado = hero.dataset.state, primera = true;
            new MutationObserver(function () {
                var nuevo = hero.dataset.state;
                if (nuevo === estado) return;
                var antes = estado; estado = nuevo;
                if (primera) { primera = false; if (antes === 'work' && nuevo === 'work') return; }
                if (!vivo()) return;
                hero.classList.remove('fx-swap'); void hero.offsetWidth; hero.classList.add('fx-swap');
                // Regresó de una pausa sin pasarse del límite → confeti
                if (nuevo === 'work' && antes && antes !== 'work') {
                    setTimeout(function () {
                        var c = $('#card-' + antes);
                        if (c && !c.classList.contains('is-over') && antes !== 'quality') confeti('¡A tiempo! 🔥');
                    }, 120);
                }
            }).observe(hero, { attributes: true, attributeFilter: ['data-state'] });
            setTimeout(function () { primera = false; }, 4000);
        }

        // Tarjeta que se acaba de pasar del límite → sacudida
        $$('.state-card').forEach(function (c) {
            var over = c.classList.contains('is-over');
            new MutationObserver(function () {
                var ahora = c.classList.contains('is-over');
                if (ahora && !over && vivo()) { c.classList.remove('fx-hit'); void c.offsetWidth; c.classList.add('fx-hit'); setTimeout(function () { c.classList.remove('fx-hit'); }, 600); }
                over = ahora;
            }).observe(c, { attributes: true, attributeFilter: ['class'] });
        });

        // Filas del historial: solo animan cuando de verdad cambian
        var tb = $('#tabla-historial');
        if (tb) {
            var firma = '';
            new MutationObserver(function () {
                var f = tb.textContent; if (f === firma) return; firma = f;
                if (!vivo()) return;
                $$('tr', tb).forEach(function (tr, i) { tr.style.setProperty('--i', i); tr.classList.add('fx-row'); });
            }).observe(tb, { childList: true });
        }

        // Opción en "Personalizar": Animaciones
        var panel = $('#pers-panel .overflow-y-auto');
        if (panel) {
            var rows = panel.querySelectorAll('.pref-row'), ult = rows[rows.length - 1];
            var fila = document.createElement('div'); fila.className = 'pref-row';
            fila.innerHTML = '<p class="label">Animaciones</p><div class="segmented w-full" id="fx-seg"><button data-fx="todas">Todas ✨</button><button data-fx="pocas">Pocas</button></div><p class="hint">Si tu compu va lenta, ponlas en "Pocas".</p>';
            panel.insertBefore(fila, ult);
            function pintar() { $$('#fx-seg button').forEach(function (b) { b.classList.toggle('active', (b.dataset.fx === 'todas') === animOn()); }); }
            fila.addEventListener('click', function (e) {
                var b = e.target.closest('button[data-fx]'); if (!b) return;
                try { localStorage.setItem(CLAVE, b.dataset.fx); } catch (x) {}
                aplicarModo(); pintar();
                if (b.dataset.fx === 'todas') { root.classList.add('fx-force'); confeti('✨'); }
            });
            pintar();
        }
    }

    // ---------- Páginas de supervisor (y cualquier otra) ----------
    function paginaGeneral() {
        // Tarjetas y KPIs que ya están al cargar
        setTimeout(function () { entrar($$('.page-inner > *, .page > .card, .kpi').slice(0, 24)); }, 60);
        $$('.kpi-value').forEach(rebote);
        // KPIs que aparecen después
        var t0 = Date.now();
        var mo = new MutationObserver(function () {
            $$('.kpi-value').forEach(rebote);
            if (Date.now() - t0 > 20000) mo.disconnect();
        });
        mo.observe(document.body, { childList: true, subtree: true });

        // Sombra de la barra de arriba al hacer scroll
        var bar = $('.topbar'), sc = $('.page') || window;
        if (bar) (sc === window ? window : sc).addEventListener('scroll', function () {
            var y = sc === window ? scrollY : sc.scrollTop; bar.classList.toggle('fx-scrolled', y > 8);
        }, { passive: true });
    }

    function init() {
        tilt('.state-card', 7);
        tilt('.agent-card', 5);
        if ($('#login-view')) paginaAsesor(); else paginaGeneral();
        window.addEventListener('scroll', function () { var b = $('#dashboard-view .topbar'); if (b) b.classList.toggle('fx-scrolled', scrollY > 8); }, { passive: true });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
