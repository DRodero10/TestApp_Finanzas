# Guía para agentes de IA

Este documento explica cómo está construida la app **Finanzas**, por qué se tomó cada decisión y qué reglas hay
que respetar al modificarla. Léelo entero antes de tocar el código.

## 1. Qué es

App de finanzas personales para el móvil: se apuntan ingresos y gastos, y la app muestra en qué se va el dinero
cada mes, compara meses del año y lleva el saldo de dos cuentas aparte (una "hucha" para el coche y una cuenta de
ahorros). Toda la interfaz está en español.

Hay dos formas de usarla, con la misma web (`app/assets`):

- **PWA**: web app instalable publicada en GitHub Pages, en iPhone y en Android. Datos en `localStorage`.
- **APK «Finanzas»** (`android/`, paquete `io.finanzas.rapido`): la web dentro de un WebView
  (`file:///android_asset/index.html`), más el widget y los avisos de pago. Datos en `files/data.json` (con
  `data.json.bak`), sin permiso de Internet. **No se actualiza sola.**

Cada persona tiene sus propios datos, solo en su dispositivo. Los de la PWA y los de la APK son **independientes**:
se pasan con Exportar copia / Importar copia.

## 2. Principios de diseño (no negociables)

| Principio | Por qué |
|---|---|
| **Sin servidor ni base de datos.** Los datos viven solo en el dispositivo (PWA: `localStorage`, clave `finanzas`; APK: `files/data.json`). | Privacidad total y coste cero. Nadie puede leer los datos de nadie desde el repositorio ni desde la web. No añadas backend, analíticas ni servicios externos. |
| **Sin dependencias ni paso de compilación.** HTML, CSS y JavaScript puros en `app/assets`. | Lo que hay en el repo es exactamente lo que se publica. Nada que actualizar, nada que pueda romperse ni colar código de terceros. |
| **Nunca perder datos al actualizar.** Toda versión nueva debe leer los datos de cualquier versión anterior. | Los usuarios actualizan sin hacer nada (la PWA) o instalando la APK encima. Ver §5 y §9. |
| **Todo lo que entra se valida y todo lo que se pinta se escapa.** | Una copia de seguridad importada podría estar manipulada. Ver §7. |
| **Cantidades en céntimos (enteros).** | Evita errores de redondeo al sumar decimales. Solo se convierte a euros al mostrar. |

## 3. Estructura del repositorio

```
app/assets/            ← LA APP (se publica en Pages y va dentro de la APK)
  index.html           Esqueleto, CSP y barra de pestañas
  app.js               Toda la lógica: datos, migraciones, validación, cálculos, vistas y eventos
  logos.js             Logos de servicios conocidos (Simple Icons, CC0) y logoFor(nombre)
  rapido.js            Frases («12,50 mercadona»), adivinar la categoría y leer archivos del banco (sin pantalla)
  style.css            Estilos (tema claro único, un color por pestaña) y adaptación a móvil, tableta y ordenador
  sw.js                Service worker: funcionamiento sin conexión
  manifest.webmanifest Manifiesto PWA
  icon-*.png           Iconos (cambian de nombre cuando cambia el dibujo, para que Android los renueve)
  splash/              Imágenes de carga de iPhone (apple-touch-startup-image)
android/              APK «Finanzas»: la web en un WebView, widget y avisos de pago (no se publica en Pages)
.github/workflows/pages.yml   Publica app/assets en GitHub Pages en cada push a main
app/AndroidManifest.xml, app/src, app/res, build.sh   Envoltorio Android antiguo (ver §10)
```

## 4. Arquitectura de `app.js`

Un único archivo, ordenado por secciones con comentarios de cabecera. En orden:

1. **Constantes**: `SCHEMA` (versión del formato de datos), `APP_VERSION`, colores de categorías (`CAT_COLORS`) e
   iconos de línea en 24×24 (`ICONS`, por id; se pintan con `icon(id)` y el que no existe sale como etiqueta). Color e
   icono son solo presentación, no se guardan en los datos. La interfaz no usa emojis. También, los tipos de
   movimiento de las cuentas aparte (`CAR_KINDS`, `SAV_KINDS`), orígenes del dinero (`SOURCES`) y `FUNDS`.
