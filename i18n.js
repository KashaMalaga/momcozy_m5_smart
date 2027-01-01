// English text is the key. Spanish when the device is set to it, or with ?lang=es.
export const ES = {
  "Pump": "Extractor", "OpenMomcozy": "OpenMomcozy", "demo": "demo", "Unofficial app, not affiliated with Momcozy.": "App no oficial, sin relación con Momcozy.", "Add pump": "Añadir extractor", "Connect your pump": "Conecta tu extractor",
  "Turn it on and close the Momcozy app first. Connecting never starts the pump.": "Enciéndelo y cierra antes la app de Momcozy. Al conectarlo nunca se pone en marcha.",
  "Connect": "Conectar", "Show": "Mostrar", "Left": "Izquierdo", "Right": "Derecho", "Both": "Ambos", "Both pumps": "Ambos extractores",
  "Level": "Nivel", "Level, both": "Nivel, ambos", "Lower level": "Bajar nivel", "Raise level": "Subir nivel",
  "Lower level on both": "Bajar nivel en ambos", "Raise level on both": "Subir nivel en ambos",
  "Mode": "Modo", "Massage": "Masaje", "Expression": "Extracción", "Mixed": "Mixto",
  "Stop": "Parar", "Start": "Iniciar", "Stop both": "Parar ambos", "Start both": "Iniciar ambos", "Reconnect": "Reconectar",
  "Disconnect": "Desconectar", "Disconnect both": "Desconectar ambos", "More options": "Más opciones",
  "Battery is low.": "Batería baja.", "Battery is too hot or cold.": "Batería demasiado caliente o fría.", "The pump motor is stuck.": "El motor está bloqueado.",
  "Pump fault {0}": "Fallo del extractor {0}",
  "Stopped": "Parado", "Running": "En marcha", "Charging": "Cargando", "Turning off": "Apagándose", "Program finished": "Programa terminado",
  "Running, charging": "En marcha, cargando", "Connecting…": "Conectando…", "Reconnecting…": "Reconectando…", "Not connected": "Sin conexión",
  "Stopping…": "Parando…", "Unknown state": "Estado desconocido", "{0}, custom program": "{0}, programa propio",
  "Not all connected": "Falta uno", "Only one running": "Solo uno en marcha",
  "Couldn't connect. {0}": "No se pudo conectar. {0}", "The pump turned off.": "El extractor se ha apagado.",
  "Disconnected. The pump was stopped, so it may have turned off or gone out of range.": "Desconectado. El extractor estaba parado: puede que se haya apagado o esté lejos.",
  "Connection lost. The pump may still be running, so use its buttons.": "Conexión perdida. Puede que el extractor siga en marcha: usa sus botones.",
  "Disconnected. The pump is still running.": "Desconectado. El extractor sigue en marcha.",
  "Check that the pump is on, nearby, and not connected to the Momcozy app.": "Comprueba que esté encendido, cerca y no conectado a la app de Momcozy.",
  "Bluetooth isn't available. Check that it's on and that Chrome is allowed to use it.": "El Bluetooth no está disponible. Comprueba que esté activado y que Chrome tenga permiso.",
  "This browser can't use Bluetooth. Open this page in Chrome on a computer or Android phone.": "Este navegador no puede usar Bluetooth. Abre la página en Chrome, en un ordenador o un móvil Android.",
  "Theme: same as device": "Tema: como el dispositivo", "Theme: light": "Tema: claro", "Theme: dark": "Tema: oscuro",
  // Messages from m5.js
  "The pump sent an empty status.": "El extractor envió un estado vacío.", "The pump is busy. Try again in a moment.": "El extractor está ocupado. Prueba en un momento.",
  "The pump reports a mode this page doesn't know.": "El extractor está en un modo que esta página no conoce.",
  "The pump reports a level this page doesn't know.": "El extractor está en un nivel que esta página no conoce.",
  "The pump didn't answer.": "El extractor no responde.", "This isn't an M5 Smart.": "Esto no es un M5 Smart.",
  "The pump didn't share its status.": "El extractor no compartió su estado.", "The pump refused the change.": "El extractor rechazó el cambio.",
  "Stop wasn't confirmed. Use the button on the pump.": "No se confirmó la parada. Usa el botón del extractor.",
  // Disconnect while running
  "A pump is running": "Hay un extractor en marcha", "If you leave it running, you can only stop it with its own button.": "Si lo dejas en marcha, solo podrás pararlo con su botón.",
  "Stop and disconnect": "Parar y desconectar", "Leave running": "Dejar en marcha", "Cancel": "Cancelar",
  // Sessions
  "Save session": "Guardar sesión", "Edit session": "Editar sesión", "Unsaved session": "Sesión sin guardar", "Close": "Cerrar", "Started": "Inicio",
  "{0} ml": "{0} ml", "Milk, left": "Leche, izquierdo", "Milk, right": "Leche, derecho", "1 ml less": "1 ml menos", "1 ml more": "1 ml más",
  "Total": "Total", "Duration": "Duración", "min": "min", "s": "s", "Minutes": "Minutos", "Seconds": "Segundos",
  "Save": "Guardar", "Discard": "Descartar", "Delete": "Borrar", "Undo": "Deshacer",
  "Session saved": "Sesión guardada", "Session discarded": "Sesión descartada", "Session deleted": "Sesión borrada",
  "Couldn't save. This browser's storage is full or blocked.": "No se pudo guardar. El almacenamiento del navegador está lleno o bloqueado.",
  "History": "Historial", "Export": "Exportar", "Today": "Hoy", "Yesterday": "Ayer", "1 session": "1 sesión", "{0} sessions": "{0} sesiones",
  "No sessions yet": "Aún no hay sesiones", "Saved sessions will appear here.": "Aquí aparecerán las sesiones guardadas.",
  "Saved only on this device. Export now and then to keep a backup.": "Se guarda solo en este dispositivo. Exporta de vez en cuando para tener una copia.",
  "L": "Izq.", "R": "Der.", "Date": "Fecha", "Time": "Hora", "Left (ml)": "Izquierdo (ml)", "Right (ml)": "Derecho (ml)", "Total (ml)": "Total (ml)",
};
const wanted = new URLSearchParams(location.search).get("lang") ?? navigator.language;
export const lang = wanted.toLowerCase().startsWith("es") ? "es" : "en";
export const locale = wanted.length > 2 ? wanted : navigator.language.startsWith(lang) ? navigator.language : lang;
export const t = (text, ...values) => ((lang === "es" && ES[text]) || text).replace(/\{(\d)\}/g, (_, i) => values[i]);

// Translates the text and labels already in the markup.
export function localize(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) { const s = n.data.trim(); if (s && !["SCRIPT", "STYLE"].includes(n.parentNode.nodeName)) n.data = n.data.replace(s, () => t(s)); }
  for (const el of root.querySelectorAll("[aria-label]")) el.ariaLabel = t(el.ariaLabel);
}
