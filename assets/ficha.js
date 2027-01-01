// =====================================================================
// LA FICHA: el día de un asesor, a un lado del monitor (en teléfono, una hoja que sube desde abajo).
// Se ve como la página del propio asesor: su reloj en grande, su regla, sus tiempos y todo lo que hizo.
// No tapa ni detiene el monitor: con las flechas ↑ y ↓ se pasa a otra persona y con Esc se cierra.
// Los datos son los mismos del monitor (x, ver monitor.js). Las ediciones las hace editor.js.
// =====================================================================
import { catDe, crono, durS, enPunto, lleva, morph } from "./panel-vivo.js?v=20270101ex";
import { crearRegla } from "./regla.js?v=20270101ex";
import { horaC, horaS, ICO, NOM, segHtml } from "./ahora.js?v=20270101ex";
import { deMasTxt, partes } from "./jornada.js?v=20270101ex";
import { diaDe, prisa, sinDatoLlamada, tiras, tonoDe } from "./monitor.js?v=20270101ex";
import { turnoDe } from "./horarios.js?v=20261231t";
import { esc, esCel, hoja } from "./cel.js?v=20261231t";
import { quienAjusto } from "./cuentas.js?v=20270101tm";

const MIN = 60000, cron = (s) => `<num-vivo s="${Math.max(0, Math.floor(s))}"></num-vivo>`, letras = (t) => `<span class="pc-letras">${t}</span>`;

/** Lo que va en grande: { e, est, icono, punto, num, sub, msj } */
function momento(x, t, tol) {
    t = enPunto(t); const { c, cx, ses, h, J } = x, k = c.activo, entro = ses?.primeraConexion;
    if (cx.enPausa) {
        const p = prisa(c), f = x.estaFuera;
        return { e: tonoDe(x), est: f ? 'Fuera de Touchpoint' : (NOM[k] || String(ses.estadoActivo)), icono: `ph-fill ${f ? 'ph-sign-out' : (ICO[k] || 'ph-pause')}`, num: `${p === 'mal' ? '<span class="pc-mas">+</span>' : ''}${cron(c.resta === null ? c.corre : Math.abs(c.resta))}`,
            sub: c.resta === null ? `desde las <b>${horaS(ses.tiempoInicioEstado || t)}</b>` : `${p === 'mal' ? 'debía volver a las' : 'vuelve antes de las'} <b>${horaS(c.vuelve)}</b>`, msj: f ? `${cx.motivo}. El tiempo sigue contando hasta que vuelva a entrar.` : '' };
    }
    if (!entro && !cx.conectado) {
        if (!h) return { e: 'neutro', est: 'Hoy no trabaja', icono: 'ph-fill ph-moon-stars', num: letras(esc(turnoDe(x.ag, new Date(t))?.libre || 'Sin horario')), sub: '' };
        if (t < h.entrada + tol * MIN) return { e: 'neutro', est: 'Su turno empieza en', icono: 'ph-fill ph-clock', num: segHtml((h.entrada - t) / 1000), sub: `entra a las <b>${horaC(h.entrada)}</b>` };
        if (t < h.salida) return { e: 'warn', est: 'No se ha conectado', icono: 'ph-fill ph-user-minus', num: segHtml((t - h.entrada) / 1000), sub: `tarde, entraba a las <b>${horaC(h.entrada)}</b>` };
        return { e: 'neutro', est: 'Terminó su turno', icono: 'ph-fill ph-user-minus', num: letras('No se conectó'), sub: `entraba a las <b>${horaC(h.entrada)}</b>` };
    }
    if (J?.seFue) { const de = `de ${horaS(entro)} a ${horaS(J.fin)}`; return J.extra >= 1 ? { e: 'ok', est: '8 horas cumplidas', icono: 'ph-fill ph-check-circle', num: `<span class="pc-mas">+</span>${segHtml(J.extra)}`, sub: `extra, ${de}` } : (J.falta > 60 ? { e: 'warn', est: 'Se fue debiendo', icono: 'ph-fill ph-hourglass-medium', num: segHtml(J.falta), sub: de } : { e: 'ok', est: 'Terminó su turno', icono: 'ph-fill ph-check-circle', num: letras('Cumplió'), sub: de }); }
    if (!cx.conectado) {
        const f = x.desc.find(d => d.sigue && !d.cat), de = f?.ini || x.visto || entro;
        if (!f && cx.fresco) return { e: 'danger', est: 'Touchpoint', icono: 'ph-fill ph-sign-out', num: letras('Sin sesión'), sub: 'su extensión sí manda señal' };
        return { e: f ? 'danger' : 'neutro', est: f ? 'Fuera de Touchpoint' : 'Sin señal de su extensión', icono: `ph-fill ${f ? 'ph-sign-out' : 'ph-plugs'}`, num: segHtml(lleva(de, t)), sub: `desde las <b>${horaS(de)}</b>` };
    }
    const est = cx.llamada ? 'En llamada' : (cx.estadoTP || 'Trabajando') + (cx.llamada === false ? ', sin llamada' : '');
    if (J?.cumplio) return { e: 'ok', est: '8 horas cumplidas', icono: 'ph-fill ph-check-circle', num: J.extra >= 1 ? `<span class="pc-mas">+</span>${segHtml(J.extra)}` : letras('Ya quedó'), sub: J.extra >= 1 ? 'de tiempo extra' : '' };
    if (!h) return { e: 'ok', est, punto: true, num: segHtml(lleva(entro || t, t)), sub: entro ? `desde las <b>${horaS(entro)}</b>` : '' };
    const sale = t < h.salida ? h.salida : (J?.sale || h.salida);
    return { e: t < h.salida ? 'ok' : 'warn', est, punto: true, num: segHtml((enPunto(sale) - t) / 1000), sub: `para salir, a las <b>${(t < h.salida ? horaC : horaS)(sale)}</b>` };
}