2. **Datos**: `defaults()` define la forma completa de los datos; `migrate()` actualiza datos antiguos;
   `sanitize()` los valida. El estado global es `S`; se guarda con `persist()`.
3. **Utilidades**: formato de euros y fechas, `parseAmount()` (acepta `12,50` y `12.50`).
4. **Periodos**: qué es un "mes" (ver §6).
5. **Suscripciones**: cálculo y registro automático de cobros periódicos.
6. **Consultas**: `expenses()`, `incomes()`, `toSavings()`, `carStats()`, `savStats()`, `fundBalance()`. Reciben
   un periodo `'YYYY-MM'` o `'YYYY'`. **Las vistas nunca filtran fechas por su cuenta: usan estas funciones.**
7. **Gráficos**: SVG generado a mano (`barChart`, `donut`, `ring`), con barras redondeadas en el extremo del dato y
   detalle al tocar o al pasar el ratón. `barChart` admite `active` para destacar un mes.
   En Año, `yearTiles()` muestra cada mes en verde (ahorro) o coral (gastó de más).
8. **Vistas**: `viewMonth`, `viewYear`, `viewCar`, `viewSavings`, `viewSettings`. Cada una devuelve HTML y
   `render()` lo pinta, junto con `renderSide()` (la columna `#side` de ordenador). No hay framework: se vuelve a pintar la vista entera tras cada cambio. Por eso las
   animaciones de entrada solo se activan con `render('tab'|'next'|'prev')` (abrir la app, cambiar de pestaña o de
   periodo); `renderSaved()` anima la cifra tras guardar. Con `prefers-reduced-motion` no se anima nada.
9. **Formularios**: una única hoja inferior para todos los tipos de alta (`ui.form.kind`: `mov`, `car`, `sav`,
   `rec`, pintados por `renderSheet`) y para borrar los datos (`reset`). `showSheet` la monta en tres zonas:
   cabecera y botón principal siempre visibles y `.sh-body` con scroll (ver «Teclado y hoja»).
10. **Copias de seguridad**: exportar e importar JSON.
11. **Eventos**: delegación. Los elementos llevan `data-act="nombre"` y el objeto `ACTIONS` tiene la función de
    cada acción. **No uses manejadores en línea (`onclick=`)**: la CSP los bloquea.

**Teclado y hoja** (no romper): `#sheet` ocupa solo la zona visible (variables `--vvt`/`--vvh` que
`fitViewport()` saca de `window.visualViewport`). En Android el teclado encoge la ventana
(`interactive-widget=resizes-content`); en iPhone solo cambia `visualViewport`, así que hay que probar los dos casos.
Con el teclado abierto `body.kb` compacta la hoja y oculta pestañas y botón +. El modo compacto no debe cambiar al
perder el foco (se movería el botón en mitad de la pulsación); lo quita el evento `resize`. Con la hoja abierta la
página de detrás queda fija (`lockScroll()`/`unlockScroll()`). Los campos usan al menos 16px para que iPhone no haga
zoom.

**Pantalla de carga**: `#splash` (en `index.html`, solo CSS) tiene una animación de salida llamada `splash-out`.
Mientras, `app.js` pinta sin animar y, cuando empieza esa salida, repite con `render('tab')` si no se ha tocado nada.
Si cambias el nombre de la animación, cámbialo en los dos sitios.

**Aspecto**: tema claro, colorido pero sobrio: bloques planos, sin mascotas ni emojis. Cada pestaña define `--accent`,
`--soft` y `--bg` con `body[data-tab=...]` en `style.css`; `TAB_COLORS` en `app.js` repite los `--accent` para
`theme-color`. Sobre `--accent` se escribe en blanco; sobre los colores de categoría, siempre en tinta oscura
(`--text`). El texto mantiene un contraste de 4,5:1 o más.

