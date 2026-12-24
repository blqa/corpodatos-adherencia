// =====================================================================
// Tour del asesor (driver.js). Sale solo la primera vez; después, botón "?".
// Para cambiar textos o agregar pasos, edita la lista PASOS.
// =====================================================================
(function () {
    var PASOS = [
        { t: '¡Bienvenido a Mi adherencia!', d: 'Te enseño la página en menos de un minuto. Puedes salir cuando quieras con la X.' },
        { el: '#hero-banner', t: 'Tu estado en vivo', d: 'Aquí ves si estás trabajando o en pausa. Cambia solo, según lo que pongas en Touchpoint.' },
        { el: '#card-bath', t: 'Tu tiempo de sanitario', d: 'El anillo se llena conforme lo usas. Arriba está tu límite del día y abajo lo que te queda.' },
        { el: '#card-food', t: 'Tu comida', d: 'Funciona igual. Se pone ámbar cuando ya casi terminas tu tiempo y rojo si te pasas.' },
        { el: '#card-quality', t: 'Calidad', d: 'El tiempo que pasas en calidad, autorizado por tu supervisor.' },
        { el: '#sec-historial', t: 'Tu historial', d: 'Todas tus pausas con hora y duración. Cambia la fecha para revisar otro día.' },
        { el: '#ext-chip', t: 'Estado de la extensión', d: 'En verde, tus pausas se están registrando. Si se queda en rojo, avísale a tu supervisor.' },
        { el: '#btn-documento', t: 'Documento OMT', d: 'Entra desde aquí a la información de la campaña.' },
        { el: '#btn-personalizar', t: 'Hazla tuya', d: 'Cambia el color, el orden de las tarjetas, el tamaño de letra o las animaciones. Se guarda en tu perfil.' },
        { el: '#btn-tema', t: 'Claro u oscuro', d: 'Cambia el tema con un clic.' },
        { el: '#btn-tour', t: 'Listo, eso es todo', d: 'Si quieres repetir el tour, está en este botón.' }
    ];
    function visible(s) { var e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }
    var activo = null;

    window.iniciarTour = function () {
        if (!window.FXLibs || activo) return;
        var quieto = document.documentElement.classList.contains('fx-off');
        var pasos = PASOS.filter(function (p) { return !p.el || visible(p.el); }).map(function (p) {
            return { element: p.el, popover: { title: p.t, description: p.d } };
        });
        activo = window.FXLibs.driver({
            steps: pasos, animate: !quieto, smoothScroll: !quieto, showProgress: true, popoverClass: 'tour-omt',
            stagePadding: 8, stageRadius: 18, overlayOpacity: .6, disableActiveInteraction: true,
            progressText: '{{current}} de {{total}}', nextBtnText: 'Siguiente', prevBtnText: 'Atrás', doneBtnText: 'Terminar',
            onDestroyed: function () { activo = null; if (window.marcarTour) window.marcarTour(); }
        });
        activo.drive();
    };

    // Primera vez: solo en computadora, cuando ya cargó el panel y sin estar en pausa
    var intentos = 0, timer = setInterval(function () {
        if (++intentos > 600) return clearInterval(timer);
        if (!visible('#dashboard-view') || !window.tourVisto) return;
        if (window.tourVisto()) return clearInterval(timer);
        var hero = document.querySelector('#hero-banner');
        if (innerWidth < 768 || document.hidden || hero.dataset.state !== 'work' || visible('#pers-overlay')) return;
        clearInterval(timer);
        setTimeout(function () { if (!window.tourVisto()) window.iniciarTour(); }, 1800);
    }, 1000);
})();
