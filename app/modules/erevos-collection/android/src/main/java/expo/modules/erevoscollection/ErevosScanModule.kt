// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscollection

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Erevos's own QR scanner (ScanView.kt, components/qr-scan.tsx, #233): its view, with the light by
// the lens as a prop, and what it reads as events. In every edition, Erevos Lite too: a contact is
// paired by a QR code there as well.
class ErevosScanModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ErevosScan")

    View(ScanView::class) {
      Events("onReady", "onFail", "onCode")

      Prop("torch") { view: ScanView, value: Boolean -> view.torch = value }

      OnViewDestroys { view: ScanView -> view.release() }
    }
  }
}
