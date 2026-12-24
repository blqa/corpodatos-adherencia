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

    function syncIcons() {
        var dark = root.classList.contains('dark');
        document.querySelectorAll('[data-theme-icon]').forEach(function (i) {
            i.className = dark ? 'ph-bold ph-sun' : 'ph-bold ph-moon';
        });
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
