// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

package expo.modules.erevoscore

import com.facebook.react.bridge.ReactContext
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import java.io.File
import java.util.concurrent.Callable
import java.util.concurrent.ExecutionException
import java.util.concurrent.Executors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject

// The Erevos core (Rust, crates/erevos-ffi in the repository) for JavaScript. Every call runs
// off the JavaScript thread, as the post-quantum key exchange takes a moment on a phone. A
// failing call rejects its promise with the core's message.
class ErevosCoreModule : Module() {
  // Each group of functions is a method of its own: ModuleDefinition is inline, and all of them
  // in one method went over the JVM's 64 KB for a method (MethodTooLargeException).
  override fun definition() = ModuleDefinition {
    Name("ErevosCore")
    accountFunctions()
    storageKeyFunctions()
    cryptoFunctions()
    groupFunctions()
    torFunctions()
    chatNetworkFunctions()
    callFunctions()
  }

  // A call's frames encrypted again with the key agreed in the chat (CallFrames.kt).
  private fun ModuleDefinitionBuilder.callFunctions() {
    Function("callFramesCan") { CallFrames.can() }
    AsyncFunction("callFrames") { connection: Int, send: ByteArray, receive: ByteArray ->
      // expo gives it as a Context; react-native's own, whose modules CallFrames reaches.
      val context = appContext.reactContext as? ReactContext ?: return@AsyncFunction false
      CallFrames.apply(context, connection, send, receive)
    }
    // The call's sound copied where its frames are encrypted, while it is recorded (call_tape.rs).
    AsyncFunction("callTapeStart") { connection: Int -> ErevosCoreNative.callTapeStart(connection) }
    AsyncFunction("callTapeTake") { connection: Int -> ErevosCoreNative.callTapeTake(connection) }
    AsyncFunction("callTapeStop") { connection: Int -> ErevosCoreNative.callTapeStop(connection) }
  }

