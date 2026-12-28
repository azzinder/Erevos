// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// A voice message in words (lib/speech.ts, components/speech-sheet.tsx) in Spanish (i18n/es/index.ts).
export const speechText: Record<string, string> = {
  "In words": "En palabras",
  "Voice message in words": "Mensaje de voz en palabras",
  "To write out voice messages, Erevos needs a speech model ({size} MB), once. It is downloaded from {host}, which sees your IP address, as for any download. Then everything is done on this phone: the sound and its words never leave it.": "Para escribir los mensajes de voz, Erevos necesita un modelo de voz ({size} MB), una sola vez. Se descarga de {host}, que ve tu dirección IP, como en cualquier descarga. Después todo se hace en este teléfono: el sonido y sus palabras nunca salen de él.",
  "It hears about a hundred languages, Greek among them, and finds the one spoken. Best over Wi-Fi.": "Entiende unos cien idiomas, el griego entre ellos, y reconoce el que se habla. Mejor por Wi-Fi.",
  "Download ({size} MB)": "Descargar ({size} MB)",
  "Downloading the speech model: {got} of {size} MB": "Descargando el modelo de voz: {got} de {size} MB",
  "Writing it out…": "Escribiéndolo…",
  "No words were heard.": "No se oyeron palabras.",
  "Written out on this phone, so it may have mistakes. It is not kept.": "Escrito en este teléfono, así que puede tener errores. No se guarda.",
  "Copied": "Copiado",
  "Not downloaded. {error}": "No se descargó. {error}",
  "Delete the speech model": "Borrar el modelo de voz",
  "Voice messages cannot be written out until it is downloaded again ({size} MB).": "Los mensajes de voz no podrán escribirse hasta que se descargue de nuevo ({size} MB).",
  "The download stopped each time it was tried, as the connection brought nothing for a while. Try again later, or on another network.": "La descarga se detuvo cada vez que se intentó, porque la conexión no trajo nada durante un rato. Inténtalo más tarde o en otra red.",
  "This Erevos cannot write out voice messages.": "Este Erevos no puede escribir mensajes de voz.",
  "The speech model is not on this phone.": "El modelo de voz no está en este teléfono.",
  "Android could not read the sound of this voice message.": "Android no pudo leer el sonido de este mensaje de voz.",
  "The speech model on this phone is not the one expected, so it was deleted. Download it again.": "El modelo de voz de este teléfono no es el esperado, así que se borró. Descárgalo de nuevo.",
  "Language spoken: {name}": "Idioma hablado: {name}",
  "Automatic finds the language by itself, and may take it for another, above all when little is said. Then choose it here. It needs no other download.": "Automático reconoce el idioma por sí solo, y puede confundirlo con otro, sobre todo cuando se dice poco. Entonces elígelo aquí. No necesita otra descarga.",
  "No language by this name.": "No hay ningún idioma con ese nombre.",
  "Speak to write": "Habla para escribir",
  "To write what you say, Erevos needs a speech model ({size} MB), once. It is downloaded from {host}, which sees your IP address, as for any download. Then everything is done on this phone: your voice and its words never leave it.": "Para escribir lo que dices, Erevos necesita un modelo de voz ({size} MB), una sola vez. Se descarga de {host}, que ve tu dirección IP, como en cualquier descarga. Después todo se hace en este teléfono: tu voz y sus palabras nunca salen de él.",
  "Listening… {time}": "Escuchando… {time}",
  "Speak, then tap Done: the words go into the field, to change before you send them. Written out on this phone, so it may have mistakes.": "Habla y luego toca Hecho: las palabras van al campo, para cambiarlas antes de enviarlas. Se escriben en este teléfono, así que pueden tener errores.",
  "Erevos may not use the microphone. Allow it in the phone settings to speak into the field.": "Erevos no tiene permiso para usar el micrófono. Permítelo en los ajustes del teléfono para hablar en el campo.",
  "A long one takes a while, up to a minute or two, as the phone writes it out by itself.": "Uno largo tarda, hasta uno o dos minutos, porque el teléfono lo escribe solo.",
  "What the microphone does": "Qué hace el micrófono",
  "Hold the microphone to record, and let go to send.": "Mantén pulsado el micrófono para grabar, y suelta para enviar.",
  "Hold the microphone, and the words go into the field.": "Mantén pulsado el micrófono, y las palabras van al campo.",
  "Hold to speak, and the words go into the field. Tap to choose a voice message instead.": "Mantén pulsado para hablar, y las palabras van al campo. Toca para elegir un mensaje de voz.",
  "Hold to record, and let go to send. Tap to choose speaking to write instead.": "Mantén pulsado para grabar, y suelta para enviar. Toca para elegir Habla para escribir.",
};
