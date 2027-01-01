# Evidencia de Welcome Trip 1.5

Corte del 1 de enero de 2027. Aplicación de la Preview en el [commit c2c561d](https://github.com/manosYaEducation/arcade-welcome-trip/commit/c2c561df4e5d25a9b7e68025d357f84f74d24ed5). Los documentos y ajustes posteriores en la medición de los tests no cambian los recursos de esa versión. [Abrir la demo](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html) o leer el [informe en inglés](../../docs/REVIEW-1.5.md).

Desde la raíz de esta versión ejecuta `node scripts/verify-evidence.mjs` tras instalar las dependencias. Funciona sin red. Recalcula la ronda, recompila el contrato y contrasta sus huellas con los dos informes, el cierre y los controles negativos. Es una comprobación de consistencia. La autenticidad del archivo requiere comprobar la procedencia de la copia y repetir el ensayo en Fuji.

## Qué se puede sostener con estos archivos

- [Batería local](qa-local.json) de 23 bloques completados. [63 pruebas unitarias](unit-15.txt) dentro de uno de los bloques. La batería incluye carga sintética y comprobaciones de cámara, proyector y recuperación. Cero personas del público. Detalle de [12.288 simulaciones de mecánicas](stress.json) y [2.048 repeticiones de botones](replay-stress.json).
- [Ronda de botones en Preview](review-preview.json). El servicio de la aplicación calculó una ronda artificial. Una respuesta con un punto de diferencia no fue aceptada por la pantalla.
- [Vuelos](beacon-stress.json). Tres recorridos por cada una de 5.000 semillas, incluyendo dos con controles idénticos para comparar el puntaje. Ninguna simulación expresa satisfacción o retorno de personas reales.
- [Lectura real por consola](pilot-proof.json) y [desde la Preview](fuji-browser-preview.json). Mismo código de BrisaFuji. Cada comprobación utiliza un bloque de Fuji, una identidad y un estado descartables. Cero transacciones y cero entregas persistentes.
- [Partida de dos pases](dupla-preview.json), [cierre del ensayo](cierre-preview.json) y [regreso en otra sesión](brisa-trip-preview.json). Las conexiones de la sala usan Firebase de laboratorio. La identidad y la red del canje están sustituidas por adaptadores de ensayo. Las cuentas temporales de esta corrida se eliminaron.
- [Comprobante de vuelo](brisa-return-study.json). Credenciales sintéticas. Prueba del flujo de aceptación después de un vuelo completo, con una máquina virtual local. [Panel de revisión](piloto-preview.json) con datos, fechas y RPC artificiales. El valor 100 % del grupo ficticio no tiene significado estadístico.
- [Carga de Brisa](brisa-web-preview.json), [módulo de correo](privy-import-preview.json), [ensayo de caída](privy-outage.json) y [estimación de tamaño](brisa-build.json). En el primer recorrido de red una espera de respuesta superó 18 s. Se midió y repitió con el mismo límite. Las tres dimensiones de pantalla pasaron. Sin causa inicial confirmada. Estas duraciones describen una corrida, sin medición de red móvil física.
- [Comparación de 33 recursos](preview-assets.json). En 25 recursos coincidieron los bytes completos. En los ocho documentos HTML se identificó el añadido de comentarios de Vercel después del código idéntico de la aplicación.

## Vistas

[Presentación en inglés](review-preview-en.png) · [Celular](review-preview-phone.png) · [Lectura en Fuji](fuji-preview-es.png) · [Aro dorado](fuji-preview-aro.png) · [Tres faros](fuji-preview-meta.png) · [Panel sin datos](piloto-preview-inicio.png)

En las imágenes de la misión se fijaron los fotogramas y la secuencia de objetos para repetir el recorrido con un puntero. La lectura previa de Fuji se hizo contra el nodo público. La dupla de la estación usó el reloj real.

No hay canjes públicos, asistentes, ventas o métricas de retención reales en estos resultados. Los objetivos del piloto se describen en [la pauta para el anfitrión](../../docs/PILOTO-1.5.md).
