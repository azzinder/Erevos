# erevos-widget

Expo native module for Erevos's widget on the phone's home screen. Android only. Built into the Android app.

## What it does

- **Five buttons.** Phone, SMS, Messages, Contacts and Camera, from left to right in the order the owner chose
  (Appearance → Widget, `order()`/`setOrder()`, kept as `order` in the `erevos-widget` preferences; an order kept
  before the Camera came gets it last; the layouts have five places that each draw whichever button sits there),
  each opening Erevos at that screen (erevos://phone, erevos://?show=sms, erevos://?show=erevos, erevos://contacts,
  erevos://collection?camera=1), behind its password like any link (app/+native-intent.ts), except the Phone when it
  may open without it, and the Camera when the owner lets it open before the password (lock/camera-drop.ts). With
  missed calls, Phone opens Recents. The Camera shows only where the app has one (not in Erevos Lite) and while the
  Collection is on (the `erevos-icons-camera` preferences erevos-icons keeps for its Camera icon).
- **Its look (#153, `WidgetLook.kt`).** An icon set, a colour and a layout, chosen freely together (`look()`/
  `setLook()`, kept as `look` in the `erevos-widget` preferences; names and colours as lib/widget-look.ts, which
  checks/widget-look.check.ts holds to these). Icon set: a shape (Filled, Circles, Tiles, Rounded squares, Bubbles,
  Rings, Glass, Neon, Two-tone, Outline) and a palette (one colour for each button, in twelve palettes, or all in the
  widget's own icon colour). Colour: dark (the first, as before), as the app (its light or dark and accent, from the `erevos-look` preferences
  the app's own look keeps, never a chat's), light, glass, none, ten colours and four gradients. Layout: a row
  of buttons, Large (the app's name and how many are new), a 3 × 2 grid, icons only, floating (no ground), capsule.
  The icons and the ground are drawn as pictures (the ground at the widget's size, at most twice its dp), as a
  widget's views take no gradients, glows or rings.
- **How many are new.** Over Phone, SMS and Messages, wherever they sit, a count: the missed calls Android's call history marks new,
  the unread SMS and MMS in Android's own store, and the Erevos messages the messages notice counts
  (erevos-call Notices.kt keeps it in the `erevos-widget` preferences). Never who, or what they say. A count shows
  only while Android lets Erevos read what it counts.
- **When it counts.** As the widget is added and every 30 minutes (Android's update), and when told to
  (`refresh()`, or the `expo.modules.erevoswidget.REFRESH` broadcast the other modules send it by its class
  name): as an SMS comes, a call ends, missed calls are seen, the messages notice changes, and Erevos goes to the
  background.
- **In the app's language.** Its words follow Erevos's language (the `erevos-lang` preferences); the widget's name
  in the phone's list of widgets follows the phone's.
- **A second widget, Quick note** (`NoteWidget.kt`): one line, as a field to write in, that opens an empty note for
  Chat with myself (erevos://myself?write=1), behind the password like any link. Nothing is typed on the home screen,
  and nothing of the notes, nor how many there are, shows there. It takes the icon set and colour above, always as a
  capsule, is drawn again with the first widget, and is never woken by the clock.
- **A third widget, Note or list** (`NoteListWidget.kt`, #314): the one note of Chat with myself the owner put there from
  its menu, after Erevos asked. Its words lie readable in the `erevos-list-widget` preferences, as a widget is drawn
  with Erevos locked; nothing else of the notes does. A box ticked there (`NoteListTick`, not exported) is kept beside
  them until the note's space is open, and then goes into the note (`lib/note-widget.ts`: `listNote()`, `setListNote()`,
  `heardListTicks()`). `clearListNote()` and the panic wipe (erevos-device, `Panic.kt`) take it all away.
- **A number on each launcher icon** (`IconNumbers.kt`), where the launcher takes one for each icon: Huawei's and
  Honor's (`change_badge` on their `…launcher.settings/badge/` provider, with the alias's class name; their
  `CHANGE_BADGE` permission). Each time the widget counts, with or without a widget on the home screen, the icon of
  Erevos that is on gets the messages count, SMS's the unread SMS and MMS, Phone's the missed calls, Contacts's 1
  while the birthday notice shows (erevos-contacts sends `REFRESH` as it comes and goes, erevos-icons after a colour
  or the calculator changes); icons that are off, and the calculator, get 0. Told only to that launcher, a system
  app that is the default home, and only what changed since (the `erevos-icon-numbers` preferences), with the icons
  that are on told again once per start. `setIconNumbers(on)` follows Number on the icon (lib/icon-number.ts); off, every icon gets 0. Every
  other launcher known gives a notice to the app, not to one icon (Launcher3 and Kvaesitso look it up by package,
  Samsung's and Xiaomi's count the app's notices): there nothing is told, and each notice shows on all four icons.
