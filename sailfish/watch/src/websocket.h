/*
 * SPDX-FileCopyrightText: 2026 azzinder
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
 */

#ifndef EREVOS_WATCH_WEBSOCKET_H
#define EREVOS_WATCH_WEBSOCKET_H

#include <QByteArray>
#include <QObject>
#include <QSslSocket>
#include <QString>
#include <QUrl>

// A small WebSocket client (RFC 6455), for the connections the helper holds to relays
// (relayline.h). Sailfish OS's Qt WebSockets (5.5) cannot offer a subprotocol, which a channel to
// a relay needs, so it is one of its own.
class WebSocket : public QObject
{
    Q_OBJECT

public:
    /** A connection to `url` (ws:// or wss://), offering `protocols` when given; a message larger than `mostMessage` bytes ends it. */
    WebSocket(const QUrl &url, const QByteArray &protocols, int mostMessage, QObject *parent = nullptr);
    ~WebSocket() override;

    /** Connects; `opened` once messages may go, `failed` otherwise. */
    void open();
    bool isOpen() const { return m_state == Open; }
    void sendBinary(const QByteArray &payload);
    void sendText(const QByteArray &payload);
    void ping();
    /** Ends it; nothing is said of it any more. */
    void close();

signals:
    void opened();
    void binary(const QByteArray &data);
    void text(const QByteArray &data);
    /** The other side answered a ping. */
    void pong();
    void failed(const QString &why);

private slots:
    void connected();
    void readSome();
    void lost();

private:
    enum State { Closed, Connecting, Upgrading, Open };

    void fail(const QString &why);
    /** Takes the frames that came whole. */
    void readFrames();
    void sendFrame(int opcode, const QByteArray &payload);

    QUrl m_url;
    QByteArray m_protocols;
    int m_mostMessage;
    QSslSocket m_socket;
    QByteArray m_nonce;
    QByteArray m_buffer;
    // A message still coming, in frames, and which kind its first said it is.
    QByteArray m_message;
    int m_kind = 0;
    // The newest ping not answered yet, and whether there is one.
    QByteArray m_ping;
    bool m_pinged = false;
    State m_state = Closed;
};

#endif
