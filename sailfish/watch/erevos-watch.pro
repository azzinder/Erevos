# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# erevos-watch: waits at the relay while Erevos is not in front, or closed (src/main.cpp).
include(../edition.pri)
TEMPLATE = app
TARGET = $${EREVOS_PROGRAM}-watch

QT = core network dbus
CONFIG += console link_pkgconfig c++11
CONFIG -= app_bundle

INCLUDEPATH += ../src

SOURCES += src/main.cpp src/watcher.cpp src/relayline.cpp src/websocket.cpp src/channel.cpp src/alerts.cpp src/awake.cpp
HEADERS += ../src/edition.h src/watcher.h src/relayline.h src/websocket.h src/testms.h src/channel.h src/alerts.h src/awake.h

# With `qmake CONFIG+=watch_test` it builds on any Linux with Qt 5 and OpenSSL, writing what it
# would show and ring instead, for a check against a relay on the computer.
watch_test {
    DEFINES += EREVOS_WATCH_TEST
    PKGCONFIG += libcrypto
} else {
    PKGCONFIG += libcrypto keepalive nemonotifications-qt5 ngf-qt5
}

target.path = /usr/bin

# Started over D-Bus by Erevos (app.erevos.watch; Erevos+'s, app.erevos.plus.watch), as a user service of systemd.
dbus.files = data/$${EREVOS_SERVICE}.watch.service
dbus.path = /usr/share/dbus-1/services
systemd.files = data/$${EREVOS_PROGRAM}-watch.service
systemd.path = /usr/lib/systemd/user
# How the phone shows its notices: a call as a call, messages as messages.
categories.files = data/x-$${EREVOS_PROGRAM}.message.conf data/x-$${EREVOS_PROGRAM}.call.conf
categories.path = /usr/share/lipstick/notificationcategories

INSTALLS += target dbus systemd categories
