/*
 * SPDX-FileCopyrightText: 2026 azzinder
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
 */

#ifndef EREVOS_NFCLINK_H
#define EREVOS_NFCLINK_H

#include <QByteArray>
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusObjectPath>
#include <QDBusServiceWatcher>
#include <QDBusVirtualObject>
#include <QElapsedTimer>
#include <QList>
#include <QObject>
#include <QSet>
#include <QString>
#include <QTimer>
#include <QVariantList>

#include <functional>

// Touch phones on Sailfish OS, the other side of Android's NfcTouch.kt (#216, app/lib/nfc-touch.ts):
// this phone and another held back to back give each other what each holds, in one touch. It goes
// through the phone's own NFC service, nfcd, over the system D-Bus (org.sailfishos.nfc.daemon),
// which any app may ask to read a card (Tag and IsoDep, Transmit), and, since nfcd 1.2.0 (Sailfish OS
// 5.0), to answer as one (RegisterLocalHostService).
//
// As on Android neither phone knows which of the two reads, so each takes turns, for a random while
// each time: reading, then as a card. Where the phone cannot be a card it only reads, which is
// enough with an Android phone, as that one takes turns. The reading turns are the longer ones: an
// Android phone's card is what is mostly met. What is said is NfcTouch.kt's, byte for byte:
//   SELECT F0 'EREVOST'      → 01, its length (2 bytes), 9000
//   80 10 off off Lc data    a piece of the reader's, at that offset → 9000
//   80 11 off off Lc data    its last piece → 9000
//   80 20 off off Le         a piece of the card's, from that offset → bytes, 9000
//
// Only while Erevos is in front (setFront), as long as the page asks (give, stop), and for ten
// minutes at most. With Erevos and Erevos+ side by side only the one in front answers. Nothing is
// kept, and nothing that comes is trusted here: it goes to the page, which checks it.
class NfcLink : public QObject
{
    Q_OBJECT

public:
    explicit NfcLink(QObject *parent = nullptr);
    ~NfcLink() override;

    /** "on", "off" (in the phone's settings), or "none": no NFC, or not known yet (look). */
    QString state() const;
    /** Asks the phone's NFC service what there is; looked() follows, within a few seconds even when it is silent. */
    void look();
    /** Holds `text` for the other phone, and starts. False when there is nothing to give, or too much. */
    bool give(const QByteArray &text);
    void stop();
    /** Whether it holds anything: not once it ended, by itself too. */
    bool holds() const { return !m_mine.isEmpty(); }
    void setFront(bool front);
    /** Opens the phone's own NFC settings. */
    static void openSettings();

signals:
    void looked();
    void stateChanged();
    /** What the other phone holds came, whole. */
    void got(const QByteArray &text);
    /** The other phone took what this one holds. */
    void gave();

private slots:
    void adaptersChanged(const QList<QDBusObjectPath> &adapters);
    void enabledChanged(bool enabled);
    void tagsChanged(const QList<QDBusObjectPath> &tags);

private:
    // What nfcd calls when another phone reads this one (org.sailfishos.nfc.LocalHostService).
    class Card : public QDBusVirtualObject
    {
    public:
        explicit Card(NfcLink *link) : QDBusVirtualObject(link), m_link(link) {}
        QString introspect(const QString &path) const override;
        bool handleMessage(const QDBusMessage &message, const QDBusConnection &connection) override;

    private:
        NfcLink *m_link;
    };

    using Then = std::function<void(bool ok, const QVariantList &answer)>;
    void call(const QString &path, const QString &interface, const QString &method, const QVariantList &arguments, const Then &then);
    void daemon(const QString &method, const QVariantList &arguments, const Then &then);

    void take(const QString &adapter);
    void lookedNow();
    void forget();
    void set(const QString &adapter, bool enabled);
    void begin();
    void end();

    void turn(bool reading);
    void turnOver();
    void mode(uint enable, uint disable);

    void next();
    void meet(const QString &tag);
    void met(bool whole);
    void transmit(uchar ins, int at, const QByteArray &data, uint most, const Then &then);
    void put(int at);
    void takeTheirs();

    QDBusMessage answer(const QDBusMessage &asked);

    QDBusConnection m_bus;
    QDBusServiceWatcher m_watcher;
    Card m_card;
    // The NFC service's own name on the bus, and what it said there is.
    QString m_owner;
    QString m_adapter;
    bool m_enabled = false;
    bool m_canCard = false;
    // The number of the last look, and whether one is under way.
    int m_look = 0;
    bool m_looking = false;

    // What this phone holds, empty when nothing is asked; until m_until ends.
    QByteArray m_mine;
    QTimer m_until;
    bool m_front = true;
    // Taking turns now, and the number of this go: what was asked in an earlier one counts no more.
    bool m_active = false;
    int m_go = 0;
    bool m_cards = false;
    bool m_reading = true;
    QTimer m_turn;
    // The mode asked of the NFC service, by its number; 0 for none.
    uint m_mode = 0;

    // Reading: the cards there, those done with, the one being read and the number of that meeting.
    QStringList m_tags;
    QSet<QString> m_done;
    QString m_tag;
    int m_meeting = 0;
    QByteArray m_theirs;
    int m_theirsSize = 0;
    QTimer m_again;

    // As a card: the reader there, whether it chose Erevos's application, and what came so far.
    QString m_host;
    QElapsedTimer m_hostSince;
    bool m_selected = false;
    QByteArray m_incoming;
};

#endif
