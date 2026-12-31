// =====================================================================
// QUIÉN ENTRA CON CONTRASEÑA, A DÓNDE Y CON QUÉ PUESTO
// Para dar de alta a alguien más:
//   1) Crea su usuario en Firebase → Authentication (correo y contraseña).
//   2) Agrégalo aquí con lo que va a escribir en la página.
//   3) Lo que de verdad abre o cierra los datos son las reglas de Firestore: ahí también va su correo.
// panel: ve el panel completo. id: su ID de asesor o de supervisor; con él se firma lo que cambia y es quien es en el chat.
// soloTiempos: solo ve super/tiempos.html (quién está conectado y sus tiempos). Nada de Documento OMT ni del panel.
// =====================================================================
export const SUPERVISOR_ID = '17620';
export const CUENTAS = {
    '17620': { correo: '17620@omt.godsplan.site', pagina: 'super/dash.html', panel: true, id: '17620', nombre: 'Luis Ortiz', puesto: 'Supervisor' },
    'ALEJANDRA': { correo: 'alejandra@omt.godsplan.site', pagina: 'super/dash.html', panel: true, id: '17884', nombre: 'Alejandra Torres', puesto: 'Team leader' },
    'NORMA': { correo: 'norma@omt.godsplan.site', pagina: 'super/tiempos.html', soloTiempos: true }
};
export const cuentaDe = (correo) => Object.values(CUENTAS).find(c => c.correo === String(correo || '').toLowerCase()) || null;
/** La cuenta del panel de ese ID (supervisor o team leader), o null si es asesor */
export const cuentaDeId = (id) => Object.values(CUENTAS).find(c => c.panel && c.id === String(id)) || null;
/** { ID: puesto } de quienes no son solo asesores: es lo que ven los demás junto a su nombre */
export const PUESTOS = Object.fromEntries(Object.values(CUENTAS).filter(c => c.panel).map(c => [c.id, c.puesto]));
/** Lo que escribe en la pantalla de entrada la cuenta de ese ID */
export const usuarioDe = (id) => Object.keys(CUENTAS).find(k => CUENTAS[k].panel && CUENTAS[k].id === String(id)) || '';

let dentro = null;
/** Páginas del panel: devuelve la cuenta si puede verlas; si no, la manda a la entrada. Pone su nombre y su puesto en el menú. */
export function entrarPanel(u, inicio = '../index.html') {
    const c = u && cuentaDe(u.email);
    if (!c?.panel) { location.replace(inicio); return null; }
    if (dentro && dentro.id !== c.id) { location.reload(); return null; } // cambió la cuenta con la página abierta
    dentro = c; window.vestirPanel?.({ id: c.id, nombre: c.nombre, puesto: c.puesto }); return c;
}
/** Quién hizo el cambio: va en todo lo que se guarda desde el panel */
export const firmaDe = (c) => c ? { editado_por_id: c.id, editado_por_nombre: c.nombre, editado_por_puesto: c.puesto } : {};
/** De un registro: la cuenta que lo ajustó, o null si nadie lo tocó. Lo de antes de las firmas es del supervisor. */
export function quienAjusto(r) {
    if (!r || !(r.editado_por_supervisor || r.agregado_por_supervisor || r.cerrado_por_supervisor)) return null;
    return cuentaDeId(r.editado_por_id) || CUENTAS[SUPERVISOR_ID];
}
/** Marca esta computadora como "solo tiempos" para que el Documento OMT ni siquiera alcance a pintarse */
export const marcarSoloTiempos = (si) => { try { if (si) { localStorage.setItem('soloTiempos', '1'); localStorage.removeItem('asesorDashboard'); } else localStorage.removeItem('soloTiempos'); } catch (e) {} };
