// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

#include <QCoreApplication>
#include <QDBusConnection>
#include <QDBusConnectionInterface>
#include <QDBusMessage>
#include <QDBusObjectPath>
#include <QDBusPendingCallWatcher>
#include <QDBusVirtualObject>
#include <QMap>
#include <QSocketNotifier>
#include <QStringList>

#include <cstdio>
#include <unistd.h>

// The phone's NFC service as Erevos sees it on D-Bus, played for app/checks/sailfish-nfc.check.ts:
// what sailfishos/nfcd 1.2 answers for org.sailfishos.nfc.Daemon, Adapter, Tag and IsoDep, and what it
// asks of a LocalHostService, with the antenna left to the check. It takes lines on its input:
//   enabled 1|0        NFC on or off in the settings
//   tag NAME 1|0       a card came near, one that speaks ISO-DEP or not; gone NAME: it left
//   reply HEX          what the card answers to the last command; reply -: it did not
//   host 1|0           a reader came near this phone, or left; read HEX: a command of its
//   silent 1|0         it answers nothing at all
// and says on its output what happens: mode N, service 1|0, acquire, release, card HEX (a command for
// the card), answer HEX (what this phone says to the reader), and "ready" first.
namespace {
const QString Name = QStringLiteral("org.sailfishos.nfc.daemon");
const QString Adapter = QStringLiteral("/nfc0");
const QString Host = QStringLiteral("/nfc0/host0");

void say(const QString &line)
{
    std::fprintf(stdout, "%s\n", qPrintable(line));
    std::fflush(stdout);
}

QVariant paths(const QStringList &all)
{
    QList<QDBusObjectPath> objects;
    for (const QString &one : all) objects << QDBusObjectPath(one);
    return QVariant::fromValue(objects);
}

class Played : public QDBusVirtualObject
{
public:
    explicit Played(int version) : m_version(version) {}

    QString introspect(const QString &) const override { return QString(); }

    bool handleMessage(const QDBusMessage &asked, const QDBusConnection &) override
    {
        if (m_silent) return true;
        const QString interface = asked.interface().section('.', -1);
        const QString method = asked.member();
        const QVariantList given = asked.arguments();
        const auto done = [&asked](const QVariantList &answer = {}) { QDBusConnection::systemBus().send(asked.createReply(answer)); return true; };
        const auto refuse = [&asked](const char *why) { QDBusConnection::systemBus().send(asked.createErrorReply(QStringLiteral("org.sailfishos.nfc.Error.Failed"), QLatin1String(why))); return true; };
        if (interface == QLatin1String("Daemon") && asked.path() == QLatin1String("/")) {
            if (method == QLatin1String("GetAll")) return done({m_version, paths({Adapter})});
            if (method == QLatin1String("RequestMode")) {
                m_requests.insert(++m_last, qMakePair(given[0].toUInt(), given[1].toUInt()));
                modeChanged();
                return done({m_last});
            }
            if (method == QLatin1String("ReleaseMode")) {
                if (!m_requests.remove(given[0].toUInt())) return refuse("Invalid mode request");
                modeChanged();
                return done();
            }
            if (method == QLatin1String("RegisterLocalHostService") && m_version >= 4) {
                if (!m_service.isEmpty()) return refuse("already registered");
                m_client = asked.service();
                m_service = qvariant_cast<QDBusObjectPath>(given[0]).path();
                say(QStringLiteral("service 1"));
                modeChanged();
                return done();
            }
            if (method == QLatin1String("UnregisterLocalHostService") && m_version >= 4) {
                if (m_service.isEmpty()) return refuse("not registered");
                m_service.clear();
                say(QStringLiteral("service 0"));
                modeChanged();
                return done();
            }
        } else if (interface == QLatin1String("Adapter") && asked.path() == Adapter) {
            if (method == QLatin1String("GetAll"))
                return done({4, m_enabled, m_enabled, m_version >= 4 ? 0x0fu : 0x07u, mode(), !m_tags.isEmpty(), paths(m_tags.keys())});
        } else if (m_tags.contains(asked.path())) {
            if (method == QLatin1String("GetAll")) {
                QStringList interfaces{QStringLiteral("org.sailfishos.nfc.Tag")};
                if (m_tags.value(asked.path())) interfaces << QStringLiteral("org.sailfishos.nfc.IsoDep");
                return done({5, true, 1u, 8u, 0u, interfaces, paths({})});
            }
            if (method == QLatin1String("Acquire")) {
                m_held = true;
                say(QStringLiteral("acquire"));
                return done();
            }
            if (method == QLatin1String("Release")) {
                if (!m_held) return refuse("not locked");
                m_held = false;
                say(QStringLiteral("release"));
                return done();
            }
            if (interface == QLatin1String("IsoDep") && method == QLatin1String("Transmit") && m_tags.value(asked.path())) {
                // As nfc_apdu_encode writes it: Lc only with data, Le only when asked for.
                QByteArray apdu;
                for (int i = 0; i < 4; ++i) apdu += char(given[i].toUInt());
                const QByteArray data = given[4].toByteArray();
                if (!data.isEmpty()) apdu += char(data.size()) + data;
                if (given[5].toUInt()) apdu += char(given[5].toUInt());
                m_waiting = asked;
                say(QStringLiteral("card ") + QString::fromLatin1(apdu.toHex()));
                return true;
            }
        }
        return refuse("no such thing");
    }

