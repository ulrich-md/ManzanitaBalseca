# Arte del sitio

Texturas y escenas propias, sin bancos de imágenes. Para volver a generarlas (Python 3.13):

```bash
pip install bpy pillow numpy
python arte/bordado.py texturas              # cinta, papel y tela del mantel
python arte/escenas.py mesa texturas salida  # también: repisa, cazuelas, piedras
```

Los PNG resultantes se pasan a WebP en `src/assets/`.
