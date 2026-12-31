// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { bitmapOf } from './bitmap.web';
import { COVER_INK, pixelsOf, type Box, type Marks } from './photo-marks';
import { fileChosen, type ChosenPhoto } from './pick-photo';
import { t } from './i18n';

// A photo cut, drawn on and covered in the browser, as photo-edit.ts does it on the phone. It is
// never written to a file here: the new one is held in memory until it goes.

export const CAN_EDIT_PHOTO = true;
export const CAN_FIND_FACES = false;

export async function drawMarks(photo: ChosenPhoto, marks: Marks): Promise<ChosenPhoto> {
  const image = await bitmapOf(await (await fetch(photo.uri)).blob());
  const [w, h] = [image.width, image.height];
  const cut = pixelsOf(marks.cut, w, h);
  const canvas = document.createElement('canvas');
  canvas.width = cut.w;
  canvas.height = cut.h;
  const paint = canvas.getContext('2d');
  if (!paint) throw new Error(t('The photo could not be read.'));
  // A picture with clear parts goes on white, as a JPEG has none.
  paint.fillStyle = '#FFFFFF';
  paint.fillRect(0, 0, cut.w, cut.h);
  paint.translate(-cut.x, -cut.y);
  paint.drawImage(image, 0, 0);
  image.close();
  paint.lineCap = 'round';
  paint.lineJoin = 'round';
  for (const { ink, width, points } of marks.lines) {
    if (points.length < 2) continue;
    paint.strokeStyle = ink;
    paint.lineWidth = Math.max(1, width * Math.max(w, h));
    paint.beginPath();
    paint.moveTo(points[0] * w, points[1] * h);
    if (points.length === 2) paint.lineTo(points[0] * w + 0.1, points[1] * h);
    for (let i = 2; i < points.length; i += 2) paint.lineTo(points[i] * w, points[i + 1] * h);
    paint.stroke();
  }
  // The covers last: nothing drawn, and nothing of the photo, shows through.
  paint.fillStyle = COVER_INK;
  for (const cover of marks.covers) {
    const box = pixelsOf(cover, w, h);
    paint.fillRect(box.x, box.y, box.w, box.h);
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
  if (!blob) throw new Error(t('The photo could not be read.'));
  return fileChosen(URL.createObjectURL(blob), cut.w, cut.h, 'image/jpeg');
}

export async function findFaces(_photo: ChosenPhoto): Promise<Box[]> {
  return [];
}

/** Nothing is left behind on a computer. */
export function clearChosen(): void {}
