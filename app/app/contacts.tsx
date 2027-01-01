// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContactFace, useCardPhoto } from '../components/contact-face';
import { readErevosId } from '../components/erevos-id';
import { ChatsIcon, LockIcon, MoreIcon, PlusIcon, SearchIcon, ShieldIcon } from '../components/icons';
import { KeyboardPaddedView } from '../components/keyboard';
import { LockSign, ShortcutTile } from '../components/shortcut-tile';
import { SwipeTabs } from '../components/swipe-tabs';
import { Button, Card, Chip, fontStyle, Sheet, Text } from '../components/ui';
import { allowPhoneContacts, byName, cardHref, erevosPeople, groupsByTitle, groupTitles, phoneCards, sealedCard, withErevos, type Card as ContactCard } from '../lib/contact-book';
import { saveVCards, vcfName } from '../lib/contact-files';
import { askedFields, birthdayComing, daysToBirthday, fillText, fieldsName, findable, found, mergeByName, mergeFields, parseBirthday, searchWords, type ErevosPerson, type Findable } from '../lib/contacts';
import { enterHiddenScreen, useOpenHiddenPlace } from '../lib/hidden-contacts';
import { plural, t } from '../lib/i18n';
import { tap } from '../lib/haptics';
import { CAN_TAKE_PHOTOS } from '../lib/pick-photo';
import { readQrPhoto } from '../lib/read-qr';
import { parseInvite } from '../lib/relay-invite';
import { loadPlace, onSealedChange, placeOf, spacePlace, type Place } from '../lib/sealed-contacts';
import { contactFromQr } from '../lib/vcard';
import { useLock } from '../lock/context';
import { contactsReady, contactsStatus, onContactsEvent, phoneGroups, setBirthdayReminders, watchContacts, type PhoneGroup } from '../modules/erevos-contacts';
import { radius, shape, space, withAlpha, type Colors } from '../theme/colors';
import { useStyles, useTheme } from '../theme/context';
import { BottomBar, useBarRoom } from '../components/bottom-bar';
import { useGlassPane } from '../components/glass-blur';
import { GradientWords } from '../components/home-top';
import { letterIndex, withLetters, type LetterItem } from '../lib/contact-letters';
import { plainError } from '../lib/error-text';

// Contacts: the phone's own contacts, from Android's contacts (modules/erevos-contacts), and those
// kept only in Erevos, sealed in the space (lib/sealed-contacts.ts), each as one card with the
// Erevos contact it is, and the chats' Erevos contacts that none is; with a search over every
// field, the favourites, the birthdays (the next first), each group's contacts, and a new contact.
// Read again each time it comes back into view, and when they change while it shows (another app,
// a sync). The menu has the rest: groups (app/contact-groups.tsx), birthday reminders, duplicates
// to merge (app/contact-duplicates.tsx), the SIM's contacts (app/contact-sim.tsx), .vcf files in
// (app/contact-import.tsx) and out, and a contact's QR code read from a photo.
//
// Another app's number or email to add to a contact (`add`, Android's INSERT_OR_EDIT through
// modules/erevos-contacts) makes it a list to choose that contact from, or a new one.
//
// Opened from hidden chats (`hidden`), it shows only their own sealed contacts, and nothing once
// they close (lib/hidden-contacts.ts): nothing of the phone's or the space's. Its menu there has
// only what is theirs: a .vcf file in, kept with them, and out, and a QR code read from a photo,
// whose contact or Erevos ID is theirs too; they stay open while a file, a folder or a photo is
// picked (lib/picking.ts).

// The phone's contacts as last read, while Erevos runs: the screen shows them at once when it opens
// again, and reads them anew. Never the hidden chats' or the space's own, which are read each time.
let lastPhone: ContactCard[] | null = null;

/** What the list shows: everyone, the favourites, the Erevos contacts, those kept only in Erevos, the birthdays, or a group's contacts (its id). */
type Filter = 'all' | 'starred' | 'erevos' | 'sealed' | 'birthdays' | number;