**Anchos**: por debajo de 700px, móvil (barra de pestañas flotante y botón +, que solo sale en Mes y Año). De 700 a
1099px, las pestañas son un riel a la izquierda y la hoja es un diálogo centrado; desde 760px hay dos columnas
(`.cols` y `.aside`). Desde 1100px, tres columnas: `#side` (nombre, cuentas y próximos cobros, con `#tabs` y `#fab`
colocados encima), centro y `.aside`. No dupliques la navegación ni repitas ids. En el DOM, `.aside` va donde le toca
en el móvil; en pantallas anchas la rejilla lo lleva a la derecha.

### Contrato con la APK (`window.Android`)

La APK define `window.Android`; en la PWA no existe. Las funciones nuevas se llaman siempre con `native(nombre, …)`,
que no falla si la función no está (PWA o APK antigua). No rompas estos nombres: hay APK instaladas que no se
actualizan solas.

| Función | Qué hace |
|---|---|
| `load()` / `save(json)` | Lee y guarda los datos (`save` devuelve si ha podido). |
| `exportBackup(json, nombre)` / `importBackup()` | Copia de seguridad; responden con `window.onExportDone(ok)` y `window.onImportData(texto)`. |
| `toast()`, `exit()` | Aviso nativo y salir de la app. |
| `pendingPayments()` | Texto JSON `[[ms, céntimos, "comercio", cuenta], …]` con los pagos detectados sin apuntar. Céntimos negativos: dinero recibido (Bizum), y el texto dice de quién. `cuenta`: `normal`, `coche` o `ahorros` (ausente u otro valor: `normal`). |
| `paymentsDone("ms,ms,…")` | Marca esos pagos como resueltos: apuntados, «No apuntar», ya revisados o no válidos. |
| `listening()` | `false` si tiene permiso para leer los avisos pero Android no la ha conectado; Mes lo avisa (`deafCard()`). |
| `openAlerts()` | Abre la pantalla nativa «Widget y avisos de pago» (Ajustes solo la muestra si existe). |
| `dataChanged()` | Si la otra pantalla (app o ventanita) ha guardado datos que esta no ha leído. |
| `popup()` | `true` en la ventanita del widget; se mira una vez, en `POP`. |
| `ready()`, `showKeyboard()`, `openApp()` | De la ventanita: enseñarla ya pintada, sacar el teclado y pasar a la app entera. |
| `setBars("#rrggbb")` | Color de las barras del sistema: el `--bg` de la pestaña, en cada `render()`. |

La parte nativa llama a `window.onDataChanged()` al volver a primer plano, a `window.onPopOpen()` si se toca el widget con
la ventanita abierta, a `window.onPaymentsChanged()` al volver a primer plano o al llegar un pago (actualiza la tarjeta
«Tienes N pagos por apuntar» de Mes, que abre como mucho 60, los más antiguos primero), a `window.handleBack()` con el
botón atrás y cambia `location.hash` a `#nuevo` o `#pagos=<encodeURIComponent(JSON)>`.

**Ventanita del widget**: el widget y los avisos abren `QuickActivity`, que carga esta misma página con fondo transparente
(`POP`, `body.pop`): solo pinta `#pop` (`renderPop()`) y la hoja de siempre, confirma lo guardado (`popDone()`) y se cierra.
El oscurecido lo pone Android (`PopTheme`). **La app puede seguir viva detrás con datos viejos en memoria**: por eso las
dos llaman a `syncData()` al volver, antes de guardar nada. No lo quites: se perdería lo apuntado desde la otra.

## 5. Modelo de datos y migraciones

Forma actual (ver `defaults()` para el detalle):

```js
{
  version, categories: { gasto: [...], ingreso: [...] },   // categorías con subtipos opcionales (subs)
  movements: [{ id, type: 'gasto'|'ingreso', amount, category, sub?, date: 'YYYY-MM-DD', note, created, rec?,
               back?: [{ id, amount, date, note, created }] }],   // back: lo que otros devolvieron de un gasto
  car:     { start, startDate, movements: [{ id, kind, amount, date, note, created, src? }] },
  savings: { start, startDate, movements: [...] },   // una retirada puede llevar rec (cobro de suscripción)
  recurring: [{ id, name, amount, category, sub?, src?: 'nomina'|'ahorros', freq: 'mensual'|'anual', start, n, created, img? }],
  budgets: { categoryId: céntimos }, settings: { monthMode, payCutoff }, lastExport
  bank: { seen: [huella], last: { date, ids, seen } | null }
}
```

