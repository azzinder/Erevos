# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# A played NFC service (nfcd.cpp), for app/checks/sailfish-nfc.check.ts: Qt 5, no Sailfish libraries.
TEMPLATE = app
TARGET = played-nfcd
QT = core dbus
CONFIG += console c++11
CONFIG -= app_bundle
SOURCES += nfcd.cpp
