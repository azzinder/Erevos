// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

#include <QCoreApplication>
#include <QDir>
#include <QSocketNotifier>
#include <QTemporaryDir>
#include <QTextStream>

#include "shellserver.h"
#include "watchlink.h"

#include <unistd.h>

// The shell's server on its own, for check.cjs and app/checks/sailfish-nfc.check.ts: it says its
// address, with the token, and answers until it is stopped. A 0 on its input puts Erevos out of
// sight, a 1 in front again.
int main(int argc, char *argv[])
{
    QCoreApplication app(argc, argv);
    QTemporaryDir data;
    if (!data.isValid()) return 1;
    QDir(data.path()).mkpath(QStringLiteral("web"));
    WatchLink watch;
    ShellServer server(data.path() + QStringLiteral("/web"), data.path() + QStringLiteral("/data"), &watch);
    if (!server.listen(0)) return 1;
    QTextStream out(stdout);
    out << "address " << server.address() << "\n";
    out.flush();
    QSocketNotifier input(0, QSocketNotifier::Read);
    QObject::connect(&input, &QSocketNotifier::activated, &app, [&]() {
        char said = 0;
        if (::read(0, &said, 1) <= 0) input.setEnabled(false);
        else if (said == '0' || said == '1') server.setFront(said == '1');
    });
    return app.exec();
}
