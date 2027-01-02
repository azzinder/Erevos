// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// The app's screens (expo-router), for the checks: where one is asked to open is only kept.
export const asked: unknown[] = [];
const open = (href: unknown): void => void asked.push(href);
export const router = { push: open, replace: open, navigate: open, back: (): void => undefined, canGoBack: (): boolean => false };
export const useRouter = () => router;
export const useLocalSearchParams = (): Record<string, string> => ({});
export const useFocusEffect = (): void => undefined;
