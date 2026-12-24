# Kirei Technology

Antes de cambiar algo, lee `docs/TRASPASO.md` (reglas del dueño y estado) y `docs/DESARROLLO-SEGURO.md`.

Obligatorio en cada cambio (ISO/IEC 27001 control 8.28 e ISO/IEC 5055):

- Cumplir las 10 reglas de `docs/DESARROLLO-SEGURO.md`.
- Antes de terminar: `npm run revisar`, `npm test`, `npm run build` y `npm audit --audit-level=high`. Si tocas `firestore.rules`, también `npm run test:reglas`; si tocas pantallas, `npx playwright test --workers=1`.
- No desactivar reglas ni pruebas para que pase el CI.
- Nunca escribir claves, contraseñas ni datos personales del dueño (cédula, RUC, dirección, teléfono personal) en el repositorio.
- El dueño hace el commit y el push: darle los comandos listos.
