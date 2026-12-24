# SPDX-FileCopyrightText: 2026 azzinder
# SPDX-License-Identifier: AGPL-3.0-or-later
# Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

# Which edition the package is: `erevos`, or `erevos-plus` for Erevos+ (`node set-edition.mjs plus`
# writes it, and names the files after it). Its names in the code are in src/edition.h.
EREVOS_PROGRAM = erevos
EREVOS_SERVICE = app.erevos

equals(EREVOS_PROGRAM, erevos-plus): DEFINES += EREVOS_PLUS
