// =====================================================================
// JORNADA DE 8 HORAS: lo que falta, hora de salida, tiempo extra y lo que se pasó de comida y baño
// Es la misma cuenta del corte semanal (CORTE_SEM de OMT Control), que es la que vale:
//     lo que debe = (8 h − tiempo conectado) + baño de más + comida de más
//  - Lo que le falta conectado lo completa quedándose. El baño y la comida de más se suman aparte: quedarse no los paga.
//  - Antes de las 7:00 y después de las 22:00 no cuenta (apertura y cierre de la campaña).
//  - El tiempo fuera de Touchpoint no es tiempo conectado, tampoco si se salió en plena pausa.
//  - Se perdona 1 minuto.
//  - Va al segundo y sin redondear: lo que falta, lo extra y la hora de salida cuadran con la hora que marca el reloj.
// Solo cálculos y texto. Lo usan index.html (computadora y teléfono) y super/dash.html.
// =====================================================================
import { durS, enPunto, hhmm, hms } from "./panel-vivo.js?v=20270101ex";

const MIN = 60000;
export const JORNADA = 480 * MIN, ABRE = 7, CIERRA = 22, PERDONA = 60;
const aLas = (ms, h) => new Date(ms).setHours(h, 0, 0, 0);

/**
 * entro: primera conexión (ms) · h: su turno { entrada, salida } o null · c: cuentas() · desc: desconexiones() de hoy
 * sigue: está conectado o en pausa · ultimo: última vez que se le vio (ms), por si apagó la computadora sin cerrar sesión
 */
export function jornadaDe({ entro, h = null, c, desc = [], sigue = true, ultimo = 0, ahora = Date.now() }) {
    if (!entro) return null;
    entro = enPunto(entro); ahora = enPunto(ahora);
    const turno = h?.entrada && h?.salida > h.entrada ? h : null;
    const desde = Math.max(entro, aLas(entro, ABRE)), salida = turno ? turno.salida : desde + JORNADA, cierra = Math.max(aLas(entro, CIERRA), salida);
    // ¿Ya se fue? Cerró sesión al terminar su turno (o después) y no ha vuelto
    const ult = sigue ? null : desc.find(d => d.sigue && !d.cat), seFue = !sigue && (!!ult?.salida || !turno || ahora >= turno.salida);
    const fin = !seFue ? ahora : enPunto(ult ? ult.ini : Math.min(ahora, Math.max(ultimo, desde)));

    // En segundos. Lo que pasó fuera de Touchpoint es tiempo sin conectar, también a media pausa; de más solo cuenta lo que se pasó estando dentro. Así lo mide el Excel.
    const cuentan = desc.filter(d => d.seg && !d.salida && !(seFue && d === ult));
    const fueraEn = (cat) => cuentan.filter(d => (d.cat || null) === cat).reduce((s, d) => s + d.seg, 0);
    let fuera = fueraEn(null);
    const deMas = (k) => {
        const sin = fueraEn(k); fuera += sin;
        return Math.max(0, (c.usado[k] || 0) - sin - (c.lim[k] || Infinity));
    };
    const bano = deMas('bath'), comida = deMas('food'); deMas('quality');
    const tarde = turno ? Math.max(0, (desde - turno.entrada) / 1000) : 0;

    const completa = desde + JORNADA + fuera * 1000;                 // a esta hora junta sus 8 h conectado
    const sobra = (completa - salida) / 1000, debe = sobra > PERDONA ? sobra : 0;
    const antes = turno ? (turno.entrada - desde) / MIN : 0;
    const noCabe = (completa - cierra) / 1000 > PERDONA ? (completa - cierra) / 1000 : 0;
    // Quien entra desde antes para hacer extra las junta antes de su salida; por unos minutos, se espera a la salida
    const meta = debe || antes >= 30 ? completa : salida;
    const tope = Math.min(fin, cierra), cumplio = tope >= meta;
    return {
        desde, salida, cierra, fin: tope, seFue, antes, tarde, bano, comida, fuera, debe, noCabe, completa,
        sinHora: desc.filter(d => !d.salida && d.seg === null).length,
        sale: noCabe ? cierra : (debe ? completa : salida),
        cubierto: fuera > PERDONA && !debe,                          // le faltaba, pero lo cubre lo que entró antes
        cumplio,
        extra: cumplio ? Math.max(0, Math.floor((tope - completa) / 1000)) : 0,
        falta: cumplio ? 0 : Math.max(0, Math.round((completa - tope) / 1000))
    };
}

/** Por qué no completa sus 8 horas a su hora: ["4 min 43 s fuera de Touchpoint", "entraste 3 min 17 s después", …] */
export function partes(J, tu = true) {
    const L = [], T = durS; // con letra: "0:10:00" aquí se confunde con una hora
    if (J.fuera >= 1) L.push(`${T(J.fuera)} fuera de Touchpoint`);
    if (J.tarde >= 1) L.push(`${tu ? 'entraste' : 'entró'} ${T(J.tarde)} después`);
    if (J.sinHora) L.push(`${J.sinHora === 1 ? 'una desconexión' : `${J.sinHora} desconexiones`} sin hora de regreso`);
    return L;
}

/** Lo que se pasó de comida y baño, o ''. Va aparte porque no cambia su hora de salida */
export function deMasTxt(J, tu = true) {
    const L = [[J?.comida, 'comida'], [J?.bano, 'baño']].filter(x => x[0] >= 1).map(([s, t]) => `<b>${durS(s)}</b> de ${t}`);
    return L.length ? `${tu ? 'Te pasaste' : 'Se pasó'} ${L.join(' y ')}. Se suma a ${tu ? 'tu' : 'su'} corte aunque ${tu ? 'te quedes' : 'se quede'} más tiempo` : '';
}

/** El renglón chico del asesor: qué le falta y a qué hora lo completa. null = no hay nada que decir. */
export function renglonJornada(J, { enPausa = false, ahora = Date.now() } = {}) {
    if (!J) return null;
    ahora = enPunto(ahora);
    const det = partes(J);
    if (J.cumplio && enPausa && J.extra >= 1) return { tono: 'ok', icono: 'ph-check-circle', t: `Ya cumpliste tus 8 horas y llevas <b>${durS(J.extra)}</b> extra`, det: [] };
    if (J.cumplio) return J.fuera > PERDONA ? { tono: 'ok', icono: 'ph-check-circle', t: 'Ya completaste tus 8 horas', det } : null;
    if (J.seFue || ahora >= J.cierra) return J.falta > PERDONA ? { tono: 'warn', icono: 'ph-hourglass-medium', t: `Te faltaron <b>${durS(J.falta)}</b> para tus 8 horas`, det } : null;
    if (J.noCabe) return { tono: 'warn', icono: 'ph-hourglass-medium', t: `Te van a faltar <b>${durS(J.noCabe)}</b> para tus 8 horas: a las ${hhmm(J.cierra)} es el cierre`, det };
    if (J.debe) return { tono: 'warn', icono: 'ph-hourglass-medium', t: `Para completar tus 8 horas deberías salir a las <b>${hms(J.sale).replace(/^0/, '')}</b>${ahora >= J.salida ? `, en ${durS((J.sale - ahora) / 1000)}` : ''}`, det };
    if (J.cubierto) return { tono: 'ok', icono: 'ph-check-circle', t: 'Completas tus 8 horas a tu salida porque entraste antes', det };
    return null;
}
