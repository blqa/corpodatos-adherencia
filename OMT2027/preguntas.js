// =====================================================================
//  OMT 2027 · Banco de preguntas y calendario de exámenes
//
//  Cómo agregar una pregunta: copia una línea y cámbiala.
//    m: módulo (quienes, reglas, conducta, autenticacion, llamada, intec, corpo,
//       smartwatch, roaming, transferencias, bitacora, glosario)
//    p: la pregunta
//    o: las opciones. LA PRIMERA SIEMPRE ES LA CORRECTA (la página las revuelve).
//    e: explicación que ve el asesor al terminar.
// =====================================================================

export const MODULOS = {
    quienes: 'Qué atendemos',
    reglas: 'Reglas de la campaña',
    conducta: 'Conducta en el piso',
    autenticacion: 'Autenticación',
    llamada: 'La llamada',
    intec: 'Internet en Casa',
    corpo: 'Líneas corporativas',
    smartwatch: 'Smartwatch IoT',
    roaming: 'Roaming',
    transferencias: 'Transferencias',
    bitacora: 'Bitácora y Neko',
    glosario: 'Glosario'
};

export const PREGUNTAS = [
    // ---------------- Qué atendemos ----------------
    { m: 'quienes', p: '¿De qué regiones atendemos líneas corporativas?', o: ['De R1 a R9', 'Solo R9', 'De R1 a R8', 'Solo las de CDMX y Edo. Mex.'], e: 'Corporativas se atienden de R1 a R9.' },
    { m: 'quienes', p: '¿De qué región atendemos Internet en Casa?', o: ['Solo R9', 'De R1 a R9', 'De R1 a R8', 'De cualquier región si es pospago'], e: 'Internet en Casa solo se atiende de R9, sea pospago o prepago.' },
    { m: 'quienes', p: 'Llama un cliente de Internet en Casa de Michoacán (R5). ¿Qué haces?', o: ['Lo transfiero a su región sin consultar ni dar información de la cuenta', 'Reviso su consumo y luego lo transfiero', 'Lo atiendo porque es pospago', 'Le pido que llame al *111'], e: 'Atender o consultar una línea foránea de Internet en Casa es error fatal. Se canaliza de inmediato.' },
    { m: 'quienes', p: 'Un cliente reporta falla en su internet EMPRESA. ¿A dónde va?', o: ['Help Desk Datos', 'Corpovoz', 'Pospago', 'Lo atiendo yo'], e: 'Internet empresa siempre se transfiere a Help Desk Datos.' },
    { m: 'quienes', p: '¿Qué tipo de atención damos en Internet en Casa?', o: ['Solo soporte técnico', 'Soporte, pagos y cancelaciones', 'Solo ventas de paquetes', 'Todo lo que pida el cliente'], e: 'Somos soporte técnico. Pagos, aclaraciones y cancelaciones se transfieren.' },
    { m: 'quienes', p: '¿Cuál es el concepto que más nos llaman (cerca de la mitad de las llamadas)?', o: ['Internet en tu Casa', 'No navega', 'Activación de paquete', 'Llamada cortada'], e: 'Internet en tu Casa fue el 52 % de las llamadas en 2026.' },
    { m: 'quienes', p: 'Corporativa pide algo que NO es soporte técnico. ¿A dónde la transfieres?', o: ['Corpovoz', 'Help Desk Datos', 'Prepago', 'Roaming'], e: 'Todo lo que no es soporte de corporativo va a Corpovoz.' },

    // ---------------- Reglas ----------------
    { m: 'reglas', p: '¿Cuánto tiempo de baño tienes por turno?', o: ['15 minutos', '10 minutos', '20 minutos', '30 minutos'], e: 'Baño: 15 minutos por turno.' },
    { m: 'reglas', p: '¿Cuánto dura la comida y cuándo se puede tomar?', o: ['30 minutos, no antes de la mitad del turno', '30 minutos, cuando quieras', '45 minutos, después de 2 horas', '1 hora al final del turno'], e: 'Comida de 30 minutos y RRHH no permite tomarla antes de la mitad del turno.' },
    { m: 'reglas', p: '¿Desde cuántos minutos tarde cuenta como retardo?', o: ['Más de 5 minutos', 'Más de 1 minuto', 'Más de 10 minutos', 'Más de 15 minutos'], e: 'Retardo = conectarte más de 5 minutos tarde.' },
    { m: 'reglas', p: '¿Cuál es el AHT ideal que usa el draft?', o: ['8 minutos', '5 minutos', '10 minutos', '12 minutos'], e: 'Se compara contra 8:00 min, tanto de más como de menos.' },
    { m: 'reglas', p: '¿Cuánto pesan llamadas y calidad en el draft?', o: ['25 % cada una', '50 % y 10 %', '10 % cada una', '20 % cada una'], e: 'Llamadas 25 %, Calidad 25 %, NPS 20 %, Adherencia 10 %, Excedentes 10 %, AHT 10 %.' },
    { m: 'reglas', p: '¿Qué pasa en el draft si tienes un acta o amonestación marcada?', o: ['Pasas al último lugar, tengas los puntos que tengas', 'Pierdes 10 puntos', 'No pasa nada', 'Pierdes un lugar'], e: 'Es la sanción del draft: último lugar.' },
    { m: 'reglas', p: 'Desde enero 2027, ¿cada cuándo es el corte del draft?', o: ['Cada miércoles, con el promedio del mes', 'Cada fin de mes', 'Cada lunes', 'Cada quincena'], e: 'Corte cada miércoles con el promedio del mes.' },
    { m: 'reglas', p: '¿Cuál es la meta de nivel de servicio?', o: ['Más de 75 %', 'Más de 95 %', 'Más de 70 %', 'Más de 50 %'], e: 'Nivel de servicio > 75 %, efectividad 95 %, productividad > 70 %.' },
    { m: 'reglas', p: '¿En qué horario se cubre el servicio?', o: ['De 7:00 a 22:00 todos los días', 'De 9:00 a 18:00 de lunes a viernes', '24 horas', 'De 8:00 a 20:00'], e: 'Se cubre de 7 a 22 con turnos escalonados de 8 horas.' },

    // ---------------- Conducta ----------------
    { m: 'conducta', p: '¿Puedes cargar tu celular o tu vape en la computadora?', o: ['No, está prohibido cargar cualquier cosa en la computadora', 'Sí, si no estás en llamada', 'Solo el celular', 'Sí, en el puerto de atrás'], e: 'Los USB son solo para el equipo de trabajo.' },
    { m: 'conducta', p: '¿Te puedes cambiar de lugar si el tuyo no te gusta?', o: ['No, solo con autorización del supervisor', 'Sí, si el otro lugar está libre', 'Sí, si llegas primero', 'Sí, en el turno de la tarde'], e: 'Cada quien tiene un lugar asignado.' },
    { m: 'conducta', p: '¿Dónde se puede vapear?', o: ['Solo en el área permitida y en tus tiempos', 'En tu lugar si no estás en llamada', 'En el baño', 'Donde sea si nadie se queja'], e: 'Está prohibido vapear o fumar dentro de la operación.' },
    { m: 'conducta', p: 'Encontraste una forma "mejor" de decir el script de bienvenida. ¿Qué haces?', o: ['Se lo propongo al supervisor; si se aprueba, se cambia para todos', 'La uso desde hoy', 'Se la paso a mis compañeros', 'La uso solo con clientes enojados'], e: 'Todos usan los mismos scripts y comentarios.' },
    { m: 'conducta', p: '¿Qué comentario se escribe en la bitácora?', o: ['El comentario oficial del manual, cambiando solo lo que va entre paréntesis', 'El que cada quien quiera', 'El de la bitácora del mes pasado', 'Ninguno, basta con Neko'], e: 'Todos usan los mismos comentarios oficiales.' },

    // ---------------- Autenticación ----------------
    { m: 'autenticacion', p: 'Corporativa quiere activar un paquete y no conoce su NISI. ¿Qué debe responder?', o: ['UNA: nombre, dirección o RFC de la empresa', 'Las tres: nombre, dirección y RFC', 'Su fecha de nacimiento', 'El IMEI de su equipo'], e: 'Sin NISI basta con una correcta: nombre, dirección o RFC de la empresa.' },
    { m: 'autenticacion', p: 'Corporativa estándar quiere suspender y no tiene NISI. ¿Qué haces?', o: ['Transferir a Corpovoz', 'Suspender con nombre y RFC', 'Pedir la fecha de nacimiento', 'Colgar la llamada'], e: 'Corporativa estándar sin NISI para suspender se transfiere a Corpovoz.' },
    { m: 'autenticacion', p: '¿Cuántas preguntas de validación se necesitan para suspensión por robo?', o: ['5', '1', '3', '2'], e: 'Suspensión por robo: 2 normales + 3 adicionales = 5.' },
    { m: 'autenticacion', p: 'En una suspensión por robo de corporativa, además de validar, ¿qué se necesita?', o: ['El visto bueno del ejecutivo de cuenta', 'Que el cliente vaya al CAC', 'Una denuncia ante el MP', 'Nada más'], e: 'El asesor solicita autorización al ejecutivo de la cuenta por llamada.' },
    { m: 'autenticacion', p: '¿Cuál es la pregunta prioritaria para validar pospago y prepago?', o: ['Marca del equipo usado en los últimos 15 días', 'Fecha de nacimiento', 'Color del equipo', 'Último número marcado'], e: 'Marca del equipo de los últimos 15 días (validar IMEI).' },
    { m: 'autenticacion', p: 'Al dar la clave de suspensión por robo, ¿qué le informas al cliente?', o: ['Que la renta y los servicios siguen facturando normal', 'Que ya no se le cobrará nada', 'Que la línea se cancela', 'Que el SIM le llega a su casa'], e: 'La línea suspendida sigue facturando renta y servicios.' },
    { m: 'autenticacion', p: 'El cliente no da ningún dato de seguridad. ¿Qué haces?', o: ['Le pido validar sus datos con su administrador y no doy información', 'Le doy la información general', 'Lo transfiero a Help Desk', 'Le reviso el consumo sin decirle'], e: 'Sin validación no hay atención.' },
    { m: 'autenticacion', p: 'Corporativa PBI / PA quiere suspender. ¿Qué pides?', o: ['3 datos obligatorios: nombre, RFC y domicilio', 'Solo el NISI', 'Solo el nombre', 'Nada, se transfiere'], e: 'PBI/PA: 3 datos obligatorios y se procede con la suspensión.' },

    // ---------------- La llamada ----------------
    { m: 'llamada', p: '¿Cuántas veces mínimo personalizas al cliente con su apellido?', o: ['3', '1', '5', 'Ninguna, es opcional'], e: 'Mínimo tres veces.' },
    { m: 'llamada', p: '¿Cada cuánto retomas al cliente mientras espera?', o: ['Cada minuto', 'Cada 5 minutos', 'Solo al final', 'Cada 3 minutos'], e: 'Se retoma cada minuto: "Continúo con usted, permítame un minuto más".' },
    { m: 'llamada', p: 'En una llamada sin audio, ¿qué haces?', o: ['Repito el saludo 2 veces cada 20 segundos y luego el script de despedida', 'Cuelgo de inmediato', 'Espero 2 minutos en silencio', 'Lo transfiero a otra área'], e: 'Script de recepción 2 veces cada 20 s; si no responde, despedida por falta de audio.' },
    { m: 'llamada', p: '¿Qué frase está prohibida?', o: ['"Déjeme ver"', '"Permítame un momento en línea para verificar"', '"Claro que sí"', '"Le comento que…"'], e: '"Déjeme ver" se sustituye por "Permítame un momento en línea para verificar".' },
    { m: 'llamada', p: '¿Qué debes preguntar siempre antes de despedirte?', o: ['¿Hay algo más en lo que le pueda apoyar?', '¿Me califica con 10?', '¿Quiere un paquete?', '¿Ya reinició su equipo?'], e: 'Muestra disponibilidad: vale 10 puntos en calidad.' },
    { m: 'llamada', p: '¿Cuál es el rubro que más vale en la evaluación de calidad?', o: ['Da instrucciones claras y precisas (14)', 'Saludo (6)', 'Cortesía (6)', 'Identifica el requerimiento (8)'], e: 'Instrucciones claras y precisas vale 14 puntos.' },
    { m: 'llamada', p: '¿Qué haces mientras consultas el sistema?', o: ['Pongo mute o hold y retomo al cliente', 'Le narro qué pestaña estoy abriendo', 'Platico con mi compañero', 'Lo dejo en silencio el tiempo que sea'], e: 'Mute/hold, sin narrar el sistema, retomando cada minuto.' },
    { m: 'llamada', p: 'El cliente dice que te escucha muy bajo. ¿Qué haces?', o: ['Ajusto el micrófono y confirmo que ya me escucha bien', 'Sigo igual', 'Le pido que suba su volumen', 'Le cuelgo para que vuelva a marcar'], e: 'Hay que atender la observación y validar que ya escucha con claridad.' },
    { m: 'llamada', p: '¿Cuándo se graba la llamada?', o: ['Desde el inicio', 'Solo si el cliente se enoja', 'Desde que empiezas la solución', 'No se graba'], e: 'Graba desde el principio.' },
    { m: 'llamada', p: 'El cliente pregunta qué le pedirán en otra área. ¿Qué haces?', o: ['No doy información que no sé si es correcta; ofrezco transferir', 'Le explico todo lo que creo que le pedirán', 'Le invento un aproximado', 'Le digo que no sé y cuelgo'], e: 'No damos suposiciones: solo lo que sabemos con certeza.' },

    // ---------------- Internet en Casa ----------------
    { m: 'intec', p: 'El cliente dice que le aparece "cambio de ubicación" pero NO movió el módem. ¿Qué haces?', o: ['Reseteo de ubicación / celdas sin costo', 'Cambio de ubicación con costo de $100', 'Lo transfiero a Pospago', 'Le pido que compre otro módem'], e: 'Pasa por variaciones de corriente o cortes de luz; se hace reseteo sin costo.' },
    { m: 'intec', p: '¿Cuánto cuesta el cambio de ubicación del módem (cuando sí lo movió)?', o: ['$100 a la siguiente factura', 'Es gratis', '$349', '$50'], e: 'Cambio de ubicación con costo: $100 IVA incluido.' },
    { m: 'intec', p: '¿Cuál es el paquete para recuperar velocidad cuando llegó al PUJ?', o: ['Más Datos para tu Casa: 25 GB por $100', '8 GB por $349', 'Recarga de $50', 'No existe ninguno'], e: 'MDC25: 25 GB por $100 con cargo a la siguiente factura.' },
    { m: 'intec', p: 'Internet en Casa PREPAGO (Amigo) navega lento porque se le acabaron los GB. ¿Qué le ofreces?', o: ['Hacer una recarga: en Amigo no hay PUJ ni paquete para recuperar velocidad', 'El paquete de 25 GB por $100', 'Reseteo de celdas', 'Cambio de ubicación'], e: 'En Amigo, si se acaban los GB se termina la vigencia; debe recargar.' },
    { m: 'intec', p: 'En BES 360 ves "Redirigir al cliente al portal para establecer nueva localización". ¿Qué significa?', o: ['El cliente nunca se ha registrado ni ha navegado', 'Llegó al PUJ', 'La línea está suspendida', 'El módem está dañado'], e: 'No hay ubicación registrada ni ha usado el servicio.' },
    { m: 'intec', p: 'En BES el estado de la suscripción dice "Normal". ¿Qué significa?', o: ['Ya navegó y la geolocalización está activa', 'No se ha registrado', 'Está en PUJ', 'Tiene un TT abierto'], e: '"Normal" indica que ya usó el servicio y se activó GEOLK.' },
    { m: 'intec', p: '¿Cuál es el APN de Internet en Casa?', o: ['hogar.itelcel.com', 'internet.itelcel.com', 'modem.telcel.com', 'wap.itelcel.com'], e: 'APN: hogar.itelcel.com' },
    { m: 'intec', p: '¿Qué plan de WiFi Telcel NO se bloquea si mueven el módem?', o: ['WiFi Telcel 13', 'WiFi Telcel 3', 'WiFi Telcel 7', 'Ninguno'], e: 'El 13 es de modalidad móvil; el 3 y el 7 se bloquean.' },
    { m: 'intec', p: '¿Cuál es el PUJ del WiFi Telcel 3?', o: ['150 GB, después hasta 5 Mbps', 'Sin límite', '75 GB', '450 GB'], e: 'WiFi Telcel 3: PUJ de 150 GB y luego hasta 5 Mbps.' },
    { m: 'intec', p: 'El cliente pide que le registres la línea desde aquí para ahorrarle tiempo. ¿Qué haces?', o: ['No: el registro lo hace el usuario en su domicilio porque ahí se guarda la ubicación', 'Lo registro yo con sus datos', 'Lo registro con mi dirección', 'Lo transfiero a Pospago'], e: 'Por ningún motivo se pre-registra la línea: la ubicación quedaría mal.' },
    { m: 'intec', p: 'El módem tiene el LED en rojo; ya se movió de lugar y se reseteó. La SIM sí toma señal en un celular. ¿Qué sigue?', o: ['Que lleve el módem a un CAC para revisión', 'Cambio de ubicación con costo', 'Activar paquete de 25 GB', 'Levantar un TT'], e: 'Si la SIM funciona en el celular, el problema es el módem: CAC.' },
    { m: 'intec', p: 'Internet en Casa pospago: ya hiciste VLR, reseteo y pruebas y no navega. ¿Qué haces?', o: ['Transfiero a Pospago, explico lo que hice y pido que contacten a MSW para el TT', 'Levanto yo el TT', 'Llamo a Miniswitch', 'Le digo que espere 72 horas'], e: 'OMT no levanta TT ni llama a MSW; lo pide a través del asesor de Pospago.' },
    { m: 'intec', p: 'Internet en Casa prepago que no queda después de todas las pruebas. ¿A dónde va?', o: ['Prepago, pidiendo que contacten a MSW', 'Pospago', 'Help Desk Datos', 'Corpovoz'], e: 'Prepago se transfiere a Prepago con la misma petición que pospago.' },
    { m: 'intec', p: 'El cliente olvidó la contraseña del portal y pide apoyo. ¿Qué se hace en BES?', o: ['Actualizar el correo del cliente para resetear el registro', 'Cambio de ubicación', 'Borrar la línea', 'Activar MDC25'], e: 'Modificar el correo en BES resetea el registro y el cliente se registra de nuevo.' },
    { m: 'intec', p: '¿Dónde está la contraseña de fábrica del WiFi?', o: ['En la etiqueta debajo del módem', 'Se la mandamos por SMS', 'Es el número de la línea', 'En la factura'], e: 'Viene en la etiqueta del módem.' },
    { m: 'intec', p: 'El cliente puso la SIM del módem en su celular. ¿Qué pasa?', o: ['Se bloquea la navegación hasta que la regrese al módem', 'Navega normal en el celular', 'Se cancela la línea', 'Le cobran $100'], e: 'La SIM está ligada al módem; en otro equipo se bloquea.' },
    { m: 'intec', p: 'Cambio de ubicación en Internet en Casa Amigo (prepago). ¿Cómo se paga?', o: ['Con una recarga de entretenimiento de $100', 'A la siguiente factura', 'Es gratis', 'Con el paquete MDC25'], e: 'En prepago se usa la recarga de entretenimiento de $100.' },
    { m: 'intec', p: 'El cliente quiere hacer pruebas pero no está cerca del módem. ¿Qué haces?', o: ['Acuerdo una hora para regresarle la llamada o que marque cuando esté con el módem', 'Hago cambio de ubicación', 'Le levanto un TT', 'Lo transfiero a Pospago'], e: 'Sin el módem no se pueden hacer pruebas básicas.' },
    { m: 'intec', p: 'Después de un cambio de ubicación con costo, ¿qué debe hacer el usuario?', o: ['Volver a registrar la ubicación en el portal desde el nuevo domicilio', 'Nada', 'Ir al CAC', 'Comprar otra SIM'], e: 'El registro fija las nuevas coordenadas.' },
    { m: 'intec', p: 'Cliente de Internet en Casa R9 quiere cancelar el servicio. ¿Qué haces?', o: ['Transfiero a Pospago', 'Lo cancelo en BES', 'Lo transfiero a Help Desk', 'Le digo que vaya al CAC'], e: 'Cancelación no es soporte técnico.' },

    // ---------------- Corporativas ----------------
    { m: 'corpo', p: 'Corporativa no navega teniendo datos. ¿Cuál es el procedimiento?', o: ['Validar línea activa sin restricciones, borrar VLR, reiniciar equipo y hacer pruebas', 'Transferir a Corpovoz de inmediato', 'Activar un paquete', 'Levantar un TT'], e: 'Datos OK, NISI, línea activa sin restricciones, VLR + reinicio + pruebas.' },
    { m: 'corpo', p: 'Corporativa no navega, hiciste todo y detectas una posible falla por zona. ¿A dónde va?', o: ['Corpovoz', 'Miniswitch', 'Help Desk Datos', 'Le levanto TT'], e: 'Posible falla por zona → Corpovoz.' },
    { m: 'corpo', p: 'Detectas una posible falla de aprovisionamiento en una corporativa. ¿Qué haces?', o: ['Transfiero a Corpovoz en ciego', 'Levanto TT', 'Llamo a MSW', 'Hago cambio de ubicación'], e: 'Falla de aprovisionamiento → Corpovoz en ciego.' },
    { m: 'corpo', p: 'La línea es de plan CONTROLADO. ¿Qué paquetes le corresponden?', o: ['Más Datos Controlado', 'Más Datos PosPago', 'Más Datos para tu Casa', 'Viajero'], e: 'Controlado → Más Datos Controlado; abierto → Más Datos PosPago. BES muestra los compatibles.' },
    { m: 'corpo', p: '¿Cuánto cuesta el paquete de 8 GB?', o: ['$349', '$100', '$199', '$99'], e: 'Paquete de 8 GB: $349 con cargo a factura.' },
    { m: 'corpo', p: 'La línea tiene BLINT y el usuario sí tiene NISI y pide retirarlo. ¿Qué haces?', o: ['Retiro el BLINT y le indico reiniciar el equipo', 'Le digo que no se puede', 'Lo transfiero a Help Desk', 'Le activo un paquete'], e: 'Con NISI se retira el bloqueo de internet a solicitud del usuario.' },
    { m: 'corpo', p: 'La línea tiene BLINT y el usuario NO tiene NISI. ¿Qué haces?', o: ['Informo bolsa y renovación y que lo valide con el administrador de su empresa', 'Retiro el BLINT', 'Lo transfiero a Prepago', 'Activo un paquete'], e: 'Sin NISI no se retira: lo valida con su administrador.' },
    { m: 'corpo', p: 'La línea está EM (enrutada a mensaje) y no hay NISI. ¿Qué indicas?', o: ['Que se comunique con el administrador de su empresa', 'Que vaya al CAC', 'Que haga una recarga', 'Que espere 24 horas'], e: 'EM y SP se ven con el administrador de la empresa.' },
    { m: 'corpo', p: '¿Qué es una "llamada cortada / sin audio"?', o: ['Entra la llamada y no hay respuesta del cliente o se corta al instante', 'El cliente se queja de que se le cortan sus llamadas', 'Una llamada de prueba', 'Una transferencia fallida'], e: 'Es cuando no se obtiene respuesta o se corta instantáneamente.' },
    { m: 'corpo', p: 'El sistema no permite activar el paquete que pide el cliente. ¿Qué haces?', o: ['Transfiero a Corpovoz', 'Activo otro paquete parecido', 'Le digo que no se puede', 'Levanto TT'], e: 'Si BES no permite la activación → Corpovoz.' },
    { m: 'corpo', p: 'El cliente quiere activar una SIM nueva con el mismo número. ¿Qué haces?', o: ['Valido datos y NISI y transfiero a Corpovoz', 'La activo yo', 'Lo mando a Help Desk', 'Le digo que compre otra línea'], e: 'Switcheo de SIM → Corpovoz.' },
    { m: 'corpo', p: 'Corporativa (línea BES) pide aclaración de su factura. ¿A dónde va?', o: ['CORPO *111', 'Help Desk Datos', 'Roaming', 'Lo atiendo yo'], e: 'Pago, aclaración, cancelación o suspendida BES → CORPO *111.' },
    { m: 'corpo', p: 'El usuario quiere cambiar su número corporativo o hacerlo individual. ¿Qué le dices?', o: ['La línea es de la empresa: debe verlo con su administrador', 'Se lo cambio en BES', 'Lo transfiero a Prepago', 'Que vaya al CAC con su INE'], e: 'Cambio de número y cesión de derechos se ven con el administrador de la empresa.' },

    // ---------------- Smartwatch ----------------
    { m: 'smartwatch', p: '¿Cuánto cuesta el SmartWatch IoT?', o: ['$99 al mes por reloj', '$100 por única vez', '$149 al mes', 'Es gratis'], e: '$99 mensuales con IVA por cada reloj.' },
    { m: 'smartwatch', p: '¿Qué versión de SIM se necesita?', o: ['6.4 o superior', '6.2 o superior', '5.0', 'Cualquiera'], e: 'SIM 6.4 o superior (en eSIM no se revisa).' },
    { m: 'smartwatch', p: '¿Qué plan necesita la línea?', o: ['Telcel Plus Empresarial Abierto', 'Controlado', 'Controlado VPN', 'Prepago'], e: 'Solo planes Plus Empresarial en versión Abierta.' },
    { m: 'smartwatch', p: '¿Cuántos relojes se pueden vincular?', o: ['Máximo 2 Apple o 1 Samsung', 'Ilimitados', '1 de cualquier marca', '3 Apple'], e: 'Máximo 2 Apple Watch o 1 Samsung por cuenta.' },
    { m: 'smartwatch', p: '¿Qué servicio hay que activar desde SIAC3 antes del reloj?', o: ['VoLTE (y con eso se activa VoWiFi)', 'Roaming', 'BLINT', 'Sin Frontera'], e: 'VoLTE desde SIAC3; VoWiFi se activa solo.' },
    { m: 'smartwatch', p: '¿Quién ingresa la línea a la lista blanca de SmartWatch?', o: ['El ejecutivo de cuenta / asesor corporativo', 'El cliente', 'Miniswitch', 'Nadie, es automático'], e: 'El ejecutivo la ingresa y tarda 2 horas en actualizarse.' },

    // ---------------- Roaming ----------------
    { m: 'roaming', p: 'El cliente está en el extranjero y no tiene servicio; la línea está activa y bien aprovisionada. ¿Qué haces?', o: ['Transfiero a Roaming', 'Le activo un paquete Viajero', 'Lo mando a Corpovoz', 'Levanto TT'], e: 'Falla de roaming con todo validado → Roaming.' },
    { m: 'roaming', p: 'El cliente viajará a EE. UU. ¿Qué debe tener activado en su equipo?', o: ['VoLTE y roaming', 'Solo WiFi', 'Modo avión', 'Nada'], e: 'VoLTE y roaming activados, y validar Sin Frontera y VoWiFi en la línea.' },
    { m: 'roaming', p: '¿Cuánto cuesta el Viajero 3 GB + WA y cuánto dura?', o: ['$299, 7 días', '$99, 1 día', '$599, 15 días', '$949, 20 días'], e: 'Viajero 3 GB + WA: $299 por 7 días.' },
    { m: 'roaming', p: '¿Cuánto cuesta el Paquete Diario Viajero de 1 GB?', o: ['$99', '$199', '$299', '$65'], e: 'Diario Viajero: $99.' },

    // ---------------- Transferencias ----------------
    { m: 'transferencias', p: '¿Cuál es la extensión de Touchpoint de Pospago?', o: ['0050', '3350', '3347', '3382'], e: 'Pospago: 0050.' },
    { m: 'transferencias', p: '¿Cuál es la extensión de Touchpoint de Corpovoz?', o: ['3350', '0050', '3393', '3355'], e: 'Corpovoz: 3350.' },
    { m: 'transferencias', p: '¿Cuál es la extensión de Touchpoint de Help Desk?', o: ['3347', '3350', '3382', '0049'], e: 'Help Desk: 3347.' },
    { m: 'transferencias', p: '¿Cuál es la extensión de Touchpoint de Roaming?', o: ['3382', '3347', '3311', '0050'], e: 'Roaming: 3382.' },
    { m: 'transferencias', p: 'Un cliente pide portabilidad a Telcel en prepago. ¿A dónde va?', o: ['Prepago de su región', 'Corpovoz', 'Help Desk', 'Pospago'], e: 'Portabilidad y Paguitos → Prepago.' },
    { m: 'transferencias', p: 'La regional de R5 en Touchpoint es…', o: ['9951', '9921', '9971', '0049'], e: 'R1 9911, R2 9921, R3 9931, R4 9941, R5 9951, R6 9961, R7 9971, R8 9981, R9 0049.' },

    // ---------------- Bitácora ----------------
    { m: 'bitacora', p: 'Si activaste un paquete, ¿qué es obligatorio en la bitácora?', o: ['El Ticket Neko y el Paquete', 'Solo el comentario', 'Solo la fecha', 'Nada, es opcional'], e: 'Con el Ticket Neko y el Paquete se paga tu SVA.' },
    { m: 'bitacora', p: '¿Cómo se llena el Motivo principal?', o: ['Se elige de la lista, no se escribe a mano', 'Se escribe libre', 'Se copia de Neko', 'Lo llena el supervisor'], e: 'Motivo y paquete se eligen de la lista.' },
    { m: 'bitacora', p: '¿Cada cuándo se crea un archivo de bitácora nuevo?', o: ['Cada mes', 'Cada día', 'Cada semana', 'Una vez al año'], e: 'Uno nuevo cada mes: BITACORA <MES> 2026.ods.' },
    { m: 'bitacora', p: '¿Qué llamadas se tipifican en Neko?', o: ['Todas', 'Solo las de venta', 'Solo las que se transfieren', 'Solo las de Internet en Casa'], e: 'Neko es obligatorio para registrar todas las llamadas.' },
    { m: 'bitacora', p: '¿OMT levanta TT o contacta a Miniswitch?', o: ['No, solo si lo indica la inplant o el supervisor', 'Sí, siempre que no navegue', 'Sí, en fallas de cobertura', 'Solo en Internet en Casa'], e: 'Las plantillas viejas de TT y enlace a MSW ya no aplican.' },

    // ---------------- Glosario ----------------
    { m: 'glosario', p: '¿Qué es el PUJ?', o: ['Política de Uso Justo: GB a máxima velocidad antes de navegar lento', 'Un paquete de datos', 'Un tipo de módem', 'El portal de registro'], e: 'Al llegar al PUJ el cliente sigue navegando, pero lento.' },
    { m: 'glosario', p: '¿Para qué sirve OSSQUERY?', o: ['Borrar VLR, detach y problemas con SMS', 'Tipificar llamadas', 'Ver claves NISI', 'Recibir llamadas'], e: 'Es la herramienta principal de soporte técnico.' },
    { m: 'glosario', p: '¿En qué sistema se consultan los ejecutivos de cuenta y las claves NISI?', o: ['SMART', 'PAC', 'Neko', 'Touchpoint'], e: 'SMART es el directorio empresarial.' },
    { m: 'glosario', p: '¿Qué es BLINT?', o: ['Bloqueo de internet en la línea', 'Un paquete de datos', 'Una región', 'El borrado de VLR'], e: 'BLINT = bloqueo de internet.' },
    { m: 'glosario', p: '¿Qué es GEOLK?', o: ['El producto de geolocalización del módem', 'Un paquete de roaming', 'Un bloqueo', 'Una clave de seguridad'], e: 'Se habilita al registrar la ubicación del módem.' },
    { m: 'glosario', p: 'El sistema "Integrador / TANGO"…', o: ['Ya es obsoleto', 'Es el sistema principal de paquetes', 'Sirve para levantar TT', 'Es el directorio de ejecutivos'], e: 'Integrador era un sistema viejo; ya no se usa.' }
];

