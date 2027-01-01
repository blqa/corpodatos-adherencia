// =====================================================================
// Chat OMT · de dónde salen y a dónde van los datos
//   - crearFirebase(): el de verdad (proyecto tratocom-d38e7, el mismo de la página)
//   - crearDemo(): una plantilla inventada en memoria, para ver el diseño sin tocar Firebase (?demo=1)
// Las dos tienen las mismas funciones; chat.js no sabe cuál está usando.
// =====================================================================
import { cuentaDe, cuentaDeId, oirPuestos, PUESTOS, puestosListos } from '../assets/cuentas.js?v=20270101tl';
export const SUPER = '17620', SUPER_CORREO = cuentaDeId(SUPER).correo, SUPER_NOMBRE = cuentaDeId(SUPER).nombre;
export const DOMINIO = 'chat.omt.godsplan.site';
export const salaPrivada = (a, b) => 'p__' + [a, b].sort().join('__');
export const otroDe = (sala, yo) => sala.split('__').slice(1).find(x => x !== yo) || null;
const ms = (t) => t?.toMillis ? t.toMillis() : (typeof t === 'number' ? t : t instanceof Date ? t.getTime() : null);

// =====================================================================
// FIREBASE
// =====================================================================
export async function crearFirebase() {
    const V = 'https://www.gstatic.com/firebasejs/11.6.1/';
    const [{ initializeApp }, F, A] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-firestore.js'), import(V + 'firebase-auth.js')]);
    const { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, deleteField, collection, query, where, orderBy, limit, onSnapshot, serverTimestamp, writeBatch, terminate, clearIndexedDbPersistence } = F;
    const app = initializeApp({
        apiKey: "AIzaSyBKYconuZXn53Eb4EJFsHj4rYaO0eK6liQ", authDomain: "tratocom-d38e7.firebaseapp.com", projectId: "tratocom-d38e7",
        storageBucket: "tratocom-d38e7.firebasestorage.app", messagingSenderId: "205037546432", appId: "1:205037546432:web:b5bce8294aba3fa8cfb625"
    });
    // Lo escrito se guarda en la computadora: si se va el internet o recargan la página antes de que vuelva, se manda solo al regresar
    let db; try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); } catch (e) { db = getFirestore(app); }
    const auth = A.getAuth(app);
    const EST = { serverTimestamps: 'estimate' };
    let yo = null;
    // Asesor: <id>.<v>@chat.omt.godsplan.site; v sube cuando el supervisor le reinicia el PIN (la cuenta anterior deja de servir)
    const reintentar = async (f, n = 5) => { for (let i = 0; ; i++) { try { return await f(); } catch (e) { if (e?.code !== 'permission-denied' || i >= n - 1) throw e; await new Promise(r => setTimeout(r, 600 * (i + 1))); await auth.currentUser?.getIdToken(true).catch(() => {}); } } };
    const leer = (u) => { const c = String(u?.email || '').toLowerCase(); const p = cuentaDe(c); if (p?.panel) return { id: p.id, v: p.pin ? +/\.(\d+)@/.exec(c)[1] : null, manda: true }; const m = /^([a-z0-9]+)\.(\d+)@/.exec(c); return m && c.endsWith('@' + DOMINIO) ? { id: m[1].toUpperCase(), v: +m[2] } : null; };
    const correoDe = (id, v) => id === SUPER ? SUPER_CORREO : `${String(id).toLowerCase()}.${v || 0}@${DOMINIO}`;
    const clave = (id, pin) => id === SUPER ? pin : `omt-${pin}-chat`; // Firebase pide 6 letras como mínimo; el PIN puede ser de 4
    const lista = (snap) => { const L = []; snap.forEach(d => L.push({ id: d.id, ...d.data(EST) })); return L; };

    /** Las reglas nuevas (v2) dejan leer chat_config; las de antes no. Sin ellas el chat sigue igual que antes, sin respuestas, reacciones ni lo demás */
    let v2 = null;
    const conV2 = async () => { if (v2) return true; try { await getDoc(doc(db, 'chat_config', 'version')); v2 = true; } catch (e) { v2 = e?.code === 'permission-denied' ? false : null; } return !!v2; };
    const campos = (sala) => sala === 'general' ? ['tipo', 'ultimo', 'actualizado'] : ['tipo', 'miembros', 'ultimo', 'actualizado'];
    return {
        demo: false,
        conV2,
        /** ID → puesto de quienes no son solo asesores. Cambia solo cuando el supervisor nombra o quita a un team leader */
        puestos: PUESTOS, oirPuestos,
        /** cb(usuario o null). usuario = { id, esSuper }. esSuper: entró con cuenta del panel (supervisor o team leader) y maneja el chat. Una cuenta que no es del chat cuenta como "nadie" */
        alCambiarSesion(cb) {
            let u0 = null, turno = 0; const ver = () => { const x = u0 && leer(u0); yo = x ? { id: x.id, v: x.v, esSuper: !!x.manda } : null; cb(yo, u0); };
            A.onAuthStateChanged(auth, async (u) => { const t = ++turno; u0 = u; if (u && u.email !== SUPER_CORREO) await Promise.race([puestosListos(), new Promise(r => setTimeout(r, 2500))]); if (t === turno) ver(); });
            oirPuestos(() => { if (u0 && !!leer(u0)?.manda !== !!yo?.esSuper) ver(); }); // lo nombraron o le quitaron el puesto con el chat abierto
        },
        async existeId(id) { if (id === SUPER) return true; try { return (await getDoc(doc(db, 'operadores', id))).exists(); } catch (e) { return false; } },
        /** { v, creada }: v es la cuenta vigente; creada, si ya puso su PIN. 'sinReglas' si Firebase todavía no tiene las reglas */
        async cuenta(id) { if (id === SUPER) return { v: 0, creada: true }; try { const d = await getDoc(doc(db, 'chat_cuentas', id)); return d.exists() ? { v: +d.data().v || 0, creada: !!d.data().creada } : { v: 0, creada: false }; } catch (e) { return e?.code === 'permission-denied' ? 'sinReglas' : null; } },
        async entrar(id, pin, v) { await A.signInWithEmailAndPassword(auth, correoDe(id, v), clave(id, pin)); },
        async crear(id, pin, v) {
            // Si la cuenta ya se había hecho (se cortó a la mitad la otra vez), se entra con ese mismo PIN
            try { await A.createUserWithEmailAndPassword(auth, correoDe(id, v), clave(id, pin)); }
            catch (e) { if (e?.code !== 'auth/email-already-in-use') throw e; await A.signInWithEmailAndPassword(auth, correoDe(id, v), clave(id, pin)); }
            await this.marcarCreada(id, v).catch(e => console.warn('chat_cuentas', e));
        },
        marcarCreada(id, v) { return reintentar(() => setDoc(doc(db, 'chat_cuentas', id), { v, creada: true })); },
        /** Justo después de entrar, Firestore a veces todavía no tiene la sesión nueva: se renueva y ya */
        refrescar: () => auth.currentUser?.getIdToken(true).catch(() => {}),
        /** Al salir se borra lo guardado en esta computadora (otra persona puede usarla después) y se recarga limpio */
        async salir() { await A.signOut(auth).catch(() => {}); try { await terminate(db); await clearIndexedDbPersistence(db); } catch (e) {} try { Object.keys(localStorage).filter(k => k.startsWith('chatBorr:')).forEach(k => localStorage.removeItem(k)); } catch (e) {} location.reload(); },
        async equipo() {
            const L = [];
            (await getDocs(collection(db, 'operadores'))).forEach(d => { if (d.id === SUPER) return; const o = d.data(); L.push({ id: d.id, nombre: o.nombreCorto || o.nombre || d.id, completo: o.nombre || '' }); });
            return L.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        },
        oirPerfiles(cb, mal) { return onSnapshot(collection(db, 'chat_perfiles'), (s) => { const o = {}; s.forEach(d => o[d.id] = d.data()); cb(o); }, mal); },
        async miPerfil() { const d = await getDoc(doc(db, 'chat_perfiles', yo.id)); return d.exists() ? d.data() : null; },
        guardarPerfil: (p) => reintentar(() => setDoc(doc(db, 'chat_perfiles', yo.id), { foto: p.foto || '', figura: p.figura || '', color: p.color || '', actualizado: Date.now() }), 3),
        oirLecturas(cb, mal) { return onSnapshot(doc(db, 'chat_lecturas', yo.id), (d) => cb(d.exists() ? d.data().salas || {} : {}), mal); },
        marcarSala: (sala, t = Date.now()) => reintentar(() => setDoc(doc(db, 'chat_lecturas', yo.id), { salas: { [sala]: t } }, { merge: true }), 3),
        /** Su propia cuenta del chat: si el supervisor le reinicia el PIN mientras está dentro, se entera al momento */
        oirCuenta: (id, cb, mal) => onSnapshot(doc(db, 'chat_cuentas', id), (d) => cb(d.exists() ? { v: +d.data().v || 0, creada: !!d.data().creada } : null), mal),
        /** Todas las conversaciones que puedo ver: { id: { tipo, miembros, ultimo: { de, texto, ts } } } */
        oirSalas(cb, mal) {
            const partes = {}, pares = {}, avisar = () => { if (yo.id === SUPER || (partes.a && partes.b)) cb({ ...pares, ...partes.a, ...partes.b }); }; // con las dos listas: si no, al cargar todo parecía nuevo
            const poner = (k) => (s) => { partes[k] = {}; s.forEach(d => { const x = d.data(EST); partes[k][d.id] = { ...x, ultimo: x.ultimo ? { ...x.ultimo, ts: ms(x.ultimo.ts) } : null }; }); avisar(); };
            const fuera = []; let cerrado = false;
            if (yo.id === SUPER) fuera.push(onSnapshot(query(collection(db, 'chat_salas'), orderBy('actualizado', 'desc'), limit(200)), poner('a'), mal));
            else {
                fuera.push(onSnapshot(doc(db, 'chat_salas', 'general'), (d) => { partes.a = d.exists() ? { general: (() => { const x = d.data(EST); return { ...x, ultimo: x.ultimo ? { ...x.ultimo, ts: ms(x.ultimo.ts) } : null }; })() } : {}; avisar(); }, mal));
                fuera.push(onSnapshot(query(collection(db, 'chat_salas'), where('miembros', 'array-contains', yo.id)), poner('b'), mal));
                // El team leader también ve los chats entre asesores. Los privados del supervisor no: las reglas no los dejan leer, por eso se piden uno por uno y no la lista completa.
                if (yo.esSuper) this.equipo().then(L => {
                    if (cerrado) return; const ids = L.map(x => x.id).filter(x => x !== yo.id && x !== SUPER);
                    ids.forEach((a, i) => ids.slice(i + 1).forEach(b => { const k = salaPrivada(a, b); fuera.push(onSnapshot(doc(db, 'chat_salas', k), (d) => { if (!d.exists()) { if (pares[k]) { delete pares[k]; avisar(); } return; } const x = d.data(EST); pares[k] = { ...x, ultimo: x.ultimo ? { ...x.ultimo, ts: ms(x.ultimo.ts) } : null }; avisar(); }, (e) => console.warn('sala', e))); }));
                }).catch(e => console.warn('chats del equipo', e));
            }
            return () => { cerrado = true; fuera.forEach(f => f()); };
        },
        /** Los últimos "cuantos" mensajes (de más, se piden con "Ver mensajes anteriores"): así abrir una conversación gasta poco de Firebase */
        oirMensajes(sala, cb, mal, cuantos = 80) {
            return onSnapshot(query(collection(db, 'chat_salas', sala, 'mensajes'), orderBy('ts', 'desc'), limit(cuantos)),
                (s) => { const L = []; s.forEach(d => L.push({ id: d.id, ...d.data(EST), pend: d.metadata.hasPendingWrites })); cb(L.map(m => ({ ...m, ts: ms(m.ts) ?? Date.now(), editado: ms(m.editado) })).reverse()); }, mal);
        },
        /** El mensaje y el "último mensaje" de la conversación van juntos. La conversación se escribe completa (igual si ya existe):
         *  así no hay que preguntar antes si existe y el mensaje sale al instante, también con internet lento. */
        enviar(sala, texto, extra = {}) {
            const msg = doc(collection(db, 'chat_salas', sala, 'mensajes')); // el mismo id en cada intento: no se duplica
            if (v2) return this._enviarV2(sala, texto, extra, msg);
            const ultimo = () => ({ de: yo.id, texto: texto.slice(0, 160), ts: serverTimestamp() });
            const sala_ = () => sala === 'general' ? { tipo: 'general', ultimo: ultimo(), actualizado: serverTimestamp() } : { tipo: 'privado', miembros: sala.split('__').slice(1), ultimo: ultimo(), actualizado: serverTimestamp() };
            return reintentar(() => { const b = writeBatch(db); b.set(msg, { de: yo.id, texto, ts: serverTimestamp() }); b.set(doc(db, 'chat_salas', sala), sala_(), { mergeFields: campos(sala) }); return b.commit(); }, 2)
                // A veces Firebase rechaza los dos juntos y sí deja uno por uno (pasó en las pruebas justo después de reiniciar un PIN)
                .catch(async (e) => {
                    if (e?.code !== 'permission-denied') throw e;
                    await reintentar(() => setDoc(doc(collection(db, 'chat_salas', sala, 'mensajes'), msg.id + 'b'), { de: yo.id, texto, ts: serverTimestamp() }), 3);
                    await reintentar(() => setDoc(doc(db, 'chat_salas', sala), sala_(), { mergeFields: campos(sala) }), 3).catch(x => console.warn('chat: el mensaje salió pero no se actualizó la lista', x));
                });
        },
        /** Con las reglas nuevas: respuesta a un mensaje y menciones. La sala se escribe solo en sus campos, para no borrar el mensaje fijado ni los vistos */
        _enviarV2(sala, texto, extra, msg) {
            const m = { de: yo.id, texto, ts: serverTimestamp() };
            if (extra.resp) m.resp = { id: String(extra.resp.id), de: String(extra.resp.de), texto: String(extra.resp.texto || '').slice(0, 140) };
            if (extra.menciona?.length) m.menciona = extra.menciona.slice(0, 20);
            const ultimo = { de: yo.id, texto: texto.slice(0, 160), ts: serverTimestamp(), ...(m.menciona ? { menciona: m.menciona } : {}), ...(m.resp && m.resp.de !== yo.id ? { respA: m.resp.de } : {}) };
            const s = sala === 'general' ? { tipo: 'general', ultimo, actualizado: serverTimestamp() } : { tipo: 'privado', miembros: sala.split('__').slice(1), ultimo, actualizado: serverTimestamp() };
            return reintentar(() => { const b = writeBatch(db); b.set(msg, m); b.set(doc(db, 'chat_salas', sala), s, { mergeFields: campos(sala) }); return b.commit(); }, 3)
                .catch(async (e) => {
                    if (e?.code !== 'permission-denied') throw e;
                    await reintentar(() => setDoc(doc(collection(db, 'chat_salas', sala, 'mensajes'), msg.id + 'b'), m), 3);
                    await reintentar(() => setDoc(doc(db, 'chat_salas', sala), s, { mergeFields: campos(sala) }), 3).catch(x => console.warn('chat: el mensaje salió pero no se actualizó la lista', x));
                });
        },
        /** Corregir un mensaje propio. Si es el último de la conversación, también la vista previa de la lista */
        async editar(sala, id, texto, esUltimo) {
            await reintentar(() => updateDoc(doc(db, 'chat_salas', sala, 'mensajes', id), { texto, editado: serverTimestamp() }), 3);
            if (esUltimo) updateDoc(doc(db, 'chat_salas', sala), { ultimo: { de: yo.id, texto: texto.slice(0, 160), ts: esUltimo.ts ? new Date(esUltimo.ts) : serverTimestamp() } }).catch(() => {});
        },
        /** Borrar un mensaje propio: queda "Mensaje borrado" para que las respuestas sigan teniendo sentido */
        async borrarMio(sala, id, esUltimo) {
            await reintentar(() => updateDoc(doc(db, 'chat_salas', sala, 'mensajes', id), { texto: '', borrado: true, editado: serverTimestamp() }), 3);
            if (esUltimo) updateDoc(doc(db, 'chat_salas', sala), { ultimo: { de: yo.id, texto: 'Mensaje borrado', ts: esUltimo.ts ? new Date(esUltimo.ts) : serverTimestamp() } }).catch(() => {});
        },
        /** Una reacción por persona; null la quita */
        reaccionar: (sala, id, emoji) => reintentar(() => updateDoc(doc(db, 'chat_salas', sala, 'mensajes', id), { ['reac.' + yo.id]: emoji || deleteField() }), 3),
        /** Fijar un mensaje arriba de la conversación (null lo quita) */
        fijar: (sala, m) => updateDoc(doc(db, 'chat_salas', sala), { fijado: m ? { id: m.id, de: m.de, texto: String(m.texto).slice(0, 200), por: yo.id } : deleteField() }),
        /** En los chats de dos: hasta dónde vio cada quien (la palomita de "Visto") */
        marcarVisto: (sala, t) => updateDoc(doc(db, 'chat_salas', sala), { ['vistos.' + yo.id]: Math.round(t) }).catch(() => {}),
        borrarMensaje: (sala, id) => deleteDoc(doc(db, 'chat_salas', sala, 'mensajes', id)),
        oirDifusiones(cb, mal) {
            const conv = (s) => lista(s).map(d => ({ ...d, ts: ms(d.ts) ?? Date.now(), leidos: Object.fromEntries(Object.entries(d.leidos || {}).map(([k, v]) => [k, ms(v) ?? Date.now()])) }));
            if (yo.esSuper) return onSnapshot(query(collection(db, 'chat_difusiones'), orderBy('ts', 'desc'), limit(100)), (s) => cb(conv(s)), mal);
            const partes = {}, avisar = () => { if (!partes.t || !partes.m) return; const o = {}; [...partes.t, ...partes.m].forEach(d => o[d.id] = d); cb(Object.values(o).sort((a, b) => b.ts - a.ts)); };
            const f1 = onSnapshot(query(collection(db, 'chat_difusiones'), where('para', 'array-contains', 'TODOS')), (s) => { partes.t = conv(s); avisar(); }, mal);
            const f2 = onSnapshot(query(collection(db, 'chat_difusiones'), where('para', 'array-contains', yo.id)), (s) => { partes.m = conv(s); avisar(); }, mal);
            return () => { f1(); f2(); };
        },
        difundir: (texto, para) => setDoc(doc(collection(db, 'chat_difusiones')), { de: yo.id, texto, para, ts: serverTimestamp(), leidos: {} }),
        leerDifusion: (id) => reintentar(() => updateDoc(doc(db, 'chat_difusiones', id), { ['leidos.' + yo.id]: serverTimestamp() }), 3),
        borrarDifusion: (id) => deleteDoc(doc(db, 'chat_difusiones', id)),
        async reiniciarPin(id) { const d = await getDoc(doc(db, 'chat_cuentas', id)); await setDoc(doc(db, 'chat_cuentas', id), { v: (d.exists() ? +d.data().v || 0 : 0) + 1, creada: false }); },
        /** Las cuentas del chat de esos IDs, una por una (las reglas dejan leer de a una, no la lista completa) */
        async cuentas(ids) { const o = {}; await Promise.all(ids.map(async id => { const d = await getDoc(doc(db, 'chat_cuentas', id)); if (d.exists()) o[id] = d.data(); })); return o; }
    };
}