**Regla para cambiar la forma de los datos:**
1. Sube `SCHEMA`.
2. Añade un paso en `migrate()` (`if (d.version < N) { ... }`) que convierta los datos antiguos sin perder nada.
3. Añade el campo nuevo a `defaults()` y su validación a `sanitize()`. **Un campo que `sanitize()` no conoce se
   descarta.**
4. Los movimientos antiguos sin un campo nuevo deben seguir comportándose como antes (por ejemplo, `carSrc()` y
   `savSrc()` y `recSrc()` dan un valor por defecto cuando falta `src`). El formato 6 añadió el origen
   de las suscripciones, el 7 su foto (`img`), el 8 lo ya revisado del banco (`bank`) y el 9, el actual, `back`.

## 6. Reglas de negocio y por qué

- **Hucha del coche** (`car`): cuenta aparte para gastos de coche compensados con lo que pagan los pasajeros de
  viajes compartidos. La gasolina resta y los pagos de pasajeros suman; **ninguno cuenta en los gastos ni en los
  ingresos del mes**, porque es dinero que entra y sale de esa cuenta. Una **aportación** sí puede contar: si sale
  de la nómina es gasto de Transporte del mes; si sale de ahorros, se resta de la cuenta de ahorros.
- **Ahorros** (`savings`): no cuentan como gasto ni como ingreso. Lo que se pasa **desde la nómina** (tipo
  "A ahorros" en el formulario principal o `src: 'nomina'`) se resta de "Te queda" del mes; lo que entra de otro
  sitio, no. Las aportaciones a la hucha pagadas con ahorros aparecen como retiradas (`savMovs()`).
- **Meses según nómina** (`settings.monthMode`): el usuario cobra a final de mes y vive del sueldo el mes
  siguiente. En este modo, cada mes empieza el día en que se cobra su nómina y acaba el día anterior a la siguiente.
  Una nómina cobrada a partir del día `payCutoff` cuenta para el mes siguiente. Si un mes no tiene nómina, empieza
  el día 1. Así los retrasos en el pago alargan el mes solos. Solo marcan el inicio los ingresos de categoría
  `nomina`. El modo "calendario" (meses naturales) se puede elegir en Ajustes y no altera ningún dato.
- **Suscripciones** (`recurring`): cada cobro se guarda como un movimiento con `rec: id`, para que cuente,
  se pueda editar o borrar uno a uno y entre en las copias. Según `src`, de dónde se cobra: `nomina` (o sin campo) es
  un gasto normal del mes; `ahorros` es una retirada en `savings.movements`, que no cuenta como gasto ni resta en
  «Te quedará después de estos cobros», y requiere tener creada la cuenta de ahorros. Cambiar el origen solo afecta a
  los cobros siguientes y no toca el calendario. `n` es cuántos cobros se han apuntado ya; el cobro `k`
  cae en `recDate(r, k)`. Los días que no existen en un mes caen en su último día. `applyRecurring()` se ejecuta
  al abrir la app y al volver a ella, y apunta también los cobros de días en que no se abrió. Cambiar solo la
  cantidad mantiene el calendario; cambiar la fecha o la frecuencia lo reinicia desde esa fecha.
- **Logo o foto de una suscripción**: `recMark()` pinta, por este orden, la foto propia (`img`), el logo que corresponde
  al nombre (`logoFor()`, en `logos.js`) o el icono de la categoría. La foto se reduce en el móvil a un JPEG de 128px
  incrustado (`readPhoto()`), va en las copias y `sanitize()` solo acepta ese formato (`isPhoto()`). Los logos van
  dentro de la app: no los pidas a otra web (la CSP lo impide y revelaría qué servicios paga el usuario).