  // Accounts, conversations, pairing, coupons, voice, speech and translation.
  private fun ModuleDefinitionBuilder.accountFunctions() {
    AsyncFunction("accountNew") { ErevosCoreNative.accountNew() }
    AsyncFunction("accountBundle") { account: ByteArray -> ErevosCoreNative.accountBundle(account) }
    AsyncFunction("accountIdentity") { account: ByteArray -> ErevosCoreNative.accountIdentity(account) }
    AsyncFunction("bundleIdentity") { bundle: ByteArray -> ErevosCoreNative.bundleIdentity(bundle) }
    AsyncFunction("accountSign") { account: ByteArray, context: ByteArray, message: ByteArray ->
      ErevosCoreNative.accountSign(account, context, message)
    }
    AsyncFunction("bundleVerify") { bundle: ByteArray, context: ByteArray, message: ByteArray, signature: ByteArray ->
      ErevosCoreNative.bundleVerify(bundle, context, message, signature)
    }
    AsyncFunction("accountSignPq") { account: ByteArray, context: ByteArray, message: ByteArray ->
      ErevosCoreNative.accountSignPq(account, context, message)
    }
    AsyncFunction("accountPqKey") { account: ByteArray ->
      ErevosCoreNative.accountPqKey(account)
    }
    AsyncFunction("pqKeyOf") { identity: ByteArray, statement: ByteArray ->
      ErevosCoreNative.pqKeyOf(identity, statement)
    }
    AsyncFunction("pqVerify") { key: ByteArray, context: ByteArray, message: ByteArray, signature: ByteArray ->
      ErevosCoreNative.pqVerify(key, context, message, signature)
    }
    AsyncFunction("accountBind") { account: ByteArray ->
      ErevosCoreNative.accountBind(account)
    }
    AsyncFunction("bundleBound") { bundle: ByteArray, signature: ByteArray ->
      ErevosCoreNative.bundleBound(bundle, signature)
    }
    AsyncFunction("couponBlind") { spki: ByteArray, nonce: ByteArray ->
      ErevosCoreNative.couponBlind(spki, nonce)
    }
    AsyncFunction("couponFinalize") { spki: ByteArray, blindSignature: ByteArray, secret: ByteArray, randomizer: ByteArray, nonce: ByteArray ->
      ErevosCoreNative.couponFinalize(spki, blindSignature, secret, randomizer, nonce)
    }
    AsyncFunction("conversationStart") { account: ByteArray, bundle: ByteArray, plaintext: ByteArray ->
      ErevosCoreNative.conversationStart(account, bundle, plaintext)
    }
    AsyncFunction("conversationAccept") { account: ByteArray, packet: ByteArray ->
      ErevosCoreNative.conversationAccept(account, packet)
    }
    AsyncFunction("conversationAcceptAny") { account: ByteArray, prekeys: ByteArray, packet: ByteArray ->
      ErevosCoreNative.conversationAcceptAny(account, prekeys, packet)
    }
    AsyncFunction("accountPrekeys") { account: ByteArray -> ErevosCoreNative.accountPrekeys(account) }
    AsyncFunction("conversationSeal") { conversation: ByteArray, plaintext: ByteArray ->
      ErevosCoreNative.conversationSeal(conversation, plaintext)
    }
    AsyncFunction("conversationOpen") { conversation: ByteArray, packet: ByteArray ->
      ErevosCoreNative.conversationOpen(conversation, packet)
    }
    AsyncFunction("conversationPeer") { conversation: ByteArray -> ErevosCoreNative.conversationPeer(conversation) }
    AsyncFunction("conversationRestored") { conversation: ByteArray -> ErevosCoreNative.conversationRestored(conversation) }
    AsyncFunction("conversationHold") { conversation: ByteArray -> ErevosCoreNative.conversationHold(conversation) }
    AsyncFunction("conversationEnablePq") { conversation: ByteArray -> ErevosCoreNative.conversationEnablePq(conversation) }
    AsyncFunction("conversationPq") { conversation: ByteArray -> ErevosCoreNative.conversationPq(conversation) }
    // The vault (crates/erevos-ffi/src/vault.rs): secret keys kept in the core while a space is open.
    AsyncFunction("vaultOpen") { storageKey: ByteArray -> ErevosCoreNative.vaultOpen(storageKey) }
    AsyncFunction("vaultOpenKept") { number: ByteArray -> ErevosCoreNative.vaultOpenKept(number) }
    AsyncFunction("vaultClose") { vault: ByteArray -> ErevosCoreNative.vaultClose(vault) }
    AsyncFunction("vaultCloseAll") { nothing: ByteArray -> ErevosCoreNative.vaultCloseAll(nothing) }
    AsyncFunction("vaultForget") { handle: ByteArray -> ErevosCoreNative.vaultForget(handle) }
    AsyncFunction("vaultAccountNew") { vault: ByteArray -> ErevosCoreNative.vaultAccountNew(vault) }
    AsyncFunction("vaultAccountLoad") { vault: ByteArray, sealed: ByteArray -> ErevosCoreNative.vaultAccountLoad(vault, sealed) }
    AsyncFunction("vaultAccountImport") { vault: ByteArray, secret: ByteArray -> ErevosCoreNative.vaultAccountImport(vault, secret) }
    AsyncFunction("vaultAccountBundle") { account: ByteArray -> ErevosCoreNative.vaultAccountBundle(account) }
    AsyncFunction("vaultAccountIdentity") { account: ByteArray -> ErevosCoreNative.vaultAccountIdentity(account) }
    AsyncFunction("vaultAccountSign") { account: ByteArray, context: ByteArray, message: ByteArray -> ErevosCoreNative.vaultAccountSign(account, context, message) }
    AsyncFunction("vaultAccountSignPq") { account: ByteArray, context: ByteArray, message: ByteArray -> ErevosCoreNative.vaultAccountSignPq(account, context, message) }
    AsyncFunction("vaultAccountPqKey") { account: ByteArray -> ErevosCoreNative.vaultAccountPqKey(account) }
    AsyncFunction("vaultAccountBind") { account: ByteArray -> ErevosCoreNative.vaultAccountBind(account) }
    AsyncFunction("vaultAccountPacketKey") { account: ByteArray, identity: ByteArray -> ErevosCoreNative.vaultAccountPacketKey(account, identity) }
    AsyncFunction("vaultAccountPrekeys") { account: ByteArray -> ErevosCoreNative.vaultAccountPrekeys(account) }
    AsyncFunction("vaultPrekeysImport") { account: ByteArray, secret: ByteArray -> ErevosCoreNative.vaultPrekeysImport(account, secret) }
    AsyncFunction("vaultConversationLoad") { vault: ByteArray, sealed: ByteArray -> ErevosCoreNative.vaultConversationLoad(vault, sealed) }
    AsyncFunction("vaultConversationImport") { vault: ByteArray, secret: ByteArray -> ErevosCoreNative.vaultConversationImport(vault, secret) }
    AsyncFunction("vaultConversationStart") { account: ByteArray, bundle: ByteArray, plaintext: ByteArray -> ErevosCoreNative.vaultConversationStart(account, bundle, plaintext) }
    AsyncFunction("vaultConversationAccept") { account: ByteArray, packet: ByteArray -> ErevosCoreNative.vaultConversationAccept(account, packet) }
    AsyncFunction("vaultConversationAcceptAny") { account: ByteArray, prekeys: ByteArray, packet: ByteArray -> ErevosCoreNative.vaultConversationAcceptAny(account, prekeys, packet) }
    AsyncFunction("vaultConversationSeal") { conversation: ByteArray, plaintext: ByteArray -> ErevosCoreNative.vaultConversationSeal(conversation, plaintext) }
    AsyncFunction("vaultConversationOpen") { conversation: ByteArray, packet: ByteArray -> ErevosCoreNative.vaultConversationOpen(conversation, packet) }
    AsyncFunction("vaultConversationRestored") { conversation: ByteArray -> ErevosCoreNative.vaultConversationRestored(conversation) }
    AsyncFunction("vaultConversationHold") { conversation: ByteArray -> ErevosCoreNative.vaultConversationHold(conversation) }
    AsyncFunction("vaultConversationEnablePq") { conversation: ByteArray -> ErevosCoreNative.vaultConversationEnablePq(conversation) }
    AsyncFunction("vaultConversationPq") { conversation: ByteArray -> ErevosCoreNative.vaultConversationPq(conversation) }
    AsyncFunction("vaultConversationPeer") { conversation: ByteArray -> ErevosCoreNative.vaultConversationPeer(conversation) }
    AsyncFunction("vaultConversationReseal") { from: ByteArray, sealed: ByteArray, to: ByteArray -> ErevosCoreNative.vaultConversationReseal(from, sealed, to) }
    AsyncFunction("vaultGroupNew") { vault: ByteArray, about: ByteArray -> ErevosCoreNative.vaultGroupNew(vault, about) }
    AsyncFunction("vaultGroupImport") { vault: ByteArray, state: ByteArray -> ErevosCoreNative.vaultGroupImport(vault, state) }
    AsyncFunction("vaultGroupExport") { vault: ByteArray, sealed: ByteArray -> ErevosCoreNative.vaultGroupExport(vault, sealed) }
    AsyncFunction("vaultGroup") { vault: ByteArray, call: ByteArray, sealed: ByteArray, args: ByteArray -> ErevosCoreNative.vaultGroup(vault, call, sealed, args) }
    AsyncFunction("packetKind") { packet: ByteArray -> ErevosCoreNative.packetKind(packet) }
    AsyncFunction("firstMessageId") { packet: ByteArray -> ErevosCoreNative.firstMessageId(packet) }
    AsyncFunction("safetyNumber") { ours: ByteArray, theirs: ByteArray -> ErevosCoreNative.safetyNumber(ours, theirs) }
    AsyncFunction("importChats") { name: ByteArray, data: ByteArray -> ErevosCoreNative.importChats(name, data) }
    AsyncFunction("relaySeal") { relayKey: ByteArray, senderId: ByteArray, message: ByteArray ->
      ErevosCoreNative.relaySeal(relayKey, senderId, message)
    }
    AsyncFunction("sealPublic") { secret: ByteArray -> ErevosCoreNative.sealPublic(secret) }
    AsyncFunction("pairStart") { code: ByteArray, channel: ByteArray, session: ByteArray -> ErevosCoreNative.pairStart(code, channel, session) }
    AsyncFunction("pairFinish") { secret: ByteArray, session: ByteArray, started: ByteArray, answered: ByteArray, ownStarted: ByteArray ->
      ErevosCoreNative.pairFinish(secret, session, started, answered, ownStarted)
    }
    AsyncFunction("pairConfirm") { key: ByteArray, started: ByteArray -> ErevosCoreNative.pairConfirm(key, started) }
    AsyncFunction("pairConfirmed") { key: ByteArray, started: ByteArray, tag: ByteArray -> ErevosCoreNative.pairConfirmed(key, started, tag) }
    AsyncFunction("voiceChange") { pcm: ByteArray, rate: ByteArray, kind: ByteArray -> ErevosCoreNative.voiceChange(pcm, rate, kind) }
    // Writing out a voice message takes seconds: on a thread of its own, one at a time.
    AsyncFunction("speechText") Coroutine { path: ByteArray, pcm: ByteArray, rate: ByteArray, language: ByteArray ->
      withContext(speechThread) { ErevosCoreNative.speechText(path, pcm, rate, language) }
    }
    AsyncFunction("speechLetGo") Coroutine { nothing: ByteArray -> withContext(speechThread) { ErevosCoreNative.speechLetGo(nothing) } }
    // Translation runs on the same thread as speech: one model at a time works the processor.
    AsyncFunction("translateText") Coroutine { path: ByteArray, from: ByteArray, to: ByteArray, text: ByteArray ->
      withContext(speechThread) { ErevosCoreNative.translateText(path, from, to, text) }
    }
    AsyncFunction("translateLetGo") Coroutine { nothing: ByteArray -> withContext(speechThread) { ErevosCoreNative.translateLetGo(nothing) } }
  }

