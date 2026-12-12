// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import type { ReactNode } from 'react';
import { View } from 'react-native';

import { faceKey, netSignSize, SIGN_FROM } from '../lib/net-face';
import { useColors } from '../theme/context';

import { KeyFace } from './key-face';
import { Text } from './ui';

// The picture of a chat that is not Erevos's own (#200): SMS, Matrix, XMPP, Nostr and the networks
// of the other editions. It is the same face as an Erevos chat's, in the look's colours and in the
// shape chosen for people or groups, with a small sign of the network at its corner.

/** The network's small sign at the corner of a face: «SMS», «[m]», «xmpp». Not for a screen reader: the row says the network in words. */
export function FaceSign({ sign, size }: { sign: string; size: number }) {
  const colors = useColors();
  const s = netSignSize(size, sign);
  // A face too small for letters that read carries none.
  if (size < SIGN_FROM) return null;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        right: -s.out,
        bottom: -s.out,
        height: s.height,
        minWidth: s.height,
        paddingHorizontal: s.pad,
        borderRadius: s.height / 2,
        borderWidth: s.ring,
        borderColor: colors.background,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text variant="caption" color={colors.text} style={{ fontSize: s.letters, lineHeight: s.letters + 2, fontWeight: '700' }} maxFontSizeMultiplier={1}>
        {sign}
      </Text>
    </View>
  );
}

/** A face with the network's sign at its corner. */
export function SignedFace({ sign, size, children }: { sign: string; size: number; children: ReactNode }) {
  return (
    <View style={{ width: size, height: size }}>
      {children}
      <FaceSign sign={sign} size={size} />
    </View>
  );
}

/**
 * The face of a chat on another network that has no picture: drawn from what names the chat, with
 * the first letter of its name, as an Erevos chat's is drawn from its key.
 */
export function NetFace({ identity, name, size, sign, group = false }: { identity: string; name?: string; size: number; sign: string; group?: boolean }) {
  return (
    <SignedFace sign={sign} size={size}>
      <KeyFace identity={faceKey(identity)} name={name} size={size} group={group} />
    </SignedFace>
  );
}
