# Migración coordinada de acceso a Firebase — Methanex

## Qué cambia
- El QR público y los seis modelos de papel se mantienen. El navegador solo envía una carta a `POST /api/wish`. No le corresponde leer cartas ajenas, actualizar estados, activar comandos ni borrar datos.
- El servidor valida nombre (36), deseo (140), papel (0–5), lenguaje y solicitudes duplicadas. La moderación la decide el servidor. El límite por IP es persistente; ajústalo para el WiFi compartido del evento.
- Las pantallas antiguas de Esfera y su administrador usan Firebase Authentication. El rol `display` puede leer solo cartas aprobadas y los ajustes/comandos requeridos; `admin` controla la operación. La pantalla principal Santa Methanex conserva el emparejamiento y flujo existente.
- El emisor backend utiliza una identidad reservada y acotada por reglas. El servidor Santa se autentica al consultar y borrar cartas. El borrado conserva ETag y confirmación.
- No se incluyen secretos ni se modifican datos de producción en esta rama.

## Importante: las reglas se aplican a toda la instancia
Este archivo de reglas es una **propuesta de cierre** para la instancia compartida. No desplegarlo directamente sin revisar los demás consumidores. Por ejemplo, existe otra experiencia Noche de Deseos que usa `/methanex`, y versiones anteriores pueden usar rutas raíz antiguas. Nunca copiar la regla abierta global ni conservar permisos generales en un ancestro de `esfera_deseos`. Las reglas de lectura y escritura se propagan hacia abajo.

## Orden de activación
1. En una ventana sin eventos, revisar solo nombres de nodos y reglas activas en Firebase, inventariando aplicaciones y dueños. Respaldar reglas y datos con acceso privado. Migrar los consumidores adicionales a permisos específicos o a otra instancia; no borrar nodos.
2. Crear cuentas de servicio dedicadas con permisos mínimos para Realtime Database. Configurar `FIREBASE_SERVICE_ACCOUNT_JSON` como variable sensible de servidor en **ambos** proyectos Vercel (JSON íntegro, en una sola línea). Nunca pegar la clave en un archivo, chat, repo o variable pública. Usar cuentas separadas y restringidas, no una cuenta de Editor de todo el proyecto. Configurar también `ESFERA_RATE_SECRET` (aleatorio, mínimo 32 caracteres) en Esfera y, opcionalmente, `ESFERA_RATE_LIMIT` (20–500/min, por defecto 120).
3. Habilitar correo/contraseña en Firebase Authentication si se usan las pantallas/administrador originales de Esfera. Crear usuarios autorizados, asignarles `esferaRole: admin` o `display` mediante una cuenta de gestión de Auth (script: `node scripts/set-role.cjs UID admin|display`). No crear una cuenta de usuario con UID reservado `esfera-letter-service`. Usar contraseñas fuertes y distintas de otros proyectos. No se cambia el login ya existente de Santa Methanex.
4. Revisar el código y probar estas ramas inicialmente con el emulador. Publicar ambos frontends/backends coordinadamente, manteniendo la configuración actual de Vercel. Las credenciales de producción no deben configurarse indiscriminadamente en previews públicos.
5. Con los consumidores de la instancia inventariados y todos verificados, componer las reglas finales con las políticas de los demás nodos ya migrados. Activarlas en Firebase. No se requiere cambiar la URL pública/QR.
6. Verificar con datos sintéticos: público envía carta (uno de los seis papeles), reintento no duplica, Santa lista solo aprobadas, modo manual requiere aprobación, grilla y lectura funcionan, pantalla antigua ve solo aprobadas y operador puede moderar. Para el borrado, probar el flujo ETag en un emulador o entorno de prueba, **nunca borrar todas las cartas de producción como test**. Comprobar que una solicitud sin autenticación obtiene 401/403 sin recuperar datos. Confirmar que funcionan también los demás proyectos.
7. Actualizar los equipos del evento a la nueva versión. Una página antigua abierta antes del cambio de reglas podría dejar de enviar o controlar cartas: recargarla.
8. Ante un problema, mantener el cierre y restaurar una versión compatible o programar mantenimiento; evitar reabrir la raíz. Rotar claves y retirar los accesos antiguos. El nodo `privateRate` guarda hashes de IP (no IP ni cartas) con última ventana de uso; programar limpieza de entradas antiguas con un servicio administrativo.

## Pruebas reproducibles
```sh
npm ci
npm test
npm run test:rules
```
`test:rules` inicia exclusivamente un emulador con proyecto `demo-...` y no usa la base real. La versión del CLI de pruebas está fijada para compatibilidad con Java 21. El CLI de producción debe usarse actualizado y con el proyecto explícito.

Pendiente de revisión separada: endpoints de voz IA de la versión antigua de Esfera, que no intervienen en el flujo de cartas con Santa Methanex.
