// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { File, Paths } from 'expo-file-system';

import { device } from '../modules/erevos-device';
import { coverOfFace, type Box, type Marks } from './photo-marks';
import type { ChosenPhoto } from './pick-photo';
import { fileChosen } from './pick-photo';
import { t } from './i18n';

// A photo cut, drawn on and covered on the phone (lib/photo-marks.ts, modules/erevos-device
// PhotoMarks.kt): drawn anew as one JPEG in Erevos's cache, with nothing under a cover, nor in a
// small picture of the camera's own inside the file. On a computer, photo-edit.web.ts.

export const CAN_EDIT_PHOTO = !!device?.markPhoto;

/** The photo with what was done to it, as a new one to send. Throws when it cannot be read. */
export async function drawMarks(photo: ChosenPhoto, marks: Marks): Promise<ChosenPhoto> {
  const made = await device?.markPhoto?.(photo.uri, JSON.stringify(marks)).catch(() => null);
  if (!made) throw new Error(t('The photo could not be read.'));
  return fileChosen(made.uri, made.w, made.h, 'image/jpeg');
}

/** Whether faces can be looked for: by Android itself, on the phone, with nothing of Google's. */
export const CAN_FIND_FACES = !!device?.findFaces;

/** A cover for each face found, of those that look at the camera. */
export async function findFaces(photo: ChosenPhoto): Promise<Box[]> {
  const found = await device?.findFaces?.(photo.uri).catch(() => null);
  return found ? found.faces.map((face) => coverOfFace(face, found.w, found.h)) : [];
}

/** Edited photos and cut videos left by an Erevos that closed before they went: once, as it starts, locked or not, so none under way now is taken. */
export function clearChosen(): void {
  try {
    for (const entry of Paths.cache.list()) if (entry instanceof File && /^erevos-(marked|cut)-/.test(entry.name)) entry.delete();
  } catch {
    // Being cleared by the system.
  }
}