export default function Contacts() {
  // The bar's room at the foot: taller in Clear view (Κ2).
  const barRoom = useBarRoom();
  const styles = useStyles(makeStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ hidden?: string; add?: string }>();
  const hidden = params.hidden === '1';
  // With only the Contacts open (app/_layout.tsx), this is the home screen: the orange padlock asks
  // for the password again, to open all of Erevos.
  const lock = useLock();
  const only = lock.only === 'contacts' && !hidden;
  // What another app asks to add to a contact, checked, kept as the screens pass it on.
  const adding = useMemo(() => {
    const fields = !hidden && typeof params.add === 'string' ? askedFields(params.add) : null;
    return fields ? { fields, text: fillText(fields) } : null;
  }, [hidden, params.add]);
  const hiddenOpen = useOpenHiddenPlace();
  const [cards, setCards] = useState<ContactCard[] | null>(() => (hidden ? null : lastPhone));
  const [groups, setGroups] = useState<PhoneGroup[]>([]);
  const [allowed, setAllowed] = useState(() => contactsStatus().read);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [menu, setMenu] = useState(false);
  const [readingQr, setReadingQr] = useState(false);
  const [reminders, setReminders] = useState(() => contactsStatus().birthdays);
  const [note, setNote] = useState('');
  const active = useRef(true);
  // Which reading is the latest: one that ends after a newer one began shows nothing.
  const reading = useRef(0);
  const phoneHere = Platform.OS === 'android' && contactsReady() && !hidden;
  // The glass of the home's tiles on the search, the menu and the panes (#174).
  const glass = useGlassPane();
  const list = useRef<FlatList<LetterItem<ContactCard>>>(null);

  useEffect(() => (hidden ? enterHiddenScreen() : undefined), [hidden]);

  // Where its sealed contacts are: the hidden chats while they are open, else the space.
  const place = useMemo((): Place | null => {
    if (hidden) return hiddenOpen ? placeOf(hiddenOpen) : null;
    try {
      return spacePlace();
    } catch {
      return null;
    }
  }, [hidden, hiddenOpen]);

  const load = useCallback(() => {
    const status = contactsStatus();
    setAllowed(status.read);
    if (status.read && phoneHere) watchContacts();
    const round = ++reading.current;
    const fail = (error: unknown) => active.current && setNote(t("The phone's contacts could not be read: {error}", { error: plainError(error) }));
    // The phone's contacts show as soon as they are read; those kept only in Erevos and the chats'
    // Erevos contacts join them once those are read too, as the space's chats may take longer to open.
    let phone: ContactCard[] | null = phoneHere && status.read ? null : [];
    let rest: { data: Awaited<ReturnType<typeof loadPlace>> | null; people: ErevosPerson[] } | null = null;
    const show = () => {
      if (!active.current || round !== reading.current || phone === null) return;
      if (!rest) {
        if (phone.length > 0) setCards(phone);
        return;
      }
      const all = withErevos([...phone, ...(rest.data?.contacts ?? []).map(sealedCard)], rest.data?.links ?? [], rest.people);
      setCards(mergeByName(all.slice(0, phone.length), byName(all.slice(phone.length))));
    };
    if (phone === null)
      phoneCards()
        .then((read) => {
          if (!hidden) lastPhone = read;
          phone = read;
          show();
        })
        .catch((error) => {
          phone = [];
          show();
          fail(error);
        });
    Promise.all([place ? loadPlace(place).catch(() => null) : Promise.resolve(null), erevosPeople(hidden ? hiddenOpen : null)])
      .then(([data, people]) => {
        rest = { data, people };
        show();
      })
      .catch(fail);
    if (!phoneHere || !status.read) return;
    phoneGroups()
      .then((found) => {
        if (!active.current) return;
        setGroups(groupsByTitle(found));
        // A group deleted meanwhile shows everyone again.
        setFilter((f) => (typeof f === 'number' && !found.some((g) => g.id === f) ? 'all' : f));
      })
      .catch(() => undefined);
  }, [phoneHere, place, hidden, hiddenOpen]);

  useFocusEffect(
    useCallback(() => {
      active.current = true;
      load();
      const changed = phoneHere ? onContactsEvent('onContactsChanged', load) : null;
      const sealed = onSealedChange(load);
      return () => {
        active.current = false;
        changed?.remove();
        sealed();
      };
    }, [load, phoneHere]),
  );

  // Android asks once for reading and changing the contacts, as one permission.
  async function allow() {
    setNote('');
    if (!(await allowPhoneContacts())) {
      setNote(t("Without it, Erevos cannot show the phone's contacts. Allow Contacts in Erevos's App info."));
      return;
    }
    load();
  }

  // What the search looks in, made once for each card the first time it is searched, until the list is read again.
  const findables = useMemo(() => new Map<string, Findable>(), [cards, groups]);
  const shown = useMemo(() => {
    const words = searchWords(query);
    const hit = (c: ContactCard) => {
      if (words.length === 0) return true;
      let f = findables.get(c.key);
      if (!f) findables.set(c.key, (f = findable(c, groupTitles(c, groups))));
      return found(f, words);
    };
    if (filter === 'birthdays') {
      const now = new Date();
      const born = (cards ?? [])
        .map((c) => ({ c, b: parseBirthday(c.birthday) }))
        .filter((x): x is { c: ContactCard; b: NonNullable<typeof x.b> } => x.b !== null && hit(x.c))
        .sort((x, y) => daysToBirthday(x.b, now) - daysToBirthday(y.b, now));
      return born.map((x) => x.c);
    }
    const list = (cards ?? []).filter((c) =>
      filter === 'all' ? true : filter === 'starred' ? c.starred : filter === 'erevos' ? c.erevos !== '' : filter === 'sealed' ? c.sealed !== null : c.groups.includes(filter),
    );
    return words.length > 0 ? list.filter(hit) : list;
  }, [cards, groups, query, filter, findables]);

  // What a .vcf file takes of them: the contacts, not the chats' Erevos contacts, which stay sealed.
  const saveable = useMemo(() => shown.filter((c) => c.phone || c.sealed), [shown]);
  // All of them by their first letter, each letter's one pane, the letters down the side (#174);
  // a search, a filter's few or the birthdays (in their days' order) as one pane.
  const byLetter = filter === 'all' && !query.trim();
  const items = useMemo(() => withLetters(shown, byLetter), [shown, byLetter]);
  const letters = useMemo(() => (byLetter ? letterIndex(items) : []), [items, byLetter]);
  const favourites = useMemo(() => (byLetter ? (cards ?? []).filter((c) => c.starred).slice(0, FAVOURITE_FACES) : []), [cards, byLetter]);
  const indexed = letters.length > LETTERS_FROM;
  const [headerHeight, setHeaderHeight] = useState(0);
  const [pastHeader, setPastHeader] = useState(false);
  // A finger on the letters keeps them there, even back at the top (FABLE! φ3).
  const [holdingLetters, setHoldingLetters] = useState(false);
  const withErevosCount = useMemo(() => (cards ?? []).filter((c) => c.erevos).length, [cards]);

  // A notice on the morning of each birthday: Android 13 and later ask first whether Erevos may show notices.
  async function toggleReminders() {
    setNote('');
    const on = !reminders;
    if (on && Number(Platform.Version) >= 33) {
      const answer = await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS').catch(() => null);
      if (answer !== PermissionsAndroid.RESULTS.GRANTED) {
        setNote(t("Without notices, Erevos cannot remind you of birthdays. Allow Notifications in Erevos's App info."));
        return;
      }
    }
    try {
      await setBirthdayReminders(on);
      setReminders(on);
    } catch (error) {
      setNote(plainError(error));
    }
  }

  function go(href: Parameters<typeof router.push>[0]) {
    setMenu(false);
    router.push(href);
  }

  async function readQr(from: 'photos' | 'camera') {
    setNote('');
    try {
      const text = await readQrPhoto(from);
      if (text === null) return;
      setReadingQr(false);
      const card = text ? contactFromQr(text) : null;
      const invite = text ? parseInvite(text) : null;
      const among = hidden ? '&hidden=1' : '';
      if (card) router.push(`/contact-edit?fill=${encodeURIComponent(fillText(card))}${among}`);
      // Someone's Erevos QR code starts a contact with their Erevos ID.
      else if (text && readErevosId(text)) router.push(`/contact-edit?code=${encodeURIComponent(text)}${among}`);
      // An invite to a relay asks first, as when the camera opens it (app/relay-invite.tsx); hidden chats take none.
      else if (invite && !hidden) router.push(`/relay-invite?relay=${encodeURIComponent(invite.relayUrl)}&code=${invite.code}`);
      else setNote(text ? t('This QR code holds no contact.') : t('No QR code was found in the photo. Take it again closer, with all of the code in it.'));
    } catch (error) {
      setReadingQr(false);
      setNote(plainError(error));
    }
  }

  async function saveShown() {
    setMenu(false);
    setNote('');
    const day = new Date();
    const name = vcfName(`contacts-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`);
    try {
      const saved = await saveVCards(saveable, name);
      if (saved) setNote(t('Saved as {name}. The file is outside Erevos: anyone who has it can read these contacts.', { name: saved }));
    } catch (error) {
      setNote(plainError(error));
    }
  }

  if (hidden && !hiddenOpen) {
    return (
      <View style={[styles.container, styles.pad]}>
        <Text tone="muted">{t('The hidden chats are closed.')}</Text>
      </View>
    );
  }

  const header = (
    <View style={styles.headerBlock} onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}>
      <View style={styles.topBar}>
        {/* The title large and in the edition's colours, as the home's greeting, and how many (#174). */}
        <View style={styles.titleBlock}>
          <GradientWords words={hidden ? t('Hidden contacts') : t('Contacts')} size={34} />
          {cards && cards.length > 0 ? (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {withErevosCount > 0
                ? `${plural(cards.length, '{n} contact', '{n} contacts')} · ${t('{n} with Erevos', { n: withErevosCount })}`
                : plural(cards.length, '{n} contact', '{n} contacts')}
            </Text>
          ) : null}
        </View>
        <View style={styles.topActions}>
          {only ? (
            <ShortcutTile label={t('Unlock everything')} tint="orange" onPress={() => lock.unlockAll()}>
              <LockSign tint="orange" />
            </ShortcutTile>
          ) : null}
          <Pressable onPress={() => setMenu(true)} accessibilityRole="button" accessibilityLabel={t('Menu')} hitSlop={6} style={({ pressed }) => [styles.iconButton, glass && styles.toolGlass, glass, pressed && styles.pressed]}>
            <MoreIcon color={colors.text} />
          </Pressable>
        </View>
      </View>
      {only ? <Text tone="muted">{t('Only the contacts are open. Everything else in Erevos asks for the password again.')}</Text> : null}
      {hidden ? <Text tone="muted">{t("Kept only here, encrypted with the hidden chats: they show nowhere else, not even in the space's contacts.")}</Text> : null}
      <View style={[styles.search, glass]}>
        <SearchIcon color={colors.textFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('Search contacts')}
          placeholderTextColor={colors.textFaint}
          style={styles.searchInput}
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters} keyboardShouldPersistTaps="handled">
        <Chip label={t('All')} selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label={t('Favourites')} selected={filter === 'starred'} onPress={() => setFilter('starred')} />
        <Chip label={t('Erevos contacts')} selected={filter === 'erevos'} onPress={() => setFilter('erevos')} />
        {!hidden ? <Chip label={t('Only in Erevos')} selected={filter === 'sealed'} onPress={() => setFilter('sealed')} /> : null}
        <Chip label={t('Birthdays')} selected={filter === 'birthdays'} onPress={() => setFilter('birthdays')} />
        {groups.map((g) => (
          <Chip key={g.id} label={g.title || t('Group without a name')} selected={filter === g.id} onPress={() => setFilter(g.id)} />
        ))}
      </ScrollView>
      {!hidden && !phoneHere ? (
        <Text tone="muted">
          {Platform.OS === 'android' ? t('This build of Erevos has no contacts part yet. It comes with the next build of the app.') : t("Only Erevos on Android reads the phone's contacts.")}
        </Text>
      ) : null}
      {adding ? (
        <Card>
          <Text variant="bodyStrong">{t('Add {what} to a contact', { what: adding.fields.phones[0]?.value || adding.fields.emails[0]?.value || fieldsName(adding.fields) })}</Text>
          <Text tone="muted">{t('Tap the contact to add it to, or make a new one.')}</Text>
          <Button title={t('New contact')} compact onPress={() => router.replace(`/contact-edit?fill=${encodeURIComponent(adding.text)}`)} />
        </Card>
      ) : null}
      {phoneHere && !allowed ? (
        <Card>
          <Text variant="bodyStrong">{t("Erevos may not read the phone's contacts yet")}</Text>
          <Text tone="muted">
            {t("Erevos reads and changes them only in Android's own contacts, where they stay for your other apps. It sends them nowhere.")}
          </Text>
          <Button title={t('Allow contacts')} onPress={() => void allow()} />
        </Card>
      ) : null}
      {note ? <Text tone="muted">{note}</Text> : null}
      {favourites.length > 0 ? (
        // The favourites' faces on a tile, as the home's (#174): a tap opens the contact.
        <View style={[styles.tile, glass]}>
          <Text variant="overline" tone="faint" numberOfLines={1}>
            {t('Favourites')}
          </Text>
          <View style={styles.tileFaces}>
            {favourites.map((card) => (
              <FavouriteFace key={card.key} card={card} hidden={hidden} />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );

  const phoneMenu = phoneHere && allowed;
  // The filters in the order of their chips.
  const filters: Filter[] = ['all', 'starred', 'erevos', ...(hidden ? [] : ['sealed' as const]), 'birthdays', ...groups.map((g) => g.id)];
  // The list ends above the keyboard while the search is typed in, and New contact floats above it.
  return (
    <KeyboardPaddedView inset={insets.bottom} style={styles.container}>
      {/* A swipe to the side goes to the filter beside, as its chip does. */}
      <SwipeTabs tabs={filters} current={filter} onChange={setFilter}>
        <FlatList
          ref={list}
          data={items}
          // Android's clipping of rows off the screen closed Erevos on Fabric (a row added twice).
          removeClippedSubviews={false}
          keyExtractor={(item) => item.key}
          // The letters show down the side once the list's own top has scrolled away, so they never
          // lie over the title, the search or the filters (FABLE! φ1).
          onScroll={(event) => {
            // The first letter's own place counts as past (FABLE! φ3).
            const past = event.nativeEvent.contentOffset.y >= headerHeight - space.md;
            if (past !== pastHeader) setPastHeader(past);
          }}
          scrollEventThrottle={64}
          // A letter far down, not yet laid out: near it first, then on it.
          onScrollToIndexFailed={(info) => {
            list.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
            setTimeout(() => list.current?.scrollToIndex({ index: info.index, animated: false }), 80);
          }}
          ListHeaderComponent={header}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + (hidden ? 0 : barRoom) + 120 }]}
          renderItem={({ item: each }) => {
            if (each.kind === 'letter') {
              return (
                <Text variant="heading" color={colors.accentText} style={styles.letter} accessibilityRole="header">
                  {each.letter}
                </Text>
              );
            }
            const item = each.card;
            return (
            <ContactRow
              card={item}
              first={each.first}
              last={each.last}
              indexed={indexed}
              birthday={filter === 'birthdays'}
              hidden={hidden}
              onPress={
                adding
                  ? () =>
                      router.replace(
                        item.phone
                          ? `/contact-edit?id=${item.phone.id}&add=${encodeURIComponent(adding.text)}`
                          : item.sealed
                            ? `/contact-edit?sealed=${item.sealed.id}&add=${encodeURIComponent(adding.text)}`
                            : `/contact-edit?fill=${encodeURIComponent(fillText(mergeFields([item, adding.fields])))}&erevos=${item.erevos}`,
                      )
                  : undefined
              }
            />
            );
          }}
          initialNumToRender={20}
          windowSize={11}
          ListEmptyComponent={
            cards === null ? undefined : (
              <Text tone="muted" style={styles.empty}>
                {query.trim()
                  ? t('No contact has “{query}” in it.', { query: query.trim() })
                  : filter === 'starred'
                    ? t('No favourites yet. Tap the star on a contact.')
                    : filter === 'birthdays'
                      ? t('No contact has a birthday yet. Add one in Edit.')
                      : filter === 'erevos'
                        ? t('No Erevos contacts yet. Add one in Chat, with their link or QR code.')
                      : filter === 'sealed'
                        ? t('No contact is kept only in Erevos yet. Choose Only in Erevos when you make one.')
                        : filter === 'all'
                          ? t('No contacts yet.')
                          : t('No one in this group yet.')}
              </Text>
            )
          }
          ListFooterComponent={
            cards && cards.length > 0 && !query.trim() && filter === 'all' ? (
              <Text variant="caption" tone="faint" style={styles.footer}>
                {plural(cards.length, '{n} contact', '{n} contacts')}
              </Text>
            ) : undefined
          }
        />
      </SwipeTabs>
      {indexed && (pastHeader || holdingLetters) ? (
        <LetterColumn
          letters={letters}
          bottom={insets.bottom + (hidden ? 0 : barRoom) + space.xl + 64}
          onLetter={(index) => list.current?.scrollToIndex({ index, animated: false })}
          onHold={setHoldingLetters}
        />
      ) : null}
      <Pressable
        onPress={() => router.push(hidden ? '/contact-edit?hidden=1' : '/contact-edit')}
        accessibilityRole="button"
        accessibilityLabel={t('New contact')}
        style={({ pressed }) => [
          styles.fab,
          { bottom: insets.bottom + (hidden ? 0 : barRoom) + space.xl },
          shape.glow && { boxShadow: `0px 0px 18px ${withAlpha(colors.primary, 0.6)}` },
          pressed && styles.fabPressed,
        ]}
      >
        <PlusIcon color={colors.onPrimary} size={20} />
        <Text variant="label" color={colors.onPrimary}>
          {t('New contact')}
        </Text>
      </Pressable>
      <Sheet visible={menu} onClose={() => setMenu(false)} title={t('Contacts')}>
        {phoneMenu ? <MenuRow title={t('Groups')} detail={t('Family, Work, and your own: make, rename, who is in them')} onPress={() => go('/contact-groups')} /> : null}
        {phoneMenu ? (
          <MenuRow
            title={reminders ? t('Birthday reminders: on') : t('Birthday reminders: off')}
            detail={t("A notice on the morning of each phone contact's birthday")}
            onPress={() => void toggleReminders()}
          />
        ) : null}
        {phoneMenu ? <MenuRow title={t('Find duplicates')} detail={t('The same person kept twice, to merge into one')} onPress={() => go('/contact-duplicates')} /> : null}
        {phoneMenu ? <MenuRow title={t('SIM contacts')} detail={t('Copy the contacts on the SIM card to the phone')} onPress={() => go('/contact-sim')} /> : null}
        {phoneMenu || hidden ? (
          <MenuRow
            title={t('Import from a .vcf file')}
            detail={hidden ? t('Contacts another phone or app saved as a vCard, kept only in these hidden chats') : t('Contacts another phone or app saved as a vCard')}
            onPress={() => go(hidden ? '/contact-import?hidden=1' : '/contact-import')}
          />
        ) : null}
        <MenuRow
          title={t("Read a contact's QR code")}
          detail={t('From a photo of it, read on the phone')}
          onPress={() => {
            setMenu(false);
            setReadingQr(true);
          }}
        />
        {/* A message a contact gave on paper (lib/paper.ts): opened in the space's chats, never hidden chats'. */}
        {hidden ? null : <MenuRow title={t('Read a paper message')} detail={t('A message to you as a QR code, on paper or a screen')} onPress={() => go('/paper')} />}
        {/* Messages a contact gave in a file, on a USB stick or a card (lib/stick-chats.ts): the same. */}
        {hidden ? null : <MenuRow title={t('Open messages from a file')} detail={t('Messages to you on a USB stick or a memory card')} onPress={() => go('/stick')} />}
        {saveable.length > 0 ? (
          <MenuRow
            title={t('Save as a .vcf file')}
            detail={plural(saveable.length, 'The {n} contact shown, in a folder you choose', 'The {n} contacts shown, in a folder you choose')}
            onPress={() => void saveShown()}
          />
        ) : null}
        <Text variant="caption" tone="muted">
          {hidden
            ? t('These are kept only in these hidden chats, encrypted with them. A .vcf file saved from them is outside Erevos and not encrypted.')
            : t("These are the phone's contacts, kept in Android's own contacts: every app allowed to read them sees them, and an account (Google) may sync them. Those with a lock are kept only in Erevos, encrypted in this space.")}
        </Text>
        <Button title={t('Done')} kind="secondary" compact onPress={() => setMenu(false)} />
      </Sheet>
      <Sheet visible={readingQr} onClose={() => setReadingQr(false)} title={t("Read a contact's QR code")}>
        <Text tone="muted">{t('Take a photo of the code, or choose one. It is read here and not kept; what it holds starts a new contact, saved only when you save it.')}</Text>
        <View style={styles.qrButtons}>
          {CAN_TAKE_PHOTOS ? <Button title={t('Take photo')} compact onPress={() => void readQr('camera')} /> : null}
          <Button title={t('Choose a photo')} kind="secondary" compact onPress={() => void readQr('photos')} />
        </View>
        {note ? <Text tone="muted">{note}</Text> : null}
      </Sheet>
      {hidden ? null : <BottomBar current="contacts" />}
    </KeyboardPaddedView>
  );
}

