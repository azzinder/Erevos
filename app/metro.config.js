// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// How the app's code is bundled: as Expo does, with one change. Each module runs the first time
// something uses it (inlineRequires), not all of them as Erevos starts: the screens, maps,
// networks and guide not opened are never run. What must run as Erevos starts, whether or not
// anything uses it yet (modules that hook into others as they load), is listed in
// lib/startup-hooks.ts, imported for that alone, as such imports always run in their place.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The guide's texts, read as files in the Android and iOS apps (guide/sources.native.ts).
config.resolver.assetExts.push('txt');

config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: true,
    inlineRequires: true,
  },
});

module.exports = config;
