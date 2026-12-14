// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { BackHandler, FlatList, Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { immichAlbums, immichFolder, immichFolders, immichPage, immichPicture, playImmichVideo, type ImmichWho } from '../lib/collection-immich';
import { memoryUri, onCollectionMemoryDropped, releaseMemoryUri } from '../lib/collection-memory';
import { playTime } from '../lib/collection-play';
import { copyText } from '../lib/clipboard';
import { locale, t } from '../lib/i18n';
import { throughTor } from '../lib/relay';
import { IMMICH_PIN, insideFolder, type ImmichAlbum, type ImmichAsset } from '../lib/immich-api';
import { beginImmichSignIn, CAN_IMMICH_LOCKED, IMMICH_BACK, endImmichSession, immichHasPin, immichLockedPage, ImmichLockedAgain, immichSession, immichSignInWays, ImmichSignedOut, lockImmichSession, restoreImmichSessions, signInWithPassword, unlockImmich, watchImmichSessions } from '../lib/immich-session';
import type { CollectionImmich } from '../lock/collection-data';
import { space, withAlpha } from '../theme/colors';
import { useColors } from '../theme/context';
import { VideoScreen } from './collection-player';
import { BackIcon, FolderIcon, PhotoIcon, VideoIcon } from './icons';
import { Button, Chip, Input, Text } from './ui';
import { ScreenModal } from './behind-lock';

// The Collection's Immich tab (Collection settings, Show Immich in the Collection;
// lib/collection-immich.ts): the photos and videos on the owner's Immich server, newest first, a
// page at a time as the grid scrolls, each small picture fetched as it shows. Albums shows the
// server's albums, the owner's and those shared with them, and one's photos and videos; Folders
// walks the folders the server's files lie in, as Immich's own Folders does. A tap shows a photo
// whole, as Immich made it to be shown (its preview), or plays a video from the server
// (VideoScreen), the API key going only to the server. Locked shows the photos and videos the
// owner locked in Immich, after signing in in the browser and typing the PIN each time
// (lib/immich-session.ts): leaving it ends that session. All of it is held in memory only, never
// written on this phone, and goes as the Collection closes, the space locks or the panic button is
// pressed. Through Tor as the place's own Immich Tor switch and the space's Tor way say. Nothing
// on the server is changed from here.

// The most small pictures held at once: past them, the first fetched go.
const MOST_PICTURES = 300;
// How many are fetched at the same time.
const AT_ONCE = 6;

const pictures = new Map<string, string>();
const fetching = new Map<string, Promise<string | null>>();
// Counts each time the pictures held went, so one fetched before is not kept after.
let generation = 0;
let running = 0;
const queue: (() => void)[] = [];

/** The small pictures of the Immich tab go from memory: as the Collection closes, or the space locks. */
export function dropImmichPictures(): void {
  generation++;
  for (const uri of pictures.values()) releaseMemoryUri(uri);
  pictures.clear();
  fetching.clear();
}

onCollectionMemoryDropped(dropImmichPictures);

async function inTurn<T>(job: () => Promise<T>): Promise<T> {
  if (running >= AT_ONCE) await new Promise<void>((go) => queue.push(go));
  running++;
  try {
    return await job();
  } finally {
    running--;
    queue.shift()?.();
  }
}

// The small picture of `id`, held in memory as an address to show: null when the server has none.
function pictureOf(immich: ImmichWho, tor: boolean, id: string): Promise<string | null> {
  const held = pictures.get(id);
  if (held) return Promise.resolve(held);
  const going = fetching.get(id);
  if (going) return going;
  const mine = generation;
  const run = inTurn(() => (mine === generation ? immichPicture(immich, tor, id, 'thumbnail') : Promise.resolve(null)))
    .then((picture) => {
      if (!picture || mine !== generation) return null;
      const uri = memoryUri(picture.bytes, picture.mime);
      picture.bytes.fill(0);
      pictures.set(id, uri);
      for (const [old, oldUri] of pictures) {
        if (pictures.size <= MOST_PICTURES) break;
        pictures.delete(old);
        releaseMemoryUri(oldUri);
      }
      return uri;
    })
    .finally(() => {
      if (fetching.get(id) === run) fetching.delete(id);
    });
  fetching.set(id, run);
  return run;
}

