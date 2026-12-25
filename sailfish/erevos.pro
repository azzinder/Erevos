# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# Erevos for Sailfish OS, or Erevos+ (edition.pri): see README.md.
include(edition.pri)
TARGET = $${EREVOS_PROGRAM}

CONFIG += sailfishapp
QT += network dbus

SOURCES += src/main.cpp src/shellserver.cpp src/watchlink.cpp src/lanlink.cpp src/nfclink.cpp
HEADERS += src/edition.h src/shellserver.h src/watchlink.h src/lanlink.h src/nfclink.h

DISTFILES += qml/$${TARGET}.qml qml/cover/CoverPage.qml rpm/$${TARGET}.spec $${TARGET}.desktop data/$${EREVOS_SERVICE}.service

# The web build, made by build-web.sh into web/.
web.files = web
web.path = /usr/share/$${TARGET}
INSTALLS += web

# Its name on D-Bus: a tap on a notice of its helper (watch/) starts it when it is not running.
dbus.files = data/$${EREVOS_SERVICE}.service
dbus.path = /usr/share/dbus-1/services
INSTALLS += dbus

SAILFISHAPP_ICONS = 86x86 108x108 128x128 172x172
