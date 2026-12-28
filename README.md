# Finanzas

App de gastos personales para el móvil. Se puede usar de dos formas:

- **Web app instalable (PWA)**. Cada push a `main` publica `app/assets` en GitHub Pages; las actualizaciones llegan
  solas al abrir la app con conexión.
  - **iPhone**: Safari → Compartir → Añadir a pantalla de inicio.
  - **Android**: Chrome → menú ⋮ → Instalar app.
- **APK «Finanzas» para Android** (ver más abajo): la misma app, con widget y avisos de pago.

Los datos de una y otra son independientes. Para pasarlos: Ajustes → *Exportar copia* en una e *Importar copia* en
la otra.

Si eres un agente de IA, lee [AGENTS.md](AGENTS.md) antes de tocar el código.

## Privacidad y seguridad

- **No hay servidor ni base de datos.** Los datos solo existen en cada móvil: en la PWA, en el almacenamiento local
  del navegador (`localStorage`); en la APK, en su carpeta privada (`files/data.json`). Este repositorio y la web publicada contienen únicamente
  código; nadie puede leer los datos de nadie desde aquí.
- **Sin conexiones externas.** La app no usa librerías, fuentes ni analíticas de terceros. La política de seguridad
  de contenido (CSP) de `index.html` impide cargar o ejecutar cualquier código que no sea el de la propia app y
  bloquea conexiones a otros servidores.
- **Datos validados.** Todo lo que se carga (incluida una copia importada) se valida campo a campo y todo el
  texto se escapa antes de mostrarse, así que un archivo manipulado no puede inyectar código.
- **Copias de seguridad.** El archivo que genera *Exportar copia* contiene tus datos en claro: guárdalo en un
  sitio privado.

## APK «Finanzas» para Android

En `android/` (paquete `io.finanzas.rapido`). Lleva dentro la app (`app/assets`), un widget que apunta gastos en una ventanita sin abrir la app y la detección de pagos en
las notificaciones de las apps que elijas, para apuntarlos con un toque. No tiene permiso de Internet y guarda los
datos en `files/data.json`, con una copia anterior (`data.json.bak`).

**No se actualiza sola.** Para actualizarla: sube `versionCode` (y `versionName`, igual que `APP_VERSION`), compila con
`android/build.sh` e instala la APK nueva encima. Hay que firmarla con la misma clave, que no se sube al repositorio.

## Envoltorio Android antiguo (en desuso)

`./build.sh` (con `app/src`) generaba un APK más sencillo. Lo sustituye la APK de `android/`. Su clave de firma
(`finanzas.keystore`) y la contraseña (`signing.env`) **no se suben al repositorio**.
