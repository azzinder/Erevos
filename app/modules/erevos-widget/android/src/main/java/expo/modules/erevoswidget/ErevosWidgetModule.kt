// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoswidget

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** JS API for the home-screen widget (ErevosWidget): counting again, the order of its buttons and its
 *  look (#153: icon set, colour, layout, WidgetLook.kt);
 *  and Number on the icon, for the launchers that take one for each icon (IconNumbers.kt). */
class ErevosWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ErevosWidget")

    // A box of the note on the home screen was ticked there (NoteListWidget.kt).
    Events("onListTick")

    OnCreate { NoteListWidget.tell = { runCatching { sendEvent("onListTick", mapOf()) } } }

    OnDestroy { NoteListWidget.tell = null }

    // The note on the home screen, as JSON: {id, placed, at, ticks} (lib/note-widget.ts).
    Function("listNote") {
      appContext.reactContext?.applicationContext?.let { NoteListWidget.state(it) }
    }

    Function("setListNote") { note: String ->
      appContext.reactContext?.applicationContext?.let { NoteListWidget.set(it, note) }
    }

    Function("heardListTicks") { id: String, n: Int ->
      appContext.reactContext?.applicationContext?.let { NoteListWidget.heard(it, id, n) }
    }

    Function("clearListNote") {
      appContext.reactContext?.applicationContext?.let { NoteListWidget.clear(it) }
    }

    // "shown" where the widget is there already, "asked" as the phone asks where to put it, "no" where it cannot.
    Function("addListWidget") { note: String ->
      appContext.reactContext?.applicationContext?.let { NoteListWidget.add(it, note) } ?: "no"
    }

    Function("refresh") {
      appContext.reactContext?.applicationContext?.let { ErevosWidget.refreshAll(it) }
    }

    // The buttons from left to right, as ["phone", "sms", "messages", "contacts", "camera"].
    Function("order") {
      appContext.reactContext?.applicationContext?.let { ErevosWidget.order(it) }
    }

    Function("setOrder") { order: List<String> ->
      appContext.reactContext?.applicationContext?.let { ErevosWidget.setOrder(it, order) } ?: false
    }

    // The look as [shape, palette, colour, layout] (lib/widget-look.ts names them).
    Function("look") {
      appContext.reactContext?.applicationContext?.let { ErevosWidget.look(it) }
    }

    Function("setLook") { shape: String, palette: String, colour: String, layout: String ->
      appContext.reactContext?.applicationContext?.let { ErevosWidget.setLook(it, shape, palette, colour, layout); true } ?: false
    }

    // Number on the icon turned on or off (lib/icon-number.ts).
    Function("setIconNumbers") { on: Boolean ->
      appContext.reactContext?.applicationContext?.let { IconNumbers.setOn(it, on) }
    }
  }
}
