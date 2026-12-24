// =====================================================================
// MONITOR DEL SUPERVISOR EN TELÉFONO: Ahora · Equipo · Horarios · Bitácora
// Los cálculos los hace dash.html; aquí solo se acomodan para la pantalla chica.
// En computadora no se crea nada: monitor() y plan() se salen de inmediato.
// =====================================================================
import { hhmm, mmss, morph } from "./panel-vivo.js?v=20261224i";
import { deMin } from "./horarios.js?v=20261224i";
import { deslizar, esCel, esc, guiaInstalar, hoja, instalada, mq, quieto, vibrar } from "./cel.js?v=20261224i";
import { htmlHorariosCel, htmlLibresCel } from "./cel-horarios.js?v=20261224i";

const TABS = [['ahora', 'Ahora', 'ph-broadcast'], ['equipo', 'Equipo', 'ph-users-three'], ['horarios', 'Horarios', 'ph-calendar-dots'], ['bitacora', 'Bitácora', 'ph-clock-counter-clockwise']];
const corta = (m) => deMin(m).replace(/^0/, ''), horaC = (ms) => hhmm(ms).replace(/^0/, '');

export function crearCelSuper(d) {
    let menu = null, barraG = null, tab = 'ahora', ficha = null, ultimos = null, ultimoPlan = null, comida = null, extras = null;
    const $ = (id) => document.getElementById(id);

    // ---------- Equipo: un renglón por asesor ----------
    const barrita = (k, c) => { const l = c.lim[k], p = l ? Math.min(100, c.usado[k] / l * 100) : 0; return `<span class="cel-a-b"><i style="width:${p.toFixed(0)}%;background:var(--${c.exc[k] ? 'danger' : (p > 85 ? 'warn' : k)})"></i></span>`; };
    function renglon({ ag, ses, c, cx, punt, estaFuera, nombre, ini }) {
        const m = d.meta[c.activo], mal = c.resta !== null && c.resta <= 0, poco = !mal && c.resta !== null && c.resta <= 120;
        const tono = !cx.conectado ? 'border-strong' : (cx.enPausa ? (mal || estaFuera ? 'danger' : (c.activo || 'warn')) : 'ok');
        const sub = cx.enPausa ? (estaFuera ? `<span class="c-danger">${esc(m?.label || '')} · fuera de Touchpoint</span>` : `${esc(m?.label || ses.estadoActivo)}${c.vuelve ? ` · ${mal ? 'debía volver' : 'vuelve'} ${horaC(c.vuelve)}` : ` · desde ${horaC(ses.tiempoInicioEstado)}`}`)
            : (cx.conectado ? `${esc(cx.estadoTP || 'Conectado')}${punt?.tarde ? ' · <span class="c-warn">llegó tarde</span>' : ''}` : esc(cx.motivo));
        const num = cx.enPausa ? `<b class="${mal ? 'c-danger' : (poco ? 'c-warn' : '')}" ${!mal && !poco ? `style="color:var(--${c.activo})"` : ''}>${mal ? '+' : ''}<num-vivo s="${c.resta === null ? c.corre : Math.abs(c.resta)}"></num-vivo></b>` : (cx.conectado ? `<b class="cel-a-poco ${c.excede ? 'c-danger' : ''}"><num-vivo s="${c.noListo}"></num-vivo></b><small>no listo</small>` : '');
        return `<button type="button" class="cel-a ${cx.enPausa ? 'cel-a-pausa' : ''} ${cx.conectado ? '' : 'cel-a-off'}" data-id="${esc(ag.id)}" style="--k:var(--${tono})"><span class="avatar cel-aro" style="--aro:var(--k)">${esc(ini)}</span>
            <span class="min-w-0 flex-1"><b class="block truncate">${esc(nombre)}</b><small class="block truncate tnum">${sub}</small></span><span class="cel-a-num tnum">${num}</span>${cx.conectado ? `<span class="cel-a-bs">${barrita('bath', c)}${barrita('food', c)}</span>` : ''}</button>`;
    }
    function detalle({ ag, ses, c, cx, ext, punt, estaFuera, jor }) {
        const com = d.comidaDe(ag), uno = (k, t) => { const l = c.lim[k], p = l ? Math.min(100, c.usado[k] / l * 100) : 0, mal = c.exc[k]; return `<div class="cel-m ${mal ? 'cel-m-mal' : ''}" style="--k:var(--${k})"><p>${t}</p><b class="tnum"><num-vivo s="${c.usado[k]}"></num-vivo></b><span class="cel-f-barra"><i style="width:${p.toFixed(1)}%"></i></span><small class="tnum">${l ? `de ${Math.round(l / 60)} min` : 'sin límite'}</small></div>`; };
        const dato = (ic, t, v, cl = '') => `<li><i class="ph-bold ${ic}"></i><span>${t}</span><b class="${cl}">${v}</b></li>`, m = d.meta[c.activo], mal = c.resta !== null && c.resta <= 0;
        const arriba = cx.enPausa ? `<section class="cel-estado" style="--k:var(--${mal || estaFuera ? 'danger' : c.activo})"><i class="ph-fill ${estaFuera ? 'ph-sign-out' : (m?.icon || 'ph-pause')}"></i><span class="min-w-0 flex-1"><b>${estaFuera ? 'Fuera de Touchpoint' : esc(m?.label || ses.estadoActivo)}</b><small class="tnum">Salió ${horaC(ses.tiempoInicioEstado)}${c.vuelve ? ` · ${mal ? 'debía volver' : 'vuelve'} ${horaC(c.vuelve)}` : ''}</small></span><b class="cel-estado-n tnum">${mal ? '+' : ''}<num-vivo s="${c.resta === null ? c.corre : Math.abs(c.resta)}"></num-vivo></b></section>` : '';
        return `<div class="cel-pila">${arriba}<div class="cel-ms">${uno('bath', 'Baño')}${uno('food', 'Comida')}${uno('quality', 'Calidad')}</div>
            <ul class="cel-lista">${dato('ph-sign-in', 'Entrada', punt ? esc(punt.txt.replace(/^Entró /, '')) : 'Sin registro', punt?.tarde ? 'c-danger' : '')}${com ? dato('ph-fork-knife', 'Le toca comer', horaC(com)) : ''}${dato('ph-hourglass-medium', 'No listo en el día', `<span class="tnum">${mmss(c.noListo)}</span>`, c.noListo >= 2700 ? 'c-danger' : '')}
            ${jor ? dato(jor.tono === 'ok' ? 'ph-check-circle' : 'ph-hourglass-high', `${jor.t}${jor.det ? `<small class="block">${esc(jor.det)}</small>` : ''}`, `<span class="tnum">${jor.v}</span>`, `c-${jor.tono}`) : ''}
            ${dato('ph-headset', 'Touchpoint', cx.conectado ? esc(cx.estadoTP || 'Conectado') : 'Desconectado')}${dato(ext.icon, 'Extensión', esc(ext.txt.replace(/^Extensión /, '')), { ok: 'c-ok', warn: 'c-warn', bad: 'c-danger' }[ext.nivel] || '')}</ul></div>`;
    }
    function abrir(id) {
        const x = ultimos && [...ultimos.on, ...ultimos.off].find(o => o.datos.ag.id === id); if (!x) return;
        const { ag, nombre } = x.datos, turno = ag.horarios?.turno;
        const h = hoja({ titulo: nombre, sub: `ID ${ag.id}${turno ? ` · ${turno}` : ''}`, html: `<div></div><button type="button" class="btn btn-primary btn-lg w-full mt-4" data-editar><i class="ph-bold ph-pencil-simple"></i> Editar su día</button>`, alCerrar: () => { ficha = null; } });
        ficha = { id, h }; morph(h.cuerpo.firstElementChild, detalle(x.datos));
        h.cuerpo.querySelector('[data-editar]').addEventListener('click', () => { h.cerrar(); setTimeout(() => d.app().Editor.sesion(id), 240); });
    }

    // ---------- Horarios: se toca a alguien para mover su comida ----------
    function pintarPlan() {
        if (!menu || !ultimoPlan) return; const p = ultimoPlan, cont = $('cel-plan'), estado = {};
        Object.entries(p.estado).forEach(([id, e]) => { estado[id] = { tono: e.c === 'subtle' ? 'text-3' : e.c.replace('c-', '') }; });
        const tira = p.fechas.map(k => { const f = new Date(k + 'T12:00:00'); return `<button type="button" class="cel-d" data-dia="${k}" aria-pressed="${k === p.iso}"><small>${k === p.fechas[0] && p.fechas[0] === new Date().toLocaleDateString('en-CA') ? 'hoy' : f.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '').slice(0, 3)}</small><b>${f.getDate()}</b></button>`; }).join('');
        morph(cont.children[0], `<div class="cel-chips cel-dias cel-dias-b" data-fijo>${tira}</div>`);
        morph(cont.children[1], `<div class="cel-pila">${p.gente.length ? htmlHorariosCel({ gente: p.gente, plan: p.plan, provisional: p.prov, malos: p.malos, estado, hoy: p.hoy, editable: true }) : '<p class="empty">Nadie trabaja este día según el ROL.</p>'}${htmlLibresCel(p.libres)}</div>`);
        // Lo que falta por guardar se queda a la vista aunque bajes en la lista
        const n = p.prov.size, borrador = !!d.app().state.borrador[p.iso]; barraG.hidden = !p.sucio || tab !== 'horarios';
        barraG.firstElementChild.textContent = borrador ? 'Cambios sin guardar' : (n === 1 ? '1 comida sugerida' : `${n} comidas sugeridas`); barraG.children[1].hidden = !borrador;
        if (comida) pintarComida();
    }
    function pintarComida() {
        const p = ultimoPlan, g = p.gente.find(x => x.id === comida.id); if (!g) { comida.h.cerrar(); return; }
        const m = p.plan[g.id], choca = p.malos.has(g.id), con = choca ? p.gente.filter(o => o.id !== g.id && p.plan[o.id] < m + g.dur && m < p.plan[o.id] + o.dur).map(o => o.nombre).join(' y ') : '';
        const c = comida.h.cuerpo; c.querySelector('[data-hora]').textContent = corta(m); c.querySelector('[data-rango]').textContent = `Come de ${corta(m)} a ${corta(m + g.dur)}`;
        const r = c.querySelector('input'); if (document.activeElement !== r || !comida.moviendo) r.value = m;
        const av = c.querySelector('[data-aviso]'); av.hidden = !choca; av.lastElementChild.textContent = con ? `Se encima con la de ${con}` : 'Se encima con otra comida';
    }
    function abrirComida(id) {
        const g = ultimoPlan.gente.find(x => x.id === id); if (!g || ultimoPlan.plan[id] === undefined) return; const a = g.ini, b = g.fin - g.dur;
        const h = hoja({ titulo: `Comida de ${g.nombre}`, sub: `${d.nombreDia(new Date(ultimoPlan.iso + 'T12:00:00'))} · trabaja de ${corta(g.ini)} a ${corta(g.fin)}`, alCerrar: () => { comida = null; },
            html: `<div class="cel-reloj tnum"><button type="button" class="cel-boton" data-mas="-5" aria-label="5 minutos antes"><i class="ph-bold ph-minus"></i></button><b data-hora></b><button type="button" class="cel-boton" data-mas="5" aria-label="5 minutos después"><i class="ph-bold ph-plus"></i></button></div>
                <p class="text-center muted tnum" data-rango></p><input type="range" class="cel-rango" min="${a}" max="${b}" step="5" aria-label="Hora de comida"><div class="cel-rango-p tnum"><span>${corta(a)}</span><span>${corta(b)}</span></div>
                <p class="cel-aviso !mt-4" data-aviso hidden><i class="ph-fill ph-warning"></i><span></span></p>
                <button type="button" class="btn btn-primary btn-lg w-full mt-5" data-guardar><i class="ph-bold ph-check"></i> Guardar</button>
                ${g.comida !== null && g.comida !== undefined ? `<button type="button" class="btn btn-ghost btn-lg w-full mt-1.5" data-base>Volver a la de siempre (${corta(g.comida)})</button>` : ''}` });
        comida = { id, h, moviendo: false }; const P = d.app().Plan, pon = (m) => P.poner(id, Math.min(b, Math.max(a, m))), r = h.cuerpo.querySelector('input');
        r.addEventListener('input', () => { comida.moviendo = true; pon(+r.value); }); r.addEventListener('change', () => { if (comida) comida.moviendo = false; });
        h.cuerpo.addEventListener('click', async (e) => {
            const q = e.target.closest('[data-mas]'); if (q) { vibrar(); pon(ultimoPlan.plan[id] + +q.dataset.mas); return; }
            if (e.target.closest('[data-base]')) { vibrar(); pon(g.comida); return; }
            if (e.target.closest('[data-guardar]')) { h.cerrar(); await P.guardar(); }
        });
        pintarComida();
    }

    // ---------- Armado ----------
    function ir(t, sinMover) {
        const cambia = t !== tab, lado = Math.sign(TABS.findIndex(x => x[0] === t) - TABS.findIndex(x => x[0] === tab)); tab = t; document.body.dataset.celTab = t;
        menu.querySelectorAll('[data-t]').forEach(b => { const si = b.dataset.t === t; b.setAttribute('aria-pressed', si); if (si) menu.scrollTo({ left: b.offsetLeft - (menu.clientWidth - b.offsetWidth) / 2, behavior: quieto() || sinMover ? 'auto' : 'smooth' }); });
        if (ultimoPlan) barraG.hidden = !ultimoPlan.sucio || t !== 'horarios';
        history.replaceState(null, '', t === 'ahora' ? location.pathname : '#' + t); if (sinMover) return; scrollTo(0, 0);
        if (cambia && !quieto()) document.querySelectorAll(`[data-cel="${t}"]`).forEach(s => s.animate([{ opacity: 0, transform: `translateX(${lado * 26}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }));
        const dias = document.querySelector('.cel-dias-b [aria-pressed="true"]'); if (t === 'horarios' && dias) dias.parentElement.scrollLeft = dias.offsetLeft - 16;
    }
    function armar() {
        menu = document.createElement('nav'); menu.className = 'cel-chips cel-doc-menu'; menu.setAttribute('aria-label', 'Partes del monitor');
        menu.innerHTML = TABS.map(([id, t, ic]) => `<button type="button" class="cel-chip" data-t="${id}"><i class="ph-bold ${ic}"></i>${t}<span class="cel-n tnum" hidden></span></button>`).join('');
        document.querySelector('#vista-admin > .topbar').after(menu);
        const eq = document.createElement('div'); eq.id = 'cel-equipo'; eq.innerHTML = '<div></div>'; $('sec-conectados').before(eq);
        const pl = document.createElement('div'); pl.id = 'cel-plan'; pl.innerHTML = '<div></div><div></div>'; $('plan').before(pl);
        barraG = document.createElement('div'); barraG.className = 'cel-guardar'; barraG.hidden = true;
        barraG.innerHTML = '<span></span><button type="button" class="btn btn-ghost" data-g="deshacer">Deshacer</button><button type="button" class="btn btn-primary" data-g="guardar"><i class="ph-bold ph-check"></i> Guardar</button>'; document.body.append(barraG);
        barraG.addEventListener('click', async (e) => { const b = e.target.closest('[data-g]'); if (!b) return; vibrar(); b.disabled = true; await d.app().Plan[b.dataset.g](); b.disabled = false; });
        menu.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { vibrar(); ir(b.dataset.t); } });
        eq.addEventListener('click', (e) => { const b = e.target.closest('.cel-a'); if (b) { vibrar(); abrir(b.dataset.id); } });
        pl.addEventListener('click', (e) => { const x = e.target.closest('[data-dia]'); if (x) { vibrar(); d.app().Plan.irA(x.dataset.dia); return; } const b = e.target.closest('button.cel-p'); if (b) { vibrar(); abrirComida(b.dataset.id); } });
        $('mobile-nav').querySelector('.nav-sec').addEventListener('click', () => { vibrar(); ir('ahora'); });
        // Tocar un número de arriba lleva a la lista ya filtrada; tocar una alerta abre a esa persona
        $('kpis').addEventListener('click', (e) => { if (esCel() && e.target.closest('.kpi-btn')) ir(d.app().state.filtro ? 'equipo' : tab); });
        const UI = d.app().UI, irA = UI.irA; UI.irA = (id) => esCel() ? abrir(id) : irA(id);
        deslizar($('seccion-monitor'), (l) => { const i = TABS.findIndex(x => x[0] === tab) + l; if (TABS[i]) { vibrar(); ir(TABS[i][0]); } });
        extras = document.createElement('div'); extras.className = 'pt-5 mt-5 border-t divider flex flex-col gap-2.5';
        extras.innerHTML = `${instalada() ? '' : '<button type="button" class="btn btn-secondary btn-lg w-full" data-x="inicio"><i class="ph-bold ph-device-mobile"></i> Ponla en tu inicio</button>'}<button type="button" class="btn btn-secondary btn-lg w-full" data-x="reinicio"><i class="ph-bold ph-arrow-counter-clockwise"></i> Reiniciar día</button><button type="button" class="btn btn-danger btn-lg w-full" data-x="salir"><i class="ph-bold ph-sign-out"></i> Cerrar sesión</button>`;
        extras.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; const M = d.app().Modals; if (b.dataset.x === 'salir') return d.salir(); M.cerrarConfig(); setTimeout(() => b.dataset.x === 'inicio' ? guiaInstalar() : M.abrirReset(), 260); });
        document.querySelector('#panel-config .overflow-y-auto').append(extras);
        document.documentElement.classList.add('cel-super-listo');
        const h = location.hash.slice(1); ir(TABS.some(x => x[0] === h) ? h : 'ahora', true);
    }
    function listo() {
        const cel = esCel(); if (cel && !menu) armar(); if (!menu) return false;
        menu.hidden = !cel; if (!cel) barraG.hidden = true; $('cel-equipo').hidden = $('cel-plan').hidden = !cel; extras.style.display = cel ? '' : 'none'; document.documentElement.classList.toggle('cel-super-listo', cel); return cel;
    }
    mq.addEventListener('change', () => { if (!listo()) return; if (ultimos) monitor(ultimos); pintarPlan(); });
    function monitor(x) {
        ultimos = x; if (!listo()) return;
        // Primero quien ya se pasó, luego a quien le queda menos
        const on = [...x.on].sort((a, b) => b.pausa - a.pausa || (a.pausa ? (a.datos.c.resta ?? 1e9) - (b.datos.c.resta ?? 1e9) : 0));
        const g = (t, n, L) => L.length ? `<section><h3 class="cel-grupo"><b>${t}</b> ${n}</h3>${L.map(o => renglon(o.datos)).join('')}</section>` : '';
        morph($('cel-equipo').firstElementChild, `<div class="cel-equipo">${g('Conectados', on.length, on)}${g('Desconectados', x.off.length, x.off)}${x.on.length + x.off.length ? '' : `<p class="empty">${esc(x.nada || 'No hay asesores.')}</p>`}</div>`);
        const n = menu.querySelector('[data-t="ahora"] .cel-n'); n.hidden = !x.alertas; if (n.textContent !== String(x.alertas)) n.textContent = x.alertas;
        if (ficha) { const y = [...x.on, ...x.off].find(o => o.datos.ag.id === ficha.id); if (y) morph(ficha.h.cuerpo.firstElementChild, detalle(y.datos)); }
    }
    return { monitor, plan(p) { ultimoPlan = p; if (listo()) pintarPlan(); } };
}
