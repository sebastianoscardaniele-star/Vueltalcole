# LibroComunidad

Proyecto listo para subir a GitHub y publicar en Vercel.

## Archivos importantes

- index.html
- package.json
- vite.config.js
- src/main.jsx
- src/App.jsx

## Vercel

Framework: Vite
Build command: npm run build
Output directory: dist

## Supabase

1. Crear proyecto en Supabase.
2. Abrir SQL Editor.
3. Ejecutar `supabase.sql`.
4. En Vercel > Settings > Environment Variables agregar:
   - VITE_SUPABASE_URL
   - VITE_SUPABASE_ANON_KEY
5. Hacer Redeploy.

## Funciones

- Publicar libros con hasta 10 fotos.
- Moderación admin: aceptar, rechazar o eliminar.
- El público solo ve publicaciones aprobadas.
- WhatsApp directo.
- Reputación con estrellas.
