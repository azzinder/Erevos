// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

//go:build android

package main

/*
#include <jni.h>
#include <stdlib.h>

static char *erevos_bytes(JNIEnv *env, jbyteArray array) {
	jsize n = (*env)->GetArrayLength(env, array);
	char *out = malloc(n + 1);
	if (!out) return NULL;
	(*env)->GetByteArrayRegion(env, array, 0, n, (jbyte *)out);
	out[n] = 0;
	return out;
}

static jbyteArray erevos_array(JNIEnv *env, const char *bytes, jsize n) {
	jbyteArray array = (*env)->NewByteArray(env, n);
	if (array) (*env)->SetByteArrayRegion(env, array, 0, n, (const jbyte *)bytes);
	return array;
}
*/
import "C"

import "unsafe"

// ErevosTransports.start (ErevosCoreModule.kt): the transports' SOCKS ports, one line each, or
// "error <what>" when they could not start.
//
//export Java_expo_modules_erevoscore_ErevosTransports_start
func Java_expo_modules_erevoscore_ErevosTransports_start(env *C.JNIEnv, _ C.jclass, stateDir C.jbyteArray) C.jbyteArray {
	dir := C.erevos_bytes(env, stateDir)
	if dir == nil {
		// cgo takes JNI's references for numbers (uintptr): 0 is null.
		return 0
	}
	defer C.free(unsafe.Pointer(dir))
	out, err := start(C.GoString(dir))
	if err != nil {
		out = "error " + err.Error()
	}
	text := C.CString(out)
	defer C.free(unsafe.Pointer(text))
	return C.erevos_array(env, text, C.jsize(len(out)))
}

// ErevosTransports.via (ErevosCoreModule.kt): the VPN's door as a SOCKS5 address, or empty.
//
//export Java_expo_modules_erevoscore_ErevosTransports_via
func Java_expo_modules_erevoscore_ErevosTransports_via(env *C.JNIEnv, _ C.jclass, door C.jbyteArray) {
	text := C.erevos_bytes(env, door)
	if text == nil {
		return
	}
	defer C.free(unsafe.Pointer(text))
	setVia(C.GoString(text))
}

// ErevosTransports.soarStart (ErevosCoreModule.kt): the DNS road (soar.go) for its settings
// (JSON), as "127.0.0.1:<port> <secret>", or "error <what>" when it could not start.
//
//export Java_expo_modules_erevoscore_ErevosTransports_soarStart
func Java_expo_modules_erevoscore_ErevosTransports_soarStart(env *C.JNIEnv, _ C.jclass, conf C.jbyteArray) C.jbyteArray {
	text := C.erevos_bytes(env, conf)
	if text == nil {
		return 0
	}
	defer C.free(unsafe.Pointer(text))
	out, err := soarStart(C.GoString(text))
	if err != nil {
		out = "error " + err.Error()
	}
	answer := C.CString(out)
	defer C.free(unsafe.Pointer(answer))
	return C.erevos_array(env, answer, C.jsize(len(out)))
}

// ErevosTransports.soarStop (ErevosCoreModule.kt): the DNS road stops, if it runs.
//
//export Java_expo_modules_erevoscore_ErevosTransports_soarStop
func Java_expo_modules_erevoscore_ErevosTransports_soarStop(env *C.JNIEnv, _ C.jclass) {
	soarStop()
}
