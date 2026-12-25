// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

#include "nfclink.h"

#include "edition.h"

#include <QDBusArgument>
#include <QDBusPendingCall>
#include <QDBusPendingCallWatcher>
#include <QFile>

namespace {
const QString Service = QStringLiteral("org.sailfishos.nfc.daemon");
const QString DaemonInterface = QStringLiteral("org.sailfishos.nfc.Daemon");
const QString AdapterInterface = QStringLiteral("org.sailfishos.nfc.Adapter");
const QString TagInterface = QStringLiteral("org.sailfishos.nfc.Tag");
const QString IsoDepInterface = QStringLiteral("org.sailfishos.nfc.IsoDep");
const QString CardInterface = QStringLiteral("org.sailfishos.nfc.LocalHostService");
const QString CardPath = QStringLiteral(EREVOS_OBJECT "/nfc");

// As NfcTouch.kt: ten minutes, at most this many bytes, in pieces of this many.
const int LastsMs = 10 * 60 * 1000;
const int Most = 4096;
const int Piece = 200;
const QByteArray Aid = QByteArray::fromHex("f0455245564f5354");
const uchar Select = 0xa4;
const uchar Put = 0x10;
const uchar PutLast = 0x11;
const uchar Get = 0x20;

// The NFC service's modes, and the first version of its interface with phones as cards (nfcd 1.2.0).
const uint Reader = 0x02;
const uint Emulation = 0x08;
const uint Every = 0x0f;
const int CardsSince = 4;

// How long the NFC service has for each answer: it answers at once, and a card in less than this.
const int AnswerMs = 3000;
// A card that did not answer as Erevos's is tried again after this, while it stays there: the other
// phone may not show Touch phones yet.
const int AgainMs = 400;
// A turn does not end while the other phone reads this one, unless that takes longer than this.
const int HostMs = 5000;
// The number the NFC service says back once the last piece of what this phone gives was taken.
const uint LastPiece = 1;

int random(int from, int to)
{
    QFile source(QStringLiteral("/dev/urandom"));
    quint32 number = 0;
    if (source.open(QIODevice::ReadOnly | QIODevice::Unbuffered)) source.read(reinterpret_cast<char *>(&number), sizeof number);
    return from + int(number % quint32(to - from));
}

QStringList paths(const QList<QDBusObjectPath> &objects)
{
    QStringList all;
    for (const QDBusObjectPath &object : objects) all << object.path();
    return all;
}

QVariant byte(int value)
{
    return QVariant::fromValue(uchar(value));
}
}

NfcLink::NfcLink(QObject *parent)
    : QObject(parent)
    , m_bus(QDBusConnection::systemBus())
    , m_watcher(Service, m_bus, QDBusServiceWatcher::WatchForOwnerChange)
    , m_card(this)
{
    qRegisterMetaType<QList<QDBusObjectPath>>();
    m_until.setSingleShot(true);
    m_turn.setSingleShot(true);
    m_again.setSingleShot(true);
    connect(&m_until, &QTimer::timeout, this, &NfcLink::stop);
    connect(&m_turn, &QTimer::timeout, this, &NfcLink::turnOver);
    connect(&m_again, &QTimer::timeout, this, &NfcLink::next);
    // The NFC service ended, or started again: all it knew of Erevos is gone, and it is asked anew.
    connect(&m_watcher, &QDBusServiceWatcher::serviceOwnerChanged, this, [this](const QString &, const QString &, const QString &owner) {
        forget();
        if (!owner.isEmpty()) look();
    });
    m_bus.connect(Service, QStringLiteral("/"), DaemonInterface, QStringLiteral("AdaptersChanged"), this,
                  SLOT(adaptersChanged(QList<QDBusObjectPath>)));
    m_bus.registerVirtualObject(CardPath, &m_card);
    look();
}

NfcLink::~NfcLink()
{
    stop();
    m_bus.unregisterObject(CardPath);
}

QString NfcLink::state() const
{
    if (m_adapter.isEmpty()) return QStringLiteral("none");
    return m_enabled ? QStringLiteral("on") : QStringLiteral("off");
}