    void line(const QString &text)
    {
        const QStringList words = text.split(' ');
        const QString what = words[0], value = words.value(1);
        if (what == QLatin1String("silent")) m_silent = value == QLatin1String("1");
        else if (what == QLatin1String("enabled")) {
            m_enabled = value == QLatin1String("1");
            signal(QStringLiteral("EnabledChanged"), m_enabled);
        } else if (what == QLatin1String("tag")) {
            m_tags.insert(Adapter + '/' + value, words.value(2) == QLatin1String("1"));
            signal(QStringLiteral("TagsChanged"), paths(m_tags.keys()));
        } else if (what == QLatin1String("gone")) {
            m_tags.remove(Adapter + '/' + value);
            m_held = false;
            fail();
            signal(QStringLiteral("TagsChanged"), paths(m_tags.keys()));
        } else if (what == QLatin1String("reply")) {
            if (value == QLatin1String("-")) {
                fail();
                return;
            }
            const QByteArray said = QByteArray::fromHex(value.toLatin1());
            const int n = said.size() - 2;
            QDBusConnection::systemBus().send(m_waiting.createReply({said.left(n), QVariant::fromValue(uchar(said[n])), QVariant::fromValue(uchar(said[n + 1]))}));
            m_waiting = QDBusMessage();
        } else if (what == QLatin1String("host")) {
            ask(value == QLatin1String("1") ? QStringLiteral("Start") : QStringLiteral("Stop"), {QVariant::fromValue(QDBusObjectPath(Host))});
        } else if (what == QLatin1String("read")) {
            read(QByteArray::fromHex(value.toLatin1()));
        }
    }

private:
    uint mode() const
    {
        // A card's service asks for card emulation by itself, before what anyone asks for.
        uint now = 0x02 | (m_service.isEmpty() ? 0 : 0x08);
        for (const auto &request : m_requests) now = (now & ~request.second) | request.first;
        return now;
    }

    void modeChanged()
    {
        if (mode() == m_mode) return;
        m_mode = mode();
        say(QStringLiteral("mode %1").arg(m_mode));
    }

    void signal(const QString &name, const QVariant &value)
    {
        QDBusMessage message = QDBusMessage::createSignal(Adapter, QStringLiteral("org.sailfishos.nfc.Adapter"), name);
        message << value;
        QDBusConnection::systemBus().send(message);
    }

    void fail()
    {
        if (m_waiting.type() == QDBusMessage::MethodCallMessage) QDBusConnection::systemBus().send(m_waiting.createErrorReply(QStringLiteral("org.sailfishos.nfc.Error.Failed"), QStringLiteral("APDU command failed")));
        m_waiting = QDBusMessage();
    }

    QDBusPendingCallWatcher *ask(const QString &method, const QVariantList &arguments)
    {
        QDBusMessage message = QDBusMessage::createMethodCall(m_client, m_service.isEmpty() ? QStringLiteral("/none") : m_service, QStringLiteral("org.sailfishos.nfc.LocalHostService"), method);
        message.setArguments(arguments);
        return new QDBusPendingCallWatcher(QDBusConnection::systemBus().asyncCall(message), this);
    }

    void read(const QByteArray &apdu)
    {
        if (m_service.isEmpty()) {
            say(QStringLiteral("answer 6a82"));
            return;
        }
        QByteArray data;
        uint most = 0;
        if (apdu.size() == 5) {
            most = uchar(apdu[4]) ? uchar(apdu[4]) : 256;
        } else if (apdu.size() > 5) {
            data = apdu.mid(5, uchar(apdu[4]));
            if (apdu.size() > 5 + data.size()) most = uchar(apdu[5 + data.size()]);
        }
        QVariantList arguments{QVariant::fromValue(QDBusObjectPath(Host))};
        for (int i = 0; i < 4; ++i) arguments << QVariant::fromValue(uchar(apdu[i]));
        arguments << data << most;
        auto *waiting = ask(QStringLiteral("Process"), arguments);
        connect(waiting, &QDBusPendingCallWatcher::finished, this, [this](QDBusPendingCallWatcher *answer) {
            answer->deleteLater();
            const QVariantList said = answer->reply().arguments();
            if (answer->isError() || said.size() < 4) {
                // Refused: no other card of the phone has it either.
                say(QStringLiteral("answer 6a82"));
                return;
            }
            QByteArray all = said[0].toByteArray();
            all += char(said[1].toUInt());
            all += char(said[2].toUInt());
            say(QStringLiteral("answer ") + QString::fromLatin1(all.toHex()));
            if (said[3].toUInt()) ask(QStringLiteral("ResponseStatus"), {said[3], true});
        });
    }

    int m_version;
    bool m_silent = false;
    bool m_enabled = true;
    bool m_held = false;
    uint m_last = 0;
    uint m_mode = 0x02;
    QMap<uint, QPair<uint, uint>> m_requests;
    QMap<QString, bool> m_tags;
    QString m_client;
    QString m_service;
    QDBusMessage m_waiting;
};
}

int main(int argc, char *argv[])
{
    QCoreApplication app(argc, argv);
    qRegisterMetaType<QList<QDBusObjectPath>>();
    // The version of its interface: 4 since nfcd 1.2.0, the first where a phone can be a card.
    Played played(argc > 1 ? QByteArray(argv[1]).toInt() : 6);
    QDBusConnection bus = QDBusConnection::systemBus();
    if (!bus.registerVirtualObject(QStringLiteral("/"), &played, QDBusConnection::SubPath) || !bus.registerService(Name)) return 1;
    QSocketNotifier input(0, QSocketNotifier::Read);
    QByteArray heard;
    QObject::connect(&input, &QSocketNotifier::activated, &app, [&]() {
        char bytes[4096];
        const ssize_t n = ::read(0, bytes, sizeof bytes);
        if (n <= 0) {
            app.quit();
            return;
        }
        heard.append(bytes, int(n));
        for (int end; (end = heard.indexOf('\n')) >= 0; heard.remove(0, end + 1)) played.line(QString::fromLatin1(heard.left(end)));
    });
    say(QStringLiteral("ready"));
    return app.exec();
}
