// Tema claro / oscuro compartido. Se carga en el <head> para evitar parpadeo.
(function () {
    var root = document.documentElement;
    try {
        var t = localStorage.getItem('theme');
        // Claro por defecto. Oscuro solo si lo eligieron ('auto' = como la computadora)
        if (t === 'dark' || (t === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            root.classList.add('dark');
        }
    } catch (e) {}

    // Páginas de supervisor: si ya entró en esta pestaña, el menú se pinta de inmediato al cambiar de página
    try { if (sessionStorage.getItem('superOK') === '1') root.classList.add('super-ok'); } catch (e) {}

    // Quién está en el panel. El menú viene escrito con el nombre del supervisor; si entró alguien más, aquí se cambia.
    // Es solo lo que se ve: lo que cada quien puede leer o cambiar lo deciden las reglas de Firestore.
    var ponerQuien = function (q) {
        if (!q || q.id === '17620') return;
        document.querySelectorAll('.sidebar-brand small').forEach(function (e) { if (e.dataset.quien === q.id) return; e.dataset.quien = q.id; e.textContent = q.nombre; var p = document.createElement('span'); p.className = 'pn-puesto'; p.textContent = q.puesto; e.appendChild(p); });
        // "Mi tiempo" enseña el de quien entró, sin huella (super/mi-tiempo.html). Junto va su página de asesor, sin volver a poner su ID.
        document.querySelectorAll('a[href$="mi-tiempo.html"]').forEach(function (a) {
            var i = a.querySelector('i'); if (i) i.className = 'ph-bold ph-clock-user';
            if (!a.classList.contains('nav-item') || a.parentNode.querySelector('[data-mi-pagina]')) return;
            var b = document.createElement('a'); b.className = 'nav-item'; b.href = '/index.html'; b.dataset.miPagina = ''; b.innerHTML = '<i class="ph-bold ph-user-circle"></i><span class="nav-t">Mi página</span>'; a.after(b);
        });
        document.querySelectorAll('[data-mi-pagina]').forEach(function (b) {
            b.hidden = false; if (b.dataset.lista) return; b.dataset.lista = '1';
            b.addEventListener('click', function () { try { var y = JSON.parse(localStorage.getItem('asesorDashboard') || 'null'); if (!y || y.id !== q.id) localStorage.setItem('asesorDashboard', JSON.stringify({ id: q.id })); } catch (e) {} });
        });
    };
    window.vestirPanel = function (q) { try { sessionStorage.setItem('panelQuien', JSON.stringify(q)); } catch (e) {} ponerQuien(q); };
    if (/\/(super|operaciones)\//.test(location.pathname)) document.addEventListener('DOMContentLoaded', function () { try { ponerQuien(JSON.parse(sessionStorage.getItem('panelQuien') || 'null')); } catch (e) {} });

    // Panel de supervisor en computadora: el botón junto al título (o Ctrl+B) deja el menú en puros iconos o lo abre con sus nombres. Se recuerda.
    if (/\/(super|operaciones)\//.test(location.pathname)) {
        // En una ventana muy angosta empieza oculto, porque abierto taparía la tabla; ahí no cambia lo que tenías guardado
        var angosta = window.matchMedia('(max-width: 1023px)');
        var acomodar = function () { var o = angosta.matches; try { o = o || localStorage.getItem('menuSuper') === '0'; } catch (e) {} root.classList.toggle('menu-chico', o); };
        acomodar();
        var rotular = function () {
            var oculto = root.classList.contains('menu-chico');
            document.querySelectorAll('.btn-menu').forEach(function (b) { b.title = (oculto ? 'Mostrar' : 'Ocultar') + ' el menú (Ctrl+B)'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', String(!oculto)); });
        };
        window.alternarMenu = function () {
            var oculto = root.classList.toggle('menu-chico');
            if (!angosta.matches) try { localStorage.setItem('menuSuper', oculto ? '0' : '1'); } catch (e) {}
            rotular(); setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 300);
        };
        if (angosta.addEventListener) angosta.addEventListener('change', function () { acomodar(); rotular(); });
        // Abierto encima de la tabla, tapa su propio botón: se cierra tocando fuera de él o con Esc
        var encima = function () { return angosta.matches && window.innerWidth > 767 && !root.classList.contains('menu-chico'); };
        document.addEventListener('click', function (e) { if (encima() && !e.target.closest('.sidebar, .btn-menu')) { e.preventDefault(); e.stopPropagation(); window.alternarMenu(); } }, true);
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && encima()) window.alternarMenu(); });
        document.addEventListener('DOMContentLoaded', rotular);
        document.addEventListener('keydown', function (e) { if (e.ctrlKey && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b') { e.preventDefault(); window.alternarMenu(); } });
    }

    // Teléfono: datos para ponerla en el inicio como app y color de la barra de arriba. En computadora no se agrega nada.
    if (window.matchMedia && window.matchMedia('(max-width: 767px)').matches) {
        var osc = root.classList.contains('dark');
        document.head.insertAdjacentHTML('beforeend', '<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/assets/iconos/icono-iphone-180.png"><meta name="apple-mobile-web-app-title" content="OMT"><meta name="mobile-web-app-capable" content="yes"><meta name="format-detection" content="telephone=no"><meta name="theme-color" content="' + (osc ? '#0a0d14' : '#f5f6f8') + '">');
    }
    // En teléfono Android: se guarda la invitación a instalar la página como app para ofrecerla con nuestro propio botón
    window.addEventListener('beforeinstallprompt', function (e) { if (window.innerWidth < 768) { e.preventDefault(); window.__instalar = e; } });

    function syncIcons() {
        var dark = root.classList.contains('dark');
        document.querySelectorAll('[data-theme-icon]').forEach(function (i) {
            i.className = dark ? 'ph-bold ph-sun' : 'ph-bold ph-moon';
        });
        document.querySelectorAll('[data-theme-txt]').forEach(function (e) { e.textContent = dark ? 'Tema claro' : 'Tema oscuro'; });
    }

    window.toggleTheme = function () {
        var dark = root.classList.toggle('dark');
        try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
        syncIcons();
    };

    document.addEventListener('DOMContentLoaded', syncIcons);
})();

// Configuración de Tailwind (se lee cuando carga el CDN)
window.tailwind = window.tailwind || {};
window.tailwind.config = {
    darkMode: 'class',
    theme: { extend: { fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] } } }
};
