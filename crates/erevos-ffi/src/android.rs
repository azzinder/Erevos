// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//! JNI entry points for the Android app's ErevosCoreNative object
//! (app/modules/erevos-core). Each one converts the byte arrays, calls the
//! function of the same name in lib.rs, and turns an error, or a panic, into
//! an IllegalArgumentException, which reaches JavaScript as a rejected promise.
//! What passes through here is wiped after the call: it may be a key.

use std::panic::{catch_unwind, AssertUnwindSafe};

use jni::objects::{JByteArray, JClass};
use jni::sys::{jbyteArray, jint, jstring};
use jni::JNIEnv;
use zeroize::Zeroizing;

fn guarded<T>(call: impl FnOnce() -> crate::Result<T>) -> crate::Result<T> {
    catch_unwind(AssertUnwindSafe(call)).unwrap_or_else(|_| Err("the Erevos core failed".to_string()))
}

fn throw(env: &mut JNIEnv, message: String) {
    let _ = env.throw_new("java/lang/IllegalArgumentException", message);
}

fn hand_back(env: &mut JNIEnv, result: crate::Result<Vec<u8>>) -> jbyteArray {
    match result.map(Zeroizing::new).and_then(|bytes| env.byte_array_from_slice(&bytes).map_err(|e| e.to_string())) {
        Ok(array) => array.into_raw(),
        Err(message) => {
            throw(env, message);
            std::ptr::null_mut()
        }
    }
}

macro_rules! bytes_call {
    ($java:ident => $call:path, $($arg:ident),*) => {
        #[no_mangle]
        pub extern "system" fn $java<'a>(mut env: JNIEnv<'a>, _class: JClass<'a>, $($arg: JByteArray<'a>),*) -> jbyteArray {
            let result = guarded(|| {
                $(let $arg = Zeroizing::new(env.convert_byte_array(&$arg).map_err(|e| e.to_string())?);)*
                $call($(&$arg),*)
            });
            hand_back(&mut env, result)
        }
    };
}

#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_accountNew<'a>(
    mut env: JNIEnv<'a>,
    _class: JClass<'a>,
) -> jbyteArray {
    let result = guarded(|| Ok(crate::account_new()));
    hand_back(&mut env, result)
}

bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_accountBundle => crate::account_bundle, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_accountIdentity => crate::account_identity, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_bundleIdentity => crate::bundle_identity, bundle);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_accountSign => crate::account_sign, account, context, message);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_bundleVerify => crate::bundle_verify, bundle, context, message, signature);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_accountSignPq => crate::account_sign_pq, account, context, message);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_accountPqKey => crate::account_pq_key, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_pqKeyOf => crate::pq_key_of, identity, statement);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_pqVerify => crate::pq_verify, key, context, message, signature);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_accountBind => crate::account_bind, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_bundleBound => crate::bundle_bound, bundle, signature);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_couponBlind => crate::coupon_blind, spki, nonce);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_couponFinalize => crate::coupon_finalize, spki, blind_signature, secret, randomizer, nonce);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationStart => crate::conversation_start, account, bundle, plaintext);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationAccept => crate::conversation_accept, account, packet);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationAcceptAny => crate::conversation_accept_any, account, prekeys, packet);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_accountPrekeys => crate::account_prekeys, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationSeal => crate::conversation_seal, conversation, plaintext);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationOpen => crate::conversation_open, conversation, packet);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationPeer => crate::conversation_peer, conversation);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationRestored => crate::conversation_restored, conversation);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationHold => crate::conversation_hold, conversation);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationEnablePq => crate::conversation_enable_pq, conversation);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_conversationPq => crate::conversation_pq, conversation);
// The storage keys (src/file_keys.rs): what the app's files are sealed with, kept in the core.
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyAdd => crate::file_key_add, key);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyNew => crate::file_key_new, nothing);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyOut => crate::file_key_out, number);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyKeep => crate::file_key_keep, number);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeySeal => crate::file_key_seal, number, data);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyOpen => crate::file_key_open, number, sealed);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyHash => crate::file_key_hash, number, label);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyFrom => crate::file_key_from, number, label);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyHkdf => crate::file_key_hkdf, number, info);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeySlotOpen => crate::file_key_slot_open, k, salt, cost, check, sealed);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeySlotSeal => crate::file_key_slot_seal, number, k, salt, cost);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyListOpen => crate::file_key_list_open, number, sealed, count);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeyListSeal => crate::file_key_list_seal, number, numbers);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeysClose => crate::file_keys_close, nothing);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_fileKeysWipe => crate::file_keys_wipe, nothing);
// The vault (src/vault.rs): secret keys kept in the core while a space is open.
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultOpen => crate::vault_open, storage_key);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultOpenKept => crate::vault_open_kept, number);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultClose => crate::vault_close, vault);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultCloseAll => crate::vault_close_all, nothing);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultForget => crate::vault_forget, handle);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountNew => crate::vault_account_new, vault);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountLoad => crate::vault_account_load, vault, sealed);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountImport => crate::vault_account_import, vault, secret);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountBundle => crate::vault_account_bundle, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountIdentity => crate::vault_account_identity, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountSign => crate::vault_account_sign, account, context, message);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountSignPq => crate::vault_account_sign_pq, account, context, message);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountPqKey => crate::vault_account_pq_key, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountBind => crate::vault_account_bind, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountPacketKey => crate::vault_account_packet_key, account, identity);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultAccountPrekeys => crate::vault_account_prekeys, account);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultPrekeysImport => crate::vault_prekeys_import, account, secret);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationLoad => crate::vault_conversation_load, vault, sealed);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationImport => crate::vault_conversation_import, vault, secret);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationStart => crate::vault_conversation_start, account, bundle, plaintext);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationAccept => crate::vault_conversation_accept, account, packet);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationAcceptAny => crate::vault_conversation_accept_any, account, prekeys, packet);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationSeal => crate::vault_conversation_seal, conversation, plaintext);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationOpen => crate::vault_conversation_open, conversation, packet);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationRestored => crate::vault_conversation_restored, conversation);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationHold => crate::vault_conversation_hold, conversation);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationEnablePq => crate::vault_conversation_enable_pq, conversation);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationPq => crate::vault_conversation_pq, conversation);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationPeer => crate::vault_conversation_peer, conversation);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultConversationReseal => crate::vault_conversation_reseal, from, sealed, to);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultGroupNew => crate::vault_group_new, vault, about);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultGroupImport => crate::vault_group_import, vault, state);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultGroupExport => crate::vault_group_export, vault, sealed);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vaultGroup => crate::vault_group, vault, call, sealed, args);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_firstMessageId => crate::first_message_id, packet);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_importChats => crate::import_chats, name, data);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_relaySeal => crate::relay_seal, relay_key, sender_id, message);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_sealPublic => crate::seal_public, secret);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_pairStart => crate::pair_start, code, channel, session);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_pairFinish => crate::pair_finish, secret, session, started, answered, own_started);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_pairConfirm => crate::pair_confirm, key, started);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_pairConfirmed => crate::pair_confirmed, key, started, tag);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_voiceChange => crate::voice_change, pcm, rate, kind);
#[cfg(feature = "speech")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_speechText => crate::speech_text, path, pcm, rate, language);
#[cfg(feature = "speech")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_speechLetGo => crate::speech_let_go, nothing);
#[cfg(feature = "speech")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_translateText => crate::translate_text, path, from, to, text);
#[cfg(feature = "speech")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_translateLetGo => crate::translate_let_go, nothing);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_sealOpen => crate::seal_open, secret, sealed);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_relayChannelKeys => crate::relay_channel_keys, relay_key, secret, answer);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_channelCrypt => crate::channel_crypt, key, count, seal, data);

