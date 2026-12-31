// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { useEffect, useState } from 'react';

import { setAlertHost, type Question } from '../lib/alert';

import { Button, Row, Sheet, Text } from './ui';

// Asks lib/alert.ts's questions on the web, in a sheet; on the phone Alert.alert asks them.
export function AlertHost() {
  const [question, setQuestion] = useState<Question | null>(null);

  useEffect(() => {
    setAlertHost(setQuestion);
    return () => setAlertHost(null);
  }, []);

  function answer(index: number | null) {
    const buttons = question?.buttons ?? [];
    const chosen = index === null ? buttons.find((button) => button.style === 'cancel') : buttons[index];
    setQuestion(null);
    chosen?.onPress?.();
  }

  // Put up anew for each question, not kept there unseen: in a browser the layer put up last is the
  // one on top, and one kept from the start would ask behind a page opened after it (a chat's Details).
  if (!question) return null;
  return (
    <Sheet visible onClose={() => answer(null)} title={question.title}>
      <Text tone="muted">{question.message}</Text>
      <Row wrap>
        {question.buttons.map((button, i) => (
          <Button
            key={`${i}-${button.text}`}
            title={button.text ?? 'OK'}
            kind={button.style === 'destructive' ? 'danger' : button.style === 'cancel' ? 'secondary' : 'primary'}
            compact
            onPress={() => answer(i)}
          />
        ))}
      </Row>
    </Sheet>
  );
}
