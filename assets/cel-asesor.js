// =====================================================================
// PÁGINA DEL ASESOR EN TELÉFONO: Ahora · Mi día · Equipo
// Solo dibuja. Los datos y los cálculos son los mismos de la vista de computadora (llegan en `d`).
// En computadora no se crea nada: iniciar() revisa el ancho y tic() se sale de inmediato.
// =====================================================================
import { crono, durS, enPunto, morph } from "./panel-vivo.js?v=20270101seg";
import { cuentaSemana, diasSemana, iso, sePaso } from "./mi-dia.js?v=20270101seg";
import { comidasPuestas, datosDia, deMin, fechasRol, horarioDe, isoDe, turnoDe } from "./horarios.js?v=20261231t";
import { SECCIONES_ASESOR, barra, colorBarra, deslizar, esCel, esc, guiaInstalar, iniciales, mq, noInstalar, ofrecerInstalar, pantalla, quieto, vibrar } from "./cel.js?v=20261231t";
import { htmlHorariosCel, htmlLibresCel } from "./cel-horarios.js?v=20261231t";
import { ICO, NOM, ahoraDe, comidaDe as comidaEn, diaRegla, entradaUsual as usualDe, horaC, horaS, htmlDebe, mas, segHtml, tirita, tocaExt } from "./ahora.js?v=20270101seg";
import { clasesDia } from "./regla.js?v=20270101seg";

const corta = (m) => deMin(m).replace(/^0/, '');
const diaTxt = (f, o = { weekday: 'short', day: 'numeric' }) => f.toLocaleDateString('es-MX', o).replace(/[.,]/g, '');
const Mayus = (t) => t[0].toUpperCase() + t.slice(1);

// ---------- La rueda: la regla del turno, doblada. Va de abajo a la izquierda a abajo a la derecha ----------
const CX = 160, CY = 156, R0 = 113, A0 = -135, AB = 270;
const LARGO = { v: 6, fuera: 6, bath: 10, food: 10, quality: 10, plan: 10 }, CLASES = ['s', 'v', 'd', 'fin', 'plan', 'w', 'x', 'va', 'mal', 'bath', 'food', 'quality', 'fuera'];
const lugar = (f, r) => { const g = (A0 + AB * f - 90) * Math.PI / 180; return [CX + r * Math.cos(g), CY + r * Math.sin(g)]; };
const xy = (f, r) => lugar(f, r).map(v => v.toFixed(1)).join(' ');
/** cls: una clase por rayita (las de regla.js) · ya: por dónde va, de 0 a 1 · ev: [{ f, k, icono }] */
function rueda({ cls, ya = null, ev = [] }) {
    const n = cls.length, G = {};
    cls.forEach((c, i) => { const [k, alto] = c.split(' '), f = (i + .5) / n; (G[k] = G[k] || []).push(`M${xy(f, R0)}L${xy(f, R0 + (LARGO[k] || 23) + (LARGO[k] ? 0 : (alto === 'h' ? 9 : (alto === 'm' ? 4 : 0))))}`); });
    return `<svg viewBox="0 10 320 248" class="cel-svg" aria-hidden="true" style="--g:${(AB / 360 * 2 * Math.PI * R0 / n * .58).toFixed(2)}px">${CLASES.map(k => `<path class="rd-${k}" d="${(G[k] || []).join('')}"/>`).join('')}
        <g class="cel-ya" style="transform:rotate(${(A0 + AB * (ya ?? 0)).toFixed(2)}deg)${ya === null ? ';opacity:0' : ''}"><path d="M${CX} ${CY - R0 + 1}V${CY - R0 - 36}"/></g></svg>
        ${ev.map(e => { const [x, y] = lugar(e.f, R0 + (e.k === 'fuera' ? 17 : 23)); return `<i class="ph-fill ${e.icono} cel-ic cel-ic-${e.k}" style="left:${(x / 3.2).toFixed(1)}%;top:${((y - 10) / 2.48).toFixed(1)}%"></i>`; }).join('')}`;
}
const numero = (x) => x.t === 'espera' ? '<span class="spinner spinner-lg"></span>' : (x.t === 'txt' ? `<span class="cel-letras">${esc(x.txt)}</span>`
    : `${x.mas || x.t === 'extra' ? '<span class="cel-mas">+</span>' : ''}${x.t === 'cron' ? `<num-vivo s="${x.seg}"></num-vivo>` : segHtml(x.seg)}`);
