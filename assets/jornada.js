// =====================================================================
// JORNADA DE 8 HORAS: excedentes, hora de salida y tiempo extra
// Es la misma cuenta del corte semanal (CORTE_SEM de OMT Control):
//     lo que debe = 8 h − tiempo conectado + excedente de baño + excedente de comida
//  - Antes de las 7:00 y después de las 22:00 no cuenta (apertura y cierre de la campaña).
//  - El tiempo fuera de Touchpoint no es tiempo conectado, tampoco si se salió en plena pausa.
//  - Se perdona 1 minuto.
// Solo cálculos y texto. Lo usan index.html (computadora y teléfono) y super/dash.html.
// =====================================================================
import { hhmm } from "./panel-vivo.js?v=20261224i";
import { durTxt } from "./mi-dia.js?v=20261224i";

const MIN = 60000;
export const JORNADA = 480 * MIN, ABRE = 7, CIERRA = 22, PERDONA = 60;
const aLas = (ms, h) => new Date(ms).setHours(h, 0, 0, 0);
const alMinuto = (ms) => Math.ceil(ms / MIN) * MIN;

/**
 * entro: primera conexión (ms) · h: su turno { entrada, salida } o null · c: cuentas() · desc: desconexiones() de hoy
 * sigue: está conectado o en pausa · ultimo: última vez que se le vio (ms), por si apagó la computadora sin cerrar sesión
 */
export function jornadaDe({ entro, h = null, c, desc = [], sigue = true, ultimo = 0, ahora = Date.now() }) {
    if (!entro) return null;
    const turno = h?.entrada && h?.salida > h.entrada ? h : null;
    const desde = Math.max(entro, aLas(entro, ABRE)), salida = turno ? turno.salida : desde + JORNADA, cierra = Math.max(aLas(entro, CIERRA), salida);
    // ¿Ya se fue? Cerró sesión al terminar su turno (o después) y no ha vuelto
    const ult = sigue ? null : desc.find(d => d.sigue && !d.cat), seFue = !sigue && (!!ult?.salida || !turno || ahora >= turno.salida);
    const fin = !seFue ? ahora : (ult ? ult.ini : Math.min(ahora, Math.max(ultimo, desde)));

    // Excedentes en segundos. Lo que pasó fuera de Touchpoint dentro de una pausa se resta sin contarlo dos veces.
    const cuentan = desc.filter(d => d.seg && !d.salida && !(seFue && d === ult));
    const fueraEn = (cat) => cuentan.filter(d => (d.cat || null) === cat).reduce((s, d) => s + d.seg, 0);
    let fuera = fueraEn(null);
    const deMas = (k) => {
        const lim = c.lim[k] || Infinity, usado = c.usado[k] || 0, sin = fueraEn(k), exc = Math.max(0, usado - lim);
        fuera += Math.max(0, sin + Math.max(0, usado - sin - lim) - exc);
        return exc;
    };
    const bano = deMas('bath'), comida = deMas('food'); deMas('quality');
    const exced = bano + comida + fuera, tarde = turno ? Math.max(0, (desde - turno.entrada) / 1000) : 0;

    const completa = desde + JORNADA + exced * 1000;                 // a esta hora junta sus 8 h ya sin deber nada
    const sobra = (completa - salida) / 1000, debe = sobra > PERDONA ? sobra : 0;
    const antes = turno ? (turno.entrada - desde) / MIN : 0;
    const noCabe = (completa - cierra) / 1000 > PERDONA ? (completa - cierra) / 1000 : 0;
    // Quien entra desde antes para hacer extra las junta antes de su salida; por unos minutos, se espera a la salida
    const meta = debe || antes >= 30 ? completa : salida;
    const tope = Math.min(fin, cierra), cumplio = tope >= meta;
    return {
        desde, salida, cierra, fin: tope, seFue, antes, tarde, bano, comida, fuera, exced, debe, noCabe, completa,
        sinHora: desc.filter(d => !d.salida && d.seg === null).length,
        sale: noCabe ? cierra : (debe ? alMinuto(completa) : salida),
        cubierto: exced > PERDONA && !debe,                          // debía, pero lo paga lo que entró antes
        cumplio,
        extra: cumplio ? Math.max(0, Math.floor((tope - completa) / 1000)) : 0,
        falta: cumplio ? 0 : Math.max(0, Math.round((completa - tope) / 1000))
    };
}

