// =====================================================================
// La burbuja del chat: la única forma de abrir el chat, igual en todas las páginas de omt.godsplan.dev
//   <script src="assets/chat-burbuja.js" data-modo="asesor" defer></script>   → página del asesor (sale cuando ya entró con su ID)
//   <script src="../assets/chat-burbuja.js" defer></script>                   → páginas del supervisor
// Los botones "Chat" de los menús solo abren esta misma burbuja (window.OMTChat.abrir()).
// Adentro va el chat (chat/?embed=1) en un marco que se carga desde el principio, para avisar aunque esté cerrada:
//   - numerito rojo en la burbuja, que late mientras haya algo sin leer
//   - tarjetita con quién escribió y qué dijo (al picarla abre esa conversación)
//   - "(2)" en el título de la pestaña, sonido bajito y notificación de Windows si la pestaña no está a la vista
// La extensión de Chrome trae la misma burbuja dentro de Touchpoint (extension/chat.js).
// =====================================================================
(function () {
    if (window.top !== window || window.OMTChat) return;
    const S = document.currentScript, MODO = S?.dataset.modo || 'super';
    const URL_CHAT = new URL('../chat/', S.src).href;
    // Para probar la burbuja sin Firebase: agrega ?chatdemo=1 a la dirección (el asesor tiene que haber entrado igual)
    const PD = new URLSearchParams(location.search).get('chatdemo'), DEMO = PD === null ? '' : '&demo=1' + (PD && PD !== '1' ? '&como=' + encodeURIComponent(PD) : '');
    const idAsesor = () => { try { return JSON.parse(localStorage.getItem('asesorDashboard'))?.id || ''; } catch (e) { return ''; } };
    const ICO = {
        chat: 'M216,48H40A16,16,0,0,0,24,64V224a15.85,15.85,0,0,0,9.24,14.5A16.13,16.13,0,0,0,40,240a15.89,15.89,0,0,0,10.25-3.78.69.69,0,0,0,.13-.11L82.5,208H216a16,16,0,0,0,16-16V64A16,16,0,0,0,216,48ZM216,192H82.5a16,16,0,0,0-10.3,3.75l-.12.11L40,224V64H216Z',
        x: 'M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z',
        megafono: 'M248,120a48.05,48.05,0,0,0-48-48H160.2c-2.91-.17-53.62-3.74-101.91-44.24A16,16,0,0,0,32,40V200a16,16,0,0,0,26.29,12.25c37.77-31.68,77-40.76,93.71-43.3v31.72A16,16,0,0,0,159.12,214l11,7.33A16,16,0,0,0,194.5,212l11.77-44.36A48.07,48.07,0,0,0,248,120ZM48,199.93V40h0c42.81,35.91,86.63,45,104,47.24v65.48C134.65,155,90.84,164.07,48,199.93Zm131,8,0,.11-11-7.33V168h21.6ZM200,152H168V88h32a32,32,0,1,1,0,64Z'
    };
    const svg = (n) => `<svg viewBox="0 0 256 256" aria-hidden="true"><path d="${ICO[n]}"/></svg>`;
    const CSS = `:host{all:initial;position:fixed;z-index:2147483000;font-family:'Archivo',ui-sans-serif,system-ui,'Segoe UI',sans-serif;-webkit-font-smoothing:antialiased}
        *{box-sizing:border-box} button{font:inherit;border:0;cursor:pointer;margin:0;padding:0}
        .bola{position:fixed;right:20px;bottom:var(--abajo,20px);width:58px;height:58px;border-radius:50%;background:#0b0d0d;color:#fff;display:grid;place-items:center;
            box-shadow:0 2px 4px rgb(0 0 0 / .18),0 12px 28px -8px rgb(0 0 0 / .45);transition:transform .2s cubic-bezier(.2,.8,.2,1),bottom .25s}
        .bola:hover{transform:scale(1.06)} .bola:active{transform:scale(.96)} .bola svg{width:26px;height:26px;fill:currentColor}
        .bola:focus-visible{outline:3px solid #60a5fa;outline-offset:3px}
        .num{position:absolute;top:-4px;right:-4px;min-width:24px;height:24px;padding:0 7px;border-radius:12px;background:#e11d48;color:#fff;font-size:13px;font-weight:800;display:grid;place-items:center;border:2px solid #fff}
        .num.pto{min-width:15px;width:15px;height:15px;padding:0;top:1px;right:1px} .num[hidden]{display:none}
        /* Mientras haya algo sin leer: un aro rojo que sale de la burbuja cada par de segundos */
        .bola.hay::after{content:'';position:absolute;inset:-2px;border-radius:50%;border:3px solid #e11d48;animation:aro 2.2s ease-out infinite;pointer-events:none}
        @keyframes aro{0%{opacity:.9;transform:scale(1)}70%,100%{opacity:0;transform:scale(1.55)}}
        .bola.late{animation:late .9s ease 3} @keyframes late{0%,100%{transform:scale(1)}25%{transform:scale(1.18) rotate(-6deg)}50%{transform:scale(.96) rotate(5deg)}75%{transform:scale(1.06)}}
        .caja{position:fixed;right:20px;bottom:calc(var(--abajo,20px) + 72px);width:420px;height:min(660px,calc(100vh - var(--abajo,20px) - 104px));border-radius:18px;overflow:hidden;background:#fff;
            box-shadow:0 2px 6px rgb(0 0 0 / .12),0 30px 70px -20px rgb(0 0 0 / .5);transform-origin:bottom right;transition:opacity .18s,transform .22s cubic-bezier(.2,.8,.2,1),visibility 0s .22s;
            opacity:0;transform:translateY(10px) scale(.97);visibility:hidden;pointer-events:none}
        .caja.on{opacity:1;transform:none;visibility:visible;pointer-events:auto;transition:opacity .18s,transform .22s cubic-bezier(.2,.8,.2,1)}
        iframe{width:100%;height:100%;border:0;display:block;background:#fff}
        .aviso{position:fixed;right:20px;bottom:calc(var(--abajo,20px) + 72px);width:320px;display:flex;gap:11px;align-items:flex-start;padding:13px 30px 13px 13px;border-radius:16px;background:#0b0d0d;color:#fff;cursor:pointer;
            box-shadow:0 18px 40px -12px rgb(0 0 0 / .55);text-align:left;font-size:13.5px;line-height:1.35;opacity:0;transform:translateY(8px);transition:opacity .2s,transform .25s;pointer-events:none;border-left:4px solid #e11d48}
        .aviso.on{opacity:1;transform:none;pointer-events:auto}
        .aviso.lider{border-left-color:#a78bfa} .aviso.lider b{color:#c4b5fd} .aviso.jefe{border-left-color:#f19aa5} .aviso.jefe b{color:#fda4af}
        .aviso img,.aviso .ic{width:34px;height:34px;border-radius:50%;flex:none;object-fit:cover;background:#2b2f2f;display:grid;place-items:center}
        .aviso .ic svg{width:17px;height:17px;fill:#fff} .aviso>div{flex:1;min-width:0} .aviso b{display:block;font-size:13.5px;margin-bottom:2px}
        .aviso .msg{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;color:#e3e7e7}
        .aviso small{display:block;margin-top:6px;color:#fda4af;font-weight:700;font-size:12px}
        .aviso .cerrar-av{position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:7px;color:#9aa3a3;background:none;display:grid;place-items:center} .aviso .cerrar-av svg{width:12px;height:12px;fill:currentColor}
        @media (max-width:767px){.caja{inset:0;width:auto;height:auto;border-radius:0}.caja.on~.bola{display:none}.aviso{left:12px;right:12px;width:auto}}
        @media (prefers-reduced-motion:reduce){.bola,.caja,.aviso{transition:none}.bola.late,.bola.hay::after{animation:none}}`;

    let host, raiz, marco, caja, bola, num, aviso, abierto = false, idActual = null, sinLeer = 0, entrar = false, tAviso, pendientes = 0;
    // Chrome solo deja sonar después de que la persona toca la página: con el primer clic o tecla se deja listo el sonido
    const desbloquear = () => { try { const C = sonar.c || (sonar.c = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); } catch (e) {} };
    ['pointerdown', 'keydown'].forEach(t => addEventListener(t, desbloquear, { capture: true, passive: true }));
    function sonar() {
        try {
            const C = sonar.c || (sonar.c = new (window.AudioContext || window.webkitAudioContext)()), t = C.currentTime + .01; if (C.state === 'suspended') C.resume();
            [[880, 0], [1318.5, .1]].forEach(([f, d]) => { const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.06, t + d + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d + .3); o.connect(g).connect(C.destination); o.start(t + d); o.stop(t + d + .34); });
        } catch (e) {}
    }
    // ¿Está en llamada en Touchpoint? Lo dice la extensión (extension_estado), y la página del asesor se lo pasa con OMTChat.estadoTP()
    let tp = null; const enLlamada = () => !!(tp?.enLlamada && Date.now() - (+tp.ultimoPulso || 0) < 3 * 60000);
    const decir = (m) => { try { marco?.contentWindow?.postMessage({ omtChat: 1, ...m }, location.origin); } catch (e) {} };

    // ---------- El "(2)" en el título de la pestaña ----------
    const PRE = /^\(\d+\+?\) /;
    const prefijo = () => sinLeer ? `(${sinLeer > 99 ? '99+' : sinLeer}) ` : '';
    function titulo() { const base = document.title.replace(PRE, ''), t = prefijo() + base; if (document.title !== t) document.title = t; }
    setInterval(titulo, 1000);

    function pintarNum() {
        if (!num) return;
        num.hidden = !sinLeer && !entrar; num.classList.toggle('pto', !sinLeer && entrar); num.textContent = sinLeer ? (sinLeer > 99 ? '99+' : sinLeer) : '';
        bola.classList.toggle('hay', !!sinLeer || entrar);
        bola.setAttribute('aria-label', sinLeer ? `Chat del equipo: ${sinLeer} sin leer` : 'Chat del equipo');
        document.querySelectorAll('[data-chat-num], .cel-barra a[data-id="chat"]').forEach(b => { if (sinLeer) b.dataset.n = sinLeer > 99 ? '99+' : sinLeer; else delete b.dataset.n; }); // los botones "Chat" de los menús
        titulo();
    }
    function pedirPermiso() { try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} }
    function abrir(a, sala) {
        if (!host) return; abierto = true; pendientes = 0; caja.classList.add('on'); aviso.classList.remove('on'); bola.innerHTML = svg('x'); bola.appendChild(num); pintarNum();
        decir({ tipo: 'visible', abierto: true }); decir({ tipo: 'ir', a: a || 'pendiente', sala }); setTimeout(() => marco.focus(), 80); pedirPermiso();
    }
    function cerrar() { if (!host) return; abierto = false; caja.classList.remove('on'); bola.innerHTML = svg('chat'); bola.appendChild(num); pintarNum(); decir({ tipo: 'visible', abierto: false }); }
    function mostrarAviso(m) {
        pendientes++;
        if (!abierto) {
            aviso.innerHTML = `${m.foto && /^data:image\//.test(m.foto) ? '<img alt="">' : `<span class="ic">${svg(m.a === 'avisos' ? 'megafono' : 'chat')}</span>`}<div><b></b><span class="msg"></span>${pendientes > 1 ? `<small>+${pendientes - 1} más sin leer</small>` : ''}</div><button class="cerrar-av" aria-label="Ocultar">${svg('x')}</button>`;
            if (aviso.querySelector('img')) aviso.querySelector('img').src = m.foto;
            aviso.querySelector('b').textContent = m.titulo || 'Mensaje nuevo'; aviso.querySelector('.msg').textContent = m.texto || '';
            aviso.classList.toggle('lider', !!m.lider); aviso.classList.toggle('jefe', !!m.jefe); // la team leader en morado, el supervisor en rojo
            aviso.onclick = (e) => { if (e.target.closest('.cerrar-av')) { aviso.classList.remove('on'); return; } abrir(m.a, m.sala); };
            aviso.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => aviso.classList.remove('on'), 12000);
            bola.classList.remove('late'); void bola.offsetWidth; bola.classList.add('late');
        }
        if (document.hidden || !document.hasFocus()) {
            try {
                if ('Notification' in window && Notification.permission === 'granted') {
                    const n = new Notification(m.titulo || 'Mensaje nuevo', { body: m.texto || '', tag: 'omt-chat', renotify: true, icon: new URL('iconos/icono-192.png', S.src).href });
                    n.onclick = () => { window.focus(); abrir(m.a, m.sala); n.close(); };
                }
            } catch (e) {}
        }
    }
    // El numerito rojo también en los botones "Chat" de los menús de la página
    const st = document.createElement('style');
    st.textContent = `[data-chat-num][data-n]::after{content:attr(data-n);margin-left:auto;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#e11d48;color:#fff;font:700 11.5px/20px 'Archivo',system-ui,sans-serif;text-align:center;flex:none}`;
    document.head.appendChild(st);
    function crear(id) {
        idActual = id;
        host = document.createElement('div'); host.id = 'omt-chat'; raiz = host.attachShadow({ mode: 'open' });
        raiz.innerHTML = `<style>${CSS}</style><div class="caja" role="dialog" aria-label="Chat del equipo"><iframe title="Chat del equipo" allow="autoplay; clipboard-write"></iframe></div>
            <div class="aviso" role="status"></div><button class="bola" type="button" aria-label="Chat del equipo" title="Chat del equipo">${svg('chat')}<span class="num" hidden></span></button>`;
        caja = raiz.querySelector('.caja'); marco = raiz.querySelector('iframe'); bola = raiz.querySelector('.bola'); num = raiz.querySelector('.num'); aviso = raiz.querySelector('.aviso');
        bola.addEventListener('click', () => { abierto ? cerrar() : abrir(); });
        marco.src = URL_CHAT + '?embed=1' + (id ? '&id=' + encodeURIComponent(id) : '') + DEMO;
        if (MODO === 'asesor') host.style.display = 'none'; // hasta que el chat diga que ya está listo
        document.body.appendChild(host); acomodar();
    }
    function listo(si) { if (host && MODO === 'asesor') host.style.display = si ? '' : 'none'; }
    function quitar() { host?.remove(); host = marco = num = null; abierto = false; sinLeer = 0; entrar = false; idActual = null; titulo(); }
    window.addEventListener('message', (e) => {
        if (!marco || e.source !== marco.contentWindow || e.origin !== location.origin || !e.data?.omtChat) return;
        const d = e.data;
        if (d.tipo === 'estado') { sinLeer = +d.sinLeer || 0; entrar = !!d.entrar; if (!sinLeer) pendientes = 0; pintarNum(); listo(!d.noListo); }
        if (d.tipo === 'nuevo') { if (d.sonar && !enLlamada()) sonar(); mostrarAviso(d); } // en llamada: solo lo visual
        if (d.tipo === 'cerrar') cerrar();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) cerrar(); });
    // En teléfono la burbuja va arriba del menú de abajo
    function acomodar() {
        if (!host) return; let abajo = 20;
        if (innerWidth < 768) { const b = [...document.querySelectorAll('.cel-barra, .mobile-nav')].find(x => x.offsetParent !== null && getComputedStyle(x).display !== 'none'); if (b) abajo = Math.max(20, innerHeight - b.getBoundingClientRect().top + 12); }
        host.style.setProperty('--abajo', abajo + 'px');
    }
    addEventListener('resize', acomodar);
    // El asesor: la burbuja sale solo cuando ya entró con su ID y se ve su página
    function revisar() {
        const pagina = document.getElementById('dashboard-view'), dentro = !pagina || (!pagina.classList.contains('hidden') && getComputedStyle(pagina).display !== 'none');
        const id = MODO === 'asesor' ? (dentro ? idAsesor() : '') : '';
        if (MODO === 'asesor' && !id) { if (host) quitar(); return; }
        if (!host) crear(id); else if (id !== idActual) { idActual = id; decir({ tipo: 'id', id }); marco.src = URL_CHAT + '?embed=1&id=' + encodeURIComponent(id) + DEMO; }
        acomodar(); pintarNum();
    }
    const empezar = () => { revisar(); setInterval(revisar, 1500); };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', empezar) : empezar();
    window.OMTChat = { abrir: (a) => { if (!host) revisar(); abrir(a); }, cerrar, prefijo, estadoTP: (d) => { tp = d; } };
    // index.html#chat (desde la barra de abajo de otra página) abre el chat
    const porDireccion = () => { if (location.hash === '#chat') { history.replaceState(null, '', location.pathname + location.search); setTimeout(() => window.OMTChat.abrir(), 400); } };
    addEventListener('hashchange', porDireccion); setTimeout(porDireccion, 900);
})();
