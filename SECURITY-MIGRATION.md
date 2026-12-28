# Migración coordinada de acceso a Firebase — Methanex

- El público usa el mismo QR y los seis papeles. `POST /api/wish` valida carta, estado, duplicados y límite por IP.
- Los servidores utilizan **identidades técnicas de Firebase Authentication**, sin claves de servicio IAM. Las contraseñas solo residen en variables sensibles de Vercel: `FIREBASE_BACKEND_EMAIL`, `FIREBASE_BACKEND_PASSWORD` (distintas por proyecto), y `ESFERA_RATE_SECRET` solo en Esfera.
- El backend emisor puede crear cartas, leer modo de moderación, actualizar el aviso visual y mantener su contador de frecuencia. Santa puede leer la lista y borrar el conjunto solo mediante su endpoint de administrador y ETag. Las reglas bloquean ambos fuera de sus rutas.
- Las antiguas pantallas/administración independiente de Esfera requieren una cuenta autorizada con rol privado `admin` o `display` en `esfera_roles/<uid>`. La pantalla principal Santa mantiene su login actual y emparejamiento.
- La base contiene otros juegos, por lo que se publica una política de compatibilidad temporal, `database.compat.rules.json`, con permisos **solo en rutas históricas explícitas**. Estas rutas mantienen sus permisos previos hasta una migración independiente. El nodo raíz y el de cartas nuevas no tienen acceso abierto. `database.rules.json` es la variante de cierre completo, que se debe usar solo después de migrar los consumidores históricos.
- Para provisionar roles de los servidores, reemplazar las condiciones de rol ingest/santa en la política con los UID creados en Authentication (o asignarlos al mapa privado y verificarlo). Nunca almacenar contraseñas ni tokens en GitHub.

## Pruebas y activación
1. Ejecutar `npm test` y `npm run test:rules` (emulador con proyecto demo; Java 21 compatible).
2. Revisar los consumidores de rutas compartidas; respaldar las reglas sin exportar datos de participantes.
3. Configurar las dos cuentas técnicas y variables sensibles de producción. Publicar ambas aplicaciones; luego activar las reglas de compatibilidad con UID restringidos. No cerrar las rutas antiguas hasta que sus apps se migren.
4. Verificar el rechazo de lectura/escritura anónima, lectura autenticada de parámetros mínimos, QR y vista principal. Probar cartas sintéticas en entorno controlado, nunca borrar las cartas de producción en una prueba.
5. Mantener en el backlog la migración de las otras aplicaciones y cuentas de operador independientes. No crear usuarios interactivos ni enviar invitaciones sin autorización.
