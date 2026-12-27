// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package com.oney.WebRTCModule;

import android.content.Context;

// What Erevos needs of react-native-webrtc's own service, which Android wants running while a screen
// is shown (MediaProjectionService): that it starts, that it stops, and the number of its notice, so
// that Erevos puts its own words and its Stop there (ScreenShare.kt). In the library's package, as it
// gives that number to no one outside it.
public final class ErevosScreen {
    private ErevosScreen() {}

    /** The service starts from now on, once the owner says yes to Android's own question. */
    public static void enable() {
        WebRTCModuleOptions.getInstance().enableMediaProjectionService = true;
    }

    /** Stops it: from Android 10 the screen is then shown no more, whatever the app does. */
    public static void stop(Context context) {
        MediaProjectionService.abort(context);
    }

    public static int noticeId() {
        return MediaProjectionService.NOTIFICATION_ID;
    }

    public static String channel() {
        return MediaProjectionNotification.ONGOING_CONFERENCE_CHANNEL_ID;
    }
}
