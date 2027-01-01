// =====================================================================
// QUÉ ESTÁ PASANDO AHORA con el asesor, en datos, y las piezas de texto que se repiten.
// Lo usan la página en computadora (pc-asesor.js) y en teléfono (cel-asesor.js), para que las dos digan lo mismo.
// `d` son los datos que arma index.html.
// =====================================================================
import { durS, enPunto, hhmm, hms, pad } from "./panel-vivo.js?v=20270101ex";
import { comidasPuestas, datosDia, horarioDe, isoDe, turnoDe } from "./horarios.js?v=20261231t";
import { deMasTxt, partes, renglonJornada } from "./jornada.js?v=20270101ex";
import { deMin } from "./horarios.js?v=20261231t";
import { esc } from "./cel.js?v=20261231t";

const MIN = 60000;
export const NOM = { bath: 'Baño', food: 'Comida', quality: 'Calidad' };
export const ICO = { entro: 'ph-sign-in', bath: 'ph-toilet', food: 'ph-fork-knife', quality: 'ph-headset', desc: 'ph-plugs', expulsion: 'ph-warning', salida: 'ph-flag-checkered', sinturno: 'ph-prohibit', ajuste: 'ph-clock-clockwise' };
/** 7:00 en vez de 07:00: solo para lo que viene del horario */
export const horaC = (ms) => hhmm(ms).replace(/^0/, '');
/** 7:00:04: para todo lo que pasó o se calcula de lo que pasó */
export const horaS = (ms) => hms(ms).replace(/^0/, '');
export const mas = (n, de = new Date()) => { const f = new Date(de); f.setHours(12, 0, 0, 0); f.setDate(f.getDate() + n); return f; };