  // The storage keys (crates/erevos-ffi/src/file_keys.rs), kept in the core: files are sealed and
  // opened at once on the JavaScript thread, as with gcmSeal; what makes a password's key is not.
  private fun ModuleDefinitionBuilder.storageKeyFunctions() {
    Function("fileKeyAdd") { key: ByteArray -> ErevosCoreNative.fileKeyAdd(key) }
    Function("fileKeyNew") { nothing: ByteArray -> ErevosCoreNative.fileKeyNew(nothing) }
    Function("fileKeyOut") { number: ByteArray -> ErevosCoreNative.fileKeyOut(number) }
    Function("fileKeyKeep") { number: ByteArray -> ErevosCoreNative.fileKeyKeep(number) }
    Function("fileKeySeal") { number: ByteArray, data: ByteArray -> ErevosCoreNative.fileKeySeal(number, data) }
    Function("fileKeyOpen") { number: ByteArray, sealed: ByteArray -> ErevosCoreNative.fileKeyOpen(number, sealed) }
    Function("fileKeyHash") { number: ByteArray, label: ByteArray -> ErevosCoreNative.fileKeyHash(number, label) }
    Function("fileKeyFrom") { number: ByteArray, label: ByteArray -> ErevosCoreNative.fileKeyFrom(number, label) }
    Function("fileKeyHkdf") { number: ByteArray, info: ByteArray -> ErevosCoreNative.fileKeyHkdf(number, info) }
    AsyncFunction("fileKeySlotOpen") { k: ByteArray, salt: ByteArray, cost: ByteArray, check: ByteArray, sealed: ByteArray -> ErevosCoreNative.fileKeySlotOpen(k, salt, cost, check, sealed) }
    AsyncFunction("fileKeySlotSeal") { number: ByteArray, k: ByteArray, salt: ByteArray, cost: ByteArray -> ErevosCoreNative.fileKeySlotSeal(number, k, salt, cost) }
    Function("fileKeyListOpen") { number: ByteArray, sealed: ByteArray, count: ByteArray -> ErevosCoreNative.fileKeyListOpen(number, sealed, count) }
    Function("fileKeyListSeal") { number: ByteArray, numbers: ByteArray -> ErevosCoreNative.fileKeyListSeal(number, numbers) }
    Function("fileKeysClose") { nothing: ByteArray -> ErevosCoreNative.fileKeysClose(nothing) }
    Function("fileKeysWipe") { nothing: ByteArray -> ErevosCoreNative.fileKeysWipe(nothing) }
  }

  // Sealing, keys from passwords, AES-GCM and SHA-256.
  private fun ModuleDefinitionBuilder.cryptoFunctions() {
    AsyncFunction("sealOpen") { secret: ByteArray, sealed: ByteArray -> ErevosCoreNative.sealOpen(secret, sealed) }
    AsyncFunction("relayChannelKeys") { relayKey: ByteArray, secret: ByteArray, answer: ByteArray ->
      ErevosCoreNative.relayChannelKeys(relayKey, secret, answer)
    }
    AsyncFunction("relayPqKey") { relayKey: ByteArray, secret: ByteArray, answer: ByteArray ->
      ErevosCoreNative.relayPqKey(relayKey, secret, answer)
    }
    AsyncFunction("hardKey") { input: ByteArray, salt: ByteArray, cost: ByteArray -> ErevosCoreNative.hardKey(input, salt, cost) }
    // AES-256-GCM for files and pictures, at once on the JavaScript thread as the JavaScript one was:
    // Android's own (BoringSSL, with the CPU's AES), checked by app/lib/core-crypto.ts before it is used.
    Function("gcmSeal") { key: ByteArray, nonce: ByteArray, data: ByteArray -> Gcm.seal(key, nonce, data) }
    Function("gcmOpen") { key: ByteArray, nonce: ByteArray, sealed: ByteArray -> Gcm.open(key, nonce, sealed) }
    // A message of a channel to a relay, a file's pieces above all: in JavaScript each megabyte held
    // the app still for most of a second. Checked by app/lib/core-crypto.ts too.
    Function("channelCrypt") { key: ByteArray, count: ByteArray, seal: ByteArray, data: ByteArray ->
      ErevosCoreNative.channelCrypt(key, count, seal, data)
    }
    Function("sha256") { data: ByteArray -> java.security.MessageDigest.getInstance("SHA-256").digest(data) }
    // SHA-256 of a large file taken piece by piece (an update's package, a map): Android's own.
    Function("sha256Start") { -> Sha256Pieces.start() }
    Function("sha256Add") { id: Int, data: ByteArray -> Sha256Pieces.add(id, data) }
    Function("sha256End") { id: Int -> Sha256Pieces.end(id) }
    AsyncFunction("pbkdf2Sha256") { password: ByteArray, salt: ByteArray, cost: ByteArray -> ErevosCoreNative.pbkdf2Sha256(password, salt, cost) }
    AsyncFunction("signatureVerify") { key: ByteArray, message: ByteArray, signature: ByteArray -> ErevosCoreNative.signatureVerify(key, message, signature) }
  }

