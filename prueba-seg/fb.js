// Firebase de mentira: lee window.__D, anota lo que se intenta guardar en window.__W
const D = () => window.__D, W = window.__W = [], subs = [];
const T = (v) => typeof v === 'number' ? { toDate: () => new Date(v), toMillis: () => v } : v;
const sal = (c, o) => { const x = structuredClone(o); if (c === 'registros_tiempos') x.fecha = T(x.fecha); return x; };
const sd = (c, id) => ({ id, exists: () => !!D()[c]?.[id], data: () => D()[c]?.[id] && sal(c, D()[c][id]), metadata: { fromCache: false } });
const pasa = (r, o) => (r.w || []).every(([f, op, v]) => { let x = o[f]; if (v instanceof Date) v = +v; return op === '==' ? x === v : op === '>=' ? x >= v : op === '<=' ? x <= v : true; });
const sc = (r) => { let L = Object.keys(D()[r.c] || {}).filter(id => pasa(r, D()[r.c][id])); if (r.o) L.sort((a, b) => (D()[r.c][a][r.o] - D()[r.c][b][r.o]) * (r.d === 'desc' ? -1 : 1)); L = L.map(id => sd(r.c, id)); return { forEach: f => L.forEach(f), docs: L, size: L.length, empty: !L.length, docChanges: () => [], metadata: { fromCache: false } }; };
const ver = (r) => r.id ? sd(r.c, r.id) : sc(r), avisa = () => subs.forEach(f => f());
export const initializeApp = () => ({}), getFirestore = () => ({}), getAuth = () => ({}), collection = (d, c) => ({ c }), doc = (d, c, id) => ({ c, id });
export const query = (r, ...q) => ({ ...r, w: q.filter(x => x.f).map(x => [x.f, x.op, x.v]), o: q.find(x => x.ord)?.ord, d: q.find(x => x.ord)?.d }), where = (f, op, v) => ({ f, op, v }), orderBy = (ord, d) => ({ ord, d }), limit = () => ({});
export const onSnapshot = (r, a, b) => { const cb = typeof a === 'function' ? a : b; const f = () => cb(ver(r)); subs.push(f); setTimeout(f, 10); return () => subs.splice(subs.indexOf(f), 1); };
export const getDoc = async r => ver(r), getDocs = async r => ver(r);
const inc = Symbol.for('inc');
const pon = (r, x, base) => { const o = base ? structuredClone(base) : {}; for (const [k, v] of Object.entries(x)) { const p = k.split('.'); let q = o; while (p.length > 1) q = q[p.shift()] ||= {}; q[p[0]] = v && v.__inc !== undefined ? (q[p[0]] || 0) + v.__inc : v instanceof Date ? +v : v; } (D()[r.c] ||= {})[r.id] = o; avisa(); };
export const setDoc = async (r, x, op) => { W.push(['set', r.c, r.id, x, !!op?.merge]); pon(r, x, op?.merge ? D()[r.c]?.[r.id] : null); };
export const updateDoc = async (r, x) => { W.push(['upd', r.c, r.id, x]); pon(r, x, D()[r.c]?.[r.id]); };
export const addDoc = async (r, x) => { W.push(['add', r.c, null, x]); pon({ c: r.c, id: 'n' + W.length }, x, null); return { id: 'n' + W.length }; };
export const deleteDoc = async (r) => { W.push(['del', r.c, r.id]); delete D()[r.c][r.id]; avisa(); };
export const increment = (n) => ({ __inc: n }), serverTimestamp = () => Date.now(), writeBatch = () => { const L = []; return { set: (r, x, o) => L.push(() => setDoc(r, x, o)), update: (r, x) => L.push(() => updateDoc(r, x)), delete: (r) => L.push(() => deleteDoc(r)), commit: async () => { for (const f of L) await f(); } }; };
export const onAuthStateChanged = (a, cb) => { setTimeout(() => cb(window.__U || null), 5); return () => {}; }, signOut = async () => {}, signInWithEmailAndPassword = async () => { throw new Error('no'); };

export const getApps = () => [{}], updatePassword = async () => {}, documentId = () => '__name__', runTransaction = async () => {}, initializeFirestore = () => ({}), persistentLocalCache = () => ({}), deleteField = () => null, EmailAuthProvider = { credential: () => ({}) }, reauthenticateWithCredential = async () => {}, arrayUnion = (...a) => a, arrayRemove = (...a) => a;