- **Gastos compartidos** (`back`): si pagas 20 € y te devuelven 10 €, el gasto guarda `amount` 2000 (lo que salió del
  banco) y la devolución en `back`. **Cuenta lo que te costó** (`netCost()`), en el mes del gasto, y no es un ingreso.
  `expenses()` ya devuelve el neto en `amount` (y lo pagado en `paid`); quien lea `S.movements` directamente ve lo pagado.
  Las devoluciones nunca suman más que el gasto. Se apuntan a mano en el gasto o al revisar dinero recibido (del banco o
  de un aviso): `sharedWith()` da los gastos posibles, también los de la misma hoja, y `shareGuess()` propone el que cuadra
  al dividirlo entre varias personas. Para detectar duplicados cuentan como entradas de la cuenta normal.
- **Apuntar rápido**: `saveQuick()` guarda directamente si la frase trae cantidad y se reconoce la categoría; si no,
  abre el formulario. `guesser()` da prioridad a lo que el usuario ya apuntó y luego a `KEYWORDS`.
- **Enlaces** (`openLink()`): `#nuevo`, `#banco`, `#apuntar=texto` y `#pagos=[[ms, céntimos, comercio], …]` los usan el acceso directo del icono, los widgets y
  las automatizaciones. Cualquier web puede abrir uno, así que **solo rellenan el formulario, nunca guardan**, y el
  texto va tras `#` para que no llegue al servidor.
- **App de Android** (`android/`, paquete `io.finanzas.rapido`): la web, el widget y los avisos de pago (contrato en §4).
  No tiene permiso de Internet y no debe tenerlo. `PaymentListener` solo usa el texto de las apps elegidas; de las demás
  guarda solo el nombre del paquete. `Payment` interpreta el aviso, sea un pago o dinero que te manda otra persona (pruebas: `android/test.sh`). No se
  detectan nóminas, devoluciones de comercios ni solicitudes de Bizum. **El móvil puede cerrar la app** (Xiaomi lo hace al
  limpiar recientes, al bloquear o por memoria) y sin «Inicio automático» no reconecta el lector: `PaymentListener` lo pide
  al abrir la app, lo dice si no lo consigue y, al conectar, lee los avisos de la última semana que sigan en la barra. Por
  eso «No apuntar» marca el pago como revisado en vez de borrarlo: borrado, volvería a salir. La hora identifica cada
  pago, así que reenviarlo no lo duplica. Un pago sigue pendiente hasta `paymentsDone`; lo que se deja sin elegir vuelve
  a salir. Se compila con `android/build.sh`; sube `versionCode` y firma siempre con la misma clave
  (`finanzas-rapido.keystore` y `signing.env`, que nunca se suben).
- **Apuntar rápido (habituales)**: `frequent()` no ofrece notas con «ahorro» o «ahorros»: son traspasos, no gastos.
- **Varios bancos**: cada movimiento leído del banco o detectado es de una cuenta: `normal`, `coche` o `ahorros` (las
  dos últimas solo si existen la hucha o los ahorros; si no, `normal`). Al importar se pregunta «¿De qué cuenta son?» y
  los pagos la traen en su 4.º campo. No se guarda en los datos: solo decide la huella (incluye la cuenta solo si no es
  normal, para que valgan las antiguas), con qué se compara y qué destinos se ofrecen.
  - *Duplicados* (`accountPool()`): contra lo que mueve esa cuenta. Coche: `car.movements` con el signo de su tipo.
    Ahorros: `savMovs()` y el próximo cobro de las suscripciones pagadas con ahorros. Normal: gastos, ingresos, traspasos
    y el próximo cobro del resto, sin los cobros pagados con ahorros ni lo metido en ahorros desde otro sitio. Así un traspaso que aparece en los archivos de las dos cuentas no se apunta dos veces.
  - *Coche*: una salida ofrece Gasolina (propuesta, salvo que se reconozca una categoría que no sea coche ni transporte)
    y las categorías de gasto; una entrada, BlaBlaCar (propuesto si el texto lo dice) o Aportación.
  - *Ahorros*: una entrada es «Meter» de la nómina o de otro sitio (propuesto para intereses); una salida, «Sacar»
    (propuesta) o aportación a la hucha. Sin categorías de gasto: pagar con ahorros es una retirada.
  - *Normal*: además de lo de siempre, una entrada puede ser «Sacado de ahorros».
