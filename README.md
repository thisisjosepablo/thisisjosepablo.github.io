# Web personal · José Pablo Soriano Torres

Web hecha con [Quarto](https://quarto.org) y publicada automáticamente en GitHub Pages:
<https://thisisjosepablo.github.io/>

## Uso diario: la orden `./web`

Todo se hace desde la terminal, en la carpeta de la web:

| Quiero… | Orden |
|---|---|
| Ver la web mientras edito | `./web ver` |
| Escribir una nota | `./web nota "Título" --grupo Apuntes --etiquetas "datos, salud"` |
| Añadir una nota a una serie | `./web nota "Título" --serie "Regulación en salud"` |
| Contar una aventura | `./web aventura "Título" --lugar "Segura de la Sierra"` |
| Añadir las fotos de una aventura | meterlas en `_originales/` y `./web fotos aventuras/2026/09-nombre` |
| Esconder una aventura tras un acertijo | `./web aventura "Título" --secreta` y luego `./web acertijo <carpeta> --video <enlace>` |
| Añadir un proyecto | `./web proyecto "Nombre"` |
| Crear una herramienta interactiva (JavaScript en el navegador) | `./web herramienta "Título"` |
| Añadir un libro | `./web libro` (pregunta los datos y descarga la portada) |
| Cambiar la portada de un libro | pegar su URL en `image:` de `libros.yml` y `./web portadas` |
| Actualizar trayectoria, formación… | `./web editar trayectoria` (o `formacion`, `certificaciones`, `publicaciones`, `idiomas`, `reconocimientos`, `libros`) |
| Comprobar que todo compila | `./web comprobar` (con la vista previa cerrada) |
| **Publicar** | `./web publicar "Mensaje opcional"` |

`./web publicar` sube los cambios a GitHub y GitHub compila y publica la web solo (1-2 minutos).
El progreso se ve en la pestaña **Actions** del repositorio.

> **Vista previa:** recoge sola los cambios en páginas `.qmd`, pero **no** los de `_quarto.yml`
> (menú, pie…), `_sistema/` (plantillas, tema) ni los archivos de `datos/`. Si cambias alguno de
> esos, cierra la vista previa (Ctrl+C) y vuelve a lanzar `./web ver`.

## Estructura

Cada sección de la web es una carpeta con **su página, sus datos, sus imágenes y su contenido**.
Lo que empieza por `_` no se publica: es el "motor" de la web o material original.

```
personal_website/
├── web                     ← herramienta para crear contenido y publicar
├── _quarto.yml             ← configuración global: menú, pie, tema, estilos
├── index.qmd               ← Inicio
├── 404.qmd                 ← página de "no encontrada"
│
├── sobre-mi/
│   ├── index.qmd           ← la página (perfil)
│   ├── datos/              ← ✏️ trayectoria.yml · formacion.yml · certificaciones.yml · publicaciones.yml · idiomas.yml · reconocimientos.yml
│   ├── proyectos/          ← ✏️ un proyecto por carpeta: proyectos/<nombre>/index.qmd
│   └── imagenes/           ← imágenes de la sección (portada de la sierra, logos…)
│
├── notas/
│   ├── index.qmd           ← la lista de notas
│   └── <año>/<mes>-<nombre>/index.qmd   ← ✏️ cada nota
│
├── biblioteca/
│   ├── index.qmd           ← la página
│   └── datos/
│       ├── libros.yml      ← ✏️ los libros
│       └── imgs/           ← portadas descargadas (las guarda ./web libro / ./web portadas)
│
├── aventuras/
│   ├── index.qmd           ← la lista de aventuras
│   ├── _ejemplo/           ← aventura de referencia (no se publica)
│   └── <año>/<mes>-<nombre>/            ← ✏️ cada aventura
│       ├── index.qmd       ← el texto
│       ├── _originales/    ← tus fotos tal cual (no se publican ni se suben a git)
│       └── fotos/          ← fotos listas para la web (las genera ./web fotos)
│
├── herramientas/
│   ├── index.qmd           ← la lista de herramientas
│   └── <nombre>/           ← ✏️ cada herramienta
│       ├── index.qmd       ← texto e interfaz (celdas {ojs})
│       └── logica.js       ← los cálculos, sin interfaz
│
├── recursos/               ← comunes a toda la web
│   ├── css/                ← estilos, un archivo por sección (base, inicio, sobre-mi…)
│   ├── js/                 ← scripts: acertijos, notas.js (botones y series) y herramientas/interfaz.js (controles)
│   └── img/                ← logo, favicon, foto de perfil, banner del inicio
│
├── _sistema/               ← motor de la web (rara vez hace falta tocarlo)
│   ├── marca/              ← colores y tipografías (claro.yml, oscuro.yml)
│   ├── tema/               ← ajustes del tema (claro.scss, oscuro.scss)
│   ├── plantillas/         ← cómo se dibujan las listas (libros, notas, aventuras, perfil)
│   ├── parciales/          ← cabecera de notas/aventuras/proyectos (migas de pan)
│   ├── includes/           ← protección del email
│   └── filtros/            ← YouTube en modo privacidad
│
├── _fuentes/               ← originales: fotos en alta calidad, diseño del logo
└── .github/workflows/      ← publicación automática
```

Los ✏️ son los únicos sitios que se editan en el día a día.

## Convenciones

- **Fechas** en los datos: `"AAAA-MM"` (p. ej. `"2024-10"`). Sin `fin`, un puesto cuenta como actual y
  la duración se calcula sola.
- **Carpetas de contenido**: `<año>/<mes>-<nombre-sin-tildes>/`. La orden `./web` las crea así.
- **Fotos**: nunca se suben los originales. `./web fotos` quita el GPS, las gira, corrige el color y las
  comprime a WebP (máx. 1600 px); además añade la galería a la aventura y activa su portada.
- **Vídeos**: `{{< video https://youtu.be/ID >}}` en cualquier página.
- **Notas**: cada una lleva un solo `grupo` (Apuntes, Vivencias o Curiosidades), que es el botón de la lista
  donde aparece. Si varias tratan del mismo tema, ponles la misma `serie`: salen juntas en una entrada
  desplegable, por el número de `orden`, y deben tener el mismo `grupo`. Los grupos y el resumen de cada
  serie se definen en `notas/index.qmd`.
- **Aventuras secretas**: el acertijo y sus pistas (`::: {.pista}`) van a la vista en `index.qmd`; la crónica
  (`_secreto.md`, que no se sube a git) y el vídeo se publican **cifrados con la respuesta** por `./web acertijo`.
  Cada vez que cambies `_secreto.md`, el vídeo o la respuesta, vuelve a ejecutarlo. La respuesta no se guarda en
  ningún sitio; quien visita solo ve el contenido si la acierta (da igual tildes, mayúsculas y espacios).
  Ni el título ni el nombre de la carpeta deben delatar la respuesta.
- **Herramientas**: cada una es JavaScript que corre en el navegador de quien visita la web, sin servidor
  ni instalación: abre al momento. Los cálculos van en `logica.js` y la interfaz en celdas `{ojs}` de
  `index.qmd`, que se recalculan solas cuando cambia algo (como `reactive()` en Shiny). Los controles y las
  tablas con el estilo de la web son comunes: `recursos/js/herramientas/interfaz.js`. No uses `Inputs` ni
  `d3` de Observable: se descargan de internet y retrasan la carga. En el catálogo se agrupan por el campo
  `grupo` de la cabecera. Ejemplo completo: `herramientas/proteccion-de-tablas-estadisticas/`.
  Evita nombres de archivo de rastreadores (`sdc.js`, `analytics.js`, `tracking.js`…): los bloqueadores de
  anuncios no los dejan cargar y la herramienta falla con "Failed to fetch dynamically imported module".

## Puesta en marcha (una sola vez)

1. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   rama `gh-pages`, carpeta `/ (root)`.
2. En la terminal, una vez: `quarto publish gh-pages` (crea la rama `gh-pages` y el archivo `_publish.yml`).
3. A partir de ahí basta con `./web publicar`.
