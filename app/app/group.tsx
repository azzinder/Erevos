// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useScreenBack, useScreenParams } from '../lib/pane-route';
import { useState } from 'react';

import { ChatScreen } from '../components/chat-look';
import { GroupChat } from '../components/group-chat';
import type { ChatLook } from '../theme/chat-theme';

// A group of the space, on its own screen (components/group-chat.tsx), in the group's own look or
// the space's (components/chat-look.tsx). `at`: the tag of a message to go to, starred or found.

export default function GroupScreen() {
  const { id = '', at } = useScreenParams<{ id?: string; at?: string }>();
  const goBack = useScreenBack();
  const [look, setLook] = useState<ChatLook | null>(null);
  return (
    <ChatScreen chat={look} onBack={goBack}>
      <GroupChat id={id} at={at} onBack={goBack} onLook={setLook} />
    </ChatScreen>
  );
}
