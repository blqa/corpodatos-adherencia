// =====================================================================
// PÁGINA DEL ASESOR EN TELÉFONO: Ahora · Mi día · Equipo
// Solo dibuja. Los datos y los cálculos son los mismos de la vista de computadora (llegan en `d`).
// En computadora no se crea nada: iniciar() revisa el ancho y tic() se sale de inmediato.
// =====================================================================
import { hhmm, mmss, morph } from "./panel-vivo.js?v=20261224i";
import { cuentaSemana, diasSemana, durTxt, iso, sePaso } from "./mi-dia.js?v=20261224i";
import { comidasPuestas, datosDia, deMin, fechasRol, horarioDe, isoDe, turnoDe } from "./horarios.js?v=20261224i";
import { SECCIONES_ASESOR, barra, colorBarra, deslizar, esCel, esc, guiaInstalar, iniciales, mq, noInstalar, ofrecerInstalar, pantalla, quieto, vibrar } from "./cel.js?v=20261224i";
import { htmlHorariosCel, htmlLibresCel } from "./cel-horarios.js?v=20261224i";
import { extraTxt, htmlRenglon, renglonJornada } from "./jornada.js?v=20261224i";

const corta = (m) => deMin(m).replace(/^0/, ''), horaC = (ms) => hhmm(ms).replace(/^0/, '');
const diaTxt = (f, o = { weekday: 'short', day: 'numeric' }) => f.toLocaleDateString('es-MX', o).replace(/[.,]/g, '');
const Mayus = (t) => t[0].toUpperCase() + t.slice(1);
const mas = (n, de = new Date()) => { const f = new Date(de); f.setHours(12, 0, 0, 0); f.setDate(f.getDate() + n); return f; };

