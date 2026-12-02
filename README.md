# Portafolio de Pancho Cabrera

Sitio hecho con Astro y publicado gratis en GitHub Pages: https://toomanypanchos.github.io

## Cómo funciona
- **Portada:** tu nombre en lettering. Cada grupo de letras es una categoría. Hay dos composiciones: horizontal (pantallas anchas) y vertical (celulares). En vertical, "Brer" se divide en "Bre" y "Ra".
- **Categorías:** cada proyecto se etiqueta con una o más categorías y aparece en todas ellas. La foto que se ve dentro de las letras es la del primer proyecto de la categoría (según el campo Orden).
- **Fondo:** crema en reposo; al interactuar, un oscuro teñido con el tono de la foto activa (se calcula solo al publicar).

## Agregar o editar proyectos
Entra a https://app.pagescms.org con tu cuenta de GitHub y abre este repositorio.
- **Proyectos:** título, año, rol, resumen, categorías y portada son obligatorios. El resto es opcional y puede quedar vacío.
- **Foto para las letras de la portada:** opcional, por si la portada no se lee bien dentro de las letras.
- **Loop de previsualización:** MP4 mudo que se reproduce al pasar el cursor por la tarjeta del proyecto.
- **Animación Lottie:** JSON exportado de After Effects con Bodymovin; se reproduce en la ficha.
- **Datos del sitio:** bajada bajo el nombre, sobre mí, retrato, formación, idiomas, correo, LinkedIn y reel.
- **Categorías:** nombre y descripción de cada una. No cambies la clave ni las letras.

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
