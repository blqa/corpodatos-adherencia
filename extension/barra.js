// =====================================================================
// barra.js: la barrita que flota dentro de Touchpoint, sus avisos y sus preguntas
// Vive aparte (shadow DOM): Touchpoint no le cambia el estilo a ella ni ella a Touchpoint.
// content.js le pasa los datos; aquí solo se dibuja.
// Iconos: Phosphor (MIT), los mismos de la página.
// =====================================================================
globalThis.TrackerBarra = (() => {
    const ICO = {
        bath: 'M60,88H196a4,4,0,0,0,4-4V40a16,16,0,0,0-16-16H72A16,16,0,0,0,56,40V84A4,4,0,0,0,60,88ZM88,48h15.73A8.18,8.18,0,0,1,112,55.47,8,8,0,0,1,104,64H88.27A8.18,8.18,0,0,1,80,56.53,8,8,0,0,1,88,48Zm136,64.06a8,8,0,0,0-8-8.06H40a8,8,0,0,0-8,8.06,96.1,96.1,0,0,0,51.68,85.08l-3.47,24.27a16.43,16.43,0,0,0,1.63,10A16,16,0,0,0,96,240h63.66a16.52,16.52,0,0,0,9.72-3,16,16,0,0,0,6.46-15.23l-3.52-24.6A96.1,96.1,0,0,0,224,112.06ZM96,224l2.93-20.5a96.15,96.15,0,0,0,58.14,0L160,224Z',
        food: 'M216,40V224a8,8,0,0,1-16,0V176H152a8,8,0,0,1-8-8,268.75,268.75,0,0,1,7.22-56.88c9.78-40.49,28.32-67.63,53.63-78.47A8,8,0,0,1,216,40Zm-96.11-1.31a8,8,0,1,0-15.78,2.63L111.89,88H88V40a8,8,0,0,0-16,0V88H48.11l7.78-46.68a8,8,0,1,0-15.78-2.63l-8,48A8.17,8.17,0,0,0,32,88a48.07,48.07,0,0,0,40,47.32V224a8,8,0,0,0,16,0V135.32A48.07,48.07,0,0,0,128,88a8.17,8.17,0,0,0-.11-1.31Z',
        quality: 'M232,128v80a40,40,0,0,1-40,40H136a8,8,0,0,1,0-16h56a24,24,0,0,0,24-24H192a24,24,0,0,1-24-24V144a24,24,0,0,1,24-24h23.65A88,88,0,0,0,66,65.54,87.29,87.29,0,0,0,40.36,120H64a24,24,0,0,1,24,24v40a24,24,0,0,1-24,24H48a24,24,0,0,1-24-24V128A104.11,104.11,0,0,1,201.89,54.66,103.41,103.41,0,0,1,232,128Z',
        ok: 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z',
        reloj: 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm56,112H128a8,8,0,0,1-8-8V72a8,8,0,0,1,16,0v48h48a8,8,0,0,1,0,16Z',
        arena: 'M200,75.64V40a16,16,0,0,0-16-16H72A16,16,0,0,0,56,40V76a16.07,16.07,0,0,0,6.4,12.8L114.67,128,62.4,167.2A16.07,16.07,0,0,0,56,180v36a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V180.36a16.09,16.09,0,0,0-6.35-12.77L141.27,128l52.38-39.59A16.09,16.09,0,0,0,200,75.64ZM184,180.36V216H72V180l48-36v24a8,8,0,0,0,16,0V144.08Zm0-104.72L178.23,80H77.33L72,76V40H184Z',
        campana: 'M224,71.1a8,8,0,0,1-10.78-3.42,94.13,94.13,0,0,0-33.46-36.91,8,8,0,1,1,8.54-13.54,111.46,111.46,0,0,1,39.12,43.09A8,8,0,0,1,224,71.1ZM35.71,72a8,8,0,0,0,7.1-4.32A94.13,94.13,0,0,1,76.27,30.77a8,8,0,1,0-8.54-13.54A111.46,111.46,0,0,0,28.61,60.32,8,8,0,0,0,35.71,72Zm186.1,103.94A16,16,0,0,1,208,200H167.2a40,40,0,0,1-78.4,0H48a16,16,0,0,1-13.79-24.06C43.22,160.39,48,138.28,48,112a80,80,0,0,1,160,0C208,138.27,212.78,160.38,221.81,175.94ZM150.62,200H105.38a24,24,0,0,0,45.24,0Z',
        alerta: 'M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM120,104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm8,88a12,12,0,1,1,12-12A12,12,0,0,1,128,192Z',
        salir: 'M120,216a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V40a8,8,0,0,1,8-8h64a8,8,0,0,1,0,16H56V208h56A8,8,0,0,1,120,216Zm109.66-93.66-40-40A8,8,0,0,0,176,88v32H112a8,8,0,0,0,0,16h64v32a8,8,0,0,0,13.66,5.66l40-40A8,8,0,0,0,229.66,122.34Z',
        meta: 'M227.32,48.75A8,8,0,0,0,218.76,50c-28,24.22-51.72,12.48-79.21-1.13C111.07,34.76,78.78,18.79,42.76,50h0A8,8,0,0,0,40,56V224a8,8,0,0,0,16,0V179.77c26.79-21.16,49.87-9.75,76.45,3.41,16.4,8.11,34.06,16.85,53,16.85,13.93,0,28.54-4.75,43.82-18a8,8,0,0,0,2.76-6V56A8,8,0,0,0,227.32,48.75ZM56,160.44V109.88c16.85-11.28,32.64-11.59,48-7.34v51.74C88.87,150.47,72.87,150.71,56,160.44ZM104,50.87c9.25,2.83,18.61,7.45,28.45,12.32,11.26,5.57,23.11,11.43,35.55,14.56v51.74c15.35,4.25,31.14,3.94,48-7.35v50.11c-16.87,13.32-32.27,13.72-48,8.91V129.49c-21.62-6-42.38-21-64-26.95Z',
        fiesta: 'M111.49,52.63a15.8,15.8,0,0,0-26,5.77L33,202.78A15.83,15.83,0,0,0,47.76,224a16,16,0,0,0,5.46-1l144.37-52.5a15.8,15.8,0,0,0,5.78-26ZM65.14,161.13l19.2-52.79,63.32,63.32-52.8,19.2ZM160,72a37.8,37.8,0,0,1,3.84-15.58C169.14,45.83,179.14,40,192,40c6.7,0,11-2.29,13.65-7.21A22,22,0,0,0,208,23.94,8,8,0,0,1,224,24c0,12.86-8.52,32-32,32-6.7,0-11,2.29-13.65,7.21A22,22,0,0,0,176,72.06,8,8,0,0,1,160,72ZM136,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm101.66,82.34a8,8,0,1,1-11.32,11.31l-16-16a8,8,0,0,1,11.32-11.32Zm4.87-42.75-24,8a8,8,0,0,1-5.06-15.18l24-8a8,8,0,0,1,5.06,15.18Z',
        id: 'M200,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V40A16,16,0,0,0,200,24ZM96,48h64a8,8,0,0,1,0,16H96a8,8,0,0,1,0-16Zm84.81,150.4a8,8,0,0,1-11.21-1.6,52,52,0,0,0-83.2,0,8,8,0,1,1-12.8-9.6A67.88,67.88,0,0,1,101,165.51a40,40,0,1,1,53.94,0A67.88,67.88,0,0,1,182.4,187.2,8,8,0,0,1,180.81,198.4ZM152,136a24,24,0,1,1-24-24A24,24,0,0,1,152,136Z',
        encuesta: 'M200,32H163.74a47.92,47.92,0,0,0-71.48,0H56A16,16,0,0,0,40,48V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Zm-72,0a32,32,0,0,1,32,32H96A32,32,0,0,1,128,32Zm32,128H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Zm0-32H96a8,8,0,0,1,0-16h64a8,8,0,0,1,0,16Z',
        nueva: 'M228,48V96a12,12,0,0,1-12,12H168a12,12,0,0,1,0-24h19l-7.8-7.8a75.55,75.55,0,0,0-53.32-22.26h-.43A75.49,75.49,0,0,0,72.39,75.57,12,12,0,1,1,55.61,58.41a99.38,99.38,0,0,1,69.87-28.47H126A99.42,99.42,0,0,1,196.2,59.23L204,67V48a12,12,0,0,1,24,0ZM183.61,180.43a75.49,75.49,0,0,1-53.09,21.63h-.43A75.55,75.55,0,0,1,76.77,179.8L69,172H88a12,12,0,0,0,0-24H40a12,12,0,0,0-12,12v48a12,12,0,0,0,24,0V189l7.8,7.8A99.42,99.42,0,0,0,130,226.06h.56a99.38,99.38,0,0,0,69.87-28.47,12,12,0,0,0-16.78-17.16Z',
        x: 'M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z',
        baja: 'M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z',
        chica: 'M216.49,56.48,177,96h19a12,12,0,0,1,0,24H148a12,12,0,0,1-12-12V60a12,12,0,0,1,24,0V79l39.51-39.52a12,12,0,0,1,17,17ZM108,136H60a12,12,0,0,0,0,24H79L39.51,199.51a12,12,0,0,0,17,17L96,177v19a12,12,0,0,0,24,0V148A12,12,0,0,0,108,136Z'
    };
    const ico = (n) => `<svg class="ico" viewBox="0 0 256 256" aria-hidden="true"><path d="${ICO[n]}"/></svg>`;
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const { hhmm, hms, crono, durS, lleva } = OMT, DE = { bath: 'baño', food: 'comida', quality: 'calidad' };
    const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;
    // Lo que se midió va con segundos (0:12:34 · 08:16:05 · 4 min 05 s). Sin segundos, solo lo que se programa: su turno, su comida, los límites y el cierre
    const aSalir = (J, h) => (J.debe && !J.noCabe) || !h?.salida ? hms(J.sale) : hhmm(J.sale);

    let fija = false; // true en la ventanita de la extensión: sin arrastrar y con la tarjeta siempre abierta
    const CSS = `
    :host{all:initial;position:fixed;inset:0;z-index:2147483646;pointer-events:none;
        --tinta:#0f1729;--tinta2:#4b5567;--tinta3:#6b7587;--papel:#fff;--hueso:#f3f4f7;--raya:#e5e8ec;
        --marca:#4f46e5;--marca-s:#eef0ff;--ok:#059669;--ok-s:#ecfdf5;--warn:#b45309;--warn-s:#fffbeb;--danger:#e11d48;--danger-s:#fff1f2;
        --bath:#7c3aed;--bath-s:#f5f3ff;--food:#ea580c;--food-s:#fff7ed;--quality:#0284c7;--quality-s:#f0f9ff;
        font-family:Inter,'Segoe UI',system-ui,-apple-system,sans-serif;font-size:13px;line-height:1.35;color:var(--tinta);-webkit-font-smoothing:antialiased}
    *,*::before,*::after{box-sizing:border-box} button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left}
    .ico{width:1em;height:1em;fill:currentColor;display:block;flex:none} b{font-weight:650;color:var(--tinta)} [hidden]{display:none!important}
    [data-c=marca]{--c:var(--marca);--cs:var(--marca-s)} [data-c=ok]{--c:var(--ok);--cs:var(--ok-s)} [data-c=warn]{--c:var(--warn);--cs:var(--warn-s)} [data-c=danger]{--c:var(--danger);--cs:var(--danger-s)}
    [data-c=bath]{--c:var(--bath);--cs:var(--bath-s)} [data-c=food]{--c:var(--food);--cs:var(--food-s)} [data-c=quality]{--c:var(--quality);--cs:var(--quality-s)}
    :focus-visible{outline:2px solid var(--marca);outline-offset:2px}

    .zona{position:fixed;display:flex;gap:10px;max-width:calc(100vw - 16px)} .zona>*{pointer-events:auto;flex:none}
    .zona.abajo{flex-direction:column} .zona.arriba{flex-direction:column-reverse}
    .zona.izq{align-items:flex-start} .zona.der{align-items:flex-end} .zona.centro{align-items:center;transform:translateX(-50%)}

    .pill{display:flex;align-items:center;gap:9px;height:40px;padding:0 11px 0 5px;border-radius:20px;background:var(--papel);border:1px solid rgba(15,23,42,.1);
        box-shadow:0 1px 2px rgba(15,23,42,.1),0 8px 20px -10px rgba(15,23,42,.35);cursor:grab;user-select:none;touch-action:none;transition:border-color .3s,background-color .3s,box-shadow .2s}
    .pill:hover{box-shadow:0 1px 2px rgba(15,23,42,.08),0 16px 34px -10px rgba(15,23,42,.45)} .pill.mueve{cursor:grabbing;box-shadow:0 22px 44px -10px rgba(15,23,42,.5)}
    .pill[data-c=danger]{background:var(--danger-s);border-color:#fecdd3} .pill[data-c=warn].corre{background:var(--warn-s);border-color:#fde68a}
    .aro{position:relative;width:30px;height:30px;flex:none;color:var(--c)} .aro svg.a{position:absolute;inset:0;width:30px;height:30px;transform:rotate(-90deg)}
    .aro circle{fill:none;stroke-width:3.4} .aro .f{stroke:var(--cs)} .pill[data-c=danger] .aro .f,.pill[data-c=warn].corre .aro .f{stroke:#fff}
    .aro .v{stroke:var(--c);stroke-linecap:round;stroke-dasharray:97.4;stroke-dashoffset:97.4;transition:stroke-dashoffset .7s cubic-bezier(.2,.8,.2,1),stroke .3s}
    .aro .ico{position:absolute;inset:0;margin:auto;font-size:14px}
    .txt{min-width:0;display:flex;flex-direction:column;justify-content:center}
    .t,.s,.nota,.lugar,.aviso p,.caja h2,.caja p{font-variant-numeric:tabular-nums} .t{display:flex;align-items:baseline;gap:5px;font-size:12.5px;font-weight:650;white-space:nowrap;line-height:15px} .tt{overflow:hidden;text-overflow:ellipsis}
    .reloj{font-size:16px;font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums;color:var(--c);display:inline-flex;line-height:17px}
    .d{position:relative;display:inline-block;overflow:hidden;height:17px} .d i{font-style:normal;display:block} .d i+i{position:absolute;inset:0}
    .s{font-size:11px;line-height:13px;color:var(--tinta3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:330px} .s b{color:var(--tinta)} .s.fuerte{color:var(--warn)} .s.fuerte b{color:var(--warn)}
    .pill[data-c=danger] .s{color:#9f1239}
    .flecha{color:var(--tinta3);font-size:11px;transition:transform .25s} .arriba .flecha{transform:rotate(0)} .abajo .flecha{transform:rotate(180deg)} .abierta.abajo .flecha{transform:rotate(0)} .abierta.arriba .flecha{transform:rotate(180deg)}
    .pill.chica{padding:0 4px;gap:7px} .pill.chica .s,.pill.chica .flecha,.pill.chica .tt{display:none} .pill.chica.corre{padding-right:13px} .pill.chica:not(.corre) .txt{display:none}
    .pill.late .aro{animation:late 1.6s ease-in-out infinite} @keyframes late{50%{transform:scale(1.08)}}

    .tarjeta{width:322px;max-width:100%;flex:0 1 auto;min-height:0;overflow-y:auto;scrollbar-width:thin;background:var(--papel);border:1px solid rgba(15,23,42,.1);border-radius:18px;box-shadow:0 24px 60px -16px rgba(15,23,42,.45);padding:14px 16px 12px;transform-origin:50% 100%} .arriba .tarjeta{transform-origin:50% 0}
    .cab{display:flex;align-items:center;gap:4px;margin-bottom:10px} .cab strong{font-size:14px;font-weight:700;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .bot-i{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;color:var(--tinta3);font-size:14px} .bot-i:hover{background:var(--hueso);color:var(--tinta)}
    .ocho{padding:12px;border-radius:13px;background:var(--hueso);margin-bottom:6px} .fila{display:flex;align-items:center;justify-content:space-between;gap:10px} .num{font-variant-numeric:tabular-nums;font-weight:650;white-space:nowrap} .num small{font-size:11.5px;font-weight:450;color:var(--tinta3)}
    .barra{height:5px;border-radius:9px;background:#e4e7ec;overflow:hidden;margin-top:7px} .barra i{display:block;height:100%;width:0;border-radius:inherit;background:var(--c);transition:width .7s cubic-bezier(.2,.8,.2,1),background-color .3s}
    .nota{font-size:11.5px;color:var(--tinta3);margin:6px 0 0} .cab+.nota{margin:0} .tip{display:flex;gap:10px;align-items:flex-start;margin:4px 0 10px;padding:9px 11px;border-radius:11px;background:var(--marca-s);font-size:11.5px;color:var(--tinta2)} .tip>.ico{color:var(--marca);font-size:17px} .tip>div{flex:1;min-width:0} .tip .fila{font-size:12.5px;min-height:20px} .tip .mini{background:var(--marca);color:#fff;padding:2px 9px} .ya{display:flex;align-items:center;gap:4px;color:var(--ok);font-weight:600;white-space:nowrap} .ya .ico{font-size:14px} .nota.c{color:var(--c);font-weight:550} .nota.c b{color:inherit;font-weight:700} .nota small{display:block;font-size:11px;font-weight:450;color:var(--tinta3);margin-top:1px}
    .liga{font-size:11.5px;color:var(--tinta3);padding:4px 7px;border-radius:7px} .liga:hover{background:var(--hueso);color:var(--tinta)} [data-p=error]+.liga{margin:8px 0 0 -7px}
    .pausa{padding:10px 0;border-bottom:1px solid var(--raya)} .pausa:last-of-type{border-bottom:0} .nom{display:flex;align-items:center;gap:8px;font-weight:600} .nom .ico{color:var(--c);font-size:16px}
    .lugar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;font-size:11.5px;color:var(--tinta3)} .lugar .punto{width:7px;height:7px;border-radius:9px;background:var(--ok);display:inline-block;margin-right:6px} .lugar.lleno .punto{background:#f59e0b}
    .mini{font-size:11.5px;font-weight:600;padding:4px 10px;border-radius:8px;background:var(--marca-s);color:var(--marca);display:inline-flex;align-items:center;gap:5px;white-space:nowrap} .mini:hover{filter:brightness(.96)} .mini.on{background:var(--ok-s);color:var(--ok)}
    .pie{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:var(--tinta3);padding-top:9px;border-top:1px solid var(--raya)} .pie span:last-child{white-space:nowrap} .pie .punto{width:6px;height:6px;border-radius:9px;background:var(--c);display:inline-block;margin-right:6px}
    .campo{display:flex;gap:8px;margin-top:10px} .campo input{all:unset;box-sizing:border-box;flex:1;min-width:0;height:38px;padding:0 12px;border:1px solid #d4d9e0;border-radius:10px;font:600 15px Inter,'Segoe UI',sans-serif;letter-spacing:.03em;color:var(--tinta);background:var(--papel);cursor:text} .campo input:focus{border-color:var(--marca);box-shadow:0 0 0 3px var(--marca-s)}
    .btn{height:38px;padding:0 16px;border-radius:10px;font-size:13.5px;font-weight:600;border:1px solid #d4d9e0;background:var(--papel);display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap} .btn:hover{background:var(--hueso)} .btn.pri{background:var(--marca);border-color:var(--marca);color:#fff} .btn.pri:hover{background:#4338ca}

    :host(.fija){position:static;pointer-events:auto;display:block} .fija.zona{position:static;transform:none;align-items:stretch;max-width:none;gap:0;flex-direction:column} .fija .tarjeta{order:2;width:auto;border:0;border-radius:0;box-shadow:none;padding:12px 16px}
    .fija .pill{height:56px;border-radius:0;border-width:0 0 1px;box-shadow:none;cursor:default;padding:0 16px 0 14px} .fija .flecha,.fija .bot-i,.fija .del-dia{display:none} .fija .t{font-size:13.5px;line-height:18px} .fija .s{font-size:11.5px;line-height:15px;max-width:240px;white-space:normal} .fija .avisos{order:3;padding:0 16px 12px} .fija .aviso{width:auto}

    .avisos{display:flex;flex-direction:column;gap:8px;align-items:inherit} .avisos:empty{display:none}
    .aviso{display:flex;gap:11px;align-items:flex-start;width:322px;max-width:100%;padding:12px 10px 12px 12px;border-radius:15px;background:var(--papel);border:1px solid rgba(15,23,42,.1);box-shadow:0 18px 44px -14px rgba(15,23,42,.45)}
    .aviso .foto{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;font-size:18px;background:var(--cs);color:var(--c);flex:none} .aviso p{margin:0;flex:1;min-width:0;font-size:12.5px;color:var(--tinta2)} .aviso .mini{display:flex;width:max-content;margin-top:8px} .aviso strong{display:block;font-size:13.5px;font-weight:650;color:var(--tinta);margin-bottom:1px}

    .fondo{position:fixed;inset:0;pointer-events:auto;background:rgba(15,23,42,.5);backdrop-filter:blur(3px);display:grid;place-items:center;padding:16px}
    .caja{width:min(430px,100%);max-height:100%;overflow:auto;background:var(--papel);border-radius:20px;box-shadow:0 30px 70px rgba(0,0,0,.35);padding:24px 24px 18px} .caja .foto{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;font-size:24px;background:var(--cs);color:var(--c);margin-bottom:14px}
    .caja h2{margin:0 0 8px;font-size:18.5px;font-weight:700;line-height:1.25} .caja p{margin:0;font-size:14px;line-height:1.55;color:var(--tinta2)} .botones{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:9px;margin-top:20px}
    .papelito{position:fixed;width:7px;height:7px;border-radius:2px;pointer-events:none}
    @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}`;

    let host, raiz, zona, pill, tarjeta, avisos, abierta = false, otroId = false, d = null, acciones = {}, pos, suLugar = false, tira = null, chica = false, oc = null, tOc = 0, celebrado;
    const $ = (s) => raiz.querySelector(s);
    const texto = (e, t) => { if (e && e.__t !== t) { e.__t = t; e.innerHTML = t; } };
    const cls = (e, c, si) => { if (e.classList.contains(c) !== si) e.classList.toggle(c, si); };

    // ---------- Armar ----------
    /** en: dónde ponerla fija (la ventanita). Sin eso flota sobre la página. */
    function montar(que, en) {
        acciones = que; fija = !!en;
        document.querySelectorAll('#tracker-omt, #tracker-turnos').forEach(e => e.remove()); // la que haya dejado una versión anterior
        host = document.createElement('div'); host.id = 'tracker-omt'; raiz = host.attachShadow({ mode: 'open' });
        try { const h = new CSSStyleSheet(); h.replaceSync(CSS); raiz.adoptedStyleSheets = [h]; } catch (e) { const s = document.createElement('style'); s.textContent = CSS; raiz.append(s); }
        zona = document.createElement('div'); zona.hidden = true;
        zona.innerHTML = `<div class="tarjeta" role="dialog" aria-label="Tu día" hidden></div><div class="avisos" role="status" aria-live="polite"></div>
            <div class="pill" role="button" tabindex="0" aria-expanded="false" title="Pícale para ver tu día. Arrástrala para moverla."><span class="aro"><svg class="a" viewBox="0 0 34 34"><circle class="f" cx="17" cy="17" r="15.5"/><circle class="v" cx="17" cy="17" r="15.5"/></svg><span class="i"></span></span>
            <span class="txt"><span class="t"><span class="reloj" hidden></span><span class="tt"></span></span><span class="s"></span></span><span class="flecha">${ico('baja')}</span></div>`;
        raiz.append(zona); pill = $('.pill'); tarjeta = $('.tarjeta'); avisos = $('.avisos');
        // Que los clics y las teclas de aquí no le lleguen a Touchpoint
        ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'keydown', 'keyup', 'keypress', 'focusin', 'wheel', 'touchstart'].forEach(t => host.addEventListener(t, e => e.stopPropagation(), t === 'wheel' || t === 'touchstart' ? { passive: true } : undefined));
        if (fija) { host.className = 'fija'; abierta = true; tarjeta.hidden = false; pill.removeAttribute('role'); pill.removeAttribute('tabindex'); pill.removeAttribute('title'); en.append(host); }
        else { chrome.storage.local.get('barra').then(({ barra }) => { if (barra) { if (barra.pos) { pos = barra.pos; suLugar = true; } chica = !!barra.chica; } colocar(); pintar(); }); document.documentElement.append(host); arrastre(); }
        colocar();
        tarjeta.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) tocar(b.dataset.a, b); });
        tarjeta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) tocar('guardar-id'); });
        raiz.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierta && !$('.fondo')) { abrir(false); pill.focus(); } });
        addEventListener('resize', colocar);
    }
    const quitar = () => { host?.remove(); host = null; removeEventListener('resize', colocar); };
    const guardar = () => chrome.storage.local.set({ barra: { ...(suLugar ? { pos } : {}), chica } });

    // ---------- Lugar en la pantalla (se arrastra y se queda donde la dejes) ----------
    function colocar() {
        if (!host) return; if (fija) { zona.className = 'zona fija'; return; }
        if (!suLugar) pos = tira ? { x: 'der', dx: 12, y: 'arriba', dy: 2 } : { x: 'centro', dx: 0, y: 'abajo', dy: 14 }; // de fábrica: en el hueco a la derecha de las pestañas de Touchpoint
        const s = zona.style, m = (v, tope) => Math.max(2, Math.min(v, Math.max(2, tope)));
        zona.className = `zona ${pos.x} ${pos.y}${abierta ? ' abierta' : ''}`;
        s.left = pos.x === 'izq' ? m(pos.dx, innerWidth - 60) + 'px' : pos.x === 'centro' ? '50%' : ''; s.right = pos.x === 'der' ? m(pos.dx, innerWidth - 60) + 'px' : '';
        s.bottom = pos.y === 'abajo' ? m(pos.dy, innerHeight - 46) + 'px' : ''; s.top = pos.y === 'arriba' ? m(pos.dy, innerHeight - 46) + 'px' : ''; s.maxHeight = innerHeight - m(pos.dy, innerHeight - 46) - 6 + 'px'; // en pantallas chicas la tarjeta se recorre por dentro
    }
    function arrastre() {
        pill.addEventListener('pointerdown', (e) => {
            if (e.button) return; const r = pill.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; let movio = false; pill.setPointerCapture(e.pointerId);
            const mover = (ev) => {
                if (!movio && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return;
                movio = suLugar = true; cls(pill, 'mueve', true);
                const x = Math.max(4, Math.min(innerWidth - r.width - 4, r.left + ev.clientX - x0)), y = Math.max(4, Math.min(innerHeight - r.height - 4, r.top + ev.clientY - y0)), c = x + r.width / 2;
                pos = { x: Math.abs(c - innerWidth / 2) < 40 ? 'centro' : c < innerWidth / 2 ? 'izq' : 'der', y: y + r.height / 2 > innerHeight / 2 ? 'abajo' : 'arriba' };
                pos.dx = pos.x === 'izq' ? x : pos.x === 'der' ? innerWidth - x - r.width : 0; pos.dy = pos.y === 'abajo' ? innerHeight - y - r.height : y; colocar();
            };
            const fin = (ev) => { pill.removeEventListener('pointermove', mover); cls(pill, 'mueve', false); if (movio) { suLugar = true; guardar(); } else if (ev.type === 'pointerup') abrir(!abierta); };
            pill.addEventListener('pointermove', mover); pill.addEventListener('pointerup', fin, { once: true }); pill.addEventListener('pointercancel', fin, { once: true });
        });
        pill.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(!abierta); } });
    }
    function abrir(si) {
        if (si === abierta || fija) return; abierta = si; otroId = false; pill.setAttribute('aria-expanded', si); oc = null; tOc = 0;
        if (si) { tarjeta.__p = null; tarjeta.hidden = false; quitarAviso('nueva'); quitarAviso('encuestas'); acciones.alAbrir?.(); } // la tarjeta ya lo dice
        colocar(); pintar();
        if (quieto()) { tarjeta.hidden = !si; return; }
        const de = { opacity: 0, transform: `translateY(${pos.y === 'abajo' ? 10 : -10}px) scale(.97)` }, a = { opacity: 1, transform: 'none' };
        const an = tarjeta.animate(si ? [de, a] : [a, de], { duration: si ? 260 : 130, easing: 'cubic-bezier(.16,1,.3,1)' }); if (!si) an.finished.then(() => { if (!abierta) tarjeta.hidden = true; }, () => {});
    }

    // ---------- El reloj: solo se mueve el número que cambia ----------
    function reloj(e, t) {
        if (e.__t === t) return; const antes = e.__t || ''; e.__t = t;
        if (antes.length !== t.length || quieto()) { e.innerHTML = [...t].map(c => `<span class="d"><i>${c}</i></span>`).join(''); return; }
        [...t].forEach((c, i) => {
            if (antes[i] === c) return; const s = e.children[i], v = s.firstElementChild, n = document.createElement('i'), o = { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }; while (s.children.length > 1) s.lastElementChild.remove();
            n.textContent = c; s.append(n); n.animate([{ transform: 'translateY(90%)', opacity: 0 }, { transform: 'none', opacity: 1 }], o);
            v.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-90%)', opacity: 0 }], { ...o, fill: 'forwards' }).finished.then(() => v.remove(), () => {});
        });
    }

    // ---------- Qué dice la barrita ----------
    // { c: color, i: icono, r: reloj, t: título, s: renglón chico, f: renglón en color, a: aro de 0 a 1, corre: en una pausa }
    function vista({ m, dentro, ahora, dia, llamada, faltaEnc }) {
        const { ses, c, enP, J } = dia, r = OMT.renglonJornada(J, { enPausa: enP, ahora }), nota = r && { s: J.noCabe && !J.cumplio && !J.seFue && ahora < J.cierra ? `Te van a faltar <b>${durS(J.noCabe)}</b>, a las ${hhmm(J.cierra)} es el cierre` : r.t.replace(/(<\/b>),.*$/, '$1').replace('deberías salir', 'sales'), f: r.tono === 'warn' };
        if (enP) {
            const k = c.activo, fuera = !!ses.desconectadoEn && !dentro, sigue = 'Fuera de Touchpoint, sigue contando';
            if (c.resta === null) return { c: fuera ? 'danger' : k, i: fuera ? 'salir' : k, r: crono(c.corre), t: `en ${DE[k]}`, s: fuera ? sigue : `Desde las ${hms(ses.tiempoInicioEstado)}`, a: 1, corre: true };
            if (c.resta <= 0) return { c: 'danger', i: fuera ? 'salir' : k, r: '+' + crono(-c.resta), t: `de más en ${DE[k]}`, s: fuera ? sigue : `Debías volver a las ${hms(c.vuelve)}`, a: 1, corre: true };
            return { c: fuera ? 'danger' : c.resta <= 120 ? 'warn' : k, i: fuera ? 'salir' : k, r: crono(c.resta), t: `te quedan de ${DE[k]}`, s: fuera ? sigue : `Vuelve antes de las ${hms(c.vuelve)}`, a: c.resta / c.lim[k], corre: true, late: c.resta <= 120 };
        }
        const h = m.turno, salio = !dentro && !ses.tiempoInicioEstado && ses.ultimaDesconexion, extra = J.extra >= 1 ? `${durS(J.extra)} de tiempo extra` : '';
        if (salio && J.seFue) return { c: J.cumplio ? 'ok' : 'marca', i: J.cumplio ? 'ok' : 'meta', t: J.cumplio ? '8 horas cumplidas' : 'Terminaste tu turno', s: extra ? `Hiciste ${extra}` : nota?.s || `De ${hms(J.desde)} a ${hms(J.fin)}`, a: 1 };
        if (salio) return { c: 'danger', i: 'salir', r: crono(lleva(ses.ultimaDesconexion, ahora)), t: 'fuera de Touchpoint', s: 'Se suma a tu hora de salida', a: 1, corre: true };
        // Lo que hay que recordarle ahorita. Si son varias cosas, se turnan cada 6 segundos
        const come = !J.cumplio && m.comida && c.usado.food < 60 && ahora >= m.comida.ini && ahora < m.comida.fin, L = [];
        if (faltaEnc) L.push(faltaEnc === 'ya' ? { s: 'Abre <b>Encuestas</b> y déjalo abierto todo el turno', f: true } : { s: 'Antes de tu primera llamada, abre <b>Encuestas</b>' });
        if (llamada) L.push({ s: 'Al terminar: pícale al <b>botón azul</b> de Encuestas' });
        if (come) L.push({ s: `Ya te toca comer, hasta las ${hhmm(m.comida.fin)}` }); else if (nota?.f && !J.cumplio) L.push(nota);
        const toca = L[Math.floor(ahora / 6000) % L.length];
        if (J.cumplio) return { c: 'ok', i: 'ok', t: '8 horas cumplidas', a: 1, ...(toca || { s: extra ? `Llevas ${extra}` : ahora < J.salida ? `Sales a las ${aSalir({ ...J, debe: 0, sale: J.salida }, h)}` : nota?.s || 'Desde aquí ya es tiempo extra' }) };
        return { c: come ? 'food' : 'marca', i: come ? 'food' : 'reloj', t: `${crono(28800 - J.falta)} de 8 h`, a: 1 - J.falta / 28800,
            ...(toca || nota || { s: `Sales a las ${aSalir(J, h)}${h && !h.descanso && m.comida && c.usado.food < 60 && ahora < m.comida.ini ? ` · Comes a las ${hhmm(m.comida.ini)}` : ''}` }) };
    }

    function pintar() {
        if (!host) return; if (!host.isConnected && !fija) document.documentElement.append(host);
        const hayTira = !!document.querySelector('.tab-nav-holder'); if (hayTira !== tira) { tira = hayTira; colocar(); }
        const hay = !!d; zona.hidden = !hay && !avisos.children.length; pill.hidden = !hay; if (fija) tarjeta.hidden = !hay; if (!hay) { if (abierta) abrir(false); return; }
        const v = d.sinId ? { c: 'warn', i: 'id', t: 'Falta tu ID', s: fija ? 'Escríbelo aquí abajo' : 'Pícale aquí para ponerlo', a: 0 } : vista(d);
        if (pill.dataset.c !== v.c) pill.dataset.c = v.c;
        cls(pill, 'chica', chica && !d.sinId && !fija); cls(pill, 'corre', !!v.corre); cls(pill, 'late', !!v.late);
        texto($('.i'), ico(v.i)); texto($('.tt'), v.t); texto($('.txt .s'), v.s || ''); cls($('.txt .s'), 'fuerte', !!v.f);
        const k = $('.reloj'); k.hidden = !v.r; if (v.r) reloj(k, v.r);
        const o = (97.4 * (1 - Math.max(0, Math.min(1, v.a || 0)))).toFixed(1), a = $('.aro .v'); if (a.__o !== o) { a.__o = o; a.style.strokeDashoffset = o; a.style.opacity = v.a > 0 ? 1 : 0; }
        if (pill.__d !== v.t) { pill.__d = v.t; pill.setAttribute('aria-label', `${v.r ? v.r + ' ' : ''}${v.t}. ${(v.s || '').replace(/<[^>]*>/g, '')}`); }
        if (abierta) pintarTarjeta();
        const j = !d.sinId && d.dia.J; if (j) { if (celebrado === false && j.cumplio && !d.dia.enP && d.dentro && !fija) { fiesta(); aviso({ clave: 'ocho', tono: 'ok', icono: 'fiesta', titulo: '¡8 horas cumplidas!', texto: 'Lo que sigue ya es tiempo extra.', dura: 12 }); } celebrado = !!j.cumplio; }
    }

    // ---------- La tarjeta con tu día ----------
    const PIEZAS = {
        id: () => `<div class="cab"><strong>¿Cuál es tu ID?</strong><button class="bot-i" data-a="${otroId ? 'mismo-id' : 'cerrar'}" aria-label="Cerrar">${ico('x')}</button></div><p class="nota">Con tu ID se registran tus pausas. Solo se pone una vez.</p>
            <div class="campo"><input type="text" placeholder="Ej. 17884" maxlength="12" autocomplete="off" spellcheck="false" aria-label="Tu ID de asesor"><button class="btn pri" data-a="guardar-id">Guardar</button></div><p class="nota c" data-c="danger" data-p="error"></p>${otroId || fija ? '' : '<button class="liga" data-a="sin-id">En esta PC no hace falta</button>'}`,
        dia: () => `<div class="cab del-dia"><strong data-p="nombre"></strong><button class="liga" data-a="otro-id" title="¿No eres tú? Cambia el ID">Cambiar ID</button><button class="bot-i" data-a="chica" data-p="chica"></button><button class="bot-i" data-a="cerrar" aria-label="Cerrar">${ico('x')}</button></div>
            <div class="ocho" data-p="ocho"><div class="fila"><span class="nom">Tus 8 horas</span><span class="num" data-p="llevas"></span></div><div class="barra"><i></i></div><div data-p="paga"></div></div>
            ${['bath', 'food', 'quality'].map(k => `<div class="pausa" data-k="${k}" data-c="${k}"><div class="fila"><span class="nom">${ico(k)}${{ bath: 'Baño', food: 'Comida', quality: 'Calidad' }[k]}</span><span class="num" data-p="t"></span></div>${k === 'quality' ? '' : '<div class="barra"><i></i></div><div data-p="n"></div><div data-p="l"></div>'}</div>`).join('')}
            <div class="tip">${ico('encuesta')}<div><div class="fila"><b>Encuestas</b><span data-p="enc"></span></div>Abre el gadget al iniciar tu turno y no lo cierres. Al terminar cada llamada, pícale al <b>botón azul</b>.</div></div>
            <div class="pie"><span data-p="red"></span><span data-p="ver"></span></div>`
    };
    function pintarTarjeta() {
        const cual = d.sinId || otroId ? 'id' : 'dia', q = (p, en = tarjeta) => en.querySelector(`[data-p="${p}"]`);
        if (tarjeta.__p !== cual) { tarjeta.__p = cual; tarjeta.innerHTML = PIEZAS[cual](); if (cual === 'id') setTimeout(() => tarjeta.querySelector('input')?.focus(), 60); }
        if (cual === 'id') return;
        const { m, ahora, dia: { ses, c, enP, J } } = d, r = OMT.renglonJornada(J, { enPausa: enP, ahora }), mas = OMT.deMasTxt(J), ancho = (e, p) => { const v = Math.max(0, Math.min(100, p)).toFixed(1) + '%', i = e.querySelector('.barra i'); if (i.__v !== v) { i.__v = v; i.style.width = v; } };
        texto(q('nombre'), esc(m.ag.nombre || 'Tu día')); texto(q('chica'), ico('chica')); q('chica').title = chica ? 'Hacerla grande' : 'Hacerla chiquita'; q('chica').setAttribute('aria-label', q('chica').title);
        const o = q('ocho'); o.dataset.c = J.cumplio ? 'ok' : 'marca'; ancho(o, (1 - J.falta / 28800) * 100);
        texto(q('llevas'), J.cumplio ? (J.extra >= 1 ? `+${crono(J.extra)} <small>extra</small>` : 'Cumplidas') : `${crono(28800 - J.falta)} <small>de 8 h</small>`);
        texto(q('paga'), (r ? `<div class="nota c" data-c="${r.tono}">${r.t}${r.det.length ? `<small>${r.det.join(' · ')}</small>` : ''}</div>` : '') + (mas ? `<div class="nota c" data-c="warn">${mas}</div>` : '') + `<div class="nota">Entraste a las ${hms(ses.primeraConexion)}${J.seFue || r?.tono === 'warn' ? '' : ` · Sales a las ${aSalir(J, m.turno)}`}</div>`);
        ['bath', 'food', 'quality'].forEach(k => {
            const e = tarjeta.querySelector(`[data-k="${k}"]`), u = c.usado[k], l = c.lim[k], mal = l && u > l; e.dataset.c = mal ? 'danger' : k;
            texto(q('t', e), `${crono(u)}${l ? ` <small>de ${Math.round(l / 60)} min</small>` : ''}`); if (k === 'quality') return;
            ancho(e, u / l * 100);
            const come = k === 'food' && m.comida && u < 60 && ahora < m.comida.fin;
            texto(q('n', e), mal ? `<div class="nota c">Te pasaste ${crono(u - l)}</div>` : come ? `<div class="nota">${ahora >= m.comida.ini ? 'Ya te toca' : 'Te toca'} de ${hhmm(m.comida.ini)} a ${hhmm(m.comida.fin)}</div>` : '');
            texto(q('l', e), lugar(k, c.activo === k || mal, ahora));
        });
        texto(q('red'), m.pend ? `<span data-c="warn"><i class="punto"></i>Sin internet, ${m.pend === 1 ? '1 cambio guardado' : `${m.pend} cambios guardados`} aquí</span>` : `<span data-c="${d.red ? 'ok' : 'warn'}"><i class="punto"></i>${d.red ? 'Todo guardado' : 'Sin conexión'}</span>`);
        texto(q('enc'), d.faltaEnc ? `<button class="mini" data-a="abrir-enc">${acciones.hayEnc() ? 'Abrir' : 'Ya está'}</button>` : d.enc ? `<span class="ya">${ico('ok')}Abierto</span>` : '');
        const u = d.act || {}; texto(q('ver'), u.estado === 'en_pausa' ? `La ${esc(u.version)} se pone al volver` : u.estado === 'copiando' ? `Llegando la ${esc(u.version)}…` : `Versión ${esc(d.version)}`);
        if (Date.now() - tOc > 30000) { tOc = Date.now(); acciones.ocupacion?.().then(x => { oc = x; if (abierta) pintarTarjeta(); }, () => {}); }
    }
    function lugar(k, yo, ahora) {
        if (yo || !oc || oc.activo === false || !oc.max?.[k]) return ''; const f = oc.fuera[k], max = oc.max[k], lleno = f.length >= max;
        if (!lleno) return `<div class="lugar"><span><i class="punto"></i>Hay lugar${f.length ? `, ${f.length} de ${max} ocupado${max > 1 ? 's' : ''}` : ''}</span></div>`;
        const libre = Math.min(...f.map(p => p.vuelve)) - (k === 'food' ? oc.margenComidaMin * 60000 : 0), si = d.espera?.cat === k;
        return `<div class="lugar lleno"><span><i class="punto"></i>${libre > ahora ? `Se libera a más tardar ${hms(libre)}` : 'Ocupado'}</span><button class="mini ${si ? 'on' : ''}" data-a="avisame" data-cat="${k}" aria-pressed="${si}">${ico('campana')}${si ? 'Te aviso' : 'Avísame'}</button></div>`;
    }
    async function tocar(a, b) {
        if (a === 'cerrar') abrir(false);
        if (a === 'otro-id' || a === 'mismo-id') { otroId = a === 'otro-id'; pintarTarjeta(); }
        if (a === 'sin-id') { abrir(false); acciones.sinId?.(); }
        if (a === 'abrir-enc') { abrir(false); acciones.abrirEnc?.(); }
        if (a === 'chica') { chica = !chica; guardar(); if (chica) abrir(false); pintar(); }
        if (a === 'avisame') acciones.avisame?.(d.espera?.cat === b.dataset.cat ? null : b.dataset.cat);
        if (a === 'guardar-id') {
            const i = tarjeta.querySelector('input'), e = tarjeta.querySelector('[data-p="error"]'), v = i.value.trim().toUpperCase(); if (!v) return i.focus();
            texto(e, ''); const r = await acciones.guardarId(v); if (r) texto(e, r); else { otroId = false; abrir(false); }
        }
    }

    // ---------- Avisos ----------
    function sonar() {
        try {
            const a = sonar.a = sonar.a || new AudioContext(); a.resume();
            [[660, 0], [880, .16]].forEach(([f, t]) => { const o = a.createOscillator(), g = a.createGain(), i = a.currentTime + t; o.frequency.value = f; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0, i); g.gain.linearRampToValueAtTime(.16, i + .02); g.gain.exponentialRampToValueAtTime(.0001, i + .5); o.start(i); o.stop(i + .55); });
        } catch (e) {}
    }
    const ICONO = { warn: 'arena', danger: 'alerta', food: 'food', ok: 'campana', marca: 'nueva' };
    function aviso({ clave, titulo, texto: t, tono = 'marca', icono, sonido, dura = 20, boton }) {
        if (!host) return; avisos.querySelector(`[data-clave="${clave}"]`)?.remove();
        const e = document.createElement('div'); e.className = 'aviso'; e.dataset.clave = clave; e.dataset.c = tono;
        e.innerHTML = `<span class="foto">${ico(icono || ICONO[tono])}</span><p><strong>${esc(titulo)}</strong>${esc(t)}${boton ? `<button class="mini">${esc(boton.t)}</button>` : ''}</p><button class="bot-i" aria-label="Cerrar">${ico('x')}</button>`;
        const irse = () => { if (!e.isConnected) return; if (quieto()) return e.remove(); e.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.96)' }], { duration: 160 }).finished.then(() => { e.remove(); pintar(); }, () => e.remove()); };
        e.querySelector('.bot-i').addEventListener('click', irse); if (boton) e.querySelector('.mini').addEventListener('click', () => { boton.alPicar(); irse(); }); while (avisos.children.length > 2) avisos.firstElementChild.remove(); avisos.append(e); zona.hidden = false;
        if (!quieto()) e.animate([{ opacity: 0, transform: `translateY(${pos.y === 'abajo' ? 14 : -14}px) scale(.96)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
        if (sonido) sonar(); if (dura) setTimeout(irse, dura * 1000);
    }
    const quitarAviso = (clave) => avisos?.querySelector(`[data-clave="${clave}"]`)?.remove();
    function fiesta() {
        if (quieto()) return; const r = pill.getBoundingClientRect(), col = ['#4f46e5', '#059669', '#f59e0b', '#ea580c', '#0284c7', '#e11d48'];
        for (let i = 0; i < 26; i++) { const p = document.createElement('span'), a = Math.random() * Math.PI * 2, f = 60 + Math.random() * 110; p.className = 'papelito'; p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${col[i % 6]}`; raiz.append(p);
            p.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * f * 1.5}px,${Math.sin(a) * f - 40}px) rotate(${f * 3}deg)`, opacity: 1, offset: .6 }, { transform: `translate(${Math.cos(a) * f * 1.7}px,${Math.sin(a) * f + 30}px) rotate(${f * 5}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.3,1)' }).finished.then(() => p.remove(), () => p.remove()); }
    }

    // ---------- Preguntas: { titulo, texto, icono, tono, botones: [{ v, t, pri }], sigue } → lo que eligió, o null ----------
    // sigue: da otra vez { titulo, texto } cada segundo, para que el tiempo de la pregunta no se quede parado mientras está abierta
    function preguntar({ titulo, texto: t, icono = 'alerta', tono = 'warn', botones, sigue }) {
        return new Promise((resolver) => {
            raiz.querySelector('.fondo')?.__cerrar(null); const f = document.createElement('div'), antes = document.activeElement; f.className = 'fondo';
            f.innerHTML = `<div class="caja" role="alertdialog" aria-modal="true" aria-labelledby="q" data-c="${tono}"><span class="foto">${ico(icono)}</span><h2 id="q">${titulo}</h2><p>${t}</p><div class="botones">${botones.map((b, i) => `<button class="btn ${b.pri ? 'pri' : ''}" data-i="${i}">${b.t}</button>`).join('')}</div></div>`;
            const corre = sigue && setInterval(() => { const q = sigue(); if (!q) return; texto(f.querySelector('h2'), q.titulo); texto(f.querySelector('.caja p'), q.texto); }, 1000);
            const cerrar = f.__cerrar = (v) => { clearInterval(corre); f.remove(); try { antes?.focus?.({ preventScroll: true }); } catch (e) {} resolver(v); };
            f.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) cerrar(botones[b.dataset.i].v); });
            f.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') { e.stopPropagation(); cerrar(null); }
                if (e.key === 'Tab') { const l = [...f.querySelectorAll('button')], i = l.indexOf(raiz.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
            });
            raiz.append(f); f.querySelector('.pri').focus({ preventScroll: true });
            if (!quieto()) { f.animate([{ opacity: 0 }, { opacity: 1 }], 160); f.firstElementChild.animate([{ opacity: 0, transform: 'translateY(12px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }); }
        });
    }

    return { montar, quitar, aviso, quitarAviso, preguntar, esc, poner(datos) { d = datos; pintar(); } };
})();
