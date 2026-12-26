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

    // Panel de supervisor en computadora: el menú de la izquierda se puede ocultar (botón junto al título o Ctrl+B) y se recuerda
    if (/\/(super|operaciones)\//.test(location.pathname)) {
        try { if (localStorage.getItem('menuSuper') === '0') root.classList.add('sin-menu'); } catch (e) {}
        var rotular = function () {
            var oculto = root.classList.contains('sin-menu');
            document.querySelectorAll('.btn-menu').forEach(function (b) { b.title = (oculto ? 'Mostrar' : 'Ocultar') + ' el menú (Ctrl+B)'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', String(!oculto)); });
        };
        window.alternarMenu = function () {
            var oculto = root.classList.toggle('sin-menu');
            try { localStorage.setItem('menuSuper', oculto ? '0' : '1'); } catch (e) {}
            rotular(); setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 300);
        };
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
