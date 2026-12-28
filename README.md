# Finanzas

App de gastos personales para el móvil, publicada como web app instalable (PWA). Cada push a `main` publica
`app/assets` en GitHub Pages; las actualizaciones llegan solas al abrir la app con conexión.

- **iPhone**: Safari → Compartir → Añadir a pantalla de inicio.
- **Android**: Chrome → menú ⋮ → Instalar app.

Si eres un agente de IA, lee [AGENTS.md](AGENTS.md) antes de tocar el código.

## Privacidad y seguridad

- **No hay servidor ni base de datos.** Los datos solo existen en cada móvil, tanto en Android como en iPhone, en el
  almacenamiento local de la web app (`localStorage`). Este repositorio y la web publicada contienen únicamente
  código; nadie puede leer los datos de nadie desde aquí.
- **Sin conexiones externas.** La app no usa librerías, fuentes ni analíticas de terceros. La política de seguridad
  de contenido (CSP) de `index.html` impide cargar o ejecutar cualquier código que no sea el de la propia app y
  bloquea conexiones a otros servidores.
- **Datos validados.** Todo lo que se carga (incluida una copia importada) se valida campo a campo y todo el
  texto se escapa antes de mostrarse, así que un archivo manipulado no puede inyectar código.
- **Copias de seguridad.** El archivo que genera *Exportar copia* contiene tus datos en claro: guárdalo en un
  sitio privado.

## App de Android «Finanzas rápido» (opcional)

En `android/`. Añade un widget y detecta los pagos en las notificaciones de las apps que elijas, para apuntarlos en la
web app con un toque. No tiene permiso de Internet y no guarda tus gastos. Se compila con `android/build.sh`; su clave de
firma no se sube al repositorio.

## Envoltorio Android (en desuso)

`./build.sh` generaba un APK que cargaba la misma web en un WebView. Ya no se usa: en Android se instala la PWA.
Su clave de firma (`finanzas.keystore`) y la contraseña (`signing.env`) **no se suben al repositorio**.
