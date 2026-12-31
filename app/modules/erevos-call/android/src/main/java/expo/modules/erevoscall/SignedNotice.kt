// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscall

import android.app.KeyguardManager
import android.app.Notification
import android.app.PendingIntent
import android.app.RemoteInput
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.service.notification.StatusBarNotification

// Reply on the notice of a chat the owner gave a sign (lib/notice-reply.ts): what is typed goes to
// the app, which sends it. With no app left to take it, or with the phone locked, the notice says
// that it was not sent: the words are kept nowhere.
class SignedNotice : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val id = intent?.getStringExtra(ID)?.takeIf { it.isNotEmpty() } ?: return
    val text = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(TEXT)?.toString()?.trim().orEmpty()
    // Android 12 asks for the lock itself (setAuthenticationRequired); before it, looked at here.
    val locked = (context.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager)?.isDeviceLocked == true
    val take = tell
    if (text.isEmpty() || locked || take == null) Notices.signedDone(context, id, false) else take(id, text)
  }

  companion object {
    private const val ID = "id"
    private const val TEXT = "text"
    // Every chat's own notice is tagged with this and its id.
    private const val TAG = "signed-"

    // How the app is given an answer, while its call module lives (ErevosCallModule).
    @Volatile var tell: ((String, String) -> Unit)? = null

    fun tag(id: String) = "$TAG$id"

    fun isOne(notice: StatusBarNotification) = notice.tag?.startsWith(TAG) == true

    fun reply(context: Context, id: String, label: String): Notification.Action {
      // Android puts the typed words in the intent, so it must be mutable; it names this class alone.
      val mutable = if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
      val pending = PendingIntent.getBroadcast(
        context,
        id.hashCode(),
        Intent(context, SignedNotice::class.java).setAction(tag(id)).putExtra(ID, id),
        mutable or PendingIntent.FLAG_UPDATE_CURRENT,
      )
      val action = Notification.Action.Builder(null as android.graphics.drawable.Icon?, label, pending)
        .addRemoteInput(RemoteInput.Builder(TEXT).setLabel(label).build())
        // No answers made up by the phone from what the notice says.
        .setAllowGeneratedReplies(false)
      if (Build.VERSION.SDK_INT >= 28) action.setSemanticAction(Notification.Action.SEMANTIC_ACTION_REPLY)
      if (Build.VERSION.SDK_INT >= 31) action.setAuthenticationRequired(true)
      return action.build()
    }
  }
}