- **Importar del banco**: cada movimiento revisado deja una huella en `bank.seen` para no volver a ofrecerlo; los que se
  dejan sin elegir vuelven a salir. Los que coinciden en cantidad y a 4 días o menos con algo apuntado (o con el próximo
  cobro fijo) se proponen como «No apuntar». Deshacer quita solo lo que añadió la última importación (los pagos de la APK
  ya resueltos no vuelven).

## 7. Seguridad (mantener siempre)

- **CSP** en `index.html`: solo se ejecutan los scripts propios, no se permiten conexiones a otros servidores ni
  manejadores en línea. Si añades algo que la CSP bloquea, cambia tu código; no relajes la política. (`file:`
  aparece porque la APK carga la app desde sus propios archivos.)
- **Validación**: `sanitize()` reconstruye los datos campo a campo con expresiones regulares para ids y fechas,
  límites para cantidades y listas de valores permitidos. Se ejecuta al cargar y al importar.
- **Escape**: todo valor que venga de los datos pasa por `esc()` al insertarse en HTML, **también dentro de
  atributos** (`data-id="${esc(m.id)}"`).
- **Nada sensible en el repositorio**: ni datos, ni copias exportadas, ni claves (ver `.gitignore`). Nada de
  datos personales en commits ni en archivos versionados.

## 8. Copias de seguridad

- **Entre PWA y APK**: no comparten datos; se exporta en una y se importa en la otra. En la APK, sin movimientos, Mes
  lo explica y ofrece Importar copia.
- **Exportar**: en la APK el usuario elige dónde guardar; en iPhone abre la hoja de compartir (Guardar en Archivos); en Android y ordenador descarga el
  archivo directamente, porque la hoja de compartir de Android no deja guardar el archivo con facilidad.
- **Importar**: el selector no filtra por tipo, porque algunos Android marcan los `.json` sin tipo y no dejan
  elegirlos. El contenido se valida, se avisa si se descartó algo y se guarda la versión anterior en
  `localStorage['finanzas-antes-de-importar']` para poder deshacer desde Ajustes.
- **Borrar todos los datos** (`resetAll()`): vuelve a `defaults()` y borra también esa versión anterior. Es definitivo
  a propósito, por si se deja el móvil a otra persona; por eso pide escribir BORRAR y ofrece exportar antes.

## 9. Versiones, publicación y flujo de trabajo

**En cada cambio que se publique:**
1. Sube `APP_VERSION` en `app.js` (se ve al final de Ajustes).
2. Cambia el nombre de `CACHE` en `sw.js` (`finanzas-vN`) para que el service worker renueve los archivos.
3. Pon el mismo número que `APP_VERSION` en los `?v=` de `style.css`, `logos.js`, `rapido.js` y `app.js`, en `index.html` y en `FILES` de `sw.js`.
   GitHub Pages deja los archivos 10 minutos en la caché del navegador y, sin esto, el `index.html` nuevo podría
   cargar o guardar un `app.js` o un `style.css` viejos.
4. Si cambia la forma de los datos, sigue §5.
5. La APK no se actualiza sola: sube `versionCode` en `android/AndroidManifest.xml`, pon `versionName` igual a
   `APP_VERSION`, recompila con `android/build.sh` e instala encima (misma clave), por cable: ver abajo.

**Actualizar la APK en el móvil del propietario (Xiaomi)**. Abrir el archivo en el móvil **no funciona**: falla con «No se
ha podido instalar la aplicación» porque la app declara un lector de notificaciones (sin él se instala; seguramente
es Play Protect). Por cable sí. El propietario quiere conectar el móvil y que el agente haga el resto:
1. **Dónde**: hace falta una sesión con acceso al ordenador donde está enchufado el móvil (local, o en la nube con ese
   ordenador conectado). Si no la hay, dale la APK y los comandos.