void NfcLink::openSettings()
{
    QDBusMessage show = QDBusMessage::createMethodCall(QStringLiteral("com.jolla.settings"), QStringLiteral("/com/jolla/settings/ui"),
                                                       QStringLiteral("com.jolla.settings.ui"), QStringLiteral("showPage"));
    show << QStringLiteral("system_settings/connectivity/nfc");
    QDBusConnection::sessionBus().asyncCall(show);
}

// ---- The NFC service.

void NfcLink::call(const QString &path, const QString &interface, const QString &method, const QVariantList &arguments, const Then &then)
{
    QDBusMessage message = QDBusMessage::createMethodCall(Service, path, interface, method);
    message.setArguments(arguments);
    auto *waiting = new QDBusPendingCallWatcher(m_bus.asyncCall(message, AnswerMs), this);
    connect(waiting, &QDBusPendingCallWatcher::finished, this, [then](QDBusPendingCallWatcher *answer) {
        answer->deleteLater();
        if (then) then(!answer->isError(), answer->reply().arguments());
    });
}

void NfcLink::daemon(const QString &method, const QVariantList &arguments, const Then &then)
{
    call(QStringLiteral("/"), DaemonInterface, method, arguments, then);
}

void NfcLink::look()
{
    if (m_looking) return;
    m_looking = true;
    const int look = ++m_look;
    // Its own name first: only it may speak for a reader (answer).
    QDBusMessage who = QDBusMessage::createMethodCall(QStringLiteral("org.freedesktop.DBus"), QStringLiteral("/org/freedesktop/DBus"),
                                                      QStringLiteral("org.freedesktop.DBus"), QStringLiteral("GetNameOwner"));
    who << Service;
    auto *waiting = new QDBusPendingCallWatcher(m_bus.asyncCall(who, AnswerMs), this);
    connect(waiting, &QDBusPendingCallWatcher::finished, this, [this, look](QDBusPendingCallWatcher *answer) {
        answer->deleteLater();
        if (look != m_look) return;
        const QVariantList said = answer->reply().arguments();
        if (answer->isError() || said.isEmpty()) {
            lookedNow();
            return;
        }
        m_owner = said[0].toString();
        daemon(QStringLiteral("GetAll"), {}, [this, look](bool ok, const QVariantList &all) {
            if (look != m_look) return;
            const QStringList adapters = ok && all.size() >= 2 ? paths(qdbus_cast<QList<QDBusObjectPath>>(all[1])) : QStringList();
            m_canCard = ok && !all.isEmpty() && all[0].toInt() >= CardsSince;
            if (adapters.isEmpty()) {
                set(QString(), false);
                lookedNow();
            } else {
                take(adapters.first());
            }
        });
    });
}

/** Asks the adapter `path` how it is, and hears of what changes in it. */
void NfcLink::take(const QString &path)
{
    const int look = m_look;
    // Once each, however often it is looked at.
    m_bus.disconnect(Service, path, AdapterInterface, QStringLiteral("EnabledChanged"), this, SLOT(enabledChanged(bool)));
    m_bus.disconnect(Service, path, AdapterInterface, QStringLiteral("TagsChanged"), this, SLOT(tagsChanged(QList<QDBusObjectPath>)));
    m_bus.connect(Service, path, AdapterInterface, QStringLiteral("EnabledChanged"), this, SLOT(enabledChanged(bool)));
    m_bus.connect(Service, path, AdapterInterface, QStringLiteral("TagsChanged"), this, SLOT(tagsChanged(QList<QDBusObjectPath>)));
    call(path, AdapterInterface, QStringLiteral("GetAll"), {}, [this, look, path](bool ok, const QVariantList &all) {
        if (look != m_look) return;
        if (ok && all.size() >= 7) {
            if (!(all[3].toUInt() & Emulation)) m_canCard = false;
            m_tags = paths(qdbus_cast<QList<QDBusObjectPath>>(all[6]));
            set(path, all[1].toBool());
        } else {
            set(QString(), false);
        }
        lookedNow();
    });
}

void NfcLink::lookedNow()
{
    m_looking = false;
    emit looked();
}

