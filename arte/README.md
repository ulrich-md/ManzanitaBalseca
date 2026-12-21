# Arte del sitio

Texturas y escenas propias, sin bancos de imágenes. Para volver a generarlas (Python 3.13):

```bash
pip install bpy pillow numpy
python arte/bordado.py texturas              # cinta, papel y tela del mantel
python arte/escenas.py mesa texturas salida  # también: repisa, cazuelas, piedras
python arte/exportar.py salida src/assets
```

`burbuja.py` dibuja la burbuja del manantial y `goteo.py` dibuja el botón de jarabe (`python arte/goteo.py src/assets`). `ingredientes.py` arma las cinco cazuelas; para una sola: `python arte/escenas.py cazuelas texturas salida .9 96 vainilla`.
