// =====================================================================
// ¿De qué día es una sesión (sesiones_activas)? Una sola cuenta para todo el panel y la página del asesor.
// La extensión guarda la fecha como la escribe cada PC: 31/12/2026 en español, 12/31/2026 en inglés. La página la guarda AAAA-MM-DD.
// Aquí se entienden las tres sin importar el idioma de este navegador. No comparar sesion.fecha con toLocaleDateString().
// =====================================================================
const pad = (n) => String(n).padStart(2, '0');
const iso = (a, m, d) => `${a}-${pad(m)}-${pad(d)}`;

/** El día de una hora (ms), en la hora de esta PC: AAAA-MM-DD. Así se guarda siempre la fecha de una sesión */
export const isoDia = (ms = Date.now()) => { const f = new Date(ms); return iso(f.getFullYear(), f.getMonth() + 1, f.getDate()); };

/** Lo último que pasó en la sesión: sale de sus propias horas, que no dependen del idioma */
const ultimaHora = (s) => Math.max(0, ...[s.primeraConexion, s.tiempoInicioEstado, s.desconectadoEn, s.ultimaDesconexion, s.editado_por_supervisor].map(x => +x || 0));

/** El día de la sesión en AAAA-MM-DD, o null si no trae fecha */
export function diaSesion(s) {
    if (!s?.fecha) return null;
    const p = (String(s.fecha).match(/\d+/g) || []).map(Number), h = ultimaHora(s), deHora = h ? isoDia(h) : null;
    if (p.length !== 3) return deHora;
    if (p[0] > 31) return iso(...p);
    const [x, y, a] = p, L = [];
    if (y <= 12) L.push(iso(a, y, x)); // día/mes
    if (x <= 12) L.push(iso(a, x, y)); // mes/día
    // 2/1/2027 puede ser 2 de enero o 1 de febrero: deciden las horas de la sesión. Si no trae horas, día/mes, como las PCs del trabajo
    return L.length ? L.find(k => k === deHora) || L[0] : deHora;
}
export const sesionDeHoy = (s, ahora = Date.now()) => diaSesion(s) === isoDia(ahora);