// =====================================================================
// DEMO: nada sale de esta computadora
// =====================================================================
export function crearDemo(comoId = SUPER) {
    const ahora = Date.now(), min = 60000, puestos = { [SUPER]: 'Supervisor', '10544': 'Team leader' }, manda = (id) => !!puestos[id];
    const equipo = [['10231', 'Judith'], ['10544', 'Alejandra'], ['11020', 'Gabriela'], ['11307', 'Janet'], ['11872', 'Citlali'], ['12093', 'Sebastián'], ['12410', 'Alfredo'], ['12677', 'Manuel'], ['12901', 'Diego']].map(([id, nombre]) => ({ id, nombre, completo: nombre }));
    const perfiles = { [SUPER]: { figura: '🎧', color: '#1e3a8a' }, '10231': { figura: '🦊', color: '#c2410c' }, '10544': { figura: '🌙', color: '#6d28d9' }, '11020': { figura: '☕', color: '#047857' }, '11872': { figura: '🐱', color: '#be185d' } };
    const salas = {
        general: { tipo: 'general', ultimo: null },
        [salaPrivada('10231', '10544')]: { tipo: 'privado', miembros: ['10231', '10544'], ultimo: null },
        [salaPrivada(SUPER, '11020')]: { tipo: 'privado', miembros: [SUPER, '11020'].sort(), ultimo: null }
    };
    const msgs = {
        general: [[SUPER, 'Buenos días equipo. Hoy **abrimos 2 a las 7:00**, no se les olvide.', 95], ['10231', 'Buenos días 🙌', 90], ['10544', 'Listas', 88], ['11872', '¿Alguien sabe si ya quedó el ROL de enero?', 30], [SUPER, 'Sí, ya está en el documento OMT: https://omt.godsplan.dev/documento.html', 26]],
        [salaPrivada('10231', '10544')]: [['10231', '¿Me cubres el baño a las 11?', 40], ['10544', 'Va, nomás avísame', 38]],
        [salaPrivada(SUPER, '11020')]: [['11020', 'Luis, ¿puedo cambiar mi descanso del jueves?', 20], [SUPER, 'Déjame revisar el ROL y te digo hoy.', 15]]
    };
    let n = 0; const M = {};
    Object.entries(msgs).forEach(([s, L]) => { M[s] = L.map(([de, texto, hace]) => ({ id: 'm' + n++, de, texto, ts: ahora - hace * min })); salas[s].ultimo = { ...M[s][M[s].length - 1] }; });
    // Para que la demo muestre de todo: una respuesta, reacciones, una mención, un mensaje corregido y uno fijado
    { const G = M.general; G[1].reac = { '10544': '👍', '11020': '👍', '11872': '❤️' }; G[3].reac = { '10231': '🙏' };
      G.splice(4, 0, { id: 'm' + n++, de: '10231', texto: 'Yo tampoco lo encuentro 😅', ts: ahora - 28 * min, resp: { id: G[3].id, de: G[3].de, texto: G[3].texto } });
      G[5].resp = { id: G[3].id, de: G[3].de, texto: G[3].texto }; G[5].reac = { '11872': '🙏', '10231': '✅' };
      G.push({ id: 'm' + n++, de: '10544', texto: '@Citlali también lo subí al grupo de la mañana', ts: ahora - 22 * min, menciona: ['11872'], editado: ahora - 21 * min });
      salas.general.ultimo = { ...G[G.length - 1] }; salas.general.fijado = { id: G[0].id, de: G[0].de, texto: G[0].texto, por: SUPER };
      const P = M[salaPrivada(SUPER, '11020')]; P[1].resp = { id: P[0].id, de: P[0].de, texto: P[0].texto }; salas[salaPrivada(SUPER, '11020')].vistos = { '11020': P[1].ts + 60000 }; }
    const difusiones = [
        { id: 'd1', de: SUPER, texto: '# Junta trimestral\nEl **jueves 31** a las 14:30 en la sala 2.\n- Traigan sus monitoreos\n- _Puntuales_, por favor', para: ['TODOS'], ts: ahora - 120 * min, leidos: { '10231': ahora - 100 * min, '10544': ahora - 99 * min, '11020': ahora - 80 * min } },
        { id: 'd2', de: SUPER, texto: 'Recuerden que el **1 de enero** hay guardia. Revisen su horario en su página.', para: ['10231', '11307', '12093'], ts: ahora - 300 * min, leidos: { '10231': ahora - 280 * min } },
        { id: 'd3', de: '10544', texto: 'Hoy yo reviso los tickets de **Neko**. Si traen dudas, me escriben.', para: ['TODOS'], ts: ahora - 45 * min, leidos: { '11020': ahora - 40 * min } }
    ];
    let yo = null, lect = { general: ahora - 25 * min }, oyentes = { perfiles: [], salas: [], lect: [], dif: [], m: {} };
    const sueltaSalas = () => oyentes.salas.forEach(f => f(visibles()));
    const visibles = () => Object.fromEntries(Object.entries(salas).filter(([k, s]) => yo.id === SUPER || k === 'general' || s.miembros?.includes(yo.id) || (yo.esSuper && !s.miembros?.includes(SUPER))).map(([k, s]) => [k, JSON.parse(JSON.stringify(s))]));
    const misDif = () => difusiones.filter(d => yo.esSuper || d.para.includes('TODOS') || d.para.includes(yo.id)).map(d => ({ ...d, leidos: { ...d.leidos } })).sort((a, b) => b.ts - a.ts);
    const poner = (sala, de, texto) => {
        const m = { id: 'm' + n++, de, texto, ts: Date.now() }; (M[sala] = M[sala] || []).push(m);
        salas[sala] = salas[sala] || { tipo: 'privado', miembros: sala.split('__').slice(1) }; salas[sala].ultimo = { de, texto: texto.slice(0, 160), ts: m.ts };
        (oyentes.m[sala] || []).forEach(f => f(M[sala].slice())); sueltaSalas();
    };
    // Para probar la burbuja: a los 12 s alguien escribe en la plantilla, a los 18 s la team leader y a los 25 s llega un aviso
    setTimeout(() => yo && yo.id !== '10544' && poner('general', '10544', 'Te lo paso en un momento.'), 18000);
    setTimeout(() => yo && poner('general', yo.id === '10231' ? '11872' : '10231', 'Ya llegué, ¿alguien me pasa el link del examen?'), 12000);
    setTimeout(() => { if (!yo || yo.esSuper) return; difusiones.push({ id: 'd' + n++, de: SUPER, texto: '**Aviso:** hoy hay monitoreo de calidad a partir de las 12.', para: ['TODOS'], ts: Date.now(), leidos: {} }); oyentes.dif.forEach(f => f(misDif())); }, 25000);
    // Respuesta y reacción de mentira a lo que escribas, para ver cómo llega
    let tResp; const contestar = (sala, m) => { clearTimeout(tResp); if (!sala.startsWith('p__')) return; const otro = sala.split('__').slice(1).find(x => x !== yo.id); tResp = setTimeout(() => {
        const r = { id: 'm' + n++, de: otro, texto: 'Va, enterado 👌', ts: Date.now(), resp: { id: m.id, de: m.de, texto: m.texto } }; M[sala].push(r); const mm = M[sala].find(x => x.id === m.id); if (mm) mm.reac = { ...(mm.reac || {}), [otro]: '👍' };
        salas[sala].ultimo = { de: otro, texto: r.texto, ts: r.ts }; salas[sala].vistos = { ...(salas[sala].vistos || {}), [otro]: r.ts }; (oyentes.m[sala] || []).forEach(f => f(M[sala].slice())); sueltaSalas(); }, 4000); };
    const avisaM = (sala) => { (oyentes.m[sala] || []).forEach(f => f(M[sala].map(x => ({ ...x, reac: x.reac ? { ...x.reac } : undefined })))); };
    const sinV2 = new URLSearchParams(location.search).has('v1'); // ?v1: la demo como con las reglas de antes
    const cuenta = new Set(['10231', '10544', '11020']);
    return {
        demo: true, puestos,
        alCambiarSesion(cb) { this._cb = cb; setTimeout(() => { yo = comoId ? { id: comoId, v: 0, esSuper: manda(comoId) } : null; cb(yo); }, 60); },
        async existeId(id) { return id === SUPER || equipo.some(e => e.id === id); },
        async cuenta(id) { return { v: 0, creada: id === SUPER || cuenta.has(id) }; },
        async entrar(id, pin) { if (pin.length < 4) { const e = new Error('mal'); e.code = 'auth/invalid-credential'; throw e; } yo = { id, v: 0, esSuper: manda(id) }; this._cb(yo); },
        async crear(id) { cuenta.add(id); yo = { id, v: 0, esSuper: false }; this._cb(yo); },
        async salir() { yo = null; this._cb(null); },
        async marcarCreada(id) { cuenta.add(id); },
        oirCuenta() { return () => {}; },
        async refrescar() {},
        async equipo() { return equipo.slice(); },
        oirPerfiles(cb) { oyentes.perfiles.push(cb); cb({ ...perfiles }); return () => {}; },
        async miPerfil() { return perfiles[yo.id] || null; },
        async guardarPerfil(p) { perfiles[yo.id] = { ...p, actualizado: Date.now() }; oyentes.perfiles.forEach(f => f({ ...perfiles })); },
        oirLecturas(cb) { oyentes.lect.push(cb); cb({ ...lect }); return () => {}; },
        async marcarSala(sala, t = Date.now()) { lect[sala] = t; oyentes.lect.forEach(f => f({ ...lect })); },
        oirSalas(cb) { oyentes.salas.push(cb); cb(visibles()); return () => {}; },
        oirMensajes(sala, cb) { const L = (oyentes.m[sala] = oyentes.m[sala] || []); L.push(cb); cb((M[sala] || []).map(x => ({ ...x, reac: x.reac ? { ...x.reac } : undefined }))); return () => L.splice(L.indexOf(cb), 1); },
        async conV2() { return !sinV2; },
        async enviar(sala, texto, extra = {}) {
            poner(sala, yo.id, texto); const m = M[sala][M[sala].length - 1];
            if (!sinV2) { if (extra.resp) m.resp = { ...extra.resp }; if (extra.menciona?.length) m.menciona = extra.menciona; salas[sala].ultimo.menciona = extra.menciona; avisaM(sala); }
            contestar(sala, m);
        },
        async editar(sala, id, texto, ult) { const m = M[sala].find(x => x.id === id); m.texto = texto; m.editado = Date.now(); if (ult) { salas[sala].ultimo.texto = texto; sueltaSalas(); } avisaM(sala); },
        async borrarMio(sala, id, ult) { const m = M[sala].find(x => x.id === id); m.texto = ''; m.borrado = true; if (ult) { salas[sala].ultimo.texto = 'Mensaje borrado'; sueltaSalas(); } avisaM(sala); },
        async reaccionar(sala, id, e) { const m = M[sala].find(x => x.id === id); m.reac = { ...(m.reac || {}) }; if (e) m.reac[yo.id] = e; else delete m.reac[yo.id]; avisaM(sala); },
        async fijar(sala, m) { if (m) salas[sala].fijado = { id: m.id, de: m.de, texto: m.texto.slice(0, 200), por: yo.id }; else delete salas[sala].fijado; sueltaSalas(); },
        async marcarVisto(sala, t) { salas[sala].vistos = { ...(salas[sala].vistos || {}), [yo.id]: t }; },
        async borrarMensaje(sala, id) { M[sala] = M[sala].filter(m => m.id !== id); (oyentes.m[sala] || []).forEach(f => f(M[sala].slice())); },
        oirDifusiones(cb) { oyentes.dif.push(cb); cb(misDif()); return () => {}; },
        async difundir(texto, para) { difusiones.push({ id: 'd' + n++, de: yo.id, texto, para, ts: Date.now(), leidos: {} }); oyentes.dif.forEach(f => f(misDif())); },
        async leerDifusion(id) { const d = difusiones.find(x => x.id === id); d.leidos[yo.id] = Date.now(); oyentes.dif.forEach(f => f(misDif())); },
        async borrarDifusion(id) { difusiones.splice(difusiones.findIndex(x => x.id === id), 1); oyentes.dif.forEach(f => f(misDif())); },
        async reiniciarPin(id) { cuenta.delete(id); },
        async cuentas() { return Object.fromEntries([...cuenta].map(id => [id, { v: 0, creada: true }])); }
    };
}
