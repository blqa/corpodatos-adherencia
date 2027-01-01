// =====================================================================
// Tour del asesor (driver.js). Sale solo la primera vez; después, botón "?".
// Para cambiar textos o agregar pasos, edita la lista PASOS.
// =====================================================================
(function () {
    var PASOS = [
        { t: 'Bienvenido a Mi adherencia', d: 'Te la enseño en menos de un minuto. Puedes salir cuando quieras con la X.' },
        { nuevo: 1, el: '.pc-grande', t: 'Lo que estás haciendo', d: 'El color y el reloj grande cambian contigo: cuánto falta para que salgas o, si estás en una pausa, cuánto te queda.' },
        { nuevo: 1, el: '.pc-regla', t: 'Tu turno en rayitas', d: 'Cada rayita son unos minutos. Las altas son lo que trabajaste, las bajas de color son pausas y las rojas, tiempo fuera de Touchpoint. Pasa el mouse para ver la hora.' },
        { el: '.pc-debe', t: 'Si debes tiempo', d: 'Aquí te dice a qué hora completas tus 8 horas y por qué. Lo que te pases de comida o baño sale aparte: se suma a tu corte aunque te quedes más tiempo.' },
        { nuevo: 1, el: '.pc-rels', t: 'Baño y comida', d: 'Lo que te queda de cada uno y si hay lugar para salir. Si está ocupado, pícale a «Avísame» y te suena cuando se libere.' },
        { el: '.pc-corte', t: 'Mi corte', d: 'Tus retardos, tus faltas, lo que debes y si conservas tu descanso, día por día. Se abre con el PIN de tu chat, para que tus compañeros no lo vean.' },
        { el: '.pc-dia', t: 'Tu día y tu semana', d: 'Todo lo que pasó, con hora y duración. Pícale a otro día de la semana para verlo.' },
        { nuevo: 1, el: '.pc-equipo', t: 'Equipo', d: 'Quién entra, quién sale y a qué hora come cada quien. En «Mi rol» están tus próximos días.' },
        { el: '#pc [data-a="avisos"]', t: 'Que no se te pase el tiempo', d: 'Prende la campana y te suena cuando te toca comer y 2 minutos antes de que se acabe tu baño o tu comida.' },
        { el: '.pc-ext', t: 'Estado de la extensión', d: 'En verde, tus pausas se están registrando. Si se queda en rojo, avísale a tu supervisor.' },
        { el: '.pc-doc', t: 'Documento OMT', d: 'Entra desde aquí a la información de la campaña.' },
        { el: '#pc [data-a="tema"]', t: 'Claro u oscuro', d: 'Cambia el color de la página con una animación. Con clic derecho eliges cuál: tinta, gato, rasguño, píxeles y más.' },
        { nuevo: 1, el: '.pc-ini', t: 'Tu menú', d: 'Aquí están los ajustes, el chat, este tour y cerrar sesión.' }
    ];
    function visible(s) { var e = document.querySelector(s); return !!e && e.getClientRects().length > 0; }
    var activo = null;

    window.iniciarTour = function (soloNuevo) {
        if (!window.FXLibs || activo) return;
        var quieto = document.documentElement.classList.contains('fx-off');
        var lista = soloNuevo === true ? [{ t: 'Tu página cambió', d: 'Te enseño lo nuevo rápido. Puedes salir cuando quieras con la X.' }].concat(PASOS.filter(function (p) { return p.nuevo; })) : PASOS;
        var pasos = lista.filter(function (p) { return !p.el || visible(p.el); }).map(function (p) {
            return { element: p.el, popover: { title: p.t, description: p.d } };
        });
        activo = window.FXLibs.driver({
            steps: pasos, animate: !quieto, smoothScroll: !quieto, showProgress: true, popoverClass: 'tour-omt',
            stagePadding: 10, stageRadius: 12, overlayOpacity: .6, disableActiveInteraction: true,
            progressText: '{{current}} de {{total}}', nextBtnText: 'Siguiente', prevBtnText: 'Atrás', doneBtnText: 'Terminar',
            onDestroyed: function () { activo = null; if (window.marcarTour) window.marcarTour(); }
        });
        activo.drive();
    };

    // Quien ya conocía la página solo ve lo nuevo (tourVisto: 0 = nada, 1 y 2 = la de antes, 3 = esta).
    // Sale solo en computadora, cuando ya cargó todo y sin estar en pausa
    var intentos = 0, timer = setInterval(function () {
        if (++intentos > 600) return clearInterval(timer);
        if (!visible('#pc') || !window.tourVisto) return;
        if (window.tourVisto() >= 3) return clearInterval(timer);
        if (document.hidden || document.querySelector('#pc').dataset.e !== 'ok' || visible('#pers-overlay')) return;
        clearInterval(timer);
        setTimeout(function () { var v = window.tourVisto(); if (v < 3) window.iniciarTour(v > 0); }, 1800);
    }, 1000);
})();