// ---------------------------------------------------------------------
//  Calendario: qué temas entran cada semana
//  Antes del 4 de enero de 2027 hay un examen DIAGNÓSTICO de todo.
//  Desde el 4 de enero, cada lunes cambia el tema y el ciclo de 8 semanas se repite.
// ---------------------------------------------------------------------
export const INICIO_2027 = '2027-01-04';
export const CICLO = [
    { titulo: 'Qué atendemos, reglas y conducta', modulos: ['quienes', 'reglas', 'conducta'] },
    { titulo: 'Autenticación y la llamada', modulos: ['autenticacion', 'llamada'] },
    { titulo: 'Internet en Casa I', modulos: ['intec'] },
    { titulo: 'Internet en Casa II', modulos: ['intec'] },
    { titulo: 'Líneas corporativas', modulos: ['corpo'] },
    { titulo: 'Smartwatch, roaming y transferencias', modulos: ['smartwatch', 'roaming', 'transferencias'] },
    { titulo: 'Bitácora, Neko y glosario', modulos: ['bitacora', 'glosario'] },
    { titulo: 'Repaso general', modulos: Object.keys(MODULOS) }
];

export const CONFIG = {
    preguntasPorExamen: 12,   // 8 del tema de la semana + 4 de repaso
    deRepaso: 4,
    minutos: 15,
    aprobatoria: 80
};

const DIA = 86400000;
const lunesDe = (iso) => { const d = new Date(iso + 'T12:00:00'); const w = (d.getDay() + 6) % 7; return new Date(d.getTime() - w * DIA); };

export function examenDeLaSemana(hoyISO) {
    const hoy = new Date(hoyISO + 'T12:00:00');
    const inicio = new Date(INICIO_2027 + 'T12:00:00');
    const lunes = lunesDe(hoyISO).toISOString().slice(0, 10);
    if (hoy < inicio) {
        return { id: 'DIAGNOSTICO-2026', titulo: 'Examen diagnóstico', modulos: Object.keys(MODULOS), semana: 0, lunes, preguntas: 15, repaso: 0 };
    }
    const n = Math.floor((hoy - inicio) / (7 * DIA));
    const c = CICLO[n % CICLO.length];
    return { id: '2027-S' + String(n + 1).padStart(2, '0'), titulo: c.titulo, modulos: c.modulos, semana: n + 1, lunes, preguntas: CONFIG.preguntasPorExamen, repaso: c.modulos.length === Object.keys(MODULOS).length ? 0 : CONFIG.deRepaso };
}
