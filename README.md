# Portafolio de Pancho Cabrera

Sitio hecho con Astro y publicado gratis en GitHub Pages: https://toomanypanchos.github.io

## Cómo funciona
- **Portada:** tu nombre en lettering. PANCHO lleva a **Diseño gráfico** y CABRERA a **Diseño industrial**. El bloque "Muebles ↗" lleva al showroom (se edita en "Enlaces junto al nombre").
- **Páginas de área** (`/diseno-grafico/`, `/diseno-industrial/`): muestran los proyectos marcados como **Destacado**. Si en un área no hay ninguno marcado, se muestran todos los de esa área.
- **Explorar por categoría** (`/explorar/`): botón arriba en todas las páginas. Se marcan una o varias categorías y se ven los proyectos que tienen al menos una; también se puede buscar por texto. El filtro queda en la dirección, así que se puede compartir.
- **Categorías:** cada una es un elemento en Pages CMS ("Categorías") con su nombre y su área. Las nuevas aparecen solas en el selector de los proyectos y en el explorador.
- **Fondo:** crema en reposo; al interactuar, un oscuro teñido con el tono de la foto activa.

## Agregar o editar proyectos
Entra a https://app.pagescms.org con tu cuenta de GitHub y abre este repositorio.
- **Proyectos:** título, año, rol, resumen, categorías y portada son obligatorios. El resto es opcional y puede quedar vacío.
- **Foto para las letras de la portada:** opcional, por si la portada no se lee bien dentro de las letras.
- **Loop de previsualización:** MP4 mudo que se reproduce al pasar el cursor por la tarjeta del proyecto.
- **Animación Lottie:** JSON exportado de After Effects con Bodymovin; se reproduce en la ficha.
- **Datos del sitio:** bajada bajo el nombre, sobre mí, retrato, formación, idiomas, correo, LinkedIn y reel.
- **Categorías:** crea las que necesites y asígnales un área.
- **Áreas:** nombre y descripción de Diseño gráfico y Diseño industrial.

Al guardar, GitHub vuelve a publicar el sitio solo (1 a 2 minutos). Si un cambio no aparece, revisa la pestaña Actions del repositorio: ahí se ve si la publicación falló.

## Para que cargue rápido
- Imágenes en JPG o WebP, máximo ~1800 px de ancho y menos de 500 KB.
- Loops en MP4 mudo, 3 a 10 s, menos de 3 MB.
- **Extractos de animación** (en Proceso o Galería): sube un MP4 mudo. Opcionalmente, con el mismo nombre, un `.webm` (más liviano, el sitio lo prefiere) y un `-poster.jpg` (se ve mientras carga y fija la proporción). Se reproducen solos en loop solo cuando están en pantalla, como un GIF pero 4 a 6 veces más livianos. No uses GIF para animación: pesa mucho y pierde color.
- **Pixel art:** si el nombre del archivo incluye `pixel` (ej. `pixel-art-assets.mp4`), se escala sin suavizado y los pixeles quedan nítidos.
- Videos completos en YouTube o Vimeo; pega el link. Nunca al repositorio.

## Ajustes finos (para quien edite el código)
- Sensación líquida de la portada: objetos `FEEL`, `LIVE` y `SPREAD` en `src/pages/index.astro`.
- Geometría de las letras: `src/data/letters.json` (horizontal) y `src/data/letters-v.json` (vertical).