/** Lo que le falta y a qué hora lo completa, con cada parte y la rayita de su color; aparte, lo que se pasó de comida y baño */
function htmlDebe(x) {
    const J = x.J; if (!J) return ''; const de = (t) => /Touchpoint|regreso/.test(t) ? 'fuera' : 'v', mas = deMasTxt(J, false), suma = mas ? `<p class="debe-t debe-mas"><i class="ph-fill ph-plus-circle"></i><span>${mas}</span></p>` : '';
    const [tono, t] = J.cumplio ? (J.fuera > 60 ? ['ok', 'Ya completó sus 8 horas'] : []) : (J.seFue ? (J.falta > 60 ? ['', ''] : []) : (J.noCabe ? ['warn', `Le van a faltar <b>${durS(J.noCabe)}</b> para sus 8 horas: a las ${horaC(J.cierra)} es el cierre`]
        : (J.debe ? ['warn', `Le faltan ${durS(J.debe)}: completa sus 8 horas si sale a las <b>${horaS(J.sale)}</b>`] : (J.cubierto ? ['ok', 'Completa sus 8 horas a su salida porque entró antes'] : []))));
    if (tono === undefined) return suma; const P = partes(J, false);
    return `${t ? `<p class="debe-t debe-${tono}"><i class="ph-fill ${tono === 'ok' ? 'ph-check-circle' : 'ph-hourglass-medium'}"></i><span>${t}</span></p>` : ''}${P.length ? `<ul class="debe-l">${P.map(q => `<li><i class="rg-k rg-k-${de(q)}"></i>${de(q) === 'fuera' ? `<button type="button" class="fi-fuera" data-fuera title="Ajustar o quitar">${esc(q)}<i class="ph-bold ph-pencil-simple"></i></button>` : esc(q)}</li>`).join('')}</ul>` : ''}${suma}`;
}
const reloj = (x, k) => {
    const c = x.c, lim = c.lim[k], u = c.usado[k], mal = !!lim && u >= lim, resta = lim - u;
    return `<div class="pc-chico ${mal ? 'pc-mal' : ''}" data-r="${k}" style="--k:var(--serie-${k})"><h3><i class="ph-fill ${ICO[k]}"></i>${NOM[k]}</h3><p class="pc-n">${segHtml(u, false)}</p><p class="pc-t">${!lim ? 'sin límite' : (mal ? (resta <= -1 ? `se pasó ${durS(-resta)}` : `de ${Math.round(lim / 60)} min`) : `de ${Math.round(lim / 60)} min`)}</p>${lim ? `<span class="pc-rayas" style="${tiras(lim, u)}"></span>` : ''}</div>`;
};
/** Todo lo que hizo hoy, lo último primero */
const ajustada = (r, yo) => { const c = quienAjusto(r); return !c ? '' : c.id === yo?.id ? 'Ajustada por ti' : `Ajustada por ${c.nombre}, ${c.puesto.toLowerCase()}`; };
function eventos(x, t, yo) {
    const L = [], entro = x.ses?.primeraConexion;
    if (entro) L.push({ ms: entro, k: 'x', t: 'Entró', h: horaS(entro), n: x.punt?.tarde ? `${durS((enPunto(entro) - x.h.entrada) / 1000)} tarde` : (x.h ? 'A tiempo' : '') });
    diaDe(x, t).tramos.filter(T => T.k !== 'fuera').forEach(T => { const r = T.id && x.regs.find(q => q.id === T.id); L.push({ ms: T.a, k: T.k, t: NOM[T.k], h: `${horaS(T.a)} a ${T.viva ? 'ahora' : horaS(T.b)}`, d: T.viva ? cron(T.seg) : crono(r?.duracion_segundos ?? (T.b - T.a) / 1000), id: T.id, viva: T.viva, n: ajustada(r, yo) }); });
    x.desc.forEach(d => {
        const r = x.regs.find(q => q.id === d.id), v = d.regreso && x.regs.find(q => q.id === d.regreso), aj = ajustada(r, yo) || ajustada(v, yo);
        if (d.salida) { L.push({ ms: d.ini, k: 'v', t: 'Terminó el día', h: horaS(d.ini), id: d.id, n: aj }); return; }
        const en = d.cat ? ` en ${NOM[d.cat].toLowerCase()}` : '';
        L.push({ ms: d.ini + 1, k: 'fuera', t: d.tipo === 'expulsion' ? 'Lo sacó el sistema' : `Salió de Touchpoint${en}`, h: d.fin ? `${horaS(d.ini)} a ${horaS(d.fin)}` : horaS(d.ini), d: d.seg !== null ? crono(d.seg) : '', n: [d.sigue ? 'Sigue fuera' : (d.fin ? '' : 'No quedó registrado a qué hora volvió'), d.dudosa ? 'Puede ser falsa' : '', aj].filter(Boolean).join('. '), viva: d.sigue, id: d.id });
    });
    // Las que se quitaron: ya no cuentan, pero se pueden volver a poner
    x.regs.filter(r => r.tipo_evento === 'SALIDA_ANULADA').forEach(r => { const ms = r.fin || r.fecha.toDate().getTime(), c = quienAjusto(r); L.push({ ms, k: 'v', t: 'Desconexión quitada', h: horaS(ms), id: r.id, n: `Ya no cuenta. ${c?.id === yo?.id ? 'La quitaste tú' : `La quitó ${c?.nombre || 'alguien del panel'}`}` }); });
    x.regs.filter(r => r.tipo_evento === 'PAUSA_NO_PERMITIDA').forEach(r => { const ms = r.fin || r.fecha.toDate().getTime(); L.push({ ms, k: 'aviso', t: 'Pausa sin turno', h: horaS(ms), n: { bath: 'Quiso ir al baño y no había lugar', food: 'Quiso salir a comer y no había lugar', quality: 'Quiso ponerse en calidad y no había lugar' }[catDe(r)] || 'No había lugar' }); });
    return L.sort((a, b) => b.ms - a.ms);
}
const htmlEvento = (e) => `<li class="${e.viva ? 'pc-viva' : ''}"><time>${e.h}</time><i class="rg-k rg-k-${e.k}"></i><div><b>${e.t}</b>${e.n ? `<small>${esc(e.n)}</small>` : ''}</div><span>${e.d || ''}</span>${e.id ? `<button type="button" class="pn-lapiz" data-reg="${esc(e.id)}" title="Editar" aria-label="Editar: ${esc(e.t)}, ${esc(e.h)}"><i class="ph-bold ph-pencil-simple"></i></button>` : '<span></span>'}</li>`;

