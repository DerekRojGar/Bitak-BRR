
# Benigno Rojas - Control de Minutas (Edición Local)

Este proyecto es una aplicación de seguimiento de puntos de turno que funciona de manera **estrictamente local**. Toda la información se guarda únicamente en el dispositivo donde se instala.

## Privacidad y Datos
- **Sin Nube:** La aplicación tiene la red desactivada intencionalmente (`disableNetwork`).
- **Almacenamiento Local:** Los datos se guardan en el almacenamiento persistente del navegador/teléfono (IndexedDB).
- **Identidad del Dispositivo:** Se genera un ID único local por dispositivo, eliminando la necesidad de cuentas en servidores externos.

## Tecnologías
- **Frontend:** Next.js 15 (App Router), Tailwind CSS, ShadCN UI.
- **Base de Datos:** Firebase Firestore (Modo Persistencia Local Estricta).
- **AI:** Genkit (Google Gemini) para sugerencia de fechas (requiere conexión puntual para la consulta AI).

## Acceso Administrador
- **Usuario:** `21677`
- **Contraseña:** `Benigno`
