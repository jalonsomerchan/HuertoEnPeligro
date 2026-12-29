# Huerto en peligro

Juego de defensa por carriles en español. Usa Node 24 y npm.

## Desarrollo

```sh
npm ci
npm run dev
npm run lint
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Playwright inicia la vista previa de producción en el puerto 4195. Para comprobar manualmente la instalación y la caché, usa `npm run preview`. La primera visita debe realizarse con conexión. Al cerrar todas las pestañas de la versión antigua, el navegador puede activar una actualización pendiente. La caché de archivos es independiente de la base IndexedDB `HuertoEnPeligro`. El progreso se conserva en el navegador y origen que se usó para jugar. Borrar los datos del sitio elimina la partida.

## Publicación

El flujo de [GitHub Pages](.github/workflows/pages.yml) compila y publica `dist` con cada actualización de `master`. El propietario del repositorio debe seleccionar GitHub Actions en Settings → Pages, indicar el dominio personalizado `huertoenpeligro.alon.one` y dirigir el CNAME de `huertoenpeligro` al host de Pages de su cuenta. Una vez verificado el dominio y emitido el certificado, activar HTTPS. La compilación incluye [CNAME](public/CNAME) y usa la raíz del dominio. En Cloudflare Pages se puede usar el mismo comando de compilación y directorio de salida.

## Juego

- Campaña de cinco mundos con diez niveles por mundo. El quinto presenta un desafío y el último entrega semillas mediante cinta. Al terminar el último mundo se ofrece una nueva vuelta.
- Supervivencia de cinco o diez rondas y resistencia infinita. Entre rondas se puede cambiar de semillas.
- Veinte puzles, sus variantes continuas y veinte minijuegos. El huerto tranquilo permite obtener monedas para mejoras.
- Elige una carta y toca una casilla o arrástrala. Recoge los soles antes de que desaparezcan. La pala libera casillas. Cada aspersor salva su carril una vez antes de las mejoras.
- Flechas para navegar por el terreno, 1–9 o Q/E para las semillas, espacio para actuar, S para retirar y Escape para pausar. Con mando, usa la cruceta, A, los botones superiores, X y Start.
- Al rotar, el renderizador y los controles usan la nueva proyección. La simulación permanece en coordenadas de carril y posición, con el huerto en la posición cero.

## Código y pruebas

- [Catálogo](src/catalog.ts), [oleadas](src/waves.ts), [entidades](src/entities.ts) y [motor](src/engine.ts). La lógica avanza en intervalos de 1/30 de segundo.
- [Vista](src/view.ts), [atlas](src/atlas.ts), [renderizado](src/renderer.ts) y [controles](src/Board.tsx).
- [Interfaz](src/App.tsx) y [estado, audio y persistencia](src/store.ts).
- [Pruebas del motor](tests/engine.test.ts) y [pruebas del navegador](tests/browser.spec.ts). Las estrategias automáticas conocen las oleadas. Demuestran soluciones concretas, sin medir la dificultad para jugadores humanos. El mando se prueba mediante una implementación simulada de la API. Las pruebas de navegador se ejecutan en Chromium.
- Las ilustraciones se generaron para el juego con ImageGen. La banda instrumental se creó con Sound. Los efectos cortos son sintetizados. Las animaciones de combate se producen con transformaciones de los sprites, temporizadores y efectos de PixiJS.