export function crearFicha({ app }) {
    const caja = document.getElementById('ficha'); let id = null, regla = null, raiz = null, hojaC = null, firma = '', origen = null, ultimos = null, cierra = 0;
    const plantilla = '<div class="fi-campo"><div class="fi-ahora"><div></div></div><div class="fi-regla"></div><div class="fi-debe"><div></div></div></div><div class="fi-cuerpo"><div class="fi-rels"><div></div></div><div class="fi-datos"><div></div></div><h3 class="fi-h">Lo que hizo hoy</h3><ul class="pc-lista fi-lista"></ul></div>';

    /** Abre el editor. En el teléfono primero se cierra la hoja: si no, queda tapado detrás de ella */
    const editar = (que, cual) => { if (!hojaC) return app().Editor[que](cual); hojaC.cerrar(); setTimeout(() => app().Editor[que](cual), 240); };
    function armar(cont) {
        raiz = cont; regla = crearRegla(cont.querySelector('.fi-regla'), { paso: 6, gordo: 3, de: 'suyo', alTocar: (i) => { const T = regla.tramos?.[i]; if (T?.id) editar('registro', T.id); } }); firma = '';
        cont.addEventListener('click', (e) => {
            const b = e.target.closest('[data-reg]'); if (b) return editar('registro', b.dataset.reg);
            if (!e.target.closest('[data-fuera]')) return; // una sola desconexión se abre de una vez; si son varias, se escoge en la lista
            const D = ultimos?.L.find(o => o.ag.id === id)?.desc.filter(d => !d.salida && d.id) || []; if (D.length === 1) editar('registro', D[0].id); else if (D.length) editar('sesion', id);
        });
    }
    function abrir(nuevo) {
        if (!nuevo) return; if (nuevo === id && !esCel()) return cerrar();
        const x = ultimos?.L.find(o => o.ag.id === nuevo); if (!x) return; const antes = id; id = nuevo; firma = '';
        const sub = `ID ${x.ag.id}`; // su horario de hoy va abajo: el nombre del turno puede no ser el de este día
        if (esCel()) {
            hojaC = hoja({ titulo: x.nombre, sub, clase: 'fi-hoja', html: `<div class="fi-c">${plantilla}</div><button type="button" class="btn btn-primary btn-lg w-full mt-4" data-editar><i class="ph-bold ph-pencil-simple"></i> Editar su día</button>`, alCerrar: () => { id = null; hojaC = null; regla?.soltar(); } });
            armar(hojaC.cuerpo.querySelector('.fi-c')); const yo = nuevo; hojaC.cuerpo.querySelector('[data-editar]').addEventListener('click', () => { hojaC.cerrar(); setTimeout(() => app().Editor.sesion(yo), 240); });
            pintar(ultimos.L, ultimos.t); return;
        }
        clearTimeout(cierra); if (!antes) origen = document.activeElement;
        caja.innerHTML = `<header class="fi-cab"><div><h2 tabindex="-1"></h2><p></p></div><button type="button" class="pc-ib" data-cerrar title="Cerrar (Esc)" aria-label="Cerrar"><i class="ph-bold ph-x"></i></button></header><div class="fi-c">${plantilla}</div><footer><button type="button" class="btn btn-primary btn-lg" data-editar><i class="ph-bold ph-pencil-simple"></i> Editar su día</button></footer>`;
        caja.querySelector('h2').textContent = x.nombre; caja.querySelector('.fi-cab p').textContent = sub; caja.setAttribute('aria-label', 'El día de ' + x.nombre);
        regla?.soltar(); armar(caja.querySelector('.fi-c')); caja.hidden = false; if (!antes) { void caja.offsetWidth; caja.classList.add('fi-si'); }
        pintar(ultimos.L, ultimos.t); caja.querySelector('h2').focus({ preventScroll: true }); app().UI.renderMonitor();
    }
    function cerrar() {
        if (!id) return; if (hojaC) return hojaC.cerrar(); id = null; caja.classList.remove('fi-si'); clearTimeout(cierra); cierra = setTimeout(() => { if (!id) { caja.hidden = true; caja.innerHTML = ''; regla?.soltar(); regla = null; } }, 340);
        app().UI.renderMonitor(); if (origen?.isConnected) origen.focus({ preventScroll: true });
    }
    caja.addEventListener('click', (e) => { if (e.target.closest('[data-cerrar]')) cerrar(); else if (e.target.closest('[data-editar]')) app().Editor.sesion(id); });
    document.addEventListener('keydown', (e) => {
        if (!id || hojaC || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.backdrop:not(.hidden)') || e.target.closest?.('input, select, textarea, .pl-comida')) return;
        if (e.key === 'Escape') { e.preventDefault(); cerrar(); return; }
        const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return; const F = [...document.querySelectorAll('#partitura .pa-fila')], i = F.findIndex(f => f.dataset.id === id), n = F[i + d]; if (!n) return;
        e.preventDefault(); abrir(n.dataset.id); n.scrollIntoView({ block: 'nearest', behavior: window.FX?.vivo() ? 'smooth' : 'auto' });
    });

    /** Se llama cada segundo con los datos del monitor */
    function pintar(L, t) {
        ultimos = { L, t }; if (!id || !raiz) return; const x = L.find(o => o.ag.id === id); if (!x) return cerrar();
        const m = momento(x, t, app().config.toleranciaEntrada ?? 5), $ = (s) => raiz.querySelector(s), dato = (T, v, c = '') => `<div><dt>${T}</dt><dd class="${c}">${v}</dd></div>`; raiz.closest('.fi, .cel-hoja').dataset.e = m.e;
        morph($('.fi-ahora').firstElementChild, `<div><p class="pc-est">${m.punto ? '<i class="pc-vivo"></i>' : `<i class="${m.icono}"></i>`}${esc(m.est)}</p><p class="pc-num">${m.num}</p>${m.sub ? `<p class="pc-sub">${m.sub}</p>` : ''}${m.msj ? `<p class="debe-msj"><i class="ph-fill ph-warning-circle"></i>${esc(m.msj)}</p>` : ''}</div>`);
        morph($('.fi-debe').firstElementChild, `<div>${htmlDebe(x)}</div>`);
        morph($('.fi-rels').firstElementChild, `<div>${['bath', 'food', 'quality'].map(k => reloj(x, k)).join('')}</div>`);
        const editoDia = (s, t) => { const ms = +s?.editado_por_supervisor || 0, c = ms && new Date(ms).toDateString() === new Date(t).toDateString() ? quienAjusto(s) : null; return c ? dato('Día editado', `${c.id === app().quien?.id ? 'Por ti' : `${c.nombre}, ${c.puesto.toLowerCase()}`}, ${horaS(ms)}`) : ''; };
        const E = x.ext, com = x.com && (x.c.usado.food < 60 ? `le toca de ${horaC(x.com.a)} a ${horaC(x.com.b)}` : `le tocaba a las ${horaC(x.com.a)}`);
        morph($('.fi-datos').firstElementChild, `<dl>${x.h ? dato('Turno', `${horaC(x.h.entrada)} a ${horaC(x.h.salida)}`) : ''}${com ? dato('Comida', com) : ''}${editoDia(x.ses, t)}${dato('No listo en el día', durS(x.c.noListo), x.c.noListo >= 2700 ? 'c-danger' : '')}${x.cx.llamada !== null ? dato('Llamada', x.cx.llamada ? 'En llamada' : 'Sin llamada', x.cx.llamada ? 'c-ok' : '') : (x.cx.enTP && !x.cx.enPausa ? dato('Llamada', `No se sabe<small>${sinDatoLlamada(x)}</small>`) : '')}${dato('Touchpoint', esc(x.cx.conectado ? (x.cx.estadoTP || 'Conectado') : x.cx.motivo))}${dato('Extensión', `${esc(E.txt.replace(/^Extensión /, '').replace(/^[a-u]/, q => q.toUpperCase()))}${E.nivel === 'ok' ? '' : `<small>${esc(E.det)}</small>`}`, { warn: 'c-warn', bad: x.cx.conectado || !x.ses?.primeraConexion ? '' : 'c-danger' }[E.nivel] || '')}</dl>`);
        const ev = eventos(x, t, app().quien).map(htmlEvento).join('') || '<li class="pc-nada">Todavía no hay actividad hoy.</li>', ul = $('.fi-lista'); morph(ul, `<ul class="pc-lista fi-lista">${ev}</ul>`);

        const f = [id, Math.floor(t / 15000), app().state.cambio, x.c.activo, x.cx.conectado].join('|'); if (f === firma) return regla?.reloj(t); firma = f;
        const D = diaDe(x, t), h = x.h, caj = $('.fi-regla'); caj.hidden = !h && !D.desde; if (caj.hidden) return;
        const a = Math.min(h?.entrada ?? D.desde, D.desde ?? Infinity), b = Math.max(h?.salida ?? D.desde + 480 * MIN, D.debe?.[1] || 0, x.J?.seFue ? D.hasta : 0, D.desde && x.cx.conectado ? t : 0), marcas = [];
        if (D.desde) marcas.push({ en: D.desde, t: horaS(D.desde), s: 'entró', peso: 2, tono: x.punt?.tarde ? 'mal' : '' }); if (h && (!D.desde || D.desde - a > 25 * MIN)) marcas.push({ en: h.entrada, t: horaC(h.entrada), s: 'entrada', peso: 1 });
        if (h) marcas.push({ en: h.salida, t: horaC(h.salida), s: 'salida', peso: 3 }); if (D.debe) marcas.push({ en: D.debe[1], t: horaS(D.debe[1]), s: 'completa 8 horas', tono: 'debe', peso: 4 });
        if (x.J?.seFue && (!h || Math.abs(D.hasta - h.salida) > 20 * MIN)) marcas.push({ en: D.hasta, t: horaS(D.hasta), s: 'se fue', peso: 2 });
        regla.tramos = D.tramos.map(T => ({ ...T, icono: T.k === 'fuera' ? 'ph-plugs' : ICO[T.k] }));
        regla.dia({ a, b, desde: D.desde, hasta: D.hasta, ahora: t >= a && t <= b ? t : null, vivo: D.vivo && !x.c.activo, tramos: regla.tramos, plan: D.plan, debe: D.debe, extra: D.extra, marcas,
            detalle: (T) => ({ n: T.k === 'fuera' ? 'Fuera de Touchpoint' : NOM[T.k], h: `${horaS(T.a)} a ${T.viva ? 'ahora' : horaS(T.b)}`, v: crono(T.seg ?? (T.b - T.a) / 1000) }) });
    }
    return { abrir, cerrar, pintar, id: () => id };
}
