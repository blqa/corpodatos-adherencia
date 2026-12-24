// =====================================================================
// QUIÉN ENTRA CON CONTRASEÑA Y A DÓNDE
// Para dar de alta a alguien más:
//   1) Crea su usuario en Firebase → Authentication (correo y contraseña).
//   2) Agrégalo aquí con el ID que va a escribir en la página.
// soloTiempos: solo ve super/tiempos.html (quién está conectado y sus tiempos). Nada de Documento OMT ni del panel.
// =====================================================================
export const CUENTAS = {
    '17620': { correo: '17620@omt.godsplan.site', pagina: 'super/dash.html' },
    'NORMA': { correo: 'norma@omt.godsplan.site', pagina: 'super/tiempos.html', soloTiempos: true }
};
export const cuentaDe = (correo) => Object.values(CUENTAS).find(c => c.correo === String(correo || '').toLowerCase()) || null;
/** Marca esta computadora como "solo tiempos" para que el Documento OMT ni siquiera alcance a pintarse */
export const marcarSoloTiempos = (si) => { try { if (si) { localStorage.setItem('soloTiempos', '1'); localStorage.removeItem('asesorDashboard'); } else localStorage.removeItem('soloTiempos'); } catch (e) {} };
