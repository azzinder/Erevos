// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { requireOptionalNativeModule } from 'expo-modules-core';

import { fitLook, isOrder, type WidgetButton, type WidgetLook } from '../../lib/widget-look';

// Erevos's widget on the phone's home screen, for Android (the module's manifest): Phone, SMS,
// Messages, Contacts and Camera, each with how many are new, never who or what, in the look the
// owner chose (#153, lib/widget-look.ts). It counts again as calls,
// SMS and messages come, and as Erevos goes to the background (app/_layout.tsx), when what was
// read there is no longer new. On other platforms, and in an app built before this module, there
// is none, and refreshWidget does nothing.
// With it comes the number on each launcher icon, on the launchers that take one for each icon
// (IconNumbers.kt: Huawei's and Honor's), counted again with the widget, with or without one on the
// home screen; Number on the icon (lib/icon-number.ts) turns it on or off (setIconNumbers).

type Native = {
  refresh(): void;
  order(): string[] | null;
  setOrder(order: string[]): boolean;
  setIconNumbers?(on: boolean): void;
  look?(): string[] | null;
  setLook?(shape: string, palette: string, colour: string, layout: string): boolean;
};

export { WIDGET_BUTTONS, isOrder, type WidgetButton } from '../../lib/widget-look';

const native = requireOptionalNativeModule<Native>('ErevosWidget');

/** Has the widget count again, if it is on the home screen. */
export function refreshWidget(): void {
  try {
    native?.refresh();
  } catch {
    // The widget counts again when the next call, SMS or message comes.
  }
}

/** The widget's buttons from left to right (Appearance → Widget), or null where there is no widget. */
export function widgetOrder(): WidgetButton[] | null {
  try {
    const order = native?.order?.() ?? null;
    return order && isOrder(order) ? order : null;
  } catch {
    return null;
  }
}

/** Keeps a new order and has the widget show it; false if it could not. */
export function setWidgetOrder(order: WidgetButton[]): boolean {
  try {
    return isOrder(order) ? (native?.setOrder?.(order) ?? false) : false;
  } catch {
    return false;
  }
}

/** The widget's look (Appearance → Widget), or null where there is no widget, or a build from before #153. */
export function widgetLook(): WidgetLook | null {
  try {
    const kept = native?.look?.() ?? null;
    if (!kept) return null;
    const [shape, palette, colour, layout] = kept;
    return fitLook({ shape, palette, colour, layout });
  } catch {
    return null;
  }
}

/** Keeps a new look and has the widget draw itself with it; false if it could not. */
export function setWidgetLook(look: WidgetLook): boolean {
  try {
    return native?.setLook?.(look.shape, look.palette, look.colour, look.layout) ?? false;
  } catch {
    return false;
  }
}

/** Number on the icon turned on or off, for the launchers that show a number on each icon apart. */
export function setIconNumbers(on: boolean): void {
  try {
    native?.setIconNumbers?.(on);
  } catch {
    // A build from before them: no icon has a number of its own.
  }
}
