# Handoff: Trinity English School

## Contexto
- **Cliente/negocio**: Trinity English School, Colón, Entre Ríos, Argentina.
- **Público**: chicos, adolescentes y adultos de todas las edades; clases ajustadas al nivel.
- **Diferenciales**: abrió en 2012, exámenes Cambridge internacionales, grupos reducidos, calidad de clases.
- **Redes**:
  - Instagram: https://www.instagram.com/trinityenglishschool/
  - Facebook: https://www.facebook.com/trinity.english.5?locale=es_LA
- **Carpeta landing**: `C:\Users\Felipe\Desktop\Proyectos\Trinity landing page`
- **Carpeta gestión interna (nuevo proyecto)**: `C:\Users\Felipe\Desktop\Proyectos\Trinity Gestion Interna`

## Landing ya construida
- **Stack**: Vite + TypeScript + HTML/CSS (estático, build a `dist/`).
- **Arquitectura**: DDD ligero.
  - `src/domain/school.ts`: tipos/modelo del negocio.
  - `src/content/schoolContent.ts`: contenido editable (copy, profesoras, contacto, FAQ, redes).
  - `src/presentation/layout/renderApp.ts`: composición.
  - `src/presentation/sections/*.ts`: header, hero, valueProps, about, trajectory, gallery, faq, contact, footer.
  - `src/presentation/styles/global.css`: estilos responsive/accesibles.
  - `public/images/`: `logo.png`, `foto-local-1.png`, `foto-local-cartel.png`.

## Estado actual
- Build verificada: `npm run build` OK.
- Layout desktop ajustado para verse menos centrado/angosto (container más ancho, hero/grids con más presencia).
- Pendientes de contenido real (placeholders en `schoolContent.ts`): nombres/títulos/bios/fotos de profesoras, WhatsApp, email, dirección exacta, horarios, más fotos.

## Comandos útiles
```bash
npm install
npm run dev
npm run dev -- --host   # probar desde celular en misma Wi-Fi
npm run build
npm run preview
```

## Deploy (Vercel)
- **Conviene Vercel** para landing estática; Docker no conviene en este caso.
- Plan Hobby gratuito alcanza para landing personal/no comercial (verificar pricing actual).
- Config Vercel: **Root Directory** `./` (si `package.json` está en raíz), **Build Command** `npm run build`, **Output Directory** `dist`, sin env vars.
- Flujo recomendado: GitHub + Vercel import; cada `git push` a `main` redeploya. Alternativa CLI: `npx vercel --prod`.
- No subir `node_modules/` ni `dist/`.

## Nota para Gestión Interna
Este handoff resume la landing. El sistema de gestión interna debería reutilizar identidad/datos del instituto (nombre, contacto, profesoras, niveles, Cambridge, grupos) cuando corresponda, pero es un proyecto separado.