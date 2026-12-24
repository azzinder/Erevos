/*
 * SPDX-FileCopyrightText: 2026 azzinder
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
 */

#ifndef EREVOS_WATCH_RELAYLINE_H
#define EREVOS_WATCH_RELAYLINE_H

#include <QByteArray>
#include <QObject>
#include <QScopedPointer>
#include <QString>
#include <QTimer>

class Channel;
class WebSocket;

// One connection to a relay's `/read` path, as the app's WebSocket is (app/lib/relay.ts), asking one
// request at a time on it (websocket.h). With the relay's key it opens a channel to it first
// (channel.h) and asks nothing unless the relay proves that key; without one it asks as it is, as
// the app does of a relay it never saw prove a key. It asks with no token: on `/read` knowing a
// queue is what reads it.
class RelayLine : public QObject
{
    Q_OBJECT

public:
    /** A line to the relay at `relay` (ws:// or wss://, without `/read`), in a channel to `key` (32 bytes) when given. */
    RelayLine(const QString &relay, const QByteArray &key, QObject *parent = nullptr);
    ~RelayLine() override;

    /** Connects; `ready` once requests may go, `failed` otherwise, as when nothing answers for 30 seconds. */
    void open();
    /** Sends `request`; `answered` with its reply. False when the line is not ready, or a request waits. */
    bool ask(const QByteArray &request);
    bool isReady() const { return m_state == Ready; }
    void close();

signals:
    void ready();
    void answered(const QByteArray &reply);
    void failed(const QString &why);

private slots:
    void opened();
    void message(const QByteArray &data);
    void fail(const QString &why);

private:
    enum State { Closed, Connecting, Proving, Ready, Asking };

    QByteArray m_key;
    WebSocket *m_socket;
    QScopedPointer<Channel> m_channel;
    // Something took the connection and then says nothing: let go of, to be tried again.
    QTimer m_opening;
    State m_state = Closed;
    bool m_first = true;
};

#endif