/** Tu comida de una fecha: { ini, fin } en minutos, o null */
export function comidaDe(d, f) {
    const yo = d.yo(), { gente } = datosDia([yo], f, { limites: d.cfg().limites, nombre: () => '' });
    const m = comidasPuestas(gente, d.comidas(), isoDe(f)).puestas[yo.id];
    return m === undefined ? null : { ini: m, fin: m + gente[0].dur };
}
/** La hora a la que casi siempre entras: sirve para avisarte cuando un día te toca otra */
export function entradaUsual(d) {
    const n = new Map(); for (let i = 0; i < 14; i++) { const t = turnoDe(d.yo(), mas(i)); if (t && !t.libre) n.set(t.ini, (n.get(t.ini) || 0) + 1); }
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/** En su descanso: cuándo vuelve a trabajar */
function regresa(d) {
    for (let i = 1; i <= 14; i++) { const f = mas(i), t = turnoDe(d.yo(), f); if (t && !t.libre) return `vuelves ${i === 1 ? 'mañana' : `el ${f.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric' }).replace(',', '')}`} a las <b>${deMin(t.ini).replace(/^0/, '')}</b>`; }
    return 'Descansa';
}

/**
 * Lo que devuelve:
 *   e: color ('ok', 'bath', 'food', 'quality', 'warn', 'danger' o 'neutro') · est: título corto · icono o punto (puntito vivo) · dicho: todo en una frase
 *   num: { t: 'dur', seg } horas, minutos y segundos con letra · { t: 'cron', seg, mas } cronómetro · { t: 'extra', seg } · { t: 'txt', txt } · { t: 'espera' }
 *   sub: lo que va bajo el número (trae <b> en las horas) · ini y fin: [hora, texto] de los dos extremos
 *   turno: { a, b, desde, hasta, plan, tramos } el día en milisegundos, para dibujarlo (no viene si está en una pausa)
 *   pausa: { ini, vuelve, span, mal } si está en una
 *   libre: hoy no trabaja · fuera: ya se fue · msj: aviso de que está fuera de Touchpoint
 */
export function ahoraDe(d, desde) {
    if (!d.cargado() && Date.now() - desde < 7000) return { espera: true, libre: true, e: 'neutro', est: '', num: { t: 'espera' }, sub: '', dicho: 'Cargando' };
    const yo = d.yo(), ses = d.ses(), t = enPunto(Date.now()), c = d.cuenta(), h = horarioDe(yo, new Date()), entro = ses.primeraConexion ? enPunto(ses.primeraConexion) : null;
    const hay = !!(h?.entrada && h?.salida), base0 = new Date(t).setHours(0, 0, 0, 0), com = comidaDe(d, new Date());

    // Las pausas y desconexiones de hoy, cada una en su lugar
    const tramos = () => {
        const L = [], dd = d.hoy(); if (!dd) return L;
        dd.desc.forEach(e => { if (!e.cat && !e.salida && (e.fin || e.sigue)) L.push({ a: e.ini, b: e.fin || t, k: 'fuera', seg: e.seg }); });
        d.pausas(dd).pausas.forEach(p => L.push({ a: p.ini, b: p.fin, k: p.key, seg: p.seg, viva: !!p.enCurso }));
        return L;
    };
    const plan = hay && com && c.usado.food < 60 && c.activo !== 'food' && t < base0 + com.fin * MIN ? { a: base0 + com.ini * MIN, b: base0 + com.fin * MIN } : null;
    const turno = (o = {}) => ({ a: hay ? h.entrada : entro, b: hay ? h.salida : entro + 480 * MIN, desde: entro, hasta: entro ? t : null, plan, tramos: entro ? tramos() : [], ...o });

    if (c.activo) {
        const k = c.activo, ini = ses.tiempoInicioEstado || t, fuera = ses.desconectadoEn && !window.ExtEstado.sigueAdentro(yo.id, ses), tu = k === 'food' ? 'comida' : 'baño';
        const msj = fuera ? (ses.motivoDesconexion === 'expulsion' ? `Te desconectamos de Touchpoint por exceder tu tiempo de ${tu}.` : 'Saliste de Touchpoint durante tu pausa.') + ' El tiempo sigue contando hasta que vuelvas a entrar.' : '';
        const base = { k, est: fuera ? 'Fuera de Touchpoint' : NOM[k], icono: `ph-fill ${fuera ? 'ph-sign-out' : ICO[k]}`, msj, ini: [horaS(ini), 'saliste'] };
        if (c.resta === null) return { ...base, e: k, num: { t: 'cron', seg: c.corre }, sub: 'autorizado por tu supervisor', dicho: `En calidad, ${durS(c.corre)}`, pausa: { ini, vuelve: null, span: null } };
        const mal = c.resta <= 0;
        return { ...base, e: mal ? 'danger' : (c.resta <= 120 ? 'warn' : k), pausa: { ini, vuelve: c.vuelve, span: c.vuelve - ini, mal },
            num: { t: 'cron', seg: Math.abs(c.resta), mas: mal }, sub: `${mal ? 'debías volver a las' : 'vuelve antes de las'} <b>${horaS(c.vuelve)}</b>`, fin: [horaS(c.vuelve), 'límite'],
            dicho: mal ? `${NOM[k]}: te pasaste ${durS(-c.resta)}` : `${NOM[k]}: te quedan ${durS(c.resta)}, vuelve antes de las ${horaS(c.vuelve)}` };
    }
    const puntas = hay ? { ini: [horaC(h.entrada), 'entrada'], fin: [horaC(h.salida), 'salida'] } : {};
    if (h?.descanso && !entro) return { libre: true, e: 'neutro', est: h.txt, icono: 'ph-fill ph-moon-stars', num: { t: 'txt', txt: 'Hoy no trabajas' }, sub: regresa(d), dicho: `${h.txt}. Hoy no trabajas` };
    if (!hay) return entro ? { e: 'ok', est: 'Trabajando', punto: true, num: { t: 'dur', seg: (t - entro) / 1000 }, sub: `desde las ${horaS(entro)}`, turno: turno(), dicho: 'Trabajando', sinTurno: true }
        : { e: 'neutro', est: 'Sin conexión hoy', num: { t: 'txt', txt: 'Todavía nada' }, sub: 'Aquí verás tu día cuando entres', dicho: 'Todavía no hay actividad hoy' };
    if (!entro) {
        if (t < h.entrada + (d.cfg().toleranciaEntrada ?? 5) * MIN) return { ...puntas, e: 'neutro', est: 'Tu turno empieza en', num: { t: 'dur', seg: (h.entrada - t) / 1000 }, sub: `entras a las <b>${horaC(h.entrada)}</b>`, turno: turno(), dicho: `Tu turno empieza a las ${hhmm(h.entrada)}` };
        if (t < h.salida) return { ...puntas, e: 'warn', est: 'No te has conectado', icono: 'ph-fill ph-warning', num: { t: 'dur', seg: (t - h.entrada) / 1000 }, sub: `tarde, entrabas a las <b>${horaC(h.entrada)}</b>`, tarde: true, turno: turno(), dicho: `No te has conectado. Entrabas a las ${hhmm(h.entrada)}` };
        return { ...puntas, e: 'neutro', est: 'Terminó tu turno', num: { t: 'txt', txt: 'Sin conexión hoy' }, sub: '', turno: turno({ plan: null }), dicho: 'Terminó tu turno. No hubo conexión hoy' };
    }
    const J = d.jornada(), fin = d.hoy()?.desc.find(e => e.salida);
    // Si ya pasó su salida y no junta sus 8 horas, el día se alarga hasta la hora en que las completa
    const paga = !!J && !J.seFue && !J.cumplio && t >= h.salida && J.sale > h.salida && t < J.sale;
    if (J && !J.seFue && J.cumplio) return { ...puntas, e: 'ok', est: '8 horas cumplidas', icono: 'ph-fill ph-check-circle', cumplio: true, turno: turno(),
        num: J.extra >= 1 ? { t: 'extra', seg: J.extra } : { t: 'txt', txt: '¡Ya quedaste!' }, sub: J.extra >= 1 ? 'de tiempo extra' : '', dicho: `8 horas cumplidas${J.extra >= 1 ? `, llevas ${durS(J.extra)} extra` : ''}` };
    if (paga) return { ...puntas, fin: [horaS(J.sale), 'completas 8 horas'], e: 'warn', est: 'Completando 8 horas', icono: 'ph-fill ph-hourglass-medium', paga: true, turno: turno({ b: J.sale, plan: null }),
        num: { t: 'dur', seg: (enPunto(J.sale) - t) / 1000 }, sub: 'para salir', dicho: `Te faltan ${durS((enPunto(J.sale) - t) / 1000)} para completar tus 8 horas` };
    if (t >= h.salida || fin) {
        const a = J ? J.fin : (fin ? fin.ini : h.salida), hizo = J?.extra >= 1;
        return { ...puntas, fuera: true, e: 'ok', est: hizo ? '8 horas cumplidas' : 'Terminaste tu turno', icono: 'ph-fill ph-check-circle', turno: turno({ hasta: a, plan: null }),
            num: hizo ? { t: 'extra', seg: J.extra } : { t: 'txt', txt: '¡Listo por hoy!' }, sub: `${hizo ? 'extra, ' : ''}de ${horaS(entro)} a ${horaS(a)}`, dicho: `Terminaste tu turno${hizo ? ` con ${durS(J.extra)} extra` : ''}` };
    }
    return { ...puntas, e: 'ok', est: 'Trabajando', punto: true, turno: turno(), num: { t: 'dur', seg: (h.salida - t) / 1000 }, sub: 'para salir', dicho: `Trabajando. Sales a las ${hhmm(h.salida)}, en ${durS((h.salida - t) / 1000)}` };
}

/** Tu día para dibujarlo en rayitas (regla.js en computadora, la rueda en el teléfono). m: lo que devuelve ahoraDe(), con turno */
export function diaRegla(d, m) {
    const T = m.turno, J = d.jornada(), t = Date.now(), h = horarioDe(d.yo(), new Date()), sale = h?.salida || null, debe = !!J && !J.cumplio && !J.seFue && sale && J.sale > sale + MIN, extra = J?.cumplio && J.extra >= 1 ? [J.completa, J.fin] : null;
    const a = Math.min(T.a, T.desde || T.a), b = Math.max(T.b, debe ? J.sale : 0, m.fuera ? T.hasta : 0, T.desde && !m.fuera && !m.libre ? Math.min(t, T.a + 16 * 3600000) : 0), marcas = [];
    if (T.desde) marcas.push({ en: T.desde, t: horaS(T.desde), s: 'entraste', peso: 2 }); if (!T.desde || T.desde - T.a > 25 * MIN) marcas.push({ en: T.a, t: horaC(T.a), s: 'entrada', peso: 1 });
    if (sale) marcas.push({ en: sale, t: horaC(sale), s: 'salida', peso: 3 });
    if (debe) marcas.push({ en: J.sale, t: (J.noCabe ? horaC : horaS)(J.sale), s: J.noCabe ? 'cierre' : 'completas 8 horas', tono: 'debe', peso: 4 });
    if (m.fuera && (!sale || Math.abs(T.hasta - sale) > 20 * MIN)) marcas.push({ en: T.hasta, t: horaS(T.hasta), s: 'saliste', peso: 2 });
    return { a, b, desde: T.desde, hasta: T.hasta, ahora: t >= a && t <= b ? t : null, vivo: m.punto || m.cumplio || m.paga, tramos: T.tramos.map(x => ({ ...x, icono: x.k === 'fuera' ? 'ph-plugs' : ICO[x.k] })), plan: T.plan, debe: debe ? [sale, J.sale] : null, extra, marcas };
}
/** Lo de la extensión solo importa mientras debe estar conectado: ni en su descanso, ni antes de entrar, ni cuando ya se fue */
export const tocaExt = (m) => !m.espera && !m.libre && !m.fuera && !(m.turno && !m.turno.desde && !m.tarde);

// ---------- Números y textos ----------
const n = (v, dos) => `<num-vivo n="${v}"${dos ? ' d="2"' : ''}></num-vivo>`;
/**
 * Un tiempo con letra: 7 h 05 min 09 s. Con dos puntos aquí se confunde con una hora.
 * Después de la primera cifra van siempre dos, para que no se mueva al correr. rueda = false: los números cambian sin girar (gasta menos)
 */
export const segHtml = (s, rueda = true) => {
    s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    const q = (v, u, dos) => `${rueda ? n(v, dos) : `<span>${dos ? pad(v) : v}</span>`}<small>${u}</small>`;
    return `${h ? q(h, 'h') : ''}${h || m ? q(m, 'min', h > 0) : ''}${q(s % 60, 's', h || m)}`;
};
/** La tirita de rayitas de un reloj: una por minuto; si son muchos minutos, cada una vale un poco más para que quepan */
export function tirita(lim, usado) {
    const M = lim / 60, mas = Math.max(0, usado - lim) / 60, g = M + mas <= 32 ? 1 : (M + mas <= 66 ? 1.5 : 3), m = Math.round(M / g);
    return `--m:${m};--u:${usado <= 0 ? 0 : (usado >= lim ? m : Math.min(m - 1, Math.max(1, Math.ceil(usado / 60 / g - .02))))};--x:${mas ? Math.max(1, Math.ceil(mas / g)) : 0}`;
}
/** Lo que le falta y a qué hora lo completa, en chico, y aparte lo que se pasó de comida y baño. Cada parte con la rayita de su color. */
export function htmlDebe(d, m) {
    const J = d.jornada(), r = m.espera ? null : renglonJornada(J, { enPausa: !!m.k }), mas = m.espera ? '' : deMasTxt(J); if (!r && !mas && !m.msj) return '';
    const de = (t) => /Touchpoint|regreso/.test(t) ? 'fuera' : 'v';
    return `${m.msj ? `<p class="debe-msj"><i class="ph-fill ph-warning-circle"></i>${esc(m.msj)}</p>` : ''}${r ? `<p class="debe-t debe-${r.tono}"><i class="ph-fill ${r.icono}"></i><span>${r.t}</span></p>${r.det.length ? `<ul class="debe-l">${partes(J).map(t => `<li><i class="rg-k rg-k-${de(t)}"></i>${esc(t)}</li>`).join('')}</ul>` : ''}` : ''}${mas ? `<p class="debe-t debe-mas"><i class="ph-fill ph-plus-circle"></i><span>${mas}</span></p>` : ''}`;
}
