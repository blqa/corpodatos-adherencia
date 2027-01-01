// =====================================================================
// QUIÉN ENTRA CON CONTRASEÑA, A DÓNDE Y CON QUÉ PUESTO
//  - Supervisor y Norma: cuentas fijas, aquí abajo.
//  - Team leaders: los nombra y los quita el supervisor en Personal (super/agentes.html). Quedan en la colección "puestos":
//      puestos/{ID} = { activo, nombre, puesto, v, desde, hasta }
//    Entran con su ID y el PIN de su chat (la cuenta <id>.<v>@chat.omt.godsplan.site). "v" es la cuenta que tenía al nombrarlo:
//    si le reinician el PIN, el puesto no sirve hasta que el supervisor lo confirme otra vez.
// Lo que de verdad abre o cierra los datos son las reglas de Firestore (función liderVigente); aquí solo se decide qué se ve.
// panel: ve el panel completo. id: con él se firma lo que cambia y es quien es en el chat.
// soloTiempos: solo ve super/tiempos.html (quién está conectado y sus tiempos). Nada de Documento OMT ni del panel.
// =====================================================================
export const SUPERVISOR_ID = '17620', LIDER = 'Team leader';
export const CUENTAS = {
    '17620': { correo: '17620@omt.godsplan.site', pagina: 'super/dash.html', panel: true, id: '17620', nombre: 'Luis Ortiz', puesto: 'Supervisor' },
    'NORMA': { correo: 'norma@omt.godsplan.site', pagina: 'super/tiempos.html', soloTiempos: true }
};
// Mientras no se publiquen las reglas con "puestos" vale la cuenta fija de antes. Con las nuevas ya no abre nada.
const ANTES = { correo: 'alejandra@omt.godsplan.site', pagina: 'super/dash.html', panel: true, id: '17884', nombre: 'Alejandra Torres', puesto: LIDER };
const DOMINIO = 'chat.omt.godsplan.site', DE_CHAT = /^([a-z0-9]+)\.(\d+)@chat\.omt\.godsplan\.site$/;
/** Nombre sin nada que pueda volverse código al pintarlo: las firmas vienen de Firestore */
export const limpio = (s) => String(s ?? '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
const correoDe = (u) => String(u?.email || (typeof u === 'string' ? u : '')).toLowerCase();
const guarda = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const lee = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

// ---------- Los puestos, en vivo ----------
/** { ID: puesto } de quienes no son solo asesores: es lo que ven los demás junto a su nombre. Es siempre el mismo objeto y se actualiza solo */
export const PUESTOS = { [SUPERVISOR_ID]: 'Supervisor' };
let reglas = null, docs = {}, arranco = false, avisaListos; // reglas: 'nuevas' (ya hay puestos), 'antes' o null (todavía no se sabe)
const oyentes = new Set(), listos = new Promise(r => { avisaListos = r; });
function ponerPuestos(ids) { Object.keys(PUESTOS).forEach(k => { if (k !== SUPERVISOR_ID) delete PUESTOS[k]; }); ids.forEach(id => { PUESTOS[id] = LIDER; }); }
try { ponerPuestos(JSON.parse(lee('puestosVistos') || '[]').map(String).filter(x => /^[A-Z0-9]{1,12}$/.test(x))); } catch (e) {} // los de la última vez, para que no parpadeen al abrir
function avisar() {
    const ids = reglas === 'antes' ? [ANTES.id] : Object.keys(docs).filter(id => docs[id].activo === true);
    ponerPuestos(ids); guarda('puestosVistos', JSON.stringify(ids)); avisaListos();
    oyentes.forEach(f => { try { f(); } catch (e) { console.error(e); } });
}
/** Llama a cb cada vez que cambian los puestos. La página ya debe tener abierto Firebase */
export function oirPuestos(cb) {
    if (cb) { oyentes.add(cb); if (reglas) setTimeout(cb); }
    if (!arranco) {
        arranco = true;
        import('https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js').then(({ getFirestore, collection, onSnapshot }) => onSnapshot(collection(getFirestore(), 'puestos'), { includeMetadataChanges: true }, (s) => {
            if (s.metadata.fromCache && s.empty) return; // todavía no contesta Firebase
            const nuevo = {}; s.forEach(d => { nuevo[d.id] = d.data(); });
            if (reglas === 'nuevas' && JSON.stringify(nuevo) === JSON.stringify(docs)) return;
            reglas = 'nuevas'; docs = nuevo; avisar();
        }, (e) => { if (e?.code === 'permission-denied') { reglas = 'antes'; docs = {}; avisar(); } else console.error('puestos', e); })).catch(e => { console.error('puestos', e); arranco = false; });
    }
    return () => oyentes.delete(cb);
}
/** Espera a saber quién tiene puesto */
export const puestosListos = () => { oirPuestos(); return listos; };
/** ¿Ya están publicadas las reglas que dejan nombrar team leaders? null: todavía no se sabe */
export const conPuestos = () => reglas && reglas === 'nuevas';
/** Lo guardado de cada team leader, también de los que ya no lo son */
export const lideres = () => docs;

// ---------- Cuentas ----------
const deLider = (id, d) => ({ correo: `${id.toLowerCase()}.${d.v}@${DOMINIO}`, pagina: 'super/dash.html', panel: true, pin: true, id, nombre: limpio(d.nombre) || id, puesto: LIDER });
const liderDe = (id) => reglas === 'nuevas' && docs[id]?.activo === true ? deLider(id, docs[id]) : null;
/** La cuenta de ese correo (o usuario de Firebase), o null si es asesor. Para un team leader hay que esperar antes a puestosListos() */
export function cuentaDe(u) {
    const correo = correoDe(u); if (!correo) return null;
    const fija = Object.values(CUENTAS).find(c => c.correo === correo); if (fija) return fija;
    if (correo === ANTES.correo) return reglas === 'antes' ? ANTES : null;
    const m = DE_CHAT.exec(correo), c = m && liderDe(m[1].toUpperCase()); return c && c.correo === correo ? c : null;
}
/** Igual que cuentaDe, pero espera a los puestos solo si hacen falta: el supervisor entra sin esperar */
export async function saberCuenta(u) { const c = correoDe(u); if (!c) return null; if (c === ANTES.correo || DE_CHAT.test(c)) await puestosListos(); return cuentaDe(c); }
/** La cuenta del panel de ese ID (supervisor o team leader), o null si es asesor */
export const cuentaDeId = (id) => Object.values(CUENTAS).find(c => c.panel && c.id === String(id)) || (reglas === 'antes' && String(id) === ANTES.id ? ANTES : liderDe(String(id)));
/** La cuenta que abre lo que escribió en la pantalla de entrada: 17620, NORMA o el ID de un team leader */
export const cuentaDeUsuario = (txt) => { const t = String(txt || '').trim().toUpperCase(); return CUENTAS[t] || (t === 'ALEJANDRA' && reglas !== 'nuevas' ? ANTES : liderDe(t)); };
/** Lo que escribe en la pantalla de entrada la cuenta de ese ID */
export const usuarioDe = (id) => reglas === 'antes' && String(id) === ANTES.id ? 'ALEJANDRA' : String(id);
/** Cómo guarda Firebase la contraseña: el PIN del chat lleva su envoltura (chat/datos.js) */
export const claveDe = (cuenta, txt) => cuenta?.pin ? `omt-${txt}-chat` : txt;
/** En el panel se entra con el PIN aunque el chat ya esté abierto en esa computadora. Se pide una vez en cada una */
export const pusoPin = (c) => !c?.pin || lee('panelPin') === c.correo;
export const marcarPin = (c) => guarda('panelPin', c?.pin ? c.correo : null);

let dentro = null, vigilo = false;
const fuera = (inicio, aviso = '', usuario = '') => {
    try { if (aviso) sessionStorage.setItem('avisoEntrada', aviso); if (usuario) sessionStorage.setItem('pideUsuario', usuario); sessionStorage.removeItem('panelQuien'); } catch (e) {}
    if (usuario) guarda('asesorDashboard', null); location.replace(inicio); return null;
};
/** Páginas del panel: devuelve la cuenta si puede verlas; si no, la manda a la entrada. Pone su nombre y su puesto en el menú. */
export async function entrarPanel(u, inicio = '../index.html') {
    const c = await saberCuenta(u);
    if (!c?.panel) { if (!u) marcarPin(null); return fuera(inicio, correoDe(u) === ANTES.correo ? 'Tu entrada cambió: ahora es con tu ID y el PIN de tu chat.' : ''); }
    if (!pusoPin(c)) return fuera(inicio, '', c.id);
    if (dentro && dentro.id !== c.id) { location.reload(); return null; } // cambió la cuenta con la página abierta
    dentro = c; window.vestirPanel?.({ id: c.id, nombre: c.nombre, puesto: c.puesto });
    // Si el supervisor le quita el puesto mientras tiene el panel abierto, sale en ese momento
    if (!vigilo) { vigilo = true; oirPuestos(() => { if (dentro && !cuentaDe(dentro.correo)) { dentro = null; marcarPin(null); fuera(inicio, 'Ya no tienes acceso al panel. Entra con tu ID para ver tu página.'); } }); }
    return c;
}

// ---------- Firmas ----------
/** Quién hizo el cambio: va en todo lo que se guarda desde el panel */
export const firmaDe = (c) => c ? { editado_por_id: c.id, editado_por_nombre: c.nombre, editado_por_puesto: c.puesto } : {};
/** Una firma guardada: dice quién fue y con qué puesto, aunque hoy ya no lo tenga */
export function quienFue(id, nombre, puesto) {
    id = limpio(id); if (!id || id === SUPERVISOR_ID) return CUENTAS[SUPERVISOR_ID];
    return { id, nombre: limpio(nombre) || limpio(docs[id]?.nombre) || (id === ANTES.id ? ANTES.nombre : id), puesto: limpio(puesto) || LIDER };
}
/** De un registro: quien lo ajustó, o null si nadie lo tocó. Lo de antes de las firmas es del supervisor. */
export function quienAjusto(r) {
    if (!r || !(r.editado_por_supervisor || r.agregado_por_supervisor || r.cerrado_por_supervisor)) return null;
    return quienFue(r.editado_por_id, r.editado_por_nombre, r.editado_por_puesto);
}
/** Marca esta computadora como "solo tiempos" para que el Documento OMT ni siquiera alcance a pintarse */
export const marcarSoloTiempos = (si) => { try { if (si) { localStorage.setItem('soloTiempos', '1'); localStorage.removeItem('asesorDashboard'); } else localStorage.removeItem('soloTiempos'); } catch (e) {} };
