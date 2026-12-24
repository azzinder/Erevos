// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

#include "relayline.h"

#include "channel.h"
#include "testms.h"
#include "websocket.h"

#include <QUrl>

namespace {

// The most a message from the relay may be: a reply of news for 64 queues is 1089 bytes.
const int MostMessage = 64 * 1024;
// How long it may take to connect, and for the relay to prove its key.
const int OpeningMs = 30 * 1000;

/** Where a relay's queues are read: its address, without a `/` at its end, and `/read`. */
QUrl readPath(const QString &relay)
{
    QUrl url(relay.trimmed());
    QString path = url.path();
    while (path.endsWith(QLatin1Char('/'))) path.chop(1);
    url.setPath(path + QStringLiteral("/read"));
    return url;
}

/** The first message in a channel: the token's length in 2 bytes (none on `/read`), then the request. */
QByteArray withNoToken(const QByteArray &request)
{
    return QByteArray(2, 0) + request;
}

} // namespace

RelayLine::RelayLine(const QString &relay, const QByteArray &key, QObject *parent)
    : QObject(parent)
    , m_key(key)
    // A channel is offered as the app offers it (app/lib/relay.ts CHANNEL_PROTOCOLS).
    , m_socket(new WebSocket(readPath(relay), key.isEmpty() ? QByteArray() : QByteArrayLiteral("erevos, erevos-channel"), MostMessage, this))
{
    connect(m_socket, &WebSocket::opened, this, &RelayLine::opened);
    connect(m_socket, &WebSocket::binary, this, &RelayLine::message);
    connect(m_socket, &WebSocket::failed, this, &RelayLine::fail);
    m_opening.setSingleShot(true);
    m_opening.setInterval(testMs("EREVOS_WATCH_TEST_SILENT", OpeningMs));
    connect(&m_opening, &QTimer::timeout, this, [this]() { fail(QStringLiteral("no answer")); });
}

RelayLine::~RelayLine()
{
    m_socket->disconnect(this);
}

void RelayLine::open()
{
    if (m_state != Closed) return;
    m_state = Connecting;
    m_first = true;
    m_opening.start();
    m_socket->open();
}

void RelayLine::opened()
{
    if (m_key.isEmpty()) {
        m_opening.stop();
        m_state = Ready;
        emit ready();
        return;
    }
    m_channel.reset(new Channel(m_key));
    const QByteArray hello = m_channel->hello();
    if (hello.isEmpty()) {
        fail(QStringLiteral("channel"));
        return;
    }
    m_state = Proving;
    m_socket->sendBinary(hello);
}

void RelayLine::message(const QByteArray &data)
{
    if (m_state == Proving) {
        // Not the relay that holds the key kept for it: someone may be in between. Nothing is asked.
        if (!m_channel->finish(data)) {
            fail(QStringLiteral("not proven"));
            return;
        }
        m_opening.stop();
        m_state = Ready;
        emit ready();
        return;
    }
    if (m_state != Asking) {
        fail(QStringLiteral("unasked"));
        return;
    }
    QByteArray reply = data;
    if (m_channel && !m_channel->open(data, &reply)) {
        fail(QStringLiteral("channel"));
        return;
    }
    m_state = Ready;
    emit answered(reply);
}

bool RelayLine::ask(const QByteArray &request)
{
    if (m_state != Ready) return false;
    QByteArray bytes = request;
    if (m_channel) {
        bytes = m_channel->seal(m_first ? withNoToken(request) : request);
        if (bytes.isEmpty()) {
            fail(QStringLiteral("channel"));
            return false;
        }
    }
    m_first = false;
    m_state = Asking;
    m_socket->sendBinary(bytes);
    return true;
}

void RelayLine::fail(const QString &why)
{
    if (m_state == Closed) return;
    m_state = Closed;
    m_opening.stop();
    m_channel.reset();
    m_socket->close();
    emit failed(why);
}

void RelayLine::close()
{
    m_state = Closed;
    m_opening.stop();
    m_channel.reset();
    m_socket->close();
}
