// =====================================================================
// AJUSTES: cada cambio que se le hace a los tiempos de un asesor desde el panel deja un registro AJUSTE
//   - Dice qué cambió, quién lo hizo y cuándo. Se ve en Auditoría y en "Tu día" del asesor.
//   - Al asesor le sale un aviso en su página (aviso-ajustes.js) y en la barrita de Touchpoint (extension/background.js).
// Va en registros_tiempos, así no necesita reglas nuevas. No suma tiempo: dura 0 y las páginas lo apartan al leer (esAjuste).
// =====================================================================
import { doc, writeBatch } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { firmaDe } from "./cuentas.js?v=20270101tm";
import { crono, durS, hms } from "./panel-vivo.js?v=20270101seg";
import { isoDia } from "./dia-sesion.js?v=20270101f";

export const esAjuste = (r) => r.tipo_evento === 'AJUSTE';
export const YA = 'Ya puedes verlo actualizado.';
/** 8:16:05 */
export const horaTxt = (ms) => hms(ms).replace(/^0/, '');
/** "1 h 35 min 08 s", "14 min 20 s", "40 s" */
export const durLetra = durS;
/** Lo que se escribe en una duración, en segundos: "0:12:34", "12:34" o "12" (un número solo son minutos). Si no le movieron, se queda lo que había */
export const leerDur = (t, antes = 0) => { t = String(t || '').trim(); if (t === crono(antes)) return antes || 0; const p = t.split(':').map(q => parseInt(q) || 0); return p.length === 1 ? p[0] * 60 : p.reduce((s, q) => s * 60 + q, 0); };
/** Los dos puntos se ponen solos mientras escribe: 1234 → 12:34 · 11234 → 1:12:34 */
export const mascaraDur = (el) => el.addEventListener('input', () => {
    const v = el.value.replace(/\D/g, '').slice(0, 6), n = v.length;
    el.value = [n > 4 ? v.slice(0, n - 4) : '', n > 2 ? v.slice(Math.max(0, n - 4), n - 2) : '', v.slice(-2)].filter(Boolean).join(':');
});
/** '' si es de hoy; si no, " del 31 de diciembre" */
export const delDia = (ms) => isoDia(ms) === isoDia() ? '' : ` del ${new Date(ms).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}`;
/** "Luis Ortiz" o "Alejandra Torres, team leader" */
export const quienTxt = (c) => !c ? 'tu supervisor' : c.puesto === 'Supervisor' ? c.nombre : `${c.nombre}, ${c.puesto.toLowerCase()}`;
/** En qué mes se busca: así la página del asesor lee solo los suyos y los recientes */
export const clavePara = (id, ms = Date.now()) => `${id}|${isoDia(ms).slice(0, 7)}`;

/**
 * Agrega el ajuste a un lote (writeBatch), junto con el cambio. Devuelve true si al asesor le llega aviso.
 * c: la cuenta que lo hace · asesor: { id, nombre } · que: "Tu tiempo de comida" · verbo: "ajustado" · texto: qué cambió
 * ses: lo que además haya que cambiar en su sesión de hoy
 */
export function ponerAjuste(b, db, c, { asesor, que, verbo = 'ajustado', texto, dia = Date.now(), ses = {} }) {
    const ts = Date.now(), suyo = c?.id === asesor.id, son = que.startsWith('Tus ');
    b.set(doc(db, 'registros_tiempos', `${asesor.id}-${ts}-aj${Math.random().toString(36).slice(2, 6).padEnd(4, '0')}-0`), {
        asesor_id: asesor.id, asesor_nombre: asesor.nombre || '', tipo_evento: 'AJUSTE', estado: 'Ajuste', duracion_segundos: 0, inicio: ts, fin: ts, fecha: new Date(ts),
        titulo: `${que} ${son ? 'fueron' : 'fue'} ${verbo} por ${quienTxt(c)}`, texto, dia: isoDia(dia), agregado_por_supervisor: true, ...firmaDe(c),
        ...(suyo ? {} : { aviso_para: clavePara(asesor.id, ts) }) }); // lo que uno mismo se ajusta queda anotado, pero no se avisa
    b.set(doc(db, 'sesiones_activas', asesor.id), { ...ses, ajuste: ts }, { merge: true }); // con esto la extensión se entera en unos minutos sin leer de más
    return !suyo;
}
/** El ajuste solo, cuando el cambio ya se guardó aparte */
export async function anotarAjuste(db, c, datos) { const b = writeBatch(db), va = ponerAjuste(b, db, c, datos); await b.commit(); return va; }
