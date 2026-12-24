/*
 * SPDX-FileCopyrightText: 2026 azzinder
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.
 */

#ifndef EREVOS_EDITION_H
#define EREVOS_EDITION_H

// Which edition the package is (docs/editions.md): the plain Erevos, or Erevos+ when it is built
// with EREVOS_PLUS (edition.pri, which set-edition.mjs writes). Each is an app of its own, side by
// side on the same phone: its own name, program, data folder, port, D-Bus names and helper. None of
// these may ever change for an edition, or it would start from an empty folder.
#ifdef EREVOS_PLUS
/** The program's and the package's name; its helper's is this and "-watch". */
#define EREVOS_PROGRAM "erevos-plus"
/** Its name for people, and its folder's in Documents. */
#define EREVOS_APP_NAME "Erevos+"
/** Its name on D-Bus, and its object there; its helper's are these with ".watch" and "/watch". */
#define EREVOS_SERVICE "app.erevos.plus"
#define EREVOS_OBJECT "/app/erevos/plus"
/** Where it serves the page, on 127.0.0.1: the page's address, so its storage in the WebView too. */
#define EREVOS_PORT 47824
#else
#define EREVOS_PROGRAM "erevos"
#define EREVOS_APP_NAME "Erevos"
#define EREVOS_SERVICE "app.erevos"
#define EREVOS_OBJECT "/app/erevos"
#define EREVOS_PORT 47823
#endif

#endif