  // Groups, private and public.
  private fun ModuleDefinitionBuilder.groupFunctions() {
    // Group chats (crates/erevos-group).
    AsyncFunction("groupNew") { about: ByteArray -> ErevosCoreNative.groupNew(about) }
    AsyncFunction("groupKeyPackage") { state: ByteArray -> ErevosCoreNative.groupKeyPackage(state) }
    AsyncFunction("groupSetAbout") { state: ByteArray, about: ByteArray -> ErevosCoreNative.groupSetAbout(state, about) }
    AsyncFunction("groupCreate") { state: ByteArray -> ErevosCoreNative.groupCreate(state) }
    AsyncFunction("groupAdd") { state: ByteArray, id: ByteArray, keyPackage: ByteArray -> ErevosCoreNative.groupAdd(state, id, keyPackage) }
    AsyncFunction("groupRemove") { state: ByteArray, id: ByteArray, leaf: ByteArray -> ErevosCoreNative.groupRemove(state, id, leaf) }
    AsyncFunction("groupCommitPending") { state: ByteArray, id: ByteArray -> ErevosCoreNative.groupCommitPending(state, id) }
    AsyncFunction("groupJoin") { state: ByteArray, welcome: ByteArray -> ErevosCoreNative.groupJoin(state, welcome) }
    AsyncFunction("groupSeal") { state: ByteArray, id: ByteArray, text: ByteArray -> ErevosCoreNative.groupSeal(state, id, text) }
    AsyncFunction("groupLeave") { state: ByteArray, id: ByteArray -> ErevosCoreNative.groupLeave(state, id) }
    AsyncFunction("groupForget") { state: ByteArray, id: ByteArray -> ErevosCoreNative.groupForget(state, id) }
    AsyncFunction("groupMembers") { state: ByteArray, id: ByteArray -> ErevosCoreNative.groupMembers(state, id) }
    AsyncFunction("groupOf") { message: ByteArray -> ErevosCoreNative.groupOf(message) }
    AsyncFunction("groupOpen") { state: ByteArray, message: ByteArray -> ErevosCoreNative.groupOpen(state, message) }
    // Public groups (docs/public-groups.md).
    AsyncFunction("groupNewSigner") { state: ByteArray -> ErevosCoreNative.groupNewSigner(state) }
    AsyncFunction("groupKeyPackageAs") { state: ByteArray, key: ByteArray, about: ByteArray -> ErevosCoreNative.groupKeyPackageAs(state, key, about) }
    AsyncFunction("groupCreatePublic") { state: ByteArray, key: ByteArray, about: ByteArray, rules: ByteArray ->
      ErevosCoreNative.groupCreatePublic(state, key, about, rules)
    }
    AsyncFunction("groupRules") { state: ByteArray, id: ByteArray -> ErevosCoreNative.groupRules(state, id) }
    AsyncFunction("groupCommit") { state: ByteArray, id: ByteArray, keyPackages: ByteArray, removes: ByteArray, rules: ByteArray ->
      ErevosCoreNative.groupCommit(state, id, keyPackages, removes, rules)
    }
    AsyncFunction("groupPackageAbout") { keyPackage: ByteArray -> ErevosCoreNative.groupPackageAbout(keyPackage) }
    AsyncFunction("groupEpoch") { message: ByteArray -> ErevosCoreNative.groupEpoch(message) }
    AsyncFunction("groupRenewal") { state: ByteArray, id: ByteArray, about: ByteArray -> ErevosCoreNative.groupRenewal(state, id, about) }
    AsyncFunction("groupRenew") { state: ByteArray, id: ByteArray, leaf: ByteArray, keyPackage: ByteArray ->
      ErevosCoreNative.groupRenew(state, id, leaf, keyPackage)
    }
    AsyncFunction("groupSelfUpdate") { state: ByteArray, id: ByteArray -> ErevosCoreNative.groupSelfUpdate(state, id) }
    AsyncFunction("groupSelfUpdateAs") { state: ByteArray, id: ByteArray, about: ByteArray -> ErevosCoreNative.groupSelfUpdateAs(state, id, about) }
    AsyncFunction("groupRejoin") { state: ByteArray, id: ByteArray, welcome: ByteArray -> ErevosCoreNative.groupRejoin(state, id, welcome) }
    // Post-quantum groups (#228).
    AsyncFunction("groupKeyPackagePq") { state: ByteArray -> ErevosCoreNative.groupKeyPackagePq(state) }
    AsyncFunction("groupCreatePq") { state: ByteArray -> ErevosCoreNative.groupCreatePq(state) }
    AsyncFunction("groupPq") { state: ByteArray, id: ByteArray -> ErevosCoreNative.groupPq(state, id) }
    AsyncFunction("groupMove") { state: ByteArray, id: ByteArray, keyPackages: ByteArray -> ErevosCoreNative.groupMove(state, id, keyPackages) }
    AsyncFunction("groupJoinMoved") { state: ByteArray, id: ByteArray, welcome: ByteArray -> ErevosCoreNative.groupJoinMoved(state, id, welcome) }
    AsyncFunction("groupJoinAs") { state: ByteArray, id: ByteArray, welcome: ByteArray -> ErevosCoreNative.groupJoinAs(state, id, welcome) }
    AsyncFunction("groupKeyPackageAsPq") { state: ByteArray, key: ByteArray, about: ByteArray -> ErevosCoreNative.groupKeyPackageAsPq(state, key, about) }
    AsyncFunction("groupCreatePublicPq") { state: ByteArray, key: ByteArray, about: ByteArray, rules: ByteArray -> ErevosCoreNative.groupCreatePublicPq(state, key, about, rules) }
    AsyncFunction("groupGrow") { state: ByteArray, id: ByteArray, keyPackages: ByteArray -> ErevosCoreNative.groupGrow(state, id, keyPackages) }
    AsyncFunction("groupJoinPublicAs") { state: ByteArray, id: ByteArray, welcome: ByteArray -> ErevosCoreNative.groupJoinPublicAs(state, id, welcome) }
    AsyncFunction("groupRenewalPq") { state: ByteArray, id: ByteArray, about: ByteArray -> ErevosCoreNative.groupRenewalPq(state, id, about) }
    AsyncFunction("groupSettle") { state: ByteArray, id: ByteArray -> ErevosCoreNative.groupSettle(state, id) }
    AsyncFunction("groupIn") { state: ByteArray, message: ByteArray -> ErevosCoreNative.groupIn(state, message) }
  }

