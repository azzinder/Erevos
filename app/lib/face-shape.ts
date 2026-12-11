// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The shape of the faces (#182, his word 12-11: a choice for people and one for groups, «not only
// round or square»): a circle, a square with round corners, a square with slight ones, a leaf (two
// opposite corners round, two nearly sharp). Chosen in Appearance, each for people and for groups.

export type FaceShape = 'circle' | 'soft' | 'square' | 'leaf';
export const FACE_SHAPES: FaceShape[] = ['circle', 'soft', 'square', 'leaf'];
/** As people and groups start: round faces for people, rounded squares for groups. */
export const DEFAULT_PERSON_SHAPE: FaceShape = 'circle';
export const DEFAULT_GROUP_SHAPE: FaceShape = 'soft';

/** The corners of a face `size` across in `shape`, as a style's radii. */
export function faceCorners(size: number, shape: FaceShape): { borderTopLeftRadius: number; borderTopRightRadius: number; borderBottomRightRadius: number; borderBottomLeftRadius: number } {
  const round = size / 2;
  const [a, b] =
    shape === 'circle' ? [round, round] : shape === 'soft' ? [size * 0.3, size * 0.3] : shape === 'square' ? [size * 0.12, size * 0.12] : [round, size * 0.1];
  return { borderTopLeftRadius: a, borderTopRightRadius: b, borderBottomRightRadius: a, borderBottomLeftRadius: b };
}