/** The adapter there is, and whether it is on: taking turns starts or ends with it. */
void NfcLink::set(const QString &adapter, bool enabled)
{
    const QString before = state();
    if (!m_adapter.isEmpty() && adapter != m_adapter) {
        m_bus.disconnect(Service, m_adapter, AdapterInterface, QStringLiteral("EnabledChanged"), this, SLOT(enabledChanged(bool)));
        m_bus.disconnect(Service, m_adapter, AdapterInterface, QStringLiteral("TagsChanged"), this, SLOT(tagsChanged(QList<QDBusObjectPath>)));
        end();
    }
    m_adapter = adapter;
    m_enabled = enabled;
    if (state() == QLatin1String("on")) begin();
    else end();
    if (state() != before) emit stateChanged();
}

/** The NFC service is gone, with what it was asked. */
void NfcLink::forget()
{
    ++m_look;
    m_looking = false;
    m_owner.clear();
    m_tags.clear();
    set(QString(), false);
    emit looked();
}

void NfcLink::adaptersChanged(const QList<QDBusObjectPath> &adapters)
{
    if (!m_adapter.isEmpty() && paths(adapters).contains(m_adapter)) return;
    // A look under way may have been answered before this one came: asked anew.
    ++m_look;
    m_looking = false;
    m_tags.clear();
    set(QString(), false);
    look();
}

void NfcLink::enabledChanged(bool enabled)
{
    if (!m_adapter.isEmpty()) set(m_adapter, enabled);
}

// ---- Starting and ending.

bool NfcLink::give(const QByteArray &text)
{
    stop();
    if (text.isEmpty() || text.size() > Most) return false;
    m_mine = text;
    m_until.start(LastsMs);
    begin();
    return true;
}

void NfcLink::stop()
{
    m_until.stop();
    m_mine.clear();
    end();
}

void NfcLink::setFront(bool front)
{
    m_front = front;
    if (front) begin();
    else end();
}

void NfcLink::begin()
{
    if (m_active || m_mine.isEmpty() || !m_front || state() != QLatin1String("on")) return;
    m_active = true;
    const int go = ++m_go;
    m_cards = false;
    m_done.clear();
    if (m_canCard) {
        daemon(QStringLiteral("RegisterLocalHostService"), {QVariant::fromValue(QDBusObjectPath(CardPath)), QStringLiteral(EREVOS_APP_NAME)},
               [this, go](bool ok, const QVariantList &) {
                   if (go != m_go || !m_active || !ok) return;
                   // Reading since the start: its turn ends from now on.
                   m_cards = true;
                   m_turn.start(random(900, 1600));
               });
    }
    turn(true);
    next();
}

void NfcLink::end()
{
    if (!m_active) return;
    m_active = false;
    ++m_go;
    m_turn.stop();
    m_again.stop();
    if (!m_tag.isEmpty()) {
        ++m_meeting;
        call(m_tag, TagInterface, QStringLiteral("Release"), {}, nullptr);
        m_tag.clear();
    }
    m_theirs.clear();
    m_host.clear();
    m_selected = false;
    m_incoming.clear();
    // Taken in order: one asked for just before is there by then, or was refused.
    if (m_canCard) daemon(QStringLiteral("UnregisterLocalHostService"), {QVariant::fromValue(QDBusObjectPath(CardPath))}, nullptr);
    if (m_mode) daemon(QStringLiteral("ReleaseMode"), {m_mode}, nullptr);
    m_mode = 0;
}

// ---- Turns.

void NfcLink::turn(bool reading)
{
    m_reading = reading;
    if (reading) mode(Reader, Every & ~Reader);
    else mode(Emulation, Every & ~Emulation);
    if (m_cards) m_turn.start(reading ? random(900, 1600) : random(450, 1000));
}

void NfcLink::turnOver()
{
    // Not while a meeting is under way: it ends first.
    if (!m_tag.isEmpty() || (!m_host.isEmpty() && !m_hostSince.hasExpired(HostMs))) {
        m_turn.start(200);
        return;
    }
    m_host.clear();
    turn(!m_reading);
}

/** Asks the NFC service for the modes in `enable` and none of those in `disable`, instead of what was asked before. */
void NfcLink::mode(uint enable, uint disable)
{
    const int go = m_go;
    daemon(QStringLiteral("RequestMode"), {enable, disable}, [this, go](bool ok, const QVariantList &said) {
        if (!ok || said.isEmpty()) return;
        const uint asked = said[0].toUInt();
        // Ended meanwhile: the phone goes back to its own ways.
        const uint old = go == m_go ? m_mode : asked;
        if (go == m_go) m_mode = asked;
        if (old) daemon(QStringLiteral("ReleaseMode"), {old}, nullptr);
    });
}