// The Android app's watcher (modules/erevos-call WatchService), in a process of its own: it opens a
// channel to a relay and asks it what came, with these alone.
bytes_call!(Java_expo_modules_erevoscall_WatchNative_sealPublic => crate::seal_public, secret);
bytes_call!(Java_expo_modules_erevoscall_WatchNative_relayChannelKeys => crate::relay_channel_keys, relay_key, secret, answer);
bytes_call!(Java_expo_modules_erevoscall_WatchNative_channelCrypt => crate::channel_crypt, key, count, seal, data);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_relayPqKey => crate::relay_pq_key, relay_key, secret, answer);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_hardKey => crate::hard_key, input, salt, cost);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_pbkdf2Sha256 => crate::pbkdf2_sha256, password, salt, cost);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_signatureVerify => crate::signature_verify, key, message, signature);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupNew => crate::group_new, about);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupKeyPackage => crate::group_key_package, state);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupSetAbout => crate::group_set_about, state, about);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupCreate => crate::group_create, state);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupAdd => crate::group_add, state, id, key_package);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupRemove => crate::group_remove, state, id, leaf);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupCommitPending => crate::group_commit_pending, state, id);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupJoin => crate::group_join, state, welcome);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupSeal => crate::group_seal, state, id, text);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupLeave => crate::group_leave, state, id);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupForget => crate::group_forget, state, id);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupMembers => crate::group_members, state, id);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupOf => crate::group_of, message);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupOpen => crate::group_open, state, message);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupNewSigner => crate::group_new_signer, state);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupKeyPackageAs => crate::group_key_package_as, state, key, about);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupCreatePublic => crate::group_create_public, state, key, about, rules);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupRules => crate::group_rules, state, id);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupCommit => crate::group_commit, state, id, key_packages, removes, rules);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupPackageAbout => crate::group_package_about, key_package);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupEpoch => crate::group_epoch, message);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupRenewal => crate::group_renewal, state, id, about);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupRenew => crate::group_renew, state, id, leaf, key_package);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupSelfUpdate => crate::group_self_update, state, id);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupSelfUpdateAs => crate::group_self_update_as, state, id, about);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupRejoin => crate::group_rejoin, state, id, welcome);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupKeyPackagePq => crate::group_key_package_pq, state);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupCreatePq => crate::group_create_pq, state);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupPq => crate::group_pq, state, id);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupMove => crate::group_move, state, id, key_packages);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupJoinMoved => crate::group_join_moved, state, id, welcome);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupJoinAs => crate::group_join_as, state, id, welcome);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupKeyPackageAsPq => crate::group_key_package_as_pq, state, key, about);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupCreatePublicPq => crate::group_create_public_pq, state, key, about, rules);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupGrow => crate::group_grow, state, id, key_packages);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupJoinPublicAs => crate::group_join_public_as, state, id, welcome);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupRenewalPq => crate::group_renewal_pq, state, id, about);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupSettle => crate::group_settle, state, id);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_groupIn => crate::group_in, state, message);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torStart => crate::tor::start, state_dir, cache_dir, bridges, transports, via);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torOpen => crate::tor::open, url, token);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torOpenChannel => crate::tor::open_channel, url);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torOpenOn => crate::tor::open_on, url, token, way, channel);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torCall => crate::tor::call, id, message);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torClose => crate::tor::close, id);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torRequest => crate::tor::request, url, token, message);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torHttp => crate::tor::http, head, body);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_sftp => crate::tor::sftp, head, body);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_sftpKey => crate::tor::sftp_key, of);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torTextOpen => crate::tor::text_open, url);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torTextSend => crate::tor::text_send, id, frame);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torTextNext => crate::tor::text_next, id, wait);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_torTextClose => crate::tor::text_close, id);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_netOpen => crate::tor::net_open, head);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_netWrite => crate::tor::net_write, id, bytes);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_netRead => crate::tor::net_read, id, wait);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_netClose => crate::tor::net_close, id);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_nostrSecret => crate::nostr::secret,);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_nostrPublic => crate::nostr::public, secret);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_nostrWrap => crate::nostr::wrap, to, bytes, now);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_nostrUnwrap => crate::nostr::unwrap, secret, event);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_matrix => crate::matrix, request);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_xmpp => crate::xmpp, request);
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_nostrChat => crate::nostr_chat, request);

#[cfg(feature = "tor")]
#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_torStatus<'a>(mut env: JNIEnv<'a>, _class: JClass<'a>) -> jstring {
    match guarded(|| Ok(crate::tor::status())).and_then(|text| env.new_string(text).map_err(|e| e.to_string())) {
        Ok(text) => text.into_raw(),
        Err(message) => {
            throw(&mut env, message);
            std::ptr::null_mut()
        }
    }
}

#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vpnStart => crate::vpn::start, settings);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vpnSeen => crate::vpn::seen, ask);
#[cfg(feature = "tor")]
bytes_call!(Java_expo_modules_erevoscore_ErevosCoreNative_vpnForward => crate::vpn::forward, ask);

#[cfg(feature = "tor")]
#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_vpnStatus<'a>(mut env: JNIEnv<'a>, _class: JClass<'a>) -> jstring {
    match guarded(|| Ok(crate::vpn::status())).and_then(|text| env.new_string(text).map_err(|e| e.to_string())) {
        Ok(text) => text.into_raw(),
        Err(message) => {
            throw(&mut env, message);
            std::ptr::null_mut()
        }
    }
}

