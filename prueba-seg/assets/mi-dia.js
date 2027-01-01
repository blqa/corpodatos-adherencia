// =====================================================================
// Página del asesor: "Mi día", "¿Hay lugar?" y "Mi semana"
// Solo cálculos y HTML. No escribe nada en la base.
// =====================================================================
import { catDe, crono, desconexiones, durS, enPausa, enPunto, hms, lleva } from "./panel-vivo.js?v=20270101seg";
import { horarioDe } from "./horarios.js?v=20261231t";
import { quienAjusto } from "./cuentas.js?v=20270101tm";
const ajustada = (r) => { const c = quienAjusto(r); return !c ? '' : c.id === r.asesor_id ? 'Ajustada por ti' : `Ajustada por tu ${c.puesto.toLowerCase()}`; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const TU = { bath: 'tu baño', food: 'tu comida', quality: 'calidad' };
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Para tiempos programados (límites, turnos). Lo que se midió va con durS(), que trae los segundos */
export const durTxt = (min) => { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h${m ? ` ${m} min` : ''}` : `${m} min`; };

// ---------- Mi día: lista de todo lo que pasó ----------
export function eventosDe({ regs, desc, ses, hoy, meta, tarde, ajustes = [], ahora = Date.now() }) {
    // Lo que te ajustaron desde el panel, a la hora en que lo hicieron
    const L = ajustes.map(a => ({ ms: a.fin, t: 'ajuste', k: 'ajuste', ini: a.fin, fin: a.fin, tit: a.titulo, hora: hms(a.fin), chip: `<span class="chip chip-neutral"><i class="ph-bold ph-clock-clockwise"></i> ${esc(a.titulo)}</span>`, nota: a.texto }));
    const primera = hoy && ses?.primeraConexion ? ses.primeraConexion : (regs.find(r => r.tipo_evento === 'LOGIN')?.fin || null);
    if (primera) L.push({ ms: primera, t: 'otro', k: 'entro', ini: primera, fin: primera, tit: 'Entraste', hora: hms(primera), chip: `<span class="chip chip-ok"><i class="ph-bold ph-sign-in"></i> Entraste</span>`,
        nota: tarde ? (tarde.min > tarde.tol ? `${durS(tarde.seg)} tarde` : 'A tiempo') : '' });
    regs.forEach(r => {
        const cat = catDe(r), fin = r.fin || r.fechaObj.getTime();
        if (r.tipo_evento === 'PAUSA_NO_PERMITIDA') { L.push({ ms: fin, t: 'otro', k: 'sinturno', ini: fin, fin, tit: 'Pausa sin turno', hora: hms(fin), chip: `<span class="chip chip-warn"><i class="ph-bold ph-prohibit"></i> Pausa sin turno</span>`, nota: cat ? `Ya no había lugar ${{ bath: 'en el baño', food: 'para comer', quality: 'en calidad' }[cat]}` : '' }); return; }
        if (!cat || r.pausa_sigue) return;
        const ini = r.inicio || fin - r.duracion_segundos * 1000;
        L.push({ ms: ini, t: 'pausa', k: cat, ini, fin, tit: meta[cat].label, hora: `${hms(ini)} – ${hms(fin)}`, chip: `<span class="chip ${meta[cat].chip}"><i class="ph-fill ${meta[cat].icon}"></i> ${meta[cat].label}</span>`, dur: crono(r.duracion_segundos),
            nota: ajustada(r) });
    });
    if (hoy && enPausa(ses) && meta[ses.estadoActivo] && ses.tiempoInicioEstado) {
        const m = meta[ses.estadoActivo];
        L.push({ ms: ses.tiempoInicioEstado, t: 'pausa', k: ses.estadoActivo, ini: ses.tiempoInicioEstado, fin: ahora, viva: true, tit: m.label, hora: `${hms(ses.tiempoInicioEstado)} – ahora`, chip: `<span class="chip ${m.chip}"><span class="dot dot-live"></span> ${m.label}</span>`, dur: `<num-vivo s="${lleva(ses.tiempoInicioEstado, ahora)}"></num-vivo>` });
    }
    desc.forEach(d => {
        const de = d.cat ? TU[d.cat] : '';
        const hora = d.fin ? `${hms(d.ini)} – ${hms(d.fin)}` : hms(d.ini);
        if (d.salida) { L.push({ ms: d.ini, t: 'otro', k: 'salida', ini: d.ini, fin: d.ini, tit: 'Terminaste el día', hora, chip: `<span class="chip chip-neutral"><i class="ph-bold ph-flag-checkered"></i> Terminaste el día</span>` }); return; }
        const chip = d.tipo === 'expulsion' ? `<span class="chip chip-danger"><i class="ph-bold ph-warning"></i> Te desconectó el sistema</span>`
            : `<span class="chip chip-danger"><i class="ph-bold ph-plugs"></i> ${d.cat ? `Saliste de Touchpoint en ${de}` : 'Saliste de Touchpoint'}</span>`;
        const nota = d.sigue ? 'Sigues fuera' : (d.fin ? (d.cat ? `Volviste a entrar; el tiempo contó como ${de}` : '') : 'No quedó registrado a qué hora volviste');
        const tit = d.tipo === 'expulsion' ? 'Te desconectó el sistema' : (d.cat ? `Saliste de Touchpoint en ${de}` : 'Saliste de Touchpoint');
        L.push({ ms: d.ini, t: 'desc', k: d.tipo === 'expulsion' ? 'expulsion' : 'desc', ini: d.ini, fin: d.fin || (d.sigue ? ahora : null), viva: !!d.sigue, enPausa: !!d.cat, tit, hora, chip, dur: d.seg !== null ? crono(d.seg) : '—', nota: d.tipo === 'expulsion' ? `Se acabó el tiempo de ${de}${nota ? '. ' + nota : ''}` : nota });
    });
    return L.sort((a, b) => b.ms - a.ms);
}
export const htmlEventos = (L, filtro) => L.filter(e => !filtro || e.t === filtro).map(e => `<tr>
    <td class="tnum muted whitespace-nowrap">${e.hora}</td>
    <td>${e.chip}${e.nota ? `<span class="block text-[12.5px] subtle mt-1">${esc(e.nota)}</span>` : ''}</td>
    <td class="!text-right tnum font-semibold">${e.dur || ''}</td></tr>`).join('');

// ---------- ¿Hay lugar? Sin nombres: solo si puedes salir y, si no, a qué hora se libera ----------
const TURNOS = { activo: true, bano: 2, comida: 1, calidad: 0, margenComida: 5 };
export function lugares({ sesiones, limites, yo, cfg, esHoy, ahora = Date.now() }) {
    const t = { ...TURNOS, ...(cfg.turnos || {}) }, R = {};
    if (t.activo === false) return null;
    [['bath', 'bano'], ['food', 'comida']].forEach(([key, k]) => {
        if (!t[k]) return;
        const fuera = []; // a qué hora suelta su lugar cada quien
        Object.entries(sesiones).forEach(([id, s]) => {
            if (id === yo || !esHoy(s.fecha) || s.estadoActivo !== key || !s.tiempoInicioEstado) return;
            const lim = (limites[id]?.[k] || cfg.limites[k]) * 60, acaba = s.tiempoInicioEstado + (lim - (s.tiemposAcumulados?.[key] || 0)) * 1000;
            // mismas reglas que la extensión: comida libera con el margen; baño de más de 30 min es dato viejo
            const suelta = key === 'food' ? acaba - t.margenComida * 60000 : acaba;
            if (key === 'food' ? suelta > ahora : ahora - s.tiempoInicioEstado < 1800000) fuera.push(suelta);
        });
        const lleno = fuera.length >= t[k], vuelve = lleno ? Math.min(...fuera) : 0; // la hora sale de cuándo se fue, así no brinca
        R[key] = { max: t[k], fuera: fuera.length, lleno, vuelve: vuelve > ahora ? vuelve : 0, libre: lleno ? Math.max(0, (enPunto(vuelve) - enPunto(ahora)) / 1000) : 0 };
    });
    return Object.keys(R).length ? R : null;
}
export function htmlLugares(R, { meta, misSeg, misLim, activo, esperando }) {
    return Object.entries(R).map(([key, r]) => {
        const m = meta[key], agotado = misSeg[key] >= misLim[key], yo = activo === key;
        let tono = 'ok', t = 'Hay lugar', s = r.fuera ? `${r.fuera} de ${r.max} ocupado${r.max > 1 ? 's' : ''}` : 'Nadie fuera';
        if (yo) { tono = key; t = 'Estás fuera'; s = `Vuelve antes de las ${hms(Date.now() + Math.max(0, misLim[key] - misSeg[key]) * 1000)}`; if (agotado) { tono = 'danger'; s = 'Se acabó tu tiempo'; } }
        else if (agotado) { tono = 'neutro'; t = 'Ya usaste tu tiempo'; s = `${Math.round(misLim[key] / 60)} min al día`; }
        else if (r.lleno) { tono = 'warn'; t = 'Ocupado'; s = r.vuelve ? `Se libera a más tardar ${hms(r.vuelve)}` : 'Se libera en cualquier momento'; }
        const boton = !yo && !agotado && r.lleno ? `<button class="btn btn-sm ${esperando.has(key) ? 'btn-success' : 'btn-secondary'} shrink-0" onclick="avisarLugar('${key}')" aria-pressed="${esperando.has(key)}">
            <i class="${esperando.has(key) ? 'ph-fill ph-bell-ringing' : 'ph-bold ph-bell'}"></i>${esperando.has(key) ? 'Te aviso' : 'Avísame'}</button>` : '';
        return `<div class="lugar lugar-${tono}"><span class="lugar-ico"><i class="ph-fill ${m.icon}"></i></span>
            <div class="min-w-0 flex-1"><p class="text-[12px] subtle leading-tight">${m.label}</p><p class="font-semibold text-1 leading-snug">${t}</p><p class="text-[12.5px] muted tnum leading-snug">${s}</p></div>${boton}</div>`;
    }).join('');
}

// ---------- Mi semana (lunes a domingo) ----------
export function diasSemana(hoy = new Date()) {
    const l = new Date(hoy); l.setHours(0, 0, 0, 0); l.setDate(l.getDate() - (l.getDay() + 6) % 7);
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(l); d.setDate(l.getDate() + i); return d; });
}
export function resumirDia(regs) {
    const t = { bath: 0, food: 0, quality: 0 }; let entrada = null;
    regs.forEach(r => {
        const c = catDe(r); if (c && !r.pausa_sigue && r.tipo_evento !== 'PAUSA_NO_PERMITIDA') t[c] += r.duracion_segundos || 0;
        if (r.tipo_evento === 'LOGIN') entrada = r.fin || null;
    });
    return { ...t, entrada, desc: desconexiones(regs, {}).filter(d => !d.salida).length };
}
const hayDia = (d) => !!d && !!(d.entrada || d.bath + d.food + d.quality);
/** Igual que el resumen del supervisor: pasarse cuenta desde 1 minuto de más */
export const sePaso = (d, lim) => hayDia(d) && (d.bath - lim.bath >= 60 || d.food - lim.food >= 60);
export function cuentaSemana({ dias, datos, ag, lim, tol }) {
    const r = { conDatos: 0, bien: 0, conHora: 0, aTiempo: 0, desc: 0 };
    dias.forEach(f => {
        const d = datos[iso(f)], h = horarioDe(ag, f); if (!hayDia(d)) return;
        r.conDatos++; if (!sePaso(d, lim)) r.bien++; r.desc += d.desc;
        if (d.entrada && h?.entrada) { r.conHora++; if (Math.round((d.entrada - h.entrada) / 60000) <= tol) r.aTiempo++; } // la misma cuenta que dice "A tiempo" en el día y en el panel
    });
    return r;
}
export function htmlSemana({ dias, datos, ag, lim, tol, meta }) {
    const hoy = iso(new Date()), tope = Math.max(lim.bath + lim.food, ...Object.values(datos).filter(Boolean).map(d => d.bath + d.food + d.quality));
    const { conDatos, bien, conHora, aTiempo, desc } = cuentaSemana({ dias, datos, ag, lim, tol });
    const filas = dias.map(f => {
        const k = iso(f), d = datos[k], h = horarioDe(ag, f), nom = f.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '');
        const total = d ? d.bath + d.food + d.quality : 0, hay = hayDia(d), paso = sePaso(d, lim);
        const vacio = d === undefined && k < hoy ? 'Cargando…' : (h?.descanso ? 'Descanso' : (k > hoy ? '' : 'Sin registro'));
        const barra = d ? ["bath", "food", "quality"].filter(c => d[c] > 0) : [];
        return `<div class="sem-fila ${k === hoy ? 'sem-hoy' : ''}"><span class="sem-dia">${nom}</span>
            ${hay ? `<span class="sem-barra" title="${esc(barra.map(c => `${meta[c].label} ${crono(d[c])}`).join(' · ') || 'Sin pausas')}">${barra.map(c => `<i class="s-${c}" style="width:${(d[c] / tope * 100).toFixed(1)}%"></i>`).join('')}</span>
            <span class="tnum text-[12.5px] ${paso ? 'c-danger font-semibold' : 'muted'}">${paso ? '<i class="ph-bold ph-warning" title="Te pasaste ese día"></i> ' : ''}${crono(total)}</span>`
            : `<span class="text-[12.5px] subtle sem-vacio">${vacio}</span>`}</div>`;
    }).join('');
    const dato = (v, de, t) => `<div><p class="tnum text-[17px] font-bold text-1 leading-none">${v}${de !== null ? `<span class="text-[12.5px] subtle font-medium"> de ${de}</span>` : ''}</p><p class="text-[12px] subtle mt-1">${t}</p></div>`;
    return `<div><div class="flex flex-col gap-1.5">${filas}</div>
        <div class="grid grid-cols-3 gap-3 mt-4 pt-4 hairline">${dato(bien, conDatos, 'días sin pasarte')}${conHora ? dato(aTiempo, conHora, 'entradas a tiempo') : dato('—', null, 'entradas a tiempo')}${dato(desc, null, desc === 1 ? 'desconexión' : 'desconexiones')}</div></div>`;
}
