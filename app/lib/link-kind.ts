// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/**
 * What kind of link the file picker gave, for the log for testing (lib/debug-log.ts): which of
 * Android's own places it came from, never the link itself.
 */
export function linkKind(uri: string): string {
  const found = /^([a-z]+):\/\/([^/]*)(\/[^/]*)?(\/[^/]*)?/i.exec(uri);
  if (!found) return 'other';
  const [, scheme, authority, first = '', second = ''] = found;
  if (scheme === 'file') return 'file';
  if (scheme !== 'content') return 'other';
  if (authority === 'media') return first.startsWith('/picker') ? 'photo-picker' : `media${/^\/(images|video|file|audio|downloads)$/.test(second) ? `-${second.slice(1)}` : ''}`;
  if (authority === 'com.android.providers.media.documents') return 'media-documents';
  if (authority === 'com.android.externalstorage.documents') return 'storage-documents';
  if (authority === 'com.android.providers.downloads.documents') return 'downloads-documents';
  if (authority.includes('com.google.android.apps.photos')) return 'google-photos';
  return 'other-app';
}
