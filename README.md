# Shodō 書道

Práctica de escritura japonesa a mano: hiragana, katakana, kanji N5/N4 y vocabulario,
con animación del orden de trazos y corrección trazo a trazo. Sin anuncios, sin cuentas, sin internet.

- La app es una WebView sobre `app/src/main/assets/web/` (HTML/CSS/JS sin dependencias).
- Pronunciación con el motor de texto a voz de Android (voz japonesa).
- El progreso se guarda en el propio teléfono.

## Compilar
GitHub Actions compila en cada push a `main` y publica el APK en *Releases*.
Firma propia opcional con los secretos `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`;
sin ellos se firma con la clave de depuración.

## Créditos
Datos de trazos: [AnimCJK](https://github.com/parsimonhi/animCJK) © FM-SH, LGPL-3.0.
