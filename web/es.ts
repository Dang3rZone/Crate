/**
 * The store in Spanish, keyed by the English text. Payload Manager's own screens (Settings, Manage Sources,
 * Add Source, Get Payloads) keep their English names, since that's what the console shows.
 */
export const ES: Record<string, string> = {
  // Header and filters
  'by Dang3rZone': 'por Dang3rZone',
  'Did Crate help you?': '¿Te ayudó Crate?',
  'Star it on GitHub': 'Dale una estrella en GitHub',
  '+ Add to Payload Manager': '+ Añadir a Payload Manager',
  Lists: 'Listas',
  'Find payloads here, add a list once, and Payload Manager installs and updates them on your PS5.':
    'Encuentra payloads aquí, añade una lista una vez y Payload Manager los instala y actualiza en tu PS5.',
  'Search payloads': 'Buscar payloads',
  'What do you need?': '¿Qué necesitas?',
  All: 'Todas',
  'Minimum stars': 'Estrellas mínimas',
  'Any stars': 'Cualquier número de estrellas',
  '{n}+ stars': '{n}+ estrellas',
  'Sort by': 'Ordenar por',
  'Most stars': 'Más estrellas',
  'Recently updated': 'Actualizados hace poco',
  Name: 'Nombre',
  'Most starred on Crate': 'Más estrellas en Crate',

  // Lists and tabs
  Essentials: 'Imprescindibles',
  Crate: 'Crate',
  'Needs love': 'Necesita cariño',
  "What's new": 'Novedades',
  'My list': 'Mi lista',
  'A starter set picked by Dang3rZone': 'Un set inicial elegido por Dang3rZone',
  'Payloads with 50 stars or more': 'Payloads con 50 estrellas o más',
  'Smaller payloads still being worked on': 'Payloads más pequeños que siguen en desarrollo',

  // Results and messages
  'Loading payloads…': 'Cargando payloads…',
  '{n} payloads': '{n} payloads',
  'Nothing matches.': 'No hay resultados.',
  'Clear filters': 'Quitar filtros',
  'Suggest a payload': 'Sugerir un payload',
  'Missing a payload?': '¿Falta un payload?',
  'Suggest it on GitHub': 'Sugiérelo en GitHub',
  ', and Dang3rZone reads every request.': ' (formulario en inglés). Dang3rZone lee cada petición.',
  'Follow in a feed reader': 'Seguir en un lector de feeds',
  "The catalog couldn't be loaded. Try again in a moment.": 'No se pudo cargar el catálogo. Vuelve a intentarlo en un momento.',
  "That edit link couldn't be opened. Try it again in a moment.": 'No se pudo abrir ese enlace de edición. Vuelve a intentarlo en un momento.',
  'Your list is full. Take a payload off it to save it again.': 'Tu lista está llena. Quita un payload para poder guardarla.',
  'Too many new lists were made from your network today. Your picks stay in this browser and save when you come back tomorrow, or open your private edit link to use a list you already have.':
    'Hoy se han creado demasiadas listas desde tu red. Lo que elegiste se queda en este navegador y se guardará cuando vuelvas mañana, o abre tu enlace privado de edición para usar una lista que ya tienes.',
  "Your list couldn't be saved.": 'No se pudo guardar tu lista.',
  'Try again': 'Reintentar',
  'This link opens another list. Replace the one in this browser?': 'Este enlace abre otra lista. ¿Sustituir la de este navegador?',

  // Cards and the payload page
  File: 'Archivo',
  stars: 'estrellas',
  New: 'Nuevo',
  Updated: 'Actualizado',
  Version: 'Versión',
  Author: 'Autor',
  'GitHub stars': 'Estrellas en GitHub',
  'Crate stars': 'Estrellas en Crate',
  'Star on Crate: {name}, {n} stars': 'Dar estrella en Crate: {name}, {n} estrellas',
  'Last commit': 'Último commit',
  'Essential, picked by Dang3rZone:': 'Imprescindible, elegido por Dang3rZone:',
  'In Crate because its GitHub repo has 50 stars or more.': 'Está en Crate porque su repo de GitHub tiene 50 estrellas o más.',
  'In Needs love: under 50 stars and still being worked on. A star helps.':
    'En Necesita cariño: menos de 50 estrellas y sigue en desarrollo. Una estrella ayuda.',
  '★ Star on GitHub': '★ Dar estrella en GitHub',
  'What changed in {version}': 'Qué cambió en {version}',
  'Loading…': 'Cargando…',
  'No release notes to show here.': 'No hay notas de versión que mostrar aquí.',
  'See the release on GitHub': 'Ver la versión en GitHub',
  'Add to my list': 'Añadir a mi lista',
  'Remove from my list': 'Quitar de mi lista',
  Close: 'Cerrar',

  // My list
  'Nothing here yet. Press "Add to my list" on any payload.': 'Aún no hay nada. Pulsa "Añadir a mi lista" en cualquier payload.',
  'Add it to Payload Manager once, changes follow within a few hours': 'Añádela a Payload Manager una vez, los cambios llegan en pocas horas',
  'Private edit link': 'Enlace privado de edición',
  'Opens this list on another device. Keep it safe, anyone who has it can change your list':
    'Abre esta lista en otro dispositivo. Guárdalo bien, cualquiera que lo tenga puede cambiar tu lista',
  "Taking a payload off the list doesn't uninstall it from your PS5.": 'Quitar un payload de la lista no lo desinstala de tu PS5.',
  'Saving…': 'Guardando…',
  Saved: 'Guardado',
  Copy: 'Copiar',
  Copied: 'Copiado',
  'Copy link': 'Copiar enlace',
  'Link copied': 'Enlace copiado',

  // Add to Payload Manager
  'Add Crate to Payload Manager': 'Añadir Crate a Payload Manager',
  'You choose here, on your phone or PC. Payload Manager installs and updates the payloads on your PS5.':
    'Eliges aquí, en tu móvil o PC. Payload Manager instala y actualiza los payloads en tu PS5.',
  'Copy a list. You can come back for more.': 'Copia una lista. Puedes volver a por más.',
  'Only the payloads you picked': 'Solo los payloads que elegiste',
  'On the PS5, open Payload Manager and go to Settings, Manage Sources. It shows a QR code and an address.':
    'En la PS5, abre Payload Manager y ve a Settings, Manage Sources. Muestra un código QR y una dirección.',
  "Scan the code with your phone, or type the address in your PC's browser. Payload Manager opens there.":
    'Escanea el código con tu móvil o escribe la dirección en el navegador de tu PC. Payload Manager se abre ahí.',
  'On that page, go to Settings, Manage Sources, press Add Source, paste the URL and press Add.':
    'En esa página, ve a Settings, Manage Sources, pulsa Add Source, pega la URL y pulsa Add.',
  'Back on the PS5, the payloads are in Get Payloads. You only do this once per list.':
    'De vuelta en la PS5, los payloads están en Get Payloads. Solo lo haces una vez por lista.',
  // About and questions under the store (index.html, data-t)
  'PS5 payloads you can trust, always up to date': 'Payloads de PS5 de confianza, siempre al día',
  "Crate is a free store for PS5 homebrew payloads. Find a payload for what you need, like a HEN, an FTP server, a game mounter or a cheats menu, see what's new and add it to Payload Manager. Payload Manager then installs and updates it on your jailbroken PS5.":
    'Crate es una tienda gratuita de payloads homebrew para PS5. Encuentra un payload para lo que necesitas, como un HEN, un servidor FTP, un montador de juegos o un menú de trucos, mira las novedades y añádelo a Payload Manager. Después, Payload Manager lo instala y lo actualiza en tu PS5 con jailbreak.',
  'Which payloads are in Crate?': '¿Qué payloads hay en Crate?',
  'Only payloads the community trusts. The Crate list has payloads whose GitHub repo has 50 stars or more. Needs love has smaller payloads that were updated in the last 90 days. Repeats are merged, and old payloads that were replaced by a new one are left out.':
    'Solo payloads en los que confía la comunidad. La lista Crate tiene payloads cuyo repo de GitHub tiene 50 estrellas o más. Necesita cariño tiene payloads más pequeños que se actualizaron en los últimos 90 días. Los repetidos se unen y los payloads antiguos que otro sustituyó se quedan fuera.',
  'Does Crate host or change the files?': '¿Crate aloja o cambia los archivos?',
  "No. Crate only lists payloads. Payload Manager downloads each file from its author's own GitHub release and checks it against its checksum.":
    'No. Crate solo lista payloads. Payload Manager descarga cada archivo de la release de GitHub de su autor y lo comprueba con su checksum.',
  'How do I add Crate to Payload Manager?': '¿Cómo añado Crate a Payload Manager?',
  'Press Add to Payload Manager at the top of this page and copy a list. On the PS5, open Payload Manager, go to Settings, Manage Sources, and add the URL. You only do this once per list.':
    'Pulsa Añadir a Payload Manager arriba en esta página y copia una lista. En la PS5, abre Payload Manager, ve a Settings, Manage Sources y añade la URL. Solo lo haces una vez por lista.',
  'How often is Crate updated?': '¿Cada cuánto se actualiza Crate?',
  "Every 6 hours. The What's new tab and the feed show payloads that were added or updated in the last 30 days.":
    'Cada 6 horas. La pestaña Novedades y el feed muestran los payloads añadidos o actualizados en los últimos 30 días.',
  'How do I jailbreak on firmware 14.00 to 14.42?': '¿Cómo hago el jailbreak con el firmware 14.00 a 14.42?',
  'With ElNino, a WebKit jailbreak by BreadJS, Ascend and GK1899. Follow the steps on its GitHub page, then come back here once Payload Manager is running. On 13.60 or lower, the WebKit autoloader in Essentials is the easier way.':
    'Con ElNino, un jailbreak por WebKit de BreadJS, Ascend y GK1899. Sigue los pasos de su página de GitHub y vuelve aquí cuando Payload Manager esté en marcha. Con 13.60 o menos, el autoloader de WebKit de Imprescindibles es lo más fácil.',
  'Is Crate free?': '¿Crate es gratis?',
  'Yes. Crate is open source on GitHub, with no accounts, no ads and no tracking.':
    'Sí. Crate es de código abierto en GitHub, sin cuentas, sin anuncios y sin seguimiento.',
}
