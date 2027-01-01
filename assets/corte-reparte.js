// =====================================================================
// MI CORTE: lo reparte. Va en las páginas del panel del supervisor y no se ve.
// Cuando la RUTINA DIARIA sube datos nuevos a "operaciones", hace las cuentas (corte-cuentas.js) y deja a cada asesor solo lo suyo:
//   mi_corte/{ID}   su corte. Lo lee nada más su dueño, entrando con el PIN de su chat (reglas de Firestore)
//   config/corte    { v, hasta, hecho }: hasta qué día hay datos. Es público y no lleva nombres ni datos de nadie
// Solo trabaja con la cuenta del supervisor. Si ya repartió lo último, no vuelve a leer las hojas.
// =====================================================================
import { getApps } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { collection, doc, getDoc, getDocs, getFirestore, onSnapshot, setDoc, writeBatch } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { repartir, VERSION } from "./corte-cuentas.js?v=20270101co";

const SUPER = '17620@omt.godsplan.site', HOJAS = ['ADH_SEM', 'CATALOGO', 'CONFIG', 'HOY', 'ROL', 'CORTE_SEM', 'CORTE_QNA'];
let db = null, indice = null, dejar = null, corriendo = false, otra = false, ultimo = 0;

// ---------- Cómo va: lo enseña la página de Operaciones ----------
/** e: '' (todavía no se sabe), 'listo', 'reglas' (falta publicarlas), 'sin' (el Excel no trae con qué) o 'error' · hasta · avisos: [texto] */
let estado = { e: '', hasta: '', avisos: [] };
const oyentes = new Set();
const pon = (x) => { estado = { hasta: '', avisos: [], ...x }; oyentes.forEach(f => f(estado)); };
export const oirReparto = (f) => { oyentes.add(f); f(estado); return () => oyentes.delete(f); };
// Los avisos llevan nombres: se quedan en esta computadora, no en Firebase
const guardar = (hecho, avisos) => { try { localStorage.setItem('corteAvisos', JSON.stringify({ hecho, avisos })); } catch (e) {} };
const guardados = (hecho) => { try { const g = JSON.parse(localStorage.getItem('corteAvisos')); return g?.hecho === hecho ? g.avisos : []; } catch (e) { return []; } };

const mesAntes = (m) => { const [a, n] = m.split('-').map(Number); return n === 1 ? `${a - 1}-12` : `${a}-${String(n - 1).padStart(2, '0')}`; };
const hoja = async (clave) => { const s = await getDoc(doc(db, 'operaciones', clave)); return s.exists() ? JSON.parse(s.data().j) : null; };

async function trabaja() {
    const { mes, hecho } = indice, marcaDoc = doc(db, 'config', 'corte'), marca = (await getDoc(marcaDoc)).data();
    if (marca?.v === VERSION && marca.hecho === hecho) return pon({ e: 'listo', hasta: marca.hasta, avisos: guardados(hecho) });
    const previos = {};
    try { (await getDocs(collection(db, 'mi_corte'))).forEach(d => { previos[d.id] = d.data(); }); }
    catch (e) { if (e?.code === 'permission-denied') return pon({ e: 'reglas' }); throw e; }
    const [este, pasado, ...H] = await Promise.all([`${mes}~ASISTENCIA`, `${mesAntes(mes)}~ASISTENCIA`, ...HOJAS.map(h => `${mes}~${h}`)].map(hoja));
    const R = repartir({ hojas: Object.fromEntries(HOJAS.map((h, i) => [h, H[i]])), asistencias: [este, pasado].filter(Boolean), previos, hecho });
    if (!Object.keys(R.docs).length) return pon({ e: 'sin', avisos: R.avisos });
    // Si volvió a subir un mes ya cerrado, se queda lo más nuevo
    if (marca?.hasta && R.hasta < marca.hasta) { await setDoc(marcaDoc, { v: VERSION, hecho }, { merge: true }); guardar(hecho, []); return pon({ e: 'listo', hasta: marca.hasta }); }
    const b = writeBatch(db); // todo junto: o les llega a todos o a nadie
    Object.entries(R.docs).forEach(([id, x]) => b.set(doc(db, 'mi_corte', id), JSON.parse(JSON.stringify(x)))); // Firestore no acepta "undefined"
    b.set(marcaDoc, { v: VERSION, hasta: R.hasta, hecho });
    await b.commit(); guardar(hecho, R.avisos); pon({ e: 'listo', hasta: R.hasta, avisos: R.avisos });
}
async function reparte() {
    if (corriendo) { otra = true; return; }
    corriendo = true; ultimo = Date.now();
    try {
        do { otra = false; if (indice?.hecho && indice.mes) await (navigator.locks ? navigator.locks.request('corte-reparte', trabaja) : trabaja()); } while (otra); // con varias pestañas del panel abiertas, lo hace una
    } catch (e) { console.error('mi corte', e); pon({ e: 'error' }); }
    corriendo = false;
}

/** La página ya abre Firebase: se usa esa misma conexión */
async function conexion() { for (let i = 0; i < 100; i++) { const a = getApps()[0]; if (a) return a; await new Promise(r => setTimeout(r, 200)); } return null; }
conexion().then(app => {
    if (!app) return; db = getFirestore(app);
    onAuthStateChanged(getAuth(app), (u) => {
        dejar?.(); dejar = null; if (u?.email !== SUPER) return;
        dejar = onSnapshot(doc(db, 'operaciones', 'indice'), (s) => { const x = s.data(); if (!x || (x.hecho === indice?.hecho && x.mes === indice?.mes)) return; indice = x; reparte(); }, (e) => console.warn('mi corte', e));
    });
    // Después de publicar las reglas basta con volver a esta pestaña
    document.addEventListener('visibilitychange', () => { if (!document.hidden && /reglas|error/.test(estado.e) && Date.now() - ultimo > 4000) reparte(); });
});