function MenuRow({ title, detail, onPress }: { title: string; detail: string; onPress: () => void }) {
  const styles = useStyles(makeStyles);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}>
      <Text variant="bodyStrong">{title}</Text>
      <Text variant="caption" tone="muted">
        {detail}
      </Text>
    </Pressable>
  );
}

// How many favourites show their faces over the list, and from how many letters the column of
// letters shows down the side (#174).
const FAVOURITE_FACES = 5;
const LETTERS_FROM = 4;

/** A favourite's face and first name on their tile: a tap opens the contact (#174). */
function FavouriteFace({ card, hidden }: { card: ContactCard; hidden: boolean }) {
  const styles = useStyles(makeStyles);
  const photo = useCardPhoto(card);
  return (
    <Pressable onPress={() => router.push(cardHref(card, hidden))} accessibilityRole="button" accessibilityLabel={card.name} style={({ pressed }) => [styles.favourite, pressed && { opacity: 0.7 }]}>
      <ContactFace name={card.name} uri={photo} size={48} />
      <Text variant="caption" numberOfLines={1} style={styles.favouriteName}>
        {card.name.split(' ')[0]}
      </Text>
    </Pressable>
  );
}

/** How far apart the letters down the side must be to be read, dp; closer, every second (or third…) shows. */
const LETTER_STEP = 15;

