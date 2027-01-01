// =====================================================================
// ¿La extensión sigue viva y ve Touchpoint? (lo usan index.html y super/dash.html)
// Evita los falsos "desconectado":
//  1) Dos pestañas de Touchpoint: la que no tiene sesión manda touchpoint=false y
//     pisa a la buena. Se espera un rato antes de creerle.
//  2) Relojes de las PCs desfasados: al llegar una señal nueva se cuenta desde
//     el reloj de ESTA computadora.
//  3) Chrome frena las pestañas en segundo plano: el margen es de 5 min, no 3.
//  4) Recién abierto el panel no se sabe qué señal había antes: si ya entró hoy y no ha
//     cerrado sesión, se espera lo mismo antes de decir que está fuera (ver con ses).
// Cerrar sesión o cerrar Touchpoint se sigue mostrando de inmediato.
// =====================================================================
(function () {
    var LIMITE = 300000, GRACIA = 150000, LLAMADA = 180000, mem = {}, abri = Date.now();
    window.ExtEstado = {
        LIMITE: LIMITE,
        registrar: function (id, d) {
            if (!d) { delete mem[id]; return; }
            var m = mem[id], ahora = Date.now();
            if (!m) m = mem[id] = { pulso: d.ultimoPulso, visto: d.ultimoPulso || 0, conTP: d.touchpoint ? d.ultimoPulso : 0 };
            else if (d.ultimoPulso !== m.pulso) {
                m.pulso = d.ultimoPulso; m.visto = ahora;
                if (d.touchpoint) m.conTP = ahora;
            }
            if (!d.touchpoint && /^Cerró/.test(d.estadoTP || '')) m.conTP = 0;
            if (d.touchpoint) m.boton = !!d.botonSalida;
            m.d = d;
        },
        ver: function (id, ses) {
            var m = mem[id]; if (!m) return null;
            var r = Object.assign({}, m.d, { ultimoPulso: m.visto }), ahora = Date.now();
            var recien = ses && ahora - abri < GRACIA && ahora - m.visto < LIMITE && ses.primeraConexion && !ses.desconectadoEn &&
                !(ses.ultimaDesconexion > ses.primeraConexion) && !/^Cerró/.test(m.d.estadoTP || '');
            if (!r.touchpoint && (recien || (m.conTP && ahora - m.conTP < GRACIA))) { r.touchpoint = true; r.botonSalida = m.boton !== false; }
            return r;
        },
        // ¿Está en llamada? true, false o null = no se sabe: no ve Touchpoint, su extensión es vieja (antes de la 2.5) o su señal ya tiene más
        // de 3 min. El cambio llega en cuanto empieza o termina la llamada; si nada cambia, la señal se repite cada minuto.
        llamada: function (id) {
            var m = mem[id], d = m && m.d;
            return !d || !d.touchpoint || typeof d.enLlamada !== 'boolean' || Date.now() - m.visto > LLAMADA ? null : d.enLlamada;
        },
        // Marcado como "salió de Touchpoint", pero la extensión lo sigue viendo adentro
        sigueAdentro: function (id, ses) {
            var e = this.ver(id);
            return !!(ses && ses.desconectadoEn && ses.motivoDesconexion === 'manual' && e && e.touchpoint &&
                mem[id].d.ultimoPulso > ses.desconectadoEn + 60000 && Date.now() - e.ultimoPulso < LIMITE);
        }
    };
})();