  // Tor, SFTP and the XMPP servers' connections.
  private fun ModuleDefinitionBuilder.torFunctions() {
    // Relay requests through Tor (crates/erevos-tor), through the bridges given one per line, if
    // any. Tor keeps its state in the app's own folders. The pluggable transports for bridges
    // (lyrebird, transports/inproc) run inside the app, started only for bridges that need one;
    // a build without them has only plain bridges, and Tor says so rather than going without them.
    AsyncFunction("torStart") { bridges: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("No app context")
      val state = File(context.filesDir, "tor").apply { mkdirs() }
      val cache = File(context.cacheDir, "tor").apply { mkdirs() }
      val transports = if (ErevosTransports.needed(bridges)) ErevosTransports.listening(File(context.filesDir, "pt")) else ""
      // While the VPN of the app runs, Tor and its transports reach their relays and bridges through
      // its door alone (ErevosVpn.via): Tor starts anew each time that changes (lib/tor.ts).
      val via = ErevosVpn.via()
      ErevosTransports.via(via)
      tor {
        ErevosCoreNative.torStart(state.path.toByteArray(), cache.path.toByteArray(), bridges.toByteArray(), transports.toByteArray(), via.toByteArray())
      }
      Unit
    }
    // The VPN for the app alone (crates/erevos-vpn, ErevosVpn.kt). Starting waits on nothing but
    // the door opening; the tunnel's handshake goes on behind it (vpnStatus says how it is).
    AsyncFunction("vpnStart") Coroutine { settings: String ->
      val context = appContext.reactContext?.applicationContext ?: throw IllegalStateException("No app context")
      torIo { ErevosVpn.start(context, settings) }
    }
    AsyncFunction("vpnStop") Coroutine { forget: Boolean ->
      val context = appContext.reactContext?.applicationContext ?: throw IllegalStateException("No app context")
      torIo { ErevosVpn.stop(context, forget) }
    }
    AsyncFunction("vpnStatus") { tor { JSONObject(ErevosCoreNative.vpnStatus()).put("held", ErevosVpn.held()).toString() } }
    AsyncFunction("vpnAgain") { tor { ErevosCoreNative.vpnAgain() } }
    AsyncFunction("vpnSocks") { tor { ErevosVpn.socks() } }
    AsyncFunction("vpnSeen") Coroutine { ask: String -> torIo { String(ErevosCoreNative.vpnSeen(ask.toByteArray())) } }
    AsyncFunction("vpnForward") Coroutine { ask: String -> torIo { String(ErevosCoreNative.vpnForward(ask.toByteArray())) } }
    AsyncFunction("torStatus") { tor { ErevosCoreNative.torStatus() } }
    AsyncFunction("torStop") { tor { ErevosCoreNative.torStop() } }
    // What waits on the network goes off the queue every module's calls share (torIo).
    AsyncFunction("torRequest") Coroutine { url: String, token: String, message: ByteArray ->
      torIo { ErevosCoreNative.torRequest(url.toByteArray(), token.toByteArray(), message) }
    }
    AsyncFunction("torHttp") Coroutine { head: String, body: ByteArray -> torIo { ErevosCoreNative.torHttp(head.toByteArray(), body) } }
    // A folder on a server over SSH (SFTP), for backups to the owner's own server (lib/backup-sftp.ts).
    AsyncFunction("sftp") Coroutine { head: String, body: ByteArray -> torIo { ErevosCoreNative.sftp(head.toByteArray(), body) } }
    AsyncFunction("sftpKey") Coroutine { of: String -> torIo { String(ErevosCoreNative.sftpKey(of.toByteArray())) } }
    AsyncFunction("torOpen") Coroutine { url: String, token: String -> torIo { ErevosCoreNative.torOpen(url.toByteArray(), token.toByteArray()) } }
    AsyncFunction("torOpenChannel") Coroutine { url: String -> torIo { ErevosCoreNative.torOpenChannel(url.toByteArray()) } }
    AsyncFunction("torOpenOn") Coroutine { url: String, token: String, way: String, channel: Boolean ->
      torIo { ErevosCoreNative.torOpenOn(url.toByteArray(), token.toByteArray(), way.toByteArray(), byteArrayOf(if (channel) 1 else 0)) }
    }
    AsyncFunction("torCall") Coroutine { id: ByteArray, message: ByteArray -> torIo { ErevosCoreNative.torCall(id, message) } }
    AsyncFunction("torClose") Coroutine { id: ByteArray -> torIo { ErevosCoreNative.torClose(id) } }
    // Nostr relays through Tor: text frames both ways, and what the relay says waits until asked for.
    AsyncFunction("torTextOpen") Coroutine { url: String -> torIo { ErevosCoreNative.torTextOpen(url.toByteArray()) } }
    AsyncFunction("torTextSend") Coroutine { id: ByteArray, frame: String -> torIo { ErevosCoreNative.torTextSend(id, frame.toByteArray()) } }
    AsyncFunction("torTextNext") Coroutine { id: ByteArray, wait: ByteArray -> torIo { String(ErevosCoreNative.torTextNext(id, wait)) } }
    AsyncFunction("torTextClose") Coroutine { id: ByteArray -> torIo { ErevosCoreNative.torTextClose(id) } }
    // XMPP servers' connections, straight or through Tor (lib/xmpp-net.ts).
    AsyncFunction("netOpen") Coroutine { head: String -> torIo { ErevosCoreNative.netOpen(head.toByteArray()) } }
    AsyncFunction("netWrite") Coroutine { id: ByteArray, bytes: ByteArray -> torIo { ErevosCoreNative.netWrite(id, bytes) } }
    AsyncFunction("netRead") Coroutine { id: ByteArray, wait: ByteArray -> torIo { ErevosCoreNative.netRead(id, wait) } }
    AsyncFunction("netClose") Coroutine { id: ByteArray -> torIo { ErevosCoreNative.netClose(id) } }
  }

  // Nostr, Matrix, XMPP's OMEMO and chats with other Nostr apps.
  private fun ModuleDefinitionBuilder.chatNetworkFunctions() {
    // Nostr for message text (crates/erevos-nostr).
    AsyncFunction("nostrSecret") { ErevosCoreNative.nostrSecret() }
    AsyncFunction("nostrPublic") { secret: ByteArray -> ErevosCoreNative.nostrPublic(secret) }
    AsyncFunction("nostrWrap") { to: ByteArray, bytes: ByteArray, now: ByteArray -> String(ErevosCoreNative.nostrWrap(to, bytes, now)) }
    AsyncFunction("nostrUnwrap") { secret: ByteArray, event: String -> ErevosCoreNative.nostrUnwrap(secret, event.toByteArray()) }
    // Matrix accounts (crates/erevos-matrix): one JSON request, its JSON answer.
    AsyncFunction("matrix") { request: ByteArray -> ErevosCoreNative.matrix(request) }
    // XMPP accounts' OMEMO (crates/erevos-xmpp): one JSON request, its JSON answer.
    AsyncFunction("xmpp") { request: ByteArray -> ErevosCoreNative.xmpp(request) }
    // Chats with other Nostr apps (crates/erevos-nostr chat): one JSON request, its JSON answer.
    AsyncFunction("nostrChat") { request: ByteArray -> ErevosCoreNative.nostrChat(request) }
  }
}

// A core built without Tor has none of its functions.
private inline fun <T> tor(call: () -> T): T =
  try {
    call()
  } catch (_: UnsatisfiedLinkError) {
    throw IllegalStateException("This build of Erevos has no Tor.")
  }

// Expo runs every module's async calls on one thread, one after another, and a relay's answer
// through Tor can take a minute (a wait, lib/relay.ts waitForMessage): those go on threads of
// their own, so the others do not wait behind them. Each such call keeps its thread while it
// waits: the relays' waits, each Nostr relay's next frame (lib/nostr-dm-net.ts), the opens under
// way. Dispatchers.IO lends at most 64 threads to all the app's waits, Expo's own too, and once
// they are taken a call waits behind the others' waits before it even starts: the Nostr tab's
// posts, which open some twenty relays at once, then waited minutes for each step. These go on
// TOR_THREADS of their own, beyond those 64, as Dispatchers.IO lends a view of it.
private const val TOR_THREADS = 256
private val torThreads = Dispatchers.IO.limitedParallelism(TOR_THREADS)

private suspend fun <T> torIo(call: () -> T): T = withContext(torThreads) { tor(call) }

// Voice messages written out (crates/erevos-speech), one after another, off Expo's one thread.
private val speechThread = Dispatchers.Default.limitedParallelism(1)

/**
 * Tor's pluggable transports (lyrebird) inside the app: where each listens, one per line.
 *
 * lyrebird is Go, and on Android every Go library of an app keeps its hold on a thread in the same
 * one place of that thread (bionic's TLS_SLOT_APP). Erevos+ has a second one, Messenger's engine:
 * a thread that enters both takes the first one's state for the second's, and the app ends within
 * seconds (#286). So lyrebird is loaded and called on a thread of its own ([own]), whoever asks,
 * and nothing else ever runs there.
 */
internal object ErevosTransports {
  private val thread = Executors.newSingleThreadExecutor { Thread(it, "erevos-transports").apply { isDaemon = true } }