/** Qué tan grande cabe el número dentro de la rueda: entre más cifras, más chico */
const ancho = (x) => { const h = x.seg >= 36000 ? 2 : (x.seg >= 3600 ? 1 : 0), mas = x.mas || x.t === 'extra'; return x.t === 'cron' ? (mas || h > 1 ? 'cel-num-2' : 'cel-num-c') : (h ? (mas || h > 1 ? 'cel-num-3' : 'cel-num-2') : (mas ? 'cel-num-2' : '')); };

const PANES = ['ahora', 'dia', 'equipo'];

export function crearCelAsesor(d) {
    let raiz = null, nav = null, desde = 0, pane = 'ahora', seg = 0, estado = null, extras = [], barre = 0, verPanel = () => {};
    const $ = (s) => raiz.querySelector(s);

    const comidaDe = (f) => comidaEn(d, f), entradaUsual = () => usualDe(d);

    // ---------- Qué enseña la rueda ----------
    /** Devuelve lo que pide rueda() y las dos puntas: [hora, texto] */
    function rayas(m) {
        const t = Date.now();
        if (m.pausa) {
            // Tu pausa: cada rayita son unos segundos. Sin límite (calidad) se va alargando de 5 en 5 minutos
            const { ini, span, mal } = m.pausa, va = (t - ini) / 1000, seg = span === null ? Math.max(600, Math.ceil((va + 60) / 300) * 300) : Math.max(60, Math.round(span / 1000));
            const paso = [1, 2, 5, 10, 15, 20, 30, 60, 120].find(p => seg / p <= 108) || 300, n = Math.max(12, Math.round(seg / paso)), dt = seg / n, cae = (s, q) => Math.floor((s + dt - .001) / q) > Math.floor((s - .001) / q);
            return { ya: mal || span <= 0 && span !== null ? null : Math.min(1, va / seg), puntas: [m.ini, m.fin], cls: Array.from({ length: n }, (_, i) => { const s = i * dt; return (mal ? 'mal' : (s < va ? 'va' : (span !== null && s >= seg - 120 ? 'fin' : 's'))) + (cae(s, 300) ? ' h' : (paso <= 12 && cae(s, 60) ? ' m' : '')); }) };
        }
        if (!m.turno) return { cls: Array(96).fill('s'), puntas: [null, null] };
        // Tu día: cada rayita son 5 minutos (6 si el día se alarga)
        const o = diaRegla(d, m), x = (ms) => (ms - o.a) / (o.b - o.a), min = (o.b - o.a) / 60000, n = Math.min(120, Math.max(60, Math.round(min / (min > 510 ? 6 : 5))));
        const ev = [...o.tramos, ...(o.plan ? [{ ...o.plan, k: 'plan', icono: ICO.food }] : [])].map(T => ({ ...T, a: Math.max(o.a, T.a), b: Math.min(o.b, T.b) })).filter(T => x(T.b) - x(T.a) > .021).map(T => ({ f: (x(T.a) + x(T.b)) / 2, k: T.k, icono: T.icono }));
        const M = o.marcas.sort((a, b) => a.en - b.en).map(q => [q.t, q.s]), alFinal = o.ahora !== null && o.b - o.ahora < 60000; // en tiempo extra, el final es ahora
        return { cls: clasesDia(o, n), ya: o.ahora !== null && !m.fuera && o.desde && !alFinal ? x(o.ahora) : null, ev, puntas: [M[0], alFinal ? [horaS(o.ahora), 'ahora'] : (M.length > 1 ? M[M.length - 1] : null)] };
    }

    // ---------- Ahora ----------
    function fichas(c, enTurno) {
        const R = enTurno ? d.lugares() : null, esperando = d.esperando();
        return d.prefs().orden.filter(k => k !== 'quality').map(k => {
            const lim = c.lim[k], usado = c.usado[k], resta = lim - usado, mal = resta <= 0, poco = !mal && usado / lim > .85, on = c.activo === k, l = R && R[k], M = Math.round(lim / 60), q = Math.abs(resta), talla = q >= 3600 ? 'cel-f-2 cel-f-3' : (mal || q >= 600 ? 'cel-f-2' : '');
            let pie = '';
            if (on) pie = `<span class="cel-l" style="--l:var(--serie-${k})"><i></i>En curso</span>`;
            else if (mal) pie = '<span class="cel-l" style="--l:var(--text-3)"><i></i>Ya usaste tu tiempo</span>';
            else if (l && l.lleno) pie = `<span class="cel-l" style="--l:var(--debe)"><i></i><span>Ocupado${l.vuelve ? `<small>hasta ${horaS(l.vuelve)}</small>` : ''}</span></span>
                <button type="button" class="cel-avisame" data-a="lugar" data-k="${k}" aria-pressed="${esperando.has(k)}" aria-label="${esperando.has(k) ? 'Quitar el aviso' : 'Avísame cuando haya lugar'}"><i class="${esperando.has(k) ? 'ph-fill ph-bell-ringing' : 'ph-bold ph-bell'}"></i></button>`;
            else if (l) pie = '<span class="cel-l" style="--l:var(--ok)"><i></i>Hay lugar</span>';
            return `<section class="cel-ficha" style="--k:var(--serie-${k})" data-k="${k}" data-on="${on}" data-t="${mal ? 'mal' : (poco ? 'poco' : '')}">
                <h3><i class="ph-fill ${ICO[k]}"></i>${NOM[k]}</h3>
                <p class="cel-f-num ${talla}">${mal ? '<span class="cel-mas">+</span>' : ''}${segHtml(q, !on)}</p><p class="cel-f-txt">${mal ? 'de más, de' : 'te quedan de'} ${M} min</p>
                <span class="cel-rayas" aria-hidden="true" style="${tirita(lim, usado)}"></span>${pie ? `<div class="cel-f-pie">${pie}</div>` : ''}</section>`;
        }).join('');
    }
    function sigue(c) {
        const L = [], t = enPunto(Date.now()), hoy = new Date(), h = horarioDe(d.yo(), hoy), com = comidaDe(hoy), min = hoy.getHours() * 60 + hoy.getMinutes(), usual = entradaUsual();
        const fila = (icono, k, t1, t2, chip = '') => `<li><span class="cel-ico" style="--k:var(--${k});--ks:var(--${k}-soft)"><i class="ph-fill ${icono}"></i></span><span class="min-w-0 flex-1"><b>${t1}</b><small class="tnum">${t2}</small></span>${chip}</li>`;
        if (com && c.usado.food < 60 && c.activo !== 'food' && h?.salida && t < h.salida && min < com.fin)
            L.push(fila('ph-fork-knife', 'food', min >= com.ini ? 'Ya te toca comer' : 'Tu comida', `${corta(com.ini)} a ${corta(com.fin)}`, min < com.ini ? `<span class="cel-en tnum">en ${durS((new Date(hoy).setHours(0, com.ini, 0, 0) - t) / 1000)}</span>` : ''));
        if (c.activo && h?.salida && t < h.salida) L.push(fila('ph-sign-out', 'ok', 'Tu salida', horaC(h.salida), `<span class="cel-en tnum">en ${durS((h.salida - t) / 1000)}</span>`));
        // Mañana; si descansas, también el siguiente día que trabajas
        for (let i = 1, visto = false; i <= 14 && !visto; i++) {
            const f = mas(i), x = turnoDe(d.yo(), f); if (!x) { if (i === 1) break; continue; }
            if (x.libre && i > 1) continue;
            const cf = x.libre ? null : comidaDe(f), dia = i === 1 ? 'Mañana' : diaTxt(f, { weekday: 'long', day: 'numeric' });
            const chip = x.guardia ? '<span class="chip chip-warn">Guardia</span>' : (!x.libre && usual !== null && x.ini !== usual ? '<span class="chip chip-warn">Cambia tu horario</span>' : '');
            L.push(fila(x.libre ? 'ph-moon-stars' : 'ph-calendar-dots', 'brand', Mayus(dia), x.libre ? esc(x.libre) : `${corta(x.ini)} a ${corta(x.fin)}${cf ? `, comes ${corta(cf.ini)}` : ''}`, chip));
            visto = !x.libre;
        }
        return L.length ? `<section class="cel-caja"><h2 class="cel-h">Lo que sigue</h2><ul class="cel-sigue">${L.join('')}</ul></section>` : '';
    }
    function vistaAhora(m) {
        const c = d.cuenta(), R = rayas(m), calidad = d.prefs().mostrar.quality && c.usado.quality > 0 && c.activo !== 'quality', deb = htmlDebe(d, m);
        return `<div class="cel-pila"><div>
            <div class="cel-anillo ${Date.now() < barre ? 'cel-barre' : ''}" role="img" aria-label="${esc(m.dicho)}" style="--k:var(--serie-${m.k || 'bath'})">${rueda(R)}
                <div class="cel-centro"><p class="cel-est">${m.punto ? '<i class="pc-vivo"></i>' : (m.icono ? `<i class="${m.icono}"></i>` : '')}${esc(m.est)}</p><p class="cel-num ${ancho(m.num)}">${numero(m.num)}</p><p class="cel-sub tnum">${m.sub}</p></div></div>
            <div class="cel-puntas tnum">${R.puntas.map(p => `<p>${p ? `<b>${p[0]}</b><span>${p[1]}</span>` : ''}</p>`).join('')}</div></div>
            ${deb ? `<div class="cel-debe">${deb}</div>` : ''}
            ${m.k && pantalla.puede ? `<button type="button" class="cel-pil" data-a="pantalla" aria-pressed="${pantalla.quiere}"><i class="${pantalla.quiere ? 'ph-fill' : 'ph-bold'} ph-sun"></i>${pantalla.quiere ? 'La pantalla no se apaga' : 'Que no se apague la pantalla'}</button>` : ''}
            ${m.libre ? '' : `<div class="cel-fichas">${fichas(c, m.e !== 'neutro' && !m.fuera)}</div>`}
            ${calidad ? `<section class="cel-caja cel-calidad"><span class="cel-ico" style="--k:var(--quality);--ks:var(--quality-soft)"><i class="ph-fill ph-headset"></i></span><b class="flex-1">Calidad</b><span class="cel-cal-n">${segHtml(c.usado.quality)}</span></section>` : ''}
            ${m.espera ? '' : d.corte.tarjeta() + sigue(c)}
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
        const dato = (k, t, v, mal) => `<div class="${mal ? 'cel-mal' : ''}"><p><i class="rg-k rg-k-${k}"></i>${t}</p><b class="tnum">${v}</b></div>`, S = cuentaSemana({ dias, datos, ag: yo, lim: c.lim, tol: d.cfg().toleranciaEntrada ?? 5 });
        const sem = (v, de, t) => `<div><b class="tnum">${v}${de ? `<small> de ${de}</small>` : ''}</b><p>${t}</p></div>`;
        return `<div class="cel-pila">
            <div class="cel-tira" data-fijo>${tira}</div>
            <div class="cel-titulo"><h2>${dd.hoy ? 'Hoy' : Mayus(titulo)}</h2>
                <label class="cel-boton" aria-label="Elegir otro día"><i class="ph-bold ph-calendar-blank"></i><input type="date" data-a="fecha" max="${hoy}" value="${dd.dia}"></label></div>
            <section class="cel-caja cel-totales" ${tot.quality ? 'data-cuatro' : ''}>${dato('bath', 'Baño', crono(tot.bath), tot.bath > c.lim.bath)}${dato('food', 'Comida', crono(tot.food), tot.food > c.lim.food)}${tot.quality ? dato('quality', 'Calidad', crono(tot.quality)) : ''}${dato('fuera', 'Desconexiones', nDesc)}</section>
            ${listo ? linea(dd) : '<div class="empty"><span class="spinner spinner-lg"></span></div>'}
            <section class="cel-caja"><h2 class="cel-h">Tu semana</h2><div class="cel-sem">${sem(S.bien, S.conDatos, 'días sin pasarte')}${sem(S.conHora ? S.aTiempo : '—', S.conHora, 'entradas a tiempo')}${sem(S.desc, 0, S.desc === 1 ? 'desconexión' : 'desconexiones')}</div></section>
        </div>`;
    }
    function linea(dd) {
        const L = d.eventos(dd).slice().reverse(); if (!L.length) return `<div class="empty"><i class="ph ph-coffee"></i>No hay nada registrado este día.</div>`;
        let html = '', antes = null;
        const tramo = (min, txt, duda, seg = min * 60) => `<li class="cel-tramo ${duda ? 'cel-duda' : ''}" style="height:${Math.min(50, 12 + Math.sqrt(min) * 4).toFixed(0)}px"><span>${min >= 15 && txt ? `${durS(seg)} ${txt}` : ''}</span></li>`;
        L.forEach(e => {
            if (antes) { const sinFin = antes.fin === null, desde = Math.max(antes.fin || antes.ini, antes.hasta || 0), g = (e.ini - desde) / 60000; if (g > .5) html += tramo(g, sinFin ? '' : 'trabajando', sinFin, (enPunto(e.ini) - enPunto(desde)) / 1000); }
            const col = { bath: 'bath', food: 'food', quality: 'quality', desc: 'danger', expulsion: 'danger', sinturno: 'warn', entro: 'ok', salida: 'text-3', ajuste: 'brand-text' }[e.k];
            const horas = e.k === 'entro' || e.k === 'ajuste' || e.k === 'salida' || e.k === 'sinturno' ? '' : (e.viva ? `desde las ${horaS(e.ini)}` : (e.fin ? `${horaS(e.ini)} a ${horaS(e.fin)}` : ''));
            html += `<li class="cel-ev ${e.viva ? 'cel-viva' : ''}" style="--k:var(--${col})"><time class="tnum">${horaS(e.ini)}</time><span class="cel-nodo"><i class="ph-fill ${ICO[e.k]}"></i></span>
                <div class="cel-ev-t"><p><b>${esc(e.k === 'bath' ? 'Baño' : e.tit)}</b>${e.dur && e.dur !== '—' ? `<span class="tnum">${e.dur}</span>` : ''}</p>${horas ? `<small class="tnum">${horas}</small>` : ''}${e.nota ? `<small>${esc(e.nota)}</small>` : ''}</div></li>`;
            antes = { ...e, hasta: Math.max(antes?.hasta || 0, e.fin || e.ini) };
        });
        if (dd.hoy && antes && !antes.viva && antes.k !== 'salida' && d.conectado()) html += tramo((dd.ahora - antes.hasta) / 60000, 'trabajando', false, (enPunto(dd.ahora) - enPunto(antes.hasta)) / 1000) + `<li class="cel-ev cel-viva" style="--k:var(--ok)"><time class="tnum">${horaS(dd.ahora)}</time><span class="cel-nodo"><i class="ph-fill ph-headset"></i></span><div class="cel-ev-t"><p><b>Trabajando</b></p><small>ahora</small></div></li>`;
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
        return `<div class="cel-pila">${cab}${mio}${gente.length ? htmlHorariosCel({ gente, plan, yo: d.yo().id, hoy: !seg, puestos: d.puestos }) : '<p class="empty">Todavía no hay horarios para este día.</p>'}${htmlLibresCel(libres)}</div>`;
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
        verPanel();
        if (!raiz || raiz.hidden || !d.yo()) return;
        const m = ahoraDe(d, desde), c = d.cuenta(), ext = d.ext(), nuevo = m.espera ? 'espera' : (m.k || (m.cumplio ? 'cumplio' : 'no')), llega = estado === 'espera' && nuevo !== 'espera', cambia = !llega && estado !== null && estado !== nuevo;
        // Cabecera
        const nom = d.nombre(d.yo()), nivel = ext.nivel === 'ok' || tocaExt(m) ? ext.nivel : 'none', sub = nivel === 'none' ? Mayus(diaTxt(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })) : ext.txt;
        morph($('.cel-yo'), `<button type="button" class="cel-yo" data-a="ajustes"><span class="avatar">${esc(iniciales(nom))}</span><span class="min-w-0"><b>${esc(nom)}</b><small data-n="${nivel}">${nivel === 'none' ? '' : '<i></i>'}${esc(sub)}</small></span></button>`);
        const bz = $('[data-a="avisos"]'), on = d.avisos.on; if (bz.getAttribute('aria-pressed') !== String(on)) { bz.setAttribute('aria-pressed', on); bz.firstElementChild.className = on ? 'ph-fill ph-bell-ringing' : 'ph-bold ph-bell-slash'; }
        // En "Ahora" toda la pantalla toma el color de lo que haces, y también la barra de la hora del teléfono. En la barra de abajo va la cuenta aunque estés en otra sección
        if (raiz.dataset.e !== m.e) raiz.dataset.e = m.e;
        const H = document.documentElement, campo = pane === 'ahora' ? m.e : '';
        if ((H.dataset.cel || '') !== campo) { const de = getComputedStyle(H).getPropertyValue('--bg'); if (campo) H.dataset.cel = campo; else delete H.dataset.cel; if (cambia && !quieto()) abrirColor(de); }
        colorBarra(); if ((cambia || llega || estado === null) && !quieto()) barre = Date.now() + 1000;
        nav.texto('ahora', c.activo ? (c.resta === null ? crono(c.corre) : `${c.resta <= 0 ? '+' : ''}${crono(Math.abs(c.resta))}`) : 'Ahora', c.activo ? m.e : '');
        if (c.activo && pantalla.quiere) pantalla.pedir(); else pantalla.soltar();
        const cont = $(`[data-p="${pane}"]`); if (!cont.firstElementChild) cont.innerHTML = '<div></div>';
        morph(cont.firstElementChild, pane === 'ahora' ? vistaAhora(m) : (pane === 'dia' ? vistaDia() : vistaEquipo()));
        d.corte.pintarHoja();
        // Al cambiar de estado, el número entra de golpe
        if (cambia && pane === 'ahora' && !quieto()) $('.cel-centro')?.animate([{ transform: 'translate(-50%,-50%) scale(.8)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.34,1.4,.5,1)' }); estado = nuevo;
    }
    /** El color nuevo se abre en círculo desde el número, encima del anterior */
    function abrirColor(de) {
        const f = $('.cel-fondo'), b = $('.cel-num')?.getBoundingClientRect(), y = Math.round(b ? b.top + b.height / 2 : 230); f.innerHTML = '<i></i><i></i>'; f.firstChild.style.background = de;
        f.lastChild.animate([{ clipPath: `circle(0 at 50% ${y}px)` }, { clipPath: `circle(${Math.round(innerHeight * 1.15)}px at 50% ${y}px)` }], { duration: 850, easing: 'cubic-bezier(.3,0,.15,1)' }).onfinish = () => { f.innerHTML = ''; };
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
        corte: () => d.corte.abrirHoja(),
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
        nav = barra({ items: SECCIONES_ASESOR, activo: 'ahora', alTocar: (id) => { if (id === 'chat' && window.OMTChat) { window.OMTChat.abrir(); return true; } if (!PANES.includes(id)) return false; if (id === pane) scrollTo({ top: 0, behavior: quieto() ? 'auto' : 'smooth' }); ir(id); return true; } });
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
        fila.innerHTML = `<button type="button" class="btn btn-primary btn-lg w-full" data-x="panel" hidden><i class="ph-bold ph-broadcast"></i> Ir a mi panel</button><button type="button" class="btn btn-secondary btn-lg w-full" data-x="inicio"><i class="ph-bold ph-device-mobile"></i> Ponla en tu inicio</button><button type="button" class="btn btn-danger btn-lg w-full" data-x="salir"><i class="ph-bold ph-sign-out"></i> Cerrar sesión</button>`;
        fila.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; if (b.dataset.x === 'salir') window.cerrarSesion(); else if (b.dataset.x === 'panel') window.irAlPanel(); else { window.cerrarPersonalizar(); setTimeout(guiaInstalar, 260); } });
        lista.append(fila); extras = [fila]; verPanel = () => { fila.querySelector('[data-x="panel"]').hidden = !d.puestos[d.yo().id]; }; verPanel(); // sale o se quita en cuanto cambia su puesto
        document.documentElement.classList.add('cel-listo');
        ir(PANES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'ahora', true);
        if (!quieto()) raiz.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    function acomodar() {
        const cel = esCel(); if (cel && !raiz) armar(); if (!raiz) return;
        raiz.hidden = !cel; nav.ver(cel); extras.forEach(e => { e.style.display = cel ? '' : 'none'; }); document.documentElement.classList.toggle('cel-listo', cel); if (!cel) { pantalla.soltar(); delete document.documentElement.dataset.cel; } pintar();
    }
    let ya = false;
    return {
        iniciar() { if (ya) return; ya = true; acomodar(); mq.addEventListener('change', acomodar); },
        tic: pintar
    };
}