// ---------- Anillo: un tramo de tiempo, de abajo a la izquierda a abajo a la derecha ----------
const CX = 160, CY = 156, RR = 128, A0 = -135, AB = 270;
const punto = (f, r = RR) => { const g = (A0 + AB * f - 90) * Math.PI / 180; return [CX + r * Math.cos(g), CY + r * Math.sin(g)]; };
const arco = (a, b) => { const [x1, y1] = punto(a), [x2, y2] = punto(b); return `M${x1.toFixed(1)} ${y1.toFixed(1)}A${RR} ${RR} 0 ${AB * (b - a) > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
const TODO = arco(0, 1);
function anillo({ f0 = 0, f = 0, segs = [], plan = null, marcas = [], perilla = true }) {
    f = Math.round(f * 1440) / 1440; // en un turno de 8 h avanza cada 20 s; en una pausa, cada segundo
    const raya = (m) => { const [x1, y1] = punto(m, RR - 20), [x2, y2] = punto(m, RR - 14); return `<path class="cel-marquita" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`; };
    return `<svg viewBox="0 12 320 246" class="cel-svg" aria-hidden="true">
        <defs><pattern id="cel-raya" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" class="cel-raya-1"/><rect width="3.5" height="7" class="cel-raya-2"/></pattern>
        <mask id="cel-hueco" maskUnits="userSpaceOnUse" x="0" y="0" width="320" height="320"><rect width="320" height="320" fill="#fff"/>${segs.map(s => `<path d="${arco(Math.max(0, s.a - .008), Math.min(1, s.b + .008))}" fill="none" stroke="#000" stroke-width="30"/>`).join('')}</mask></defs>
        ${marcas.map(raya).join('')}
        <g mask="url(#cel-hueco)"><path class="cel-riel" d="${TODO}"/>
        ${plan ? `<path class="cel-pl" d="${arco(plan.a, plan.b)}"/>` : ''}
        <path class="cel-va" d="${TODO}" pathLength="1000" stroke-dasharray="${Math.max(0, (f - f0) * 1000).toFixed(1)} 2000" stroke-dashoffset="${(-f0 * 1000).toFixed(1)}" ${f - f0 < .003 ? 'style="opacity:0"' : ''}/></g>
        ${segs.map(s => `<path class="cel-seg" d="${arco(s.a, s.b)}" style="stroke:${s.c}"/>`).join('')}
        <g class="cel-perilla" style="transform:rotate(${(A0 + AB * f).toFixed(2)}deg)${perilla ? '' : ';opacity:0'}"><circle class="cel-halo" cx="${CX}" cy="${CY - RR}" r="17"/><circle cx="${CX}" cy="${CY - RR}" r="11"/></g>
    </svg>`;
}
const grande = (min) => { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return `${h ? `<num-vivo n="${h}"></num-vivo><small>h</small>` : ''}${m || !h ? `<num-vivo n="${m}"></num-vivo><small>min</small>` : ''}`; };

const NOM = { bath: 'Baño', food: 'Comida', quality: 'Calidad' };
const ICO = { entro: 'ph-sign-in', bath: 'ph-toilet', food: 'ph-fork-knife', quality: 'ph-headset', desc: 'ph-plugs', expulsion: 'ph-warning', salida: 'ph-flag-checkered', sinturno: 'ph-prohibit' };
const PANES = ['ahora', 'dia', 'equipo'];

export function crearCelAsesor(d) {
    let raiz = null, nav = null, desde = 0, pane = 'ahora', seg = 0, estado = null, extras = [];
    const $ = (s) => raiz.querySelector(s);

    // ---------- Datos que solo usa el teléfono ----------
    /** Tu comida de una fecha: { ini, fin } en minutos, o null */
    function comidaDe(f) {
        const yo = d.yo(), { gente } = datosDia([yo], f, { limites: d.cfg().limites, nombre: () => '' });
        const m = comidasPuestas(gente, d.comidas(), isoDe(f)).puestas[yo.id];
        return m === undefined ? null : { ini: m, fin: m + gente[0].dur };
    }
    /** La hora a la que casi siempre entras: sirve para avisarte cuando un día te toca otra */
    function entradaUsual() {
        const n = new Map(); for (let i = 0; i < 14; i++) { const t = turnoDe(d.yo(), mas(i)); if (t && !t.libre) n.set(t.ini, (n.get(t.ini) || 0) + 1); }
        return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    }

    // ---------- Qué enseña el anillo ----------
    function modelo() {
        if (!d.cargado() && Date.now() - desde < 7000) return { espera: true, libre: true, e: 'neutro', est: '', num: '<span class="spinner spinner-lg"></span>', sub: '', perilla: false, dicho: 'Cargando' };
        const yo = d.yo(), ses = d.ses(), t = Date.now(), c = d.cuenta(), h = horarioDe(yo, new Date()), entro = ses.primeraConexion || null;
        if (c.activo) {
            const k = c.activo, ini = ses.tiempoInicioEstado || t, fuera = ses.desconectadoEn && !window.ExtEstado.sigueAdentro(yo.id, ses), tu = k === 'food' ? 'comida' : 'baño';
            const msj = fuera ? (ses.motivoDesconexion === 'expulsion' ? `Te desconectamos de Touchpoint por exceder tu tiempo de ${tu}.` : 'Saliste de Touchpoint durante tu pausa.') + ' El tiempo sigue contando hasta que vuelvas a entrar.' : '';
            const base = { k, est: fuera ? 'Fuera de Touchpoint' : NOM[k], icono: `ph-fill ${fuera ? 'ph-sign-out' : ICO[k]}`, msj, ini: [horaC(ini), 'saliste'] };
            if (c.resta === null) return { ...base, e: k, f: 1, perilla: false, num: `<num-vivo s="${c.corre}"></num-vivo>`, sub: 'autorizado por tu supervisor', dicho: `En calidad, ${mmss(c.corre)}` };
            const mal = c.resta <= 0, span = c.vuelve - ini;
            const min = Math.max(1, Math.round(span / 60000)), cada = min <= 20 ? 1 : 5, marcas = []; for (let m = cada; m < min; m += cada) marcas.push(m / min);
            return { ...base, e: mal ? 'danger' : (c.resta <= 120 ? 'warn' : k), f: mal || span <= 0 ? 1 : Math.min(1, (t - ini) / span), marcas,
                num: `${mal ? '<span class="cel-mas">+</span>' : ''}<num-vivo s="${Math.abs(c.resta)}"></num-vivo>`,
                sub: mal ? `debías volver a las <b>${horaC(c.vuelve)}</b>` : `vuelve antes de las <b>${horaC(c.vuelve)}</b>`, fin: [horaC(c.vuelve), 'límite'],
                dicho: mal ? `${NOM[k]}: te pasaste ${mmss(-c.resta)}` : `${NOM[k]}: te quedan ${mmss(c.resta)}, vuelve antes de las ${hhmm(c.vuelve)}` };
        }
        const hay = h?.entrada && h?.salida, puntas = hay ? { ini: [horaC(h.entrada), 'entrada'], fin: [horaC(h.salida), 'salida'] } : {};
        if (h?.descanso && !entro) return { libre: true, e: 'neutro', est: h.txt, icono: 'ph-fill ph-moon-stars', num: '<span class="cel-letras">Hoy no trabajas</span>', sub: 'Descansa', perilla: false, dicho: `${h.txt}. Hoy no trabajas` };
        if (!hay) return entro ? { e: 'ok', est: 'Trabajando', punto: true, f: Math.min(1, (t - entro) / 28800000), num: grande((t - entro) / 60000), sub: `desde las ${horaC(entro)}`, dicho: 'Trabajando' }
            : { e: 'neutro', est: 'Sin conexión hoy', num: '<span class="cel-letras">Todavía nada</span>', sub: 'Aquí verás tu día cuando entres', perilla: false, dicho: 'Todavía no hay actividad hoy' };
        // Si ya pasó su salida y todavía paga excedentes, el anillo se alarga hasta la hora en que queda a mano
        const J = d.jornada(), paga = !!J && !J.seFue && !J.cumplio && t >= h.salida && J.sale > h.salida && t < J.sale, tope = paga ? J.sale : h.salida;
        const x = (ms) => Math.min(1, Math.max(0, (ms - h.entrada) / (tope - h.entrada))), marcas = [];
        for (let m = h.entrada + 3600000; m < tope - 60000; m += 3600000) marcas.push(x(m));
        const com = comidaDe(new Date()), b0 = new Date(h.entrada).setHours(0, 0, 0, 0);
        const plan = com && c.usado.food < 60 && t < b0 + com.fin * 60000 ? { a: x(b0 + com.ini * 60000), b: x(b0 + com.fin * 60000) } : null;
        if (!entro) {
            if (t < h.entrada + (d.cfg().toleranciaEntrada ?? 5) * 60000) return { ...puntas, e: 'neutro', est: 'Tu turno empieza en', num: grande((h.entrada - t) / 60000), sub: `entras a las <b>${horaC(h.entrada)}</b>`, marcas, plan, perilla: false, dicho: `Tu turno empieza a las ${hhmm(h.entrada)}` };
            if (t < h.salida) return { ...puntas, e: 'warn', est: 'No te has conectado', icono: 'ph-fill ph-warning', num: grande((t - h.entrada) / 60000), sub: `tarde · entrabas a las <b>${horaC(h.entrada)}</b>`, marcas, plan, perilla: false, dicho: `No te has conectado. Entrabas a las ${hhmm(h.entrada)}` };
            return { ...puntas, e: 'neutro', est: 'Terminó tu turno', num: '<span class="cel-letras">Sin conexión hoy</span>', sub: '', marcas, perilla: false, dicho: 'Terminó tu turno. No hubo conexión hoy' };
        }
        // Las pausas y desconexiones de hoy, cada una en su lugar del anillo
        const segs = [], dd = d.dia();
        if (dd.hoy && d.listos()) {
            const { pausas } = d.pausas(dd), mete = (a, b, col) => { a = x(a); b = x(b); if (b <= 0 || a >= 1) return; if (b - a < .011) { const m = (a + b) / 2; a = Math.max(0, m - .0055); b = Math.min(1, a + .011); } segs.push({ a, b, c: col }); };
            dd.desc.forEach(e => { if (!e.cat && !e.salida && (e.fin || e.sigue)) mete(e.ini, e.fin || t, 'url(#cel-raya)'); });
            pausas.forEach(p => mete(p.ini, p.fin, `var(--serie-${p.key})`));
        }
        const fin = dd.hoy && dd.desc.find(e => e.salida), masExtra = (s) => `<span class="cel-mas">+</span>${grande(Math.floor(s / 60))}`;
        if (J && !J.seFue && J.cumplio) return { ...puntas, e: 'ok', est: '8 horas cumplidas', icono: 'ph-fill ph-check-circle', f0: x(entro), f: x(t), segs, marcas, plan, perilla: t < h.salida,
            num: J.extra >= 60 ? masExtra(J.extra) : '<span class="cel-letras">¡Ya quedaste!</span>', sub: J.extra >= 60 ? 'de tiempo extra' : '', dicho: `8 horas cumplidas${J.extra >= 60 ? `, llevas ${extraTxt(J.extra)} extra` : ''}` };
        if (paga) return { ...puntas, fin: [horaC(J.sale), 'quedas a mano'], e: 'warn', est: J.exced > 60 ? 'Pagando excedentes' : 'Completando 8 horas', icono: 'ph-fill ph-hourglass-medium', f0: x(entro), f: x(t), segs, marcas, num: grande(Math.ceil((J.sale - t) / 60000)), sub: 'para salir', dicho: `Te faltan ${durTxt((J.sale - t) / 60000)} para completar tus 8 horas` };
        if (t >= h.salida || fin) { const a = J ? J.fin : (fin ? fin.ini : h.salida), hizo = J?.extra >= 60; return { ...puntas, fuera: true, e: 'ok', est: hizo ? '8 horas cumplidas' : 'Terminaste tu turno', icono: 'ph-fill ph-check-circle', f0: x(entro), f: x(a), segs, marcas, perilla: false, num: hizo ? masExtra(J.extra) : '<span class="cel-letras">¡Listo por hoy!</span>', sub: `${hizo ? 'extra · ' : ''}de ${horaC(entro)} a ${horaC(a)}`, dicho: `Terminaste tu turno${hizo ? ` con ${extraTxt(J.extra)} extra` : ''}` }; }
        return { ...puntas, e: 'ok', est: 'Trabajando', punto: true, f0: x(entro), f: x(t), segs, marcas, plan, num: grande(Math.ceil((h.salida - t) / 60000)), sub: 'para salir', dicho: `Trabajando. Sales a las ${hhmm(h.salida)}, en ${durTxt((h.salida - t) / 60000)}` };
    }

    // ---------- Ahora ----------
    function fichas(c, enTurno) {
        const R = enTurno ? d.lugares() : null, esperando = d.esperando();
        return d.prefs().orden.filter(k => k !== 'quality').map(k => {
            const lim = c.lim[k], usado = c.usado[k], resta = lim - usado, mal = resta <= 0, poco = !mal && usado / lim > .85, on = c.activo === k, l = R && R[k];
            let pie = '';
            if (on) pie = `<span class="cel-l" style="--l:var(--${k})"><span class="dot dot-live"></span>En curso</span>`;
            else if (mal) pie = '<span class="cel-l" style="--l:var(--text-3)"><span class="dot"></span>Ya usaste tu tiempo</span>';
            else if (l && l.lleno) pie = `<span class="cel-l" style="--l:var(--warn)"><span class="dot"></span><span>Ocupado${l.libre ? `<small>hasta ${horaC(Date.now() + l.libre * 1000)}</small>` : ''}</span></span>
                <button type="button" class="cel-avisame" data-a="lugar" data-k="${k}" aria-pressed="${esperando.has(k)}" aria-label="${esperando.has(k) ? 'Quitar el aviso' : 'Avísame cuando haya lugar'}"><i class="${esperando.has(k) ? 'ph-fill ph-bell-ringing' : 'ph-bold ph-bell'}"></i></button>`;
            else if (l) pie = '<span class="cel-l" style="--l:var(--ok)"><span class="dot"></span>Hay lugar</span>';
            return `<section class="cel-ficha" style="--k:var(--${k});--ks:var(--${k}-soft)" data-on="${on}" data-t="${mal ? 'mal' : (poco ? 'poco' : '')}">
                <h3><i class="ph-fill ${ICO[k]}"></i>${NOM[k]}</h3>
                <p class="cel-f-num">${mal ? '+' : ''}<num-vivo s="${Math.abs(resta)}"></num-vivo></p><p class="cel-f-txt">${mal ? 'de más' : 'te quedan'} <span class="subtle">de ${Math.round(lim / 60)} min</span></p>
                <span class="cel-f-barra"><i style="width:${Math.min(100, usado / lim * 100).toFixed(1)}%"></i></span>${pie ? `<div class="cel-f-pie">${pie}</div>` : ''}</section>`;
        }).join('');
    }
    function sigue(c) {
        const L = [], t = Date.now(), hoy = new Date(), h = horarioDe(d.yo(), hoy), com = comidaDe(hoy), min = hoy.getHours() * 60 + hoy.getMinutes(), usual = entradaUsual();
        const fila = (icono, k, t1, t2, chip = '') => `<li><span class="cel-ico" style="--k:var(--${k});--ks:var(--${k}-soft)"><i class="ph-fill ${icono}"></i></span><span class="min-w-0 flex-1"><b>${t1}</b><small class="tnum">${t2}</small></span>${chip}</li>`;
        if (com && c.usado.food < 60 && c.activo !== 'food' && h?.salida && t < h.salida && min < com.fin)
            L.push(fila('ph-fork-knife', 'food', min >= com.ini ? 'Ya te toca comer' : 'Tu comida', `${corta(com.ini)} a ${corta(com.fin)}`, min < com.ini ? `<span class="cel-en tnum">en ${durTxt(com.ini - min)}</span>` : ''));
        if (c.activo && h?.salida && t < h.salida) L.push(fila('ph-sign-out', 'ok', 'Tu salida', horaC(h.salida), `<span class="cel-en tnum">en ${durTxt((h.salida - t) / 60000)}</span>`));
        // Mañana; si descansas, también el siguiente día que trabajas
        for (let i = 1, visto = false; i <= 14 && !visto; i++) {
            const f = mas(i), x = turnoDe(d.yo(), f); if (!x) { if (i === 1) break; continue; }
            if (x.libre && i > 1) continue;
            const cf = x.libre ? null : comidaDe(f), dia = i === 1 ? 'Mañana' : diaTxt(f, { weekday: 'long', day: 'numeric' });
            const chip = x.guardia ? '<span class="chip chip-warn">Guardia</span>' : (!x.libre && usual !== null && x.ini !== usual ? '<span class="chip chip-warn">Cambia tu horario</span>' : '');
            L.push(fila(x.libre ? 'ph-moon-stars' : 'ph-calendar-dots', 'brand', Mayus(dia), x.libre ? esc(x.libre) : `${corta(x.ini)} a ${corta(x.fin)}${cf ? ` · comes ${corta(cf.ini)}` : ''}`, chip));
            visto = !x.libre;
        }
        return L.length ? `<section class="cel-caja"><h2 class="cel-h">Lo que sigue</h2><ul class="cel-sigue">${L.join('')}</ul></section>` : '';
    }
    function vistaAhora(m) {
        const c = d.cuenta(), pl = m.plan ? punto((m.plan.a + m.plan.b) / 2, RR - 30) : null;
        const calidad = d.prefs().mostrar.quality && c.usado.quality > 0 && c.activo !== 'quality', jor = renglonJornada(d.jornada(), { enPausa: !!c.activo });
        return `<div class="cel-pila"><div>
            <div class="cel-anillo" role="img" aria-label="${esc(m.dicho)}">${anillo(m)}
                ${pl ? `<i class="ph-fill ph-fork-knife cel-pl-ico" style="left:${(pl[0] / 3.2).toFixed(1)}%;top:${((pl[1] - 12) / 2.46).toFixed(1)}%"></i>` : ''}
                <div class="cel-centro"><p class="cel-est">${m.punto ? '<span class="dot dot-live"></span>' : (m.icono ? `<i class="${m.icono}"></i>` : '')}${esc(m.est)}</p><p class="cel-num">${m.num}</p><p class="cel-sub tnum">${m.sub}</p></div></div>
            <div class="cel-puntas tnum">${[m.ini, m.fin].map(p => `<p>${p ? `<b>${p[0]}</b><span>${p[1]}</span>` : ''}</p>`).join('')}</div></div>
            ${m.espera || !jor ? '' : `<p class="jor jor-${jor.tono} cel-jor">${htmlRenglon(jor)}</p>`}
            ${m.msj ? `<p class="cel-msj"><i class="ph-fill ph-warning-circle"></i>${esc(m.msj)}</p>` : ''}
            ${m.k && pantalla.puede ? `<button type="button" class="cel-pil" data-a="pantalla" aria-pressed="${pantalla.quiere}"><i class="${pantalla.quiere ? 'ph-fill' : 'ph-bold'} ph-sun"></i>${pantalla.quiere ? 'La pantalla no se apaga' : 'Que no se apague la pantalla'}</button>` : ''}
            ${m.libre ? '' : `<div class="cel-fichas">${fichas(c, m.e !== 'neutro' && !m.fuera)}</div>`}
            ${calidad ? `<section class="cel-caja cel-calidad"><span class="cel-ico" style="--k:var(--quality);--ks:var(--quality-soft)"><i class="ph-fill ph-headset"></i></span><b class="flex-1">Calidad</b><span class="tnum">${mmss(c.usado.quality)}</span></section>` : ''}
            ${m.espera ? '' : sigue(c)}
            ${!m.espera && ofrecerInstalar() ? `<section class="cel-caja cel-instala"><span class="cel-ico" style="--k:var(--brand-text);--ks:var(--brand-soft)"><i class="ph-fill ph-device-mobile"></i></span><button type="button" class="min-w-0 flex-1 text-left" data-a="instalar"><b>Ponla en tu inicio</b><small>Se abre como app</small></button><button type="button" class="cel-boton" data-a="no-instalar" aria-label="No mostrar"><i class="ph-bold ph-x"></i></button></section>` : ''}
        </div>`;
    }

    // ---------- Mi día ----------
    function vistaDia() {
        const dd = d.dia(), yo = d.yo(), c = d.cuenta(), hoy = iso(new Date()), dias = diasSemana(), datos = d.datosSemana(), tope = c.lim.bath + c.lim.food;
        const tira = dias.map(f => {
            const k = iso(f), x = datos[k], t = turnoDe(yo, f), total = x ? x.bath + x.food + x.quality : 0;
            const pie = k > hoy ? `<em>${t ? (t.libre ? 'Libre' : `${corta(t.ini).replace(':00', '')}–${corta(t.fin).replace(':00', '')}`) : ''}</em>`
                : (total ? `<span class="cel-d-b">${['bath', 'food', 'quality'].filter(q => x[q] > 0).map(q => `<i class="s-${q}" style="width:${Math.min(100, x[q] / Math.max(tope, total) * 100).toFixed(0)}%"></i>`).join('')}</span>` : `<em>${t?.libre && !x?.entrada ? 'Libre' : ''}</em>`);
            return `<button type="button" class="cel-d" data-a="dia" data-dia="${k}" ${k > hoy ? 'disabled' : ''} aria-pressed="${k === dd.dia}" ${k === hoy ? 'data-hoy' : ''} aria-label="${esc(diaTxt(f, { weekday: 'long', day: 'numeric', month: 'long' }))}${x && sePaso(x, c.lim) ? ', te pasaste' : ''}"><small>${diaTxt(f, { weekday: 'short' }).slice(0, 3)}</small><b>${f.getDate()}</b>${pie}${x && sePaso(x, c.lim) ? '<u></u>' : ''}</button>`;
        }).join('');
        const { tot } = d.pausas(dd), listo = d.listos(), nDesc = dd.desc.filter(e => !e.salida).length, titulo = diaTxt(dd.fecha, { weekday: 'long', day: 'numeric', month: 'long' });
        const dato = (cl, t, v) => `<div><p><span class="dot ${cl}"></span>${t}</p><b class="tnum">${v}</b></div>`, S = cuentaSemana({ dias, datos, ag: yo, lim: c.lim, tol: d.cfg().toleranciaEntrada ?? 5 });
        const sem = (v, de, t) => `<div><b class="tnum">${v}${de ? `<small> de ${de}</small>` : ''}</b><p>${t}</p></div>`;
        return `<div class="cel-pila">
            <div class="cel-tira" data-fijo>${tira}</div>
            <div class="cel-titulo"><h2>${dd.hoy ? 'Hoy' : Mayus(titulo)}</h2>
                <label class="cel-boton" aria-label="Elegir otro día"><i class="ph-bold ph-calendar-blank"></i><input type="date" data-a="fecha" max="${hoy}" value="${dd.dia}"></label></div>
            <section class="cel-caja cel-totales" ${tot.quality ? 'data-cuatro' : ''}>${dato('s-bath', 'Baño', mmss(tot.bath))}${dato('s-food', 'Comida', mmss(tot.food))}${tot.quality ? dato('s-quality', 'Calidad', mmss(tot.quality)) : ''}${dato('cel-raya-p', 'Desconexiones', nDesc)}</section>
            ${listo ? linea(dd) : '<div class="empty"><span class="spinner spinner-lg"></span></div>'}
            <section class="cel-caja"><h2 class="cel-h">Tu semana</h2><div class="cel-sem">${sem(S.bien, S.conDatos, 'días sin pasarte')}${sem(S.conHora ? S.aTiempo : '—', S.conHora, 'entradas a tiempo')}${sem(S.desc, 0, S.desc === 1 ? 'desconexión' : 'desconexiones')}</div></section>
        </div>`;
    }
    function linea(dd) {
        const L = d.eventos(dd).slice().reverse(); if (!L.length) return `<div class="empty"><i class="ph ph-coffee"></i>No hay nada registrado este día.</div>`;
        let html = '', antes = null;
        const tramo = (min, txt, duda) => `<li class="cel-tramo ${duda ? 'cel-duda' : ''}" style="height:${Math.min(50, 12 + Math.sqrt(min) * 4).toFixed(0)}px"><span>${min >= 15 && txt ? `${durTxt(min)} ${txt}` : ''}</span></li>`;
        L.forEach(e => {
            if (antes) { const sinFin = antes.fin === null, desde = Math.max(antes.fin || antes.ini, antes.hasta || 0), g = (e.ini - desde) / 60000; if (g > .5) html += tramo(g, sinFin ? '' : 'trabajando', sinFin); }
            const col = { bath: 'bath', food: 'food', quality: 'quality', desc: 'danger', expulsion: 'danger', sinturno: 'warn', entro: 'ok', salida: 'text-3' }[e.k];
            const horas = e.k === 'entro' || e.k === 'salida' || e.k === 'sinturno' ? '' : (e.viva ? `desde las ${horaC(e.ini)}` : (e.fin ? `${horaC(e.ini)} a ${horaC(e.fin)}` : ''));
            html += `<li class="cel-ev ${e.viva ? 'cel-viva' : ''}" style="--k:var(--${col})"><time class="tnum">${horaC(e.ini)}</time><span class="cel-nodo"><i class="ph-fill ${ICO[e.k]}"></i></span>
                <div class="cel-ev-t"><p><b>${esc(e.k === 'bath' ? 'Baño' : e.tit)}</b>${e.dur && e.dur !== '—' ? `<span class="tnum">${e.dur}</span>` : ''}</p>${horas ? `<small class="tnum">${horas}</small>` : ''}${e.nota ? `<small>${esc(e.nota)}</small>` : ''}</div></li>`;
            antes = { ...e, hasta: Math.max(antes?.hasta || 0, e.fin || e.ini) };
        });
        if (dd.hoy && antes && !antes.viva && antes.k !== 'salida' && d.conectado()) html += tramo((dd.ahora - antes.hasta) / 60000, 'trabajando') + `<li class="cel-ev cel-viva" style="--k:var(--ok)"><time class="tnum">${horaC(dd.ahora)}</time><span class="cel-nodo"><i class="ph-fill ph-headset"></i></span><div class="cel-ev-t"><p><b>Trabajando</b></p><small>ahora</small></div></li>`;
        return `<ol class="cel-linea">${html}</ol>`;
    }

    // ---------- Equipo ----------
    function vistaEquipo() {
        const cab = `<div class="segmented cel-seg" data-a="seg">${['Hoy', 'Mañana', 'Mi rol'].map((t, i) => `<button type="button" data-i="${i}" class="${i === seg ? 'active' : ''}">${t}</button>`).join('')}</div>`;
        if (seg === 2) return `<div class="cel-pila">${cab}${miRol()}</div>`;
        if (!d.equipo().length) return `<div class="cel-pila">${cab}<div class="empty"><span class="spinner spinner-lg"></span></div></div>`;
        const f = mas(seg), { gente, libres } = datosDia(d.equipo(), f, { limites: d.cfg().limites, nombre: (o) => o.nombre }), plan = comidasPuestas(gente, d.comidas(), isoDe(f)).puestas;
        const yo = gente.find(g => g.id === d.yo().id), libre = libres.find(l => l.id === d.yo().id), dia = seg ? 'Mañana' : 'Hoy';
        const mio = yo ? `<section class="cel-mio"><p>${dia} trabajas</p><b class="tnum">${corta(yo.ini)} a ${corta(yo.fin)}</b><span class="tnum">${plan[yo.id] !== undefined ? `<i class="ph-fill ph-fork-knife"></i>Comes de ${corta(plan[yo.id])} a ${corta(plan[yo.id] + yo.dur)}` : 'Tu comida todavía no tiene hora'}</span>${yo.guardia ? '<em>Guardia</em>' : ''}</section>`
            : (libre ? `<section class="cel-mio cel-mio-libre"><p>${dia}</p><b>${esc(libre.txt)}</b></section>` : '');
        return `<div class="cel-pila">${cab}${mio}${gente.length ? htmlHorariosCel({ gente, plan, yo: d.yo().id, hoy: !seg }) : '<p class="empty">Todavía no hay horarios para este día.</p>'}${htmlLibresCel(libres)}</div>`;
    }
    function miRol() {
        const hoy = isoDe(new Date()); let F = fechasRol().filter(k => k >= hoy); if (!F.length) F = Array.from({ length: 14 }, (_, i) => isoDe(mas(i)));
        const usual = entradaUsual(); let mes = null;
        const filas = F.map(k => {
            const f = new Date(k + 'T12:00:00'), x = turnoDe(d.yo(), f); if (!x) return '';
            const com = x.libre ? null : comidaDe(f), m = f.toLocaleDateString('es-MX', { month: 'long' }), sep = mes !== null && m !== mes ? `<h3 class="cel-grupo"><b>${Mayus(m)}</b></h3>` : ''; mes = m;
            const chip = x.guardia ? '<span class="chip chip-warn">Guardia</span>' : (!x.libre && usual !== null && x.ini !== usual ? '<span class="chip chip-warn">Cambia</span>' : '');
            return `${sep}<div class="cel-r ${k === hoy ? 'cel-r-hoy' : ''} ${x.libre ? 'cel-r-libre' : ''} ${f.getDay() === 1 ? 'cel-r-lunes' : ''}"><span class="cel-r-f"><small>${k === hoy ? 'hoy' : diaTxt(f, { weekday: 'short' }).slice(0, 3)}</small><b class="tnum">${f.getDate()}</b></span><span class="min-w-0 flex-1 tnum"><b>${x.libre ? esc(x.libre) : `${corta(x.ini)} a ${corta(x.fin)}`}</b>${com ? `<small>Comes ${corta(com.ini)} a ${corta(com.fin)}</small>` : ''}</span>${chip}</div>`;
        }).join('');
        return filas ? `<section class="cel-caja cel-rol">${filas}</section>` : '<p class="empty">Todavía no hay rol para los próximos días.</p>';
    }

    // ---------- Armado ----------
    function pintar() {
        if (!raiz || raiz.hidden || !d.yo()) return;
        const m = modelo(), c = d.cuenta(), ext = d.ext();
        // Cabecera
        const nom = d.nombre(d.yo()), sub = ext.nivel === 'none' ? Mayus(diaTxt(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })) : ext.txt, tono = { ok: 'ok', warn: 'warn', bad: 'danger', none: '' }[ext.nivel];
        morph($('.cel-yo'), `<button type="button" class="cel-yo" data-a="ajustes"><span class="avatar">${esc(iniciales(nom))}</span><span class="min-w-0"><b>${esc(nom)}</b><small ${tono ? `style="color:var(--${tono})"` : ''}>${tono ? `<span class="dot ${tono === 'ok' ? 'dot-live' : ''}"></span>` : ''}${esc(sub)}</small></span></button>`);
        const bz = $('[data-a="avisos"]'), on = d.avisos.on; if (bz.getAttribute('aria-pressed') !== String(on)) { bz.setAttribute('aria-pressed', on); bz.firstElementChild.className = on ? 'ph-fill ph-bell-ringing' : 'ph-bold ph-bell-slash'; }
        // Color de fondo según el estado, y la cuenta en la barra aunque estés en otra sección
        if (raiz.dataset.e !== m.e) raiz.dataset.e = m.e;
        colorBarra(m.e === 'neutro' ? '--text-3' : '--' + m.e, pane === 'ahora' ? .23 : .1);
        nav.texto('ahora', c.activo ? (c.resta === null ? mmss(c.corre) : `${c.resta <= 0 ? '+' : ''}${mmss(Math.abs(c.resta))}`) : 'Ahora', c.activo ? m.e : '');
        if (c.activo && pantalla.quiere) pantalla.pedir(); else pantalla.soltar();
        const cont = $(`[data-p="${pane}"]`); if (!cont.firstElementChild) cont.innerHTML = '<div></div>';
        morph(cont.firstElementChild, pane === 'ahora' ? vistaAhora(m) : (pane === 'dia' ? vistaDia() : vistaEquipo()));
        // Al cambiar de estado, el anillo da un golpecito
        const nuevo = m.k || 'no'; if (estado !== null && estado !== nuevo && pane === 'ahora' && !quieto()) $('.cel-centro')?.animate([{ transform: 'translate(-50%,-50%) scale(.8)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.34,1.4,.5,1)' }); estado = nuevo;
    }
    function ir(p, sinGesto) {
        if (!PANES.includes(p)) return;
        const lado = Math.sign(PANES.indexOf(p) - PANES.indexOf(pane)), cambia = p !== pane; pane = p;
        if (p !== 'dia') d.irAHoy(); if (p === 'dia') d.cargarSemana(); if (p === 'equipo') d.cargarEquipo().then(pintar);
        raiz.querySelectorAll('.cel-pane').forEach(s => { s.hidden = s.dataset.p !== p; }); nav.poner(p); raiz.dataset.p = p;
        history.replaceState(null, '', p === 'ahora' ? location.pathname + location.search : '#' + p);
        pintar();
        if (cambia) { scrollTo(0, 0); if (!sinGesto && !quieto()) $(`[data-p="${p}"]`).animate([{ opacity: 0, transform: `translateX(${lado * 26}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }); }
    }
    const HACER = {
        ajustes: () => window.abrirPersonalizar(),
        avisos: () => { window.cambiarAvisos(); pintar(); },
        lugar: (b) => { window.avisarLugar(b.dataset.k); pintar(); },
        pantalla: () => { pantalla.cambiar(); pintar(); },
        dia: (b) => { d.irA(b.dataset.dia); pintar(); },
        instalar: () => guiaInstalar(),
        'no-instalar': () => { noInstalar(); pintar(); }
    };
    function armar() {
        desde = Date.now(); raiz = document.createElement('div'); raiz.id = 'cel';
        raiz.innerHTML = `<div class="cel-fondo" aria-hidden="true"></div><header class="cel-cab"><button type="button" class="cel-yo"></button>
            <button type="button" class="cel-boton" data-a="avisos" aria-label="Avisos con sonido"><i class="ph-bold ph-bell-slash"></i></button><button type="button" class="cel-boton" data-a="ajustes" aria-label="Ajustes"><i class="ph-bold ph-sliders-horizontal"></i></button></header>
            ${PANES.map(p => `<main class="cel-pane" data-p="${p}" hidden></main>`).join('')}`;
        document.getElementById('dashboard-view').append(raiz);
        nav = barra({ items: SECCIONES_ASESOR, activo: 'ahora', alTocar: (id) => { if (!PANES.includes(id)) return false; if (id === pane) scrollTo({ top: 0, behavior: quieto() ? 'auto' : 'smooth' }); ir(id); return true; } });
        raiz.addEventListener('click', (e) => {
            const s = e.target.closest('[data-a="seg"] button'); if (s) { vibrar(); seg = +s.dataset.i; pintar(); return; }
            const b = e.target.closest('button[data-a]'); if (b && HACER[b.dataset.a]) { vibrar(); HACER[b.dataset.a](b); }
        });
        raiz.addEventListener('change', (e) => { if (e.target.dataset.a === 'fecha' && e.target.value) { d.irA(e.target.value); pintar(); } });
        deslizar(raiz, (l) => { const i = PANES.indexOf(pane) + l; if (PANES[i]) { vibrar(); ir(PANES[i]); } else if (l > 0) location.href = 'documento.html'; });
        // Al primer toque se despierta el sonido: los teléfonos no lo dejan sonar solo
        addEventListener('pointerdown', () => { if (d.avisos.on) d.avisos.despertar(); }, { once: true });
        addEventListener('hashchange', () => ir(location.hash.slice(1) || 'ahora'));
        // Ajustes que solo hacen falta aquí
        const lista = document.querySelector('#pers-panel .overflow-y-auto'), fila = document.createElement('div');
        fila.className = 'pref-row flex flex-col gap-2.5';
        fila.innerHTML = `<button type="button" class="btn btn-secondary btn-lg w-full" data-x="inicio"><i class="ph-bold ph-device-mobile"></i> Ponla en tu inicio</button><button type="button" class="btn btn-danger btn-lg w-full" data-x="salir"><i class="ph-bold ph-sign-out"></i> Cerrar sesión</button>`;
        fila.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'salir') window.cerrarSesion(); else { window.cerrarPersonalizar(); setTimeout(guiaInstalar, 260); } });
        lista.append(fila); extras = [fila];
        document.documentElement.classList.add('cel-listo');
        ir(PANES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'ahora', true);
        if (!quieto()) raiz.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    function acomodar() {
        const cel = esCel(); if (cel && !raiz) armar(); if (!raiz) return;
        raiz.hidden = !cel; nav.ver(cel); extras.forEach(e => { e.style.display = cel ? '' : 'none'; }); document.documentElement.classList.toggle('cel-listo', cel); if (!cel) pantalla.soltar(); pintar();
    }
    let ya = false;
    return {
        iniciar() { if (ya) return; ya = true; acomodar(); mq.addEventListener('change', acomodar); },
        tic: pintar
    };
}