  /** Runs `call` on lyrebird's thread and waits for it; what it throws is thrown here. */
  private fun <T> own(call: () -> T): T =
    try {
      thread.submit(Callable { call() }).get()
    } catch (e: ExecutionException) {
      throw e.cause ?: e
    }

  // Read inside [own] alone: loading the library starts its Go.
  private val loaded: Boolean by lazy {
    try {
      System.loadLibrary("lyrebird")
      true
    } catch (e: UnsatisfiedLinkError) {
      false
    }
  }

  @JvmStatic private external fun start(stateDir: ByteArray): ByteArray
  @JvmStatic private external fun via(door: ByteArray)

  /** The VPN's door, or "" for none, for every transport's next connection to its bridge. */
  fun via(door: String) = own {
    if (loaded) via(door.toByteArray())
  }

  /** Whether a bridge line names a transport: its first word, unless that is the address. */
  fun needed(bridges: String): Boolean = bridges.lines().any { line ->
    val first = line.trim().split(Regex("\\s+")).firstOrNull().orEmpty()
    first.isNotEmpty() && !first.contains(':') && !first.first().isDigit()
  }

  @JvmStatic private external fun soarStart(conf: ByteArray): ByteArray
  @JvmStatic private external fun soarStop()

  /**
   * The DNS road (transports/inproc/soar.go) for its settings (JSON): where its SOCKS5 door
   * listens and its secret, "127.0.0.1:<port> <secret>". Throws what it says when it cannot start,
   * as "soar <what>", and when this build has no road at all.
   */
  fun road(conf: String): String {
    val said = own { if (loaded) String(soarStart(conf.toByteArray())) else throw IllegalStateException("soar none") }
    if (said.startsWith("error ")) throw IllegalArgumentException("soar " + said.removePrefix("error "))
    return said
  }

  /** The DNS road stops, if it runs. */
  fun roadStop() = own {
    if (loaded) soarStop()
  }

  /** Started once for the life of the app; empty when this build has none or they could not start. */
  fun listening(state: File): String {
    val said = own {
      if (!loaded) return@own ""
      state.mkdirs()
      String(start(state.path.toByteArray()))
    }
    return if (said.startsWith("error ")) "" else said
  }
}

/** AES-256-GCM: what was sealed, then the 16-byte tag, as app/lib/crypto.ts seals everywhere. */
internal object Gcm {
  private fun cipher(mode: Int, key: ByteArray, nonce: ByteArray): javax.crypto.Cipher {
    require(key.size == 32) { "a key is 32 bytes" }
    require(nonce.size == 12) { "a nonce is 12 bytes" }
    return javax.crypto.Cipher.getInstance("AES/GCM/NoPadding").apply {
      init(mode, javax.crypto.spec.SecretKeySpec(key, "AES"), javax.crypto.spec.GCMParameterSpec(128, nonce))
    }
  }

  fun seal(key: ByteArray, nonce: ByteArray, data: ByteArray): ByteArray =
    cipher(javax.crypto.Cipher.ENCRYPT_MODE, key, nonce).doFinal(data)

  fun open(key: ByteArray, nonce: ByteArray, sealed: ByteArray): ByteArray {
    require(sealed.size >= 16) { "not opened" }
    return try {
      cipher(javax.crypto.Cipher.DECRYPT_MODE, key, nonce).doFinal(sealed)
    } catch (e: java.security.GeneralSecurityException) {
      throw IllegalArgumentException("not opened")
    }
  }
}

/** SHA-256s being taken piece by piece, by a number JavaScript keeps; one never ended is let go
 *  once OPEN_MOST newer ones are open. */
internal object Sha256Pieces {
  private const val OPEN_MOST = 16
  private val next = java.util.concurrent.atomic.AtomicInteger(1)
  private val open = java.util.concurrent.ConcurrentHashMap<Int, java.security.MessageDigest>()

  fun start(): Int {
    val id = next.getAndIncrement()
    open[id] = java.security.MessageDigest.getInstance("SHA-256")
    open.keys.filter { it <= id - OPEN_MOST }.forEach { open.remove(it) }
    return id
  }

  fun add(id: Int, data: ByteArray) {
    (open[id] ?: throw IllegalArgumentException("no such hash")).update(data)
  }

  fun end(id: Int): ByteArray = (open.remove(id) ?: throw IllegalArgumentException("no such hash")).digest()
}

internal object ErevosCoreNative {
  init {
    System.loadLibrary("erevos_ffi")
  }