/**
 * The letters down the side (#174): a finger put on the column and moved along it goes to the
 * letter under it, the letters as far apart as the column's height lets them be, every second one
 * (or third…) shown where all would not be read (FABLE! φ1). Any point of the column reaches a
 * letter, shown or not.
 */
function LetterColumn({ letters, bottom, onLetter, onHold }: { letters: readonly { letter: string; index: number }[]; bottom: number; onLetter: (index: number) => void; onHold: (held: boolean) => void }) {
  const styles = useStyles(makeStyles);
  const { colors } = useTheme();
  const glass = useGlassPane();
  const [height, setHeight] = useState(0);
  const [at, setAt] = useState(0);
  const last = useRef(-1);
  const go = (i: number) => {
    const n = Math.max(0, Math.min(letters.length - 1, i));
    setAt(n);
    if (n === last.current) return;
    last.current = n;
    tap();
    onLetter(letters[n].index);
  };
  const pick = (y: number) => height > 0 && go(Math.floor((y / height) * letters.length));
  const every = height > 0 ? Math.max(1, Math.ceil((LETTER_STEP * letters.length) / height)) : 1;
  return (
    <View
      style={[styles.letters, glass, { bottom }]}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height - 12)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(event) => {
        last.current = -1;
        onHold(true);
        pick(event.nativeEvent.locationY - 6);
      }}
      onResponderMove={(event) => pick(event.nativeEvent.locationY - 6)}
      onResponderRelease={() => {
        last.current = -1;
        onHold(false);
      }}
      onResponderTerminate={() => {
        last.current = -1;
        onHold(false);
      }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t('Go to {letter}', { letter: letters[at]?.letter ?? '' })}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }, { name: 'activate' }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'increment') go(at + 1);
        else if (event.nativeEvent.actionName === 'decrement') go(at - 1);
        else onLetter(letters[at].index);
      }}
    >
      {/* The letters take no touch of their own: where the finger is on the column says the letter. */}
      <View style={styles.letterStack} pointerEvents="none">
        {letters
          .filter((_, i) => i % every === 0)
          .map((each) => (
            <Text key={each.letter} variant="caption" color={colors.accentText} style={styles.letterText}>
              {each.letter}
            </Text>
          ))}
      </View>
    </View>
  );
}

