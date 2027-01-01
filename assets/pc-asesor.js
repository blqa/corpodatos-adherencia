// =====================================================================
// PÁGINA DEL ASESOR EN COMPUTADORA
// Solo dibuja: los datos y las cuentas son los mismos del teléfono (llegan en `d`, los arma index.html).
//   Arriba, sobre el color de lo que estás haciendo: tres relojes (salida, baño y comida) y la regla del turno.
//   El reloj de lo que haces ahora se pone en grande. Si sales a una pausa, la regla se acerca a esa pausa.
//   Abajo: su corte (assets/corte.js), tu día con la semana, y los horarios del equipo.
// En teléfono no se crea nada.
// =====================================================================
import { crono, enPunto, morph, tooltipLinea } from "./panel-vivo.js?v=20270101seg";
import { cuentaSemana, diasSemana, iso, sePaso } from "./mi-dia.js?v=20270101seg";
import { comidasPuestas, datosDia, deMin, fechasRol, horarioDe, htmlPlan, isoDe, turnoDe } from "./horarios.js?v=20261231t";
import { ICO, NOM, ahoraDe, comidaDe, diaRegla, entradaUsual, horaC, horaS, htmlDebe, mas, segHtml, tirita, tocaExt } from "./ahora.js?v=20270101seg";
import { crearRegla } from "./regla.js?v=20270101seg";
import { esCel, esc, iniciales, mq } from "./cel.js?v=20261231t";

const MIN = 60000;
const corta = (m) => deMin(m).replace(/^0/, '');
const fechaTxt = (f, o) => f.toLocaleDateString('es-MX', o).replace(/,/g, '');
const Mayus = (t) => t[0].toUpperCase() + t.slice(1);
const vivo = () => !!(window.FX && window.FX.vivo());
const y = (L) => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1];
export const MARCA = '<span class="marca" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>';

const numHtml = (x) => x.t === 'espera' ? '<span class="spinner spinner-lg"></span>' : (x.t === 'txt' ? `<span class="pc-letras">${esc(x.txt)}</span>`
    : (x.t === 'cron' ? `${x.mas ? '<span class="pc-mas">+</span>' : ''}<num-vivo s="${x.seg}"></num-vivo>` : `${x.t === 'extra' ? '<span class="pc-mas">+</span>' : ''}${segHtml(x.seg)}`));