#[cfg(feature = "tor")]
#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_vpnAgain<'a>(_env: JNIEnv<'a>, _class: JClass<'a>) {
    let _ = guarded(|| {
        crate::vpn::again();
        Ok(())
    });
}

#[cfg(feature = "tor")]
#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_vpnStop<'a>(_env: JNIEnv<'a>, _class: JClass<'a>) {
    let _ = guarded(|| {
        crate::vpn::stop();
        Ok(())
    });
}

#[cfg(feature = "tor")]
#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_torStop<'a>(_env: JNIEnv<'a>, _class: JClass<'a>) {
    let _ = guarded(|| {
        crate::tor::stop();
        Ok(())
    });
}

#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_packetKind<'a>(
    env: JNIEnv<'a>,
    _class: JClass<'a>,
    packet: JByteArray<'a>,
) -> jint {
    let packet = env.convert_byte_array(&packet).unwrap_or_default();
    guarded(|| Ok(crate::packet_kind(&packet))).map_or(0, jint::from)
}

#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_safetyNumber<'a>(
    mut env: JNIEnv<'a>,
    _class: JClass<'a>,
    ours: JByteArray<'a>,
    theirs: JByteArray<'a>,
) -> jstring {
    let result = guarded(|| {
        let ours = env.convert_byte_array(&ours).map_err(|e| e.to_string())?;
        let theirs = env.convert_byte_array(&theirs).map_err(|e| e.to_string())?;
        crate::safety_number(&ours, &theirs)
    })
    .and_then(|text| env.new_string(text).map_err(|e| e.to_string()));
    match result {
        Ok(text) => text.into_raw(),
        Err(message) => {
            throw(&mut env, message);
            std::ptr::null_mut()
        }
    }
}

// A call's frames encrypted again (crate::call_frames): a new encryptor (`seals`) or decryptor for
// WebRTC's C++, with one reference, or 0 where it cannot be (a 32-bit phone, a key not 32 bytes).
#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_callFramesMake<'a>(
    env: JNIEnv<'a>,
    _class: JClass<'a>,
    key: JByteArray<'a>,
    seals: jni::sys::jboolean,
    connection: jni::sys::jint,
) -> jni::sys::jlong {
    let Ok(key) = env.convert_byte_array(&key) else { return 0 };
    #[cfg(target_pointer_width = "64")]
    {
        catch_unwind(AssertUnwindSafe(|| crate::call_frames::native::make(&key, seals != 0, connection))).unwrap_or(0)
    }
    #[cfg(not(target_pointer_width = "64"))]
    {
        let _ = (key, seals, connection);
        0
    }
}

// Lets go of the reference callFramesMake gave, once WebRTC took its own.
#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_callFramesLetGo<'a>(_env: JNIEnv<'a>, _class: JClass<'a>, crypt: jni::sys::jlong) {
    #[cfg(target_pointer_width = "64")]
    // SAFETY: Java passes back only what callFramesMake returned, once.
    unsafe {
        crate::call_frames::native::let_go(crypt)
    }
    #[cfg(not(target_pointer_width = "64"))]
    let _ = crypt;
}

// The sound of the call of a connection, taped while it is recorded (crate::call_tape): begins, is
// fetched, and ends; null when it is not taped.
#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_callTapeStart<'a>(_env: JNIEnv<'a>, _class: JClass<'a>, connection: jni::sys::jint) -> jni::sys::jboolean {
    catch_unwind(|| crate::call_tape::start(connection)).unwrap_or(false).into()
}

#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_callTapeTake<'a>(env: JNIEnv<'a>, _class: JClass<'a>, connection: jni::sys::jint) -> jni::sys::jbyteArray {
    taped(&env, catch_unwind(|| crate::call_tape::take(connection)).unwrap_or(None))
}

#[no_mangle]
pub extern "system" fn Java_expo_modules_erevoscore_ErevosCoreNative_callTapeStop<'a>(env: JNIEnv<'a>, _class: JClass<'a>, connection: jni::sys::jint) -> jni::sys::jbyteArray {
    taped(&env, catch_unwind(|| crate::call_tape::stop(connection)).unwrap_or(None))
}

fn taped(env: &JNIEnv, got: Option<Vec<u8>>) -> jni::sys::jbyteArray {
    use zeroize::Zeroize;
    let Some(mut got) = got else { return std::ptr::null_mut() };
    let made = env.byte_array_from_slice(&got).map(|a| a.into_raw()).unwrap_or(std::ptr::null_mut());
    got.zeroize();
    made
}
