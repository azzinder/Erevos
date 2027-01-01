/*
 * SPDX-FileCopyrightText: 2026 azzinder
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
 */

#ifndef EREVOS_SHELLSERVER_H
#define EREVOS_SHELLSERVER_H

#include <QByteArray>
#include <QDir>
#include <QHash>
#include <QList>
#include <QNetworkAccessManager>
#include <QPointer>
#include <QObject>
#include <QString>
#include <QTcpServer>

class LanLink;
class NfcLink;
class QTcpSocket;
class QTimer;
class QUrlQuery;
class WatchLink;

// Erevos on Sailfish OS is the app's web build in Sailfish WebView (qml/erevos.qml). This serves it
// on 127.0.0.1 only, and answers the same paths the desktop app's shell answers (desktop/main.js,
// app/lib/shell.ts), only with the token it put in the page's address:
//   /__secret?key=…   small values (the app's keystore), in the app's own folder, readable by the
//                     owner only
//   /__file?name=…    the app's sealed files; /__files?prefix=… lists them
//   /__folder         the folder for backups: Documents/Erevos
//   /__backup?…       writes a backup's file there, its own or a part's, keeping the newest
//                     backups with their parts
//   /__save?name=…    saves a photo or file from a chat in Downloads; with &pieces=1 (a file of
//                     the Collection, up to some GB) gives an id to write it by, a piece at a time:
//   /__saving?id=&at= PUT adds a piece (16 MB at most) at `at`, where the file has got to; POST
//                     ?done=1 moves it to Downloads, under a name free then, and gives its path;
//                     DELETE drops it. Until done it is in the app's own folder (saving/), deleted
//                     when Erevos closes or starts, and with the panic button
//   /__latest         the latest release's version.json (app/lib/updates.ts), asked for here:
//                     GitHub's downloads do not answer a page's own requests; ?channel= asks for
//                     one of Erevos+'s channels, in Erevos+ only
//   /__watch          the open space's queues, for erevos-watch to wait on while Erevos is not in
//                     front, or closed (app/lib/shell-watch.ts, watchlink.h); DELETE: no more
//   /__lan            Erevos on the same Wi-Fi (lanlink.h), as on a computer: PUT ?on=1 or 0
//                     starts or stops it, POST ?link=… sends the body on a link, GET ?after=…
//                     gives what happened since, waiting a while for something (app/lib/radio.ts)
//   /__nfc            Touch phones, by NFC (nfclink.h, app/lib/nfc-shell.ts): GET says whether the
//                     phone has it, and it is on; PUT holds the body for the other phone and
//                     starts, DELETE ends; GET ?after=… gives what happened since, waiting a while
//                     for something, and answers held: false at once when it ended by itself, so
//                     that the page starts again; POST ?settings=1 opens the phone's own NFC settings
//   /__wipe           the panic button (app/lib/panic.ts): POST deletes everything the app keeps
//                     (its folder, with the WebView's own, and its cache), with ?backups=1 the
//                     backups in Documents/Erevos too, with their parts, stops the helper, and
//                     closes Erevos
//   /__open?url=…     PUT: a link that leaves Erevos, opened by the system (the browser for a web
//                     page), as Sailfish WebView opens no window of its own
// A write that finds the disk full answers 507, which the page says as such (app/lib/shell.ts).
// Any app on the phone can reach 127.0.0.1: a request for a shell path without the token, or with
// a body for anything else, is refused before its body is read; at most 32 connections may still be
// sending their request's head, and each has 30 seconds for it, and as long between parts of a body.
class ShellServer : public QObject
{
    Q_OBJECT
    Q_PROPERTY(QString address READ address CONSTANT)

public:
    ShellServer(const QString &webRoot, const QString &dataRoot, WatchLink *watch, QObject *parent = nullptr);
    ~ShellServer() override;

