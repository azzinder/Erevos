/*
 * SPDX-FileCopyrightText: 2026 azzinder
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
 */

#ifndef EREVOS_WATCH_TESTMS_H
#define EREVOS_WATCH_TESTMS_H

#include <QtGlobal>

/**
 * How long to wait, in milliseconds: `usual`, but in the build for a check (EREVOS_WATCH_TEST) what
 * the variable `name` says when it is set, so that a check need not wait as long as a phone does.
 */
inline int testMs(const char *name, int usual)
{
#ifdef EREVOS_WATCH_TEST
    if (qEnvironmentVariableIsSet(name)) return qEnvironmentVariableIntValue(name);
#else
    Q_UNUSED(name)
#endif
    return usual;
}

#endif
