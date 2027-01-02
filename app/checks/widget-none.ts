// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The checks' stand-in for modules/erevos-widget, as anywhere but on Android: no widgets, and no
// note on a home screen. checks/note-list-widget.check.ts plays a phone with one of its own.
export const CAN_LIST_NOTE = false;
export const listNote = () => null;
export const setListNote = () => undefined;
export const heardListTicks = () => undefined;
export const clearListNote = () => undefined;
export const addListWidget = () => 'no' as const;
export const onListTick = () => () => undefined;
export const refreshWidget = () => undefined;
