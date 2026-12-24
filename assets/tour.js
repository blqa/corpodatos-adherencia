// =====================================================================
// Tour del asesor (driver.js). Sale solo la primera vez; después, botón "?".
// Para cambiar textos o agregar pasos, edita la lista PASOS.
// =====================================================================
(function () {
    var PASOS = [
        { t: '¡Bienvenido a Mi adherencia!', d: 'Te enseño la página en menos de un minuto. Puedes salir cuando quieras con la X.' },
        { el: '#hero-banner', t: 'Tu estado en vivo', d: 'Aquí ves si estás trabajando o en pausa. Si te pasas de tu tiempo, te dice a qué hora salir para pagarlo, y al cumplir tus 8 horas cuenta tu extra.' },
        { el: '#card-bath', t: 'Tu tiempo de sanitario', d: 'El anillo se llena conforme lo usas. Arriba está tu límite del día y abajo lo que te queda.' },
        { el: '#card-food', t: 'Tu comida', d: 'Funciona igual. Se pone ámbar cuando ya casi terminas tu tiempo y rojo si te pasas.' },
        { el: '#card-quality', t: 'Calidad', d: 'El tiempo que pasas en calidad, autorizado por tu supervisor.' },
        { nuevo: 1, el: '#mi-linea', t: 'Tu día en una línea', d: 'Cada color es una pausa y lo rayado en rojo es tiempo fuera de Touchpoint. Pasa el mouse para ver horas y duración.' },
        { nuevo: 1, el: '#filtro-eventos', t: 'Pausas y desconexiones', d: 'Aquí está todo lo que pasó en tu día. Puedes ver solo tus pausas o solo tus desconexiones, y arriba cambiar la fecha.' },
        { nuevo: 1, el: '#sec-turnos', t: '¿Hay lugar para salir?', d: 'Antes de pararte, mira si hay lugar en baño y comida. Si está ocupado, toca "Avísame" y te suena cuando se libere.' },
        { nuevo: 1, el: '#sec-semana', t: 'Tu semana', d: 'Tus pausas de lunes a domingo, los días que no te pasaste y tus entradas a tiempo.' },
        { nuevo: 1, el: '#sec-equipo', t: 'Horarios del equipo', d: 'Quién entra, quién sale y a qué hora come cada quien, hoy y mañana. Tu renglón está resaltado.' },
        { nuevo: 1, el: '#btn-avisos', t: 'Que no se te pase el tiempo', d: 'Prende la campana y te suena cuando te toca comer y 2 minutos antes de que se acabe tu baño o tu comida.' },
        { el: '#ext-chip', t: 'Estado de la extensión', d: 'En verde, tus pausas se están registrando. Si se queda en rojo, avísale a tu supervisor.' },
        { el: '#btn-documento', t: 'Documento OMT', d: 'Entra desde aquí a la información de la campaña.' },
        { el: '#btn-personalizar', t: 'Hazla tuya', d: 'Cambia el color, el orden de las tarjetas, el tamaño de letra o las animaciones. Se guarda en tu perfil.' },
        { el: '#btn-tema', t: 'Claro u oscuro', d: 'Cambia el tema con un clic.' },
        { el: '#btn-tour', t: 'Listo, eso es todo', d: 'Si quieres repetir el tour, está en este botón.' }
    ];
    function visible(s) { var e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }
    var activo = null;

    window.iniciarTour = function (soloNuevo) {
        if (!window.FXLibs || activo) return;
        var quieto = document.documentElement.classList.contains('fx-off');
        var lista = soloNuevo === true ? [{ t: 'Hay cosas nuevas', d: 'Te las enseño rápido. Puedes salir cuando quieras con la X.' }].concat(PASOS.filter(function (p) { return p.nuevo; })) : PASOS;
        var pasos = lista.filter(function (p) { return !p.el || visible(p.el); }).map(function (p) {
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

    // Quien ya vio el primer tour solo ve lo nuevo (tourVisto: 0 = nada, 1 = el primero, 2 = todo).
    // Primera vez: solo en computadora, cuando ya cargó el panel y sin estar en pausa
    var intentos = 0, timer = setInterval(function () {
        if (++intentos > 600) return clearInterval(timer);
        if (!visible('#dashboard-view') || !window.tourVisto) return;
        if (window.tourVisto() >= 2) return clearInterval(timer);
        var hero = document.querySelector('#hero-banner');
        if (innerWidth < 768 || document.hidden || hero.dataset.state !== 'work' || visible('#pers-overlay')) return;
        clearInterval(timer);
        setTimeout(function () { var v = window.tourVisto(); if (v < 2) window.iniciarTour(v === 1); }, 1800);
    }, 1000);
})();
