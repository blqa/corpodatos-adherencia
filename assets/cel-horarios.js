// =====================================================================
// Horarios del día en teléfono: una lista por hora de entrada, sin desplazarse de lado.
// La usan la página del asesor (solo lectura) y el panel de supervisor (se toca para mover la comida).
// =====================================================================
import { deMin } from "./horarios.js?v=20261231t";
import { esc, iniciales } from "./cel.js?v=20261231t";

const corta = (m) => deMin(m).replace(/^0/, '');
export function htmlHorariosCel({ gente, plan = {}, yo = null, hoy = false, editable = false, provisional = new Set(), malos = new Set(), estado = {}, puestos = {} }) {
    if (!gente.length) return '<div></div>';
    const d = new Date(), min = d.getHours() * 60 + d.getMinutes();
    const a = Math.floor(Math.min(...gente.map(g => g.ini)) / 60) * 60, b = Math.ceil(Math.max(...gente.map(g => g.fin)) / 60) * 60;
    const x = (m) => ((Math.min(Math.max(m, a), b) - a) / (b - a) * 100).toFixed(2), ver = hoy && min >= a && min <= b;
    const paso = (b - a) / 60 > 9 ? 180 : 120, marcas = []; for (let m = a; m <= b; m += paso) marcas.push(m);
    const grupos = new Map(); gente.forEach(g => { if (!grupos.has(g.ini)) grupos.set(g.ini, []); grupos.get(g.ini).push(g); });
    const fila = (g) => {
        const c = plan[g.id], mia = g.id === yo, e = estado[g.id], tag = editable ? 'button' : 'div';
        const nota = [puestos[g.id] ? esc(puestos[g.id]) : '', `${corta(g.ini)} a ${g.aprox ? '≈ ' : ''}${corta(g.fin)}`, g.guardia ? 'Guardia' : '', g.cubre ? `cubre a ${esc(g.cubre.split(' ')[0])}` : ''].filter(Boolean).join(' · ');
        return `<${tag} class="cel-p ${mia ? 'cel-p-mia' : ''}" ${editable ? `type="button" data-id="${esc(g.id)}"` : ''}>
            <span class="avatar avatar-sm ${e ? 'cel-aro' : ''}" ${e ? `style="--aro:var(--${esc(e.tono)})"` : ''}>${esc(iniciales(g.nombre))}</span>
            <span class="cel-p-nom"><b>${mia ? 'Tú' : esc(g.nombre)}</b><small class="tnum">${nota}</small></span>
            <span class="cel-p-com tnum ${malos.has(g.id) ? 'c-danger' : ''} ${provisional.has(g.id) ? 'cel-p-prov' : ''}">${c !== undefined ? `<i class="ph-fill ph-fork-knife"></i>${corta(c)}` : '<span class="subtle">Sin comida</span>'}</span>
            <span class="cel-pista" aria-hidden="true"><i class="cel-t ${g.guardia ? 'cel-t-guardia' : ''}" style="left:${x(g.ini)}%;width:${(x(g.fin) - x(g.ini)).toFixed(2)}%"></i>${c !== undefined ? `<i class="cel-c ${malos.has(g.id) ? 'cel-c-mal' : ''}" style="left:${x(c)}%;width:${(x(c + g.dur) - x(c)).toFixed(2)}%"></i>` : ''}${ver ? `<b style="left:${x(min)}%"></b>` : ''}</span></${tag}>`;
    };
    return `<div class="cel-horarios">
        <div class="cel-eje tnum" aria-hidden="true">${marcas.map(m => `<span style="left:${x(m)}%">${m / 60}</span>`).join('')}</div>
        ${[...grupos].map(([ini, L]) => `<section><h3 class="cel-grupo"><b class="tnum">${corta(ini)}</b> ${L.length === 1 ? 'entra 1' : `entran ${L.length}`}</h3>${L.map(fila).join('')}</section>`).join('')}</div>`;
}
export const htmlLibresCel = (L) => !L.length ? '' : `<div class="cel-libres">${Object.entries(L.reduce((o, l) => ((o[l.txt] = o[l.txt] || []).push(l.nombre), o), {}))
    .map(([t, n]) => `<p><span>${esc(t)}</span>${n.map(esc).join(', ')}</p>`).join('')}</div>`;