    bool listen(quint16 port);
    /** The address the WebView opens, with the token. */
    QString address() const;
    /** Whether Erevos is in front: away, no phone is touched. */
    void setFront(bool front);

private slots:
    void accept();
    void read();

private:
    struct Request {
        QByteArray method;
        QByteArray path;
        QByteArray query;
        QHash<QByteArray, QByteArray> headers;
        QByteArray body;
    };

    void handle(QTcpSocket *socket, const Request &request);
    /** The request on `socket` is all there, or refused: nothing more is read from it. */
    void taken(QTcpSocket *socket);
    void shell(QTcpSocket *socket, const Request &request, const QUrlQuery &query);
    void serveFile(QTcpSocket *socket, const QByteArray &path);
    void secret(QTcpSocket *socket, const Request &request, const QString &key);
    void file(QTcpSocket *socket, const Request &request, const QString &name);
    void files(QTcpSocket *socket, const QString &prefix);
    void backup(QTcpSocket *socket, const Request &request, const QUrlQuery &query);
    void save(QTcpSocket *socket, const Request &request, const QString &name, bool pieces);
    void saving(QTcpSocket *socket, const Request &request, const QUrlQuery &query);
    void dropSaving();
    void latest(QTcpSocket *socket, const QUrlQuery &query);
    void watch(QTcpSocket *socket, const Request &request);
    void lan(QTcpSocket *socket, const Request &request, const QUrlQuery &query);
    void nfc(QTcpSocket *socket, const Request &request, const QUrlQuery &query);
    void wipe(QTcpSocket *socket, const Request &request, const QUrlQuery &query);
    void openOutside(QTcpSocket *socket, const Request &request, const QString &address);
    void lanEvent(const QByteArray &kind, const QString &link, const QByteArray &text = QByteArray());
    void lanAnswer(QTcpSocket *socket, qint64 after);
    void nfcEvent(const QByteArray &kind, const QByteArray &text = QByteArray());
    void nfcAnswer(QTcpSocket *socket, qint64 after);
    void nfcAnswerWaiting(QTcpSocket *socket, qint64 after);
    void nfcAnswerAll();
    void nfcWait(QTcpSocket *socket, qint64 after);

    static void respond(QTcpSocket *socket, int status, const QByteArray &body = QByteArray(),
                        const QByteArray &type = QByteArray(), const QList<QPair<QByteArray, QByteArray>> &extra = {});

    WatchLink *m_watch;
    QTcpServer m_server;
    QNetworkAccessManager m_net;
    QDir m_web;
    QDir m_data;
    QByteArray m_token;
    QHash<QTcpSocket *, QByteArray> m_buffers;
    // Connections still sending their request's head, oldest first.
    QList<QTcpSocket *> m_arriving;

    // Files being saved a piece at a time (/__saving), by their id: the name asked for, the part
    // file in saving/, and how much of it is written.
    struct Saving {
        QString name;
        QString part;
        qint64 size;
    };
    QHash<QString, Saving> m_saving;

    // The same Wi-Fi: the link while it is on, what happened on it lately, numbered, and the pages
    // waiting to hear of it.
    struct LanEvent {
        qint64 seq;
        QByteArray kind;
        QString link;
        QByteArray text;
    };
    struct LanWait {
        QPointer<QTcpSocket> socket;
        qint64 after;
        QTimer *timer;
    };
    LanLink *m_lan = nullptr;
    qint64 m_lanSeq = 0;
    QList<LanEvent> m_lanEvents;
    QList<LanWait> m_lanWaiting;

    // Touch phones: what happened since the page asked for it, numbered as the same Wi-Fi's; the
    // pages waiting to hear of it, and those that asked only whether there is NFC, before that is
    // known (after < 0); and the time since a page last asked, as one that is gone asks no more.
    // What a page heard is let go of as it asks for what came after.
    struct NfcEvent {
        qint64 seq;
        QByteArray kind;
        QByteArray text;
    };
    NfcLink *m_nfc;
    qint64 m_nfcSeq = 0;
    QList<NfcEvent> m_nfcEvents;
    QList<LanWait> m_nfcWaiting;
    QTimer *m_nfcUnheard;
};

#endif