export function crearPcAsesor(d) {
    let raiz = null, regla = null, mini = null, desde = 0, antes = null, equipoDia = 0, filtro = '', sobreRegla = [], pendiente = false;
    const $ = (s) => raiz.querySelector(s);

    // ---------- Arriba: el reloj grande ----------
    function grande(m) {
        const est = `${m.punto ? '<i class="pc-vivo"></i>' : (m.icono ? `<i class="${m.icono}"></i>` : '')}${esc(m.est)}`;
        return `<div class="pc-reloj pc-grande" data-r="${m.k || 'salida'}"><h1 class="pc-est">${est}</h1><p class="pc-num" aria-label="${esc(m.dicho)}">${numHtml(m.num)}</p>${m.sub ? `<p class="pc-sub">${m.sub}</p>` : ''}</div>`;
    }

    // ---------- Arriba: los relojes chicos ----------
    function relojSalida() {
        const h = horarioDe(d.yo(), new Date()), t = enPunto(Date.now()), J = d.jornada(); if (!h?.salida || !d.ses().primeraConexion) return '';
        const caja = (num, txt) => `<div class="pc-reloj pc-chico pc-largo" data-r="salida"><h2><i class="ph-fill ph-sign-out"></i>Salida</h2><p class="pc-n">${num}</p><p class="pc-t">${txt}</p></div>`;
        if (J?.cumplio) return caja(J.extra >= 1 ? `<span class="pc-mas">+</span>${segHtml(J.extra)}` : '8<small>h</small>', J.extra >= 1 ? 'de tiempo extra' : 'cumplidas');
        if (t < h.salida) return caja(segHtml((h.salida - t) / 1000), `para salir a las <b>${horaC(h.salida)}</b>`);
        return J && J.sale > t ? caja(segHtml((enPunto(J.sale) - t) / 1000), `para quedar a mano a las <b>${horaS(J.sale)}</b>`) : '';
    }
    function relojPausa(k, c, R, com) {
        const lim = c.lim[k], usado = c.usado[k], resta = lim - usado, mal = resta <= 0, poco = !mal && usado / lim > .85, l = R && R[k], espera = d.esperando().has(k), M = Math.round(lim / 60);
        let lugar = '';
        if (d.prefs().mostrar.turnos && !mal && l) lugar = l.lleno
            ? `<div class="pc-lugar pc-lleno"><p><i></i>Ocupado</p><button type="button" class="pc-avisame" data-a="lugar" data-k="${k}" aria-pressed="${espera}"><i class="${espera ? 'ph-fill ph-bell-ringing' : 'ph-bold ph-bell'}"></i>${espera ? 'Te aviso' : 'Avísame'}</button><small>${l.vuelve ? `Se libera antes de las <b>${horaS(l.vuelve)}</b>` : 'Se libera en cualquier momento'}</small></div>`
            : `<div class="pc-lugar"><p><i></i>Hay lugar</p>${l.fuera ? `<small>${l.fuera} de ${l.max} ocupado${l.max > 1 ? 's' : ''}</small>` : ''}</div>`;
        const min = new Date().getHours() * 60 + new Date().getMinutes(), toca = k === 'food' && com && usado < 60
            ? `<p class="pc-toca">${min < com.ini ? 'Te toca de' : (min < com.fin ? 'Ya te toca, de' : 'Te tocaba de')} <b>${corta(com.ini)} a ${corta(com.fin)}</b></p>` : '';
        return `<div class="pc-reloj pc-chico ${Math.abs(resta) >= 3600 ? 'pc-largo' : ''} ${mal ? 'pc-mal' : (poco ? 'pc-poco' : '')}" data-r="${k}"><h2><i class="ph-fill ${ICO[k]}"></i>${NOM[k]}</h2>
            <p class="pc-n">${mal ? '<span class="pc-mas">+</span>' : ''}${segHtml(Math.abs(resta))}</p><p class="pc-t">${mal ? 'de más, de' : 'te quedan de'} ${M} min</p>
            <span class="pc-rayas" aria-hidden="true" style="${tirita(lim, usado)};--k:var(--serie-${k})"></span>${toca}${lugar}</div>`;
    }
    function relojes(m, c) {
        if (m.espera || m.libre) return '<div class="pc-rels"></div>';
        const R = m.e !== 'neutro' && !m.fuera ? d.lugares() : null, com = comidaDe(d, new Date()), L = [], calidad = d.prefs().mostrar.quality && c.usado.quality > 0 && c.activo !== 'quality';
        if (c.activo) L.push(relojSalida());
        d.prefs().orden.filter(k => k !== 'quality' && k !== c.activo).forEach(k => L.push(relojPausa(k, c, R, m.fuera ? null : com)));
        if (calidad) L.push(`<div class="pc-reloj pc-chico" data-r="quality"><h2><i class="ph-fill ${ICO.quality}"></i>Calidad</h2><p class="pc-n">${segHtml(c.usado.quality)}</p><p class="pc-t">autorizado por tu supervisor</p></div>`);
        return `<div class="pc-rels">${L.join('')}</div>`;
    }

    // ---------- La regla ----------
    const detalle = (T) => ({ n: T.k === 'fuera' ? 'Fuera de Touchpoint' : NOM[T.k], h: `${horaS(T.a)} a ${T.viva ? 'ahora' : horaS(T.b)}`, v: crono(T.seg ?? (T.b - T.a) / 1000) });
    function pintarRegla(m, c) {
        const caja = $('.pc-regla'), hay = !!(m.pausa || m.turno); if (caja.hidden === hay) caja.hidden = !hay; if (!hay) return;
        if (m.pausa) { const k = c.activo; sobreRegla = []; regla.pausa({ k, antes: Math.max(0, c.usado[k] - c.corre), usado: c.usado[k], lim: c.lim[k], ini: m.pausa.ini, vuelve: m.pausa.vuelve }); }
        else { const o = diaRegla(d, m); sobreRegla = o.tramos; regla.dia({ ...o, detalle }); }
        const txt = m.pausa ? `Tu tiempo de ${NOM[c.activo].toLowerCase()} en rayitas` : `Tu turno en rayitas: ${sobreRegla.length ? y(sobreRegla.map(T => { const x = detalle(T); return `${x.n.toLowerCase()} de ${x.h}`; })) : 'sin pausas todavía'}`;
        if (regla.el.getAttribute('aria-label') !== txt) regla.el.setAttribute('aria-label', txt);
    }

    // ---------- Tu día ----------
    function tira(dd, c) {
        const hoy = iso(new Date()), datos = d.datosSemana(), tope = c.lim.bath + c.lim.food;
        return `<div class="pc-tira">${diasSemana().map(f => {
            const k = iso(f), x = datos[k], t = turnoDe(d.yo(), f), total = x ? x.bath + x.food + x.quality : 0, paso = x && sePaso(x, c.lim), futuro = k > hoy, libre = t?.libre && !x?.entrada && !total;
            const abajo = futuro || libre ? `<em>${t ? (t.libre ? 'Libre' : corta(t.ini)) : ''}</em>` : `<span class="pc-d-b">${['bath', 'food', 'quality'].filter(q => x && x[q] > 0).map(q => `<i class="s-${q}" style="width:${Math.min(100, x[q] / Math.max(tope, total) * 100).toFixed(0)}%"></i>`).join('')}</span>`;
            return `<button type="button" class="pc-d" data-a="dia" data-dia="${k}" ${futuro ? 'disabled' : ''} aria-pressed="${k === dd.dia}" ${k === hoy ? 'data-hoy' : ''} title="${esc(Mayus(fechaTxt(f, { weekday: 'long', day: 'numeric', month: 'long' })))}${paso ? '. Te pasaste' : ''}"><small>${fechaTxt(f, { weekday: 'short' }).replace('.', '').slice(0, 3)}</small><b>${f.getDate()}</b>${abajo}${paso ? '<u></u>' : ''}</button>`;
        }).join('')}</div>`;
    }
    const COLOR = { bath: 'bath', food: 'food', quality: 'quality', desc: 'fuera', expulsion: 'fuera', sinturno: 'aviso', entro: 'w', salida: 'v', ajuste: 'x' };
    function lista(dd) {
        if (!d.listos()) return '<ol class="pc-lista"><li class="pc-nada"><span class="spinner"></span></li></ol>';
        const L = d.eventos(dd).filter(e => !filtro || e.t === filtro);
        if (!L.length) return `<ol class="pc-lista"><li class="pc-nada">${{ '': 'No hay nada registrado este día.', pausa: 'No hay pausas este día.', desc: 'Sin desconexiones este día.' }[filtro]}</li></ol>`;
        return `<ol class="pc-lista">${L.map(e => {
            const sola = e.k === 'entro' || e.k === 'ajuste' || e.k === 'salida' || e.k === 'sinturno' || !(e.fin || e.viva);
            return `<li class="${e.viva ? 'pc-viva' : ''}" data-ini="${e.ini}"><time>${horaS(e.ini)}${sola ? '' : `<span> a ${e.viva ? 'ahora' : horaS(e.fin)}</span>`}</time><i class="rg-k rg-k-${COLOR[e.k] || 'v'}"></i><div><b>${esc(e.tit)}</b>${e.nota ? `<small>${esc(e.nota)}</small>` : ''}</div><span>${e.dur && e.dur !== '—' ? e.dur : ''}</span></li>`;
        }).join('')}</ol>`;
    }
    function tuDia(c) {
        const dd = d.dia(), { tot } = d.pausas(dd), nD = dd.desc.filter(e => !e.salida).length;
        const dato = (k, t, v, mal) => `<div class="${mal ? 'pc-mal' : ''}"><dt><i class="rg-k rg-k-${k}"></i>${t}</dt><dd>${v}</dd></div>`;
        const tabs = [['', 'Todo'], ['pausa', 'Pausas'], ['desc', 'Desconexiones']].map(([k, t]) => `<button type="button" data-a="filtro" data-f="${k}" aria-pressed="${filtro === k}">${t}</button>`).join('');
        return `<div class="pc-dia-c">${d.prefs().mostrar.semana ? tira(dd, c) : ''}
            <div class="pc-sub-cab"><h3>${dd.hoy ? 'Hoy' : Mayus(fechaTxt(dd.fecha, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3><label class="pc-fecha" title="Ver otro día"><i class="ph-bold ph-calendar-blank"></i><span>Otro día</span><input type="date" data-a="fecha" max="${iso(new Date())}" value="${dd.dia}" aria-label="Ver otro día"></label></div>
            <dl class="pc-tot">${dato('bath', 'Baño', crono(tot.bath), tot.bath > c.lim.bath)}${dato('food', 'Comida', crono(tot.food), tot.food > c.lim.food)}${tot.quality ? dato('quality', 'Calidad', crono(tot.quality)) : ''}${dato('fuera', nD === 1 ? 'Desconexión' : 'Desconexiones', nD)}</dl>
            <div class="pc-mini" data-suyo hidden></div>
            <div class="pc-tabs" role="group" aria-label="Qué ver">${tabs}</div>${lista(dd)}</div>`;
    }
    function semana(c) {
        const S = cuentaSemana({ dias: diasSemana(), datos: d.datosSemana(), ag: d.yo(), lim: c.lim, tol: d.cfg().toleranciaEntrada ?? 5 }), sem = (v, de, t) => `<div><b>${v}${de ? `<small>de ${de}</small>` : ''}</b><span>${t}</span></div>`;
        return `<div class="pc-sem">${sem(S.bien, S.conDatos, 'días sin pasarte')}${sem(S.conHora ? S.aTiempo : '—', S.conHora, 'entradas a tiempo')}${sem(S.desc, 0, S.desc === 1 ? 'desconexión' : 'desconexiones')}</div>`;
    }
    /** La regla chica de un día que ya pasó */
    function pintarMini() {
        const caja = $('.pc-mini'); if (!caja) return; if (!mini || mini.el !== caja) { mini?.soltar(); mini = crearRegla(caja, { paso: 5, gordo: 3 }); }
        const dd = d.dia(), hay = !dd.hoy && d.listos() && dd.regs.length > 0; if (caja.hidden === hay) caja.hidden = !hay; if (!hay) return;
        const { pausas } = d.pausas(dd), login = dd.regs.find(r => r.tipo_evento === 'LOGIN')?.fin || null, sal = dd.desc.find(e => e.salida), h = dd.h, ult = sal ? sal.ini : Math.max(...dd.regs.map(r => r.fin || r.fechaObj.getTime()));
        const a = Math.min(h?.entrada || login || ult, login || ult), b = Math.max(h?.salida || 0, ult), T = [...dd.desc.filter(e => !e.cat && !e.salida && e.fin).map(e => ({ a: e.ini, b: e.fin, k: 'fuera', seg: e.seg, icono: 'ph-plugs' })), ...pausas.map(p => ({ a: p.ini, b: p.fin, k: p.key, seg: p.seg, icono: ICO[p.key] }))];
        mini.dia({ a, b: Math.max(b, a + 3600000), desde: login, hasta: ult, ahora: null, tramos: T, detalle, marcas: [login ? { en: login, t: horaS(login), s: 'entraste', peso: 2 } : null, { en: ult, t: horaS(ult), s: 'saliste', peso: 2 }] });
    }

    // ---------- Equipo ----------
    const tabsEquipo = () => ['Hoy', 'Mañana', 'Mi rol'].map((t, i) => `<button type="button" data-a="equipo" data-i="${i}" aria-pressed="${i === equipoDia}">${t}</button>`).join('');
    function pintarEquipo() {
        const sec = $('.pc-equipo'), ver = d.prefs().mostrar.equipo; if (sec.hidden === ver) sec.hidden = !ver; $('.pc-abajo').classList.toggle('pc-solo', !d.prefs().mostrar.historial || !(ver || d.prefs().mostrar.semana)); if (!ver) return;
        const tb = $('.pc-equipo .pc-tabs'), th = tabsEquipo(); if (tb.__h !== th) { tb.__h = th; tb.innerHTML = th; }
        const plan = $('.pc-plan'), otro = $('.pc-rol'), pie = $('.pc-equipo-pie'), nota = $('.pc-equipo-nota'), pon = (e, h) => { if (e.__h !== h) { e.__h = h; e.innerHTML = h; } };
        plan.hidden = equipoDia === 2; otro.hidden = equipoDia !== 2;
        if (equipoDia === 2) { pon(nota, 'Tus próximos días según el rol'); pon(pie, ''); pon(otro, miRol()); return; }
        if (!d.equipo().length) { pon(nota, ''); pon(pie, '<p class="pc-nada"><span class="spinner"></span></p>'); return; }
        const f = mas(equipoDia), dia = equipoDia ? 'Mañana' : 'Hoy', { gente, libres } = datosDia(d.equipo(), f, { limites: d.cfg().limites, nombre: (o) => o.nombre }), P = comidasPuestas(gente, d.comidas(), isoDe(f)).puestas, yo = gente.find(g => g.id === d.yo().id), libre = libres.find(l => l.id === d.yo().id);
        pon(nota, yo ? `${dia} trabajas de <b>${corta(yo.ini)} a ${corta(yo.fin)}</b>${P[yo.id] !== undefined ? ` y comes de <b>${corta(P[yo.id])} a ${corta(P[yo.id] + yo.dur)}</b>` : ''}${yo.cubre ? `. Cubres a ${esc(yo.cubre)}` : ''}` : (libre ? `${dia} no trabajas: ${esc(libre.txt.toLowerCase())}` : ''));
        if (!plan.firstElementChild) { plan.innerHTML = '<div class="linea-dia"></div>'; tooltipLinea(plan); }
        morph(plan.firstElementChild, htmlPlan({ gente, plan: P, yo: d.yo().id, hoy: !equipoDia, puestos: d.puestos })); plan.classList.toggle('hidden', !gente.length);
        const grupos = Object.entries(libres.reduce((o, l) => ((o[l.txt] = o[l.txt] || []).push(l.id === d.yo().id ? 'Tú' : l.nombre), o), {}));
        pon(pie, (gente.length ? (Object.keys(P).length ? '' : '<p>Tu supervisor todavía no pone las horas de comida de este día.</p>') : '<p class="pc-nada">Todavía no hay horarios para este día.</p>') + grupos.map(([t, N]) => `<p><span>${esc(t)}</span>${y(N.map(esc))}</p>`).join(''));
    }
    function miRol() {
        const hoy = isoDe(new Date()); let F = fechasRol().filter(k => k >= hoy); if (!F.length) F = Array.from({ length: 14 }, (_, i) => isoDe(mas(i)));
        const usual = entradaUsual(d), cual = (k) => new Date(k + 'T12:00:00'), hueco = (cual(F[0]).getDay() + 6) % 7;
        const dias = F.map(k => {
            const f = cual(k), t = turnoDe(d.yo(), f), com = t && !t.libre ? comidaDe(d, f) : null, cambia = t && !t.libre && usual !== null && t.ini !== usual;
            return `<li class="${k === hoy ? 'pc-r-hoy' : ''} ${!t || t.libre ? 'pc-r-libre' : ''}"><span><b>${f.getDate()}</b>${f.getDate() === 1 || k === F[0] ? fechaTxt(f, { month: 'short' }).replace('.', '') : ''}</span>${t ? (t.libre ? `<p>${esc(t.libre)}</p>` : `<p><b>${corta(t.ini)}</b> a <b>${corta(t.fin)}</b></p>${com ? `<small><i class="ph-fill ph-fork-knife"></i>${corta(com.ini)}</small>` : ''}`) : '<p>Sin rol</p>'}${t?.guardia ? '<em>Guardia</em>' : (cambia ? '<em>Cambia tu horario</em>' : '')}</li>`;
        }).join('');
        return `<ol class="pc-cal"><li class="pc-cal-d">Lun</li><li class="pc-cal-d">Mar</li><li class="pc-cal-d">Mié</li><li class="pc-cal-d">Jue</li><li class="pc-cal-d">Vie</li><li class="pc-cal-d">Sáb</li><li class="pc-cal-d">Dom</li>${'<li class="pc-cal-v"></li>'.repeat(hueco)}${dias}</ol>`;
    }

    // ---------- Encabezado y aviso de la extensión ----------
    function cabecera(m = ahoraDe(d, desde)) {
        const x = d.ext(), toca = tocaExt(m), e = $('.pc-ext'), nom = d.nombre(d.yo());
        const h = `<i></i>${esc(x.txt)}`; if (e.__h !== h) { e.__h = h; e.innerHTML = h; } if (e.dataset.n !== x.nivel) e.dataset.n = x.nivel; const verE = x.nivel === 'ok' || toca; if ((e.style.visibility === 'hidden') === verE) e.style.visibility = verE ? '' : 'hidden';
        const q = $('.pc-yo b'), ini = iniciales(nom), f = Mayus(fechaTxt(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }));
        if (q.textContent !== nom) q.textContent = nom; if ($('.pc-yo small').textContent !== f) $('.pc-yo small').textContent = f; if ($('.pc-ini').textContent !== ini) $('.pc-ini').textContent = ini;
        const pu = d.puestos[d.yo().id], id = `ID ${d.yo().id}${pu ? ` · ${pu}` : ''}`, bp = $('[data-a="panel"]'); if (bp.hidden === !!pu) bp.hidden = !pu; if ($('.pc-menu-id').textContent !== id) $('.pc-menu-id').textContent = id;
        const b = $('[data-a="avisos"]'), on = d.avisos.on; if (b.getAttribute('aria-pressed') !== String(on)) { b.setAttribute('aria-pressed', on); b.title = on ? 'Avisos prendidos: te suena 2 minutos antes' : 'Avísame antes de que se acabe mi tiempo'; b.innerHTML = `<i class="${on ? 'ph-fill ph-bell-ringing' : 'ph-bold ph-bell-slash'}"></i>`; }
        const osc = document.documentElement.classList.contains('dark'), tm = $('[data-a="tema"]'), tt = `<i class="ph-bold ${osc ? 'ph-sun' : 'ph-moon'}"></i>`; if (tm.__h !== tt) { tm.__h = tt; tm.innerHTML = tt; tm.title = (osc ? 'Pasar a tema claro' : 'Pasar a tema oscuro') + '. Clic derecho: elegir el efecto'; }
        // Aviso grande solo cuando de verdad falta algo
        const al = $('.pc-alerta'), ver = x.nivel !== 'ok' && toca && !m.msj; if (al.hidden === ver) al.hidden = !ver;
        if (ver) { const h2 = `<i class="ph-fill ph-plugs"></i><div><h2>${esc(x.titulo)}</h2><p>${esc(x.det)}</p></div>${x.nivel === 'warn' ? '' : '<ol><li>Abre Touchpoint en Chrome e inicia sesión.</li><li>Revisa que «Tracker Agentes» esté prendida en <kbd>chrome://extensions</kbd>.</li><li>Pícale al icono de la extensión: ahí te dice qué falta.</li></ol>'}`; if (al.__h !== h2) { al.__h = h2; al.innerHTML = h2; } al.dataset.n = x.nivel; }
    }

    // ---------- Pintar ----------
    function dibujar(m, c) {
        if (raiz.dataset.e !== m.e) raiz.dataset.e = m.e; raiz.classList.toggle('pc-libre', !!m.libre);
        cabecera(m);
        morph($('.pc-grande'), grande(m)); morph($('.pc-rels'), relojes(m, c));
        const q = $('.pc-debe-caja'); if (!q.firstElementChild) q.innerHTML = '<div></div>'; morph(q.firstElementChild, `<div>${htmlDebe(d, m)}</div>`);
        pintarRegla(m, c);
    }
    function pintar() {
        if (!raiz || raiz.hidden || !d.yo() || pendiente) return; // pendiente: ya viene una transición y ella dibuja lo último
        const m = ahoraDe(d, desde), c = d.cuenta(), caso = m.espera ? 'espera' : (m.k || (m.cumplio ? 'cumplio' : 'dia')), cambia = antes !== null && antes !== 'espera' && antes !== caso; antes = caso;
        if (cambia && vivo() && !document.hidden && document.startViewTransition) cambiarCon(!!m.k); else dibujar(m, c);
        const ver = d.prefs().mostrar.historial, s = $('.pc-dia'); if (s.hidden === ver) s.hidden = !ver;
        if (ver) { const q = $('.pc-dia-caja'); if (!q.firstElementChild) q.innerHTML = '<div></div>'; morph(q.firstElementChild, tuDia(c)); pintarMini(); }
        const verS = d.prefs().mostrar.semana, w = $('.pc-semana'); if (w.hidden === verS) w.hidden = !verS; if (verS) { const q = $('.pc-semana-caja'); if (!q.firstElementChild) q.innerHTML = '<div></div>'; morph(q.firstElementChild, semana(c)); }
        pintarEquipo(); d.corte.pintarPc($('.pc-corte'));
    }
    /** El reloj de lo que haces pasa a grande, el color se abre desde ahí y la regla se acerca (o se aleja) */
    function cambiarCon(acerca) {
        const R = document.documentElement, b = $('.pc-num').getBoundingClientRect(), r = $('.pc-regla').getBoundingClientRect(), ah = $('.rg-ahora, .vivo')?.getBoundingClientRect();
        R.style.setProperty('--vx', `${b.left + b.width / 2}px`); R.style.setProperty('--vy', `${b.top + b.height / 2}px`); R.style.setProperty('--vr', r.width && ah ? `${Math.max(0, Math.min(100, (ah.left - r.left) / r.width * 100)).toFixed(1)}%` : '50%');
        R.classList.add('pc-cambia', acerca ? 'pc-acerca' : 'pc-aleja');
        pendiente = true; const vt = document.startViewTransition(() => { pendiente = false; dibujar(ahoraDe(d, desde), d.cuenta()); });
        const fin = () => { pendiente = false; R.classList.remove('pc-cambia', 'pc-acerca', 'pc-aleja'); }; vt.ready.catch(() => {}); vt.finished.then(fin, fin); // si cambia el tamaño de la ventana a media animación, se corta y ya
    }

    // ---------- Armado ----------
    const HACER = {
        avisos: () => { window.cambiarAvisos(); cabecera(); },
        lugar: (b) => { window.avisarLugar(b.dataset.k); pintar(); },
        dia: (b) => { d.irA(b.dataset.dia); pintar(); },
        filtro: (b) => { filtro = b.dataset.f; pintar(); },
        equipo: (b) => { equipoDia = +b.dataset.i; pintarEquipo(); if (vivo()) $(equipoDia === 2 ? '.pc-rol' : '.pc-plan').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' }); },
        menu: () => abrirMenu($('.pc-menu').hidden),
        ajustes: () => { abrirMenu(false); window.abrirPersonalizar(); },
        chat: () => { abrirMenu(false); window.OMTChat?.abrir(); },
        tema: () => { window.toggleTheme(); cabecera(); },
        tour: () => { abrirMenu(false); window.iniciarTour(); },
        panel: () => window.irAlPanel(),
        salir: () => window.cerrarSesion()
    };
    function abrirMenu(si) { const p = $('.pc-menu'), b = $('[data-a="menu"]'); p.hidden = !si; b.setAttribute('aria-expanded', si); if (si) p.querySelector('button:not([hidden])').focus({ preventScroll: true }); }
    function armar() {
        desde = Date.now(); raiz = document.createElement('div'); raiz.id = 'pc'; raiz.dataset.e = 'neutro';
        raiz.innerHTML = `<section class="pc-campo"><div class="pc-fondo" aria-hidden="true"></div>
            <header class="pc-cab pc-ancho">${MARCA}<div class="pc-yo"><b></b><small></small></div>
                <span class="pc-ext" data-n="none"></span>
                <a class="pc-doc" href="documento.html"><i class="ph-bold ph-book-open-text"></i>Documento OMT</a>
                <button type="button" class="pc-ib fx-tema-btn" data-a="tema" aria-label="Cambiar tema"></button><button type="button" class="pc-ib" data-a="avisos" aria-label="Avisos con sonido"></button>
                <div class="pc-menu-c"><button type="button" class="pc-ini" data-a="menu" aria-expanded="false" aria-haspopup="true" aria-label="Tu menú" title="Tu menú"></button>
                    <div class="pc-menu" hidden><p class="pc-menu-id"></p><button type="button" data-a="panel" hidden><i class="ph-bold ph-broadcast"></i>Ir a mi panel</button><button type="button" data-a="chat" data-chat-num><i class="ph-bold ph-chats-circle"></i>Chat del equipo</button><button type="button" data-a="ajustes"><i class="ph-bold ph-sliders-horizontal"></i>Ajustes</button><button type="button" data-a="tour"><i class="ph-bold ph-question"></i>Ver el tour</button><button type="button" data-a="salir"><i class="ph-bold ph-sign-out"></i>Cerrar sesión</button></div></div></header>
            <div class="pc-arriba pc-ancho"><div class="pc-izq"><div class="pc-reloj pc-grande"></div><div class="pc-debe-caja"></div></div><div class="pc-rels"></div></div>
            <div class="pc-ancho"><div class="pc-regla" role="group"></div></div></section>
            <section class="pc-alerta pc-ancho" hidden></section>
            <div class="pc-corte pc-ancho" hidden></div>
            <div class="pc-abajo pc-ancho">
                <section class="pc-dia pc-sec"><h2>Tu día</h2><div class="pc-dia-caja"></div></section>
                <section class="pc-equipo pc-sec"><header><h2>Equipo</h2><div class="pc-tabs" role="group" aria-label="Qué día ver"></div></header><p class="pc-equipo-nota"></p><div class="pc-plan"></div><div class="pc-rol" hidden></div><div class="pc-equipo-pie"></div></section>
                <section class="pc-semana pc-sec"><h2>Tu semana</h2><div class="pc-semana-caja"></div></section>
            </div>
            <footer class="pc-pie pc-ancho">Tus pausas se registran solas desde Touchpoint y se actualizan en vivo.</footer>`;
        document.getElementById('dashboard-view').append(raiz); d.corte.conectar($('.pc-corte'));
        regla = crearRegla($('.pc-regla'), { alTocar: (i) => { const T = sobreRegla[i]; if (T) irAEvento(T.a); } });
        raiz.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && b.tagName === 'BUTTON' && HACER[b.dataset.a]) HACER[b.dataset.a](b); });
        raiz.addEventListener('change', (e) => { if (e.target.dataset.a === 'fecha' && e.target.value) { d.irA(e.target.value); pintar(); } });
        // De la lista a la regla: al pasar por un renglón se marca su pausa
        const marca = (e) => { const li = e.target.closest?.('.pc-lista li[data-ini]'), ini = li && d.dia().hoy ? +li.dataset.ini : null, i = ini === null ? -1 : sobreRegla.findIndex(T => Math.abs(T.a - ini) < 1500); regla.marcar(i < 0 ? null : i); };
        $('.pc-dia-caja').addEventListener('pointerover', marca); $('.pc-dia-caja').addEventListener('pointerleave', () => regla.marcar(null));
        document.addEventListener('click', (e) => { if (!$('.pc-menu').hidden && !e.target.closest('.pc-menu-c')) abrirMenu(false); });
        raiz.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('.pc-menu').hidden) { abrirMenu(false); $('[data-a="menu"]').focus(); } });
        document.documentElement.classList.add('pc-listo'); pintar();
    }
    /** De la regla a la lista */
    function irAEvento(ini) {
        if (!d.dia().hoy) { d.irAHoy(); } filtro = ''; pintar();
        setTimeout(() => { const li = [...raiz.querySelectorAll('.pc-lista li[data-ini]')].find(l => Math.abs(+l.dataset.ini - ini) < 1500); if (!li) return; li.scrollIntoView({ block: 'center', behavior: vivo() ? 'smooth' : 'auto' }); li.classList.remove('pc-toque'); void li.offsetWidth; li.classList.add('pc-toque'); }, 60);
    }
    function acomodar() {
        const pc = !esCel(); if (pc && !raiz) armar(); if (!raiz) return;
        raiz.hidden = !pc; document.documentElement.classList.toggle('pc-listo', pc); pintar();
    }
    let ya = false;
    return {
        iniciar() { if (ya) return; ya = true; acomodar(); mq.addEventListener('change', acomodar); },
        tic: pintar
    };
}