// Drawn again only when what it shows changes, not at every letter of a search.
// `first`, `last`: where it is in its letter's pane, as plain values so the row is not drawn again
// at each letter of a search (FABLE! φ2); `indexed`: the letters show down the side, room for them.
const ContactRow = memo(function ContactRow({ card, first, last, indexed, birthday, hidden, onPress }: { card: ContactCard; first: boolean; last: boolean; indexed: boolean; birthday?: boolean; hidden: boolean; onPress?: () => void }) {
  const styles = useStyles(makeStyles);
  const { colors } = useTheme();
  const glass = useGlassPane();
  const photo = useCardPhoto(card);
  const born = birthday ? parseBirthday(card.birthday) : null;
  const onlyErevos = !card.phone && !card.sealed;
  const detail = born ? birthdayComing(born, new Date()) : card.phones[0]?.value || card.emails[0]?.value || card.company || (onlyErevos ? t('Erevos contact') : '');
  const sealed = card.sealed !== null && !hidden;
  const label = [card.name, card.starred ? t('favourite') : '', sealed ? t('only in Erevos') : '', card.verified ? t('verified') : card.erevos ? t('with an Erevos chat') : ''].filter(Boolean).join(', ');
  return (
    <Pressable
      onPress={onPress ?? (() => router.push(cardHref(card, hidden)))}
      accessibilityRole="button"
      accessibilityLabel={label}
      // Each letter's contacts are one pane (#174).
      style={({ pressed }) => [styles.row, styles.paneRow, indexed && styles.paneBeside, glass, first ? styles.paneFirst : styles.paneInside, last && styles.paneLast, pressed && styles.pressed]}
    >
      <ContactFace name={card.name} uri={photo} size={44} />
      <View style={styles.rowBody}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {card.name}
        </Text>
        {detail ? (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {detail}
          </Text>
        ) : null}
      </View>
      {/* The green shield means «checked in person, surely them», as in the chat; a plain Erevos
          chat gets the quiet chat sign (UI review 12-13). */}
      {card.verified ? <ShieldIcon color={colors.success} size={14} /> : card.erevos ? <ChatsIcon color={colors.textFaint} size={14} /> : null}
      {sealed ? <LockIcon color={colors.textFaint} size={16} /> : null}
      {card.starred ? (
        <Text variant="bodyStrong" color={colors.accentText}>
          ★
        </Text>
      ) : null}
    </Pressable>
  );
});

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.ground,
    },
    pad: {
      padding: space.xl - 4,
      gap: space.md,
    },
    list: {
      width: '100%',
      maxWidth: 760,
      alignSelf: 'center',
      paddingHorizontal: space.lg,
    },
    headerBlock: {
      gap: space.md,
      paddingTop: space.sm,
      paddingBottom: space.sm,
    },
    titleBlock: {
      flex: 1,
      minWidth: 0,
    },
    toolGlass: {
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    // The favourites' tile, as the home's (#174).
    tile: {
      gap: space.xs,
      padding: space.md,
      borderRadius: radius.xl,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tileFaces: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    favourite: {
      width: 60,
      alignItems: 'center',
      gap: 4,
    },
    favouriteName: {
      maxWidth: 60,
      textAlign: 'center',
    },
    letter: {
      paddingTop: space.md,
      paddingBottom: space.xs,
      paddingHorizontal: space.xs,
    },
    // Each letter's contacts as one pane: rounded at its top and bottom, a thin line between rows.
    paneRow: {
      marginHorizontal: 0,
      paddingHorizontal: space.md,
      borderRadius: 0,
      backgroundColor: colors.surface,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: colors.border,
    },
    paneBeside: {
      marginRight: space.lg,
    },
    paneFirst: {
      borderTopWidth: 1,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
    },
    paneInside: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    paneLast: {
      borderBottomWidth: 1,
      borderBottomLeftRadius: radius.xl,
      borderBottomRightRadius: radius.xl,
    },
    // The letters down the side, to jump to (#174).
    letters: {
      position: 'absolute',
      right: 2,
      top: space.md,
      width: 22,
      paddingVertical: 6,
      borderRadius: radius.md,
      backgroundColor: withAlpha(colors.surface, 0.6),
      borderWidth: 1,
      borderColor: colors.border,
    },
    letterStack: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    letterText: {
      fontSize: 10,
      lineHeight: 12,
      fontWeight: '700',
    },
    topActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      backgroundColor: colors.surfacePressed,
    },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      height: 46,
      paddingHorizontal: space.md,
      borderRadius: radius.pill,
      backgroundColor: colors.surfaceAlt,
      borderWidth: 1,
      borderColor: withAlpha(colors.border, 0.6),
    },
    searchInput: {
      flex: 1,
      height: '100%',
      color: colors.text,
      fontSize: 16,
      ...(fontStyle('400') ?? {}),
    },
    filters: {
      gap: space.sm,
      paddingRight: space.lg,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.sm,
      paddingHorizontal: space.sm,
      marginHorizontal: -space.sm,
      borderRadius: radius.lg,
    },
    rowBody: {
      flex: 1,
      gap: 2,
    },
    empty: {
      textAlign: 'center',
      paddingTop: space.xl,
    },
    footer: {
      textAlign: 'center',
      paddingTop: space.lg,
    },
    fab: {
      position: 'absolute',
      right: space.xl,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      height: 56,
      paddingHorizontal: space.xl - 4,
      borderRadius: 28,
      backgroundColor: colors.primary,
      boxShadow: `0px 8px 24px ${withAlpha('#000000', 0.35)}`,
    },
    fabPressed: {
      backgroundColor: colors.primaryPressed,
    },
    qrButtons: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: space.sm,
    },
    menuRow: {
      gap: 2,
      paddingVertical: space.sm + 2,
      paddingHorizontal: space.sm,
      borderRadius: radius.md,
    },
  });
