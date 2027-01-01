// =====================================================================
// La regla de la pantalla de entrada: el día de la campaña, de 7:00 a 22:00.
// Las rayitas llenas son lo que ya pasó del día; se mecen despacio y siguen al mouse.
// =====================================================================
const ABRE = 7, CIERRA = 22;
export function reglaDeEntrada(cont) {
    const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); cont.append(cv);
    const hora = document.createElement('b'), eje = document.createElement('div'); hora.className = 'en-hora'; eje.className = 'en-eje'; cont.append(hora, eje);
    let W = 0, H = 0, P = 12, G = 7, n = 0, x0 = 0, mx = -1e4, cerca = 0, quiere = 0, raf = 0, t0 = performance.now(), fin = false, tinta = '#000';
    const vivo = () => !!(window.FX && window.FX.vivo()), f = () => { const d = new Date(); return Math.min(1, Math.max(0, (d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600 - ABRE) / (CIERRA - ABRE))); };
    function medir() {
        const d = Math.min(2, window.devicePixelRatio || 1); W = cont.clientWidth; H = cv.clientHeight || 200; if (!W) return;
        const chico = W < 700; P = Math.round((chico ? 8 : 12) * d) / d; G = Math.round((chico ? 5 : 7) * d) / d; n = Math.floor((W + P - G) / P); x0 = (W - (n * P - (P - G))) / 2;
        cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); tinta = getComputedStyle(cont).color;
        const L = []; for (let h = ABRE; h <= CIERRA; h += chico ? 3 : 1) L.push(`<span style="left:${((h - ABRE) / (CIERRA - ABRE) * 100).toFixed(2)}%">${h}</span>`); eje.innerHTML = L.join('');
        pintar(performance.now());
    }
    function pintar(t) {
        const s = (t - t0) / 1000, va = f(), mueve = vivo(); cerca += (quiere - cerca) * .12; ctx.clearRect(0, 0, W, H); ctx.fillStyle = tinta;
        const min = (CIERRA - ABRE) * 60 / n;
        for (let i = 0; i < n; i++) {
            const m0 = i * min, cae = (q) => Math.floor((m0 + min - .001) / q) > Math.floor((m0 - .001) / q), alto = cae(60) ? 1 : (cae(30) ? .82 : .66), x = x0 + i * P;
            let h = alto * .8; // en reposo no llega hasta arriba: deja lugar para crecer
            if (mueve) {
                h *= 1 + .1 * Math.sin(i * .16 - s * 1.5) + .06 * Math.sin(i * .37 + s * 1.05);
                const d = Math.abs(x + G / 2 - mx) / 120; if (d < 1) { const q = 1 - d; h *= 1 + cerca * .3 * q * q * (3 - 2 * q); }
                h *= 1 - Math.pow(1 - Math.min(1, Math.max(0, s * 1.35 - i / n * .75)), 4); // al abrir, crecen de izquierda a derecha
            }
            const y = Math.max(G, Math.min(H, h * H)); ctx.globalAlpha = (i + .5) / n <= va ? 1 : .16; ctx.beginPath(); ctx.roundRect(x, H - y, G, y, G / 2); ctx.fill();
        }
        ctx.globalAlpha = 1; const px = x0 + va * (W - 2 * x0), d = new Date(), txt = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
        if (hora.textContent !== txt) hora.textContent = txt; hora.hidden = va <= 0 || va >= 1; hora.style.left = Math.min(W - 46, Math.max(46, px)).toFixed(1) + 'px';
    }
    const paso = (t) => { if (fin) return; pintar(t); raf = vivo() && !document.hidden ? requestAnimationFrame(paso) : 0; };
    const seguir = () => { if (!raf && !fin) raf = requestAnimationFrame(paso); };
    const caja = cont.parentElement;
    caja.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; mx = e.clientX - cont.getBoundingClientRect().left; quiere = 1; }); caja.addEventListener('pointerleave', () => { quiere = 0; });
    const ver = () => seguir(); document.addEventListener('visibilitychange', ver);
    const ro = new ResizeObserver(medir); ro.observe(cont); const cada = setInterval(() => { if (!raf) pintar(performance.now()); }, 1000);
    new MutationObserver(() => { tinta = getComputedStyle(cont).color; pintar(performance.now()); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    medir(); seguir();
    return { soltar() { fin = true; cancelAnimationFrame(raf); ro.disconnect(); clearInterval(cada); document.removeEventListener('visibilitychange', ver); } };
}
