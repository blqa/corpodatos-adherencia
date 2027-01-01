// =====================================================================
// MONITOR DEL SUPERVISOR EN TELÉFONO: Ahora, Equipo, Horarios y Bitácora
// Es la misma página de computadora, partida en cuatro: aquí van las pestañas, el color de la pantalla y mover comidas con el dedo.
// En computadora no se crea nada: monitor() y plan() se salen de inmediato.
// =====================================================================
import { morph } from "./panel-vivo.js?v=20270101seg";
import { deMin } from "./horarios.js?v=20261231t";
import { colorBarra, deslizar, esCel, guiaInstalar, hoja, instalada, mq, quieto, vibrar } from "./cel.js?v=20261231t";
import { htmlHorariosCel, htmlLibresCel } from "./cel-horarios.js?v=20261231t";

const TABS = [['ahora', 'Ahora', 'ph-broadcast'], ['equipo', 'Equipo', 'ph-users-three'], ['horarios', 'Horarios', 'ph-calendar-dots'], ['bitacora', 'Bitácora', 'ph-clock-counter-clockwise']];
const corta = (m) => deMin(m).replace(/^0/, '');

export function crearCelSuper(d) {
    let menu = null, barraG = null, tab = 'ahora', ultimos = null, ultimoPlan = null, comida = null, extras = null;
    const $ = (id) => document.getElementById(id);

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
        const h = hoja({ titulo: `Comida de ${g.nombre}`, sub: `${d.nombreDia(new Date(ultimoPlan.iso + 'T12:00:00'))}, trabaja de ${corta(g.ini)} a ${corta(g.fin)}`, alCerrar: () => { comida = null; },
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
    /** En «Ahora» toda la pantalla toma el color del piso; las demás van en blanco */
    function pintarColor() { const r = document.documentElement; if (esCel() && menu && tab === 'ahora' && ultimos) r.dataset.cel = ultimos.e; else delete r.dataset.cel; colorBarra(); }
    function ir(t, sinMover) {
        const cambia = t !== tab, lado = Math.sign(TABS.findIndex(x => x[0] === t) - TABS.findIndex(x => x[0] === tab)); tab = t; document.body.dataset.celTab = t;
        menu.querySelectorAll('[data-t]').forEach(b => { const si = b.dataset.t === t; b.setAttribute('aria-pressed', si); if (si) menu.scrollTo({ left: b.offsetLeft - (menu.clientWidth - b.offsetWidth) / 2, behavior: quieto() || sinMover ? 'auto' : 'smooth' }); });
        if (ultimoPlan) barraG.hidden = !ultimoPlan.sucio || t !== 'horarios'; pintarColor();
        history.replaceState(null, '', t === 'ahora' ? location.pathname : '#' + t); if (sinMover) return; scrollTo(0, 0);
        if (cambia && !quieto()) document.querySelectorAll(`[data-cel="${t}"]`).forEach(s => s.animate([{ opacity: 0, transform: `translateX(${lado * 26}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }));
        const dias = document.querySelector('.cel-dias-b [aria-pressed="true"]'); if (t === 'horarios' && dias) dias.parentElement.scrollLeft = dias.offsetLeft - 16;
    }
    function armar() {
        menu = document.createElement('nav'); menu.className = 'cel-chips cel-doc-menu pn-tabs'; menu.setAttribute('aria-label', 'Partes del monitor');
        menu.innerHTML = TABS.map(([id, t, ic]) => `<button type="button" class="cel-chip" data-t="${id}"><i class="ph-bold ${ic}"></i>${t}<span class="cel-n tnum" hidden></span></button>`).join('');
        document.querySelector('#vista-admin > .topbar').after(menu);
        const pl = document.createElement('div'); pl.id = 'cel-plan'; pl.innerHTML = '<div></div><div></div>'; $('plan').before(pl);
        barraG = document.createElement('div'); barraG.className = 'cel-guardar'; barraG.hidden = true;
        barraG.innerHTML = '<span></span><button type="button" class="btn btn-ghost" data-g="deshacer">Deshacer</button><button type="button" class="btn btn-primary" data-g="guardar"><i class="ph-bold ph-check"></i> Guardar</button>'; document.body.append(barraG);
        barraG.addEventListener('click', async (e) => { const b = e.target.closest('[data-g]'); if (!b) return; vibrar(); b.disabled = true; await d.app().Plan[b.dataset.g](); b.disabled = false; });
        menu.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { vibrar(); ir(b.dataset.t); } });
        pl.addEventListener('click', (e) => { const x = e.target.closest('[data-dia]'); if (x) { vibrar(); d.app().Plan.irA(x.dataset.dia); return; } const b = e.target.closest('button.cel-p'); if (b) { vibrar(); abrirComida(b.dataset.id); } });
        $('mobile-nav').querySelector('.nav-sec').addEventListener('click', (e) => { e.preventDefault(); vibrar(); ir('ahora'); });
        // Tocar un número lleva a la lista ya filtrada
        $('kpis').addEventListener('click', (e) => { if (esCel() && e.target.closest('.kpi-btn')) ir(d.app().state.filtro ? 'equipo' : tab); });
        deslizar($('seccion-monitor'), (l) => { const i = TABS.findIndex(x => x[0] === tab) + l; if (TABS[i]) { vibrar(); ir(TABS[i][0]); } });
        extras = document.createElement('div'); extras.className = 'pt-5 mt-5 border-t divider flex flex-col gap-2.5';
        extras.innerHTML = `<button type="button" class="btn btn-secondary btn-lg w-full" data-x="tema"><i data-theme-icon class="ph-bold ${document.documentElement.classList.contains('dark') ? 'ph-sun' : 'ph-moon'}"></i> <span data-theme-txt>Tema ${document.documentElement.classList.contains('dark') ? 'claro' : 'oscuro'}</span></button>${instalada() ? '' : '<button type="button" class="btn btn-secondary btn-lg w-full" data-x="inicio"><i class="ph-bold ph-device-mobile"></i> Ponla en tu inicio</button>'}<button type="button" class="btn btn-secondary btn-lg w-full" data-x="reinicio"><i class="ph-bold ph-arrow-counter-clockwise"></i> Reiniciar día</button><button type="button" class="btn btn-danger btn-lg w-full" data-x="salir"><i class="ph-bold ph-sign-out"></i> Cerrar sesión</button>`;
        extras.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (!b) return; const M = d.app().Modals; if (b.dataset.x === 'tema') { window.toggleTheme(); return colorBarra(); } if (b.dataset.x === 'salir') return d.salir(); M.cerrarConfig(); setTimeout(() => b.dataset.x === 'inicio' ? guiaInstalar() : M.abrirReset(), 260); });
        document.querySelector('#panel-config .overflow-y-auto').append(extras);
        document.documentElement.classList.add('cel-super-listo');
        const h = location.hash.slice(1); ir(TABS.some(x => x[0] === h) ? h : 'ahora', true);
    }
    function listo() {
        const cel = esCel(); if (cel && !menu) armar(); if (!menu) return false;
        menu.hidden = !cel; if (!cel) barraG.hidden = true; $('cel-plan').hidden = !cel; extras.style.display = cel ? '' : 'none'; document.documentElement.classList.toggle('cel-super-listo', cel); if (!cel) pintarColor(); return cel;
    }
    mq.addEventListener('change', () => { if (!listo()) return; pintarColor(); pintarPlan(); });
    /** x: { alertas: cuántas hay, e: el color del piso }. Se llama cada segundo. */
    function monitor(x) {
        const cambio = !ultimos || ultimos.e !== x.e; ultimos = x; if (!listo()) return; if (cambio) pintarColor();
        const n = menu.querySelector('[data-t="ahora"] .cel-n'); n.hidden = !x.alertas; if (n.textContent !== String(x.alertas)) n.textContent = x.alertas;
    }
    return { monitor, plan(p) { ultimoPlan = p; if (listo()) pintarPlan(); } };
}
