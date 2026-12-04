// =====================================================================
//  OMT 2027 · Banco de preguntas y calendario de exámenes
//
//  Cómo agregar una pregunta: copia una línea y cámbiala.
//    m: módulo (ver MODULOS abajo)
//    p: la pregunta (de preferencia un caso real de llamada)
//    o: las opciones. LA PRIMERA SIEMPRE ES LA CORRECTA (la página las revuelve).
//       Las incorrectas deben ser cosas que un asesor SÍ podría hacer por error.
//    e: explicación que ve el asesor al terminar.
// =====================================================================

export const MODULOS = {
    sistemas: 'Tus herramientas',
    nuestra: '1. ¿Es nuestra? y transferencias',
    validar: '2. Validación',
    llamada: '3. Atención de la llamada',
    intec: '4A. Internet en Casa',
    corpo: '4B. Corporativas',
    sva: '4C. Smartwatch y roaming',
    registro: '5. Cierre, Neko y bitácora',
    piso: 'Reglas del piso',
    consulta: 'Consulta rápida'
};

export const PREGUNTAS = [
    // ================= Herramientas =================
    { m: 'sistemas', p: 'Acabas de conectarte en Touchpoint. ¿Qué activas antes de tu primera llamada?', o: ['La transferencia a la encuesta', 'El estado Calidad', 'El estado Administrativo', 'Nada, la encuesta es automática'], e: 'Sin la transferencia a encuesta activa, el cliente no llega a la encuesta y pierdes NPS.' },
    { m: 'sistemas', p: 'Vas al baño. ¿Qué estado pones en Touchpoint?', o: ['No listo Baño', 'No listo Administrativo', 'Available', 'No listo Calidad'], e: 'Cada pausa con su estado: así se mide tu adherencia.' },
    { m: 'sistemas', p: '¿Dónde validas el ICCID y el IMEI?', o: ['PAC → Validación de Inf. → Consulta IMEI-ICCID', 'OSSQUERY → Prueba SMS', 'SMART → Visor Directorio Comercial', 'Neko Captura'], e: 'Consulta IMEI-ICCID en PAC.' },
    { m: 'sistemas', p: 'El cliente pide que le den de baja el registro de la app Mi Telcel. ¿Dónde se hace?', o: ['PAC → Clientes en línea → Mantenimiento Usuarios Telcel', 'BES → Modificar Cliente', 'OSSQUERY → Detach', 'SMART'], e: 'Mantenimiento Usuarios Telcel, en PAC.' },
    { m: 'sistemas', p: 'Al cliente no le llegan los SMS cortos de su banco. ¿Qué herramienta usas para probar?', o: ['OSSQUERY → Prueba SMS', 'MOBIL / PASSPORT', 'Consola de Internet en tu Casa', 'SMART'], e: 'La prueba de SMS está en OSSQUERY.' },
    { m: 'sistemas', p: 'Necesitas dar de alta un servicio adicional en una línea Cost Control. ¿Dónde se hace?', o: ['MOBIL / PASSPORT, en FEATS, con la macro de su región', 'BES → Cambio de Oferta Suplementaria', 'OSSQUERY', 'Neko'], e: 'Alta (A) o baja (D) en FEATS para Cost Control y Sin Techo.' },
    { m: 'sistemas', p: 'En PASSPORT se te bloquea el teclado. ¿Qué haces?', o: ['Presiono Bloq Despl', 'Cambio mi contraseña de PAC', 'Reinicio la computadora', 'Cierro y abro las macros'], e: 'Teclado bloqueado → Bloq Despl. El cambio de contraseña de PAC es cuando FEATS marca error.' },
    { m: 'sistemas', p: 'En PASSPORT te sale error al entrar a FEATS. ¿Qué haces?', o: ['Cambio mi contraseña de PAC y actualizo las macros', 'Presiono Bloq Despl', 'Uso la macro de otra región', 'Lo hago desde BES'], e: 'Error en FEATS → cambiar contraseña de PAC y actualizar macros.' },
    { m: 'sistemas', p: 'Necesitas el NISI de una empresa y solo tienes el RFC. ¿Dónde lo buscas?', o: ['SMART → Corpo-Emp → Visor Directorio Comercial', 'PAC → Consulta IMEI-ICCID', 'BES → Vista 360', 'Se lo pido al gerente de la empresa'], e: 'NISI por RFC en SMART.' },
    { m: 'sistemas', p: 'Tienes que contactar a la empresa del cliente. En SMART aparecen 4 contactos y el gerente. ¿A quién llamas?', o: ['Al contacto 1 y sigo en orden; nunca al gerente', 'Al gerente, para que se resuelva rápido', 'Al último de la lista', 'A cualquiera'], e: 'Se llama en orden del 1 hacia arriba. NUNCA al gerente.' },
    { m: 'sistemas', p: '¿Dónde consultas y firmas tus monitoreos de calidad?', o: ['En el sistema de Calidad, con tu usuario de Windows', 'En Neko Captura', 'En Touchpoint', 'Te los manda el supervisor por correo'], e: 'Se consultan y firman en el sistema de Calidad.' },
    { m: 'sistemas', p: '¿Con qué categoría tipificas en Neko?', o: ['Con la de lo que el cliente pidió al inicio', 'Con la de lo último que se habló', 'Con la más parecida', 'Con "Información de su línea" si fueron varias cosas'], e: 'Categoría exacta de lo que pidió al inicio.' },

    // ================= 1. ¿Es nuestra? =================
    { m: 'nuestra', p: 'Entra una llamada de Internet en Casa pospago de Guadalajara (R5). El cliente dice que no navega y que "ya lo pasaron 3 veces". ¿Qué haces?', o: ['Lo transfiero a la regional de R5 sin entrar a su cuenta', 'Le hago VLR rápido y luego lo transfiero para que no lo vuelvan a pasar', 'Reviso en BES si tiene PUJ para orientarlo y lo transfiero', 'Lo transfiero a Pospago R9 para que ellos lo canalicen'], e: 'Internet en Casa solo se atiende de R9. Entrar a la cuenta de una línea foránea es error fatal, aunque sea para ayudar.' },
    { m: 'nuestra', p: 'Una empresa reporta que su enlace de internet empresarial no funciona en toda la oficina. ¿A dónde va?', o: ['Help Desk Datos', 'Corpovoz, porque es corporativo', 'Lo atiendo con VLR y pruebas', 'Pospago R9'], e: 'Internet empresa siempre va a Help Desk Datos.' },
    { m: 'nuestra', p: 'Cliente de Internet en Casa R9 pospago pide aclaración de un cargo en su factura. ¿Qué haces?', o: ['Transfiero a Pospago', 'Transfiero a CORPO *111', 'Transfiero a Corpovoz', 'Le explico el cargo revisando su factura en BES'], e: 'Lo que no es soporte de Internet en Casa R9 va a Pospago.' },
    { m: 'nuestra', p: 'Línea corporativa pide aclaración de factura. La línea es BES. ¿A dónde va?', o: ['CORPO *111', 'Pospago R9', 'Help Desk Datos', 'Corpovoz en ciego'], e: 'Pago, aclaración, cancelación o suspendida de línea BES → CORPO *111.' },
    { m: 'nuestra', p: 'Un cliente con línea normal prepago (no corporativa) de CDMX dice que no le llegan SMS. ¿Qué haces?', o: ['Lo transfiero a Prepago', 'Le borro VLR en OSSQUERY porque es soporte técnico', 'Lo transfiero a Corpovoz', 'Lo atiendo porque es R9'], e: 'Solo atendemos corporativas e Internet en Casa R9. Líneas normales van a su área.' },
    { m: 'nuestra', p: 'Corporativa: ya hiciste VLR, reinicio y pruebas sin éxito, y otros usuarios de la misma colonia reportan lo mismo. ¿Qué haces?', o: ['Transfiero a Corpovoz por posible falla de zona', 'Transfiero a Pospago y pido que contacten a MSW', 'Levanto un TT por cobertura', 'Transfiero a Help Desk Datos'], e: 'Posible falla por zona en corporativa → Corpovoz.' },
    { m: 'nuestra', p: 'Corporativa con todo correcto en BES, pero detectas una posible falla de aprovisionamiento. ¿Cómo transfieres?', o: ['A Corpovoz en ciego', 'A Corpovoz explicando el caso al asesor', 'A Help Desk Datos con enlace', 'A Pospago pidiendo TT'], e: 'Falla de aprovisionamiento → Corpovoz en ciego.' },
    { m: 'nuestra', p: 'Internet en Casa PREPAGO R9: ya hiciste VLR, reseteo de ubicación y pruebas, y no queda. ¿Qué haces?', o: ['Transfiero a Prepago, explico lo que hice y pido que contacten a MSW para TT', 'Transfiero a Pospago y pido TT a MSW', 'Llamo a Miniswitch para el TT', 'Transfiero a Corpovoz'], e: 'Prepago no resuelto → Prepago, con el mismo pedido que pospago.' },
    { m: 'nuestra', p: '¿En qué caso SÍ puede un asesor de OMT contactar a Miniswitch?', o: ['Solo cuando lo indica la inplant o el supervisor', 'Cuando un Internet en Casa no queda después de las pruebas', 'Cuando hay falla de cobertura confirmada', 'Cuando Pospago no contesta la transferencia'], e: 'OMT no levanta TT ni contacta a MSW, salvo instrucción de la inplant o el supervisor.' },
    { m: 'nuestra', p: 'El cliente quiere portar su número a Telcel en prepago. ¿A dónde va?', o: ['Prepago de su región', 'Corpovoz', 'Pospago', 'CORPO *111'], e: 'Portabilidad → Prepago.' },
    { m: 'nuestra', p: 'Línea corporativa: el ICCID del SIM no coincide con el de la línea y no conecta a la red. ¿Qué haces?', o: ['Transfiero a Prepago para apoyo', 'Le hago cambio de SIM en BES', 'Transfiero a Help Desk Datos', 'Le pido que vaya al CAC por un SIM nuevo'], e: 'ICCID no coincide → Prepago.' },
    { m: 'nuestra', p: 'Corporativa pide activar un SIM nuevo con el mismo número (switcheo). Ya validaste datos y NISI. ¿Qué sigue?', o: ['Transfiero a Corpovoz', 'Lo activo en BES', 'Le ingreso comentario para el CAC', 'Lo transfiero a Prepago'], e: 'Switcheo de SIM → Corpovoz.' },
    { m: 'nuestra', p: 'Extensión de Touchpoint de Corpovoz:', o: ['3350', '3347', '0050', '3382'], e: 'Corpovoz 3350 · Help Desk 3347 · Pospago 0050 · Roaming 3382.' },
    { m: 'nuestra', p: 'Extensión de Touchpoint de Help Desk:', o: ['3347', '3350', '3355', '3311'], e: 'Help Desk 3347.' },
    { m: 'nuestra', p: 'Internet en Casa de Puebla (R7). ¿A qué extensión regional transfieres?', o: ['9971', '9972', '9961', '0049'], e: 'Regionales: R1 9911 … R7 9971 … R9 0049. Las que terminan en 2 son de prepago.' },

    // ================= 2. Validación =================
    { m: 'validar', p: 'Corporativa quiere activar un paquete. No sabe su NISI pero te da el RFC correcto de la empresa. ¿Qué haces?', o: ['Procedo: con una correcta (nombre, dirección o RFC de la empresa) basta', 'Le pido también nombre y dirección de la empresa', 'Lo transfiero a Corpovoz porque no tiene NISI', 'Le pido el IMEI de su equipo'], e: 'Sin NISI basta con UNA correcta: nombre, dirección o RFC de la empresa.' },
    { m: 'validar', p: 'Corporativa estándar quiere suspender por robo y no tiene NISI. ¿Qué haces?', o: ['Transfiero a Corpovoz', 'Pido nombre, RFC y domicilio y suspendo', 'Hago las 5 preguntas de robo y suspendo', 'Le doy la clave de suspensión con el VoBo del ejecutivo'], e: 'Corporativa estándar sin NISI para suspender → Corpovoz. Los 3 datos obligatorios son para PBI / PA.' },
    { m: 'validar', p: 'Corporativa PBI / PA quiere suspender su línea. ¿Qué pides?', o: ['Los 3 datos obligatorios: nombre, RFC y domicilio', 'Solo la clave NISI', 'Una de: nombre, dirección o RFC', 'La transfiero a Corpovoz'], e: 'PBI / PA: 3 datos obligatorios y se procede.' },
    { m: 'validar', p: 'Suspensión por robo de corporativa: ya validaste con NISI. ¿Qué te falta antes de dar la clave?', o: ['El visto bueno del ejecutivo de cuenta por llamada', 'Que el cliente levante denuncia', 'Nada, con NISI es suficiente', 'Autorización de la inplant'], e: 'En robo de corporativa se pide autorización al ejecutivo por llamada.' },
    { m: 'validar', p: '¿Cuántas preguntas de validación lleva una suspensión por robo?', o: ['5 (las 2 normales + 3 adicionales)', '3', '2', '1 si tiene NISI'], e: 'Robo: 5 preguntas en total.' },
    { m: 'validar', p: 'Al dar la clave de suspensión por robo, ¿qué le informas?', o: ['Que la renta y los servicios siguen facturando normalmente', 'Que no se le cobrará mientras esté suspendida', 'Que la línea se cancela en 30 días', 'Que el SIM nuevo le llega a su domicilio'], e: 'La suspensión no detiene la facturación.' },
    { m: 'validar', p: 'Pospago: el cliente no recuerda la marca de su equipo. ¿Cuál de estas SÍ sirve como dato alterno?', o: ['Saldo de la última factura', 'Fecha de nacimiento', 'Fecha de la última recarga', 'Números marcados con mayor frecuencia'], e: 'Pospago alterno: domicilio, RFC (no fecha de nacimiento), forma de pago, correo, antigüedad o saldo de la última factura. Recargas y números marcados son de prepago.' },
    { m: 'validar', p: 'Prepago: el cliente no recuerda la marca de su equipo. ¿Cuál SÍ sirve?', o: ['Importe de la última recarga', 'RFC', 'Saldo de la última factura', 'Forma de pago'], e: 'Prepago alterno: fecha o importe de la última recarga, o números más marcados.' },
    { m: 'validar', p: 'Corporativa sin NISI y sin ningún dato de la empresa pide saber cuántos megas tiene. ¿Qué haces?', o: ['No doy información; le pido validar sus datos con su administrador', 'Le doy solo los megas porque no es un movimiento', 'Lo transfiero a Corpovoz', 'Le pido el IMEI para validar'], e: 'Sin validación no hay información.' },
    { m: 'validar', p: 'Corporativa sin NISI necesita una activación urgente. ¿Qué opción tienes?', o: ['Contactar al ejecutivo de cuenta (en SMART) para autorización', 'Activarlo con su nombre completo', 'Pedirle su INE por correo', 'Ninguna, solo transferir'], e: 'Sin NISI se puede pedir autorización al ejecutivo de cuenta.' },

    // ================= 3. La llamada =================
    { m: 'llamada', p: 'Entra la llamada y no se escucha nada. ¿Qué haces?', o: ['Repito el saludo 2 veces cada 20 segundos y si no responde, despedida por falta de audio', 'Cuelgo de inmediato para no subir el AHT', 'Espero en silencio a que hable', 'Lo pongo en hold y espero un minuto'], e: 'Script de sin audio: 2 veces cada 20 s y despedida.' },
    { m: 'llamada', p: 'Llevas 2 minutos revisando BES y el cliente está en espera. ¿Qué debiste hacer?', o: ['Retomarlo cada minuto: "Continúo con usted, permítame un minuto más"', 'Nada, si está en hold no importa', 'Explicarle qué pantalla estás revisando', 'Retomarlo solo cuando tengas la respuesta'], e: 'Se retoma cada minuto.' },
    { m: 'llamada', p: '¿Cuál de estas frases es correcta?', o: ['"Permítame un momento en línea para verificar"', '"Déjeme ver qué tiene"', '"Por lo que tengo entendido, su plan…"', '"Vamos a revisar la suscripción en BES"'], e: 'No se dice "déjeme ver", ni "por lo que tengo entendido", ni se narra el sistema.' },
    { m: 'llamada', p: 'El cliente pregunta qué le van a pedir en Corpovoz. ¿Qué respondes?', o: ['Que ahí le darán la información completa, sin suponer requisitos', 'Le explico los requisitos que creo que le pedirán', 'Le digo que lleve su INE y RFC por si acaso', 'Le digo que no sé y lo transfiero'], e: 'No se da información que no sabemos con certeza.' },
    { m: 'llamada', p: 'El cliente dice que te escucha muy bajo. ¿Qué haces?', o: ['Ajusto el micrófono y le confirmo que ya me escucha bien', 'Hablo más fuerte y sigo', 'Le pido que suba el volumen de su equipo', 'Le pido que vuelva a marcar'], e: 'Se atiende la observación y se valida.' },
    { m: 'llamada', p: 'Resolviste la falla con VLR, pero el usuario va a probar más tarde. ¿Qué cierre es el correcto?', o: ['Le indico que si persiste vuelva a marcar u ofrezco llamada de seguimiento', 'Le doy por resuelto y cierro', 'Le doy mi extensión directa', 'Lo transfiero a Pospago por si acaso'], e: 'Dar seguimiento o indicar que vuelva a marcar es parte de la proactividad.' },
    { m: 'llamada', p: '¿Mínimo cuántas veces personalizas al cliente con su apellido?', o: ['3', '1', '2', '5'], e: 'Mínimo 3 veces.' },
    { m: 'llamada', p: 'En la evaluación de calidad, ¿qué rubro vale más?', o: ['Instrucciones claras y precisas (14)', 'Cubre la necesidad (12)', 'Tiempo de atención (12)', 'Consulta los sistemas (10)'], e: 'Instrucciones claras y precisas: 14 puntos.' },
    { m: 'llamada', p: 'Un compañero habla fuerte junto a ti mientras consultas BES. ¿Qué haces?', o: ['Pongo mute o hold mientras consulto', 'Le pido al cliente que me disculpe el ruido', 'Sigo, no es mi culpa', 'Cuelgo y le regreso la llamada'], e: 'El cliente no debe escuchar a tus compañeros: mute/hold.' },
    { m: 'llamada', p: 'Hay un evento en la red y el cliente reporta falla. ¿Qué script usas?', o: ['"Se está interviniendo la red…" y tomo su número para dar prioridad a su reporte', '"La red opera de manera normal…"', 'Le digo que espere 72 horas', 'Le levanto un TT'], e: 'Con evento: script de intervención de la red.' },

    // ================= 4A. Internet en Casa =================
    { m: 'intec', p: 'Internet en Casa R9: "me sale que cambié de ubicación pero no he movido el módem, ayer se fue la luz". ¿Qué haces?', o: ['Confirmo que no lo movió y hago reseteo de ubicación / celdas sin costo', 'Hago cambio de ubicación con costo de $100', 'Le pido que regrese el módem a su lugar', 'Lo transfiero a Pospago para que pidan TT a MSW'], e: 'Cortes de luz o variaciones generan el mensaje; se resuelve con reseteo sin costo.' },
    { m: 'intec', p: 'El cliente se mudó y llevó el módem a su nueva casa (plan WiFi Telcel 7). ¿Qué procede?', o: ['Cambio de ubicación con costo de $100 a su siguiente factura', 'Reseteo de ubicación sin costo', 'No se puede: debe contratar otro plan', 'Lo transfiero a Pospago'], e: 'Si sí lo movió: cambio de ubicación con costo.' },
    { m: 'intec', p: 'Cliente con WiFi Telcel 13 se lleva el módem de vacaciones. ¿Qué pasa?', o: ['Sigue navegando: el 13 no se bloquea al moverlo', 'Se bloquea y paga $100 por cambio de ubicación', 'Se bloquea hasta que regrese', 'Debe hacer reseteo de celdas'], e: 'El WiFi Telcel 13 es de modalidad móvil.' },
    { m: 'intec', p: 'Internet en Casa Amigo (prepago) movió el módem a otra casa. ¿Cómo paga el cambio de ubicación?', o: ['Con una recarga de entretenimiento de $100', 'A su siguiente factura', 'Con el paquete de 25 GB', 'Es gratis en prepago'], e: 'Prepago no tiene factura: se paga con recarga de entretenimiento.' },
    { m: 'intec', p: 'Pospago navega lento y en BES los datos disponibles están en 0. ¿Qué le ofreces?', o: ['Más Datos para tu Casa: 25 GB por $100 a su siguiente factura', 'Reseteo de ubicación sin costo', 'Paquete de 8 GB por $349', 'Borrado de VLR y reinicio'], e: 'Datos en 0 = PUJ: se ofrece MDC25.' },
    { m: 'intec', p: 'Internet en Casa Amigo navega lento porque ya usó sus GB. El cliente pide "el paquete de 25 GB". ¿Qué le dices?', o: ['En Amigo no aplica: si se acabaron los GB, se acabó la vigencia y debe recargar', 'Se lo activo con cargo a saldo', 'Se lo activo y lo paga en el OXXO', 'Le hago reseteo de celdas'], e: 'Amigo no tiene PUJ ni paquete para recuperar velocidad.' },
    { m: 'intec', p: 'El cliente dice "ya pagué mi factura y sigo lento". Está en PUJ. ¿Qué explicas?', o: ['Que pagó su ciclo anterior; los GB de este mes se entregaron en su fecha de corte y ya los consumió', 'Que el pago tarda 72 horas en reflejarse', 'Que debe reiniciar el módem para que se aplique el pago', 'Que lo transfiero a Pospago para revisar el pago'], e: 'Es el script del PUJ: el pago corresponde al ciclo anterior.' },
    { m: 'intec', p: 'En BES 360 la suscripción dice "Redirigir al cliente al portal para establecer nueva localización". ¿Qué significa?', o: ['Nunca se ha registrado ni ha navegado', 'Llegó al PUJ', 'Movió el módem de ubicación', 'La línea está suspendida por pago'], e: 'No hay ubicación guardada: no ha hecho su primer registro.' },
    { m: 'intec', p: 'En BES el estado del registro dice "Normal". ¿Qué te dice eso?', o: ['Que ya navegó y tiene GEOLK activo', 'Que no tiene adeudos', 'Que no está en PUJ', 'Que el módem es homologado'], e: '"Normal" = ya usó el servicio y se activó la geolocalización.' },
    { m: 'intec', p: 'Internet en Casa no navega, la línea está activa y con datos. ¿Cuál es el orden correcto?', o: ['VLR y reseteo de ubicación → reinicio del módem → pruebas', 'Cambio de ubicación con costo → pruebas', 'Transferir a Pospago → pedir TT', 'Ofrecer MDC25 → reinicio'], e: 'VLR + reseteo de ubicación, reinicio y pruebas.' },
    { m: 'intec', p: 'Quieres hacer pruebas pero el cliente está en su trabajo, lejos del módem. ¿Qué haces?', o: ['Acuerdo una hora para regresarle la llamada o que marque cuando esté con el módem', 'Hago VLR y doy por resuelto', 'Hago cambio de ubicación por si acaso', 'Lo transfiero a Pospago'], e: 'Sin el módem no hay pruebas básicas.' },
    { m: 'intec', p: 'LED rojo. Ya cambió el módem de lugar, lo reseteó, hiciste VLR y reseteo de celdas. Sigue en rojo. ¿Qué sigue?', o: ['Que meta la SIM en un celular; si toma señal, que lleve el módem al CAC', 'Transferir a Pospago y pedir TT a MSW', 'Cambio de ubicación con costo', 'Activar MDC25'], e: 'Si la SIM funciona en el celular, el problema es el módem.' },
    { m: 'intec', p: 'El cliente puso la SIM del módem en su celular "para probar" y luego la regresó, pero no navega. ¿Qué explicas?', o: ['La SIM está ligada al módem; en otro equipo se bloquea. Al regresarla se valida y se hacen pruebas', 'Que perdió el servicio y debe comprar otra SIM', 'Que debe pagar $100 de cambio de ubicación', 'Que debe esperar al corte'], e: 'Fuera del módem se bloquea; al regresar al módem se restablece.' },
    { m: 'intec', p: 'El cliente olvidó la contraseña del portal de Internet en Casa y no puede recuperarla. ¿Qué haces en BES?', o: ['Actualizo el correo en Modificar Cliente para resetear el registro', 'Hago reseteo de ubicación', 'Hago cambio de ubicación con costo', 'Le doy una contraseña temporal'], e: 'Modificar el correo resetea el registro; el cliente se registra de nuevo.' },
    { m: 'intec', p: 'El cliente quiere cambiar la contraseña de su WiFi. ¿Cómo se hace?', o: ['Entrando al módem por IP a su configuración', 'Desde BES, en Modificar Cliente', 'Con un reseteo de ubicación', 'Desde el portal www.telcel.com/wifi'], e: 'La del WiFi se cambia en el módem (por IP). La del portal es otra cosa.' },
    { m: 'intec', p: 'Internet en Casa R9 suspendido por falta de pago. ¿Qué haces?', o: ['Le informo y transfiero a Pospago', 'Le hago VLR y reseteo', 'Lo transfiero a CORPO *111', 'Le ofrezco MDC25'], e: 'Pagos no son soporte: Pospago.' },
    { m: 'intec', p: 'El cliente quiere contratar Internet en Casa con un módem que compró en Amazon. ¿Qué es lo importante?', o: ['Debe estar homologado por Telcel; si no es de Telcel, el servicio no se garantiza', 'Cualquier módem 4G funciona', 'Solo funcionan módems 5G', 'No se permite módem propio'], e: 'Debe ser homologado.' },
    { m: 'intec', p: 'Cliente R9: "¿por qué mi celular navega más rápido que mi Internet en Casa?" ¿Qué respondes?', o: ['Cada oferta tiene su velocidad; la del módem depende de ubicación, red, módem y equipos conectados', 'Que su módem está dañado', 'Que está en PUJ', 'Que necesita cambio de ubicación'], e: 'Son ofertas distintas con velocidades distintas.' },
    { m: 'intec', p: 'WiFi Telcel 3 llegó a su PUJ. ¿A qué velocidad navega?', o: ['Hasta 5 Mbps', 'Velocidad máxima, no tiene PUJ', '1 Mbps', 'Se corta el servicio'], e: 'WiFi Telcel 3: PUJ de 150 GB, después hasta 5 Mbps.' },
    { m: 'intec', p: '¿Cuál es el APN de Internet en Casa?', o: ['hogar.itelcel.com', 'internet.itelcel.com', 'modem.itelcel.com', 'wifi.telcel.com'], e: 'APN: hogar.itelcel.com' },
    { m: 'intec', p: 'Activaste 25 GB de MDC25 y al corte le sobraron 10 GB. ¿Qué pasa con ellos?', o: ['Se pierden', 'Se acumulan al siguiente mes', 'Se le reembolsan', 'Se pasan a su celular'], e: 'Los GB del paquete que no use en el ciclo se pierden.' },

    // ================= 4B. Corporativas =================
    { m: 'corpo', p: 'Corporativa no navega. Línea activa, con datos, sin restricciones. ¿Qué haces primero?', o: ['Borrado de VLR, reinicio del equipo y pruebas', 'Transferir a Corpovoz', 'Ofrecer un paquete de datos', 'Retirar BLINT'], e: 'VLR + reinicio + pruebas. Casi siempre queda.' },
    { m: 'corpo', p: 'Llama el administrador de la empresa por la línea de un empleado que no navega. ¿Qué haces?', o: ['VLR y le indico que el usuario final reinicie y prenda datos; si persiste, que vuelva a marcar', 'Le digo que tiene que llamar el usuario final', 'Lo transfiero a Corpovoz', 'Le hago cambio de SIM'], e: 'Plantilla "No navega usuario final".' },
    { m: 'corpo', p: 'La línea tiene BLINT. El usuario tiene NISI y pide quitarlo. ¿Qué haces?', o: ['Retiro el BLINT y le indico reiniciar el equipo', 'Le digo que lo vea con su administrador', 'Lo transfiero a Corpovoz', 'Le activo un paquete'], e: 'Con NISI se retira a solicitud.' },
    { m: 'corpo', p: 'La línea tiene BLINT y el usuario NO tiene NISI. ¿Qué haces?', o: ['Le doy bolsa y renovación y que lo valide con el administrador de su empresa', 'Retiro el BLINT porque es soporte', 'Lo transfiero a Corpovoz', 'Le pido el RFC y lo retiro'], e: 'Sin NISI no se retira.' },
    { m: 'corpo', p: 'Intentas quitar el BLINT y el sistema dice que el usuario tiene más activaciones de las permitidas. ¿Qué haces?', o: ['Le indico que se comunique con su ejecutivo', 'Lo intento de nuevo más tarde', 'Lo transfiero a Help Desk', 'Le activo un paquete para compensar'], e: 'Ese mensaje se resuelve con el ejecutivo.' },
    { m: 'corpo', p: 'Línea en estatus EM (enrutada a mensaje). El usuario dice que la empresa ya pagó. ¿Qué haces?', o: ['Lo transfiero al área administrativa', 'Le quito el EM en BES', 'Le hago VLR', 'Le digo que espere 24 horas'], e: 'EM: con el administrador; si ya pagaron, al área administrativa.' },
    { m: 'corpo', p: 'Línea con estatus SP suspendida, sin NISI. ¿Qué le indicas?', o: ['Que se comunique con el administrador de su empresa', 'Que pague en CORPO *111', 'Que vaya al CAC', 'Que haga una recarga'], e: 'SP: con su administrador.' },
    { m: 'corpo', p: 'La línea es de plan CONTROLADO y quiere 3 GB. ¿Qué paquete buscas?', o: ['Más Datos Controlado 3 GB', 'Más Datos PosPago 3 GB', 'Más Datos para tu Casa', 'Viajero 3 GB'], e: 'Controlado → Más Datos Controlado. BES solo muestra los compatibles.' },
    { m: 'corpo', p: 'La línea es de plan ABIERTO y quiere 8 GB. ¿Qué paquete y precio?', o: ['Más Datos PosPago 8 GB, $349', 'Más Datos Controlado 8 GB, $349', 'Más Datos PosPago 8 GB, $100', 'Más Datos para tu Casa, $100'], e: 'Abierto → PosPago. El de 8 GB cuesta $349.' },
    { m: 'corpo', p: 'Quieres activar el paquete que pide el cliente y BES no lo permite. ¿Qué haces?', o: ['Transfiero a Corpovoz', 'Activo el más parecido que sí aparezca', 'Le digo que no se puede y cierro', 'Lo intento desde PAC'], e: 'Si BES no permite la activación → Corpovoz.' },
    { m: 'corpo', p: 'El usuario quiere pasar su número corporativo a una línea personal. ¿Qué le dices?', o: ['La línea es de la empresa: debe verlo con su administrador (cesión de derechos)', 'Lo transfiero a Pospago', 'Se hace en el CAC con su INE', 'Lo cambio en BES'], e: 'Cesión de derechos: con el administrador.' },
    { m: 'corpo', p: 'El usuario quiere compartir internet de su celular a su laptop y no puede. ¿Qué haces?', o: ['Le doy indicaciones para activar el hotspot y hago pruebas', 'Le activo un paquete', 'Le digo que no se puede en líneas corporativas', 'Lo transfiero a Help Desk Datos'], e: 'Es soporte: hotspot y pruebas.' },
    { m: 'corpo', p: 'El cliente pide que le activen un eSIM. ¿Qué procede?', o: ['Ingresar comentario para el CAC y que acuda con identificación oficial vigente', 'Activarlo en BES', 'Transferirlo a Prepago', 'Mandarlo con su administrador'], e: 'eSIM y entrega de SIM: comentario para el CAC.' },
    { m: 'corpo', p: 'Línea en BES suspendida. ¿A dónde va?', o: ['CORPO *111', 'Corpovoz en ciego', 'Con su administrador', 'Prepago'], e: 'Suspendida (línea BES) → CORPO *111.' },
    { m: 'corpo', p: '¿Cuál es la diferencia entre "Sin datos" y "Megas disponibles" en la atención?', o: ['Sin datos: ya no tiene y se le dan medios para un paquete. Megas disponibles: solo pregunta cuánto le queda', 'Son lo mismo', 'Sin datos se transfiere a Corpovoz', 'Megas disponibles requiere NISI y Sin datos no'], e: 'En ambos se informa bolsa y renovación; en Sin datos además medios de activación.' },

    { m: 'corpo', p: 'Corporativa no navega, tiene megas, y está llamando desde el mismo celular (no tiene otro número). ¿Qué haces?', o: ['Que reinicie el equipo y vuelva a marcar en 5–10 minutos para dar seguimiento', 'Le hago Detach y le pido retirar el SIM mientras sigue en la llamada', 'Lo transfiero a Corpovoz', 'Le pido que pruebe el SIM en otro equipo'], e: 'Sin número alterno no puedes guiarlo mientras apaga el equipo: reinicio y seguimiento en 5–10 min.' },
    { m: 'corpo', p: 'Corporativa con plan CONTROLADO: ¿dónde ves sus megas disponibles?', o: ['Mixtos → Saldo Internet Plan Mix.', 'Datos → Ver más', 'OSSQUERY', 'Consola de Internet en tu Casa'], e: 'Controladas: Mixtos → Saldo Internet Plan Mix. Abiertas: Datos → Ver más.' },
    { m: 'corpo', p: 'Corporativa no navega y no tiene megas. ¿Qué le ofreces?', o: ['Un paquete adicional (con NISI) o recarga Internet Amigo', 'Borrado de VLR', 'Transferirlo a Corpovoz', 'Restablecer ajustes de red'], e: 'Sin megas no hay falla técnica: paquete o recarga.' },
    { m: 'corpo', p: 'Con número de contacto: ¿cuál es el orden correcto?', o: ['Apagar y retirar SIM 10–15 s → Detach y Eliminar VLR → encender, WiFi apagado, datos activos y probar', 'Detach → restablecer ajustes de red → retirar SIM', 'Probar SIM en otro equipo → Detach → reiniciar', 'Restablecer APN → transferir a Corpovoz'], e: 'Primero SIM fuera + Detach/VLR + prueba; después ajustes de red/APN; después ICCID y otro equipo.' },
    { m: 'corpo', p: 'Ya hiciste todo. Pones el SIM en otro equipo y SÍ navega. Es una línea empresarial. ¿Qué indicas?', o: ['Falla del equipo: que lo vea con su administrador', 'Falla del SIM: que lo vea con su administrador', 'Que vaya al CAC por otro SIM', 'Lo transfiero a Corpovoz en ciego'], e: 'Si el SIM navega en otro equipo, falla el equipo: empresarial con administrador, personal al CAC.' },
    { m: 'corpo', p: 'Ya hiciste todo. Pones el SIM en otro equipo y TAMPOCO navega. ¿Qué es lo más probable?', o: ['Falla del SIM: que lo valide con su administrador', 'Falla del equipo', 'Falla de zona', 'Le faltan megas'], e: 'Si tampoco navega en otro equipo, el problema es el SIM.' },
    { m: 'corpo', p: '¿Con qué números empieza el ICCID de un SIM Telcel?', o: ['8952', '5255', '0049', '3350'], e: 'El ICCID empieza con 8952.' },
    { m: 'corpo', p: '¿Cuál es el APN de datos de un celular?', o: ['internet.itelcel.com, usuario webgprs, contraseña webgprs2002', 'hogar.itelcel.com', 'internet.itelcel.com, sin usuario ni contraseña', 'wap.itelcel.com, usuario telcel'], e: 'Celular: internet.itelcel.com / webgprs / webgprs2002. hogar.itelcel.com es de Internet en Casa.' },

    // ================= 4C. Smartwatch y roaming =================
    { m: 'sva', p: 'Cliente con plan CONTROLADO quiere activar su Apple Watch. ¿Qué le dices?', o: ['Que el servicio solo aplica para planes abiertos', 'Que se lo activo con cargo de $99', 'Que necesita SIM 6.4 y listo', 'Que lo vea en el CAC'], e: 'SmartWatch IoT solo aplica a plan abierto.' },
    { m: 'sva', p: '¿Cuánto cuesta el SmartWatch IoT?', o: ['$99 al mes por reloj', '$100 por única vez', '$99 por única vez', '$149 al mes'], e: '$99 mensuales por cada reloj.' },
    { m: 'sva', p: 'El SIM del cliente es versión 6.2. Quiere activar su smartwatch. ¿Qué pasa?', o: ['No cumple: necesita SIM 6.4 o superior', 'Sí cumple', 'Solo necesita actualizar el iPhone', 'Solo aplica si es Samsung'], e: 'SIM 6.4 o superior (en eSIM no se revisa).' },
    { m: 'sva', p: '¿Quién mete la línea a la lista blanca de SmartWatch?', o: ['El ejecutivo de cuenta o la inplant', 'El asesor de OMT', 'El cliente desde Mi Telcel', 'Miniswitch'], e: 'Ejecutivo de cuenta o inplant; tarda 2 horas.' },
    { m: 'sva', p: 'El cliente ya tiene 2 Apple Watch vinculados y quiere un tercero. ¿Qué le dices?', o: ['Que el máximo es 2 Apple Watch por cuenta', 'Que sí, con otro cargo de $99', 'Que debe quitar uno en el CAC', 'Que solo si es Samsung'], e: 'Máximo 2 Apple o 1 Samsung.' },
    { m: 'sva', p: 'La activación del reloj no pasa. ¿Qué servicios revisas en la línea?', o: ['VoLTE y VoWiFi', 'Roaming y Sin Frontera', 'BLINT', 'GEOLK'], e: 'Sin VoLTE y VoWiFi no se activa.' },
    { m: 'sva', p: 'El cliente está en EE. UU. y no tiene servicio. Línea activa, con datos y bien aprovisionada. ¿Qué haces?', o: ['Transfiero a Roaming', 'Le activo un Viajero', 'Le hago VLR y le pido reiniciar', 'Lo transfiero a Corpovoz'], e: 'Falla de roaming con todo validado → Roaming.' },
    { m: 'sva', p: 'El cliente viajará a EE. UU. ¿Qué debe tener activado en su equipo?', o: ['VoLTE y roaming', 'Solo datos móviles', 'Modo avión con WiFi', 'Nada, es automático'], e: 'VoLTE y roaming; y validar Sin Frontera y VoWiFi en la línea.' },

    // ================= 5. Cierre y registro =================
    { m: 'registro', p: 'Activaste un paquete de 8 GB. ¿Qué es obligatorio en tu bitácora?', o: ['El ticket Neko y el paquete', 'Solo el comentario', 'El número del cliente', 'La hora de la llamada'], e: 'Sin ticket Neko y paquete no se paga tu SVA.' },
    { m: 'registro', p: '¿Cómo llenas el Motivo principal en la bitácora?', o: ['Lo elijo de la lista', 'Lo escribo con mis palabras', 'Copio lo de Neko', 'Lo dejo vacío si ya está en Neko'], e: 'Motivo y paquete se eligen de la lista.' },
    { m: 'registro', p: '¿Qué comentario escribes en la bitácora?', o: ['El comentario oficial del manual, cambiando solo lo que va entre paréntesis', 'El que me enseñó mi compañero', 'Uno corto con mis palabras', 'El de la bitácora del mes pasado'], e: 'Todos usan los mismos comentarios oficiales.' },
    { m: 'registro', p: 'Encontraste en tu bitácora una plantilla vieja que dice "SE REALIZA TT, SE INFORMA EN 72 H". ¿La usas?', o: ['No: OMT no levanta TT', 'Sí, si es falla de cobertura', 'Sí, si el supervisor no está', 'Sí, cambiando las horas'], e: 'Esas plantillas ya no aplican.' },
    { m: 'registro', p: 'Neko no guarda tu ticket. ¿Qué es lo más probable?', o: ['No elegiste la categoría exacta', 'Neko está caído', 'Falta el ticket de la bitácora', 'El cliente no dio NISI'], e: 'Neko exige la categoría exacta.' },
    { m: 'registro', p: '¿Qué llamadas se tipifican en Neko?', o: ['Todas', 'Solo las de paquete', 'Solo las transferidas', 'Solo las resueltas'], e: 'Neko es obligatorio para todas.' },
    { m: 'registro', p: 'Antes del script de salida, ¿qué preguntas?', o: ['"¿Hay algo más en lo que le pueda apoyar?"', '"¿Me califica con 10?"', '"¿Le activo un paquete?"', 'Nada'], e: 'Disponibilidad: vale 10 puntos en calidad.' },

    // ================= Reglas del piso =================
    { m: 'piso', p: 'Entras 7:00 y te conectas 7:06. ¿Qué cuenta?', o: ['Retardo', 'Nada, hay 10 minutos de tolerancia', 'Falta', 'Excedente'], e: 'Retardo = más de 5 minutos tarde.' },
    { m: 'piso', p: 'Tu turno es de 7 a 15. ¿A qué hora es lo más temprano que puedes ir a comer?', o: ['11:00', '9:00', '10:00', 'A la hora que quieras'], e: 'RRHH no permite comer antes de la mitad del turno.' },
    { m: 'piso', p: 'Tu celular se quedó sin pila. ¿Lo puedes cargar en la computadora?', o: ['No, está prohibido cargar cualquier cosa en la computadora', 'Sí, si no estás en llamada', 'Sí, en el puerto de atrás', 'Solo en tu hora de comida'], e: 'Los USB son solo para el equipo de trabajo.' },
    { m: 'piso', p: 'Tu lugar asignado está junto a la ventana y hace frío. ¿Te cambias al lugar libre de enfrente?', o: ['No, solo con autorización del supervisor', 'Sí, si está libre', 'Sí, si avisas a tu compañero', 'Sí, solo por ese día'], e: 'Cada quien tiene su lugar asignado.' },
    { m: 'piso', p: 'Tuviste un acta este mes, pero tus métricas te dejan en 2.º lugar del draft. ¿Qué lugar te toca?', o: ['El último', 'El 2.º', 'Bajas un lugar', 'El 5.º'], e: 'Acta o amonestación = último lugar.' },
    { m: 'piso', p: 'Tu AHT es de 5:00. ¿Te beneficia en el draft?', o: ['No: se castiga la diferencia contra 8:00 hacia arriba y hacia abajo', 'Sí, entre más bajo mejor', 'No cuenta en el draft', 'Sí, te da 100 puntos'], e: 'Un AHT muy bajo puede significar llamadas sin resolver.' },
    { m: 'piso', p: '¿Cuánto pesa la calidad (QA) en el draft?', o: ['25 %', '10 %', '20 %', '50 %'], e: 'Llamadas 25, Calidad 25, NPS 20, Adherencia 10, Excedentes 10, AHT 10.' },
    { m: 'piso', p: 'Tienes 1 falta y 2 retardos en el mes. ¿Cuánto sacas de adherencia en el draft?', o: ['80', '85', '90', '70'], e: '100 − 10 (falta) − 5 − 5 (retardos) = 80.' },
    { m: 'piso', p: 'Desde enero de 2027, ¿cuándo es el corte del draft?', o: ['Cada miércoles, con el promedio del mes', 'Cada fin de mes', 'Cada lunes', 'Cada quincena'], e: 'Corte semanal cada miércoles.' },
    { m: 'piso', p: 'Inventaste una despedida que "suena más bonita". ¿La puedes usar?', o: ['No: se propone al supervisor y, si se aprueba, se cambia para todos', 'Sí, si al cliente le gusta', 'Sí, si no afecta la calificación', 'Sí, solo en llamadas largas'], e: 'Todos usan los mismos scripts.' },
    { m: 'piso', p: '¿Cuál es la meta de nivel de servicio?', o: ['Más de 75 %', '95 %', '70 %', 'Más de 80 %'], e: 'Nivel de servicio > 75 %, efectividad 95 %, productividad 70 %.' },

    // ================= Consulta rápida =================
    { m: 'consulta', p: '¿Cuál es el PUJ del Internet en tu Casa Plus 3?', o: ['100 GB', '75 GB', '150 GB', '125 GB'], e: 'Plus 2: 75 · Plus 3: 100 · Plus 4: 125 · Plus 7: 250 · Plus 13: 450.' },
    { m: 'consulta', p: 'Recarga Amigo de $200: ¿cuántos GB y qué vigencia?', o: ['30 GB, 30 días', '20 GB, 25 días', '45 GB, 30 días', '15 GB, 15 días'], e: '$200 = 30 GB por 30 días a 10 Mbps.' },
    { m: 'consulta', p: '¿Cuánto cuesta el Viajero 7 GB + WA y cuánto dura?', o: ['$599, 15 días', '$299, 7 días', '$949, 20 días', '$699, 15 días'], e: 'Viajero 3 GB $299/7 d · 7 GB $599/15 d · 15 GB $949/20 d · 30 GB $1,749/30 d.' },
    { m: 'consulta', p: '¿Para qué sirve OSSQUERY?', o: ['Borrado de VLR, detach y problemas con SMS', 'Consultar claves NISI', 'Tipificar llamadas', 'Ver consumos de Internet en Casa'], e: 'Herramienta principal de soporte técnico.' },
    { m: 'consulta', p: '¿Dónde buscas al ejecutivo de cuenta de una empresa?', o: ['SMART', 'PAC', 'Neko', 'BES'], e: 'SMART es el directorio empresarial.' },
    { m: 'consulta', p: 'El sistema "Integrador / TANGO"…', o: ['Ya es obsoleto', 'Sirve para activar paquetes', 'Es donde se ven los megas disponibles', 'Sirve para quitar BLINT'], e: 'Sistema viejo; ya no se usa.' },
    { m: 'consulta', p: '¿Cuántos equipos se recomiendan en WiFi Telcel 7?', o: ['5', '2', '10', 'Ilimitados'], e: 'WiFi Telcel 3: 2 · 7: 5 · 13: 10.' }
];

// ---------------------------------------------------------------------
//  Calendario: qué temas entran cada semana
//  Antes del 4 de enero de 2027 hay un examen DIAGNÓSTICO de todo.
//  Desde el 4 de enero, cada lunes cambia el tema y el ciclo de 8 semanas se repite.
// ---------------------------------------------------------------------
export const INICIO_2027 = '2027-01-04';
export const CICLO = [
    { titulo: '¿Es nuestra? y validación', modulos: ['nuestra', 'validar'] },
    { titulo: 'Herramientas, atención y registro', modulos: ['sistemas', 'llamada', 'registro'] },
    { titulo: 'Internet en Casa I', modulos: ['intec'] },
    { titulo: 'Internet en Casa II', modulos: ['intec'] },
    { titulo: 'Líneas corporativas', modulos: ['corpo'] },
    { titulo: 'Smartwatch, roaming y consulta', modulos: ['sva', 'consulta'] },
    { titulo: 'Reglas del piso', modulos: ['piso'] },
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
