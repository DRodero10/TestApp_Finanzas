# Finanzas

App de gastos personales para el móvil, publicada como web app instalable (PWA). Cada push a `main` publica
`app/assets` en GitHub Pages; las actualizaciones llegan solas al abrir la app con conexión.

- **iPhone**: Safari → Compartir → Añadir a pantalla de inicio.
- **Android**: Chrome → menú ⋮ → Instalar app.

Si eres un agente de IA, lee [AGENTS.md](AGENTS.md) antes de tocar el código.

## Privacidad y seguridad

- **No hay servidor ni base de datos.** Los datos solo existen en cada móvil: en Android en `files/data.json`
  (almacenamiento privado de la app) y en iPhone en el almacenamiento de la web app. Este repositorio y la web
  publicada contienen únicamente código; nadie puede leer los datos de nadie desde aquí.
- **Sin conexiones externas.** La app no usa librerías, fuentes ni analíticas de terceros. La política de seguridad
  de contenido (CSP) de `index.html` impide cargar o ejecutar cualquier código que no sea el de la propia app y
  bloquea conexiones a otros servidores. La versión Android ni siquiera tiene permiso de Internet.
- **Datos validados.** Todo lo que se carga (incluida una copia importada) se valida campo a campo y todo el
  texto se escapa antes de mostrarse, así que un archivo manipulado no puede inyectar código.
- **Copias de seguridad.** El archivo que genera *Exportar copia* contiene tus datos en claro: guárdalo en un
  sitio privado.

## Envoltorio Android (en desuso)

`./build.sh` generaba un APK que cargaba la misma web en un WebView. Ya no se usa: en Android se instala la PWA.
Su clave de firma (`finanzas.keystore`) y la contraseña (`signing.env`) **no se suben al repositorio**.
