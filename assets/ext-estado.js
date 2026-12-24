// =====================================================================
// ¿La extensión sigue viva y ve Touchpoint? (lo usan index.html y super/dash.html)
// Evita los falsos "desconectado":
//  1) Dos pestañas de Touchpoint: la que no tiene sesión manda touchpoint=false y
//     pisa a la buena. Se espera un rato antes de creerle.
//  2) Relojes de las PCs desfasados: al llegar una señal nueva se cuenta desde
//     el reloj de ESTA computadora.
//  3) Chrome frena las pestañas en segundo plano: el margen es de 5 min, no 3.
// Cerrar sesión o cerrar Touchpoint se sigue mostrando de inmediato.
// =====================================================================
(function () {
    var LIMITE = 300000, GRACIA = 150000, mem = {};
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
        ver: function (id) {
            var m = mem[id]; if (!m) return null;
            var r = Object.assign({}, m.d, { ultimoPulso: m.visto });
            if (!r.touchpoint && m.conTP && Date.now() - m.conTP < GRACIA) { r.touchpoint = true; r.botonSalida = m.boton !== false; }
            return r;
        },
        // Marcado como "salió de Touchpoint", pero la extensión lo sigue viendo adentro
        sigueAdentro: function (id, ses) {
            var e = this.ver(id);
            return !!(ses && ses.desconectadoEn && ses.motivoDesconexion === 'manual' && e && e.touchpoint &&
                mem[id].d.ultimoPulso > ses.desconectadoEn + 60000 && Date.now() - e.ultimoPulso < LIMITE);
        }
    };
})();
