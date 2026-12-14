# Sitio Web Oficial - Independiente Valle del Cauca

Proyecto web completo en **HTML5, CSS3, JavaScript puro + Supabase** listo para desplegar gratis en **GitHub Pages**, **Vercel** o **Netlify**.

## Pasos para ponerlo en línea (Gratis)

1. **Crear base de datos en Supabase:**
   - Crea un proyecto gratis en [supabase.com](https://supabase.com).
   - Ve a **SQL Editor -> New Query**, pega todo el contenido del archivo `schema.sql` y dale clic en **Run**. Esto crea las tablas (`noticias`, `partidos`, `tabla_posiciones`, `prendas`), el bucket de imágenes `club-media` y carga los datos iniciales de 2026.

2. **Crear tu usuario Administrador:**
   - En Supabase ve a **Authentication -> Users -> Add User -> Create new user**.
   - Pon el correo y contraseña con los que vas a entrar a `admin.html`.

3. **Conectar el código:**
   - Abre `js/supabase.js`.
   - En Supabase ve a **Settings -> API** y copia tu `Project URL` y tu `anon public` key.
   - Pégalos en `SUPABASE_URL` y `SUPABASE_ANON_KEY`, y pon tu número de WhatsApp en `WHATSAPP_TIENDA`.

4. **Subir a GitHub y publicar:**
   - Sube esta carpeta a un repositorio en GitHub.
   - En el repositorio ve a **Settings -> Pages**, selecciona la rama `main` y carpeta `/root` y guarda. ¡En 1 minuto tienes tu enlace público listo!