2. **Clave**: sin `finanzas-rapido.keystore` y `signing.env` en `android/` no compiles: `build.sh` crearía otra clave y la
   APK no se instalaría encima. Pide al propietario que los ponga él desde su copia privada (un ZIP); que no los
   pegue en el chat. La huella SHA-256 del certificado empieza por `70ee444f` (`apksigner verify --print-certs`).
3. **Móvil**: el propietario exporta una copia, activa «Depuración USB» e «Instalar vía USB» (Opciones de desarrollador)
   y acepta el aviso en pantalla. `adb` viene en las *platform-tools* de Google.
4. **Instalar encima**, con el permiso del propietario: `adb devices` y `adb install -r android/Finanzas.apk`. **Nunca
   `adb uninstall` ni borrar datos**: se perderían. Si falla por la firma, para y averigua por qué.
5. **Comprobar**: `adb shell dumpsys package io.finanzas.rapido | grep versionName` y que los datos siguen ahí.
6. **Avisos**: el permiso se conserva al actualizar. Si se ha perdido, solo para esta app:
   `adb shell cmd appops set io.finanzas.rapido ACCESS_RESTRICTED_SETTINGS allow` y
   `adb shell cmd notification allow_listener io.finanzas.rapido/io.finanzas.rapido.PaymentListener`.
7. **Si no detecta pagos**: `adb shell dumpsys activity exit-info io.finanzas.rapido` dice quién la cerró;
   `adb shell cmd appops get io.finanzas.rapido 10008`, si Xiaomi le deja el inicio automático; y `dumpsys notification`, si
   está en «Live notification listeners». No leas el contenido de sus notificaciones.
8. Al terminar, recuérdale que desactive las opciones de USB. No propongas desactivar Play Protect.

**Service worker**: estrategia de red primero con `cache: 'no-cache'`. Con conexión siempre llega la última
versión; sin conexión se usa la copia guardada.

**Probar en local**: sirve `app/assets` con cualquier servidor estático (por ejemplo `python3 -m http.server`) y
ábrelo en tamaño móvil. Sin conexión al dispositivo los datos se guardan en `localStorage` del navegador. No hay
tests automáticos: comprueba la sintaxis, prueba cada flujo afectado y revisa la consola (las violaciones de CSP
aparecen ahí). Si cambias cálculos, verifica los totales con datos de ejemplo conocidos.

**Commits**: Conventional Commits en inglés (`feat:`, `fix:`, `docs:`, `refactor:`…), resumen de 72 caracteres
como máximo y cuerpo que explique qué cambia y por qué. Usa la identidad de git ya configurada en el repositorio.

**Publicar**: cada push a `main` despliega la web con `.github/workflows/pages.yml`. **Nunca hagas push ni
publiques nada sin el permiso explícito del propietario, cada vez**, diciendo antes qué se sube. Normalmente el
agente hace el commit y el propietario sube los cambios desde GitHub Desktop.

## 10. Envoltorio Android antiguo (en desuso)

`build.sh`, `app/AndroidManifest.xml`, `app/src` y `app/res` generaban un APK que cargaba `app/assets` en un
WebView, sin Gradle. **Ya no se usa ni se distribuye**: lo sustituye la APK de `android/`. No lo compiles
salvo que se pida expresamente. Si alguna vez se recupera: la clave de firma y su contraseña (`signing.env`) no
están en el repositorio, y cada APK nuevo necesita subir `versionCode`.

## 11. Errores ya cometidos (no repetir)

- `Object.assign(base.x, d.x)` en `migrate()` **modifica** el objeto por defecto. No uses `base` como valor de
  reserva después: crea uno nuevo con `defaults()`.
- `-0` se muestra como "−0,00 €": usa `valor || 0` al negar cantidades.
- Las fechas son textos `'YYYY-MM-DD'` y se comparan como texto. No conviertas a `Date` salvo para calcular días
  (hazlo a mediodía para evitar saltos de horario de verano).
- Un `<svg>` no tiene `.click()`: en pruebas, usa los elementos HTML equivalentes (por ejemplo la leyenda).