/** De qué se compone lo que debe: ["19 min 25 s de comida", "4 min 43 s fuera de Touchpoint", …] */
export function partes(J, tu = true) {
    // En minutos y segundos con letra: "10:00" aquí se confunde con una hora
    const L = [], T = (s) => { s = Math.round(s); return s >= 3600 ? durTxt(s / 60) : [s >= 60 ? `${Math.floor(s / 60)} min` : '', s % 60 ? `${s % 60} s` : ''].filter(Boolean).join(' '); };
    if (J.bano >= 1) L.push(`${T(J.bano)} de baño`);
    if (J.comida >= 1) L.push(`${T(J.comida)} de comida`);
    if (J.fuera >= 1) L.push(`${T(J.fuera)} fuera de Touchpoint`);
    if (J.tarde >= PERDONA) L.push(`${tu ? 'entraste' : 'entró'} ${T(J.tarde)} después`);
    if (J.sinHora) L.push(`${J.sinHora === 1 ? 'una desconexión' : `${J.sinHora} desconexiones`} sin hora de regreso`);
    return L;
}
const aprox = (seg) => durTxt(Math.ceil(seg / 60));
export const extraTxt = (seg) => durTxt(Math.floor(seg / 60));

/** El renglón chico del asesor: qué debe y a qué hora lo paga. null = no hay nada que decir. */
export function renglonJornada(J, { enPausa = false, ahora = Date.now() } = {}) {
    if (!J) return null;
    const det = partes(J);
    if (J.cumplio && enPausa && J.extra >= 60) return { tono: 'ok', icono: 'ph-check-circle', t: `Ya cumpliste tus 8 horas y llevas <b>${extraTxt(J.extra)}</b> extra`, det: [] };
    if (J.cumplio) return J.exced > PERDONA ? { tono: 'ok', icono: 'ph-check-circle', t: 'Ya pagaste tus excedentes', det } : null;
    if (J.seFue || ahora >= J.cierra) return J.falta > PERDONA ? { tono: 'warn', icono: 'ph-hourglass-medium', t: `Te faltaron <b>${aprox(J.falta)}</b> para tus 8 horas`, det } : null;
    if (J.noCabe) return { tono: 'warn', icono: 'ph-hourglass-medium', t: `Te van a faltar <b>${aprox(J.noCabe)}</b> para tus 8 horas: a las ${hhmm(J.cierra)} es el cierre`, det };
    if (J.debe) return { tono: 'warn', icono: 'ph-hourglass-medium', t: `Para ${J.exced > PERDONA ? 'pagar tus excedentes' : 'completar tus 8 horas'} deberías salir a las <b>${hhmm(J.sale)}</b>${ahora >= J.salida ? `, en ${aprox((J.sale - ahora) / 1000)}` : ''}`, det };
    if (J.cubierto) return { tono: 'ok', icono: 'ph-check-circle', t: 'Tus excedentes ya quedan pagados porque entraste antes', det };
    return null;
}
/** Lo mismo para el panel del supervisor, en dos palabras: { t, v, tono, det } */
export function resumenJornada(J) {
    if (!J) return null;
    const det = partes(J, false).join(' · '), extra = J.extra >= 60 ? `+${extraTxt(J.extra)} extra` : '';
    if (J.cumplio) return { t: J.seFue ? 'Cumplió sus 8 horas' : '8 horas cumplidas', v: extra, tono: 'ok', det };
    if (J.seFue) return J.falta > PERDONA ? { t: 'Se fue debiendo', v: aprox(J.falta), tono: 'warn', det } : null;
    if (J.noCabe) return { t: 'No completa sus 8 horas', v: `faltan ${aprox(J.noCabe)}`, tono: 'warn', det };
    if (J.debe) return { t: `Debe ${aprox(J.debe)}`, v: `sale ${hhmm(J.sale)}`, tono: 'warn', det };
    return null;
}
export const htmlRenglon = (r) => r ? `<i class="ph-fill ${r.icono}"></i><span>${r.t}${r.det.length ? `<small class="tnum">${r.det.join(' · ')}</small>` : ''}</span>` : '';