// ---- Reading the other phone.

void NfcLink::tagsChanged(const QList<QDBusObjectPath> &tags)
{
    m_tags = paths(tags);
    for (const QString &done : m_done.values()) {
        if (!m_tags.contains(done)) m_done.remove(done);
    }
    // Moved apart in the middle: nothing of it counts, and the next touch starts from the beginning.
    if (!m_tag.isEmpty() && !m_tags.contains(m_tag)) {
        ++m_meeting;
        m_tag.clear();
    }
    next();
}

void NfcLink::next()
{
    if (!m_active || !m_tag.isEmpty()) return;
    for (const QString &tag : m_tags) {
        if (m_done.contains(tag)) continue;
        meet(tag);
        return;
    }
}

/** Puts what this phone holds into the card `tag`, then takes what it holds. */
void NfcLink::meet(const QString &tag)
{
    m_again.stop();
    m_tag = tag;
    m_theirs.clear();
    const int meeting = ++m_meeting;
    call(tag, TagInterface, QStringLiteral("GetAll"), {}, [this, meeting, tag](bool ok, const QVariantList &all) {
        if (meeting != m_meeting) return;
        if (!ok || all.size() < 6) {
            met(false);
            return;
        }
        if (!all[5].toStringList().contains(IsoDepInterface)) {
            // Another kind of card: a ticket, a sticker.
            m_done.insert(tag);
            m_tag.clear();
            next();
            return;
        }
        // Its own while it lasts, so nothing else on the phone speaks to it in between.
        call(tag, TagInterface, QStringLiteral("Acquire"), {true}, [this, meeting](bool held, const QVariantList &) {
            if (meeting != m_meeting) return;
            if (!held) {
                met(false);
                return;
            }
            transmit(Select, 0, Aid, 0, [this](bool answered, const QVariantList &hello) {
                const QByteArray said = answered ? hello[0].toByteArray() : QByteArray();
                m_theirsSize = said.size() == 3 && said[0] == 1 ? (uchar(said[1]) << 8) | uchar(said[2]) : 0;
                if (m_theirsSize == 0 || m_theirsSize > Most) met(false);
                else put(0);
            });
        });
    });
}

/** Ends the meeting; not `whole`, it is tried again while the card stays. */
void NfcLink::met(bool whole)
{
    ++m_meeting;
    call(m_tag, TagInterface, QStringLiteral("Release"), {}, nullptr);
    if (whole) m_done.insert(m_tag);
    m_tag.clear();
    m_theirs.clear();
    m_again.start(whole ? 0 : AgainMs);
}

/** Sends a command to the card being read: `then` with ok only when it answered 9000, and not at all once the meeting ended. */
void NfcLink::transmit(uchar ins, int at, const QByteArray &data, uint most, const Then &then)
{
    const int meeting = m_meeting;
    const bool select = ins == Select;
    const QVariantList command = {byte(select ? 0x00 : 0x80), byte(ins), byte(select ? 0x04 : at >> 8), byte(select ? 0x00 : at & 0xff), data, most};
    call(m_tag, IsoDepInterface, QStringLiteral("Transmit"), command, [this, meeting, then](bool ok, const QVariantList &answer) {
        if (meeting != m_meeting) return;
        then(ok && answer.size() >= 3 && answer[1].toUInt() == 0x90 && answer[2].toUInt() == 0x00, answer);
    });
}

void NfcLink::put(int at)
{
    const QByteArray piece = m_mine.mid(at, Piece);
    const int end = at + piece.size();
    const bool last = end == m_mine.size();
    transmit(last ? PutLast : Put, at, piece, 0, [this, end, last](bool ok, const QVariantList &) {
        if (!ok) {
            met(false);
        } else if (!last) {
            put(end);
        } else {
            const int meeting = m_meeting;
            emit gave();
            if (meeting == m_meeting) takeTheirs();
        }
    });
}

