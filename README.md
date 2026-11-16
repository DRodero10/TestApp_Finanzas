# Finanzas

App de gastos personales. Un solo código (`app/assets`) para las dos plataformas:

- **Android**: `./build.sh` genera `Finanzas.apk`. Para actualizar sin perder datos, sube `versionCode` en
  `app/AndroidManifest.xml`, compila con el mismo `finanzas.keystore` e instala encima.
- **iPhone**: cada push a `main` publica `app/assets` en GitHub Pages. Se instala desde Safari con
  Compartir → Añadir a pantalla de inicio, y las actualizaciones llegan solas al abrirla con conexión.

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

## Firma de Android

`finanzas.keystore` y `signing.env` (que guarda su contraseña) **no se suben al repositorio**. Guarda una copia de
los dos en un sitio seguro: sin ellos no se puede actualizar la app de Android sin desinstalarla y perder los datos.
Si no existen, `./build.sh` crea una clave nueva con una contraseña aleatoria.