  @JvmStatic external fun vpnStart(settings: ByteArray): ByteArray
  @JvmStatic external fun vpnStatus(): String
  @JvmStatic external fun vpnAgain()
  @JvmStatic external fun vpnStop()
  @JvmStatic external fun callFramesMake(key: ByteArray, seals: Boolean, connection: Int): Long
  @JvmStatic external fun callFramesLetGo(crypt: Long)
  @JvmStatic external fun callTapeStart(connection: Int): Boolean
  @JvmStatic external fun callTapeTake(connection: Int): ByteArray?
  @JvmStatic external fun callTapeStop(connection: Int): ByteArray?
  @JvmStatic external fun vpnSeen(ask: ByteArray): ByteArray
  @JvmStatic external fun vpnForward(ask: ByteArray): ByteArray
  @JvmStatic external fun accountNew(): ByteArray
  @JvmStatic external fun accountBundle(account: ByteArray): ByteArray
  @JvmStatic external fun accountIdentity(account: ByteArray): ByteArray
  @JvmStatic external fun bundleIdentity(bundle: ByteArray): ByteArray
  @JvmStatic external fun accountSign(account: ByteArray, context: ByteArray, message: ByteArray): ByteArray
  @JvmStatic external fun bundleVerify(bundle: ByteArray, context: ByteArray, message: ByteArray, signature: ByteArray): ByteArray
  @JvmStatic external fun accountSignPq(account: ByteArray, context: ByteArray, message: ByteArray): ByteArray
  @JvmStatic external fun accountPqKey(account: ByteArray): ByteArray
  @JvmStatic external fun pqKeyOf(identity: ByteArray, statement: ByteArray): ByteArray
  @JvmStatic external fun pqVerify(key: ByteArray, context: ByteArray, message: ByteArray, signature: ByteArray): ByteArray
  @JvmStatic external fun accountBind(account: ByteArray): ByteArray
  @JvmStatic external fun couponBlind(spki: ByteArray, nonce: ByteArray): ByteArray
  @JvmStatic external fun couponFinalize(spki: ByteArray, blindSignature: ByteArray, secret: ByteArray, randomizer: ByteArray, nonce: ByteArray): ByteArray
  @JvmStatic external fun bundleBound(bundle: ByteArray, signature: ByteArray): ByteArray
  @JvmStatic external fun conversationStart(account: ByteArray, bundle: ByteArray, plaintext: ByteArray): ByteArray
  @JvmStatic external fun conversationAccept(account: ByteArray, packet: ByteArray): ByteArray
  @JvmStatic external fun conversationAcceptAny(account: ByteArray, prekeys: ByteArray, packet: ByteArray): ByteArray
  @JvmStatic external fun accountPrekeys(account: ByteArray): ByteArray
  @JvmStatic external fun conversationSeal(conversation: ByteArray, plaintext: ByteArray): ByteArray
  @JvmStatic external fun conversationOpen(conversation: ByteArray, packet: ByteArray): ByteArray
  @JvmStatic external fun conversationPeer(conversation: ByteArray): ByteArray
  @JvmStatic external fun conversationRestored(conversation: ByteArray): ByteArray
  @JvmStatic external fun conversationHold(conversation: ByteArray): ByteArray
  @JvmStatic external fun conversationEnablePq(conversation: ByteArray): ByteArray
  @JvmStatic external fun conversationPq(conversation: ByteArray): ByteArray
  // The storage keys (crates/erevos-ffi/src/file_keys.rs).
  @JvmStatic external fun fileKeyAdd(key: ByteArray): ByteArray
  @JvmStatic external fun fileKeyNew(nothing: ByteArray): ByteArray
  @JvmStatic external fun fileKeyOut(number: ByteArray): ByteArray
  @JvmStatic external fun fileKeyKeep(number: ByteArray): ByteArray
  @JvmStatic external fun fileKeySeal(number: ByteArray, data: ByteArray): ByteArray
  @JvmStatic external fun fileKeyOpen(number: ByteArray, sealed: ByteArray): ByteArray
  @JvmStatic external fun fileKeyHash(number: ByteArray, label: ByteArray): ByteArray
  @JvmStatic external fun fileKeyFrom(number: ByteArray, label: ByteArray): ByteArray
  @JvmStatic external fun fileKeyHkdf(number: ByteArray, info: ByteArray): ByteArray
  @JvmStatic external fun fileKeySlotOpen(k: ByteArray, salt: ByteArray, cost: ByteArray, check: ByteArray, sealed: ByteArray): ByteArray
  @JvmStatic external fun fileKeySlotSeal(number: ByteArray, k: ByteArray, salt: ByteArray, cost: ByteArray): ByteArray
  @JvmStatic external fun fileKeyListOpen(number: ByteArray, sealed: ByteArray, count: ByteArray): ByteArray
  @JvmStatic external fun fileKeyListSeal(number: ByteArray, numbers: ByteArray): ByteArray
  @JvmStatic external fun fileKeysClose(nothing: ByteArray): ByteArray
  @JvmStatic external fun fileKeysWipe(nothing: ByteArray): ByteArray
  // The vault (crates/erevos-ffi/src/vault.rs).
  @JvmStatic external fun vaultOpen(storageKey: ByteArray): ByteArray
  @JvmStatic external fun vaultOpenKept(number: ByteArray): ByteArray
  @JvmStatic external fun vaultClose(vault: ByteArray): ByteArray
  @JvmStatic external fun vaultCloseAll(nothing: ByteArray): ByteArray
  @JvmStatic external fun vaultForget(handle: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountNew(vault: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountLoad(vault: ByteArray, sealed: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountImport(vault: ByteArray, secret: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountBundle(account: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountIdentity(account: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountSign(account: ByteArray, context: ByteArray, message: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountSignPq(account: ByteArray, context: ByteArray, message: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountPqKey(account: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountBind(account: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountPacketKey(account: ByteArray, identity: ByteArray): ByteArray
  @JvmStatic external fun vaultAccountPrekeys(account: ByteArray): ByteArray
  @JvmStatic external fun vaultPrekeysImport(account: ByteArray, secret: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationLoad(vault: ByteArray, sealed: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationImport(vault: ByteArray, secret: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationStart(account: ByteArray, bundle: ByteArray, plaintext: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationAccept(account: ByteArray, packet: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationAcceptAny(account: ByteArray, prekeys: ByteArray, packet: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationSeal(conversation: ByteArray, plaintext: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationOpen(conversation: ByteArray, packet: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationRestored(conversation: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationHold(conversation: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationEnablePq(conversation: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationPq(conversation: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationPeer(conversation: ByteArray): ByteArray
  @JvmStatic external fun vaultConversationReseal(from: ByteArray, sealed: ByteArray, to: ByteArray): ByteArray
  @JvmStatic external fun vaultGroupNew(vault: ByteArray, about: ByteArray): ByteArray
  @JvmStatic external fun vaultGroupImport(vault: ByteArray, state: ByteArray): ByteArray
  @JvmStatic external fun vaultGroupExport(vault: ByteArray, sealed: ByteArray): ByteArray
  @JvmStatic external fun vaultGroup(vault: ByteArray, call: ByteArray, sealed: ByteArray, args: ByteArray): ByteArray
  @JvmStatic external fun packetKind(packet: ByteArray): Int
  @JvmStatic external fun firstMessageId(packet: ByteArray): ByteArray
  @JvmStatic external fun safetyNumber(ours: ByteArray, theirs: ByteArray): String
  @JvmStatic external fun importChats(name: ByteArray, data: ByteArray): ByteArray
  @JvmStatic external fun channelCrypt(key: ByteArray, count: ByteArray, seal: ByteArray, data: ByteArray): ByteArray
  @JvmStatic external fun relaySeal(relayKey: ByteArray, senderId: ByteArray, message: ByteArray): ByteArray
  @JvmStatic external fun sealPublic(secret: ByteArray): ByteArray
  @JvmStatic external fun pairStart(code: ByteArray, channel: ByteArray, session: ByteArray): ByteArray
  @JvmStatic external fun pairFinish(secret: ByteArray, session: ByteArray, started: ByteArray, answered: ByteArray, ownStarted: ByteArray): ByteArray
  @JvmStatic external fun pairConfirm(key: ByteArray, started: ByteArray): ByteArray
  @JvmStatic external fun pairConfirmed(key: ByteArray, started: ByteArray, tag: ByteArray): ByteArray
  @JvmStatic external fun voiceChange(pcm: ByteArray, rate: ByteArray, kind: ByteArray): ByteArray
  @JvmStatic external fun speechText(path: ByteArray, pcm: ByteArray, rate: ByteArray, language: ByteArray): ByteArray
  @JvmStatic external fun speechLetGo(nothing: ByteArray): ByteArray
  @JvmStatic external fun translateText(path: ByteArray, from: ByteArray, to: ByteArray, text: ByteArray): ByteArray
  @JvmStatic external fun translateLetGo(nothing: ByteArray): ByteArray
  @JvmStatic external fun sealOpen(secret: ByteArray, sealed: ByteArray): ByteArray
  @JvmStatic external fun relayChannelKeys(relayKey: ByteArray, secret: ByteArray, answer: ByteArray): ByteArray
  @JvmStatic external fun relayPqKey(relayKey: ByteArray, secret: ByteArray, answer: ByteArray): ByteArray
  @JvmStatic external fun hardKey(input: ByteArray, salt: ByteArray, cost: ByteArray): ByteArray
  @JvmStatic external fun pbkdf2Sha256(password: ByteArray, salt: ByteArray, cost: ByteArray): ByteArray
  @JvmStatic external fun signatureVerify(key: ByteArray, message: ByteArray, signature: ByteArray): ByteArray
  @JvmStatic external fun groupNew(about: ByteArray): ByteArray
  @JvmStatic external fun groupKeyPackage(state: ByteArray): ByteArray
  @JvmStatic external fun groupSetAbout(state: ByteArray, about: ByteArray): ByteArray
  @JvmStatic external fun groupCreate(state: ByteArray): ByteArray
  @JvmStatic external fun groupAdd(state: ByteArray, id: ByteArray, keyPackage: ByteArray): ByteArray
  @JvmStatic external fun groupRemove(state: ByteArray, id: ByteArray, leaf: ByteArray): ByteArray
  @JvmStatic external fun groupCommitPending(state: ByteArray, id: ByteArray): ByteArray
  @JvmStatic external fun groupJoin(state: ByteArray, welcome: ByteArray): ByteArray
  @JvmStatic external fun groupSeal(state: ByteArray, id: ByteArray, text: ByteArray): ByteArray
  @JvmStatic external fun groupLeave(state: ByteArray, id: ByteArray): ByteArray
  @JvmStatic external fun groupForget(state: ByteArray, id: ByteArray): ByteArray
  @JvmStatic external fun groupMembers(state: ByteArray, id: ByteArray): ByteArray
  @JvmStatic external fun groupOf(message: ByteArray): ByteArray
  @JvmStatic external fun groupOpen(state: ByteArray, message: ByteArray): ByteArray
  @JvmStatic external fun groupNewSigner(state: ByteArray): ByteArray
  @JvmStatic external fun groupKeyPackageAs(state: ByteArray, key: ByteArray, about: ByteArray): ByteArray
  @JvmStatic external fun groupCreatePublic(state: ByteArray, key: ByteArray, about: ByteArray, rules: ByteArray): ByteArray
  @JvmStatic external fun groupRules(state: ByteArray, id: ByteArray): ByteArray
  @JvmStatic external fun groupCommit(state: ByteArray, id: ByteArray, keyPackages: ByteArray, removes: ByteArray, rules: ByteArray): ByteArray
  @JvmStatic external fun groupPackageAbout(keyPackage: ByteArray): ByteArray
  @JvmStatic external fun groupEpoch(message: ByteArray): ByteArray
  @JvmStatic external fun groupRenewal(state: ByteArray, id: ByteArray, about: ByteArray): ByteArray
  @JvmStatic external fun groupRenew(state: ByteArray, id: ByteArray, leaf: ByteArray, keyPackage: ByteArray): ByteArray
  @JvmStatic external fun groupSelfUpdate(state: ByteArray, id: ByteArray): ByteArray
  @JvmStatic external fun groupSelfUpdateAs(state: ByteArray, id: ByteArray, about: ByteArray): ByteArray
  @JvmStatic external fun groupRejoin(state: ByteArray, id: ByteArray, welcome: ByteArray): ByteArray
  @JvmStatic external fun groupKeyPackagePq(state: ByteArray): ByteArray
  @JvmStatic external fun groupCreatePq(state: ByteArray): ByteArray
  @JvmStatic external fun groupPq(state: ByteArray, id: ByteArray): ByteArray
  @JvmStatic external fun groupMove(state: ByteArray, id: ByteArray, keyPackages: ByteArray): ByteArray
  @JvmStatic external fun groupJoinMoved(state: ByteArray, id: ByteArray, welcome: ByteArray): ByteArray
  @JvmStatic external fun groupJoinAs(state: ByteArray, id: ByteArray, welcome: ByteArray): ByteArray
  @JvmStatic external fun groupKeyPackageAsPq(state: ByteArray, key: ByteArray, about: ByteArray): ByteArray
  @JvmStatic external fun groupCreatePublicPq(state: ByteArray, key: ByteArray, about: ByteArray, rules: ByteArray): ByteArray
  @JvmStatic external fun groupGrow(state: ByteArray, id: ByteArray, keyPackages: ByteArray): ByteArray
  @JvmStatic external fun groupJoinPublicAs(state: ByteArray, id: ByteArray, welcome: ByteArray): ByteArray
  @JvmStatic external fun groupRenewalPq(state: ByteArray, id: ByteArray, about: ByteArray): ByteArray
  @JvmStatic external fun groupSettle(state: ByteArray, id: ByteArray): ByteArray
  @JvmStatic external fun groupIn(state: ByteArray, message: ByteArray): ByteArray
  @JvmStatic external fun torStart(stateDir: ByteArray, cacheDir: ByteArray, bridges: ByteArray, transports: ByteArray, via: ByteArray): ByteArray
  @JvmStatic external fun torStatus(): String
  @JvmStatic external fun torStop()
  @JvmStatic external fun torRequest(url: ByteArray, token: ByteArray, message: ByteArray): ByteArray
  @JvmStatic external fun torHttp(head: ByteArray, body: ByteArray): ByteArray
  @JvmStatic external fun sftp(head: ByteArray, body: ByteArray): ByteArray
  @JvmStatic external fun sftpKey(of: ByteArray): ByteArray
  @JvmStatic external fun torOpen(url: ByteArray, token: ByteArray): ByteArray
  @JvmStatic external fun torOpenChannel(url: ByteArray): ByteArray
  @JvmStatic external fun torOpenOn(url: ByteArray, token: ByteArray, way: ByteArray, channel: ByteArray): ByteArray
  @JvmStatic external fun torCall(id: ByteArray, message: ByteArray): ByteArray
  @JvmStatic external fun torClose(id: ByteArray): ByteArray
  @JvmStatic external fun torTextOpen(url: ByteArray): ByteArray
  @JvmStatic external fun torTextSend(id: ByteArray, frame: ByteArray): ByteArray
  @JvmStatic external fun torTextNext(id: ByteArray, wait: ByteArray): ByteArray
  @JvmStatic external fun torTextClose(id: ByteArray): ByteArray
  @JvmStatic external fun netOpen(head: ByteArray): ByteArray
  @JvmStatic external fun netWrite(id: ByteArray, bytes: ByteArray): ByteArray
  @JvmStatic external fun netRead(id: ByteArray, wait: ByteArray): ByteArray
  @JvmStatic external fun netClose(id: ByteArray): ByteArray
  @JvmStatic external fun nostrSecret(): ByteArray
  @JvmStatic external fun nostrPublic(secret: ByteArray): ByteArray
  @JvmStatic external fun nostrWrap(to: ByteArray, bytes: ByteArray, now: ByteArray): ByteArray
  @JvmStatic external fun nostrUnwrap(secret: ByteArray, event: ByteArray): ByteArray
  @JvmStatic external fun matrix(request: ByteArray): ByteArray
  @JvmStatic external fun xmpp(request: ByteArray): ByteArray
  @JvmStatic external fun nostrChat(request: ByteArray): ByteArray
}