const dayOf = (ms: number) => (ms > 0 ? new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/** What the Immich tab shows: everything newest first, the server's albums, the folders its files lie in, or the photos locked there. */
type View3 = 'all' | 'albums' | 'folders' | 'locked';

// One square of the grid: a photo or video, an album, or a folder.
type Cell = { kind: 'asset'; asset: ImmichAsset } | { kind: 'album'; album: ImmichAlbum } | { kind: 'folder'; name: string };

const keyOf = (cell: Cell) => (cell.kind === 'asset' ? cell.asset.id : cell.kind === 'album' ? `album:${cell.album.id}` : `folder:${cell.name}`);

export function ImmichList({
  header,
  immich,
  tor,
  options,
  side,
  bottom,
  lockedOk,
  openLocked = 0,
}: {
  header: ReactElement;
  immich: CollectionImmich;
  /** Only through Tor (the place's Collection.immichTor). */
  tor: boolean;
  /** How a video plays: as the place's Collection settings say. */
  options: { showTitle: boolean; stopOnLock: boolean };
  /** A small picture's side. */
  side: number;
  bottom: number;
  /** Whether the locked photos may be asked for here (lib/immich-session.ts): on Android, not in the hidden chats' Collection. */
  lockedOk: boolean;
  /** Counts each time the browser came back from signing in to Immich: the tab opens at the locked photos. */
  openLocked?: number;
}) {
  const colors = useColors();
  const [view, setView] = useState<View3>(openLocked > 0 && lockedOk && CAN_IMMICH_LOCKED ? 'locked' : 'all');
  useEffect(() => {
    if (openLocked > 0 && lockedOk && CAN_IMMICH_LOCKED) setView('locked');
  }, [openLocked, lockedOk]);
  // The album open, and the folder open as its parts ([] at the top).
  const [album, setAlbum] = useState<ImmichAlbum | null>(null);
  const [path, setPath] = useState<string[]>([]);
  const [albums, setAlbums] = useState<ImmichAlbum[]>([]);
  // The server's folders as it writes them: null until asked.
  const [folders, setFolders] = useState<string[] | null>(null);
  // The server those folders are of: another one (the address or key changed) asks its own.
  const foldersOf = useRef<{ url: string; key: string } | null>(null);
  const [assets, setAssets] = useState<ImmichAsset[]>([]);
  // The next page to fetch (from 1), null at the end.
  const [next, setNext] = useState<number | null>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [showing, setShowing] = useState<ImmichAsset | null>(null);
  const [watching, setWatching] = useState(false);
  // Counts each fetch from the start, so an answer to one before is not taken.
  const run = useRef(0);
  const server = useMemo(() => ({ url: immich.url, key: immich.key }), [immich.url, immich.key]);
  // The session for the locked photos while there is one (lib/immich-session.ts), whether the PIN
  // opened them, and the PIN being typed, which is not kept.
  const [session, setSession] = useState<string | null>(() => immichSession(immich.url));
  useEffect(() => {
    setSession(immichSession(immich.url));
    const stop = watchImmichSessions(() => setSession(immichSession(immich.url)));
    // The session the space kept: then only the PIN is asked.
    if (lockedOk) void restoreImmichSessions().catch(() => undefined);
    return stop;
  }, [immich.url, lockedOk]);
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [signing, setSigning] = useState(false);
  // The Immich account's email and password, while typed: sent only to the server, then forgotten.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Whether the owner said, this once, that the browser may open Immich's sign-in page straight
  // while everything else for Immich goes only through Tor.
  const [browserOk, setBrowserOk] = useState(false);
  // How the server lets its users sign in: null until asked.
  const [ways, setWays] = useState<{ password: boolean; oauth: boolean } | null>(null);
  const locked = view === 'locked';
  // Who asks the server: with the session for the locked photos, else with the API key.
  const who = useMemo<ImmichWho>(() => (locked && session ? { ...server, session } : server), [locked, session, server]);
  const inside = useMemo(() => insideFolder(folders ?? [], path), [folders, path]);
  const paged = view === 'all' || locked || (view === 'albums' && album !== null);

  // What shows now, from its start (`page` 1, `again` to ask the server's lists anew) or its next page.
  const load = useCallback(
    async (page: number, again = false) => {
      const mine = page === 1 ? ++run.current : run.current;
      setLoading(true);
      setError('');
      try {
        if (view === 'locked') {
          if (!session || !unlocked) {
            setAssets([]);
            setNext(null);
            return;
          }
          const got = await immichLockedPage({ ...server, session }, tor, page);
          if (mine !== run.current) return;
          setAssets((was) => {
            const kept = page === 1 ? [] : was;
            const seen = new Set(kept.map((a) => a.id));
            return [...kept, ...got.assets.filter((a) => !seen.has(a.id))];
          });
          setNext(got.next);
        } else if (view === 'albums' && !album) {
          const got = await immichAlbums(server, tor);
          if (mine !== run.current) return;
          setAlbums(got);
          setAssets([]);
          setNext(null);
        } else if (view === 'folders') {
          const all = folders && !again && foldersOf.current === server ? folders : await immichFolders(server, tor);
          if (mine !== run.current) return;
          foldersOf.current = server;
          if (all !== folders) setFolders(all);
          const own = insideFolder(all, path).own;
          const got = own === null ? [] : await immichFolder(server, tor, own);
          if (mine !== run.current) return;
          setAssets(got);
          setNext(null);
        } else {
          const got = await immichPage(server, tor, page, album?.id);
          if (mine !== run.current) return;
          setAssets((was) => {
            const kept = page === 1 ? [] : was;
            const seen = new Set(kept.map((a) => a.id));
            return [...kept, ...got.assets.filter((a) => !seen.has(a.id))];
          });
          setNext(got.next);
        }
      } catch (e) {
        // The server locked them again, or the session is gone: the PIN, or a new sign-in, opens them.
        if (e instanceof ImmichLockedAgain || e instanceof ImmichSignedOut) {
          if (e instanceof ImmichSignedOut) endImmichSession(server.url);
          setUnlocked(false);
          setAssets([]);
          setNote(e.message);
        } else if (mine === run.current) setError((e instanceof Error ? e.message : String(e)).split('\n')[0]);
      } finally {
        if (mine === run.current) setLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [server, tor, view, album?.id, path, session, unlocked],
  );

  // Another server (its address or key changed while this shows): nothing of the one before stays,
  // and what was open there is closed.
  const shownFor = useRef(server);
  useEffect(() => {
    if (shownFor.current === server) return;
    shownFor.current = server;
    setAlbums([]);
    setFolders(null);
    setAlbum(null);
    setPath([]);
    setShowing(null);
    setUnlocked(false);
  }, [server]);

  // Leaving the locked photos, or the tab, locks them again at the server (the session stays, so the
  // PIN alone opens them next time), and what showed of them goes from memory.
  useEffect(() => {
    if (!locked) return;
    const url = server.url;
    return () => {
      lockImmichSession(url);
      dropImmichPictures();
      setUnlocked(false);
      setPin('');
      setPassword('');
      setEmail('');
      setBrowserOk(false);
      setShowing(null);
      setWatching(false);
    };
  }, [locked, server.url]);

  // How the server lets its users sign in, asked once the locked photos are chosen with no session.
  useEffect(() => {
    if (!locked || session || ways) return;
    let live = true;
    void immichSignInWays(server, tor).then((got) => live && setWays(got));
    return () => {
      live = false;
    };
  }, [locked, session, ways, server, tor]);
  useEffect(() => setWays(null), [server]);

  // Signs in with the Immich account's email and password: they go only to the server, and are forgotten here.
  async function signInHere() {
    if (signing || !email.trim() || !password) return;
    setNote('');
    setSigning(true);
    try {
      await signInWithPassword(server, tor, email, password);
    } catch (e) {
      setNote((e instanceof Error ? e.message : String(e)).split('\n')[0]);
    } finally {
      setPassword('');
      setSigning(false);
    }
  }

  // Opens Immich's sign-in page in the browser, which comes back to app/immich-callback.tsx. The
  // browser goes straight, never through Tor: where everything for Immich goes only through Tor (the
  // place's switch, or the space on INVISIBLE), the owner is asked first, each time.
  async function signIn() {
    if (signing) return;
    if ((tor || throughTor()) && !browserOk) {
      setBrowserOk(true);
      return;
    }
    setBrowserOk(false);
    setNote('');
    setSigning(true);
    try {
      await Linking.openURL(await beginImmichSignIn(server, tor, false));
    } catch (e) {
      setNote((e instanceof Error ? e.message : String(e)).split('\n')[0]);
    } finally {
      setSigning(false);
    }
  }

  // Opens the locked photos with the PIN typed: it goes only to the server, and is forgotten here.
  async function unlock() {
    if (!session || signing || !IMMICH_PIN.test(pin)) return;
    setNote('');
    setSigning(true);
    const at = { ...server, session };
    try {
      if (!(await immichHasPin(at, tor))) throw new Error(t('You have no PIN in Immich yet. Set one there first, in Account Settings.'));
      await unlockImmich(at, tor, pin);
      setUnlocked(true);
    } catch (e) {
      if (e instanceof ImmichSignedOut) endImmichSession(server.url);
      setNote((e instanceof Error ? e.message : String(e)).split('\n')[0]);
    } finally {
      setPin('');
      setSigning(false);
    }
  }

  useEffect(() => {
    setAssets([]);
    setNext(paged ? 1 : null);
    void load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  // What was held in memory went (the space locked): nothing stays over the window.
  useEffect(
    () =>
      onCollectionMemoryDropped(() => {
        setShowing(null);
        setWatching(false);
      }),
    [],
  );

  // One step back: out of the album, or up a folder.
  const deep = album !== null || (view === 'folders' && path.length > 0);
  const up = useCallback(() => {
    if (album) setAlbum(null);
    else setPath((was) => was.slice(0, -1));
  }, [album]);
  useEffect(() => {
    if (!deep) return;
    const held = BackHandler.addEventListener('hardwareBackPress', () => {
      up();
      return true;
    });
    return () => held.remove();
  }, [deep, up]);

  function choose(nextView: View3) {
    if (nextView === view && !deep) return;
    setNote('');
    setAlbum(null);
    setPath([]);
    setView(nextView);
  }

  async function open(asset: ImmichAsset) {
    setNote('');
    if (!asset.video) return setShowing(asset);
    try {
      await playImmichVideo(who, tor, asset, options);
      setWatching(true);
    } catch (e) {
      setNote((e instanceof Error ? e.message : String(e)).split('\n')[0]);
    }
  }

  const more = () => {
    if (paged && !loading && !error && next !== null && assets.length > 0) void load(next);
  };

  const cells = useMemo<Cell[]>(() => {
    const of = assets.map((asset): Cell => ({ kind: 'asset', asset }));
    if (view === 'albums' && !album) return albums.map((one): Cell => ({ kind: 'album', album: one }));
    if (view === 'folders') return [...inside.folders.map((name): Cell => ({ kind: 'folder', name })), ...of];
    return of;
  }, [assets, albums, album, view, inside.folders]);

  const where = album ? album.name || t('Album') : path.join(' / ');
  const empty =
    locked ? (unlocked ? t('No locked photos or videos on the Immich server.') : '') : view === 'albums' ? (album ? t('This album is empty.') : t('No albums on the Immich server yet.')) : view === 'folders' ? (path.length ? t('This folder is empty.') : t('No folders on the Immich server yet.')) : t('No photos or videos on the Immich server yet.');

  return (
    <>
      <FlatList
        data={cells}
        keyExtractor={keyOf}
        numColumns={3}
        columnWrapperStyle={styles.row}
        ListHeaderComponent={
          <View>
            {header}
            <View accessibilityRole="tablist" style={styles.views}>
              <Chip label={t('Everything')} selected={view === 'all'} onPress={() => choose('all')} />
              <Chip label={t('Albums')} selected={view === 'albums'} onPress={() => choose('albums')} />
              <Chip label={t('Folders')} selected={view === 'folders'} onPress={() => choose('folders')} />
              {lockedOk && CAN_IMMICH_LOCKED ? <Chip label={t('Locked')} selected={locked} onPress={() => choose('locked')} /> : null}
            </View>
            {locked && !unlocked ? (
              <View style={styles.lock}>
                <Text variant="caption" tone="muted">
                  {session
                    ? t('Type your Immich PIN. It goes only to the server and is not kept.')
                    : t('Immich shows the photos you locked there only after you sign in and type your PIN. Sign in once, with your Immich email and password or on Immich’s sign-in page in your browser; from then on only the PIN is asked here.')}
                </Text>
                {session ? (
                  <>
                    <Input
                      value={pin}
                      onChangeText={(text) => setPin(text.replace(/[^0-9]/g, '').slice(0, 6))}
                      keyboardType="number-pad"
                      secureTextEntry
                      maxLength={6}
                      autoComplete="off"
                      accessibilityLabel={t('Immich PIN')}
                      placeholder={t('Immich PIN')}
                      onSubmitEditing={() => void unlock()}
                    />
                    <Button title={t('Unlock')} onPress={() => void unlock()} disabled={!IMMICH_PIN.test(pin)} loading={signing} />
                    {/* The session is kept for this space (lib/immich-kept.ts): this ends it, and the browser is asked again next time. */}
                    <Button title={t('Sign out of Immich')} kind="secondary" onPress={() => endImmichSession(server.url)} disabled={signing} />
                  </>
                ) : (
                  <>
                    {ways?.password !== false ? (
                      <>
                        <Input value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" accessibilityLabel={t('Immich email')} placeholder={t('Immich email')} />
                        <Input value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="password" accessibilityLabel={t('Immich password')} placeholder={t('Immich password')} onSubmitEditing={() => void signInHere()} />
                        <Button title={t('Sign in with email and password')} onPress={() => void signInHere()} disabled={!email.trim() || !password} loading={signing} />
                      </>
                    ) : null}
                    {ways?.oauth !== false ? (
                      <>
                        {browserOk ? (
                          <Text variant="caption" color={colors.warning}>
                            {t('Here everything for Immich goes only through Tor, but the browser does not: it opens the sign-in page straight, and that server sees your address. Email and password stay in Tor.')}
                          </Text>
                        ) : null}
                        <Button
                          title={browserOk ? t('Open the browser without Tor') : t('Sign in in the browser')}
                          kind={ways?.password !== false ? 'secondary' : 'primary'}
                          onPress={() => void signIn()}
                          loading={signing}
                        />
                        <Pressable onPress={() => void copyText(IMMICH_BACK).then((done) => done && setNote(t('Copied.')))} accessibilityRole="button" accessibilityHint={t('Copy the link')}>
                          <Text variant="caption" tone="muted">
                            {t('For the browser, your sign-in service (Authentik, say) must allow this address. Tap to copy it:')}
                          </Text>
                          <Text variant="caption" selectable style={styles.address}>
                            {IMMICH_BACK}
                          </Text>
                        </Pressable>
                      </>
                    ) : null}
                  </>
                )}
              </View>
            ) : null}
            {deep ? (
              <Pressable onPress={up} accessibilityRole="button" accessibilityLabel={`${t('Back')}: ${where}`} style={({ pressed }) => [styles.where, pressed && { opacity: 0.7 }]}>
                <BackIcon color={colors.text} size={20} />
                <Text variant="bodyStrong" numberOfLines={2} style={styles.whereName}>
                  {where}
                </Text>
              </Pressable>
            ) : (
              <Text variant="caption" tone="muted" style={styles.about}>
                {locked
                  ? unlocked
                    ? t('The photos and videos you locked in Immich, held in memory only. Leaving them signs Erevos out of Immich.')
                    : ''
                  : t('Photos and videos on your Immich server, newest first. There they are not encrypted; here they are held in memory only.')}
              </Text>
            )}
            {note ? (
              <Pressable onPress={() => setNote('')} accessibilityRole="button" accessibilityLabel={t('Close')}>
                <Text variant="caption" color={colors.warning} style={styles.about}>
                  {note}
                </Text>
              </Pressable>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading || error ? undefined : (
            <Text tone="muted" style={styles.empty}>
              {empty}
            </Text>
          )
        }
        ListFooterComponent={
          error ? (
            <View style={styles.footer}>
              <Text variant="caption" color={colors.warning} style={styles.centered}>
                {error}
              </Text>
              <Button title={t('Try again')} kind="secondary" compact onPress={() => void load(!paged || assets.length === 0 ? 1 : (next ?? 1), true)} />
            </View>
          ) : loading ? (
            <Text variant="caption" tone="muted" style={[styles.footer, styles.centered]}>
              {t('Loading…')}
            </Text>
          ) : undefined
        }
        renderItem={({ item }) =>
          item.kind === 'asset' ? (
            <Thumb immich={who} tor={tor} asset={item.asset} size={side} onOpen={() => void open(item.asset)} />
          ) : item.kind === 'album' ? (
            <AlbumCell immich={server} tor={tor} album={item.album} size={side} onOpen={() => setAlbum(item.album)} />
          ) : (
            <FolderCell name={item.name} size={side} onOpen={() => setPath((was) => [...was, item.name])} />
          )
        }
        onEndReached={more}
        onEndReachedThreshold={1.5}
        refreshing={false}
        onRefresh={() => void load(1, true)}
        contentContainerStyle={{ paddingBottom: bottom }}
        windowSize={7}
        initialNumToRender={12}
      />
      <Shown immich={who} tor={tor} asset={showing} onClose={() => setShowing(null)} />
      <VideoScreen visible={watching} onClose={() => setWatching(false)} />
    </>
  );
}

// An album as a square: the small picture that stands for it, its name and how many it holds.
const AlbumCell = memo(function AlbumCell({ immich, tor, album, size, onOpen }: { immich: ImmichWho; tor: boolean; album: ImmichAlbum; size: number; onOpen: () => void }) {
  const colors = useColors();
  const [uri, setUri] = useState<string | null>(() => (album.cover ? (pictures.get(album.cover) ?? null) : null));
  useEffect(() => {
    if (uri || !album.cover) return;
    let active = true;
    pictureOf(immich, tor, album.cover)
      .then((got) => active && got && setUri(got))
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [album.cover, immich.url, immich.key, tor]);
  const name = album.name || t('Album');
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${t('Album')}: ${name}, ${album.count}`} style={({ pressed }) => [styles.cell, { width: size, height: size, backgroundColor: withAlpha(colors.text, 0.06) }, pressed && { opacity: 0.7 }]}>
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      {!uri ? (
        <View style={styles.icon}>
          <PhotoIcon color={colors.textFaint} size={28} />
        </View>
      ) : null}
      <View style={styles.named}>
        <Text variant="caption" color="#FFFFFF" numberOfLines={2} style={styles.name}>
          {name}
        </Text>
        <Text variant="caption" color="#FFFFFF" style={styles.count}>
          {album.count}
        </Text>
      </View>
    </Pressable>
  );
});

// A folder as a square: its name under a folder's mark.
const FolderCell = memo(function FolderCell({ name, size, onOpen }: { name: string; size: number; onOpen: () => void }) {
  const colors = useColors();
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${t('Folder')}: ${name}`} style={({ pressed }) => [styles.cell, styles.folder, { width: size, height: size, backgroundColor: withAlpha(colors.text, 0.06) }, pressed && { opacity: 0.7 }]}>
      <FolderIcon color={colors.textMuted} size={32} />
      <Text variant="caption" numberOfLines={2} style={styles.centered}>
        {name}
      </Text>
    </Pressable>
  );
});

// One photo's or video's small picture, fetched as it shows; a video says how long it is.
const Thumb = memo(function Thumb({ immich, tor, asset, size, onOpen }: { immich: ImmichWho; tor: boolean; asset: ImmichAsset; size: number; onOpen: () => void }) {
  const colors = useColors();
  const [uri, setUri] = useState<string | null>(() => pictures.get(asset.id) ?? null);
  const [none, setNone] = useState(false);
  useEffect(() => {
    if (uri) return;
    let active = true;
    pictureOf(immich, tor, asset.id)
      .then((got) => {
        if (!active) return;
        if (got) setUri(got);
        else setNone(true);
      })
      .catch(() => active && setNone(true));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset.id, immich.url, immich.key, tor]);
  const label = [asset.name || (asset.video ? t('Video') : t('Photo')), dayOf(asset.at)].filter(Boolean).join(', ');
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.cell, { width: size, height: size, backgroundColor: withAlpha(colors.text, 0.06) }, pressed && { opacity: 0.7 }]}>
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      {!uri && none ? <View style={styles.icon}>{asset.video ? <VideoIcon color={colors.textFaint} size={28} /> : <PhotoIcon color={colors.textFaint} size={28} />}</View> : null}
      {asset.video ? (
        <View style={styles.length}>
          <Text variant="caption" color="#FFFFFF">
            {asset.ms > 0 ? playTime(asset.ms) : '▶'}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
});

// A photo of the server shown whole, as Immich made it to be shown: held in memory while it shows.
function Shown({ immich, tor, asset, onClose }: { immich: ImmichWho; tor: boolean; asset: ImmichAsset | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setUri(null);
    setError('');
    if (!asset) return;
    let active = true;
    let made: string | null = null;
    void immichPicture(immich, tor, asset.id, 'preview')
      .then((picture) => {
        if (!picture) throw new Error(t('Immich has no picture of it to show.'));
        made = memoryUri(picture.bytes, picture.mime);
        picture.bytes.fill(0);
        if (active) setUri(made);
      })
      .catch((e: unknown) => active && setError((e instanceof Error ? e.message : String(e)).split('\n')[0]));
    return () => {
      active = false;
      if (made) releaseMemoryUri(made);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asset?.id, immich.url, immich.key, tor]);
  return (
    <ScreenModal visible={asset !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent supportedOrientations={['portrait', 'landscape-left', 'landscape-right']}>
      <View style={styles.shown}>
        {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="contain" accessibilityIgnoresInvertColors accessibilityLabel={asset?.name} /> : null}
        {!uri ? (
          <Text variant="caption" color="#FFFFFF" style={styles.centered}>
            {error || t('Loading…')}
          </Text>
        ) : null}
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('Back')} hitSlop={8} style={[styles.back, { top: Math.max(space.sm, insets.top) }]}>
          <BackIcon color="#FFFFFF" size={24} />
        </Pressable>
        {asset ? (
          <View style={[styles.caption, { paddingBottom: Math.max(space.md, insets.bottom) }]}>
            <Text variant="caption" color="#FFFFFF" numberOfLines={1}>
              {[asset.name, dayOf(asset.at)].filter(Boolean).join(' · ')}
            </Text>
          </View>
        ) : null}
      </View>
    </ScreenModal>
  );
}

const styles = StyleSheet.create({
  about: { paddingHorizontal: space.md, paddingBottom: space.sm },
  lock: { gap: space.sm, paddingHorizontal: space.md, paddingBottom: space.md },
  address: { fontFamily: 'monospace' },
  views: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: space.md, paddingBottom: space.sm },
  where: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingBottom: space.sm, minHeight: 44 },
  whereName: { flex: 1 },
  named: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingHorizontal: 6, paddingVertical: 4, backgroundColor: 'rgba(0,0,0,0.55)' },
  name: { flex: 1 },
  count: { fontWeight: '700' },
  folder: { alignItems: 'center', justifyContent: 'center', gap: 4, padding: 6 },
  empty: { padding: space.lg, textAlign: 'center' },
  footer: { padding: space.lg, gap: space.sm, alignItems: 'center' },
  centered: { textAlign: 'center' },
  row: { gap: 1, marginBottom: 1 },
  cell: { overflow: 'hidden' },
  icon: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  length: { position: 'absolute', right: 4, bottom: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.55)' },
  shown: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  back: { position: 'absolute', left: space.md, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: space.md, paddingTop: space.sm, backgroundColor: 'rgba(0,0,0,0.45)' },
});
