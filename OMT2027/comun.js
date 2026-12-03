// =====================================================================
//  OMT 2027 · Código compartido (manual, examen y resultados)
//  - Conexión a Firebase (el mismo proyecto de la página de adherencia)
//  - Acceso con el ID de asesor (misma sesión que omt.godsplan.dev)
// =====================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBKYconuZXn53Eb4EJFsHj4rYaO0eK6liQ",
    authDomain: "tratocom-d38e7.firebaseapp.com",
    projectId: "tratocom-d38e7",
    storageBucket: "tratocom-d38e7.firebasestorage.app",
    messagingSenderId: "205037546432",
    appId: "1:205037546432:web:b5bce8294aba3fa8cfb625"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export const SUPERVISOR_ID = '17620';
export const SUPERVISOR_EMAIL = '17620@omt.godsplan.site';
export const COLECCION_EXAMENES = 'examenes_omt2027';

// Misma llave que usa la página de adherencia: si ya entraste ahí, aquí también.
const LLAVE = 'asesorDashboard';

export function asesorActual() {
    try { return JSON.parse(localStorage.getItem(LLAVE)) || null; } catch (e) { return null; }
}

export function nombreVisible(a) {
    return a?.nombreCorto || a?.nombre || ('Asesor ' + (a?.id || ''));
}

export async function entrarConId(id) {
    id = String(id || '').trim().toUpperCase();
    if (!id) throw new Error('Escribe tu ID.');
    const snap = await getDoc(doc(db, 'operadores', id));
    if (!snap.exists() && id !== SUPERVISOR_ID) throw new Error('No encontramos ese ID. Revísalo con tu supervisor.');
    const datos = snap.exists() ? { id, ...snap.data() } : { id, nombre: 'Supervisor' };
    try { localStorage.setItem(LLAVE, JSON.stringify(datos)); } catch (e) {}
    return datos;
}

export function salir() {
    try { localStorage.removeItem(LLAVE); } catch (e) {}
    location.reload();
}

// Pinta la pantalla de acceso y llama a alListo(asesor) cuando ya hay sesión.
export function protegerPagina(alListo, { titulo = 'OMT 2027', subtitulo = 'Entra con tu ID de asesor.' } = {}) {
    const actual = asesorActual();
    if (actual) { alListo(actual); return; }

    const caja = document.createElement('div');
    caja.className = 'auth-wrap';
    caja.innerHTML = `
        <div class="card auth-card fade-in" style="box-shadow: var(--shadow-lg)">
            <div class="logo logo-lg mb-5"><i class="ph-bold ph-graduation-cap"></i></div>
            <h1 class="text-[26px] font-bold tracking-tight text-1">${titulo}</h1>
            <p class="muted text-[15px] mt-1 mb-7">${subtitulo}</p>
            <form class="flex flex-col gap-3">
                <label for="g-id" class="label !mb-0">Tu ID de asesor</label>
                <input id="g-id" class="input tnum !h-12 !text-lg font-semibold tracking-wider" inputmode="numeric" autocomplete="off" placeholder="Ej. 17884" required>
                <button class="btn btn-primary btn-lg w-full mt-1" type="submit">Entrar <i class="ph-bold ph-arrow-right"></i></button>
            </form>
            <p class="g-err hidden chip chip-danger !h-auto !py-2.5 !px-3 !rounded-[10px] w-full mt-4 !text-[13px]"></p>
        </div>`;
    document.body.prepend(caja);
    const form = caja.querySelector('form');
    const err = caja.querySelector('.g-err');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = form.querySelector('button');
        btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>';
        err.classList.add('hidden');
        try {
            const a = await entrarConId(caja.querySelector('#g-id').value);
            caja.remove();
            alListo(a);
        } catch (ex) {
            err.innerHTML = '<i class="ph-bold ph-warning-circle"></i> ' + (ex.message || 'Sin conexión.');
            err.classList.remove('hidden');
            btn.disabled = false; btn.innerHTML = 'Entrar <i class="ph-bold ph-arrow-right"></i>';
        }
    });
}

// Semana del año (lunes a domingo) para etiquetar los exámenes: "2027-S01"
export function fechaISO(d = new Date()) {
    const off = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - off).toISOString().slice(0, 10);
}

export function mezclar(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}