void NfcLink::takeTheirs()
{
    transmit(Get, m_theirs.size(), QByteArray(), Piece, [this](bool ok, const QVariantList &answer) {
        const QByteArray piece = ok ? answer[0].toByteArray() : QByteArray();
        if (piece.isEmpty() || m_theirs.size() + piece.size() > m_theirsSize) {
            met(false);
            return;
        }
        m_theirs += piece;
        if (m_theirs.size() < m_theirsSize) {
            takeTheirs();
            return;
        }
        const QByteArray whole = m_theirs;
        met(true);
        emit got(whole);
    });
}

// ---- Being read, as a card.

QString NfcLink::Card::introspect(const QString &) const
{
    return QString();
}

bool NfcLink::Card::handleMessage(const QDBusMessage &message, const QDBusConnection &connection)
{
    if (message.type() != QDBusMessage::MethodCallMessage || (!message.interface().isEmpty() && message.interface() != CardInterface)) return false;
    // Any program of the phone could call: only the NFC service speaks for a phone that reads this one.
    const QDBusMessage reply = m_link->m_owner.isEmpty() || message.service() != m_link->m_owner
        ? message.createErrorReply(QDBusError::AccessDenied, QStringLiteral("Only the NFC service may call this."))
        : m_link->answer(message);
    if (message.isReplyRequired()) connection.send(reply);
    return true;
}

QDBusMessage NfcLink::answer(const QDBusMessage &asked)
{
    const QString method = asked.member();
    const QVariantList given = asked.arguments();
    if (method == QLatin1String("GetInterfaceVersion")) return asked.createReply(1);
    if (method == QLatin1String("Start") || method == QLatin1String("Restart")) {
        m_host = m_active && !given.isEmpty() ? qvariant_cast<QDBusObjectPath>(given[0]).path() : QString();
        m_hostSince.start();
        m_selected = false;
        m_incoming.clear();
        return asked.createReply();
    }
    if (method == QLatin1String("Stop")) {
        m_host.clear();
        m_selected = false;
        m_incoming.clear();
        return asked.createReply();
    }
    if (method == QLatin1String("ResponseStatus")) {
        if (m_active && given.size() >= 2 && given[0].toUInt() == LastPiece && given[1].toBool()) emit gave();
        return asked.createReply();
    }
    if (method != QLatin1String("Process") || given.size() < 7) return asked.createErrorReply(QDBusError::UnknownMethod, method);

    const uint cla = given[1].toUInt();
    const uint ins = given[2].toUInt();
    const int at = int((given[3].toUInt() << 8) | given[4].toUInt());
    const QByteArray data = given[5].toByteArray();
    const uint most = given[6].toUInt();
    const auto say = [&asked](const QByteArray &body, int status, uint number = 0) {
        return asked.createReply({body, byte(status >> 8), byte(status & 0xff), number});
    };
    const bool select = cla == 0x00 && ins == Select && at == 0x0400;
    if (select) {
        m_selected = m_active && data == Aid;
        m_incoming.clear();
        if (m_selected) {
            QByteArray hello(1, 1);
            hello += char(m_mine.size() >> 8);
            hello += char(m_mine.size() & 0xff);
            return say(hello, 0x9000);
        }
    }
    // Not for Erevos: the NFC service goes on to the phone's other cards.
    if (!m_selected || !m_active) return asked.createErrorReply(QDBusError::NotSupported, QStringLiteral("Not Erevos's application."));
    if (cla == 0x80 && (ins == Put || ins == PutLast)) {
        if (at != m_incoming.size() || at + data.size() > Most) return say(QByteArray(), 0x6700);
        m_incoming += data;
        if (ins == PutLast) {
            const QByteArray whole = m_incoming;
            m_incoming.clear();
            // Once the reader has its answer: what hears of it may end all this.
            QTimer::singleShot(0, this, [this, whole]() { emit got(whole); });
        }
        return say(QByteArray(), 0x9000);
    }
    if (cla == 0x80 && ins == Get) {
        if (at > m_mine.size()) return say(QByteArray(), 0x6700);
        const QByteArray piece = m_mine.mid(at, most == 0 ? 256 : int(qMin(most, 256u)));
        return say(piece, 0x9000, at + piece.size() == m_mine.size() ? LastPiece : 0);
    }
    return say(QByteArray(), 0x6d00);
}
