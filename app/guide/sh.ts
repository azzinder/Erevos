// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/** The user guide in Serbo-Croatian. Its format: lib/guide.ts. The same sections, in the same order and shape, as the English one. */
export const guide = `
## Šta je Erevos {#about}

{~Erevos je privatni sef i privatan način razgovora, u jednoj aplikaciji.|Erevos Lite je Erevosov privatan način razgovora, i ništa više.} Ono što govorite{~ i ono što čuvate} ostaje
šifrovano na vašem uređaju, i niko ne treba vaš broj telefona, e-mail ni nalog da bi vas pronašao.

- **Razgovarajte:** poruke, glasovni i video pozivi i grupe, šifrovani s kraja na kraj. Preko servera, preko Nostra ili
  bez ikakvog interneta, preko telefona u blizini ili LoRa radija. Birate koliko ste vidljivi: SPEED, ANONYMOUS ili
  INVISIBLE, na vrhu **Postavki**.
- **Čuvajte:** {~Zbirka čuva vaše fotografije, videozapise, muziku i datoteke, svaku šifrovanu vlastitim ključem, a
  Erevosova kamera ono što snimi stavlja pravo tamo, nikad u galeriju telefona. Njene **Kartice** čuvaju kartice lojalnosti sa bar-kodom, obje strane lične karte, karte za ukrcavanje i ulaznice. }Druga lozinka otvara skriveni
  prostor, skriveni razgovori čekaju iza PIN-a, a dugme za paniku briše sve odjednom.
- **Odlučujte:** jedna šifrovana rezervna kopija svega, u mapu, na vaš server ili u Nextcloud. Server LPHL-a, vaš ili
  nikakav: vi birate, i možete promijeniti kad god želite. {~I vaš vlastiti Immich server može se prikazati u Zbirci.}
- **Izgled:** LPHL izgledi: Classic, Modernist i Nocturne, dvanaest paleta i staklo kao na lphl.nekten.eu.

{-**Erevos+** je ista aplikacija sa više: razgovori sa ljudima na Telegramu, Messengeru, Signalu, Sessionu, Matrixu,
XMPP-u i Nostru, na Androidu 8.0 ili novijem. Prelaziš na nju, ili nazad, u **Ažuriranja**: vidi
[Erevos, Erevos+ ili Erevos Lite, i beta verzije](#update-channel).}

> Poruke su **šifrirane s kraja na kraj**, i preko servera i u blizini, ali još ništa nisu provjerili nezavisni
> stručnjaci. [Šta je danas zaštićeno](#privacy) kaže tačno šta jeste, a šta nije zaštićeno.

Ovaj vodič se otvara iz stavke **Korisnički vodič** u meniju početnog ekrana (tri tačke na vrhu). Pretraga na njegovom
vrhu pronalazi bilo koju riječ u njemu. Vodič je na svim jezicima aplikacije i prikazuje se na onom koji ste
izabrali, pogledajte [Jezik](#start).

### Ko ga pravi i zašto

- **Ko:** Erevos, by azzinder: ista osoba koja je napravila [Fasouli](https://github.com/azzinder/lphl-chrima-releases/releases/latest), privatnu aplikaciju za tvoje finansije.
- **Gdje:** nije važno. Važno je to što server i aplikacija za preglednik pripadaju autoru
  (lphl.nekten.eu).
- **Za koga:** za svakoga ko želi razgovarati sa svojim ljudima bez davanja broja telefona, e-maila ili naloga:
  prijatelje, porodice, grupe i one koji žive tamo gdje se internet prekida ili nadzire. I za one koji, iako nemaju
  šta da kriju, žele da njihov lični prostor ostane privatan, daleko od znatiželjnih očiju.
- **Zašto:** zato što poznate aplikacije traže broj telefona, znaju ko s kim razgovara i prestaju raditi kad nestane
  interneta. Zato što nas „uslovi korištenja“ nekih od njih ne zadovoljavaju, a sumnjamo u to kako štite našu
  privatnost. Zato što drugima nedostaju funkcije koje su nam potrebne. Erevos ne traži ništa i pronalazi put kroz
  ono što postoji: internet, Wi-Fi, Bluetooth, telefon u blizini.
- **Ko plaća:** niko: nema oglasa, nema investitora, nema prikupljanja podataka. Ko želi, može pomoći oko troškova
  rada, poput servera: u **Postavke** → **Općenito** → **Podržite Erevos** su načini, Liberapay, PayPal, Monero i
  Bitcoin. Davali ili ne, u aplikaciji se ništa ne mijenja.
  **Zašto:** svaki način se otvara izvan Erevosa, u pregledniku ili novčaniku, samo kada ga dodirnete, pa Erevos sam
  ništa ne šalje i nikad ne zna ko je dao. PayPal zna ko daje; Monero ne pokazuje ni ko je dao ni koliko; Bitcoin ne
  pokazuje imena, ali je javno ono što je adresa primila.
- **Kontakt:** **Postavke** → **Općenito** → **Kontakt** dodaje autora kao kontakt, a vi mu pišete u samom Erevosu,
  šifrirano s kraja na kraj, bez broja telefona i bez e-maila.

### Napravljeno uz otvoreni kod drugih

Sam Erevos je slobodan softver, pod licencom AGPL-3.0-or-later, pogledajte [Licenca](#licence), a izgrađen je na radu
drugih s otvorenim kodom. Ovo su glavni dijelovi, svaki sa svojim autorima i licencom:

- **Element Call** (Element; AGPL-3.0): Matrix pozivi.
- **Arti, lyrebird, Snowflake i WebTunnel** (The Tor Project; Arti MIT ili Apache-2.0, lyrebird BSD-2-Clause, Snowflake
  BSD-3-Clause, WebTunnel MIT): Tor u aplikaciji i Tor mostovi na Androidu.
- **vodozemac** (Matrix.org Foundation; Apache-2.0): šifrovanje Matrixa.
- **OpenMLS** (OpenMLS Authors; MIT): šifrovane grupe.
- **Biblioteke RustCrypto i dalek-cryptography** (njihovi programeri; MIT ili Apache-2.0 za RustCrypto, BSD-3-Clause za
  dalek-cryptography): samo šifrovanje.
- **React Native, Expo i react-native-webrtc** (Meta, 650 Industries i zajednica React Native WebRTC; MIT): aplikacija i
  njeni pozivi.
- **Electron** (Electron contributors; MIT): aplikacija za računar.
- **Inter fontovi** (Rasmus Andersson i Inter Project Authors; SIL Open Font License 1.1): fontovi aplikacije.

Cijeli popis, svaki paket s njegovom licencom, nalazi se u datoteci \`CREDITS.md\` koja dolazi s izvornim kodom Erevosa.

**Zašto:** zato što su njihovi autori svoj rad dali slobodno i tražili da budu imenovani, i zato što trebate moći
vidjeti od čega je Erevos napravljen.

Ovaj dio se otvara i iz **Postavke** → **Općenito** → **O Erevosu**.

## Prvi koraci {#start}

Erevos se preuzima s njegove stranice izdanja, po jedna datoteka za svaki sistem: pogledajte [Ažuriranja](#updates) za
to gdje i kako ga ažurirati. Radi na Androidu, na računaru (Linux, macOS i Windows), na Sailfish OS-u i, iz
preglednika, na iPhoneu. Ako ste novi, jednostavno ga otvorite: pri prvom pokretanju, kao dolje, Erevos sam uzima mjesto
za vaše poruke na LPHL-ovom serveru, bez broja telefona, e-pošte ili računa. Pozivnica od nekoga ko ga koristi, jedan QR
kod ili link, odmah vas uvodi unutra, s tom osobom kao kontaktom (pogledajte Pozivanje nekoga novog, pod [Razgovor preko
servera](#relay)).

Pri sasvim prvom pokretanju Erevos se postavlja u nekoliko kratkih koraka, s tačkom za svaki, i svi su prije nego se
otvori njegov prvi prostor: **Dobro došli u Erevos**, s onim što ne dajete (ni broj telefona, ni e-poštu, ni korisničko
ime, ni račun: ljude dodajete QR kodom ili linkom) i imenom za vaše kontakte ako ga želite, s jezikom na vrhu; zatim **Izaberi temu**: **Prema uređaju**, **Svijetla** ili **Tamna**, ekran se mijenja čim dodirnete, a ispod gotovi izgledi iz [Izgleda](#appearance), ili Erevosov{~; zatim
**Što ćete koristiti?**, moduli (pogledajte [Moduli](#modules)): ono što isključite uopće ne radi. Razgovori Erevosa,
Telefon, SMS i Zbirka isprva su uključeni}{+, druge mreže, pod **Druge mreže**, isključene}. Zatim:

1. **Koliko ste vidljivi?**: tri izbora iz [Koliko ste vidljivi?](#direct), s već izabranim SPEED. Kad se koraci završe,
   Erevos sam uzima mjesto za vaše poruke na LPHL-ovom serveru, bez pozivnice i bez računa (pogledajte **Otvoreno
   mjesto** pod [Razgovor preko servera](#relay)), osim ako pozivnica s kojom je Erevos otvoren ne donosi vlastiti
   server. **Drugi server (za napredne korisnike)**, ispod izbora, umjesto toga bira druge načine ulaska, račun na
   serveru ili vlastiti server, čija se stranica otvara kad se koraci završe; **Koristi LPHL-ov server** vraća na
   LPHL-ov.
2. **Ne propustite ništa**: svaka dozvola koju Erevos traži, u pet grupa prema tome čemu služe (Obavijesti, Pozivi,
   Poruke, U pozadini, Podsjetnici), s brojem dozvoljenih. **Dopusti sve** prvo postavlja pitanja koja Android postavlja
   u samom Erevosu{~, zatim za Erevos kao aplikaciju za telefon i kao aplikaciju za SMS}, pa jedan za drugim otvara
   svaki ekran Androidovih postavki, kad se vratite s prethodnog; **Nastavite bez njih** ih ostavlja za **Postavke** →
   **Općenito** → **Dozvole**. U pregledniku korak ima ono što pita preglednik, osim obavijesti dok je web aplikacija
   zatvorena, koje idu preko servera: nudi ih početni ekran kad se koraci završe. Aplikacija za računar nema taj korak.
3. **Čuvajte ga sigurnim**: lozinka za Erevos, upisana dva puta, s mjeračem i četiri savjeta za jaču, otisak prsta ili
   lice, i kamo idu automatske rezervne kopije: **Na ovom uređaju**, u folder koji izaberete, **WebDAV** (Nextcloud,
   ownCloud i drugi) ili, na Androidu, **Google Drive**, koji prvo kaže što Google tada zna, svako postavljeno na ekranu
   Rezervnih kopija koji otvara **Gotovo** (pogledajte [Rezervne kopije](#backup)).

Strelica nazad, pored glavnog dugmeta na svakom koraku poslije prvog, i Androidova tipka nazad vraćaju za jedan korak,
sa svim kako ste ostavili, i ništa od toga se ne koristi prije **Gotovo**, osim dozvola{~, zajedno s Erevosom kao
aplikacijom za telefon i za SMS}, koje Android zadržava od trenutka kad ih date. Tada se prvi prostor otvara već onoliko
vidljiv koliko ste izabrali, zaključan vašom lozinkom ako ste je upisali, koju ne traži ponovo, i s uključenim otiskom
prsta ili licem ako ste to izabrali. Početni ekran kaže **Spremno**, s vašim imenom, i nudi **Uz mene je** i **Daleko
je** za vaš prvi kontakt, s onim što besplatno mjesto na LPHL-ovom serveru smije svaki dan i retkom za dozvolu koja još
nedostaje. Do **Gotovo** Erevos se ponovo pokreće na koraku na kojem ste stali, s onim što ste izabrali, osim lozinke,
koja se nikad ne čuva: upišete je ponovo. Otvoren s pozivnicom, Erevos je prikazuje kad se koraci završe.

- **Ime:** nije korisničko ime: nitko ga ne traži i ne mora biti jedinstveno. Ide, šifrirano, samo onima koje dodate, a
  mijenja ga **Moje ime** pod Postavke → Privatnost i sigurnost.
- **Prelazak s drugog telefona:** na Androidu **Prenesite ovdje**, pored **Već imam {=Erevos} na drugom telefonu** na prvom
  ekranu, preskače ime{~ i module}, koje donosi rezervna kopija. Prostor se otvara, **Otvori rezervne kopije** je vraća
  (vidi [Prelazak na novi telefon](#new-phone)), a koraci idu dalje bez **Koliko ste vidljivi?**, što rezervna kopija
  također donosi: dozvole, zatim otisak prsta i kamo idu automatske rezervne kopije, koji ostaju uz svaki telefon;
  zaključavanje lozinkom koje je donijela rezervna kopija prikazuje se kao uključeno. **Još nemam rezervnu kopiju** kaže
  kako je napraviti, a **Počni bez rezervne kopije** počinje kao neko nov.
- [~] **Na računaru ili u pregledniku:** **Već imam Erevos na telefonu** preskače korake i otvara **Povezani uređaji**.

Početni ekran je popis vaših razgovora, s onim u kojem se posljednje nešto desilo na vrhu. Svaki prikazuje sliku
kontakta, posljednju poruku s njenim oznakama, kada je stigla i koliko poruka te osobe niste pročitali. Sat pored njega
znači da njegove poruke nestaju. **Traži razgovore** pronalazi razgovor po imenu ili posljednjoj poruci, a ispod
razgovora i poruke koje sadrže ono što upišete, u svim razgovorima prostora: dodirnite jednu da se njen razgovor
otvori na njoj. U razgovoru, njegovi detalji imaju **Traži u ovom razgovoru**: ▲ i ▼ vode na ono što je pronađeno
ranije i kasnije. Obje pretrage traže samo na ovom telefonu: u onome što on čuva zapečaćeno{~, a **Traži u ovom
razgovoru** i u SMS porukama koje prikazuje razgovor s kontaktom}; skriveni razgovori pretražuju se samo iznutra. Dug
razgovor otvara se na svojim posljednjim porukama i crta samo one blizu ekrana, pa se lako lista koliko god bio dug: ranije poruke, među njima i one uvezene iz Telegrama ili
WhatsAppa, tu su dok listate prema gore; odlazak na neku
raniju poruku (iz pretrage, s poruke sa zvjezdicom ili na poruku na koju neka poruka odgovara) vodi vas pravo do nje.
Svaki razgovor se otvara na svojoj posljednjoj poruci, s trakom za poruke ispod nje: razgovori s kontaktima{~, grupe i SMS
razgovori|
i grupe}{+, kao i razgovori preko Matrixa, XMPP-a i Nostra}. Kad malo listate prema gore, dolje desno pojavljuju se
okrugle strelice, u svakom od njih: gornja vodi na početak razgovora, a donja nazad na njegov kraj. Između njih, ako je
pri otvaranju razgovora bilo novih poruka, dvostruka kvačica vodi na prvu od njih, tamo gdje je stalo, dok ta poruka nije
na ekranu. Od početka, kasnije poruke dolaze same dok listate prema dolje; pisanje poruke ili donja
strelica vraćaju na kraj.

**Zašto:** dug razgovor se otvara na posljednjim porukama da bi se otvorio odmah: iscrtavanje cijelog razgovora
odjednom bilo bi sporo, naročito na starijim telefonima. Skriveni razgovori izostavljeni su iz pretrage početnog
ekrana kako bi početni ekran izgledao isto, imao prostor skrivene razgovore ili ne: njihove poruke mogu se čitati samo
dok ih njihov PIN drži otvorenima.

**Gore i dole:** početni ekran te pozdravlja prema dobu dana, a dvije kartice kažu šta čeka: **Nepročitano**,
koliko poruka u koliko razgovora (dodirni da vidiš samo njih, i ponovo za sve), i sljedeći **Podsjetnik** (dodirni da
otvoriš Razgovor sa sobom, ili, ako ga nema, da napišeš jedan). Ispod, u Sve, tvoji zakačeni razgovori su red lica,
prvo **Ja** (Razgovor sa sobom); drži lice pritisnuto za iste izbore kao red. Lice s nečim novim ima prsten boje naglaska i u uglu koliko. Na dnu, traka vodi na **Poruke**{~,
**Pozivi**}, **Kontakti**{~, **Zbirka**} i **Uređaji**; Podešavanja ostaju u meniju gore. **Podešavanja** → **Izgled**
→ **Stil i boje** → **Kretanje** gasi **Efekte kretanja**, koji ionako miruju dok telefon traži manje kretanja.
Povucite red razgovora ulijevo za **Utišaj** i **Arhiviraj**. S efektima kretanja kartice i redovi se podižu jedan za
drugim, ekrani ulaze zdesna, a pozadina se omekšava dok lista klizi preko nje. U razgovoru se zadnje poruke podižu,
poslana dolazi iz trake, tačkice „piše…“ skakuću, trake glasovne poruke se miču dok svira, sporo svjetlo kruži oko
mikrofona, a listovi iskaču odozdo.
{~Na računaru, ili u prozoru preglednika širokom bar 1000 tačaka, traka stoji lijevo s **Podešavanjima** na dnu, a
razgovor kontakta otvara se pored liste umjesto preko nje; od 1280 tačaka širine, **Detalji** kontakta stoje pored
razgovora. Povuci rub između liste i razgovora, ili između razgovora i detalja, da jedno bude šire ili uže; računar to pamti, a dvostruki klik na rub ga vraća. Dugme na vrhu trake ostavlja samo ikone, zatim je sakriva osim tankog ruba, pa je opet prikazuje cijelu. Dugme na vrhu detalja i njih sakriva osim tankog ruba, čije ih dugme vraća; vraća ih i dodir na ime.}{~ Tu se otvara svaki razgovor, i grupe, i SMS}{+, i razgovori Matrix, XMPP i Nostr}{~; njegova strelica nazad ga zatvara.}

**Izgled:** pozdrav je velik i prelazi u boju naglaska; ako si dao svoje ime, pozdravlja te imenom. Ispod su dvije pločice jedna do druge: **Nepročitano** s malim svijetlim prstenom i **Putevi**, tačka za svaki put prema van, upaljena dok radi (dodirni za Puteve). Dok dijeliš gdje si, tamna pilula na samom vrhu to kaže; dodirni je da vidiš s kim. Sa staklom, kartice su duboko staklo, s ivicama osvijetljenim odozgo slijeva; tvoje poruke sjaje u boji naglaska, a tuđe su od stakla. Slika kontakta u njegovim detaljima i u pozivu ima svjetlosni oreol, koji polako diše tokom poziva dok su **Efekti kretanja** uključeni. Na telefonu s Androidom 12 ili novijim staklo je pravo staklo: ono što je iza donje trake, trake za poruku, gornje trake razgovora, kartica početnog ekrana i lista zamagli se, kao u pregledniku.

**Redovi, poruke i +:** razgovor s nepročitanim porukama blago svijetli na listi, a njegova zadnja poruka je podebljana. S uključenim **Efektima kretanja**, onaj koji arhiviraš prevlačenjem polako nestaje, a poruka koju držiš pritisnutu izdiže se iz razgovora: razgovor iza potamni (i zamuti se u pregledaču), reakcije dođu iznad nje, a ono što možeš uraditi ispod, na staklu. I ploča ispod **+** je od stakla, a dok se fotografija ili datoteka priprema, red iznad trake broji koliko je šifrirano. **+** okrene traku za poruku kao kartu oko njene vodoravne sredine, blijedeći dok se okreće: druga strana ima **✕** i, kad je polje prazno, samo polje i iznad njega obojene pločice, četiri u redu, svaka sa svojim imenom: **Pošalji kasnije**, kameru, fotografiju (ili video), datoteku, **Poruka koja nestaje**, mjesto, stiker i podsjetnik, koje ulaze jedna za drugom. **✕** je vrati; dodir na polje, ili pored pločica, odmah donosi tastaturu. Ostalo čeka iza **Više** ispod pločica: otvara ispod trake panel s onim što traka nema, a **Manje** ga zatvara. Kad je nešto upisano, **+** otvara cijeli panel. I pločice panela su obojene, svaka svojom bojom kao one na traci, i dolaze u grupama: prvo fotografije i kamera, zatim datoteke, papir i skice, pa mjesto, anketa, kontakt, gurkanje i podsjetnik.

**Boja za svaku osobu:** u grupi svaki član ima svoju boju, izvučenu iz njegovog ključa, uvijek istu: nose je njegovo ime i tanka ivica lijevo na njegovim porukama, a i prsten oko njegove slike u listi članova. **Lako čitljiv prikaz** zadržava jednu jasnu boju. Da odmah vidite ko je šta rekao, dajte boju cijelom oblačiću neke osobe: držite njenu poruku i izaberite **Boja za** i njeno ime, ili dodirnite tačku pored nje u listi članova{+; i u grupama na Matrixu i XMPP-u, iz poruke}. **Automatski** je vraća. Riječi u njemu ostaju lako čitljive. Kao **Nit**, kao linije ili u stilu koji svijetli, boju uzimaju samo ime i ivica. Čuva se za tu grupu na ovom uređaju, šifrovano, i niko drugi je ne vidi. Poruka do koje vas dovede odgovor, pretraga ili spominjanje zasvijetli u boji onoga ko ju je napisao (vaše u boji naglaska), s blagim sjajem dok su **Efekti kretanja** uključeni.

**Folderi:** držite razgovor na početnom ekranu i dodirnite **Folderi…** da ga stavite u svoj folder ili napravite novi s njim; razgovor može biti u više foldera. Kad postoji folder, ispod usluga se prikazuju dugmići: **Sve** i svaki folder s nepročitanima; dodir prikazuje samo njegove razgovore. Držite dugmić foldera da ga preimenujete ili obrišete; njegovi razgovori ostaju kakvi jesu. Folderi ostaju samo na ovom uređaju, s ostalim podacima prostora{~, a SMS imaju svoje foldere}.

**Skica:** pod **+** u razgovoru ili grupi, **Skica** otvara bijeli kvadrat za crtanje prstom, u nekoliko boja i tri debljine, s **Poništi** i **Obriši sve** (Poništi vraća ono što je Obriši sve uklonilo; pri izlasku s crtežom prvo pita). **Pošalji** od nje pravi sliku i šalje je kao fotografiju, šifrovano.

**Pretraga s filterima:** dodirni lupu na vrhu početnog ekrana: pretraga se otvori u okviru i ispod se pojave dugmad: **Fotografije**, **Linkovi**, **Glasovne poruke** i **Fajlovi**, **U kojem razgovoru**, **Od koga**, i koliko unazad (**Danas**, **Posljednjih 7 dana**, **Posljednjih 30 dana**, **Posljednja godina**). Kad izabereš vrstu, ne moraš ništa kucati: pronađu se sve poruke te vrste. Riječi koje tražiš svijetle u svakoj pronađenoj poruci, pronađene fotografije prikazuju se u mreži, a dodir otvara razgovor na toj poruci. Pretraga se radi samo na ovom uređaju: ništa od nje ne ide na server.

**Niti i odgovori:** ispod poruke na koju je odgovoreno, oznaka kaže koliko odgovora ima njena nit, s licima onih koji su ih napisali; dodirni je da otvoriš nit. U niti, **Na poruku ↑** vraća na njenu prvu poruku u cijelom razgovoru, a polje kaže **Odgovori u niti…**. U poruci koja odgovara na drugu, ↑ pored citata ide do te poruke i nakratko je osvijetli. Kad si gore dok poruke stižu, strelica nadolje ih broji: **↓ 3 nove poruke**. U grupi, kad pišu dvoje, imenovani su oboje, s licima.

**Kada poruka ne ode:** ako tekst ne može otići ni čekati, njegove riječi se vraćaju u polje, a blaga traka iznad trake za poruku kaže **Nije poslano: tekst je ponovo u polju**, s razlogom. **Pokušajte ponovo** ga šalje još jednom; **Promijenite tekst** vas stavlja u polje da ga ispravite; **✕** skriva traku. Kada server neko vrijeme ne odgovara, traka iznad trake razgovora kaže da možete pisati kao i obično: tekstovi idu putevima koji ih još nose, a fotografije, datoteke i glasovne poruke čekaju ovdje, šifrirane, i odlaze same čim server odgovori; ili, kada ništa ne nosi poruke, da ono što pošaljete čeka ovdje, šifrirano. **✕** je skriva dok ne kaže nešto drugo. Ne u skrivenim razgovorima.

**Prazni ekrani:** razgovor bez poruka pokazuje šta čuva u blagom oreolu, s **Recite zdravo 👋** za prvu riječ jednim dodirom; početni ekran bez razgovora ima **Dodaj kontakt**.

**Detalji kontakta na telefonu:** ispod lica, okrugla dugmad: **Pozovi**, **Video**, **Utišaj**, **Traži** i **Preimenuj** (dodirnite lice za sliku). Ispod, kartice **Fotografije**, **Fajlovi**, **Glasovne poruke** i **Linkovi**, svaka s brojem, otvaraju medije razgovora na toj vrsti.

**Glasovne poruke:** glasovna poruka pokazuje talas; dodirnite poruku da svira od početka, a dok svira, dodirnite ili prevucite po talasu da odete na tu tačku. Kad ne svira, dugi dodir otvara njen meni, a prevlačenje u stranu odgovara, kao kod svake poruke. Dok svira, brzina pored ide **1×**, **1.5×**, **2×** i nazad, i za sljedeće dok je razgovor otvoren. Ispisana sa **Riječima** (samo na telefonu, nikad poslano), njene riječi se vide i ispod dok razgovor ostaje otvoren.

**Ko je reagovao:** u grupi dodirnite reakcije ispod poruke da vidite ko je reagovao, sa **Svi** i karticom za svaki emoji s brojem, **Najnoviji prvi** ili **Najčešće prvo**, i kada je ovaj telefon saznao (ne za reakcije od prije ovog ažuriranja). Dugi pritisak i dalje otvara meni.

**Prikvačeni i arhivirani:** na početnom ekranu zadržite bilo koji razgovor, s kontaktom ili grupom{+, na Matrixu,
XMPP-u, Nostru ili u SMS-u}{-{~, pa i SMS razgovor}}, za **Prikvači na vrh**, **Arhiviraj** i, na Androidu, **Utišaj ovaj razgovor**. Najviše 10
razgovora ostaje prikvačeno. Arhivirani razgovor napušta popis dok iz njega ne stigne nova poruka; dodirnite
**Arhivirano** na vrhu da vidite šta ste arhivirali{~, i SMS}, i dodirnite ponovo da se vratite. Skriveni razgovori imaju
svoje prikvačene i arhivirane razgovore.

**Obriši poruke:** razgovor s kontaktom ili grupom, kad ga zadržite, ima i **Obriši poruke**: njegove poruke nestaju, a
kontakt ili grupa ostaje. Nestaju samo s ovog telefona, a kontakt ili članovi zadržavaju svoje: da obrišete poruke
kontakta i na njegovom telefonu, dodirnite ime razgovora, pa **Obriši poruke**, što pita **Ovaj telefon** ili **Oba
telefona**; skriveni razgovori to pitaju i s popisa. Razgovor zaključan PIN-om to pokazuje tek kad je otvoren.

- **Slika** se iscrtava iz ključa kontakta: isti ključ uvijek daje iste boje i isti mjesec{+ (u zelenim tonovima pod
  Matrixom)}, pa razgovor prepoznajete na prvi pogled, bez ikakve fotografije. To nije provjera ključa; to je
  [sigurnosni broj](#relay).
- **Linija servera**, ispod gornje trake, kaže je li postavljen server i je li vaš red spreman. Dodirnite je da ga postavite.
- **Lupa** stoji na vrhu{~, pored dugmeta usluga,|} i ostaje dok se lista pomiče. Otvara pretragu u okviru s njenim filterima; **✕** ili Nazad je zatvara i briše ono što ste upisali. Zatvara se i sama: kad se preko početnog ekrana otvori razgovor koji je našla ili bilo koji drugi ekran, kad njeno polje ostavite prazno, i kad se Erevos zaključa.
- **Razgovor sa sobom**, uvijek prvi među razgovorima, prikvačen, čuva vaše bilješke za sebe: pogledajte Razgovor sa
  sobom i podsjetnici ispod.
- [+] **Matrix razgovori**, kad se prijavite na Matrix, nalaze se na listi s ostalima, najnoviji prvi, svaki označen
  **Matrix**, a pozivnica stoji na vrhu. Dugme **Matrix** pokazuje samo njih, i tamo **Dodaj kontakt** počinje
  Matrix razgovor: pogledajte [Matrix](#matrix).
- [+] **XMPP razgovori**, kad se prijavite na XMPP, nalaze se na listi na isti način, svaki označen **XMPP**, a ko traži da
  vas doda ili grupa koja vas poziva stoji na vrhu. Dugme **XMPP** pokazuje samo njih, i tamo **Dodaj kontakt** počinje
  XMPP razgovor: pogledajte [XMPP](#xmpp).
- [+] **Nostr razgovori**, kad prostor ima Nostr ključ, na popisu su na isti način, svaki označen s **Nostr**. Dugme
  **Nostr** prikazuje samo njih, s brojem nepročitanih poruka, a tamo **Dodaj kontakt** otvara ekran Nostr razgovora:
  pogledajte [Razgovori s drugim Nostr aplikacijama](#nostr-chats).
- **Označi sve kao pročitano**, u meniju ⋮, odjednom čita svaki razgovor onog dijela liste u kojem se nalazite (sve
  poruke{~, SMS| ili}{-{~ ili|} Erevos}{+, Erevos, Matrix, XMPP ili Nostr}), i utišane i zaključane PIN-om, nakon što pita. Svaki se čita kao da ste
  ga otvorili, pa oni koji su pisali saznaju kao tada; pozivnice i ljudi koji traže da vas dodaju ostaju dok im ne
  odgovorite.{+ Ekrani Matrixa, XMPP-a i Nostra imaju je pod **Razgovori** za svoje razgovore.} Skrivene razgovore nikad ne
  čita.
- [+] **Javni feed**, kad prostor ima Nostr ključ ili je u javnoj Matrix sobi, još je jedno dugme, **Javno**: jedan feed,
  kao u Amethystu, s javnim objavama ljudi koje prati vaš Nostr ključ i porukama javnih Matrix soba u kojima ste,
  najnovije prvo. Svaka pokazuje ko ju je napisao (malo N ili M kaže mrežu), kada, njene riječi, njene fotografije u
  objavi i karticu za njenu vezu. Kad su uključena oba, **Svi**, **Nostr** i **Matrix** iznad feeda biraju šta se vidi,
  a **Fotografije** biraju kako se fotografije i kartice donose. Ispod objave: odgovoriti, ponovo podijeliti, označiti
  da vam se sviđa i podijeliti; ispod Matrix poruke: odgovoriti, reagovati i podijeliti. **Nova objava**, olovka dolje,
  piše javnu objavu, s do četiri fotografije. Pogledajte [Razgovori s drugim Nostr aplikacijama](#nostr-chats).
- **Dodaj kontakt**, na dnu, pita gdje je druga osoba, **Uz mene je**, **Daleko je** ili **Imam njegov kod**, i dodaje
  je; redovi ispod otvaraju vaš vlastiti link, blokirane kontakte i postavke servera. **Podsjeti me**, dugme
  sa zvonom pored njega, piše podsjetnik za vas.
- **{~Zelena slušalica i ljubičasta osoba|Ljubičasta osoba}** na vrhu, na Androidu, {~odmah otvaraju ekrane **Telefon** i **Kontakti**, u
  bojama njihovih ikona|odmah otvara ekran **Kontakti**, u boji njegove ikone} na početnom ekranu telefona. {~Nema ih|Nema je} i u meniju pod tri tačke.
- [~] **Dugme usluga**, ispod gornje trake, gdje ostaje dok se lista pomiče, čim su u Modulima uključena dva dijela s porukama, kaže koji se dio popisa vidi
  (**Sve usluge** ili izabrani), sa znakovima usluga, nepročitanim porukama svih i, crveno, uslugom koja sada nije
  povezana. Dodirnite ga za prozor **Usluge**: kartica za svaki uključeni dio, i bez razgovora zasad, svaka sa svojim
  nepročitanim porukama (99+ iznad 99) i tačkom, zelenom dok je njena mreža povezana, crvenom uz **Van mreže** kad
  nije. Kartica prikazuje samo taj dio: **Sve poruke** sve razgovore, **SMS** samo SMS (s razgovorima čija je
  posljednja poruka bila SMS; tu piše ako Erevos još nije SMS aplikacija), **Erevos** samo Erevos razgovore, svakog
  kontakta, šta god da je stiglo posljednje{+, a **Matrix**, **XMPP**, **Javno** i **Nostr** svoje}. **Dodaj** otvara
  Module, da uključite još, a **Označi sve kao pročitano** čita prikazani dio. Držite karticu da je pomjerite naprijed
  ili nazad ili sakrijete sa **Sakrij**: skrivena usluga ostaje uključena, ali ne šalje obavještenja i ne broji se na ikoni
  (Telegram, čije se mape mogu vidjeti na početnom ekranu, i dalje da), a njeni razgovori
  nestaju i iz **Sve poruke** (pretraga ih i dalje nalazi), a čeka na dnu prozora, gdje je dodir ponovo prikazuje. Svaka
  držana kartica, i **Sve poruke**, može postati **Otvara se prvo**: tu se Erevos otvara sa svoje ikone, a na **Sve
  poruke** dok nijedna nije izabrana.
  Razgovori i grupe na **Utišano** se ne broje, kao ni u broju na ikoni Erevosa, a ono što se upiše u pretragu ne
  mijenja brojeve. Ispod dugmeta, bez pretrage, prvo dolaze razgovori s nepročitanim porukama, pod **Nepročitano**, s
  **Označi sve kao pročitano** pored, pa ostali pod **Nedavno**.
- **Widget**, na Androidu: dodajte Erevos iz widgeta svog početnog ekrana. {~Njegovih pet dugmadi otvara ekrane
  **Telefon**, **SMS**, Erevos **Poruke**, **Kontakti** i **Kamera**, nakon lozinke kao i svaki link (Telefon i bez nje, ako to
  dozvolite). Iznad prva tri prikazuje koliko ima propuštenih poziva, nepročitanih SMS poruka i novih poruka, nikad od
  koga ni šta; s propuštenim pozivima **Telefon** se otvara na kartici **Nedavni**; **Kamera** se vidi dok je Kolekcija uključena.|Njegova dva dugmeta otvaraju ekrane Erevos
  **Poruke** i **Kontakti**, nakon lozinke kao i svaki link. Iznad **Poruka** prikazuje koliko ima novih poruka, nikad od
  koga ni šta.} Ponovo dodirnuto dugme ponovo
  prikazuje svoj ekran, i nakon što ste tamo izabrali drugu karticu. Njegove riječi prate jezik Erevosa. **Postavke**
  → **Izgled** → **Widget** određuje redoslijed njegovih dugmadi, i njegov skup ikona, boje i raspored.
- **Brza bilješka**, drugi widget na Androidu: jedan red s olovkom. Dodirnite ga i, nakon vaše lozinke, otvara se prazna bilješka
  **Razgovora sa sobom**, spremna za pisanje. Na samom početnom ekranu se ne piše, i nikad ne pokazuje vaše bilješke
  ni koliko ih je. Uzima ikone i boje Erevos widgeta.
- **Narandžasti lokot** na vrhu odmah zaključava Erevos kad je postavljena lozinka, a kad nije, otvara postavke
  zaključavanja.
- **Tri tačke** otvaraju ostalo:

| U meniju | Šta otvara |
| --- | --- |
| **Nova grupa** | Grupni razgovor s vašim kontaktima. Pogledajte [Grupni razgovori](#groups). |
| **Novi izlet** | Vani bez interneta: gdje je ko, SOS, kratke poruke. Pogledajte [Izleti](#outing). |
| **Javne grupe** | Grupu u koju svako ko ima njen link može zatražiti ulazak, s vlasnikom i adminima. Pogledajte [Javne grupe](#public-groups). |
| **Poruke sa zvjezdicom** | Poruke koje ste označili zvjezdicom, u svim vašim razgovorima. Pogledajte Meni poruke, pod Razgovor preko servera. |
| **Telefoni u blizini** | Vaše kontakte preko Bluetootha i Wi-Fi Aware ili na istoj Wi-Fi mreži, bez interneta. Pogledajte [Razgovor s telefonom u blizini](#nearby). |
| **Korisnički vodič** | Ovaj vodič. |
| **Postavke · Settings** | Posljednji red, sa zupčanikom: sve što možete podesiti, u grupama, s pretragom. Pogledajte Postavke ispod. |

Unutar razgovora, njegovo ime i slika su na vrhu, s tim kako poruke putuju: **Šifrirano** (s kraja na kraj), **Na
mreži**, **U blizini** dok je telefon te osobe povezan s vašim preko radija, ili **piše…**, sa štopericom kad poruke
razgovora nestaju. Pored njih, plava pločica s kamerom pokreće videopoziv, a zelena sa slušalicom glasovni poziv.
Dodirnite ime ili **⋯** iza njih (**⋮** na Androidu) za **Detalji** razgovora: njegova slika (dodirnite je da je
promijenite), **Pozovi**, **Video**, **Preimenuj** i **Slika**, zatim **Poruke koje nestaju**, **Blokiraj snimke ekrana**, **Prikazuj me kao da
nisam na mreži**, **Izgled razgovora**, **Sigurnosni broj**, **Premjesti u skrivene razgovore**, **Premjesti u drugi prostor** i **Obriši poruke**.
**Gotovo** ih zatvara.

**Mediji, linkovi i fajlovi**, u detaljima ispod **Traži u ovom razgovoru**, prikazuje sve što razgovor sadrži, svaku
vrstu na svojoj kartici s brojem stavki: **Fotografije** (u mreži), **Video snimci**, **Glasovne poruke**, **Muzika**,
**Fajlovi** i **Linkovi**, najnovije prve, ispod svojih mjeseci, zajedno s onima uvezenim iz Telegrama ili WhatsAppa.
Dodir otvara fotografiju ili datoteku da je pogledate ili sačuvate, pušta zvuk na licu mjesta ili otvara link nakon
pitanja; kad zadržite prst na stavci, svaka nudi **Prikaži u četu**, što vodi na njenu poruku. Na stavku koja još
nije preuzeta sa servera ide se u razgovoru, gdje je dodir preuzima. Kalendar na vrhu vodi na dan: označeni su dani koji
imaju nešto te vrste. **Idi na dan**, ispod njega u detaljima, isto radi za sam razgovor: vodi na prvu poruku tog dana.

**Zašto:** popisi se prave na ovom telefonu od onoga što on već čuva, pa nijedan server ne saznaje šta razgovor
sadrži; i čitaju se samo fotografije koje su na ekranu, kao u razgovoru, pa se razgovor s hiljadama fotografija
otvara jednako brzo kao razgovor bez ijedne.

[~] **I {+na Matrixu, XMPP-u, Nostru i }u SMS-u:** {+razgovor na Matrixu, XMPP-u ili Nostru ima na dnu **Traži u ovom
razgovoru**, **Mediji, linkovi i fajlovi**, **Idi na dan** i **Izvezi razgovor**, pored **Obavijesti**, a }SMS razgovor
{-ima **Traži u ovom razgovoru**, **Mediji, linkovi i fajlovi**, **Idi na dan** i **Izvezi razgovor** }{+ih ima }prve u svom **⋮**. Gledaju samo ono što ovaj telefon čuva od razgovora: {+poruke koje čuva razgovor na Matrixu
(ispod pretrage, **Učitaj ranije poruke** donosi starije s njegovog servera, kao vrh razgovora), poruke razgovora na
XMPP-u ili Nostru, i }svaki SMS i MMS razgovora na telefonu; odlazak na stariji SMS učitava razgovor do njega. Ništa
što upišete u pretragu ne napušta telefon. Fotografije i fajlovi su na popisu, a dodir vodi do svakog u razgovoru,
gdje ga dodir donosi s njegovog servera kao i prije, pa nijedan server ne saznaje koje ste pogledali; slike MMS-a vide
se na samom popisu. **Izvezi razgovor** ispisuje razgovor kao za kontakt, nakon istog pitanja; i razgovor skrivenog
mjesta, nakon što pitanje kaže da datoteka pokazuje da razgovor postoji.

Dobar prvi sat:

1. Otvorite **Postavke** → **Privatnost i sigurnost** → **Zaključavanje i druga lozinka** i postavite lozinku, kako
   niko ko uzme telefon ne bi mogao otvoriti Erevos.
2. Otvorite **Telefoni u blizini** iz menija na dva telefona koji su blizu jedan drugog i dozvolite ono što Android
   traži.
3. Dodajte jedno drugo pomoću **Dodaj kontakt** → **Uz mene je**, na oba telefona, kao u [Razgovor s telefonom u
   blizini](#nearby), i pošaljite poruku: ide u blizini, šifrirana s kraja na kraj, bez servera i bez interneta.
4. Da biste razgovarali s veće udaljenosti, postavite server kao u [Razgovor preko servera](#relay).

### Razgovor sa sobom i podsjetnici

**Razgovor sa sobom** je uvijek na vrhu razgovora, prikvačen, u svakom prostoru. To je razgovor u kojem nema nikog
drugog: pišite sebi bilješke, linkove, fotografije, datoteke i glasovne poruke, kao u svakom razgovoru. Ne ide nikome
drugom: ostaje šifrirano u prostoru, a ide samo na vaše vlastite povezane uređaje, šifrirano s kraja na kraj, pa svaki
ima iste bilješke i podsjetnike (pogledajte [Povezani uređaji](#devices)). Rezervna kopija uzima sve iz njega,
bilješke, fotografije, datoteke i glasovne poruke, kao i kod razgovora.

- **Podsjetnik:** dodirnite **Podsjeti me** (dugme sa zvonom pored **Dodaj kontakt**), napišite na šta da vas
  podsjeti, izaberite vrijeme (**Za 1 sat**, **Večeras u 20:00**, **Sutra u 09:00** ili bilo koji dan, sat i minut) i
  dodirnite **Podsjeti me**. Ide u Razgovor sa sobom, sa zvonom i svojim vremenom. U razgovoru, **+** → **Podsjeti me**,
  ili zadržavanje prsta na strelici za slanje, i bilješci koju pišete daje vrijeme.
- **Spolja:** meni poruke ima **Podsjeti me** u svakom razgovoru. Kalendarska datoteka (.ics) u razgovoru ima **Dodaj u
  podsjetnike**: prikazuje njene događaje, svaki s vremenom podsjećanja (njegov prvi alarm, ili kada počinje), da ih
  dodate jedan po jedan ili sa **Dodaj sve**; onaj koji je prošao se ne nudi. Riječi ili kalendarska datoteka
  podijeljeni s Erevosom iz druge aplikacije imaju **Podsjeti me** ili **Dodaj u podsjetnike** iznad razgovora.
  Kalendarska datoteka se čita samo na telefonu i nikamo se ne šalje. Vrijeme u drugoj vremenskoj zoni prikazuje se u
  vašoj; ako telefon ne poznaje zonu, događaj to kaže, da provjerite vrijeme, i dodaje se samo vlastitim dodirom. U
  razgovoru, **+** → **Podsjetnik** šalje kontaktu podsjetnik kao kalendarsku datoteku: napišite šta, izaberite kada i
  dodirnite **Pošalji**; podsjeća samo ako je kontakt doda, u {=Erevos} ili u svoj kalendar.
- **U zadano vrijeme**, na Androidu, telefon prikazuje obavijest, **Reminder** (ili **3 reminders**) – „Open Chat with
  myself to read it“, nikad ono što podsjetnik kaže, i kad je Erevos zatvoren i zaključan; kad je dodirnete, otvara
  Razgovor sa sobom, nakon lozinke. Dok ne otvorite razgovor, podsjetnik se prikazuje u njegovom redu na vrhu
  razgovora, s brojem, a u razgovoru s obojenim rubom; kad ga tamo vidite, nestaje i iz obavijesti. Na računaru, u
  web-aplikaciji ili s isključenim obavijestima, tamo ga vidite. Ako **Precizno vrijeme** nije dozvoljeno
  (**Postavke** → **Općenito** → **Dozvole**), Android ga može prikazati nekoliko minuta kasnije.
- **Zadržavanje prsta na bilješci** nudi **Kopiraj**, **Otvori** (fotografiju ili datoteku), **Podsjeti me**, ili
  **Promijeni podsjetnik** i **Bez podsjetnika**, **Premjesti u folder** te **Premjesti u otpad**.
- **Kao kartice ili kao razgovor:** vaše bilješke se prikazuju kao kartice u dvije kolone, ili više na širokom ekranu: prvo
  prikvačene, zatim najnovije. Dodirnite karticu i njena bilješka se otvara na vlastitoj stranici, u svojoj boji, gdje
  označavate kućice, dodajete stavku ili mijenjate boju, folder i tekst; glasovna poruka se sluša na svojoj kartici. Dugme
  pored lupe pretvara kartice u razgovor, jednu bilješku ispod druge, i nazad. Svaki uređaj čuva vlastiti izbor.
- **Boja i prikvačivanje:** zadržite prst na bilješci, ili je otvorite, i izaberite jednu od sedam boja. **Prikvači** je drži na
  vrhu. Oboje ide na vaše povezane uređaje.
- **Otpad:** bilješka koju obrišete ide u otpad, s **Poništi** na nekoliko sekundi, i briše se zauvijek nakon 30 dana. **⋯** →
  **Otpad** prikazuje šta je u njemu i koliko je kojoj dana ostalo: **Vrati**, **Obriši sada** ili **Isprazni otpad**. Ono što
  tamo obrišete briše se i na vašim povezanim uređajima. Uređaj sa starijim Erevosom nema otpad: tamo nestaje odmah. Događaji
  Agende ne idu tamo.
- **Na početnom ekranu** (Android): ovaj izbor u meniju bilješke stavlja samo tu bilješku na početni ekran telefona, kao widget,
  gdje označavate njene kućice bez otvaranja Erevosa. Erevos prvo pita: čita je svako ko vidi vaš ekran, a njen tekst ostaje na
  telefonu nešifrovan, da bi ga widget prikazao. Ono što tamo označite ulazi u bilješku sljedeći put kad je njen prostor
  otvoren. Bilješka ostaje tamo i kad je otvoren drugi prostor. Zaključana PIN-om, obrisana ili uklonjena iz svog menija, odmah nestaje odatle, a uklanja je i brisanje svega.
  Bilješke s PIN-om i bilješke skrivenih razgovora se nikad ne nude.
- **Folderi:** **⋯** → **Novi folder** pravi jedan. Tada se iznad bilješki prikazuju
  kartice: **Sve**, i po jedna za svaki folder, koja prikazuje samo ono što je u njemu; ono što napišete, pošaljete
  ili snimite dok je folder izabran ide u njega. Bilješka je u najviše jednom folderu: **Premjesti u folder** je
  stavlja u drugi, u novi ili **Bez foldera**. Zadržavanje prsta na kartici foldera, ili ponovni dodir, nudi
  **Preimenuj folder** i **Izbriši folder**; njegove bilješke ostaju, bez foldera. Bilješka ide na vaše povezane
  uređaje sa svojim folderom, a folder preimenovan ili izbrisan na jednom takav je i na ostalima; prazan ostaje na
  uređaju na kojem je napravljen.
- Svaki prostor ima vlastiti Razgovor sa sobom, kao i svako mjesto skrivenih razgovora, na vrhu njihovog popisa
  (pogledajte [Skriveni razgovori](#hidden)). Podsjetnici skrivenog mjesta prikazuju se tamo kad ga njegov PIN otvori;
  telefon ih javlja u njihovo vrijeme samo dok je za to mjesto uključeno **Primanje dok su zatvoreni**, u istoj
  obavijesti. Novi PIN za mjesto, s kojim ono počinje prazno, ili uklonjeno mjesto, skida njegove podsjetnike s
  telefona. Bilješke skrivenog mjesta idu samo na uređaje povezane s tim mjestom zasebno, nikad na one prostora (vidi
  [Povezani uređaji](#devices)).
- **Iz druge aplikacije:** aplikacija na telefonu može tražiti da se ovdje zadrži bilješka, kao Fasouli za plaćanje
  koje dolazi, s podsjetnikom. Erevos otvara Razgovor sa sobom nakon lozinke, u prostoru koji otvoriš, i prvo pita
  **Zadržati ovu bilješku?**, s tekstom i vremenom; samo **Dodaj** je zadržava. Ništa se ne vraća aplikaciji. Za zakazano plaćanje podsetnik dolazi ponovo, svakog meseca ili kako se plaćanje ponavlja: čim ga vidiš, prelazi na sledeći put.
- **Promjena bilješke:** **Uredi** u meniju bilješke mijenja njene riječi, i one uz fotografiju ili datoteku; tada piše
  **Uređeno** pored njenog vremena, a promjena ide na tvoje povezane uređaje.
- **Liste i naslovi:** **+** → **Lista** otvara veće polje za pisanje bilješke, s dugmadima iznad: ☐ kvadratić za
  označavanje, • stavka liste, **H** naslov, **B** podebljano i *I* kurziv. **Uredi** otvara isto polje. Kvadratić se
  označava, ili poništava, dodirom na njega, odmah u razgovoru; ispod liste piše koliko je gotovo. Bilješka se čuva
  onako kako je piše Markdown (\`- [ ]\`, \`- \`, \`# \`), pa ostaje čitljiva i u drugim aplikacijama za bilješke.
- **Pronalaženje bilješke:** lupa na vrhu pronalazi bilješke po riječima, ili po imenu fotografije ili datoteke, u svim
  folderima. Pretraga početnog ekrana ih takođe pronalazi, pod **Bilješke**: dodirom, jedna otvara Razgovor sa sobom
  kod nje, osvijetljenu na trenutak. Bilješke mjesta skrivenih razgovora pronalaze se samo u njegovom Razgovoru sa
  sobom, kad ga njegov PIN otvori.
- **Zadrži kao bilješku:** riječi, fotografija ili datoteka podijeljene u Erevos iz druge aplikacije imaju **Zadrži kao
  bilješku** iznad razgovora: ide u Razgovor sa sobom takva kakva je, bez podsjetnika, i razgovor se otvara.
- **Vlastiti PIN:** **Zaključaj PIN-om** u meniju bilješke zaključava njene riječi PIN-om koji samo ti znaš: bilješka
  tada pokazuje samo **🔒 Zaključana bilješka**, nijedna pretraga je ne pronalazi i nijedno obavještenje je ne pokazuje;
  dodir, ili **Otvori**, traži njen PIN. **Ukloni PIN** vraća njene riječi. Bilješka s fotografijom, datotekom ili
  glasovnom porukom se ne zaključava. Pogrešni PIN-ovi se broje zajedno s onima razgovora zaključanih PIN-om, i nakon
  nekoliko sljedeći pokušaj čeka. Zaboravljeni PIN se ne može ponovo pronaći, i bilješka se više ne može pročitati. Na
  tvojim povezanim uređajima ostaje zaključana, istim PIN-om. Erevos od prije prikazuje zaključanu bilješku kao praznu.
- **Ranije verzije:** svaka promjena riječi bilješke čuva prethodne, na ovom uređaju, 30 dana, najviše 20 po bilješci:
  **Ranije verzije** u njenom meniju ih pokazuju, a **Vrati ovu verziju** vraća jednu. Bilješka zaključana PIN-om ne čuva
  nijednu. Najnovijih 5 ide s bilješkom na tvoje druge uređaje, šifrirano; uređaj sa
  starijom verzijom aplikacije čuva samo svoje.
- **Promijenjena na dva uređaja:** kad je ista bilješka promijenjena na dva tvoja povezana uređaja prije nego što su
  čuli jedan za drugog, dvije promjene se spajaju red po red, na oba: na primjer kvadratić označen na telefonu i red
  dodat na računaru. Gdje su oba promijenila iste redove, ostaju obje verzije, jedna za drugom, i bilješka piše
  **Zadržane dvije verzije** dok je ne promijeniš. Riječi koje je svaki imao su među njenim ranijim verzijama. **Uporedi dvije verzije**, u njenom meniju, prikazuje ih jednu pored druge, s označenim redovima koje druga nema, a **Zadrži ovu** zadržava bilo koju. Ako je promjena previše da se spoje, ili bi spojene bile preduge, ništa se ne siječe: verzija s drugog uređaja ostaje bilješka, a tvoja postaje zasebna bilješka odmah iza nje. Bilješka zaključana na jednom uređaju ostaje zaključana: ono što je drugi u njoj promijenio prije nego što je saznao za zaključavanje se gubi.
- **Joplin i Markdown:** **⋯** → **Unos i čuvanje bilješki** unosi bilješke iz Joplin izvoza (.jex) ili iz Markdowna: jedna .md datoteka, ili
  .zip s njima u mapama, kako ih čuvaju Joplin, Obsidian i druge aplikacije za bilješke. Svaka ulazi u svoju mapu, po
  tome kad je napisana, sa svojim fotografijama i datotekama; predugačka bilješka se dijeli, nikad ne skraćuje. Traka pokazuje dokle je stiglo, s **Otkaži**:
  kad se zaustavi, ništa iz te datoteke ne ostaje. **⋯** → **Unos i čuvanje bilješki**
  takođe čuva prikazane bilješke, sve ili odabranu mapu, kao .jex za Joplin ili kao .zip s Markdownom, s njihovim
  fotografijama i datotekama, gdje odabereš: tamo je datoteka izvan Erevosa, nešifrovana. Bilješke zaključane PIN-om i
  glasovne poruke ostaju u Erevosu, a bilješke skrivenih razgovora se ne čuvaju vani. Kompatibilno s Joplinom, a da ga
  niko iz Joplina nije napravio; mreža se ne koristi. Unesene fotografije se čiste od toga gdje, kad i čime su snimljene, kao svaka fotografija; HEIC ulazi kao datoteka.
- **Kao web stranica:** **⋯** → **Unos i čuvanje bilješki** → **Sačuvaj kao web stranicu (.html)** piše prikazane bilješke, sve ili odabranu mapu, u jednu
  datoteku s njihovim fotografijama i crtežima unutra, redom Vremenske linije. Otvara je svaki preglednik, bez interneta, i štampa je.
  Prvo vas upozori: stranica nije šifrovana i ko god ima datoteku čita je. Bilješke zaključane PIN-om, glasovne
  poruke, datoteke koje nisu fotografije i događaji ostaju u Erevosu, a fotografije od preko 50 MB zajedno ne stanu sve:
  Erevos kaže koliko ih je ostalo. Ne za bilješke skrivenih razgovora.
- **Crtež:** **+** → **Crtež** otvara bijelu stranicu za crtanje ili pisanje prstom ili olovkom: šest boja, četiri pera
  (najtanje za rukopis), **Gumica** (dodir briše cijeli potez), **Poništi**, **Ponovi** i **Obriši sve**. **Zadrži** ga
  čuva kao bilješku koja ostaje crtež: dodir, ili **Crtaj po njemu** u njegovom meniju, otvara ga da crtaš dalje, a
  **Tekst crteža** mu dodaje riječi, koje pretraga nalazi. Ide na tvoje povezane uređaje kao bilješka, šifrovan; ako se
  ponovo crta na dva prije nego što su saznali jedan za drugi, uzima se najnoviji, a drugi ostaje kao zasebna bilješka
  pored njega. **Sačuvaj kao sliku** ga čuva kao PNG gdje izabereš (ne iz skrivenih razgovora), a prema Joplinu ili
  Markdownu ide kao slika. Ništa ne čita rukopis u tekst: za to bi trebala usluga izvana ili veliki model. Crtež se ne
  zaključava PIN-om. Erevos od prije prikazuje samo njegove riječi.

**Zašto:** obavijest se na zaključanom ekranu prikazuje svakome ko drži telefon, zato ono što podsjetnik kaže ostaje
šifrirano u njegovom prostoru, a Androidu se kaže samo njegovo vrijeme: obavijest nikome ne može reći šta ste htjeli
zapamtiti, niti u kojem je prostoru. A bilješke ne idu nikome osim vašim vlastitim uređajima, šifrirane s kraja na
kraj među njima kao vaši razgovori: server ih prenosi samo šifrirane.

- [~] **Iz drugih razgovora:** poruka iz {+razgovora na Matrixu, XMPP-u, Nostru ili SMS-a}{-SMS razgovora} može doći i ovdje, s podsjetnikom:
  **Podsjeti me** u njenom meniju.

### Vremenska linija {#timeline}

**Vremenska linija**, gore u Razgovoru sa sobom, pokazuje godinu vaših bilješki na jednoj stranici, mjesec po mjesec, redom
kojim ste ih pisali. Svaka ima svoj dan, prve riječi i mapu; dodirnite jednu da odete na nju u **Bilješkama**.

- **Godina:** strelice vode na druge godine koje imaju bilješke. Stupci ispod su dvanaest mjeseci, viši gdje
  ste više pisali: dodirnite jedan da odete tamo. Kad se vratite s bilješke, stranica je gdje ste je ostavili.
- **Do tri bilješke na vrhu godine:** držite bilješku, ovdje ili u **Bilješkama**, i dodirnite **Izdvoji na vrh** njene
  godine. Dobija ★, vidi se i iznad mjeseci, a ostaje i na svom mjestu ispod; **Ukloni s vrha** godine to poništava.
  To se čuva šifrovano uz bilješku: vaši drugi povezani uređaji pokazuju iste, a i web-stranica koju sačuvate.
- **Mapa:** odaberite jednu u traci iznad i vide se samo njene bilješke, i u stupcima.
- **Bilješka je na danu kad je napisana**, i kad je kasnije promijenite ili ima podsjetnik; ono što vas čeka je u
  [Agendi](#agenda). Bilješka zaključana PIN-om pokazuje samo da je zaključana.

Vremenska linija se crta na vašem uređaju iz bilješki koje imate: ne čuva ništa svoje i ne šalje ništa.

### Agenda {#agenda}

Razgovor sa sobom ima gore tri kartice: **Bilješke** i **Vremenska linija**, kao iznad, i **Agenda**, koja po danima pokazuje šta te čeka.
U njoj su događaji koje upišeš, bilješke s podsjetnikom i dogovori iz tvojih razgovora. Sve
ostaje šifrovano u prostoru, kao i bilješke, i ide samo na tvoje povezane uređaje.

- **Događaj:** **Novi događaj** ima naslov, dan i sat ili **Cijeli dan**, mjesto, koliko se često ponavlja i
  koliko prije želiš podsjetnik. Obavijest telefona kaže samo da podsjetnik postoji, nikad šta u njemu piše.
- **Sedmica:** mreža dana i sati. Zadrži događaj na trenutak i prevuci ga na drugi sat ili dan (mišem ga samo
  prevuci); **Poništi** ga vraća. Dodirni prazno mjesto za novi događaj tu. Čitač ekrana ga pomjera svojim radnjama.
- **Mjesec:** svaki dan s onim što ima: tačke na telefonu, imena gdje ima mjesta. Dodirni dan i njegovi događaji su ispod
  mjeseca; **Novi događaj** tada počinje tog dana. Strelice idu na prethodni ili sljedeći mjesec, a **Danas** vraća.
- **3 dana:** ista mreža s više mjesta za svaki dan. Sljedeći put Agenda se otvara kako je ostavljena.
- **Događaj koji se ponavlja:** pod **Ponavlja se**, svakih nekoliko dana, sedmica, mjeseci ili godina, danima u sedmici koje izabereš ili, na
  primjer, trećeg ponedjeljka u mjesecu. Može se završiti određenog dana ili nakon nekoliko puta. Ako neki promijeniš, prevučeš ili obrišeš, Erevos pita
  da li samo taj dan ili **Svaki put**.
- **Kopiraj na drugi dan**, u događaju, pravi još jedan isti.
- **Blijedo, s isprekidanom linijom:** vrijeme predloženo u razgovoru na koje još nema odgovora. Dodir otvara razgovor.
- **Rođendani** tvojih kontakata se također vide, oni s telefona kad Erevos smije čitati njegove kontakte; u skrivenim razgovorima samo
  kontakata koji su u njima. Isključuju se u **Drugi kalendari**.
- **Dogovor s nekim:** u razgovoru ili grupi, **+** → **Dogovor** šalje vrijeme za dogovor. Druga
  strana odgovara **Da**, **Ne** ili **Drugo vrijeme**, i tek kad kaže da, dogovor je u obje Agende. Ako prevučeš već dogovoren, novo
  vrijeme prvo ide drugoj strani: dok ne kaže da, važi staro. Otkazati ga može bilo ko od vas dvoje. Stariji {=Erevos}
  ga prikazuje kao anketu.
- **Drugi kalendari** se također vide ovdje, svaki u svojoj boji, i **samo se čitaju**: Erevos u njih ništa ne upisuje. Na
  Androidu oni s telefona (Google, Samsung i drugi), kad to dozvoliš, a na svakom uređaju jedan preko linka (Proton
  i drugi), koji se pita svaki put kad se otvori Agenda i, ako početni ekran ima karticu Agende, i kad se on prikaže, najviše jednom u pola sata i ponovo kad se Erevos otvori. Ko ima takav link može čitati taj kalendar, a njegov
  server vidi tvoju internet adresu, osim ako ide kroz Tor. Linkovi se čuvaju šifrovani, samo na ovom uređaju.
- **Pošalji u razgovor** šalje događaj iz drugog kalendara kao dogovor: naslov, vrijeme i mjesto, koje vidiš i
  možeš prvo promijeniti, nikad njegove goste, bilješke ili linkove. Uz uključeno **Šalji i promjene**, kako je na početku, i promjena
  vremena, naslova ili mjesta ide u razgovor čim otvoriš Erevos. Ako se događaj tamo obriše, prvo te pita da li da to javi.
- **Donesi događaje jednom** kopira događaje za narednu godinu iz datoteke kalendara (.ics) ili s telefona, da ih pomjeraš i
  mijenjaš kako želiš. Ako ih doneseš ponovo, ništa ne dolazi dvaput.
- **Skriveni razgovori** imaju svoju Agendu, u svom vlastitom Razgovor sa sobom. Za dogovor odatle,
  **Prikaži i u mojoj otvorenoj Agendi**, na početku isključeno, u otvorenu stavlja samo **Zauzeto**, ili ime koje upišeš, i vrijeme: nikad
  s kim, ni odakle je. Toliko vidi ko otvori tvoje razgovore. Kad se promijeni događaj iz drugog
  kalendara koji si odande poslao, Erevos te pita čim otvoriš skrivene razgovore, i šalje promjenu samo ako dodirneš
  **Da, pošalji**. Ono što za to pamti ostaje u njima.

**Zašto:** kalendar govori jako mnogo o čovjeku, zato ono što ovdje dogovoriš nije ni na jednom kalendarskom servisu: samo na tvojim
uređajima i na uređajima ljudi s kojima si to dogovorio.

### Kretanje prevlačenjem

- **Nazad:** prevucite udesno bilo gdje na ekranu da se vratite nazad, kao što to radi strelica nazad. Okrugla strelica
  izlazi slijeva; pustite kad bude cijela, ili brzo povucite, i vraćeni ste. Ako pustite ranije, ostajete. U razgovoru
  radi ono što radi njegova strelica nazad: nazad na popis razgovora, ili izlaz iz skrivenih razgovora, koji se
  zatvaraju. U **Detalji** razgovora ih zatvara.
- **Kartice:** prevucite ulijevo ili udesno da pređete na susjednu karticu, kao kad dodirnete njeno dugme: {~**Sve
  poruke**, **SMS**, **Erevos**}{+, **Matrix**, **XMPP** i **Nostr**}{~ na početnom ekranu (one uključene u Modulima),
  **Tastatura**, **Nedavni** i **Favoriti** u ekranu **Telefon**,} filteri u ekranu **Kontakti** i kompleti naljepnica.{~
  Na početnom ekranu dijelovi se biraju u prozoru **Usluge**, dugmetom ispod gornje trake.}
- Na ekranu s karticama prevlačenje samo mijenja karticu, i na redovima njenog popisa, a iza prve ili posljednje
  kartice ne radi ništa: tamo se vratite strelicom nazad.{~ SMS razgovor se arhivira ili briše zadržavanjem prsta na
  njemu.}
- **Pročitano prevlačenjem:** na početnom ekranu prevuci udesno razgovor s nepročitanim porukama, dalje od lijeve ivice
  ekrana, i označen je kao pročitan kad nestane **Poništi**, kao da ga otvaraš: druga strana može saznati da je
  pročitan, a poruke s tajmerom počinju. Od lijeve ivice prevlačenje i dalje mijenja karticu. Razgovor bez nepročitanog, istim prevlačenjem, označava se **kao nepročitan**, tačkom, samo na ovom uređaju: druga strana ništa ne saznaje. Otvaranje s liste ili nova poruka uklanja tačku; isto i ponovno prevlačenje. Dugo pritisnut, razgovor nudi isto kao **Označi kao pročitano** ili **Označi kao nepročitano**.

### Postavke

**Postavke · Settings**, posljednji red menija (tri tačke), sadrži sve što u Erevosu možete podesiti, u grupama, kao
što to rade vlastite postavke telefona. Na drugim jezicima naziv je na tom jeziku i na engleskom, kao
**Einstellungen · Settings**, kako bi se pronašao i na jeziku koji ne znate čitati.

- **Pretraži postavke,** na vrhu, pronalazi postavku po početku njenih riječi, sa ili bez dijakritičkih znakova, i
  pokazuje gdje se nalazi, kao {~**Telefon i SMS › SMS**|**Privatnost i sigurnost › Skriveni razgovori**}. Dodirnite je da je otvorite.
- **Koliko ste vidljivi?** Ispod pretrage, tri izbora o tome ko vidi internet adresu vašeg telefona: **SPEED**,
  **ANONYMOUS** i **INVISIBLE**. Ispod svakog, otvoreno oko označava ko vidi adresu; precrtano oko, s precrtanim
  imenom, ko je ne vidi. **Šta se mijenja** otvara njihov ekran. Pogledajte [Koliko ste vidljivi?](#direct).
- **Jezik · Language,** red ispod, otvara popis jezika, pogledajte Jezik ispod.
- **Grupa** otvara popis svojih postavki, a postavka otvara svoj ekran. Postavka s dijelovima, kao {~**SMS**|**Rezervne kopije**}, navodi ih,
  i svaki dio se otvara zasebno. Dugo objašnjenje ispod podešavanja prikazuje svoju prvu rečenicu, uz **Više** za ostatak i **Manje** da se ponovo skupi.
- **Prikazuje se samo ono što ovdje radi:** na računaru, na Sailfish OS-u i u web-aplikaciji nema {~**Telefon i SMS**,
  |}Tora ni LoRa, a grupa u kojoj ovdje nema šta da se podesi ne prikazuje se.
- [~] **Samo uključeni moduli:** postavke isključenog modula, kao što su {+**Matrix** ili }**Telefon i SMS**, također se
  ne prikazuju: pogledajte [Moduli](#modules).

| Grupa | Šta sadrži |
| --- | --- |
| **Općenito** | **Jezik**, {~**Moduli**, |}**Ažuriranja**, **Daj Erevos obližnjem telefonu** (Android), **Šta je novo**, **O Erevosu**, **Podržite Erevos** i **Dozvole** (Android i web-aplikacija). Pogledajte Jezik ispod, {~[Moduli](#modules), |}[Ažuriranja](#updates) i [Erevos obližnjem telefonu](#give-app). |
| **Izgled** | **Stil i boje** (površina, staklo, stil, tema, boje i tekst na obojenim površinama, s pregledom), **Pozadina**, **Poruke** (oblik oblačića), **Ikone u pokretaču** (Android), **Widget** (Android) i **Vibracija na dodir** (Android). Pogledajte [Izgled](#appearance). |
| **Obavijesti** | **U pozadini** (Android i aplikacija za računar): primanje i zvonjenje dok je Erevos zatvoren, i obavijest o porukama; na računaru, ostaje li Erevos pokrenut sa zatvorenim prozorom. **Obavijesti dok je Erevos zatvoren**: Web Push u web-aplikaciji, UnifiedPush aplikacija na Androidu. **Broj na ikoni**: koliko poruka nije pročitano, na ikoni Erevosa. Pogledajte [Na iPhoneu](#iphone) i [Na računaru](#desktop). |
| **Privatnost i sigurnost** | **Koliko ste vidljivi?** (SPEED, ANONYMOUS ili INVISIBLE: ko vidi vašu internet adresu, i kako idu pozivi), **Zaključavanje i druga lozinka** (zaključavanje pri otvaranju Erevosa, lozinka, privatnost ekrana, otisak prsta ili lice, druga lozinka), **Skriveni razgovori** (PIN-ovi 4 mjesta), **Pomoć osobe od povjerenja** (tko može zatražiti da dodiruje ovaj telefon u pozivu), **Gumb za paniku** (s lozinkom za paniku), **Kalkulator umjesto Erevosa** (Android, u Izgledu), **Snimci ekrana** (Android) i **Ova web-aplikacija** (samo web-aplikacija). Pogledajte [Koliko ste vidljivi?](#direct), [Zaključavanje lozinkom](#lock), [Druga lozinka](#second), [Skriveni razgovori](#hidden) i [Gumb za paniku](#panic). Vidi i [Obriši me odasvud](#forget). |
| **Server i mreže** | **Putevi**, **Server** (otvara **Dodaj kontakt** s otvorenim **Za napredne korisnike**), **Kućni server**, **Tor** (Android), **Nostr**{+,}{- i} **LoRa radio** (Android){+, **Matrix**, **XMPP** i **Nostr razgovori**}. Pogledajte [Razgovor preko servera](#relay), [Kućni server](#home-relay), [Preko Tora](#tor), [Preko Nostra](#nostr){+,}{- i} [Preko LoRa radija](#lora){+, [Matrix](#matrix), [XMPP](#xmpp) i [Razgovori s drugim Nostr aplikacijama](#nostr-chats)}. |
[~] | **Telefon i SMS** (Android) | **Telefon**, postavke aplikacije za telefon, iste kao **Telefon** → **Postavke**. **SMS**, u dijelovima: **Erevos kao SMS aplikacija**, **Pronađi Erevos na broju**, **SMS kad ništa drugo ne radi**, **Imena iz vaših kontakata**, **Arhiva, spam i otpad**, **Filter spama**, **Blokirani brojevi**, **Povlačenje SMS-a**, **Dvije SIM kartice** (samo s dvije SIM kartice) i **Novi SMS**. Pogledajte [Telefon](#phone) i [SMS](#sms). |
| **Podaci i uređaji** | **Rezervne kopije**, **Dijelovi rezervne kopije**, **Povezani uređaji** i **Uvezeni razgovori**. Pogledajte [Rezervne kopije](#backup), [Dijelovi rezervne kopije kod prijatelja](#backup-pieces), [Povezani uređaji](#devices) i [Uvezeni razgovori](#import). |
| **Za testiranje** | **Test servera**, **Test radija** (Android) i **Zapis za testiranje**. Pogledajte [Ekrani za testiranje](#tests). |

### Jezik

Erevos je na engleskom, grčkom, njemačkom, francuskom, španskom, italijanskom, portugalskom i srpskohrvatskom. Kad se
prvi put pokrene, prati jezik telefona ako je to jedan od ovih (telefon na srpskom, hrvatskom, bosanskom ili
crnogorskom pokreće se na srpskohrvatskom), a inače je na engleskom. Da ga promijenite, otvorite meni (tri tačke),
dodirnite **Postavke · Settings**, njegov posljednji red, a zatim prvi red tamo, **Jezik · Language**. Na drugim
jezicima oba su navedena na tom jeziku i na engleskom, kao **Einstellungen · Settings** i **Sprache · Language**.
Zatim dodirnite jezik, svaki naveden svojim riječima: **Ελληνικά**, **English**,
**Deutsch**, **Español**, **Français**, **Italiano**, **Português** ili **Srpskohrvatski**. Cijela aplikacija se
mijenja odmah.

- **Ovaj vodič** je takođe na svakom od ovih jezika i naziva dugmad onako kako ih aplikacija prikazuje na vašem. Na
  jezicima osim engleskog i grčkog, neka riječ nova u aplikaciji može se neko vrijeme prikazivati na engleskom, dok
  se ne prevede.
- **Čuva se na telefonu:** izbor se čuva na ovom telefonu, izvan svakog prostora, pa se i ekran za lozinku prikazuje
  na tom jeziku, i svaki prostor se otvara na njemu. Nije zapečaćen: ko god drži telefon može vidjeti koji ste jezik
  izabrali.
- **Androidove obavijesti** (dolazni poziv, nove poruke, Erevos koji prima u pozadini) su na grčkom kad je Erevos na
  grčkom, a na engleskom na svim ostalim jezicima.

## Moduli {#modules}

Erevos se sastoji od dijelova, svojih modula: samog **Erevosa** (njegovi vlastiti razgovori, grupe i pozivi, šifrirani
s kraja na kraj, sa skrivenim razgovorima), **Telefona**{- i}{+,} **SMS-a**{+ i razgovora s **Nostr**, **Matrix** i **XMPP**
aplikacijama}. **Zbirka** (vaše fotografije i datoteke, šifrirane) također je modul. Telefon i SMS postoje samo na Androidu, Zbirka na Androidu, u aplikaciji za računar, u web aplikaciji i na Sailfish OS-u. Bilo koji može biti uključen, i sam Erevos, jedan ili više,
barem jedan: **Postavke** → **Općenito** → **Moduli** uključuje ili isključuje svaki u bilo koje vrijeme.

Pri prvom pokretanju ih bira **Što ćete koristiti?**, svaki s onim što radi (pogledajte [Prvi koraci](#start)). Nakon
ažuriranja svaki modul ostaje uključen, kao prije, dok ih ne promijenite.

- **Isključen:** isključen modul se ne pokreće: ništa od njega ne radi, ne čeka na serveru niti zvoni, pa je Erevos
  lakši, brže se otvara i troši manje baterije. Nigdje se ne prikazuje: ni na početnom ekranu, ni u svom meniju, ni u
  postavkama, a ikone Telefona i SMS-a nestaju među aplikacijama telefona. Veza, obavijest ili widget koji još vode do
  njega kažu da je isključen, uz **Otvori module**.
- **Ništa se ne briše:** njegovi razgovori, kontakti, računi i postavke vraćaju se kad se ponovo uključi. Kontakti,
  zaključavanje lozinkom, prostori, rezervne kopije i Postavke uvijek su tu, šta god da je uključeno.
- **Ponovo uključen:** uključeni modul se odmah pokreće, a **Dozvole** pokazuju šta Android treba dozvoliti za njega,
  kao pri prvom pokretanju.
- **Novo s ažuriranjem:** modul koji dođe s ažuriranjem, kao Zbirka sa 7, uključen je, i tamo gdje ste module izabrali
  prije nego je došao, dok ga ne isključite.
- **Telefon ili SMS isključen** dok je Erevos još aplikacija za telefon ili aplikacija za SMS: Android i dalje daje
  Erevosu pozive ili SMS-ove, sačuvane kao prije. **Otvori zadane aplikacije** bira drugu aplikaciju.
- **Samo Telefon:** bez ijednog modula koji donosi poruke, početni ekran to kaže, uz **Telefon** i **Moduli**.
- [~] **SMS poruke telefona na povezanom uređaju:** računar ili preglednik nema svoje SMS poruke, pa tamo nisu
  prekidač. Dok ih telefon daje, **Moduli** ih prikazuju kao poruke telefona, a isključuju se na telefonu:
  **Postavke** → **Telefon i SMS** → **SMS** → **I na mojim povezanim uređajima**, pogledajte [SMS](#sms).
- **Čuva se na telefonu:** izbor vrijedi za ovaj telefon, isti u svakom prostoru, i čuva se izvan prostora, kao ikone,
  jer se Telefon može otvoriti bez lozinke.

**Zašto:** ne žele svi sve. Ko koristi {=Erevos} samo kao telefon, ili samo za Nostr, dobija aplikaciju koja radi samo
to, i telefon koji u pozadini ne čeka poruke koje nikad ne stižu.

## Razgovor s telefonom u blizini {#nearby}

Dok je prostor otvoren, na bilo kojem ekranu, Erevos traži druge {=Erevos} telefone oko sebe, preko Bluetootha i, gdje
ga telefon ima, Wi-Fi Aware, te na Wi-Fi mreži na kojoj se nalazi, i telefone i računare. Nisu potrebni ni internet,
ni SIM kartica, ni Wi-Fi mreža. Prenosi poruke vašim kontaktima, šifrirane s kraja na kraj kao i one preko servera.

Traži tek kad je uključeno **Traži telefone u blizini**, pod **Za napredne korisnike** → **U blizini, bez interneta**,
u **Dodaj kontakt**: isključeno je dok ga ne uključiš, na oba telefona, a do tada sve ide preko servera. Samo **Uz
mene je**, u Novom razgovoru, traži i bez toga, dok je njegova stranica otvorena, da bi se dodao kontakt.

1. Otvorite **Telefoni u blizini** iz menija na oba telefona. Prvi put Android traži dozvolu za pronalaženje uređaja u
   blizini (na Androidu 12 i starijem i za lokaciju); dozvolite to, inače se telefoni ne mogu pronaći.
2. Ako još niste kontakti, dodajte jedno drugo: na oba telefona dodirnite **Dodaj kontakt**, a zatim **Uz mene je**, i
   dodirnite **Iste · Poveži** čim oba pokažu iste slike, kao u [Razgovor preko servera](#relay). Bez servera svaki telefon
   daje samo svoje ključeve, i možete se povezati samo u blizini, dok ga ne budete imali.
3. Izaberite kontakt, pišite u traci za poruku na dnu i dodirnite strelicu za slanje. Kad telefon te osobe odgovori,
   na vrhu razgovora piše **U blizini**.

- **Dok je prostor otvoren:** veze se pokreću kad se prostor otvori, bez obzira na to koji je ekran prikazan, a
  prestaju kad se otvori drugi prostor: kad se zaključa, prostor nastavlja raditi iza ekrana za lozinku. Poruka iz
  blizine prikazuje se na početnom ekranu kao i poruka preko servera, a i poziv tamo zvoni. Na Androidu veze ostaju
  aktivne i s Erevosom u pozadini, dok je **U pozadini** postavljeno na **Primaj i zvoni**. Da bi se tada štedjela
  baterija, telefone traži rjeđe: Wi-Fi Direct svakih deset minuta, Wi-Fi Aware jedan minut od svakih pet, a na istoj
  Wi-Fi mreži druge čuje dvadeset sekundi od svake dvije minute. Telefon u blizini tako može biti pronađen nekoliko
  minuta kasnije; aktivne veze ostaju aktivne, a čim je Erevos na ekranu, traži jednako često kao i prije.
- **Domet:** nekoliko desetina metara na otvorenom, manje kroz zidove.
- **Wi-Fi Aware:** brži, ali ga nemaju svi telefoni. Bluetooth radi na svima; preko njega se dva telefona povežu i kad samo jedan vidi drugi, minut-dva kasnije. Da ga zaustavite, isključite **Traži
  preko Wi-Fi Aware**, iznad **Pronađi Erevos na istoj Wi-Fi mreži**.
- **Ista Wi-Fi mreža ili hotspot:** telefoni na jednoj Wi-Fi mreži, ili na hotspotu jednog telefona, pronalaze jedni
  druge i komuniciraju direktno, čak i kad ta Wi-Fi mreža nema interneta; isto važi i za desktop aplikaciju. Ako
  Android pita da li da ostane na Wi-Fi mreži bez interneta, ostanite. Svi na toj Wi-Fi mreži mogu vidjeti da je tu
  neka Erevos aplikacija, ali ne i čija. Zaštitni zid (firewall) računara mora propuštati port 47905 (UDP i TCP). Da
  to zaustavite, isključite **Pronađi Erevos na istoj Wi-Fi mreži** pod **Za napredne korisnike** → **U blizini, bez
  interneta**, u ekranu **Dodaj kontakt**.
- **Vlastita Wi-Fi mreža (Android 10 i noviji):** bez zajedničke Wi-Fi mreže, dva {=Erevos} telefona jedan blizu drugog
  prave vlastitu malu Wi-Fi mrežu (Wi-Fi Direct) i komuniciraju preko nje kao na istoj Wi-Fi mreži: brže nego preko
  Bluetootha, a poziv ide preko nje bez interneta. Ništa ne pita; svaki telefon, gdje može, ostaje i na svojoj Wi-Fi
  mreži. Svi u blizini mogu vidjeti da je tu {=Erevos} telefon i mogli bi se pridružiti toj maloj Wi-Fi mreži, ali bi
  dobili samo zapečaćene bajtove. Potrebno je da je **Pronađi Erevos na istoj Wi-Fi mreži** uključeno; da zaustavite
  samo ovo, isključite **Napravi Wi-Fi mrežu s telefonima u blizini** ispod toga. Isključeno je na svakom telefonu dok ne uključite **Napravi Wi-Fi mrežu s telefonima u blizini**: s tim bi stranac u blizini mogao dobiti mrežnu vezu s telefonom.
- **Na Samsung telefonu** **Traži preko Wi-Fi Aware** i **Napravi Wi-Fi mrežu s telefonima u blizini** su isključeni
  dok ih ne uključite: dok ih neka aplikacija koristi, Samsung traži da se isključi njegovo vlastito dijeljenje.
  Bluetooth i ista Wi-Fi mreža rade i bez njih.
- **Drugi telefoni u blizini** dobijaju samo zapečaćene bajtove koje ne mogu otvoriti, i to samo dok telefon vašeg
  kontakta nije poznat: od tada ono što šaljete ide samo njemu. Glasovne poruke idu samo kontaktu za kojeg se zna da je
  u blizini. Za fotografije i datoteke potreban je server.
- **Uz server,** svaka poruka ide i preko njega, pa se ništa ne gubi ako veza pukne; kopija koja stigne druga ne
  prikazuje se ponovo. Ako server nije dostupan, važi kopija iz blizine.
- **Prenose ih drugi telefoni:** kad server nije dostupan, a vaš kontakt nije u blizini, {=Erevos} telefoni u blizini
  preuzimaju i vašu poruku, zapečaćenu za server vašeg kontakta. Svaki je čuva najviše tri dana, predaje je najviše
  dvama drugim telefonima koje sretne i predaje je tom serveru preko vlastitog servera čim može; isto radi i vaš. Ne
  mogu je čitati niti saznati od koga je i za koga: vide samo adresu servera. Ostaje i kad se Erevos zatvori,
  zapečaćena na telefonu. Vaše ostaju u vašem prostoru i idu samo dok je on otvoren. Prenošenje za druge je uključeno
  dok ne isključite **Prenosi poruke za druge** pod **Za napredne korisnike** → **U blizini, bez interneta**, u ekranu
  **Dodaj kontakt**, i samo za servere na internetu preko TLS-a (wss://): nepoznata osoba u blizini nikad ne može
  natjerati vaš telefon ili vaš server da se obrate serveru na lokalnoj mreži ili na samom telefonu. Vaše vlastite
  poruke prenose telefoni u blizini koji to imaju uključeno.
- **Donose ih drugi telefoni:** obrnuto, kad vaš telefon nema internet, {=Erevos} telefon pored njega koji ima internet i
  prenosi za druge uzima ono što vas čeka na vašem serveru i predaje vam to u blizini. Erevos pita jednom za svaki
  takav telefon, i za telefon kontakta, jer neznanac može da prenese poruke kontakta da bi izgledao kao on, i samo dok
  je u prvom planu: **Telefon blizu vas ima internet. Da donese vaše poruke?** Taj telefon saznaje koji je red na
  vašem serveru vaš i kad ga čitate; nikad šta vaše poruke kažu, a njih otvara samo vaš telefon. Znajući red, mogao bi
  da uzme vaše poruke pre nego što stignu do vas, pa čim vaš telefon ponovo ima internet sam prelazi na novi red i
  tiho to kaže vašim kontaktima. Za skrivene razgovore pita posebno, i samo dok su na ekranu, jer bi taj telefon
  saznao da postoji drugi red, pa time da mogu postojati skriveni razgovori. Nikad za server do kojeg se stiže samo
  preko Tora. Vaš telefon radi isto za telefone pored sebe dok je **Prenosi poruke za druge** uključeno, nikad dok ide
  preko Tora, a sa servera koji nije njegov samo kad kažete da, upozoreni da taj server tada vidi internet adresu vašeg
  telefona.

**Zašto:** paket ne kaže za koga je, pa niko u blizini iz njega ne može saznati čiji je. Dok telefon vašeg kontakta ne
odgovori na nekoj vezi, ni vaš telefon ne može znati koji je od telefona u blizini njegov: zato kratki paketi idu
svima, svaki ih isproba, a od prvog koji ga otvori ta veza je veza vašeg kontakta. Glasovna poruka, u većim
dijelovima, čeka na to.

> Poruka iz blizine otvara se samo u prostoru koji ima taj kontakt. Poruka za neki drugi prostor ovog telefona čeka u
> memoriji, najviše šest sati, dok se taj prostor ne otvori. Poruka za skrivene razgovore otvara
> se samo dok su otvoreni, ili primaju i zatvoreni, a do tada isto čeka.

**Zašto:** veze u blizini pripadaju telefonu, a ne prostoru, i ništa na njima ne imenuje prostor: ono što stigne
isprobava se u razgovorima prostora koji je otvoren, a za ostale se neko vrijeme čuva u memoriji, nikad se ne
upisuje na telefon. Skriveni razgovori ih koriste
i sami, ali ono što čuju je njihovo: veza na kojoj se čuo skriveni kontakt čuva se odvojeno od veze prostora, samo u
memoriji i samo dok su ti skriveni razgovori otvoreni ili primaju i zatvoreni, pa prostor nikad ne sazna da je neki
njihov kontakt u blizini; a u eteru njihove poruke izgledaju kao poruke prostora. Nikad ne nose tuđe poruke, njihove
nikad ne nose drugi, i nikad ne idu preko LoRa{~ ni SMS-om}.

**Bluetooth koji se ne može pratiti:** ono što vaš telefon šalje preko Bluetootha da bi ga drugi našli kaže samo da
je u blizini telefon s Erevosom, sa slučajnim brojem koji se mijenja svakih devet do dvanaest minuta, a na Androidu 8
i novijem s adrese koja se mijenja s njim. Tako neko ko sluša na jednom mjestu pa na drugom ne može znati da je to isti
telefon, barem ne po Erevosu. Otvorene veze ostaju otvorene. Telefoni sa starijim Erevosom nalaze vaš, a vaš njih, kao
i prije.

**Odmori neko vrijeme:** 15 minuta ili sat vremena Erevos ne traži nijedan telefon u blizini, što štedi bateriju, a onda sam traži
ponovo. **Bluetooth velikog dometa**, na početku isključeno, doseže udaljenije telefone, sporije, dok je Erevos na
ekranu; treba biti uključeno na oba telefona, uz Bluetooth koji to može.

## Preko LoRa radija {#lora}

S Meshtastic LoRa radiom povezanim s telefonom preko Bluetootha ili USB-C kabla, Erevos dopire do Erevosa s radiom na istoj mesh
mreži, kilometrima daleko, bez interneta: direktno ili preko Meshtastic radija između njih. Isključeno je dok ne
postavite radio, i samo na Androidu.

1. Uključite radio blizu telefona, ili ga spojite s telefonom USB-C kablom, koji ga i napaja. Kablom se ništa ne
   uparuje: Android pita smije li Erevos koristiti radio; označite **Uvijek**, inače pita ponovo svaki put kad se radio
   ponovo pokrene. Ako je aplikacija Meshtastic povezana s radiom, prvo je tamo odspojite: radio se povezuje samo s
   jednom aplikacijom odjednom.
2. Otvorite **Postavke** → **Server i mreže** → **LoRa radio**, dodirnite **Pronađi moj radio**, pročitajte šta piše i
   dodirnite svoj radio kad se pojavi. Radio koji još nije uparen traži svoj PIN: prikazuje se na ekranu radija, ili
   je 123456.
3. Novi radio nema **regiju**, i bez nje ništa ne šalje: izaberite je u **Postavkama radija**, na istom ekranu. Erevos
   prvo nudi onu iz vremenske zone telefona: provjerite da li je to zemlja u kojoj ste (EU_868 u cijeloj Evropi). Kad
   vremenska zona i postavke jezika telefona upućuju na različite regije, pita u kojoj ste zemlji i prvo nudi obje.
   Radio već podešen na drugu regiju od one iz vremenske zone telefona prikazuje se tako, da to provjerite.
4. Vaš kontakt radi isto sa svojim, na istoj mesh mreži: ista regija i isti prvi kanal.
5. Pišite kao i uvijek. Kad server nije dostupan i nijedan telefon nije u blizini, tekst ide preko LoRa veze, a linija
   ispod razgovora to i kaže. Kad ga je server preuzeo, ali vam je kontakt u posljednjih sat vremena pisao preko LoRa
   veze, ide i preko LoRa veze, jer možda nema internet.

- **Samo tekst, i to sporo:** poruka ide u dijelovima od oko 220 bajtova, svaki po sekundu-dvije u eteru, a zakon
  radiju dozvoljava samo ograničeno vrijeme emitiranja (u EU desetinu svakog sata). Zato LoRa prenosi samo tekstove i
  brisanja, i to samo kad to ništa drugo ne može. Glasovne poruke, fotografije i datoteke čekaju u razgovoru, označene
  s **Na čekanju**, i odlaze same čim ih server ili telefon u blizini mogu preuzeti; i za pozive je potrebno jedno od
  toga. Prva poruka kontaktu traje duže, jer sadrži ključeve.
- **Oznake:** kad mu je vaša poruka stigla preko LoRa veze, njegov {=Erevos} to javlja takođe preko LoRa veze, pa se
  pojavi **✓✓**; **Pročitano** dolazi s njegovom sljedećom porukom.
- **Šta je s njom bilo:** držite pritisnutu poruku koja je otišla preko LoRa veze: njen meni kaže šta je javio vaš
  radio: čeka na radiju, poslana je, drugi radio ju je proslijedio, nijedan radio je nije proslijedio nakon tri
  pokušaja, ili nije stigla biti poslana na vrijeme. Samo **✓✓** kaže da je stigla na njegov telefon.
- **I preko LoRa:** u detaljima razgovora, dok je vaš radio povezan, vaše poruke tom kontaktu idu preko LoRa veze
  pored servera, za nekoga ko je često bez interneta. Svaka uzima nekoliko sekundi emitiranja. Ako tvoj radio nije povezan kad jedna ode, ide preko LoRa čim se ponovo poveže.
- **Kada ne stigne potvrda:** vaš tekst koji je otišao preko servera, a za koji za deset minuta nije stiglo **✓✓**,
  sam ide i preko LoRa dok je vaš radio povezan, i još jednom nakon trideset minuta, svakom kontaktu; iz skrivenih
  razgovora samo dok su otvoreni. Najviše deset tekstova na sat, najnoviji prvi; njegov meni tada kaže da je otišao
  preko servera i preko LoRa. Telefon kontakta ga prikazuje jednom, kojim god putem prvo stigne.
- **Kad se radio ponovo pokrene** s novim postavkama, ono što čeka ode samo čim se ponovo poveže.
- **Rezervni dijelovi, i dugi tekstovi sažeti:** poruka od dva dijela ili više ide s rezervnim dijelovima iza sebe,
  jednim na svaka četiri, pa {=Erevos} vašeg kontakta nadoknadi dijelove izgubljene usput, bez ponovnog slanja; traže
  malo više vremena u eteru. Dug tekst ide sažet, manji i bez ikakvog gubitka, kontaktu čiji {=Erevos} čita sažete
  poruke, pa traži manje dijelova, ili uopšte stane; kratak ide kakav jeste.
- **Svakom radiju u dometu:** svaku poruku čuje svaki radio u okolini, a Meshtastic radiji je prosljeđuju dalje, kao
  što to Meshtastic radi. Svaki Erevos je isproba; otvara je samo radio vašeg kontakta. Preko LoRa veze ništa se ne
  prenosi za druge, osim na izletu, pogledajte [Izleti](#outing).
- **Njegovo ime i lokacija:** Meshtastic radiji povremeno javljaju svoje ime svakom radiju u dometu, a i gdje se
  nalaze ako imaju GPS ili fiksnu poziciju, nešifrirano. Erevos to sprječava kod vašeg (**Skriveno**): postavlja mu
  ulogu Client hidden, isključuje GPS i uklanja fiksnu poziciju. I dalje odgovara radiju koji pita za njegovo ime, pa
  mu u aplikaciji Meshtastic dajte ime koje ništa ne govori o vama. **Javlja se svima u dometu** vraća ulogu i GPS,
  nakon upozorenja; fiksna pozicija ponovo se postavlja u aplikaciji Meshtastic. Ako radio ne zadrži postavke, LoRa
  ekran to kaže.
- **Ostaje povezan** dok Erevos radi, i sam se ponovo povezuje kad se radio vrati u domet. Radio koji se nije povezao sat vremena traži se zatim svakih deset minuta, i u pozadini, a odmah kad Erevos dođe naprijed ili se otvori njegov LoRa ekran. **Isključi LoRa** vraća
  radiju ulogu i GPS, ako je povezan, a zatim prekida vezu s njim i zaboravlja ga. Skriveni razgovori nikad ne idu
  preko LoRa veze.
- **Postavke radija:** osim regije, **Skokovi** (koliko puta radiji smiju prenijeti poruku dalje, obično 3),
  **Snaga** (**Najviše dozvoljena**, ili **Niža**, koja štedi bateriju radija i čuje se manje daleko) i **Emitovanje**
  (isključeno, radio samo sluša). Svaka je objašnjena jednostavnim riječima na ekranu. Radio se ponovo pokreće sa
  svakom promjenom i sam se ponovo povezuje. Njegovi kanali ostaju u aplikaciji Meshtastic.
- **Kablom:** ovako se povezuju radiji čiji je USB njihov vlastiti serijski port, kao Heltec T114, RAK4631 i ESP32-S3
  ploče; ostali se povezuju preko Bluetootha. Kablom ništa o vezi ne ide kroz zrak. Kad
  priključite radio, Android nudi da otvori Erevos, na njegovom LoRa ekranu; može to ponuditi i za druge ploče istih
  proizvođača, gdje je dovoljno **Otkaži**.
- **Njegov GPS:** isključen, a uključen samo tokom izleta, da radio zna gdje ste ako vaš telefon utihne. Radiju bez
  GPS-a, kao što je Heltec T114, tokom izleta umjesto toga telefon kaže gdje ste. U oba slučaja on to kaže samo na
  vlastitom šifriranom kanalu izleta, njegovim članovima, nikad na otvorenom.
- **Repetitor na visini:** za rezervni radio ostavljen na vrhu ili krovu tokom izleta: prosljeđuje ono što čuje, da
  ostali dosegnu dalje, i kaže samo svoje ime, jednom sedmično. Uključite ga ovdje, ostavite ga tamo s njegovom
  baterijom, i poslije ga vratite na **Isključeno**.
- **Firmver radija:** za Heltec T114 povezan preko Bluetootha, **Njegov firmware** kaže njegovu verziju i nudi
  **Ažuriraj radio** kad postoji novija, isprobana s Erevosom (samo na Androidu, nikad tokom izleta). Svaka dolazi s
  novom verzijom Erevosa, koja zna njen paket: Erevos ga uzme sa svog servera i provjeri prije slanja, tako da nijedan
  server ne bi mogao dati radiju drugi. Pusti radio dok traje, i poslije se ponovo poveže. Držite telefon pored radija,
  oba napunjena. Ako ne uspije, radio čeka u svom bootloaderu: **Pokušajte ponovo** ga šalje ponovo odavde, ili
  pošaljite firmver kablom s računara. Ostali radiji se ažuriraju u aplikaciji Meshtastic ili na flasher.meshtastic.org.
  Dok nijedan firmware nije testiran sa ovom verzijom Erevosa, to piše: nije greška.

**Zašto:** ono što Meshtastic radio kaže o sebi ide nešifrirano, svakome ko sluša kilometrima daleko: njegovo ime i
lokacija mogli bi otkriti gdje ste i povezati radio s vama, pa ga Erevos drži skrivenim osim ako ne izaberete drukčije.
A kako zakon radiju dozvoljava samo ograničeno vrijeme emitiranja, LoRa se čuva za vaše vlastite tekstove, kad ih
ništa drugo ne može prenijeti, nikad za ono što bi drugi telefoni htjeli da prenosi.

> LoRa radio se čuje kilometrima daleko, a njegov signal može se pratiti do mjesta gdje se nalazi, skriven ili ne. Ono
> što Erevos šalje ostaje šifrirano s kraja na kraj, ali svako s radiom može saznati da vaš radio šalje, kada i koliko.
> S postavkom **Javlja se svima u dometu**, svako s radiom može pročitati i njegovo ime i lokaciju.

**Iste postavke kao drugi:** dva radija se čuju samo s istim postavkama. Na LoRa ekranu, **Pokaži moje** ili **Kopiraj moje**
daje tvoje drugima kao kod koji počinje s EREVOS-LORA, a **Zalijepi njihove ovdje** ga poredi s tvojima i nudi da
tvoj radio podesi isto. Prvo pita kad se mijenja regija. Kad poruka ne ode preko LoRa, Erevos
kaže zašto, onako kako je radio javio.

## Gdje ste, uživo {#live}

U razgovoru s kontaktom, **+** → **Lokacija** ispod mjesta nudi **Ili je dijelite uživo**: na 15 minuta, sat, 8 sati,
ili **Dok ne zaustavim**. Erevos tada svake minute šalje kuda idete, šifrirano s kraja na kraj, kako idu poruke
razgovora: preko servera, Nostra ili telefona u blizini. Dok je vaš LoRa radio povezan i kontakt se nedavno čuo preko
LoRa veze, ide i preko LoRa veze, svakih pet minuta, u vlastitom malom paketu. Na Androidu.

- **Dok traje:** vidi se obavještenje, s **Zaustavi**. Uz **Dok ne zaustavim**, Erevos jednom dnevno pita da li
  nastaviti.
- **U razgovoru:** kartica ispod zakačenih poruka kaže gdje je drugi: koliko daleko i u kom pravcu, koliko više ili
  niže, prije koliko, kojim putem je stiglo, i koliko baterije ima njegov radio. **Prikaži na karti** to pokazuje na
  karti sačuvanoj na telefonu (pogledajte [Karte bez interneta](#maps)); bez karte za to mjesto, samo mjesta, sa
  sjeverom gore.
- **U grupi:** u vašoj grupi, ne javnoj, **+** → **Lokacija** → **Ili je dijelite uživo** dijeli gdje idete sa svakim
  članom, svake minute, unutar poruka grupe, šifrirano s kraja na kraj njenim ključem, nikad preko LoRa veze. Kartica
  **Karta grupe** na vrhu pokazuje svakog člana koji tu dijeli svoju, koliko daleko, u kom pravcu i prije koliko, i sve
  na karti; niko se ne vidi ako nije izabrao da dijeli. Izlazak iz grupe to zaustavlja.
  Ako neko uđe dok dijelite, rečeno vam je, s **Prekini dijeljenje**. Grupa s više od 30 drugih ga nema.
- **Ko vidi gdje sam:** u **Postavke** → **Privatnost i sigurnost** kaže s kim dijelite i do kada, i ima **Zaustavi
  sve**. Gumb za paniku tiho zaustavlja svako dijeljenje.
  Prikazuje i izlete koji vide gdje ste: **Zaustavi sve** njih ne zaustavlja, napustite izlet, ili ga završite ako ga vodite, u **Izletima**.
- **Skriveni razgovori** takođe dijele uživo, samo kroz svoje razgovore dok su otvoreni, nikad preko LoRa veze; svako
  dijeljenje prestaje, uz poruku kontaktu, kad se zatvore.

**Zašto:** mjesto poslano jednom zastari za minut hoda. Ono uživo ide samo onome koga izaberete, samo onoliko koliko
kažete, šifrirano s kraja na kraj, a dnevno pitanje sprječava da zaboravljeno dijeljenje traje zauvijek.

> S kim dijelite vidi kuda idete, svake minute, dok ne prestane. Preko LoRa veze svako s radijem može znati da vaš
> emituje, ali ne šta ni za koga.

## Izleti {#outing}

Za šetnju, uspon ili vožnju čamcem gdje nema interneta: svako vidi gdje su ostali, preko LoRa radija i telefona u
blizini, šifrirano s kraja na kraj vlastitim ključem izleta. SOS, kratki tekstovi, i obavještenje kad se neko izgubi
ili udalji. Na Androidu, najbolje s LoRa radijem za svakog (pogledajte [Preko LoRa radija](#lora)).

1. Prije polaska, dok ima interneta, otvorite **Postavke** → **Server i mreže** → **Izleti** → **Novi izlet**: njegovo
   ime, koliko traje, ko ide (samo vaši kontakti), karte koje koristi (pogledajte [Karte bez interneta](#maps)) i koja
   udaljenost je prevelika.
   Ili iz menija početnog ekrana, **Novi izlet**. Dok izlet traje, ostaje prikačen na samom vrhu vaših razgovora, crven
   kada se čuje SOS ili ide vaš; dodirnite ga da ga otvorite.
   Tamo se vide najviše dva; ostali u jednom redu koji otvara Izlete.
2. Svako odmah dobije poziv, s ključem izleta, i dodirne **Idem**. Kome nedostaje neka od njegovih karata, kaže mu se
   da je preuzme.
   **Spremno za polazak** ili **Još nije spremno** stoji iznad liste na svakom telefonu: karte izleta (nikad spremno dok neka nedostaje, još stiže ili je tu samo djelimično), gdje ste (pronađeno u zadnjih 15 minuta), radio ako je podešen (povezan, regija podešena), ko je unutra i kada se zadnji put neko čuo, **„Dobro sam“ s tajmerom**, i podsjetnik da napunite telefon i radio, čiju bateriju Erevos ne može pročitati.
3. Napolju držite radio povezan. Gdje ste ide preko LoRa veze kad ste se pomjerili oko 100 metara, najviše svake dvije
   minute, i svakih šest minuta kad ostajete na mjestu, da bi ostali znali da ste tu; preko interneta svake minute, gdje
   ga ima. Izlet pokazuje svakog člana, koliko daleko i u kom pravcu, i na karti.

- **SOS:** držite **SOS** tri sekunde. Ide s vašom lokacijom, svakih pola minute, kasnije svake dvije minute, dok neko
  ne dodirne **Vidio sam**, i nakon kraja izleta, najviše jedan dan; tada vaš ekran kaže **Vaš SOS je viđen**. Prije
  nego što vaš telefon pronađe gdje ste, ide bez toga, a ostali vide posljednje mjesto koje su imali od vas. Pored je
  **Pozovi 112**. Telefoni ostalih zvone obavještenjem kao alarmom i vibriraju, i zaključani, govoreći samo da ih izlet
  treba.
- **SOS svima:** dok vaš SOS ide, **SOS svima s Meshtastic radijom** prvo pita, pa ga šalje nešifrovano na otvorenom
  kanalu radija svakome s Meshtastic radijom u dometu: SOS, gdje ste i vrijeme, nikad vaše ime, svakih 5 minuta dok ne
  dodirnete **Zaustavi SOS svima**. Svako ga može pročitati i ne može se povući; nije služba spašavanja, i možda ga čuje
  malo njih. Ono što u međuvremenu stigne na tom kanalu pokazuje se kao s nepoznatog radija, nešifrovano, možda nije
  istina.
- **„Dobro sam“ s tajmerom:** u izletu, pod **„Dobro sam“ s tajmerom**, izaberite **30 minuta**, **1
  sat** ili **2 sata**, i dodirnite **Dobro sam** prije nego što vrijeme istekne. Deset minuta prije pita vas
  obavještenje. Ako to ne kažete, vaš telefon sam obavještava druge, s tim gdje ste, i preko LoRa, a njihovi telefoni
  zvone kao alarm; pored vas vide da niste rekli, a vaše posljednje mjesto je na mapi. Dodir na **Dobro sam** poslije
  im kaže da ste dobro. Samo na vašem telefonu; **Isključeno** to zaustavlja.
- **Ruta:** dok izlet traje, vaš telefon čuva kuda je išao, samo svoju rutu, šifrovanu u prostoru i nigdje poslatu.
  Kad izlet završi, ili ga napustite, Izleti pitaju da li da je zadržite: **Zadrži ga** je zadržava, šifrovanu, u
  **Zadržane rute**, gdje je **Prikaži** crta na mapi, a **Obriši** je briše; **Obriši je** u pitanju je odmah briše.
  Bez odgovora u roku od 7 dana, briše se. Zadržane rute idu u rezervne kopije prostora.
- **Mape od telefona do telefona:** vani bez interneta, član koji ima mape izleta dodirne **Daj mape** pored njih;
  drugi na istom Wi-Fi-ju, ili na hotspotu tog telefona, sami uzimaju mape koje im nedostaju, od telefona do
  telefona, bez servera, šifrovano s kraja na kraj ključem samo za članove izleta, i svaka mapa se provjeri prije
  nego što se zadrži. Mapa koja je tako stigla zadržava se za izlet, kao ona preuzeta za njega. **Prestani davati**
  to zaustavlja; zaustavlja se i kad izlet završi. Na Androidu i u desktop aplikaciji.
- **Kratki tekstovi:** do 160 bajtova svaki (na grčkom oko 80 slova), s brzim: **Dobro sam**, **Sačekajte me**,
  **Vraćam se**, **Trebam pomoć**, **Ovdje**. Vođino **Spremni?** pita sve, a oni odgovaraju jednim dodirom.
- **Izgubljen ili daleko:** ko se nije čuo više od 15 minuta piše **nije se čuo više od 15 minuta**, ko je dalje nego
  što izlet dozvoljava **dalje nego što je dozvoljeno**, uz obavještenje. Petnaest minuta prije kraja, svako dobije i
  obavještenje. Pored svakog člana, **čuo vas je prije … minuta** kaže kad je njegov telefon posljednji put rekao da je
  čuo vaš.
  Telefon koji još nije našao gdje je ipak svakih nekoliko minuta kaže da je tu: piše **čuje se, bez lokacije**, ne
  izgubljen.
- **Vrijeme u eteru:** izlet kaže koliko je vaš radio potrošio od etera ovog sata. Preko pola, lokacije idu rjeđe;
  pred kraj idu samo lokacije i SOS, a tekstovi čekaju da se eter oslobodi.
- **Pitajte njihov radio:** kad telefon člana utihne, **Pitaj njihov radio gdje su** pita njegov radio na vlastitom
  kanalu izleta, nakon što je njegov telefon rekao koji je radio njegov. Odgovara s mjestom koje mu je telefon zadnje
  rekao, ili koje je našao njegov GPS, uzetim samo ako je novije od onoga što je stiglo s telefona.
- **Ovaj telefon je baza:** telefon ostavljen gdje ima interneta, s radijem, prenosi izlet između LoRa veze i interneta,
  da vide i oni kod kuće. Telefon člana s radijem takođe prenosi preko LoRa veze ono što mu je stiglo preko telefona u
  blizini. Ništa drugo se ne prenosi. Telefoni baze i vođe čuvaju posljednje tekstove, SOS koje još niko nije vidio,
  odgovore na njih i produženje, jedan sat, najviše 8, i ponovo ih šalju preko LoRe članu koji se ponovo čuje nakon 10
  minuta tišine; nikad stara mjesta.
- **Za kraj:** vođa ima **Više vremena**, koje preko LoRe stiže i do onih bez interneta, i **Završi izlet za sve**;
  ostali **Napusti izlet**, i vođa to sazna. Vaša lokacija tada prestaje ići, i kad mu istekne vrijeme. **Prekini
  dijeljenje** u obavještenju o vašoj lokaciji zaustavlja ono što ide u razgovore; izlet i dalje vidi gdje ste dok ga ne
  napustite.

**Zašto:** daleko od interneta, sam telefon ne može reći gdje mu je vlasnik. LoRa radio doseže kilometre, a vlastiti
ključ izleta čuva ono što kaže za njegove članove.

> Svako s radijem može znati da radiji emituju, kada, koliko i otprilike odakle, ali ne ko ni šta. Telefon ostavljen
> kao baza vidi sve s izleta, kao član.

## Karte bez interneta {#maps}

Karta sačuvana na telefonu pokazuje gdje su vaši kontakti kad nema interneta: u lokaciji uživo i na izletu.
**Postavke** → **Server i mreže** → **Karte bez interneta**, u aplikaciji na telefonu.

- **Za preuzimanje:** karte koje nudi server Erevosa, napravljene od OpenStreetMapa, sa putevima, stazama, rijekama, mjestima i vrhovima, imena na Vašem jeziku gdje ih OpenStreetMap ima. **Preuzmi** donosi
  jednu u dijelovima; ako stane, **Preuzmi ponovo** nastavlja odakle je stalo. Ono što stigne provjeri se prema listi,
  i briše ako nije karta koju lista navodi.
- **Nova karta:** **Nova karta** otvara kontinente; izaberite jedan, pa zemlju, pa njenu regiju, stajući gdje
  želite, ili pretražite zemlju, regiju ili grad i izaberite koliko okolo. Pretraga se radi u popisu na telefonu, pa ono
  što upišete nikad ne napušta telefon. Server kaže koliko je karta velika za svaki nivo detalja (**Svaka ulica i
  staza**, **Putevi i sela**, **Samo glavni putevi i gradovi**), izreže onu koju izaberete iz karte svijeta kad
  zatražite, i briše je sat nakon što stigne na vaš telefon, ili dan nakon rezanja. Server saznaje koje mjesto
  birate, i koliko detalja, čim ga izaberete, čak i ako ga ne preuzmete; kroz Tor, ne i vašu adresu.
- **Samo jedno područje:** **Samo jedno područje** pored karte prikazuje je sa servera, dio po dio: pomjerajte je dok
  krst ne bude tamo kuda idete, izaberite od **25 km** do **150 km** oko njega, i **Koliko prostora treba** kaže
  veličinu; **Preuzmi** preuzima i čuva samo taj kvadrat, pod imenom koje mu date, ne cijelu zemlju. Server vidi koje
  područje preuzimate; preko Tora ne vidi ko. Ako se prekine, počinje iznova.
- **Na mobilnim podacima** Erevos prvo pita, s veličinom karte: **Preuzmi sada** ili **Sačekaj Wi-Fi**.
- **Preko Tora:** lista i karte stižu preko Tora, pa server ne vidi vašu internet adresu (pogledajte [Preko
  Tora](#tor)). U ANONYMOUS i INVISIBLE uvijek.
- **Na telefonu:** sačuvane karte i prostor koji zauzimaju; svaka se može obrisati, i kasnije ponovo preuzeti.
- **Čuvane šifrovane:** svaka karta i njihova lista čuvaju se šifrovane na telefonu, ključem u sigurnoj memoriji samog
  telefona, ne vašom lozinkom: ko može otvoriti Erevos, vidi ih, ali ono što od njih ostane na telefonu nakon dugmeta za
  paniku nikad se ne otvara, jer ono prvo briše ključ. Skriveni razgovori vide iste karte, i nikad nijednu ne preuzimaju
  niti brišu.
- **Izgled karte:** **Uobičajeno**, **Za šetnju** (staze crvene i šire, i već izdaleka, vrhovi s visinom ranije) ili **Jednostavno sivo** (samo sive boje, voda ostaje plava), za sve karte; i pored karte koja ispunjava ekran. Izbliza, ulice i ceste imaju ime uzduž sebe, a autocesta bez imena svoj broj.
- **Reljef:** izohipse i osjenčane padine, ucrtane u kartu. U **Nova karta**, ispod veličina, **Koliko prostora treba** pita koliko je velik za izabrano mjesto, a **Preuzmi** ga donosi; pored sačuvane karte, **Reljef** ga traži za područje te karte. Čuva se odvojeno, na popisu kao **Reljef:** i mjesto, i ucrtava se u svaku kartu tog mjesta: linije svakih 100 m, izbliza svakih 20 m, s visinom napisanom na svakoj petoj. Server ga pravi od visina koje Mapterhorn skuplja iz otvorenih izvora, i saznaje mjesto kao i za novu kartu; preko Tora ne vašu adresu.
- **Gdje je nema:** ispod lokacije uživo, karte grupe ili izleta, **Pronađi kartu** traži od servera njegovu listu, tek
  tada, i nudi najmanju kartu koja ima to mjesto, s njenom veličinom.
- **Za izlet:** čim ste u njemu, karte koje je izabrao vođa stižu same, nekoliko minuta kasnije, preko Wi-Fi mreže, do
  200 MB ukupno; inače izlet kaže **Karta: nedostaje** s veličinom, i **Preuzmi sada**. One se brišu mjesec dana nakon
  kraja izleta, osim ako ste ih sami preuzeli.
- **Na karti:** povucite je da je pomjerite, **+** i **−** da priđete bliže ili odete dalje. Na njoj se vidi zahvala
  saradnicima OpenStreetMapa.

**Zašto:** karta učitana s interneta kaže svom serveru kuda gledate. Karta na telefonu radi bez ikakvog interneta, a
karte su iste za sve, pa preuzimanje jedne kaže samo da ju je ovaj telefon preuzeo. Karta izrezana kad je zatražite kaže serveru koje ste mjesto izabrali i koliko detalja, a kroz Tor ne i vašu adresu.

## Razgovor preko servera {#relay}

Server čuva jednosmjerne redove: svaki telefon ima vlastiti red, a ko god ima njegov **link za
kontakt** može ubacivati poruke u njega. Server ne čuva naloge, imena ni brojeve telefona i ne može čitati poruke: one
su šifrirane s kraja na kraj, a ključeve imaju samo dva telefona. Svaki telefon može koristiti vlastiti server: poruka
kontaktu na drugom serveru zapečaćena je za njegov server i predaje se vašem, koji je prosljeđuje dalje, pa server te
osobe nikad ne vidi adresu vašeg telefona. Telefon bez servera dobija mjesto na serveru svog kontakta, pogledajte **Bez
vlastitog servera** ispod.

**Zašto:** s redovima i bez naloga nijedan server ne čuva popis ko koga poznaje i nikome ne treba vaš broj telefona ni
e-mail da bi vas dosegao: ko god ima vaš link za kontakt može pisati u vaš red, a čitate ga samo vi.

1. Na početnom ekranu dodirnite **Dodaj kontakt**. Dok nešto nedostaje, na vrhu **Kako ste sada povezani**
   jednostavnim riječima kaže kako vas kontakti dosežu: preko vašeg servera, preko Nostra bez servera ili samo u
   blizini; kad sve radi, ne prikazuje se. Sa serverom, polje na samom vrhu nalazi kontakt po imenu ili dodaje link
   zalijepljen u njega. Zatim dolazi jedno pitanje, **Kako želiš da se povežeš s nekim?**, a svaki odgovor otvara vlastitu
   stranicu: **Uz mene je**, **Daleko je** i **Imam njegov kod**, kao u koracima od 4 do 6 ispod. Prva dva su velika; **Imam njegov kod** se otvara iz **Nalepi**, u retku **Dobio si kod ili link?** ispod njih, a način povezivanja, šifriranje i putevi biraju se sami. Tri mala dugmeta ispod
   otvaraju ostalo: **Moj link**, **Blokirani kontakti** i **Za napredne korisnike**, gdje su vlastite postavke
   servera, a telefon koji još nema server ima još jedno, **Nemam pozivnicu**, koje otvara istu stranicu; **Postavke** →
   **Server i mreže** → **Server** otvara „Dodaj kontakt“ s tim postavkama otvorenim.
2. Pod **Za napredne korisnike** upišite adresu u polje **Adresa servera**: \`ws://<adresa računara>:7879\` za server na
   vlastitoj mreži ili \`wss://relay.example.org\` za server na internetu. Dodajte **Token** ako ga server traži.
3. Erevos sam pravi vaš red na njemu, nekoliko sekundi kasnije, i kaže **Red na serveru je napravljen**: sve radi, tekstovi, fotografije, glasovne poruke,
   pozivi i grupe, a **Kako ste sada povezani** nestaje, jer ništa ne nedostaje. Ako ne uspije, bilješka kaže zašto; **Napravi moj red na serveru**, ispod adrese, pokušava ponovo.
4. **Uz mene je**, za nekoga ko je pored vas: na oba telefona dodirnite **Dodaj kontakt**, a zatim **Uz mene je**. Dva
   telefona se sama pronađu, preko Bluetootha ili Wi-Fi mreže koju dijele, i svaki prikaže **Pronađen je telefon** sa
   šest slika. Pogledajte oba ekrana: kad su slike iste, istim redom, svako od vas dodirne **Iste · Poveži**, i postajete
   kontakti, bez servera, bez interneta i bez ikakvog kucanja. **Nisu iste** ostavlja taj telefon po strani. Slike
   nastaju iz ključa koji dva telefona naprave međusobno, pa bi telefon koji bi se našao između njih svakome pokazao
   druge; svaki telefon daje svoj link za kontakt tek kad njegov vlasnik kaže da, šifriran tim ključem. Stranica traži
   telefone samo dok je otvorena, i kad je **Traži telefone u blizini** isključeno, a ono ostaje isključeno; u
   skrivenim razgovorima i u web-aplikaciji ništa ne traži. Pod **Ako se ne pronađe** stranica ima ostale načine za
   nekoga ko je pored vas: QR kod za njegovu kameru, koji je pozivnica tamo gdje vaš server dopušta ovom telefonu da
   poziva, a inače vaš link za kontakt; **Pokaži kod od 8 cifara**, koji druga osoba ukuca kao u koraku 6; **Skeniraj
   njegov** i **Ukucaj njegov kod**, za njen; i, na Androidu, **Nema {=Erevos} na svom telefonu?**, koje joj daje samu
   aplikaciju. QR kod se tamo prikazuje malen; dodir ga prikazuje velikim.
   Svaki telefon umjesto **Pronađen je telefon** prikazuje ime koje je druga osoba sebi dala, a kad je više telefona
   uz vas, **Ko je pored tebe?** ih prvo navede: telefon kaže svoje ime, šifrirano, samo telefonima uz njega na kojima
   je otvorena ova stranica, a ime ne dokazuje ništa, slike dokazuju. Kontakt dodan slikama od početka je
   **Provereno**, i **Povezani ste** to kaže; dodan drugačije kaže **Dodano**, a detalji razgovora kažu **Dodato · još
   nije provereno** pod **Sigurnosni broj** dok ga ne provjerite uživo.
   Razgovor s nekim ko je tako dodan pita jednom, iznad poruka, **Je li ovo sigurno …?**: **Provjeri sada** otvara sigurnosni broj i kod za fotografisanje, **Ne sada** uklanja pitanje zauvijek. Ako se nakon nekog vremena ne pojavi nijedan
   telefon, **Drugi telefon nije pronađen** kaže šta vjerovatno nije u redu, uz **Traži ponovo** i **Poveži QR
   kodom**.
5. **Daleko je**, za nekoga ko nije s vama: stranica pravi pozivnicu, jedan link za jednu osobu, unutar poruke spremne za
   slanje. Dodirnite **Pošalji pozivnicu** i izaberite aplikaciju kojom ide (u pregledniku i na računaru, **Kopiraj
   pozivnicu**), ili **QR kod pozivnice** da je pokažete kao kod. Ta osoba dodirne link: s Erevosom na njenom telefonu
   otvara se u njemu, a bez njega link prvo pokaže gdje ga može nabaviti. Njen telefon se zatim pridružuje vašem
   serveru s vlastitim pristupom, bez ikakvog kucanja, i postajete kontakti. Stranica kaže dokle se stiglo, **Pozivnica
   je spremna**, **Čeka se da je otvori**, **Povezani ste**, a u međuvremenu je možete napustiti: čim se njen telefon
   pridruži, ona se prikaže u vašim razgovorima. Više o pozivnicama u Pozivanje nekoga novog, niže. Tamo gdje ovaj
   telefon ne može napraviti pozivnicu, još bez servera, u skrivenim razgovorima ili na povezanom računaru, stranica
   umjesto toga daje vaš link za kontakt za slanje: ta osoba ga otvori u Erevosu, ili ga zalijepi pod **Imam njegov
   kod**. Na stranici se link u poruci prikazuje skraćeno, bez sredine; ono što se šalje, kopira ili prikazuje kao QR
   kod uvijek je cijeli link. Ispod toga, **Razgovarate li upravo telefonom?** ima **Pokaži kod od 8 cifara**: izgovorite
   cifre u pozivu, druga osoba ih ukuca kao u tački 6, i odmah ste kontakti, bez slanja pozivnice. Oboje trebate otvoren {=Erevos}
   i internet, a vi ostajete na ovoj stranici dok ih ne ukuca.
6. **Imam njegov kod**, za ono što vam je druga osoba dala. Ukucajte 8 cifara koje njen telefon prikazuje pod **Uz
   mene je** ili **Daleko je** → **Pokaži kod od 8 cifara**, pored vas ili izgovorenih u pozivu: tada svaki telefon ima drugi kao kontakt.
   Sam kod nikad ne napušta telefone: dokazuju jedan drugom da ga znaju, a njihovi linkovi za kontakt idu šifrirani
   ključem koji daje samo isti kod. Sastaju se na javnim Nostr serverima, koji ne vide ni kod ni linkove, a ko pogađa
   ima 3 pokušaja prije nego što se kod zatvori. Kod važi 10 minuta. Ispod cifara zalijepite njen link za kontakt ili
   pozivnicu u polje i dodirnite **Dodaj**, ili dodirnite **Skeniraj njegov QR kod** i snimite QR kod na njenom
   ekranu, ili **Iz fotografije njegovog QR koda** za snimak ekrana ili fotografiju koda koju vam je poslala. Erevos
   ga čita i odmah je dodaje. Na računaru, na Sailfish OS-u i u web-aplikaciji **Skeniraj njegov QR kod** traži
   fotografiju koda; na iPhoneu nudi i kameru. Na Androidu otvara vlastiti skener Erevosa: držite kod unutar okvira i čita se čim se vidi, bez snimanja fotografije i bez otvaranja kamere druge aplikacije; dugme za svjetlo pomaže u mraku. Isti skener se otvara svuda gdje Erevos traži da skenirate ili snimite QR kod kamerom. Možete i staviti **Skeniraj QR** među brza podešavanja telefona: odmah otvara skener, a ono što pročita ide samo tamo gdje ga pošaljete, u Razgovor sa sobom ili jednom od vaših {=Erevos} kontakata, nikad drugoj aplikaciji; otvara ga i link erevos://scan. Na Androidu kod Wi-Fi mreže nudi **Povežite se na ovu Wi-Fi mrežu**, od Androida 11: sam Androidov ekran pita prije nego što je doda, a Erevos ne čuva ništa od nje; mjesto (geo:) se prikazuje na Erevosovoj karti; događaj iz kalendara nudi **Dodaj u podsjetnike**, kao datoteka kalendara. I skriveni razgovori imaju ovu stranicu.
7. **Moj link**, ispod ta tri, je vlastiti QR kod i link za kontakt ovog telefona. Neka drugi telefon skenira kod
   kamerom, a zatim otvori link u Erevosu. Ekran **Dodaj kontakt** pokazuje šta sadrži: dodirnite **Dodaj u
   razgovore** samo ako ste ga sami skenirali. **Dodaj i poveži s jednim od mojih kontakata** također dodaje osobu,
   povezanu s kontaktom koji izaberete, čije ime razgovor preuzima. Kod je kratak, pa ga čita svaka kamera. Ko ga
   skenira, odgovara svojim linkom za kontakt, a zatim mu ovaj telefon prvi piše. Kod je nov svaki put kad se stranica
   otvori i vrijedi jednom: ko ga prvi skenira, odmah postaje kontakt; ko ga skenira poslije, ili uzme link koji
   podijelite, prvo piše zahtjev za poruku. **Veliki QR kod, bez interneta** umjesto toga prikazuje cijeli kod, koji
   radi u blizini bez interneta, a **Mali QR kod** vraća nazad. **Podijeli**, ispod njega, šalje kratak link koji
   svaka aplikacija dopušta dodirnuti; na Androidu otvara {=Erevos}, koji pita prije nego ga preuzme. Da biste nekoga
   dodali njegovim QR kodom za kontakt, vašem telefonu prvo treba server. Ovaj QR kod radi samo ako oba telefona imaju
   server, kao što stranica kaže: inače koristite **Uz mene je**, ili pozivnicu iz **Daleko je**. **Skeniraj njegov** i
   **Iz fotografije njegovog QR koda**, ispod, čitaju odavde kod drugog telefona. Isto vrijedi za dodir: dok se
   prikazuje mali kod za kontakt, a NFC je na Androidu uključen, drugi telefon ga uzima ako njegovu poleđinu
   prislonite uz poleđinu svog. Radi samo dok je Erevos u prvom planu, ne u pozadini, i nikad s velikim QR kodom. Na Androidu, dok se QR kod Erevosa prikazuje za skeniranje, ovdje ili bilo gdje drugdje u Erevosu, ekran ostaje upaljen i svijetli najjače što može, najviše 3 minute, da ga druga kamera odmah pročita; kad se kod zatvori, ekran je opet onakav kakvim ga telefon podesi.

**Dodirni telefone**, na Androidu ili Sailfish OS-u s NFC-om, dolazi prvo u **Dodaj kontakt** kada ovaj telefon to može. Dodirnite ga na oba telefona i držite ih leđima uz leđa, otključane, 2-3 sekunde: jednim dodirom svaki daje drugom svoj link za kontakt, i svaki dodaje drugog već kao **Provereno**, kao slikama iz **Uz mene je**. Odgovara samo telefon na kojem je ta stranica otvorena, samo dok je Erevos ispred s otključanim ekranom, i najviše 10 minuta. Kad je NFC isključen, **Uključi NFC** otvara podešavanja telefona. Dva telefona sa Sailfish OS-om trebaju oba Sailfish OS 5. **Ili skeniraj QR kod**, ispod, je za iPhone, računar, ili kad NFC ne hvata. Nakon 10 minuta **Dodirni ponovo** ga ponovo pokreće. Dodir dokazuje samo da je neki telefon bio nekoliko centimetara od vašeg, pa dodirnite samo telefon koji vidite u njihovoj ruci. Detalji razgovora tada kažu **Provjereno dodirom** ispod **Sigurnosni broj**. Ako ih razdvojite prerano, telefon koji je dobio njihov, a nije stigao dati svoj, to kaže: dodirnite ih ponovo.

Koji god način izaberete, završava na **Povezani ste**: slika te osobe, **Njegovo ime u tvojim razgovorima**, koje je
njen telefon možda rekao i koje možete promijeniti, i **Napiši poruku** ili **Dodaj još nekoga**. Novi razgovor
pojavljuje se na početnom ekranu pod imenom **kontakt** i prvim znakovima ključa te osobe, dok ne dobije ime:
**Preimenuj** u njegovim detaljima daje mu ga. Odmah nakon što je ovdje dodate, **Poveži s jednim od mojih kontakata**
ispod obavijesti da je dodana omogućava vam da umjesto toga izaberete jedan od svojih kontakata (**Ne sada** to
preskače): razgovor preuzima ime tog kontakta, ako nema vlastito, a kartica kontakta prikazuje razgovor. Skriveni
razgovori nude samo vlastite kontakte, nikad kontakte telefona. Dovoljno je da jedan telefon doda drugi: dodavanje
linka pokreće šifrirani razgovor i drugom telefonu kaže kako da odgovori, pa on prikaže razgovor sljedeći put kad
pogleda svoj red, što radi svakih nekoliko sekundi.

**Šta server vidi od razgovora:** svi vaši kontakti pišu u vaš jedan red. Kad svaki telefon dobije poruku od drugog,
svaka poruka između njih još jednom se zapečaćuje za telefon kojem ide, ključem koji je taj telefon dao unutar
razgovora, pa je za server svaka od njih niz nasumičnih bajtova jedne od nekoliko veličina i iz njih ne može saznati
kojem razgovoru pripadaju. Prva poruka razgovora, i sve poslane prije nego što stigne odgovor, to i dalje otkrivaju.
Server i dalje vidi s koje adrese stiže svaka poruka, i kada. A svaka serveru, u jednom bajtu koji on čita, kaže šta
nosi: poruku koju neko čita, riječ između telefona (da je poruka stigla ili pročitana, kucanje, prisutnost na mreži,
reakcije, novi ključevi) ili poziv koji zvoni. Tako server vidi koje su poruke, i kada počinje poziv, bez obzira na to
jesu li obavijesti uključene ili ne: tako obavijest zatvorene web-aplikacije može da ih broji, kao i obavijest
zatvorenih skrivenih razgovora.

### Načini ulaska na server

Server koji traži token pušta telefon na četiri načina. Svaki način završava se vlastitim tokenom telefona na serveru, pa
onaj ko vodi server može ukloniti bilo koji pojedinačni telefon.

- **Otvoreno mjesto:** server koji ih daje, kao LPHL-ov, sam daje mjesto telefonu koji ga tamo nema, bez pozivnice i bez
  računa. Pri prvom pokretanju, kad se koraci završe, Erevos uzima jedno na LPHL-ovom serveru i tamo pravi
  vaš red (pogledajte [Prvi koraci](#start)); **Koristi LPHL-ov server**, na početnom ekranu prostora bez servera i bez
  razgovora, također uzima jedno. Telefon sam pravi svoj token i serveru daje samo njegov SHA-256. Takvo mjesto je za
  vaše vlastite razgovore: ne može pozivati ni posuđivati mjesta. Svaki dan može napraviti 20 redova, provući kroz
  server 300 MB datoteka, svaku od najviše 100 MB, 30 puta uzeti ono što treba pozivu preko servera i poslati 5000 poruka na druge servere: kad
  dosegne jedno od toga, Erevos to kaže, a sutradan se nastavlja. Istovremeno može imati 8 MB poruka koje čekaju i 20
  zadržanih za kasnije, a sva otvorena mjesta zajedno zauzimaju najviše polovinu onoga što server čuva od svakog, i od
  datoteka, da ga nikad ne napune za sve. LPHL-ov server ih daje najviše 3000, 300 dnevno i 5 dnevno jednoj internet
  adresi (IPv6 adresa broji se sa cijelom svojom mrežom, po prvih 48 bita), i uklanja ono čiji se telefon nije povezao
  100 dana, ili 30 kad se nikad više nije povezao nakon dana kad je napravljeno; neki drugi server ih daje 1000, 100 i
  3, i uklanja jedno nakon 60 dana, ili 7, osim ako onaj ko ga vodi nije izabrao drugačije.
  Ako ukloni vaše, Erevos ga sam ponovo traži, s istim tokenom, sljedeći put kad stigne do servera: vaš red, linkovi i
  kontakti ostaju kakvi su bili, jer server čuva redove mjesecima. Adrese broji samo za taj dan, u memoriji, i nikad ih
  ne zapisuje. Kad ne daje nijedno, početni ekran kaže zašto, iznad dva načina da dodate nekoga ili iznad razgovora, uz
  **Pokušajte ponovo** i **Drugi server**, a Erevos pokušava ponovo svaki put kad se otvori.
- **Pozivnica:** QR kod ili link s telefona koji je već na serveru (pogledajte Pozivanje nekoga novog ispod). Ništa se
  ne upisuje, a odmah ste kontakti.
- **Nalog:** **Prijava preko LPHL**, kad je server nudi (pogledajte Prijava na server ispod). Može svaki LPHL nalog, na
  najviše 10 telefona.
- **Token servera:** jedan zajednički token za sve, od onoga ko vodi server, upisan pod **Token**. Erevos ga odmah, sam,
  mijenja za vlastiti token telefona, nazvan tamo onako kako sebe nazivate u pozivnicama (\`phone\` ako niste dali
  ime), to kaže i od tada koristi samo njega. Tako i ovaj telefon može pozivati. Potreban je server koji prima
  pozivnice, noviji od Erevosa 3.1.0; sa starijim, ili sa serverom koji ne prima pozivnice, telefon zadržava token
  servera i ne može pozivati.
- **Ograničenja:** telefon može imati 5 pozivnica na čekanju istovremeno i napraviti 10 dnevno (dan po UTC-u); svaka
  je za jedan telefon i traje 7 dana. Server putem pozivnica pušta ukupno 100 telefona, računajući i pozivnice koje još
  čekaju, osim ako je njegov operater izabrao drukčije. Telefoni koji su došli s nalogom ili s tokenom servera ne
  računaju se u tih 100: server daje vlastiti token za 50 telefona dnevno koji su došli s njegovim tokenom, a nalog ima
  10 telefona. Server istovremeno opslužuje 512 veza, ma čije bile, osim ako je njegov operater izabrao drukčije.
- **Uklanjanje telefona:** onaj ko vodi server briše njegov red u datoteci tokena servera: telefon više ne može koristiti
  server, dok telefoni koje je pozvao zadržavaju svoj. Ako je ikad imao token servera, mijenja se i taj token, pa se
  telefon s njim ne može vratiti. Telefoni s vlastitim tokenima nastavljaju kao i dosad: novi token treba samo telefonu
  na kojem je još upisan stari (koji od tada nije otvaran, ili sa starijim Erevosom).
- **Skriveni razgovori** zadržavaju token servera koji je za njih upisan: kad bi se zamijenio u istom trenutku kao i
  token prostora, server bi vidio da pripadaju ovom telefonu. Kad se token servera promijeni, upišite novi pod njihovim
  **Za napredne korisnike**.

**Zašto:** server svakoj vezi daje vlastitu nit, pa istovremeno opslužuje samo ograničen broj veza; i dnevno dodaje
samo ograničen broj redova za telefone koji su došli s njegovim jednim tokenom, pa token koji je otišao gdje ne treba
ne može napuniti njegovu datoteku tokena. Otvorena mjesta se broje na isti način, da ih niko ne može uzeti sva, a ono
koje ne daje pristup ne može dovesti druge.

### Pozivanje nekoga novog

Jedan QR kod ili link dovodi nekoga novog: njegov telefon ulazi u {=Erevos} na vašem serveru, s vlastitim pristupom, bez
ikakvog upisivanja, a vi ste odmah kontakti jedno drugom, bez zahtjeva za razgovor.

- **Da pozovete:** na početnom ekranu dodirnite **Dodaj kontakt** dolje, pa dodirnite
  **Daleko je**. Pozivnica se napravi odmah i prikaže unutar poruke spremne za slanje: dodirnite **Pošalji pozivnicu** i
  izaberite aplikaciju, ili dodirnite **QR kod pozivnice** i pustite je da ga skenira kamerom svog telefona. **Za koga
  je?**, ispod, otvara dva polja, ime te osobe u vašim razgovorima i **Vaše ime, za tu osobu**: popunite ih, ili oba
  ostavite prazna. Ako je opet otvorite dok je niko nije uzeo i dok joj ostaje bar jedan dan, prikazuje istu
  pozivnicu, pa ne troši nijednu od 5 na čekanju ni od 10 dnevno; **Pozovite nekog drugog** pravi novu, a **Povuci ovu
  pozivnicu** zatvara njen link dok je nijedan telefon nije uzeo. Pozivnica je za jednu osobu, na 7 dana, ili kraće
  ako pozivnica za server ističe ranije. Ko je prvi iskoristi, njegova je, pa je dajte samo toj osobi. Prve poruke među vama otvaraju se ključevima napravljenim samo za tu pozivnicu, koje Erevos briše 3 meseca nakon što istekne: posle toga ih ne može otvoriti čak ni onaj ko kasnije dođe do jednog od telefona. Za nekoga ko je
  pored vas, i **Uz mene je** prikazuje takvu pozivnicu kao QR kod. Na Android telefonu s uključenim NFC-om možete je
  dati i dodirom: prislonite poleđinu njenog telefona uz poleđinu svog dok se kod prikazuje, a njen telefon sam otvori
  link, u Erevosu ako je instaliran, a inače na web stranici Erevosa, koja nudi {=Erevos}. Ako je NFC isključen, na
  stranici piše da ga uključite u postavkama Androida.
- **Da se pridružite:** dodirnite link koji vam je ta osoba poslala, ili skenirajte pozivnicu kamerom i otvorite link
  u Erevosu: otvara **Pozivnica u {=Erevos}**, a **Prihvati i započni razgovor** dodirnite samo ako je stigao od te osobe. Unutar
  Erevosa, i **Imam njegov kod** u **Novom razgovoru** prima pozivnicu: dodirnite **Skeniraj njegov QR kod** i snimite
  pozivnicu na njenom ekranu, ili **Iz fotografije njegovog QR koda**, ili zalijepite link u tamošnje polje i
  dodirnite **Dodaj**. Erevos uzima vlastiti pristup njenom serveru i red na njemu, dodaje je i kaže **Dobro došli u
  Erevos**. Njegova prva poruka javlja to njenom telefonu, koji odmah dodaje ovaj kao kontakt, pod imenom koje je ta
  osoba upisala.
- **Ostali načini ulaska:** u **Novom razgovoru**, **Za napredne korisnike** otvara ostale, za one koji ih traže:
  **Prijava preko LPHL** prijavljuje ovaj telefon na LPHL-ov server s LPHL nalogom, u pregledniku (pogledajte Prijava
  na server ispod), a zatim dodajete svoje kontakte putem njihovih pozivnica ili linkova; **Počnite bez servera**, kao u
  Bez ikakvog servera, pod Preko Nostra; i postavke servera, kao u koracima od 1 do 3 iznad. Pozivnica je
  najjednostavniji način ulaska, a na serveru pozvani telefon ima samo ime od nasumičnih slova i cifara.
- **Vlastiti server:** na istom ekranu, pod **Gdje čekaju vaše poruke**, **Imam vlastiti server** prima adresu servera koji je vaš, ili vaše porodice, grupe ili posla, i kod koji ste za njega dobili (token servera; ostavite prazno ako ga server nema). **Poveži** ga odmah isproba, i ništa se ne čuva ako server ne odgovori. Dok ovaj telefon još nema server, i **Nemam pozivnicu** u **Novom razgovoru** otvara ovaj ekran.
- **Drugi server:** ispod **Prijava preko LPHL**, **Moj račun je na drugom serveru…** prima adresu drugog servera, kako vam ju
  je dao onaj ko ga vodi, na primjer relay.example.org: kartica se tada prijavljuje tamo, s imenom naloga koje taj server
  prima, ili kaže da nema prijavu, i tada vam onaj ko ga vodi može dati pozivnicu. **Nazad na** vraća LPHL-ov.
- **Šta vaš server mora dozvoliti:** vlastiti pristup je pozivnica na vaš server (pogledajte Pozivnice na server ispod),
  pa dolazi samo s telefona koji ima vlastiti token na serveru koji prima pozivnice. Računa se među vaše pozivnice, pod
  imenom od nasumičnih slova i cifara, i ostaje čak i kad vaš nestane. Telefon s jednim zajedničkim tokenom servera
  prvo ga mijenja za vlastiti (pogledajte Načini ulaska na server iznad); tamo gdje server to ne radi, ne pravi
  pozivnicu: prvo se prijavite na server (ispod polja **Token**, pod **Za napredne korisnike**) ili uzmite pozivnicu za
  njega. Kad vaš server ne prima pozivnice, pozivnica vas ipak čini kontaktima, a telefon te osobe koristi vaš server
  samo onako kako to dozvoljava vaš link za kontakt, kao u Bez vlastitog servera ispod. Takva pozivnica se otvara samo
  na telefonu koji već ima {=Erevos}.
- **Telefon koji već ima server** zadržava svoj: pozivnica vas samo dodaje, a odmah ste kontakti svejedno.
- **Šta se čuva:** vaš telefon čuva tajnu svake pozivnice i ime za tu osobu, zapečaćene u prostoru, dok se ne
  iskoristi ili ne isteknu njenih 7 dana, najviše 20 istovremeno. Od toga na serveru nema ništa osim pozivnice za
  server.
- [~] **Putem SMS-a, nekome ko još nema {=Erevos}:** na Androidu, kartica kontakta koji nije u Erevosu ima **Pozovi putem
  SMS-a**. Piše SMS na njegov prvi broj s kratkim linkom, u SMS aplikaciji (Erevosovoj kad je on SMS aplikacija
  telefona), a vi odlučujete hoćete li ga poslati. Stranica linka na LPHL-ovom web serveru nudi toj osobi {=Erevos}
  (Android aplikaciju ili web-aplikaciju na iPhoneu), a zatim u njemu otvara pozivnicu; u web-aplikaciji na iPhoneu
  ona zalijepi link pod **Imam pozivnicu**. Dodirne **Prihvati i započni razgovor**: njen telefon ulazi na vaš server kao iznad i
  preko njega odgovara vašem, koji je dodaje, povezanu s tim brojem i pod imenom s kartice. Njegova prva poruka, koja
  ide sama, čini vas njenim kontaktom, pod imenom kojim ste sebe nazvali u svojoj posljednjoj pozivnici. Pozivnica
  slijedi iza znaka **#** u linku, koji se ne šalje nijednom web serveru, ali telefonska kompanija vidi SMS, kao i
  svaki SMS: zato je pozivnica za jednu osobu, na dva dana, a kad ta dva dana isteknu, a nijedan telefon je nije
  iskoristio, vaš telefon povlači svoju pozivnicu za server. Potreban je server koji vašem telefonu dozvoljava da
  poziva, kao iznad.
- [~] **Razgovaraj u {=Erevos}u, iz broja ili kontakta:** na Androidu, meni broja u **Telefonu** (na tastaturi, u **Nedavnima**,
  **Favoritima** i **Govornoj pošti**), SMS razgovor držan pritisnut na listi ili njegov **⋮**, i kartica kontakta imaju
  **Razgovaraj u {=Erevos}u**. Kad jedan od tvojih {=Erevos} kontakata ima taj broj, otvori se njegov razgovor; kad ih ima
  više, pita ko. Inače nudi **Pozovi putem SMS-a**, kao iznad, ili **Izaberi iz mojih {=Erevos} razgovora** ako je već tamo, i
  tada je broj njegov. Broj traži samo tvoj telefon, u tvojim kontaktima i razgovorima: nijedan server se ne pita. U
  skrivenim razgovorima nikad ne traži. Poziv napisan za isti broj u zadnjih dan, a još neiskorišten, daje se ponovo.

### Bez vlastitog servera

Telefon bez servera svejedno razgovara preko interneta: kad doda link kontakta čiji server posuđuje mjesta, uzima mjesto
na njemu, bez tokena.

- **Kako:** dodajte njegov link kao u koraku 6, bez ičega pod **Server**. Erevos kaže da sada imate mjesto na serveru te
  osobe, posuđeno putem njenog linka, i od tada ga koristi kao vlastiti: vaš vlastiti link ga navodi, pa i drugi tamo
  dopiru do vas.
- **Ko posuđuje:** vaš link nosi kartu za mjesto na vašem serveru samo kad uključite **Podijeli mjesto na mom serveru s
  ovim linkom**, pod **Moj link** u ekranu **Dodaj kontakt**, i to samo za link koji je tada prikazan: sljedeći put
  kad se razgovor otvori, ponovo je isključeno. Serveru je potreban ključ za slanje u dva skoka, a posuđuje tek kad
  onaj ko ga vodi uključi posuđivanje; on može i povući mjesta neke karte. Karta traje 30 dana i daje najviše četiri
  mjesta. Svako ko vidi link s kartom može s njom uzeti mjesto, pa takav link dajte samo onome kome ste ga namijenili.
- **Šta posuđeno mjesto ne radi:** poruke kontaktima na drugim serverima idu direktno na njihov server, koji tada vidi
  adresu vašeg telefona. Ne čuva ništa za kasnije (poruka poslana kasnije čeka na telefonu), ne daje server za pozive
  (pozivi idu direktno između telefona) i pravi najviše još 4 reda i šalje najviše 50 MB datoteka dnevno. Vaš link ne
  posuđuje ništa dalje.
- **Umjesto toga, vlastiti server:** upišite njegovu adresu pod **Server**: posuđeno mjesto se oslobađa, a kontakti
  saznaju novu adresu iz vaše sljedeće poruke.
- **Link bez karte** (sa starijeg servera ili Erevosa): server kojem ne treba token koristi se onakav kakav je; inače
  se možete povezati samo u blizini, dok ne budete imali server.

**Zašto:** link s kartom je ključ za vaš server za svakoga ko ga vidi, pa vaš link nosi kartu samo kad vi to izaberete,
za link koji je tada prikazan, a server posuđuje tek kad to dozvoli onaj ko ga vodi. Datoteke posuđenog mjesta
ograničene su na nekoliko fotografija i glasovnih poruka dnevno, pa nikad ne zauzimaju cijelu memoriju servera.

### Pozivnice na server

Telefon s vlastitim tokenom na serveru koji prima pozivnice može dozvoliti još jednom telefonu da koristi taj server,
s vlastitim tokenom tog telefona, pa se nijedan token ne upisuje niti prosljeđuje.

- **Da pozovete:** pod **Za napredne korisnike** u ekranu **Dodaj kontakt**, ispod polja **Token**, dodirnite **Pozovi
  na server**, upišite za koga je i dodirnite **Napravi pozivnicu**. Otvara se QR kod: neka ga telefon te osobe
  skenira kamerom i otvori link u Erevosu, ili dodirnite **Podijeli pozivnicu** i pošaljite joj je. Vrijedi za jedan
  telefon 7 dana, a ko je prvi iskoristi, njegova je, pa je pokažite samo toj osobi.
- **Da je prihvatite:** link otvara **Pozivnica za server**, s adresom servera: dodirnite **Koristi ovaj server** samo
  ako je stigla od nekoga koga poznajete. U Erevosu, i **Imam njegov kod** u **Novom razgovoru** prima pozivnicu:
  pomoću **Skeniraj njegov QR kod**, **Iz fotografije njegovog QR koda**, ili njenog linka zalijepljenog u tamošnje
  polje. Erevos pravi token za ovaj telefon, čuva ga s adresom servera samo u ovom prostoru i pravi vaš red na serveru.
  Ako telefon koristi drugi server, prvo pita, a kontakti saznaju vaš novi red iz vaše sljedeće poruke. Erevos prima
  pozivnicu za wss:// server, ili za ws:// server samo na kućnoj mreži (kao \`ws://192.168.1.10:7879\`). Skriveni
  razgovori ne primaju pozivnice.
- **Vaše pozivnice:** navedene ispod dugmeta, na čekanju ili u upotrebi. **Povuci** povlači pozivnicu koja još čeka, ili
  odmah isključuje telefon koji ju je uzeo, samo njega: telefoni koje je on zatim pozvao zadržavaju svoj. Pozivnica koju
  je vaš telefon sam poslao kontaktu bez servera (pogledajte [Bez ikakvog servera](#nostr-only)) jedna je od ovih: kad je
  njegov telefon ušao s njom, razgovor s tim kontaktom to kaže, samo na vašem telefonu, s **Povuci** ispod te linije dok
  je on tamo.
- **Njihov ostaje:** telefon koji ste pozvali zadržava svoj red na serveru čak i kad vaš nestane, jer ga je povukao
  telefon koji vas je pozvao, nalog s kojim ste se prijavili više ne smije koristiti server, ili vas je operater uklonio,
  a isto tako i telefoni koje je on pozvao. Samo vaše pozivnice koje još čekaju tada više nikoga ne puštaju.
- **Šta server čuva:** za taj telefon ime od nasumičnih slova i cifara, koje ništa ne govori o tome ko je (ime koje ste
  upisali ostaje na vašem telefonu; {=Erevos} prije 6.0.0 davao je serveru to ime, latiničnim slovima), da ste ga vi
  pozvali, i otisak njegovog tokena, a ne token. Onaj ko vodi server to vidi i može ukloniti bilo koji telefon s njega.
  Telefon može imati 5 pozivnica na čekanju istovremeno i napraviti 10 dnevno, a server putem pozivnica pušta samo
  ograničen broj telefona (100, osim ako je njegov operater izabrao drukčije).
- **Ko može pozivati:** telefon s vlastitim tokenom, na serveru čiji je operater uključio pozivnice (pogledajte
  [Vlastiti server](#own-relay)). Telefon s jednim zajedničkim tokenom servera prvo ga mijenja za vlastiti (pogledajte
  Načini ulaska na server iznad). S posuđenim mjestom nema **Pozovi na server**.

**Zašto:** server čuva samo otisak svakog tokena, nikad sam token, pa njegova datoteka nikome ne govori kako da se
poveže. A pozivnica navodi wss:// server, ili ws:// server kod kuće, pa nikad ne može poslati zahtjeve vašeg telefona
preko interneta nešifrirano.

### Prijava na server

Server može dozvoliti telefonima da se prijave nalogom kojem njegov operater vjeruje, kao što je LPHL, za vlastiti
token, bez ikakvog upisivanja u Erevosu.

- **Da se prijavite:** upišite adresu servera pod **Server**. Kad server to nudi, ispod polja **Token** prikazuje se
  **Prijava preko LPHL**. Dodirnite to: preglednik otvara stranicu za prijavu, gdje upisujete svoje ime i lozinku,
  koje Erevos nikad ne vidi. Stranica servera zatim prikazuje šest cifara. Na Androidu tamo dodirnite **Otvorite
  {=Erevos}** i Erevos sam završava prijavu; inače ih upišite kako je opisano niže. Natrag u Erevosu, koji vas odmah
  stavlja u **Kôd sa stranice**, upišite ih tamo i dodirnite **Završi prijavu**: telefon čuva svoj token s adresom
  servera samo u ovom prostoru i pravi vaš red na serveru. Kôd upisujte samo u Erevos na vlastitom telefonu i nikome ga
  ne dajte, čak ni ako vas pitaju: ko god ga upiše, koristi server kao vi. Nakon 5 pogrešnih kodova prijava je gotova:
  prijavite se ponovo. Erevos otvara samo stranicu za prijavu na vlastitoj adresi servera, preko https-a.
- **Ponovna prijava** na istom telefonu zamjenjuje njegov red na serveru, ako je njegov token onaj koji je dobio od tog
  servera. Svaki telefon dobija vlastiti red, najviše 10 za jedan nalog.
- **Šta vide server i LPHL:** server red telefona imenuje po vašem korisničkom imenu (\`lphl:nekten\`), a svakog sata pita
  LPHL smije li ga nalog još koristiti: kad se nalog zatvori ili onemogući, ili se LPHL ne može pitati 3 dana, red
  nestaje i telefon više ne može koristiti server; telefoni koje je pozvao zadržavaju svoj. LPHL vidi svaku prijavu i ove
  provjere, ali ništa od vaših prostora, razgovora ili kontakata. Prijava iz drugog prostora istim nalogom pokazuje
  serveru da su oba vaša.
- **Skriveni razgovori** se ne prijavljuju.

**Zašto:** stranica prikazuje kôd, a vi ga upisujete u Erevos, a ne obrnuto, pa link za prijavu koji vam neko drugi
pošalje toj osobi ne donosi ništa: kôd vidi samo onaj ko se prijavio, a pet pogrešnih završava prijavu. Erevos otvara
stranicu za prijavu samo na vlastitoj adresi servera, preko https-a, pa ništa što odgovara umjesto servera ne može vas
poslati na stranicu negdje drugdje. A pružalac usluge koji se neko vrijeme ne može pitati ne isključuje odmah nijedan
telefon: to čine tek 3 dana bez valjanog odgovora. A dugme **Otvorite Erevos** je jednako sigurno: link sadrži samo
šest cifara, koje bez tajne koju ima samo telefon koji je pokrenuo prijavu ne traže ništa, pa aplikacija koja bi
uhvatila link ne dobija ništa.

### Vlastiti ključ servera

Kad Erevos zna ključ vašeg servera (pita server prvi put, ili ga daje link za kontakt), svaka veza s tim serverom počinje
provjerom: server mora dokazati da ima taj ključ, a token i sve nakon njega idu šifrirani za taj ključ, unutar
vlastitog šifriranja veze (TLS). Pod **Kako ste sada povezani** Erevos tada kaže da je vaš server dokazao svoj ključ.
Od tada ovaj prostor nikad ne pristupa tom serveru bez provjere.

- Server stariji od ove aplikacije ništa ne dokazuje: radi kao i prije, a **Kako ste sada povezani** kaže da je
  stariji. Erevos pokušava ponovo svakog sata.
- Server koji ne može dokazati ključ koji Erevos čuva za njega ne dobija ništa, a vaše poruke čekaju; **Kako ste sada
  povezani** to kaže crvenim slovima. Samo ako vam je njegov operater rekao da ima novi ključ, dodirnite **Ima novi
  ključ**: Erevos tada uzima ključ koji server sljedeći put da.

**Zašto:** certifikat veze kaže samo da onaj ko odgovara ima certifikat za ime servera, a kompanija koja izdaje
certifikate može ga dati i nekom drugom, greškom ili pod prisilom. Vlastiti ključ servera nalazi se samo na samom
serveru, pa niko između ne može da se predstavi kao server, a obnovljeni certifikat ništa ne mijenja.

**Postkvantno:** sa serverom novim kao ova aplikacija, ta provera uzima i nov postkvantni ključ (ML-KEM) pri svakoj
vezi, pa ni kvantni računar napravljen kasnije ne može da otvori ono što je išlo između tebe i tvog servera, čak i ako
je neko sve sačuvao. **Kako se sada povezuješ** tada kaže **Postkvantno**. Poruka kontaktu na drugom serveru, preko
tvog, zapečaćena je za taj server na isti način čim on da svoj postkvantni ključ, koji dokazuje svojim ključem. Sa
starijim serverom sve radi kao i pre, i još nije postkvantno. Nije revidirano.

### Sigurnosni broj {#safety}

Otvorite razgovor, dodirnite njegovo ime, a zatim **Sigurnosni broj**. Oba telefona prikazuju istih 60 cifara za vas
dvoje. Uporedite ih uživo ili u pozivu: ako se podudaraju, niko nije između. Ako se razlikuju, ne vjerujte tom
razgovoru i ponovo dodajte link, skeniran s telefona te osobe. Kad ta osoba poveže uređaj, broj kaže i kada se popis
njenih uređaja posljednji put promijenio: vaše poruke idu i na svako mjesto s tog popisa, pa ako ona tada nije
povezala ili odvojila uređaj, pitajte je.

Ako ste daleko, nazovite kontakt iz razgovora i u pozivu dodirnite **Provjeri**. Na oba telefona se sama pojavi šest slika:
pročitajte ih naglas jedno drugome, redom. Ako su iste, dodirnite **Iste su** na oba telefona; svaki označava
drugi za sebe i kaže da je provjereno **u pozivu**. Ako nisu, možda je neko između: ne govorite ništa privatno i pokušajte još jednom.
Slike su svaki put nove i niko ih ne može izabrati. Recite da samo ako poznajete glas, jer se glas može
lažirati. Uživo je sigurnije, zato vam s aplikacijom Erevos Help može pomoći samo kontakt provjeren uživo. Obje strane trebaju {=Erevos} nov kao ovaj;
ne na povezanom uređaju, ni u grupnim pozivima.

Jedan pored drugog, možete provjeriti i kodovima umjesto čitanja cifara: ispod broja svaki telefon prikazuje QR kod.
Dodirnite **Fotografirajte njihov kod** i fotografirajte kod na telefonu te osobe, a zatim neka ona učini isto s vašim.
Kad se podudara, red kaže **Provjereno uživo**. Svaki telefon označava drugi samo po onome što je sam vidio, i ništa
se ne šalje. Ako kaže da se ne podudara, možda je neko između: ne vjerujte tom razgovoru. **Odaberite fotografiju
njihovog koda** umjesto toga provjerava fotografiju njihovog koda koju već imate. Oznaka **Provjereno uživo**, s
datumom, ostaje dok ne dodirnete **Uklonite oznaku**. Ostaje na ovom telefonu, ide s razgovorom kad ulazi u skrivene
razgovore ili izlazi iz njih, i ne prenosi se na vaše povezane uređaje. Kod iz novijeg Erevosa to kaže: ažurirajte
Erevos, pa fotografirajte ponovo. Kod provjerava i post-kvantne ključeve za potpis (ML-DSA) oba računa, svaki tamo
gdje ga oba telefona imaju, pa ni tu ne odgovara ključ koji je netko podmetnuo između; broj od 60 cifara ostaje isti.
{=Erevos} od prije ove provjere čita novi kod kao kod iz novijeg {=Erevos}: ažurirajte ga tamo. Kad su uspoređena oba
ključa, napomena ispod razgovora završava s «i s post-kvantnim ključevima».

Na Androidu ili Sailfish OS-u s NFC-om možete dodirnuti umjesto fotografisanja: ispod broja dodirnite **Dodirni telefone** na oba telefona i držite ih leđima uz leđa. Svaki telefon provjerava kod drugog prema ključevima koje drži, kao s fotografijom, i piše **Provjereno uživo** kad se podudara; ako se ne podudara, kaže to, i neko je možda između. **Ili skeniraj QR kod** vraća na kodove.

**Zašto:** kod sadrži samo hash vaša dva ključa, redom koji razlikuje dva telefona, pa fotografija vašeg vlastitog
ekrana ne provjerava ništa, a fotografija koda ne govori ko ste nikome ko već nema oba ključa.

**Oznaka ispod imena:** na vrhu svakog razgovora oznaka kaže, riječima i bojom, kako je zaštićen. **Šifrirano ·
Provjereno** (zeleno): šifrirano s kraja na kraj, i uživo si provjerio da je to ta osoba. **Šifrirano · Nije
provjereno** (narandžasto): šifrirano s kraja na kraj, ali samo ime ne dokazuje ništa dok ne provjeriš. **Šifrirano s
kraja na kraj** (zeleno): razgovor na povezanom uređaju, bez provjere za pokazati; grupa to kaže ispod
imena. **PQ** pored oznake znači da su poruke razgovora sada i postkvantne, a grupa kaže **· PQ**
ispod imena; dodirnuta, oznaka kaže da ili ne, i zašto još ne. {+**Šifrirano · Ključevi nisu upoređeni** (narandžasto): XMPP ili Matrix razgovor čiji su ključevi uređaja
uzeti onako kako ih je server dao. **Samo do servera**
(sivo): Matrix ili XMPP razgovor bez šifrovanja s kraja na kraj, koji server može čitati. }{~**Nije šifrovano**
(crveno): SMS, koji mobilni operater može čitati. }Dodirni oznaku da vidiš šta je skriveno od koga; kad piše Nije
provjereno, **Provjeri kontakt** otvara sigurnosni broj. Drži poruku pritisnutu da vidiš gdje je: **Čeka na ovom
telefonu**, **Na serveru, šifrovano**, **Stiglo na njegov telefon** ili **Pročitano**. Poruka poslata radiom kaže i da
li ju je radio poslao i da li je čuta.
Kad je **Gdje je poruka, uživo** uključeno (**Izgled** → **Kretanje**), red ispod svake vaše poruke to kaže riječima
dok ide: **čeka ovdje**, **stiglo na server**, **stiglo na uređaj**, **pročitano**; u grupi **stiglo na sve njihove
uređaje** i **svi su pročitali**{~; SMS, **poslano**}.

**Postkvantne grupe:** grupa do 30 članova je postkvantna: ni budući kvantni računar neće otvoriti ono što je u njoj napisano. Takva je i javna grupa koja se pravi sada; starija javna grupa ostaje klasična, kao i ona napravljena s više članova, što Erevos kaže pre nego što je napravi. Starija grupa postaje postkvantna čim aplikacija svakog člana to može, i kaže to u razgovoru; do tada, i dok ima više od 30 članova, ostaje kakva je bila. Ko ima stariju aplikaciju ne može ući u postkvantnu grupu dok je ne ažurira. Postkvantna grupa, napravljena tako ili prebačena, ima najviše 30 članova. Kad treba da ih uđe više, Erevos pita onoga ko je vodi: ostaje postkvantna, ili raste do 100 članova i više nije, čim telefon svakog člana odgovori. Ono što je pisano ranije ostaje zaštićeno. Grupa koja ostaje klasična kaže to jednom u svom četu; dodirnite njeno ime da vidite zašto.

**Postkvantni potpisi:** čim aplikacija kontakta da vašoj svoj postkvantni ključ, u vašem razgovoru, vaša ga čuva zauvek i prima novi razgovor od tog kontakta, ili od nekog njegovog povezanog uređaja, samo potpisan njime. Tako ni kvantni računar napravljen kasnije ne može da započne razgovor u njegovo ime. Sigurnosni broj se ne menja. Koga upoznate tek kada takav računar postoji, ovo ne pokriva.

**Novi uređaj:** kada kontakt poveže uređaj sa svojim nalogom ili ukloni jedan, njegov razgovor to kaže: oznaka postaje narandžasta, **Šifrirano · Novi uređaj**, a red iznad poruka kaže kada, s **Provjeri ponovo** i **To je bila ta osoba**. Prije sljedeće poruke, fotografije, glasovne poruke ili poziva pita vas jednom **Jesi li siguran/na?**: **Prvo provjeri** otvara sigurnosni broj, **Ipak pošalji** šalje i ne pita više dok se njegovi uređaji opet ne promijene. Lista uređaja svakog naloga je popunjena da ne kaže koliko ih ima, ali pokazuje da se jedan promijenio, povezan ili uklonjen; vaši kontakti vide isto za vaše. Samo njegov nalog može povezati uređaj, nikad server, pa je to važno ako je neko drugi imao njegov telefon.

### Upoznavanje dva kontakta

U detaljima razgovora s kontaktom, **Upoznajte s kontaktom** vam daje da izaberete još jedan svoj kontakt i **Pitajte
oboje**. Svako se pita u vašem razgovoru s njim, porukom koja drugoga naziva imenom koje ste mu dali; oboje trebaju ime.
Svako odgovara **Recite da** ili **Recite ne** u tom razgovoru. Samo ako oboje kažu da, postaju kontakti: onaj iz čijeg
ste razgovora napravili upoznavanje piše prvi, a telefon drugoga ga odmah prihvata, s imenom koje ste mu dali. Ako jedno
kaže ne, ništa se ne događa, a drugo to ne saznaje. Upoznavanje čeka sedmicu.

**Zašto:** sve ide unutar šifriranja vaših razgovora sa svakim od njih, pa nijedan server ne vidi ko se s kim upoznaje.
Vi prenosite samo link za kontakt koji je drugi izabrao da da, nakon što je rekao da. Pošto onaj ko upoznaje može
podmetnuti nekog drugog, uporedite sigurnosni broj s novim kontaktom kao s bilo kojim drugim.

### Poslano, stiglo i pročitano

Iznad prve poruke svakog dana, u svakom razgovoru, i u grupama i u Razgovoru sa sobom, dan se jasno vidi: **Danas**,
**Jučer**, dan u sedmici unutar zadnje sedmice, a prije toga dan i datum, npr. **Utorak, 10. novembar**.

Ispod svake vaše poruke kontaktu, **✓** kaže da ju je preuzeo server ili telefon u blizini, **✓✓** da je stigla na
telefon te osobe, a **✓✓✓** da ju je pročitala. Njen telefon to javlja vašem, unutar šifriranja, sljedeći put kad
svaki od njih pogleda server, ili odmah kad su u blizini. Poruka se računa kao pročitana čim se njen razgovor prikaže
na ekranu. **Označi sve kao pročitano** u meniju ⋮ računa se isto: njihovi telefoni saznaju pri sljedećem pogledu na
server.

U grupi koja nije javna vaše poruke imaju iste oznake, za sve ostale članove zajedno: **✓** kad je poslana, **✓✓** kad
je poruka stigla na telefon svakog člana koji je bio u grupi kad ste je poslali, a **✓✓✓** kad su je svi pročitali.
Telefon svakog člana to javlja vašem, u tihoj grupnoj poruci namijenjenoj samo vama, šifriranoj s kraja na kraj kao i
ostatak grupe: da je poruka stigla, nekoliko sekundi poslije (zajedno s ostalima koje su stigle u međuvremenu, u
jednoj), i da je pročitana, čim se grupa prikaže na ekranu. Zadržite prst na svojoj poruci i izaberite **Ko je
pročitao** da vidite ko ju je pročitao i kada, na čiji je telefon stigla i kada, i ko još nije učinio ni jedno ni
drugo, pod **Još ne**. Član čiji je {=Erevos} stariji od ovih oznaka ne javlja ništa, pa ostaje pod **Još ne**, a poruka
ostaje na **✓**. Javne grupe nemaju oznake. Računar povezan s ovim telefonom prikazuje iste oznake.

- **Šalje se…:** u trenutku kad pritisnete Pošalji, telefon kratko zavibrira, polje se isprazni i poruka se prikaže,
  označena sa **Šalje se…** dok je ne preuzme server ili telefon te osobe. Ako ne može otići i ne može čekati, njene
  riječi se vraćaju u polje. Ako napustite razgovor dok prikazuje **Šalje se…**, poruka se ne gubi: ode ili čeka
  označena s **Na čekanju**.
- **Na čekanju:** poruka koju ništa nije moglo preuzeti, jer server nije dostupan, a telefon te osobe nije u blizini,
  ostaje u razgovoru označena s **Na čekanju** i odlazi sama, redom, čim je server ili telefon te osobe u blizini može
  preuzeti, dok je neki prostor otvoren; tada prikazuje **✓**. Tekst odmah čeka. Glasovna poruka, fotografija ili
  datoteka prvo pita: **Neka čeka** ili **Obriši je**. Isto pita i fotografija ili datoteka ako se veza prekine tijekom slanja. Poruka na čekanju briše se samo na ovom telefonu. U skrivenim
  razgovorima i ona čeka, ali ide samo preko njihovog servera, nikad na telefon u blizini ili preko LoRa veze: dok su
  otvoreni, ili, s uključenim **Primanje dok su zatvoreni**, dok je prostor otvoren. Kad je red kontakta na serveru
  pun, tekst, glasovna poruka, fotografija ili datoteka ipak ide na njegove povezane uređaje, ako ih ima, prikazuje se
  kao poslana i ponovo se pokušava poslati na njegov telefon dok su skriveni razgovori otvoreni: ako se zatvore prije
  nego što je otišla, njegov telefon je nikad ne dobija.
- **Zašto čeka:** ispod poruke označene s **Na čekanju** jedan red kaže kad se posljednji put pokušala poslati i šta
  ju je zaustavilo, kao **Posljednji pokušaj 14:27: server nije odgovorio na vrijeme**, a za fotografiju ili datoteku
  u dijelovima i koliko ih je već otišlo. **Još nije pokušano otkad je Erevos otvoren** kaže da još nije bilo načina
  da se pokuša, a **Prvo ide ranija poruka toj osobi** da čeka svoj red. Čim druga poruka toj osobi ode, odmah za njom ide i ono što za nju čeka. Razlog se čuva samo dok Erevos radi, nikad se
  ne zapisuje na telefon i ne imenuje nijedan server.
- **Pošalji kasnije:** zadržite prst na strelici za slanje i izaberite **Kasnije…**, ili dodirnite **+**, a zatim
  **Pošalji kasnije**. Izaberite vrijeme jednim dodirom (**Za 1 sat**, **Večeras u 20:00**, **Sutra u 09:00**) ili
  dan, sat i minute, do godinu dana unaprijed, pa **Pošalji kasnije**. Poruka ostaje u razgovoru označena sa
  **Zakazano** i svojim vremenom. Ide šifrirana na server, koji je čuva i šalje u to vrijeme, čak i ako je ovaj telefon
  tada isključen ili zaključan, a telefon te osobe je prikazuje od tog vremena, ne ranije. Ako sada nijedan server nije
  dostupan, čeka na ovom telefonu i ide na server čim neki bude dostupan. Ako ništa niste upisali, vrijeme koje
  izaberete važi za sljedeću poruku, i za tekst, i traka to kaže dok ne ode; isto ako dodirnete polje dok birate. Dok birate, strelica za slanje
  šalje u prikazano vrijeme, nikad odmah. Fotografija ili datoteka odmah ide na vaš server
  i ostaje tamo dok je ta osoba ne preuzme, najviše 14 dana nakon svog vremena. I skriveni razgovori to imaju, na isti
  način, preko svog servera. Do njenog vremena obrišite je da biste je povukli sa servera, i nikad neće otići. Ako se red
  te osobe na serveru prije toga promijeni, Erevos je ponovo zadržava za novi red sljedeći put kad dođe do servera. S
  vlastitim tokenom ovog telefona ide samo ako telefon tada još ima svoj red na tom serveru. Poruka bez zvuka ostaje bez
  zvuka. Server od prije ovoga ne čuva ništa za kasnije: tada poruka čeka na ovom telefonu i ide u svoje vrijeme dok
  Erevos radi, i u pozadini dok je **U pozadini** postavljeno na **Primaj i zvoni** (ispod), ili kad se Erevos sljedeći
  put otvori.
- **Sigurnosna poruka:** upišite je, dodirnite **+**, a zatim **Sigurnosna poruka**, i izaberite koliko dugo: 6 ili 12
  sati, 1, 2 ili 3 dana, ili sedmicu. Odmah ide na server, kao poruka poslana za kasnije, a server je sam šalje u to
  vrijeme. Svaki put kad otvorite Erevos, nakon njegove lozinke, pomjera se ponovo za toliko, pa ide samo ako na vrijeme
  ne otvorite Erevos: ako je telefon izgubljen, oduzet, pokvaren ili bez interneta, ili vam se nešto dogodilo. Erevos
  koji radi u pozadini je ne pomjera, kao ni njegov ekran lozinke, niti prozor ostavljen otvoren koji niko nije dodirnuo
  ni u njemu kucao 10 minuta. U skrivenim razgovorima pomjera se dok njihovo mjesto prima, ili kad ga otvorite. U
  razgovoru je označena sa **Sigurnosna poruka** i vremenom kad bi otišla; obrišite je da biste je zaustavili. Napišite
  je tako da kaže šta jeste: vašem kontaktu stiže kao obična poruka. Ako se server ne može dosegnuti kad otvorite Erevos,
  zadržava svoje vrijeme. Šifrira se jednom i ponovo ide na server onakva kakva jest svaki put kad se pomjeri, pa vašem
  razgovoru ne košta ništa.
  **Zašto:** poruci koju drži server ne treba ništa s ovog telefona da bi otišla, pa je niko ko uzme telefon ne može
  zaustaviti, osim otvaranjem Erevosa njegovom lozinkom.
- **Slanje bez zvuka:** zadržite prst na strelici za slanje i izaberite **Bez zvuka**: telefon te osobe prikazuje
  obavijest bez zvuka i vibracije. Erevos od prije ovoga to ne zna i oglašava se kao i obično, kao i Erevos kao
  web-aplikacija, čija obavijest dolazi iz preglednika. Isto tako i obavijest zatvorenog mjesta skrivenih razgovora s
  uključenim **Javi kad stigne poruka**, i zatvorenog prostora s **I dok je otvoren drugi prostor**: oni server pitaju
  samo koliko ih je stiglo, a on ne može razlikovati poruku bez zvuka od druge, jer to kaže samo šifrirana poruka.
- **Linkovi:** web adresa u poruci je podvučena, i gola adresa poput t.me/name ili example.org/page, kako ih prikazuju
  Telegram i Signal; e-mail adresa ili ime datoteke (photo.jpg) nije. Dodirnite je i Erevos je prikazuje cijelu, da je
  otvorite u pregledniku samo ako je to mjesto na koje želite ići. Prije toga se ništa ne preuzima.
- **Dijeljenje iz druge aplikacije** (Android): u opciji **Dijeli** druge aplikacije, kao u pregledniku za stranicu,
  izaberite **Erevos**. Kad je prostor otvoren, **Pošalji u** navodi razgovore{~, grupe i SMS razgovore| i grupe} koje je početni
  ekran posljednje prikazao, zatim sve ostale razgovore i grupe{+, i razgovore vaših naloga na Matrixu, XMPP-u i
  Nostru}, s pretragom; nikad skrivene razgovore. Riječi i linkovi otvaraju se u polju za poruku onog koji izaberete,
  da ih tamo pročitate i pošaljete; fotografija ili datoteka ide čim se taj razgovor ili grupa otvori, fotografija u
  kvalitetu koji ste izabrali za fotografije{~, i nikad kao SMS}. Datoteka može imati najviše 200 MB{+ u Erevos razgovoru,
  50 MB na Matrixu i XMPP-u i 20 MB na Nostru}. Šifrira se čim stigne, ključem samo u Erevosovoj memoriji, i tako čeka
  na telefonu, i dok unosite lozinku ako se Erevos prije zaključa; nestaje kad se pošalje, ili kad napustite
  **Pošalji u**.
- **Vide kada čitate:** vaš telefon to javlja telefonu te osobe, kao što njen javlja vašem, osim ako se u tom
  razgovoru prikazujete kao da niste na mreži (ispod).
- **Kad poruke stižu:** Erevos gleda server svakih nekoliko sekundi dok je otvoren i otključan, na bilo kojem ekranu, a
  početni ekran sam pomjera razgovor na vrh. Na Androidu se svaka nova poruka oglašava zvukom, s obaviješću koja kaže
  samo koliko ih je stiglo, i dok je Erevos na ekranu; u razgovoru ili grupi otvorenoj na ekranu svira samo zvuk, a
  otvaranje razgovora skida s broja ono što je tamo stiglo. Kucanje, kao ni to da je poruka stigla ili pročitana, ne
  daju nijednu. Na Androidu se to nastavlja i u pozadini, dok je **U pozadini** postavljeno na **Primaj i zvoni**
  (ispod): tamo čeka na serveru dok nešto ne stigne, po minut, umjesto da pita svakih nekoliko sekundi, i ne pita više
  ništa kad ništa nije stiglo, pa baterija traje, a obavijest kaže samo koliko je poruka stiglo. Zatvoren, zaključan
  ili inače dugo u pozadini, to ne radi: poruke čekaju na serveru, do 14 dana, i stižu kad se Erevos ponovo otvori.
  Pitanje serveru bez odgovora na vrijeme (čekanje tamo svoj minut i još pola minute, sve ostalo 45 sekundi, dio
  datoteke 2 minute) računa se kao neuspjelo i postavlja ponovo, pa veza koja je usput prekinuta, kao kad mreža
  telefona zaspi ili se promijeni, ništa ne zadržava.

### Na mreži, posljednji put viđen, i prikazivanje kao da niste na mreži

Dok je razgovor s kontaktom otvoren na vašem ekranu, Erevos s vremena na vrijeme pita telefon te osobe je li razgovor
otvoren i javlja da je vaš otvoren. Ako je njen otvoren, razgovor ispod njenog imena kaže **Na mreži** sa zelenom
tačkom, a početni ekran prikazuje tačku na njenoj slici. Pisanje nekome također vas njemu prikazuje kao da ste na
mreži dvije minute. Sve to ide unutar šifriranja, samo između vas i tog kontakta: server s vremena na vrijeme vidi
poruku, kao i kod svakog razgovora.

Kad kontakt nije na mreži, njegov razgovor kaže kad je posljednji put imao otvoren {=Erevos}, na minut tačno:
**posljednji put viđen danas u 14:32**. Vaš telefon vaše vrijeme javlja vašim kontaktima na isti način, unutar onoga
što im ionako ide (poruka, ili da je jedna stigla), i jednom kad neko otvori vaš razgovor dok je Erevos na vašem
telefonu zatvoren, samo ako je bio otvoren otkako im je posljednji put javljeno. Isključeno je u novom prostoru dok ga
ne uključite, u **Postavke** → **Privatnost i sigurnost** → **Posljednji put viđen**, ili u detaljima bilo kojeg
razgovora; prostor napravljen prije 7.0.1 ga zadržava kakav je bio, uključeno osim ako ste ga isključili. Djeluje u
oba smjera: isključeno, niko ne vidi vaše, a ni vi ne vidite ničije; oni koji su ga vidjeli gube ga s vašom sljedećom
porukom. Postavlja se za cijeli prostor i njegove povezane uređaje, svaki prostor posebno. Svako mjesto skrivenih
razgovora ima vlastiti prekidač, u detaljima razgovora tamo, i vlastito vrijeme: dok su otvoreni, samo oni se računaju
kao otvoreni, a ne prostor.
Ova vremena su tačna: kad pređete iz svog prostora u njegove skrivene razgovore, ili iz jednog prostora u drugi, onaj koji napuštate pokazuje baš minut u kojem se drugi otvorio, pa kontakt kojeg imate u oba po tome može znati da ste oba puta vi. Ako vam je to važno, isključite **Posljednji put viđen** u jednom od njih.

S uključenim **Javi kad otvorim i zatvorim Erevos** (ispod **Posljednji put viđen**, uključeno dok ga ne isključiš), otvaranje Erevosa to
odmah javlja i tvojim kontaktima, bez čekanja poruke: samo onima s kojima si razgovarao u zadnjih 30 dana i koji i sami
pokazuju svoje vrijeme, svakom nakon nasumičnog čekanja do jedne minute, najviše svakih 15 minuta, nikad razgovoru koji
se prikazuje kao offline ni zahtjevu za poruku. Kad se Erevos zatvori, ili njegovi skriveni razgovori, oni kojima je javljeno dok je bio
otvoren, i oni čije čekanje još nije isteklo, odmah saznaju kada se zatvorio, pa njihov **Posljednji put viđen** pokazuje to vrijeme. Server tada vidi da im
nešto ide kad otvoriš i zatvoriš Erevos, pa može znati kada to činiš: isključi ga, i tvoje vrijeme ide samo s onim što im ionako ide.

Kad tvoje poruke čekaju na serveru deset minuta bez ✓✓, razgovor to kaže iznad mjesta gdje pišeš: **Čini se da ih telefon kontakta još nije preuzeo**, s vremenom posljednjeg znaka; ✕ sklanja taj red dok ne bude čekala neka tvoja novija poruka. Dodirni red da vidiš šta tvoj telefon zna: otkad ih server čuva, kada je njegov telefon posljednji put javio da je poruka stigla ili imao otvoren {=Erevos}, i uobičajene razloge: telefon je isključen ili nema internet, Android je zaustavio {=Erevos} u pozadini, ili se kontakt prikazuje kao offline, a tada njegov telefon preuzima poruke a da to ne javi. To kažu i detalji razgovora, pod **Telefon kontakta**: **Prima u pozadini** kaže **Da** čim neka tvoja poruka dobije svoj ✓✓ dok je njegov {=Erevos} zatvoren, a **Ne · posljednji znak…** dok tvoje čekaju. Tvoj telefon to sam zaključuje, iz ✓✓ koji ionako dolaze: ništa novo ne ide ni kontaktu ni serveru. Kad je kod jednog od vas isključeno **Posljednji put viđen**, taj red kaže samo da tvoje poruke čekaju, bez ikakvog vremena njegovog telefona, a detalji kažu da se ne prikazuje. Razgovor koji se prikazuje kao offline ne pokazuje ništa od toga. To zna samo telefon: povezani uređaj ne pokazuje ništa od toga.

Pod **Telefon kontakta** je i **Kod za provjeru isporuke** razgovora, 8 slova i brojeva; dodirni ga da ga kopiraš. Ako tvoje poruke stignu do servera, ali kasne, daj ga onome ko vodi server: njegov panel tada pokazuje samo ono što server sada zna o redu ovog jednog razgovora, koliko poruka čeka i koliko dugo, kada je telefon tvog kontakta posljednji put pitao i čeka li sada tamo, i ima li obavještenja kad je aplikacija zatvorena. Nikad ne pokazuje šta si napisao, i ne može ništa čitati ni slati. Ali onaj ko vodi server zna da je kod od tebe, i vidi kada je telefon tvog kontakta posljednji put pitao čak i ako kontakt krije kada je zadnji put bio na mreži: daj ga samo kad treba. Novi red tvog kontakta daje novi kod.

Dok pišete kontaktu koji je prikazan na mreži, njegov razgovor prikazuje **piše…** ispod vašeg imena nekoliko sekundi,
a vaš ispod njegovog kad on piše. To se javlja najviše svakih nekoliko sekundi, samo dok je prikazan na mreži, nikad
zahtjevu za razgovor. I u grupama: grupa prikazuje **Anna piše…** ispod svog imena, javljeno članovima na isti način,
ali ne u javnim grupama ni u grupi s više od 30 drugih.

U **SPEED**-u, dok je otvoren razgovor s kontaktom (ili grupa u kojoj je) i on je prikazan na mreži, mala posebna veza
ide direktno između dva telefona, kao poziv, i **piše…** ide preko nje, tako da server nikad ne vidi kada pišete; svaki
telefon vidi internet adresu drugog, kao u pozivu. Dok se ne otvori, i u ANONYMOUS i INVISIBLE, ide kao ranije šifrovano
s kraja na kraj preko servera. **Reci kad pišem**, ispod **Posljednji put viđen** u detaljima razgovora, isključuje samo riječ
**piše…**, za sve razgovore i grupe prostora. Na Androidu se veza ipak otvara, za [vaše poruke](#direct), pa telefon vašeg
kontakta i dalje vidi vašu internet adresu. Nijedna veza se ne otvara kad je **Posljednji put viđen** isključeno, u
razgovoru **Preko Tora** ili uz **Prikazuj me kao da nisam na mreži**, ni u ANONYMOUS ili INVISIBLE. Skriveni razgovori, i njihove grupe, javljaju to kao ovi, direktno i u **SPEED**-u, bez obzira na prekidač.

**Zašto:** prisutnost na mreži javlja se samo između vas i kontakta čiji je razgovor otvoren, unutar šifriranja, pa
server ne vidi ništa više od poruke s vremena na vrijeme između dvoje ljudi koji razgovaraju. Vrijeme kad ste
posljednji put viđeni putuje unutar istih poruka, šifrirano s kraja na kraj: server ga nikad ne saznaje. Ono ipak kaže
vašim kontaktima kad spavate ili radite, a za dva kontakta viđena istog minuta može se pretpostaviti da razgovaraju:
isključite ga ako vam je to važno. Neko ko ima samo vaš link i piše kao zahtjev za razgovor ne dobija nikakav odgovor
dok ga ne prihvatite: ni da ste pročitali, ni da ste na mreži ili da pišete, ni kad ste posljednji put viđeni. Dok ne
prihvatite, vide se samo riječi: fotografije i datoteke čekaju nepreuzete, a linkovi nemaju pregled. Ako prve poruke traže kod, PIN, lozinku ili novac, obećavaju lak novac, ili ime liči na ime
nekog od vaših kontakata, **Oprez** to kaže iznad njih. Erevos to traži samo na vašem telefonu, i ništa ne blokira.

Da to sakrijete od jednog kontakta, otvorite njegov razgovor, dodirnite njegovo ime, a zatim **Prikazuj me kao da
nisam na mreži**. Kad je to uključeno:

- **Ne vidi vas na mreži**, ni da pišete, a vaš telefon mu ništa ne šalje dok čitate.
- **Njegove poruke ostaju ✓** na njegovom telefonu, a ne ✓✓ ili ✓✓✓, dok ih čitate.
- **Kad mu pišete**, prikazujete se na mreži dvije minute, a svaka njegova poruka koju ste pročitali odmah postaje
  ✓✓✓.
- **Ni vi ne vidite njega na mreži**, jer vaš telefon ne pita, ni kad je posljednji put viđen; a on ne dobija nikakvo
  vaše vrijeme.

Postavlja se za svaki razgovor posebno, samo na ovom telefonu. Isključite to ponovo i on vidi šta ste pročitali kad
sljedeći put pogledate server.

### Imena i brisanje

Otvorite razgovor, dodirnite njegovo ime, a zatim **Preimenuj** da mu date ime. Ime ostaje na ovom telefonu,
zapečaćeno s razgovorom: drugi telefon ga ne vidi. Prazno ime vraća početak ključa te osobe, osim ako je s njom
povezan neki od vaših kontakata: tada ona ponovo preuzima njegovo ime sljedeći put kad se njegova kartica otvori, dok
veza ostaje (pogledajte [Kontakti](#contacts)).

**Moje ime:** u Postavke → Privatnost i sigurnost → **Moje ime** možeš odabrati ime koje tvoji kontakti vide umjesto koda. Kaže se šifrirano, samo kontaktima koje si prihvatio, a uče ga i tvoje privatne grupe: tamo se oni koji nisu tvoji kontakti prikazuju kao „Ime · 1a2b“, s početkom njihova ključa. Ako si kontaktu dao vlastito ime (**Preimenuj**), i dalje vidiš svoje; ono koje je on odabrao piše u njegovim **Detaljima** kao „Naziva se“ i kao natuknica u polju za preimenovanje. Svaki prostor ima svoje ime, kao i svako mjesto skrivenih razgovora (u njegovim postavkama, uz **Primanje dok su zatvoreni**): skriveno mjesto nikad ne preuzima ime prostora i počinje prazno, a isto ime u dva od njih govori svakome tko vidi oba da su tvoji. Ime ima najviše 40 znakova.

Dodirnite njegovo ime, a zatim **Slika** da toj osobi date sliku po vlastitom izboru, znak na boji, umjesto one
iscrtane iz njenog ključa. Ili dodirnite **Fotografija** (ili **Snimi fotografiju**) za fotografiju: izrezanu u
kvadrat, smanjenu i ponovo iscrtanu, pa se ne čuva ništa što je govorila osim same slike (mjesto, telefon), a zatim
zapečaćenu u vlastitoj datoteci. I ona ostaje na ovom telefonu i ulazi u rezervne kopije; **Slika iz ključa** vraća
iscrtanu.

Svaki razgovor može imati i vlastiti izgled: dodirnite njegovo ime, a zatim **Izgled razgovora** za iste izbore kao u
**Izgled** (stil, tema, boje, font, pozadina, poruke i veličina njihova teksta), samo za taj razgovor. Grupa ima
**Izgled razgovora** tamo gdje se otvara njeno ime (u javnoj grupi, pod **⋯**), Razgovor sa sobom ga ima na vrhu{+, a
razgovor na Matrixu, XMPP-u ili Nostru na samom dnu, pored **Obavijesti**}. Kao i ime, ostaje na ovom telefonu, zapečaćen
s razgovorom. **Kao u aplikaciji** mu ponovo daje izgled aplikacije.

Da biste razgovor sačuvali izvan Erevosa, dodirnite njegovo ime, a zatim **Izvezi razgovor**: njegove poruke idu u
tekstualnu datoteku, svaki dan pod svojim datumom i svaka poruka sa svojim vremenom i autorom, sačuvanu u folderu
koji izaberete (na računaru, gdje izaberete). Datoteka nije šifrirana: svako ko je ima, ili svaka aplikacija koja čita
taj folder, može je pročitati. Fotografije, datoteke i glasovne poruke samo se navode po imenu, a poruke koje nestaju se
izostavljaju. Ono što je u razgovor uvezeno iz druge aplikacije za poruke zapisuje se s njim, i svaka poruka kaže odakle
je došla; uvezeni razgovor ima **Izvezi razgovor** i na svom ekranu. I skriveni razgovor se može izvesti: pitanje prvo
kaže da datoteka, izvan Erevosa, pokazuje da razgovor postoji, i da je Erevos tamo ne može ni sakriti ni izbrisati.

**Zašto:** poruka koja nestaje se izostavlja, kao i citat takve poruke, jer je onaj ko ju je poslao htio da nestane,
a ne da ostane u datoteci.

Da obrišete jednu poruku, zadržite prst na njoj i dodirnite **Obriši**. Da obrišete sve poruke razgovora, dodirnite
njegovo ime, a zatim **Obriši poruke**. U oba slučaja Erevos pita gdje:

- **Ovaj telefon:** samo ovdje. Drugi telefon zadržava svoje.
- **Oba telefona:** i telefon te osobe ih briše, sljedeći put kad pogleda server. Njen {=Erevos} to radi, ali izmijenjena
  aplikacija, snimak ekrana ili kopija ih ipak mogu zadržati.

### Brisanje i blokiranje kontakta

Dodirnite ime razgovora, a zatim **Obriši kontakt** da zaboravite tu osobu: njen razgovor nestaje s ovog telefona, a
Erevos vam odmah daje novi red na serveru. Vašim ostalim kontaktima to se tiho javlja, u poruci bez ikakvog sadržaja, i
ponovo 7, 14 i 21 dan kasnije dok ne pišu u novi red; ono što su u međuvremenu pisali u stari i dalje se prikazuje 14
dana. Obrisanoj osobi se ništa ne javlja, i ništa što tamo pošalje ne prikazuje se. Vaš link za kontakt ostaje kakav
je bio, pa vas ona i dalje može njime zamoliti da ponovo razgovarate, kao zahtjev za razgovor, kao i svako ko ga ima.

**Zašto:** svi vaši kontakti pišu u vaš jedan red, pa onaj koga obrišete i dalje zna gdje se nalazi; kad se red
premjesti, više vam tamo ne može pisati, kao ni onaj ko je slao smeće opisano ispod. Vaš link za kontakt navodi
vlastiti red, koji brisanje ne dira, pa svaki link i QR kod koji ste dali nastavlja raditi.

**Red za svaki kontakt:** na serveru ažuriranom za to, svaki kontakt piše u vlastiti red, za koji zna samo on, javljen
unutar vaših šifriranih poruka; red vašeg linka za kontakt tada služi samo za prve poruke. Tako server iz toga kamo
poruke idu ne može saznati da dva kontakta pišu na isti telefon, a brisanje ili blokiranje nekoga briše samo njegov
red: vaš vlastiti se premješta samo ako ga je i ta osoba znala, kao što ga znaju kontakti od prije ovoga, i neko ko je
došao preko vašeg linka za kontakt prije njegovog prvog premještanja. Kontakti od ranije redom dobijaju vlastiti red,
nekoliko njih odjednom, tiho, a njihov {=Erevos} od ranije ga također prihvata. Ovi redovi čitaju se bez tokena, pa ih
token, koji imenuje vaš telefon, ne povezuje; preko Tora, po osam odjednom, svakih osam na vlastitim krugovima. I
dalje se prave i brišu s tokenom, pa ih server koji vodi zapisnike tada može povezati. Skriveni razgovori i povezani
računari za sada zadržavaju jedan red za sve. Web-aplikacija nema Tor, pa dok je otvorena čeka na redovima svih vaših
kontakata zajedno, s jedne adrese; s uključenim obavijestima dok je zatvorena, vaš server ima i jednu push adresu za
redove svih vaših kontakata (pogledajte [Na iPhoneu](#iphone)).

- **Blokiraj kontakt**, ispod toga, radi isto, a uz to odbacuje i ono što ta osoba pošalje kasnije, pa i zahtjev.
  **Blokiraj**, pored **Odbij**, blokira zahtjev za razgovor: zahtjev zna samo vaš link za kontakt, pa premješta vaš
  red samo dok link još navodi upravo taj red, što je tako do vašeg prvog premještanja. Oni koje ste blokirali nalaze
  se pod **Blokirani kontakti** u ekranu **Dodaj kontakt**, s dugmetom **Odblokiraj**. Ponovno dodavanje iz njihovog
  linka prvo traži da ih odblokirate; do tada ih ništa ne dodaje, {~ni njihov odgovor na pozivnicu putem SMS-a ni
  njihov link za kontakt|čak ni njihov link za kontakt} u grupi. Svako ko piše preko vašeg linka za kontakt može natjerati telefon da se oglasi, kao
  i svaka poruka: **Odbij** ili **Blokiraj** zaustavlja tu osobu, **Obavijesti** → **Utišano** u njenom razgovoru
  utišava je bez odbijanja, a **Novi link za kontakt** zaustavlja svakoga ko ima stari link kad prođe njegovih 14 dana.
- **Grupe:** neko iz jedne od vaših grupa i dalje vam tamo može pisati. Erevos kaže u koliko ste grupa zajedno:
  napustite ih ili zamolite njihovog admina da tu osobu ukloni.
- **Kad server nije dostupan**, red se mijenja čim server odgovori, a do tada se ništa što ta osoba pošalje ne
  prikazuje.
- **Zakazane poruke** koje ste imali za tu osobu povlače se sa servera, odmah ili čim on odgovori, pa nikad ne odlaze.
- **Smeće:** kad se vaš red napuni onim što nije ni za koga ovdje, Erevos vam na isti način daje novi red i to kaže,
  najviše jednom dnevno. Kad smeće napuni red koji navodi vaš link za kontakt, umjesto toga dobijate novi link.
  Poplava izmišljenih zahtjeva za razgovor također se računa kao smeće, dok skup pravih ipak stiže.
- **Novi link za kontakt**, pod **Moj link** u **Novom razgovoru**, daje vam novi link: linkovi i QR kodovi koje ste
  ranije dali rade još 14 dana, a zatim više ne. Vaših kontakata se to ne tiče. Ako server izgubi red koji navodi vaš
  link, na isti način dobijate novi link, ali oni koje ste ranije dali odmah prestaju raditi.
- **Link za web stranicu**, pored njega, u razgovorima prostora, daje vam link koji možete staviti na web stranicu, npr.
  stranicu za kontakt, s imenom koje odaberete. Otvara stranicu koja nudi {=Erevos} onome ko ga još nema, na Androidu,
  iPhoneu ili računaru, a zatim vas dodaje. Svako ko ga vidi može vam pisati, pa ono što pošalje stiže kao zahtjev za
  razgovor, koji prihvatate, odbijate ili blokirate. Ne daje mjesto na vašem serveru i važi dok važi vaš link za kontakt:
  **Novi link za kontakt** ukida i njega.
- **Linkovi s imenom**, pod **Moj link**, u razgovorima prostora, služe za oglas, klub ili stranicu. Dodirnite **Novi link s
  imenom** i napišite za šta je: to ime vidite samo vi. Svaki ima svoj identitet, pa dvoje ljudi s dva takva linka ne mogu
  znati da ste ista osoba, a ne može ni onaj ko ima jedan od njih i vaš vlastiti link. Otvorite ga da ga podijelite, pokažete njegov QR kod ili ga
  obrišete. Ko piše preko njega stiže kao zahtjev za razgovor, koji kaže preko kojeg linka. {=Erevos} mu nikad ne daje vaše
  ime ni broj, i iz tog razgovora s njim nema grupe ni upoznavanja. **Obriši link** ga odmah ukida za sve koji ga imaju:
  razgovori koji su stigli preko njega ostaju, kao i vaši drugi linkovi. Ako neko koga već imate piše preko drugog vašeg
  linka, to se ne prima, da ne sazna da ste to vi; link vam to kaže. Šta vas još može odati: ono što pišete, adresa vašeg
  servera, koja je u svakom linku, ako ga malo ljudi koristi, i u SPEED-u poziv ili otvoren razgovor, koji svakome pokazuje vašu
  internet adresu. Ko vodi vaš server može znati da su linkovi s istog telefona. Ako promijenite server, prestaju raditi.
  Dva takva razgovora premještena na isto skriveno mjesto dijele njegov red, i otad se može vidjeti da su iste osobe.
- **Na povezanom računaru** to ide na telefon, koji i sam briše ili blokira tu osobu i premješta svoje redove, a i
  redove računara. Telefon čuva ko je blokiran i to javlja računaru: dodavanje osobe tamo iz njenog linka i tamo traži
  da je odblokirate, a **Odblokiraj** je odblokira i na telefonu.
- **U skrivenim razgovorima** premještaju se samo redovi tog mjesta, njegov red za zvonjenje odmah, pa obrisana osoba
  više ne može natjerati telefon da zvoni. Ništa od prostora ni ostalih mjesta se ne premješta.

**Obriši** na kartici kontakta (pogledajte [Kontakti](#contacts)) uklanja samo karticu, a ne i razgovor. Rezervna
kopija napravljena prije brisanja ili blokiranja vraća taj kontakt: nakon vraćanja kopije ponovo ga obrišite ili
blokirajte. Nakon vraćanja, vaš red kaže da je noviji od svih koje vaši kontakti znaju, i svakom se ponovo javlja, pa
svi pišu tamo gdje vi čitate.

### Meni poruke

Zadržite prst na poruci za njen meni: reakcije na vrhu, a zatim ono što s njom možete uraditi.

- **Reakcije:** dodirnite jednu, ili **+** za više. Prikazuje se ispod poruke na oba telefona, vaša istaknuta;
  dodirnite je ponovo da je povučete. Svako od vas ima jednu reakciju na poruci. Ide odmah ili nikako: kad je ne mogu
  preuzeti ni server ni telefon te osobe u blizini, ništa se ne mijenja.
- **Odgovori:** vaša sljedeća poruka odgovara na nju i prikazuje je citiranu iznad vaših riječi, na oba telefona.
  Dodirnite citat da odete na poruku na koju odgovara; **✕** ga uklanja. Erevos od prije ovoga prikazuje odgovor bez
  citata.
- **Odgovori u niti:** odgovara na nju u niti, kao u grupi: nit se prikazuje sama, s **Nit** na vrhu, a ono što tamo
  pošaljete odgovara na nju. Ispod poruke s odgovorima, **n odgovora u niti** je otvara; Nazad opet prikazuje cijeli
  razgovor. Stariji Erevos prikazuje svaki odgovor s njegovim citatom.
- **Proslijedi:** šalje njenu kopiju u drugi razgovor: izaberite kontakt ili grupu. Njene riječi, naljepnica ili
  lokacija idu iznova, anketa kao nova, još bez odgovora, a zvuk glasovne poruke ili bajtovi fotografije ili datoteke
  šalju se ponovo, šifrirani novim ključem, pa ništa ne povezuje kopiju s porukom od koje potiče. Kopija ispod sebe
  kaže **Proslijeđeno**, ali ne i odakle; Erevos od prije ovoga je prikazuje bez toga. Poruka koja nestaje ne
  prosljeđuje se, a iz skrivenih razgovora poruka ide samo u iste skrivene razgovore.
- **Označi zvjezdicom:** označava je zvjezdicom, samo na ovom telefonu, da je ponovo pronađete: **Poruke sa
  zvjezdicom** u meniju početnog ekrana navodi ih iz svih vaših razgovora, a detalji razgovora navode njegove. Dodir
  vodi na poruku. Poruke sa zvjezdicom iz skrivenih razgovora prikazuju se samo u detaljima njihovih razgovora.{~
  }{+Razgovori na Matrixu, XMPP-u i Nostru, i }{~SMS razgovori}{+,}{~ takođe imaju **Označi zvjezdicom**, šifrovano samo na ovom
  telefonu: **Poruke sa zvjezdicom** jednog razgovora navode njegove, a one s početnog ekrana navode ih sa svim
  ostalima, svaku otvarajući njen razgovor na poruci. U tim razgovorima, kad zadržite fotografiju, video, glasovnu
  poruku, datoteku ili sliku MMS-a, nudi se i **Spremi u Zbirku**, a kad zadržite naljepnicu ili fotografiju koja je
  stigla, **Dodaj u moje naljepnice**; birač naljepnica u SMS-u nudi i vaše, da ih pošaljete kao MMS.}
- **Prikvači:** prikvačuje je na vrh razgovora, na oba telefona; svako od vas može je otkvačiti dugmetom **Otkvači**.
  Kad ih je prikvačeno više, prikazuje se posljednja; dodirnite je da odete na nju, i prikaže se sljedeća.
- **Kopiraj:** stavlja njene riječi u međuspremnik, da ih zalijepite u drugu aplikaciju. Na Androidu je kopija
  označena kao privatna, pa obavijest telefona o njoj ne prikazuje riječi, ali svaka aplikacija koja čita
  međuspremnik može ih pročitati. Ono što ste kopirali u Erevosu uklanja se iz međuspremnika nakon jedne minute, i kad se prostor zaključa, ako je to još uvijek ono što međuspremnik drži.
- **Odaberi:** bira ovu poruku, a dodir na druge ih dodaje; traka tada nudi **Kopiraj**, koji stavlja sve njihove riječi
  u jedan tekst s vremenom i piscem svake, **Proslijedi**, koji ih šalje u jedan razgovor, i **Obriši**, koji pita
  jednom prije nego ih obriše. **Nazad** prestaje s biranjem.
- **Uredi:** za vašu poruku, do jednog dana nakon što ste je poslali. Njene riječi idu u polje pod **Uređivanje
  poruke**: promijenite ih i pošaljite, ili **✕** da ostane kakva je bila. Oba telefona prikazuju nove riječi, s
  **Uređeno** pored vremena. Uređuju se samo riječi, ne naljepnica, lokacija, anketa, glasovna poruka, fotografija ili
  datoteka, ni riječi koje ste proslijedili. Poruka koja još čeka da ode odlazi s novim riječima, bez oznake; poruka
  poslana za kasnije ne uređuje se. Izmjena ide odmah ili nikako, kao i reakcija, a prikazuju je i vaši povezani
  uređaji. Erevos od prije ovoga zadržava stare riječi.
  **Zašto:** dan je dovoljno vremena da se ispravi greška, a niko ne može mijenjati ono što je rekao prije više dana.
  Oznaka pokazuje da riječi nisu prve.
- **Završi anketu:** za vašu anketu: nijedan glas se više ne računa i prikazuju se konačni rezultati. Erevos od prije
  ovoga je i dalje vidi otvorenom, a glas poslan u tom trenutku može se računati samo na nekim telefonima.
- **Obriši:** na ovom telefonu ili na oba, kao iznad.

Reakcije, odgovori, prikvačene poruke i izmjene putuju unutar šifriranja, kao i poruke.

- **Dvostruki dodir:** dva brza dodira na poruci šalju tvoju brzu reakciju, na početku srce, a još dva je povlače. Izaberi
  drugu, ili nijednu, u **Postavke** → **Izgled**.
- **Pročitaj naglas:** glas telefona ili računara čita poruku. Koristi se samo glas koji je na uređaju, nikad onaj koji pita server;
  ako ga nema, Erevos to kaže, a na Androidu **Dodaj glas** otvara ekran telefona s kojeg ga preuzimaš.
- **Duge poruke** se vide presavijene, s **Prikaži više** ispod.

### Kako riječi izgledaju

Znakovi upisani oko riječi mijenjaju kako se prikazuju, u razgovorima i grupama, kao u WhatsAppu i Signalu:
\`*podebljano*\`, \`_kurziv_\`, \`~precrtano~\`, riječ među obrnutim apostrofima kao kôd (tri obrnuta apostrofa oko
redova za blok koda) i \`||riječi||\`, skrivene iza sive trake dok ih ne dodirnete, na ekranu, u redu početnog ekrana i
u citatu (tamo kao ▒▒▒).

- **Samo oko riječi:** znak vrijedi kad počinje riječ i kad je završava, pa \`2*3*4\`, \`snake_case\` i web adrese
  ostaju kakvi jesu. Podebljano, kurziv i precrtano ostaju u jednom redu.
- **Drugi vide znakove:** raniji Erevos i druge aplikacije prikazuju riječi s njihovim znakovima, kako su upisane.
- **Skrivena fotografija:** pod **+**, **Skrivena fotografija** šalje fotografiju koja se u razgovoru prikazuje
  zamućeno, u razgovorima s kontaktima i u grupama, dok je ne dodirnete, i tada se sama otvara. Zamućena je i u
  dijelu **Mediji, linkovi i fajlovi**. Raniji Erevos je prikazuje kao svaku fotografiju.
- **Fotografija za jedno gledanje:** pod **+**, **Fotografija za jedno gledanje** šalje fotografiju koja se nikad ne
  prikazuje u razgovoru, s kontaktima i u grupama. **Kamera, za jedno gledanje** na isti način šalje jednu koju upravo
  snimaš. Ko je primi, dodirne je i vidi jednom, samu, bez snimaka ekrana gdje telefon to dopušta; kad se zatvori,
  {=Erevos} je briše s njegovog telefona, a razgovor kaže **Fotografija viđena jednom**. Ne može se proslijediti{~,
  sačuvati ni staviti u Zbirku| ni sačuvati}, a tvoj telefon je briše čim stigne. Ništa ne sprječava kameru uperenu u ekran, a
  stariji Erevos je prikazuje kao skrivenu fotografiju.
- **Glasovna poruka za jedno slušanje:** pod **+**, **Glas za jedno slušanje** čini da se tvoja sljedeća glasovna
  poruka može preslušati samo jednom, s kontaktima i u grupama; dodirni ga ponovo da ih šalješ kao obično. Drži
  mikrofon kao i uvijek. U razgovoru ne pokazuje trajanje ni talas, samo **Glasovna poruka za jedno slušanje**. Ko je
  primi, dodirne je i čuje jednom; kad završi ili stane, ili se razgovor zatvori, {=Erevos} je briše s njegovog
  telefona, a razgovor kaže **Glasovna poruka preslušana jednom**. Ne može se proslijediti{~, sačuvati ni staviti u
  Zbirku| ni sačuvati}, a tvoj telefon je briše čim stigne. Ništa ne sprječava drugi telefon kraj zvučnika, a stariji
  Erevos je prikazuje kao zvučni fajl.
- **Poruka na papiru:** pod **+**, **Na papiru** pretvara vaše riječi za kontakt u jedan QR kod, šifrovan s kraja na
  kraj kao svaka poruka razgovora, za štampu, čuvanje kao slika ili prikaz na ekranu, i nošenje rukom tamo gdje nema
  interneta. Otvara ga samo njihov {=Erevos}, s fotografije, u **Kontakti** → **⋯** → **Pročitaj poruku na papiru**, i
  pojavljuje se u njihovom razgovoru; da je stigla saznajete čim njihov telefon dođe do servera. Ko nađe papir ne može
  ga pročitati. Najviše nekoliko stotina slova; ne iz skrivenih razgovora, i pravi se na telefonu, ne na povezanom uređaju.
  Za jeftin štampač ili papir koji se može zgužvati, **U 2 koda** (do 4, koliko je dugo) stavlja isto u manje kodove
  koji se sigurnije čitaju, bilo kojim redom: s jedne fotografije svih ili jedan za drugim.
- **Poruke na USB sticku:** pod **+**, **Na USB stick** zapisuje sve što čeka za kontakt, i fotografije, glasovne
  poruke i datoteke, u jednu datoteku šifrovanu s kraja na kraj, u folder koji svaki put birate: USB stick, memorijska
  kartica. Predajte je iz ruke u ruku tamo gdje nema interneta. Otvara je samo njihov {=Erevos}, u **Kontakti** →
  **⋯** → **Otvori poruke iz datoteke**. Poruke i dalje čekaju u vašem razgovoru i odlaze same čim bude puta, i
  pojavljuju se jednom, šta god stiglo prvo: izgubljen stick ne gubi ništa. Ako puta nikad ne bude, datoteka koju vam
  oni zapišu kaže koje su stigle, i te više ne čekaju. Izbacite stick prije nego što ga izvadite: iz prekinute
  datoteke ne otvara se ništa. Ko je nađe ne može je pročitati, ali vidi da sadrži šifrovane poruke, koliko ih je i
  koliko su velike. Ako vam još nisu odgovorili, onaj ko već ima vaš kod kontakta može znati i da je od vas. Najviše
  oko 400 poruka u jednoj datoteci, i ne iz skrivenih razgovora, grupa ili s povezanog uređaja.

**Zašto:** znak upisan u riječi putuje u njima, unutar šifriranja, bez ičega pored njih po čemu bi se razlikovao.

### Poruke koje nestaju

Otvorite razgovor, dodirnite njegovo ime, a zatim **Poruke koje nestaju** da izaberete koliko dugo njegove nove poruke
traju nakon čitanja: 5 minuta, 1 sat, 1 dan ili 1 sedmicu. Da nestane samo sljedeća poruka, dodirnite štopericu pored
polja za poruku (ili **Poruka koja nestaje** pod **+**, ili **Nestajanje** u meniju strelice za slanje): iznad polja se
prikazuje **Nestaje nakon čitanja: 1 sat**. Dodirnite vrijeme da izaberete drugo, ili **✕** da to isključite. Važi za
sljedeću poruku koju pošaljete: riječi, glasovnu poruku, fotografiju ili datoteku, naljepnicu, lokaciju ili anketu,
sada ili kasnije.{~ SMS ne može nestati: poslan kao SMS, ostaje na oba telefona (Erevos to prvo kaže), a štoperica se
ponovo isključuje.} Njeno vrijeme počinje kad je drugi telefon prikaže na ekranu, a vrijeme vaše kopije kad to telefon
te osobe javi (**✓✓✓**). Svaka poruka kaže kada nestaje. Drugi telefon saznaje postavku razgovora sljedeći put kad
pogleda server, a oba telefona je mogu promijeniti: važi kasnija promjena. Poruke koje su već u razgovoru ostaju.

- **Dok se ne pročita**, poruka koja nestaje ostaje na oba telefona, zapečaćena kao i ostale. Ako {=Erevos} te osobe
  nikad ne javi da ju je pročitao, vaša kopija ostaje.
- **Dok je Erevos zatvoren:** poruka čije je vrijeme došlo briše se kad se razgovor sljedeći put otvori. Do tada
  ostaje na telefonu, zapečaćena kao i ostale.
- **Nije garancija:** {=Erevos} te osobe ih briše, ali izmijenjena aplikacija, snimak ekrana ili kopija ih ipak mogu
  zadržati.

### Blokiraj snimke ekrana

Otvorite razgovor, dodirnite njegovo ime, pa **Blokiraj snimke ekrana**: na Androidu nijedan od dva telefona ne može napraviti snimak ni snimanje ekrana razgovora dok se prikazuje, a nedavne aplikacije ga prikazuju prazno. Drugi telefon to saznaje s vašom sljedećom porukom, i bilo ko od vas dvoje može to ponovo isključiti: važi kasnija promjena. Razgovor to kaže kad je druga osoba promijeni.

**Zašto:** ono što pišete ostaje između vas dvoje, osim ako neko namjerno ne krene da to kopira.

- **Samo na Androidu:** {=Erevos} na iPhoneu, na računaru, u pregledniku ili na Sailfishu ne može blokirati snimke ekrana, i razgovor to tamo kaže.
- **Nije garancija:** fotografija ekrana napravljena drugom kamerom, ili izmijenjena aplikacija, i dalje ga čuva.
- **Javljaj snimke ekrana,** na istom mjestu, ništa ne blokira: kad neko od vas dvoje napravi snimak ekrana razgovora, razgovor to kaže
  oboma. To može samo Android 14 ili noviji, i samo za snimak napravljen dugmadima telefona. Zato to što ništa ne piše nije obećanje.

### Obavijesti za ovaj razgovor

Na Androidu otvorite razgovor, dodirnite njegovo ime, pa **Obavijesti**; u grupi dodirnite njeno ime (u javnoj grupi
**⋯**), pa **Obavijesti**. **Utišano** na 8 sati, 1 sedmicu ili **Uvijek**: njegove poruke ne puštaju zvuk i ne
prikazuju obavijest, pa ih ni ikona Erevosa ne broji; lista ih i dalje prikazuje, s precrtanim zvoncem, a njegovi
pozivi i dalje zvone. **Zvuk poruke**, **Melodija za glasovne pozive** i **Melodija za videopozive** daju mu vlastiti
zvuk za svako od to troje (videopozivi zvone kao glasovni dok ne izaberete drugu), s Androidove
vlastite liste zvukova, ili **Bez zvuka**. U detaljima razgovora red tada kaže **Utišano do** i vrijeme, ili
**Vlastiti zvukovi**.

**Kako vas obavještava:** **Hitno** se spušta preko ekrana, zvoni i u tihim satima i traži da prođe Ne
uznemiravaj, gdje telefon to dopušta; **Važno** se spušta preko ekrana i zvoni u tihim satima; **Normalni** je kako
kažu postavke aplikacije; **Tiho** pokazuje obavještenje bez zvuka; **Samo na listi** je utišano zauvijek. **Tihi
sati** su u **Postavke** → **Obavijesti** → **U pozadini**: od 22:00, 23:00 ili ponoći poruka ne zvoni, osim ako je razgovor
Hitno ili Važno; pozivi zvone. Android pita smije li Erevos pokazivati obavještenja čim imate prvi kontakt, ili kad stigne prva poruka ili prvi poziv, ne pri prvom otvaranju.
Hitno i Važno zvone svojim zvukom, ne onim izabranim za razgovor.

**U Erevosu:** dok je razgovor otvoren, poruka u drugom razgovoru prostora pokazuje gore traku na nekoliko sekundi,
sa time ko je pisao, **Nova poruka** (nikad njene riječi) i **Odgovori**, koje otvara taj razgovor. Nikad za skrivene
razgovore, ni za utišan razgovor.

**Zašto:** utišan razgovor se i dalje broji u listi, da se ništa od onoga što je stiglo ne izgubi: samo vas telefon
više ne zove k njemu. Njegovi zvukovi se čuvaju samo na ovom telefonu, s razgovorom u šifriranim podacima prostora,
jer svaki telefon ima svoje zvukove: povezani uređaj čuva svoje, a drugi telefon ne saznaje ništa o njima.

- **U skrivenim razgovorima** nema nivoa, a prvi vlastiti zvuk prvo pita: ko je u blizini i čuje ga, može znati o kojem
  je razgovoru riječ, i kad je telefon zaključan. Obavijest i dalje ne kaže nijedno ime, a Android je čuva kao obavijest
  bez zvuka. Izbor se čuva šifrovan, unutar skrivenih razgovora.{+ Tako je i s razgovorima vlastitih Matrix, XMPP i
  Nostr računa skrivenog mjesta: utišani, ne govore ništa, čak ni „Nova poruka“.}
- **Zatvoren prostor, i zatvoreni skriveni razgovori bez „Primanje dok su zatvoreni“,** ne znaju u kojem je razgovoru
  stigla poruka, pa o njoj javljaju kako kažu postavke aplikacije.
- **Samo na Androidu** zasad: web-aplikacija javlja o svakom razgovoru kako kažu njene postavke.

**Odgovor iz obavijesti** (Android): obavijest nikad ne kaže ko je pisao. Daj razgovoru znak koji samo ti znaš, npr. 🌻, i
dobiće drugu, tihu obavijest s tim znakom i **Odgovori**; Android traži zaključavanje telefona prije nego što primi tvoj odgovor. Nikad za
skrivene razgovore, ni za razgovor zaključan PIN-om.

### Glasovne poruke

U razgovoru s kontaktom, kad ništa nije upisano, zadržite prst na mikrofonu na kraju trake za poruku dok govorite, i
pustite da pošaljete; prevucite ulijevo prije nego što pustite da je umjesto toga odbacite. Pritisak kraći od sekunde
smatra se greškom i ništa ne šalje. Nakon jednog minuta šalje se sama. Prvi put Android pita smije li Erevos koristiti
mikrofon: snima samo dok ga držite. S TalkBackom ga dodirnite jednom da počnete, a ponovo da pošaljete. Dodirnite
glasovnu poruku da je pustite, i ponovo da je zaustavite. Glasovne poruke imaju iste oznake kao i ostale i prate
postavku nestajanja razgovora.

**Zaključaj, i preslušaj prvo:** dok držite mikrofon, povucite gore do lokota, i snimanje se nastavlja s podignutim
prstom. Zatim dodirnite strelicu da pošaljete, **Otkaži** da je odbacite, ili **Zaustavi** da je prvo preslušate:
čeka iznad trake za poruku sa **Preslušaj** i **Pošalji**, a ✕ je briše. Čuva se samo u memoriji dok je taj razgovor
otvoren, a novo snimanje zauzima njeno mjesto. Voki-toki šalje dok govorite, pa nema Zaustavi.
Jedna minuta je najviše: sat postaje crven zadnjih deset sekundi, a na minuti staje i čeka isto tako, nikad poslana
sama. Ako napustite razgovor dok snima, odbacuje se neposlana.

**Brze naredbe:** upišite **/** u praznu traku za poruku i otvara se lista: **/lokacija**, **/podsjetnik**,
**/anketa**, **/izlet** i **/nestajanje**. Upišite nekoliko slova da je suzite, i dodirnite jednu da otvori ono što
imenuje, kao ploča **+**. Sama naredba ne šalje ništa. Riječi prate jezik aplikacije, a rade i engleske riječi.

**Promeni moj glas:** u detaljima razgovora sa kontaktom, **Promeni moj glas** šalje vaše glasovne poruke u tom
razgovoru **Dublje** ili **Više**, iste dužine. Telefon menja zvuk pre nego što poruka ode, pa vaš glas nikad ne
napušta telefon; ako promena ne uspe, poruka se ne šalje. Samo vaš telefon zna podešavanje. Glas postaje teško
prepoznati po sluhu, ali neko sa snimkom i vremenom mogao bi deo toga da poništi. Na Androidu 10 i novijem, i u
pregledačima koji sami prave Opus (WebCodecs); walkie-talkie zadržava vaš glas.

**Riječima:** drži glasovnu poruku, u chatu s kontaktom ili u grupi, i izaberi **Riječima**: telefon zapisuje ono što
je rečeno, da to pročitaš ili kopiraš. Prvi put preuzima govorni model od 268 MB, kad ti kažeš, s Erevosova vlastitog
poslužitelja, koji vidi tvoju adresu kao kod svakog preuzimanja; nakon toga sve se radi na tvom telefonu, i ni zvuk ni
njegove riječi ga ne napuštaju. Razumije stotinjak jezika, među njima i grčki, i prepoznaje onaj koji se govori. Kad ga
zamijeni s drugim, izaberi ga pod **Jezik koji se govori**: ne treba drugo preuzimanje, riječi se pišu iznova, i tako
ostaje dok opet ne izabereš **Automatski**. Može pogriješiti, a riječi se ne čuvaju. **Obriši govorni model**, ispod,
oslobađa prostor. Samo na Androidu, i treba telefon s oko 2 GB slobodne memorije, jer dok piše zauzima oko 1,5 GB; ako
to ne uspije, sljedeći pokušaj ponovo otvara model. Gdje niko ne govori, u tišini ili buci, ne piše ništa, umjesto
riječi koje niko nije rekao.

**Govori da pišeš:** dodirni mikrofon pored polja za poruku, u chatu ili u grupi, i izaberi **Govori da pišeš**: od tada, kad držiš mikrofon, on sluša umjesto da snima glasovnu poruku, dok u istom meniju ne izabereš **Glasovna poruka**. Govori;
dodirni **Gotovo**, i tvoje riječi se upisuju u polje, da ih promijeniš prije slanja. Koristi isti govorni model kao
**Riječima**, preuzet jednom kad ti kažeš, i sve se radi na tvom telefonu: ni tvoj glas ni njegove riječi ga ne
napuštaju, a zvuk se ne čuva. Sluša do dvije minute i može griješiti. Samo na Androidu. **Jezik koji se govori** ovdje
je zaseban izbor, za ono što ti govoriš. Svaki prostor čuva svoje izbore, a tako i njegovi skriveni razgovori.

**Prevedi:** drži pritisnutu poruku, u razgovoru s kontaktom ili u grupi, i izaberi **Prevedi**: tvoj telefon je
prevodi na tvoj jezik, ili na engleski, da je pročitaš ili kopiraš, između grčkog, engleskog, njemačkog, španjolskog,
francuskog i talijanskog. Pogađa jezik poruke; dodirni drugi pod **S** ili **Na** da promijeniš bilo koji. Prvi put za
neki jezik preuzima njegove modele za prevođenje, od 60 do 95 MB svaki, kad ti kažeš, s Erevosova vlastitog servera,
koji vidi tvoju adresu kao kod svakog preuzimanja; dva jezika od kojih nijedan nije engleski idu preko engleskog, s
modelom za svaki. Zatim se sve radi na tvom telefonu, i ni poruka ni njen prijevod ga ne napuštaju. Modeli su OPUS-MT
Sveučilišta u Helsinkiju (CC-BY 4.0). Može pogriješiti, a prijevod se ne čuva. **Obriši modele za prevođenje**, ispod,
oslobađa prostor. Samo na Androidu.

**Zašto:** na Androidu 10 i novijem, u web aplikaciji i na računaru glasovna poruka je Opus sa 32 kbit/s, oko 240 KB po
minutu, kako ih šalju Telegram, Element i Conversations: govor jasniji od toga ne može biti. Na Androidu 9 i starijem, i
u Safariju prije iOS-a 18.4 i macOS-a 15.4, to je AAC sa 64 kbit/s, oko 480 KB po minutu. Više se u glasu ne bi čulo,
ali bi se sporije slalo, naročito preko Bluetootha. Svaki Erevos pušta oba: Safari prije 18.4 pušta Opus kad ga Erevos
ponovo upakuje za njega, a gdje preglednik ne može pustiti neki, Erevos to kaže.

- **Preko servera ili u blizini,** šifrirane s kraja na kraj kao i riječi, u nekoliko dijelova. Niko između ih ne može
  čuti, ali iz dijelova server, ili onaj ko prisluškuje u blizini, može saznati da je poslano nešto dugo, i otprilike
  koliko dugo. U blizini idu samo na telefon kontakta za koji se zna da je u blizini.
- **Na telefonu** se svaki zvuk čuva u vlastitoj datoteci, zapečaćenoj vlastitim ključem, koji ima samo zapečaćena
  historija razgovora. Kad poruka nestane, bilo da je obrisana, da je nestala ili da je najstarija, nestaje i njena
  datoteka. Broj tih datoteka i njihove veličine otprilike pokazuju koliko glasovnih poruka telefon čuva, u svim svojim
  prostorima zajedno, ali ne i u kojem.
- **Dok se pušta**, zvuk je otpečaćen u Erevosovom kešu i briše se čim se zaustavi. Ako se Erevos zatvori dok snima ili
  pušta, ono što je ostalo briše se sljedeći put kad se otvori neki razgovor.

**Svira dalje:** izađi iz razgovora dok glasovna poruka svira, i ona se nastavlja, s malom trakom za pauzu, brzinu
ili kraj. Dok snimaš, dugme za pauzu zastane na trenutak i nastavlja u istoj poruci. Snimak prekinut zato što si izašao
iz razgovora čeka tamo, samo u memoriji, da ga preslušaš ili pošalješ. U skrivenim razgovorima oboje završava s razgovorom.

### Fotografije i datoteke

U razgovoru s kontaktom dodirnite **+** pored polja za poruku, koje se otvara tamo gdje je bila tastatura, a zatim
**Fotografija** da izaberete jednu od fotografija telefona, **Kamera** da je snimite, ili **Datoteka** za bilo šta
drugo, do 200 MB. Ispod njih, **Kvalitet fotografije** određuje kako fotografije idu, a
Erevos to pamti:

- **Original** (zadano): fotografija tačno onakva kakva je bila, u punoj veličini, bez gubitka kvaliteta. Uklanja se
  samo ono što govori osim same slike: gdje je snimljena, telefon, vrijeme, sličice. Njeno ime je samo „photo“.
  I fotografija poslana kao **Datoteka** (JPEG, PNG, GIF ili WebP, do 64 MB) ide bez toga, pod svojim imenom; za HEIC ili
  AVIF datoteku, ili veću, Erevos prvo pita, jer to iz nje ne može ukloniti.
- **90%** i **75%:** nova, manja fotografija, brža za slanje, koja ne govori ništa osim same slike.

Ono što šaljete odmah se vidi u razgovoru, s postotkom koji je poslan. Nastavlja i kad izađete iz razgovora, a kad ga ponovo otvorite vidi se dokle je stiglo, osim u skrivenim razgovorima koji su se zatvorili.
Fotografije i datoteke te osobe do 32 MB stižu same; dodirnite veću da je preuzmete.
Nastavlja da stiže i kad izađete iz razgovora, a kad ga ponovo otvorite vidi se dokle je stigla. U skrivenim razgovorima staje čim se zatvore, a sljedeći dodir nastavlja odatle.
Dok fotografija ne stigne, na njenom mjestu vidi se mala i mutna: ta mala slika stigla je u šifriranoj
poruci. Skrivena fotografija i fotografija za jedno gledanje je nemaju, kao ni ona iz starijeg Erevosa.
Dodirnite fotografiju da je
vidite preko cijelog ekrana, s njenom veličinom: dva prsta ili dvostruki dodir je uvećavaju, jedan prst je pomjera dok
je uvećana, a jedan dodir skriva ili prikazuje ono što je oko nje. Dodirnite datoteku da je sačuvate. Erevos se okreće
s telefonom dok je na telefonu uključeno **Automatsko okretanje**, a fotografija prikazana sama okreće se i kad je
isključeno. **Sačuvaj** stavlja kopiju u folder koji izaberete prvi put, a **Sačuvaj u drugi folder** ga mijenja.
Fotografije i datoteke imaju iste oznake kao i ostale i prate postavku nestajanja razgovora.

- **Otvori drugom aplikacijom:** datoteka koja nije fotografija ima i **Otvori**, na Androidu: aplikacija telefona za
  njenu vrstu, recimo čitač PDF-a, čita je iz memorije Erevosa, bez kopije na telefonu, a veza se pušta kad se otvori
  sljedeća datoteka ili se prostor zaključa. Erevos prvo pita, jer je ta aplikacija izvan Erevosa i njegovog šifriranja,
  i nikad tako ne otvara web stranice, crteže ni pakete aplikacija, koji bi mogli izaći na internet izvan Tora: njih
  radije sačuvajte.
- **Kako putuju:** svaka datoteka šifrira se na telefonu vlastitim ključem, u dijelovima iste veličine, i stavlja na
  vaš server. Kontaktu idu samo lokacija dijelova i ključ, šifrirani s kraja na kraj. Njegov telefon preuzima dijelove
  preko vlastitog servera, pa vaš server nikad ne vidi adresu njegovog telefona, provjerava svaki dio, a zatim ih briše
  sa servera. Dijelovi koje niko ne preuzme brišu se nakon 14 dana.
- **Šta server vidi:** koliko ima dijelova i njihovu veličinu, dakle otprilike koliko je datoteka velika, i kada. Ne i
  šta je ni za koga je.
- **Datoteka ide onakva kakva je,** sa svime što govori u sebi: autora dokumenta, ili lokaciju i telefon fotografije
  ako je pošaljete preko **Datoteka**. Fotografije šaljite preko **Fotografija**.
- **Na telefonu** se svaka datoteka čuva u svojim dijelovima, onako kako su putovali, zapečaćena vlastitim ključem,
  koji ima samo zapečaćena historija razgovora. Kad poruka nestane, nestaju i njeni dijelovi. Broj dijelova otprilike
  pokazuje koliko telefon čuva, u svim svojim prostorima zajedno, ali ne i u kojem. Fotografija se prikazuje iz
  memorije, nikad se ne upisuje otpečaćena. Birač fotografija telefona predaje kopiju u Erevosovom kešu, koja se briše
  čim se pročita, a fotografija snimljena ovdje ne čuva se među fotografijama telefona.
- **Sačuvane** fotografije i datoteke su izvan Erevosa, nezapečaćene: svako ko ima telefon može ih otvoriti.
- **Samo preko servera:** za datoteke je potrebna njegova pohrana datoteka, čak i kad je kontakt u blizini. Server
  stariji od ove verzije ne može primati datoteke: ažurirajte ga.
- **Više fotografija zajedno:** izaberi do 20, ili ih podijeli Erevosu iz druge aplikacije, i prvo se vide na jednom listu: napiši nešto uz njih, izbaci
  jednu, dodaj drugu i pošalji ih kao jedan blok, s riječima ispod. Svaka ostaje zasebna poruka.
- **Promijeni fotografiju prije slanja:** **Prekrij** stavlja potpuno crn okvir preko lica, imena ili broja, i ništa
  ispod njega ne napušta telefon. **Nađi lica**, na Androidu, traži ih na samom telefonu i može propustiti okrenuto ili malo, zato
  pogledaj cijelu fotografiju. Tu su i **Izreži** i **Crtaj**.
- **Video** se na Androidu može skratiti na jedan dio ili smanjiti prije slanja, samo na telefonu.
- **Skeniraj papir** (Android), pod **+**: fotografiši stranicu, stavi četiri ugla na njen rub ako ga Erevos nije našao, i
  pošalji jednu ili više stranica kao PDF. Sve se radi na telefonu.

### Još pod +

Pod **+** ima više za slanje od fotografija i datoteka (smajli na kraju polja za poruku također otvara naljepnice):

- **Naljepnica:** jedna od 576 naljepnica ugrađenih u Erevos, u 24 kompleta po 24 (među njima **Mjeseci**, **Psi**,
  **Grčka**, **Riječi** i **Poslastice**), koje svaki telefon sam iscrtava: putuje samo njeno ime, pa se nikad ništa
  ne preuzima. Erevos od prije ovoga umjesto nje prikazuje njen emoji. Sve osim riječi i poslastica malo se pomjeraju
  nekoliko sekundi kad stignu i kad ih dodirnete, a zatim miruju; s uključenom postavkom telefona za smanjenje pokreta
  ostaju mirne. Riječi se prikazuju na jeziku aplikacije.
- **Bocni:** šalje stiker zvona kao bocanje, šifrovano s kraja na kraj kao svaka poruka. Ispod razgovor kaže
  **Bocnuo si IME** ili **IME te bocnuo**, a njegov telefon dvaput zavibrira kad stigne dok se {=Erevos} vidi, osim ako je
  razgovor utišan. Najviše jedno svakih 10 sekundi. Erevos od prije prikazuje zvono.
- **Kao slika:** u razgovoru na drugoj mreži koja prima samo slike, ugrađena naljepnica ide umjesto toga kao njena
  slika: 512 sa 512 s prozirnom pozadinom, iscrtana na vašem telefonu ili računaru iz istih oblika, mirna, s riječima na
  jeziku aplikacije. Ništa se ne preuzima da bi se napravila.
- **Moje**, među naljepnicama, sadrži one koje napravite od fotografija. **Nova naljepnica od fotografije** izrezuje
  kvadrat, smanjuje ga (512 sa 512, najviše oko 100 KB) i zadržava samo sliku, ništa o tome gdje je ili čime je
  snimljena. Čuva se zapečaćena u prostoru, ili u skrivenim razgovorima u kojima je napravljena, i prikazuje se samo
  tamo, najviše 100 njih; zadržite prst na jednoj da je obrišete. Kao i ostalo, ulazi u rezervnu kopiju, zapečaćena,
  i nikad ne ide na druge uređaje naloga. Ide kao što ide fotografija, šifrirana s kraja na kraj preko servera,
  označena kao naljepnica, pa se prikazuje sama, bez oblačića; {=Erevos} od prije ovoga prikazuje je kao fotografiju.
  Zadržite prst na naljepnici koju vam je neko poslao i dodirnite **Dodaj u moje naljepnice** da je zadržite.
- **Lokacija** (na Androidu): šalje gdje se nalazite, jednom, kao mjesto. Prvi put Android pita smije li Erevos
  koristiti lokaciju. Telefon traži na sve načine koje ima odjednom: preko satelita, kad ste dozvolili preciznu lokaciju,
  i preko svoje mrežne lokacije, što na mnogim telefonima znači pitati Google ili proizvođača telefona. Odmah se otvara
  list koji kaže da traži; u zatvorenom, gdje se sateliti teško vide, to može potrajati do jedne minute. Kad ništa ne
  stigne na vrijeme, nudi mjesto koje je telefon pronašao u posljednjih deset minuta i kaže prije koliko, ili kaže zašto
  nijedno nije pronađeno, s **Pokušajte ponovo** i ekranom telefona koji to mijenja. Erevos gleda samo kad dodirnete,
  prikazuje vam mjesto prije nego što ode i ne prati vas nakon toga. Poruka sadrži samo koordinate, šifrirane s kraja na
  kraj. **Prikaži na karti** na telefonu otvara ispod Erevosovu vlastitu kartu, onu sačuvanu na telefonu; ako nijedna nema
  mjesto, kaže to, a server se ništa ne pita prije nego što dodirnete **Pronađi kartu**: to donosi cijeli popis karata
  servera, nikad mjesto, i nudi kartu koja ga ima, s njenom veličinom, koja stiže s **Preuzmi**. Dodirnite tu kartu i ona ispuni ekran: jedan prst je pomiče, dva koja se skupljaju ili razmiču približavaju je ili udaljavaju, kao **+** i **−**, a **Natrag na mjesto** vraća mjesto u sredinu. **Otvori u kartama** predaje mjesto vašoj aplikaciji za karte, koja svoju
  kartu može učitati s interneta. Erevos od prije ovoga prikazuje koordinate kao riječi.
- **Kartica kontakta:** šalje kontakt iz kontakata vašeg telefona kao karticu, s imenom, brojevima i e-mail adresama,
  šifrirano s kraja na kraj. Druga osoba vidi karticu s **Dodaj u kontakte**; Erevos od prije ovoga je prikazuje kao
  riječi. U skrivenim razgovorima birate samo među kontaktima čuvanim u skrivenom prostoru, nikad među onima iz
  telefona.
- **Anketa:** pitanje s dvije ili više opcija, najviše 12, i, s **Više od jednog odgovora**, mogućnošću izbora više
  njih. Dodirnite opciju da je izaberete, a ponovo da povučete izbor; svaka opcija pokazuje koliko ju je izabralo, i
  ko. Glasovi putuju unutar šifriranja, kao i reakcije. Erevos od prije ovoga prikazuje pitanje i njegove opcije kao
  riječi, na koje se odgovara riječima.
- [~] **Zahtjev za plaćanje** (iz druge aplikacije, kao Fasouli): iznos i za šta, kao kartica. Onaj od koga se traži dodirne
  **Plaćeno** kad plati, i tvoj telefon to sazna; ne može se poništiti. Zatim **Označi u Fasouliju**, na Androidu, ga
  tamo označi naplaćenim. Erevos ne prenosi novac i ne zna ni za jednu banku: kartica samo kaže šta je traženo. Samo u
  razgovorima s kontaktom, nikad u skrivenim. Stariji Erevos pokazuje iznos kao tekst.

**Zašto:** paket naljepnica preuzet s interneta otkrio bi serveru da ovaj telefon ima {=Erevos}, pa su naljepnice
ugrađene i putuju samo njihova imena. Vaše vlastite navedene su u jednoj zapečaćenoj vrijednosti iste veličine za
svaki prostor i skriveno mjesto, korišteno ili ne, pa popis koji se koristi izgleda kao onaj koji se ne koristi: 100 je
koliko sadrži. Lokacija se šalje samo s Androida: na računaru ili u web-aplikaciji preglednik bi pitao vanjsku uslugu
gdje se nalazi.

### Pregledi linkova

Link u poruci je podvučen i otvara se tek kad ga dodirnete i to potvrdite. S uključenim **Pregledi linkova**, u
detaljima razgovora, link koji pošaljete ide sa svojim pregledom: dok ga šaljete, ovaj telefon preuzima stranicu i
uzima njen naslov, jedan red o njoj i malu sliku, i to ide unutar poruke, šifrirano s kraja na kraj. Telefon koji ga
primi ništa ne preuzima: prikazuje ono što je stiglo. Isključeno je dok to ne uključite, a tada je uključeno za sve
razgovore prostora; svako mjesto skrivenih razgovora ima vlastiti prekidač, u detaljima razgovora tamo.

**Zašto:** stranicu preuzima samo telefon pošiljaoca, pa telefon koji primi link ne pristupa nijednoj stranici koju je
izabrao neko drugi i toj stranici ne pokazuje ništa o sebi, čak ni svoju adresu.

- **Stranica vidi internet adresu ovog telefona**, i kada, kao što bi je vidjela iz preglednika, ali ne i za koga je
  poruka. Kad je **Preko Tora** uključeno, u **Pregledima linkova**, stranica i njena slika preuzimaju se samo preko
  Tora, bez obzira na Tor podešavanje prostora, pa stranica ne vidi adresu. To je sporije i čeka dok se Tor pokreće;
  stranica koja vas šalje drugamo, ili koja ne pušta Tor, nema pregled. Dok sve u prostoru ide preko Tora (**Sve** pod
  Torom), pregledi se prave samo s uključenim **Preko Tora**.
- {=Erevos} na računaru ih ne pravi, ali svejedno prikazuje one koji stignu.
- **Preko LoRa veze**, koja prenosi samo malo, poruka ide bez pregleda radije nego da čeka, a ovdje ga ne zadržava.
- Pregled je ono što stranica kaže o sebi, istinito ili ne. Erevos od prije ovoga prikazuje link bez njega.

### Glasovni i video pozivi

U razgovoru s kontaktom dodirnite zelenu slušalicu na vrhu za glasovni poziv, ili plavu kameru pored nje za videopoziv.
Prvi put Android pita smije li Erevos koristiti mikrofon, a za video i kameru. Telefon te osobe zvoni dok je {=Erevos}
tamo otvoren, na bilo kojem ekranu prostora: ona dodirne **Javi se** ili **Odbij**. Tokom poziva možete isključiti
mikrofon, uključiti ili isključiti zvučnik, isključiti kameru, prebacivati se između prednje i zadnje kamere, i
**Prekini**. Svaki poziv ostavlja red u razgovoru, na primjer koliko je trajao, ili propušteni poziv.

- **Javiti se s videom ili samo glasom:** poziv koji zvoni nudi **Javi se**, samo glasom, i **Javi se s videom**, u
  pozivima Erevosa{+ te u XMPP i Matrix pozivima}; u grupnom pozivu to su **Pridruži se** i **Pridruži se s videom**. Video
  poziv na koji se javite samo glasom počinje s isključenom kamerom.
- **Kamo ide zvuk** (Android): s povezanim Bluetooth slušalicama ili slušalicama na kabel, **Zvučnik** postaje **Izlaz
  zvuka**: pokazuje kamo zvuk ide sada, **Telefon**, **Zvučnik**, **Slušalice** ili **Bluetooth**, a dodir ih sve
  nabraja, Bluetooth slušalice njihovim imenom, da izabereš. Slušalice povezane na početku poziva, ili tijekom njega,
  preuzimaju zvuk, kao u telefonskom pozivu, a uključena kamera ga ostavlja tamo; kad se odspoje, zvuk se vraća na
  telefon, ili na zvučnik u video pozivu.
- **Uključiti kameru kasnije:** **Uključi kameru**, na ekranu poziva, radi kad aplikacija druge strane može promijeniti
  poziv dok traje; grupni poziv ostaje kako ste mu se pridružili.
- **Postkvantni pozivi:** između dva dovoljno nova {=Erevos}a, zvuk i slika poziva šifriraju se i drugi put, kadar po kadar, ključem dogovorenim u vašem razgovoru, koji je postkvantan: ko danas snimi poziv neće moći da ga otvori kasnije, ni kvantnim računarom. Ekran poziva piše **Šifrirano s kraja na kraj, postkvantno**; sa starijim {=Erevos}om na drugoj strani piše **nije postkvantno**, i poziv ide kao ranije. Poziv u postkvantnoj grupi (do 30 članova) je takođe postkvantan; u svakoj drugoj grupi ekran piše **nije postkvantno**. Slika tada ide kao VP8.
- **Snimanje ekrana:** na Androidu 15 i novijem, dok se ekran poziva snima, Erevos to kaže drugoj strani, i poziv to pokazuje crveno na oba ekrana, i u grupi. Saznaje samo {=Erevos} nov kao ovaj. Stariji Android, računar, preglednik ili kamera uperena u ekran ne kažu ništa: to što nema obavještenja ne znači da ništa ne snima.
- **Dodati video glasovnom pozivu:** u glasovnom pozivu Erevosa **Dodaj video** uključuje vašu kameru kad druga osoba
  kaže da; ako kaže ne, poziv ostaje glasovni.
- **Tvoja slika:** u video pozivu tvoja kamera ispunjava ekran dok ne stigne slika druge strane; onda prelazi u mali
  prozor u gornjem uglu, na oba telefona, pa svako vidi drugog i sebe.
  Prevuci ga prstom gdje god želiš iznad dugmadi: tu ostaje dok se poziv ne završi.
- **Koliko je slika jasna:** jasnija je dok poziv ide direktno s telefona na telefon, na Wi-Fi mreži i na mobilnim
  podacima, gdje može potrošiti do oko 2 GB na sat, poslano i primljeno. Preko servera za pozive troši do oko 1 GB.
  Na slaboj mreži sama postaje manje jasna, da se ne bi zaustavila.
- **Kvalitet:** dugme s tim imenom u pozivu. **Automatski** ide do 720p. **Manje podataka** smanjuje obje slike (360p), ako
  to ima i njihov {=Erevos}. **1080p** povećava sliku koju šaljete, samo dok poziv ide direktno; samo za ono što šaljete
  može potrošiti oko 2 GB na sat, i grije telefon. U sljedećem pozivu opet je Automatski.
- **Snimiti poziv:** u pozivu, **Snimi poziv** prvo pita drugu stranu. Ništa se ne snima prije njihovog „da“, i dok traje to
  kažu oba ekrana. Svako od vas može zaustaviti snimanje, i ono staje zajedno s pozivom. Snima se samo zvuk, nikad slika;
  dok je mikrofon isključen, odatle se ništa ne snima. Snimak je u razgovoru, gdje ga slušate kao glasovnu poruku; ako traje
  preko pola sata, dolazi u dijelovima. Šifrovan je, ide u rezervne kopije onoga ko ga je snimio, ne na njegove povezane uređaje, i nestaje s porukama koje nestaju u
  tom razgovoru. Obje strane trebaju {=Erevos} nov kao ovaj, i **postkvantni** poziv. Ne u grupnim pozivima{+, ni u pozivima
  drugih mreža}. Niko ne može spriječiti drugu stranu da snima drugim uređajem, a u mnogim zemljama je snimanje bez „da“
  druge osobe krivično djelo.
- **Pokazati svoj ekran:** u pozivu, **Pokaži ekran** pušta drugu stranu da uživo vidi šta je na vašem telefonu
  (Android), i izvan Erevosa, na primjer za pomoć s nekom postavkom. Samo gleda i ne može ništa dodirnuti, osim ako
  postavite **Pomoć osobe od povjerenja**, niže. Sam Erevos se nikad ne vidi: na njegovom mjestu je crno. Sve ostalo
  se vidi: fotografije, druge aplikacije, njihova obavještenja i ono što pišete. Prestaje s **Prestani pokazivati**,
  sa **Zaustavi** u obavještenju, kad se ekran ugasi ili zaključa, i s krajem poziva. Vaša kamera je za to vrijeme
  isključena. Na računaru birate ekran ili prozor, a Erevos prekriva vaše razgovore dok pokazujete. iPhone, preglednik
  telefona i Sailfish OS mogu samo gledati. Obje strane trebaju {=Erevos} nov kao ovaj. Ne u grupnim pozivima{+, ni u
  pozivima XMPP i Matrix}. Nijedna banka i nijedna služba ne traži da vidi vaš ekran: ako vam to traže, prekinite
  poziv.
- **Pokazati mjesto na njihovom ekranu:** dok vam Android telefon pokazuje svoj ekran, dodirnite sliku i tamo se na
  trenutak pojavi strelica s vašim imenom. Ona ništa ne pritiska. Treba joj jedna dozvola na tom telefonu, **Prikaz
  preko drugih aplikacija**, koju {=Erevos} traži prije pokazivanja ekrana; ako Android ne da da se uključi, tamo prvo
  otvorite **Informacije o aplikaciji** za {=Erevos}, dodirnite ⋮ i **Dozvoli ograničene postavke**. **Bliže**
  povećava sliku, a prst je pomjera.
- **Pustiti nekoga da dodiruje umjesto vas:** na Androidu osoba od povjerenja može i dodirivati telefon koji
  pokazujete, na primjer da poveća slova. Za to treba druga, mala aplikacija, **Erevos Help**, i njena dozvola za
  pristupačnost: postavite je jednom, kad ni s kim ne razgovarate telefonom, u **Postavke → Privatnost i sigurnost →
  Pomoć osobe od povjerenja**, i tamo odaberite tko može zatražiti.
  [Preuzmi Erevos Help](https://github.com/azzinder/erevos-releases/releases/latest/download/erevos-help-android.apk): datoteka stiže odmah, bez web-stranice, a Android pita treba li je instalirati. Ne uzimajte je niotkuda
  drugdje.
  Mogu se odabrati samo kontakti koje ste provjerili
  uživo, i nitko nije unaprijed uključen. U pozivu u kojem pokazujete svoj ekran druga strana dodirne **Zatraži
  dodirivanje**, a vi u tom pozivu kažete da, na 5, 10 ili 15 minuta. Cijelo vrijeme se iznad svega vide crveni okvir
  i dugme **Zaustavi**, a kad sami dodirnete ekran, druga strana čeka. Nikada ne može otvoriti Erevos, instalirati
  aplikaciju, promijeniti dozvole ili zaključavanje, ni dodirivati tamo gdje telefon prepozna banku ili lozinku.
  Erevos Help banke poznaje po imenu i po ekranima koji ne daju da se slikaju, pa mu neka može promaći: držite svoju
  banku zatvorenom. Što je otvoreno zapisano je u Erevos Helpu 30 dana, samo na vašem telefonu, nikad ko je pomogao. Ne tamo gdje je
  uključena Androidova Napredna zaštita.
- **Promijeniti kameru:** **Promijeni kameru** prelazi na sljedeću kameru. Na računaru se prikazuje samo kad postoji
  više od jedne kamere.
- **Razgovor preko videa:** u video pozivu sa kontaktom, **Razgovor** stavlja razgovor preko slike, providno:
  povucite ga za vrh, povećajte ili smanjite za ugao, i pišite kao u razgovoru. ✕ ili ponovo **Razgovor** ga skriva.
  Ne u grupnim pozivima.
- **Kako se poziv povezuje:** zadrži ekran poziva pritisnutim na trenutak da vidiš koliko je zvuka druge strane
  izgubljeno ili moralo biti popunjeno, što se čuje kao prekidi, koliko puta se to desilo, vrijeme tamo i natrag, put
  poziva i koliko je trebalo da zazvoni i da se poveže. Dodir ga zatvara. Mjeri se samo na tvom telefonu i pomaže da se
  nađe zašto poziv loše zvuči.

**Poziv na telefon koji ga sporo prima:** kad njihov telefon primi vaš poziv sa zakašnjenjem, na primjer zato što čita
preko Tora, **Pozivanje…** se vidi do minut i četvrt, a čim tamo zazvoni, zvoni 45 sekundi od tog trenutka, da poziv
koji je stigao kasno ne zazvoni na njihovom telefonu samo da bi odmah stao. Njihov telefon također čita poziv prije
svega što ima da pošalje, a nakon promjene mreže (s Wi-Fi-ja na mobilne podatke) odmah ponovo čeka pozive.

**Običan poziv preko mobilne mreže:** kad kontakt ima povezan svoj broj telefona, ili je povezan s nekim od vaših
kontakata koji ima broj (**Poveži s jednim od mojih kontakata** u njegovom razgovoru, prvo broj mobilnog), narandžasta
tastatura na vrhu njegovog razgovora, ispred kamere, otvara tastaturu s već upisanim tim brojem{~, kao i ona na vrhu SMS
razgovora}. To je {~Erevosov **Telefon** kad je Erevos aplikacija za telefon, a inače |}vlastita aplikacija telefona: tamo
dodirnite dugme za poziv. Takav poziv ide preko mreže telefonske kompanije i nije šifriran{~, kao što ni običan SMS nije}.
Skriveni razgovori i računari to nemaju.

- **Šifrirano s kraja na kraj:** poziv se uspostavlja porukama preko servera, ili preko Nostra kad nema servera između
  vas, šifriranim kao i ostale. One nose ključ koji šifrira sam poziv, pa niko između ne može prisluškivati, čak ni
  server za pozive opisan ispod.
- **Preko servera za pozive:** server postavljen kompletom iz \`deploy/relay\` ima uz sebe server za pozive. Sa
  **ANONYMOUS** poziv ide preko njega, pa telefon vašeg kontakta ne saznaje vašu IP adresu. Sa **SPEED** poziv ide
  direktno s telefona na telefon gdje može, najbrže moguće, a preko servera za pozive gdje ne može; telefon vašeg
  kontakta vidi vašu adresu u oba slučaja. Preko Wi-Fi mreže ili mobilnih podataka, bilo gdje.
- **Bez servera za pozive** (server na vašem vlastitom računaru, na primjer, ili bez ikakvog servera): sa **SPEED**
  poziv ide direktno s telefona na telefon preko interneta, bez pitanja prije. Svaki telefon tada vidi internet adresu
  drugog, a pomoćni server svakom kaže njegovu. Neke mreže, naročito mobilne, ne puštaju ništa izvana: ekran poziva tada
  kaže **Poziv se nije uspostavio direktno**, a druga mreža, poput Wi-Fi mreže, često pomaže. Sa **ANONYMOUS** Erevos
  prvo pita, a poziv radi samo na istoj Wi-Fi mreži. Sa **INVISIBLE** uopće nema poziva. Pogledajte [Koliko ste
  vidljivi?](#direct).
- **Bez interneta:** na istoj Wi-Fi mreži, na hotspotu telefona ili na Wi-Fi mreži koju prave dva telefona (Wi-Fi
  Direct), s prostorom otvorenim na oba, pozivu uopće nije potreban server: uspostavlja se preko veze u blizini i ide
  direktno između telefona (ili računara). Isto važi i za grupne poruke i grupne pozive.
- **U pozadini (Android):** dok je prostor otvoren, Erevos nastavlja raditi kad ga napustite, dugmetom za početni ekran,
  dugmetom Nazad na njegovom prvom ekranu ili prevlačenjem iz nedavnih aplikacija, s tihom obaviješću, „Erevos – Ready
  for calls and messages“, koja se ne prikazuje na zaključanom ekranu. Čeka na serveru i na vezama s telefonima u
  blizini, pa poruke stižu: obavijest kaže samo „New message“ ili koliko ih je stiglo, a na zaključanom telefonu samo
  „Erevos“. Zahtjev za razgovor, od nekoga ko ima samo vaš link za kontakt, daje istu obavijest i zvuk, i broji se na
  ikoni, kao i svaka poruka. Poziv zvoni melodijom telefona i obaviješću, „Incoming call“ (ili „Incoming video call“) –
  „Open Erevos to answer“, bez imena, i preko zaključanog ekrana i čuvara ekrana, a ekran se budi. Dodirnite je da se
  javite. S uključenim zaključavanjem lozinkom, poziv koji zvoni prikazuje se prije lozinke, a Erevos se zaključava čim
  se poziv završi. Kad je zaključan, prostor nastavlja raditi iza ekrana za lozinku, pa poruke i pozivi i dalje stižu, a
  poziv se prikazuje preko ekrana za lozinku. Tako stižu samo razgovori i grupe tog prostora, i skriveni razgovori s
  uključenim **Primanje dok su zatvoreni**; ostali skriveni razgovori samo javljaju da je stigla poruka, ili zvone bez
  imena, ako im to dozvolite (pogledajte Skriveni razgovori). To se podešava u **Postavke** → **Obavijesti** → **U
  pozadini**: **Primaj i zvoni** (zadano) ili **Samo dok je Erevos na ekranu**, te **Javi da je stigla poruka** (zadano)
  ili **Bez obavijesti**, što važi i dok je Erevos na ekranu. Tamo su i, ako ih Android traži, **Izuzmi iz uštede
  baterije** i **Prikazuj pozive preko zaključanog ekrana**. Ispod, **Samo rasipanje** (zadano), **I telefoni u
  blizini** i **I san** određuju koliko baterije štedi u pozadini: drugi isključuje i radije za telefone u blizini dok
  je Erevos u pozadini, treći dopušta i telefonu da spava, pa Erevos gleda server otprilike jednom u minuti, a poruka ili
  poziv mogu kasniti minutu-dvije.
- **I lagani san:** četvrti izbor ondje, između **I telefoni u blizini** i **I san**. Telefon smije spavati, ali Erevos ostavlja otvorenim svoje čekanje na serveru, pa ono što stigne budi telefon i poruka ili poziv i dalje stižu odmah gdje to mreža i Android dopuštaju; Erevos uz to i sam pogleda svakih nekoliko minuta. Nov je i još nije isproban na mnogo telefona: ako s njim poruke kasne, odaberi drugi.
- **Kad ga Android zatvori:** Android i dalje može zatvoriti Erevos u pozadini, recimo kad telefonu nedostaje memorije.
  Erevos čuva svoje ključeve samo dok je neki prostor otvoren, pa se tada ne može sam ponovo pokrenuti: mali vlastiti čuvar, kojeg Android ostavlja da radi dugo nakon što zatvori aplikaciju, tada pita server otvorenog prostora jesu li stigle poruke, i kaže samo «Nova poruka», koliko ih je, ili «Dolazni poziv», nikad ko; same poruke stižu kad otvorite Erevos. Ako telefon zatvori i čuvara, on se sam ponovo pokrene. Ne čeka ništa dok je uključen vlastiti VPN aplikacije, za prostor ili razgovor preko Tora, za skrivene razgovore, ni s isključenim obavještenjem o porukama. Bez njega, tiho obavještenje kaže «Android ga je zatvorio», s kratkim razlogom koji je Android dao, i ništa ne stiže dok ga ne otvorite. Na Androidu 11 i novijem isto mjesto pod **Postavke** → **Obavijesti** → **U pozadini** kaže i kad se to
  posljednji put desilo i zašto, kako je Android to sačuvao, mjesec dana. Ništa od toga ne napušta telefon. Ako je
  telefonu nedostajalo memorije, pomaže da zatvorite druge aplikacije; ako se Erevos srušio, javite nam kad.
- **Obavijesti dok je Erevos zatvoren (Android):** za telefon koji ipak gasi Erevos, ili prostor koji ostavite
  zaključan. Uz instaliranu UnifiedPush aplikaciju (kao što je ntfy, koja donosi push sa svog servera), **Postavke** →
  **Obavijesti** → **Obavijesti dok je Erevos zatvoren** → **Uključi** traži od nje push adresu za prostor, a Vaš server
  šalje push na nju kad nešto stigne. Dok nijedan prostor nije otvoren, Erevos tada pokazuje „Nova poruka“ ili koliko ih
  je stiglo, ili „Dolazni poziv“ s „Otvori Erevos da se javiš“, ili „Propušten poziv“: nikad ko, ni u kom prostoru.
  Push ne nosi ni poruku ni pošiljaoca, a ono što kaže šifrovano je za ovaj telefon, ali server UnifiedPush aplikacije
  vidi kad nešto stigne. Dok je neki prostor otvoren, Erevos sam čeka na serveru, kao i bez njih. Svaki prostor ima
  svoju adresu, a UnifiedPush aplikacija prikazuje Erevos isti broj puta, koliko god prostora ih uključi. Vaš server
  mora biti dovoljno nov da prima takve adrese. Dugme za paniku ih sve uklanja.
  Ko vidi Erevos na tom spisku može zaključiti da ih je neki prostor ovdje uključio, čak i onaj koji ne pokazujete.
  Prostor na drugom serveru se prijavljuje ključem tog servera, koji UnifiedPush aplikacija vidi: ostavite ih isključene
  u prostoru koji ne pokazujete. U ANONYMOUS i INVISIBLE, UnifiedPush aplikacija se sama povezuje sa svojim serverom, izvan
  Tora, pa taj server vidi internet adresu telefona: Erevos to kaže prije uključivanja.
  **Promijeni aplikaciju**, tu kad su na telefonu dvije ili više UnifiedPush aplikacija (kao ntfy i NextPush), dopušta
  Vam da izaberete drugu bez uklanjanja ijedne: ono što je bilo prijavljeno kod stare odlazi, ovaj prostor se odmah
  prijavljuje kod nove, a drugi prostor u kojem su uključene prelazi na nju kad se sljedeći put otvori.
- **Broj na ikoni:** uz uključeno **Javi da je stigla poruka**, kad napustite Erevos s nepročitanim porukama u
  razgovorima i grupama otvorenog prostora, obavijest ostaje, bez zvuka, i kaže koliko ih je, s onima koje javi
  poslije; nestaje dok je Erevos na ekranu, i vraća se kad ga napustite, dok ih ne pročitate. Ne broji poruke utišanog
  razgovora (pogledajte Obavijesti za ovaj razgovor), ni skrivenog u trenutku kad izlazite. Pokretač (launcher)
  Androida je prikazuje na ikoni Erevosa, kao broj ili, na nekim telefonima, poput Pixela, kao tačku. **Postavke** →
  **Obavijesti** → **Broj na ikoni** to isključuje: obavijest tada javlja samo ono što je stiglo otkako ste zadnji put
  imali Erevos otvoren, i broj pokretača nestaje s njom. Poruka obrisana za sve prije nego što ste je pročitali, ili
  pročitana na povezanom računaru, više se ne broji.

  **Zašto:** na Androidu samo obavijest može staviti broj na ikonu aplikacije, pa obavijest ostaje dok poruke čekaju;
  ne kaže ništa više od toga koliko ih je, kao i uvijek.
- **Zatvoren prostor:** ne prima ništa, jer je njegov ključ u memoriji samo dok je otvoren: njegove poruke čekaju na
  njegovom serveru i stižu kad ga otvorite. Osim ako u tom prostoru ne izaberete **I dok je otvoren drugi prostor** pod
  **Postavke** → **Obavijesti** → **U pozadini** (zadano je **Ovaj prostor samo dok je otvoren**): tada, dok je otvoren
  i prima drugi prostor, kaže samo „New message“ ili koliko ih je stiglo, istom obaviješću kao i taj prostor, nikad koji
  prostor, a njegovi skriveni razgovori ne kažu ništa. Ono što su drugi telefoni prenijeli do njegovog servera računa se
  kao poruka, i brisanja, a poruka poslana njemu bez zvuka oglašava se kao i obično (pogledajte **Slanje bez zvuka**).
  Za to telefon čuva adrese njegovih redova na njegovom serveru izvan njegove lozinke, među njima i red u koji piše
  svaki njegov kontakt, do 64 kontakta, nikad njegove ključeve, ni ko su mu kontakti, ni njegove poruke, i pita server
  samo koliko ih je stiglo, nikad ne traži same poruke: one ostaju tamo dok se prostor ne otvori. Za prostor koji ide
  preko Tora (**Poruke** ili **Sve**, pod **Što ide preko Tora**) pita se samo preko Tora: dok otvoreni prostor ima
  isključen Tor, ili se njegov Tor pokreće ili je upravo zakazao, zatvoreni prostor ne kaže ništa, a ono što je
  stiglo javlja se kad Tor tamo bude spreman.

  **Zašto:** prostor iza druge lozinke ne smije pokazati da postoji, pa je to isključeno dok to ne uključite, a tada ne
  kaže ništa više od onoga što bi rekao otvoreni prostor. Kad bi se pitalo direktno s telefona dok je otvoren drugi
  prostor, njegov server ili neko ko prati mrežu mogao bi povezati ta dva prostora po IP adresi telefona. Pošto svaki
  kontakt piše u svoj red, prostor mora pitati i za svaki od njih, inače njihove poruke ne bi ništa javile. Cijena je
  to što njegov server može saznati da su ta dva prostora na jednom telefonu, a neko ko alatima pregleda telefon može
  otkriti da drugi prostor tamo čuva adrese, i koliko kontakata ima.
- **Tačka za druge prostore:** u prostoru s **I dok je otvoren drugi prostor**, **Tačka u drugim prostorima**, ispod
  toga (zadano je **Bez tačke**), pokazuje i malu tačku na lokotu iznad razgovora otvorenog prostora, čim ovom stigne
  poruka dok je bio zatvoren, dok ga ne otvorite: nikad koliko, ni koji prostor. Radi gdje radi i obavijest: na
  Androidu, dok otvoreni prostor ima uključeno **Primaj i zvoni** i **Javi da je stigla poruka**. Za to telefon čuva,
  pored adresa gore, samo je li stigla poruka. Ko vidi razgovore otvorenog prostora vidi i tačku, i može pretpostaviti
  da postoji još jedan prostor.
- **Kad se telefon uključi:** gdje Erevos prima u pozadini, pokreće se sam nakon što se telefon uključi, ili nakon
  ažuriranja Erevosa: **Pokreni kad se telefon uključi**, pod **Postavke** → **Obavijesti** → **U pozadini**, zadana
  je postavka, a **Čekaj dok ga ne otvorim** tamo ga ostavlja zatvorenim dok ga ne otvorite. Pokreće se bez otvorenog
  prostora, jer se prostor s lozinkom otvara samo njome, a Erevos ne čuva nijedan ključ na telefonu. Zato, dok ne
  otvorite neki prostor, ne čita nijednu poruku, ne prikazuje ništa od onoga što je stiglo i ne zvoni ni za jedan
  poziv. Samo prostori s **I dok je otvoren drugi prostor** pitaju svoj server je li nešto stiglo, a da to ne
  preuzimaju: tiha obavijest kaže „Zaključano: samo javlja da su stigle poruke“, a kad nešto stigne, prikaže se „Nova
  poruka“, ili koliko ih je stiglo, nikad koji prostor, ni od koga ni što; poziv se računa kao nešto što je stiglo, i
  ne zvoni. Prostori koji idu preko Tora ne kažu ništa dok se neki prostor ne otvori. Ako takvog prostora nema, ili s
  **Bez obavijesti**, samo tiha obavijest kaže „Zaključano. Otvori ga da opet primaš pozive i poruke.“, a dodir na nju
  otvara Erevos. Ni Erevos bez lozinke se ne otvara sam: i on kaže da je zaključan dok ga ne otvorite. Čim je neki
  prostor otvoren, prima i zvoni kao i uvijek. Samo na Androidu.

  **Zašto:** nakon ponovnog pokretanja Erevos vam nije mogao reći da poruke čekaju dok ga slučajno ne otvorite. Bez
  vaše lozinke ih i dalje ne može pročitati, pa ne kaže ništa više od onoga što kaže zatvoren prostor.
- **Gdje ne može zvoniti:** kad ga zaustavi Android (ili ušteda baterije telefona, ili vlastita postavka proizvođača
  telefona), nakon ponovnog pokretanja telefona dok jednom ne otvorite Erevos i prostor, u drugom prostoru (samo
  javlja da je stigla poruka, ako to dozvolite, kao iznad), ili na računaru ili u web-aplikaciji dok je zatvorena.
  Poziv se tamo prikazuje kao propušteni poziv kad se Erevos otvori. Kad Android zatvori Erevos dok prima i ponovo ga
  pokrene, kao što obično radi, tiha obavijest to kaže: otvorite Erevos i prostor da biste ponovo primali. Nakon
  **Prisilno zaustavi**, s potrošnjom baterije postavljenom na Ograničeno, ili kad ga zatvori vlastita postavka
  proizvođača telefona, Android ništa ponovo ne pokreće, pa to ne kaže nijedna obavijest: obavijest „Erevos“ samo
  nestane, i ništa ne zvoni dok ne otvorite Erevos. **Dozvole** (ispod) unaprijed kaže ako je nešto od toga
  postavljeno. Isto radi i jedna, „Locked“, kad se prostor koji je primao zatvori (na primjer nakon vraćanja
  rezervne kopije) i Erevos napusti ekran tražeći lozinku. Zahtjev za razgovor ne može vas pozvati dok ga ne
  prihvatite.
- **Dozvole (Android):** **Postavke** → **Općenito** → **Dozvole** prikazuje šta Android dozvoljava Erevosu za pozive
  i poruke u pozadini (obavijesti, obavijest o pozivu i to da iskače, obavijest o porukama, s njenim obavijestima
  „Messages without sound“ i „Messages with a chat's own sound“, koje također čuvaju broj na ikoni, pozive preko
  zaključanog ekrana, rad na bateriji, rad u pozadini s potrošnjom baterije koja nije postavljena na Ograničeno, bez
  pauziranja kad se ne koristi, mobilne podatke u pozadini, mikrofon) i za druge stvari (zvuk za nove poruke,
  obavijesti na zaključanom ekranu, pozive kroz Ne ometaj, kameru, telefone u blizini, kontakte, tačna vremena za {~SMS
  zakazane za kasnije i |}podsjetnike, obavijest o podsjetniku kad podsjetnik stigne), svaku s objašnjenjem zašto i
  dugmetom koje otvara Androidovo vlastito pitanje ili postavku. Kaže i kad je telefon bez zvuka
  ili na vibraciji, kad je uključena ušteda baterije i kad je uključeno Ne ometaj, a Erevos pozivi nisu propušteni
  kroz njega. Na Huawei, Honor, Xiaomi, OPPO, realme, OnePlus, vivo, Samsung i ASUS telefonima kaže i gdje je vlastita
  postavka proizvođača, koju Erevos ne može pročitati: dodirnite **Gotovo** kad je postavljena. Nakon svake nove
  verzije, i prvi put, otvara se sama kad pozivima ili porukama nešto treba.
  Na početnom ekranu, red iznad razgovora kaže da li je telefon spreman za primanje i kad je Erevos zatvoren: kad
  nedostaje nešto što pozivima i porukama treba, kaže šta, a **Popravi** otvara **Dozvole**; uz **Samo dok je Erevos na
  ekranu** kaže to, a dodir otvara tu postavku.
  U web-aplikaciji prikazuje ono što
  preglednik dozvoljava, pogledajte [Na iPhoneu](#iphone).
- **Jedan poziv istovremeno.** Poziv traje dok se krećete između ekrana prostora. Završava se kad se prostor zatvori,
  a poziv u skrivenim razgovorima kad se oni zatvore, što se tokom poziva ne dešava. Prevlačenje Erevosa iz nedavnih
  aplikacija također završava poziv.
- Pozivi ne idu preko telefona u blizini ni preko Bluetootha. Tamo **Walkie-talkie** pod **+** pretvara razgovor u
  walkie-talkie, a iznad polja se prikazuje **Walkie-talkie je uključen**: držite walkie-talkie na kraju trake dok
  govorite, pustite, i pušta se na telefonu te osobe čim stigne, ako je tamo otvoren razgovor s vama; ako nije, čeka
  kao glasovna poruka. To je manja glasovna poruka (oko 3 KB u sekundi), pa ide svuda kuda ide i poruka, uključujući i
  Bluetooth.

**Zašto:** ključevi koji otvaraju poruke prostora nalaze se u memoriji samo dok je on otvoren, a inače su zapečaćeni
iza njegove lozinke. Zato se nakon ponovnog pokretanja telefona ništa ne može pročitati i ništa ne zvoni dok jednom ne
otvorite Erevos i prostor; a skriveni razgovori, čiji je ključ u memoriji samo dok su otvoreni, osim ako ga
**Primanje dok su zatvoreni** ne čuva uz prostor, inače samo javljaju da je stigla poruka, ili zvone bez imena, ako im
to dozvolite.

> Postavke servera, vaš red, vaši kontakti i njihova imena, ključevi vaših razgovora i poruke čuvaju se u ovom
> prostoru, zapečaćeni. Historija nema ograničenja: čuva se u zapečaćenim stranicama iste veličine, pomiješanim sa
> stranicama ostalih prostora i skrivenih razgovora, pa se vidi samo koliko sve one zajedno zauzimaju, a ne čije su.
> Ostalo se čuva u istoj veličini za svaki prostor i skrivene razgovore, korištene ili ne; ono što je veće ide u
> stranice poput stranica historije, među njih. Obrisane poruke mogu neko vrijeme ostati u memoriji telefona,
> zapečaćene kao i ostalo, dok se preko njih nešto ne upiše. Poruke poslane ili primljene u blizini čuvaju se na isti
> način.

**Sa slušalica, sata ili iz auta** (Android): uključi to u **Postavke** → **Pozivi**, i njihovo dugme se javlja, prekida i
utišava poziv u Erevosu. Telefon tada zna da je poziv u Erevosu u toku, nikad s kim. Na početku isključeno, i nikad za skrivene razgovore.

**U malom prozoru** (Android): izađi iz Erevosa tokom videopoziva, i slika se nastavlja u uglu. Nikad za skrivene
razgovore. **Zamuti oko mene** (Android), u videopozivu, zamućuje ono što je iza tebe na samom telefonu, prije nego što ga slika
napusti. U grupnom pozivu, **Podigni ruku** kaže drugima da želiš govoriti. Ekran poziva kaže kojim putem poziv ide: direktno
između telefona, ili preko servera za pozive, koji ga ne može čuti.

### Zašto Erevos traži dozvole (Android) {#permissions}

**Postavke** → **Općenito** → **Dozvole** navodi sve što Android dopušta Erevosu, s onim čemu služi i dugmetom koje
otvara Androidovo vlastito pitanje ili postavku. Ono što trebaju pozivi i poruke dolazi prvo; ostalo možete ostaviti
dok ne počnete koristiti ono čemu služi.

**Zašto:** Erevos sam čeka na svom serveru, bez push usluge Googlea ili proizvođača telefona između koja bi mu rekla
da je nešto stiglo, pa niko drugi ne saznaje kada vam neko piše. Android to dopušta aplikaciji s ugašenim ekranom samo
kada smije raditi u pozadini, na bateriji, i prikazivati svoje obavijesti; a pozivu trebaju mikrofon i prikaz preko
zaključanog ekrana. Bez njih pozivi i poruke stižu samo dok je Erevos prikazan.

## Grupni razgovori {#groups}

Iz menija početnog ekrana, **Nova grupa**: dajte joj ime, označite kontakte koje želite pozvati i dodirnite **Napravi
grupu**. Vi ste njen admin. Telefon svakog kontakta sam odgovara sljedeći put kad se na njemu otvori {=Erevos} i ulazi u
grupu: grupa se tada prikazuje na njegovom početnom ekranu, s napomenom ko ga je dodao. Telefon ulazi samo u grupu
čiji je admin kontakt koji ga je pozvao, a admin pušta kontakt samo kao njega samog, nikad kao nekog drugog. Grupe
idu preko servera, pa on mora biti postavljen.

**Zašto:** samo telefon admina mijenja grupu (ko je u njoj, njeno ime), pa nijedan server ne mora slagati promjene po
redu: svaki telefon ih preuzima od tog jednog. Zato član izlazi tako što zamoli admina, a samo admin dodaje i uklanja
članove.

- **Ko može biti pozvan:** kontakti koje ste prihvatili, u ovom prostoru. Članovi koji nisu kontakti jedni drugima
  ipak razgovaraju u grupi i prikazuju se po početku svog ključa.
- **Dodaj u kontakte:** na popisu članova (**⋯**), **Dodaj u kontakte** ispod člana koji nije vaš kontakt traži od
  njega, porukom koju dobija samo on, njegov link za kontakt i daje mu vaš. Na njegovom telefonu zahtjev se prikazuje
  jednom, na vrhu grupe, a on dodirne **Pošalji** ili **Ne šalji**; ako dodirne **Ne šalji**, vama se to ne javlja.
  Kad ga pošalje, jedno drugom ste kontakti, s vlastitim razgovorom, a **Ime** mu daje ime, kao i ispod svakog
  kontakta koji ga još nema. Izostanak odgovora može značiti da još nije otvorio grupu, da je rekao ne, da ima stariji
  {=Erevos} ili da vas već ima kao kontakt, što mu ništa ne prikazuje; nakon sedmice možete pitati ponovo. Kad postanete
  kontakti jedno drugom, u bilo kojoj grupi ili putem linka za kontakt, ono što je traženo u vašim drugim grupama
  nestaje, a njegov zahtjev se više ne prikazuje. Član uklonjen iz grupe više ništa ne traži. Ako dva člana pokazuju
  isti ključ, jedan od njih nije onaj za koga se predstavlja, i nijednom od njih ne ide link za kontakt niti se od
  ijednog uzima. Ne u javnim grupama. Traženje je za telefon na kojem je nalog; **Ime** radi i na povezanom uređaju. **Nije potrebno** pored **Dodaj u kontakte** prestaje da predlaže tog člana u toj grupi, samo na ovom telefonu; **Predloži ponovo** ispod toga to poništava.
- **Šifrirano s kraja na kraj za grupu:** MLS (RFC 9420). Svaka poruka šifrira se jednom za grupu, a zatim ponovo
  zapečaćuje za svakog člana, pa ono što stiže u red svakog člana ne liči ni na šta što dobijaju ostali, i nijedan
  server ne može saznati ko je u grupi. Ide direktno u red svakog člana, preko vašeg servera. Svake sedmice ključevi
  svakog telefona u grupi prave se iznova, adminovi sami, a svakog člana preko admina, pa ključevi jednom uzeti s
  telefona prestaju čitati grupu.
- **Članovi:** dodirnite ime grupe na vrhu, ili **⋯** pored njega. Admin dodaje kontakte, uklanja članove i
  preimenuje grupu. Uklonjeni član od tada ne čita ništa što se u grupi kaže, a grupa ostaje na njegovom telefonu,
  samo za čitanje, dok je ne obriše.
- **Niti:** zadržite prst na poruci i izaberite **Odgovori u niti** da joj odgovorite u niti, ili dodirnite **n odgovora
  u niti** ispod poruke da je otvorite. Nit se prikazuje sama, a ono što tamo pošaljete odgovara na nju.
- **Opis:** admin grupe ga piše u listu članova, pod **Opis**, i dodirne **Sačuvaj**. Svaki član ga čita, i oni koji se
  pridruže kasnije. Promjena od bilo koga drugog se zanemaruje.
- **Napuštanje grupe:** **Napusti grupu** to traži od admina, čiji vas telefon uklanja sljedeći put kad se na njemu
  otvori {=Erevos}. Adminovo vlastito dugme je **Zatvori grupu**: uklanja sve članove.
- **Jedan admin:** privatna grupa ima jednog admina, onoga ko ju je napravio. **Zašto:** promjene grupe moraju stizati
  jednim redoslijedom, a s MLS-om nijedan server ih ne slaže u red, pa bi dva admina mogla istovremeno promijeniti grupu
  i raspoloviti je. Erevos od prije ovoga prihvata promjene samo od onoga ko je grupu napravio.
- **Članovi na prvi pogled:** član koji vam je kontakt, i dijeli kada je zadnji put bio otvoren, pokazuje punu tačku i
  **Na mreži**, ili praznu i kada je zadnji put bio tu.
- **Ko šalje fotografije i video:** admin bira **Svi članovi** ili **Samo administrator** na listi članova. Telefoni sa
  Erevosom od prije to ne slijede: fotografije i video koje ipak pošalju ne prikazuju se drugima. **Ko dodaje članove**
  je uvijek admin, iz razloga pod **Jedan admin**.
- **Obavještenja:** **Sve**, **Samo kada me spomenu** (poruka koja vas spominje sa @) ili **Utišaj** (ništa, ni to).
  Pozivi i dalje zvone. Samo na ovom telefonu.
- **Grupni pozivi:** zelena slušalica na vrhu grupe pokreće glasovni poziv u njoj, a plava kamera pored nje
  videopoziv (i **Videopoziv** pod **⋯**). Dok jedan traje, prikazuje se samo njegovo dugme, da mu se pridružite.
  Zvoni na telefonima članova na kojima je {=Erevos} otvoren, a ko se javi, u pozivu je. Poziv koji traje prikazuje se na
  vrhu grupe, da mu se pridružite kasnije. Do osam osoba: svaki telefon se povezuje sa svakim drugim, preko servera za
  pozive, pa nijedan telefon ne vidi IP adresu drugog; bez servera za pozive, samo na istoj Wi-Fi mreži. Šifrirano s
  kraja na kraj između svaka dva telefona, a njihovi ključevi šalju se u šifriranju grupe. U videopozivu svaki telefon
  šalje svoju sliku svakom drugom, pa se slike prikazuju za najviše četiri osobe; s više njih se pauziraju, a zvuk
  ide dalje, dok se ne postavi server za veće videopozive. Poziv koji zvoni nudi **Pridruži se** i **Pridruži se s
  videom**.
- **Fotografije, datoteke i glasovne poruke:** **+** pored polja šalje fotografiju ili datoteku, kao u razgovoru s
  kontaktom, s istim **Kvalitet fotografije**; držite mikrofon dok govorite, i pustite da pošaljete. Svaka se
  šifrira vlastitim ključem i jednom stavlja na vaš server, a u grupu, u njenom šifriranju, idu samo njena lokacija i
  ključ. Telefon svakog člana preuzima je odatle preko vlastitog servera: do 32 MB sam dok je grupa otvorena, veću kad
  se dodirne. Dodirnite fotografiju da je vidite cijelu, datoteku da je sačuvate, glasovnu poruku da je pustite.
  - **Server je čuva 14 dana,** šifriranu, jer ne može znati kada su je preuzeli svi članovi.
  - **Samo preko servera,** čak i kad su članovi u blizini.
  - **Član koji uđe kasnije** ne dobija ono što je stiglo prije, kao ni kod riječi. Član čiji je {=Erevos} od prije ove
    verzije od toga ne vidi ništa.
  - **Na telefonu** se svaka čuva u svojim dijelovima, zapečaćena, kao u razgovoru s kontaktom. Brisanje grupe ovdje
    ih briše.
- **Meni poruke,** kad zadržite prst, kao u razgovoru s kontaktom: reakcije, **Odgovori**, **Proslijedi**, **Označi
  zvjezdicom**, **Prikvači**, **Kopiraj**, **Uredi** i **Obriši**. Svaki član ima jednu reakciju na poruci, a anketa
  pokazuje ko je šta izabrao. Prikvačena poruka je za sve, i svaki član je može otkvačiti dugmetom **Otkvači**.
  **Uredi** vašim riječima daje nove za svakog člana, do jednog dana nakon što su otišle, označene s **Uređeno**.
  **Obriši** pita **Ovaj telefon** ili, za vašu vlastitu poruku, **Za sve**: {=Erevos} članova je također briše, a vaša
  fotografija, datoteka ili glasovna poruka napušta vaš server odmah umjesto za 14 dana. **+** i ovdje ima
  **Naljepnica**, **Lokacija** i **Anketa**. Linkovi su podvučeni i pitaju prije otvaranja, a **Pregledi linkova**, kad
  su uključeni, idu s vašim linkovima. Na popisu članova, ili na vlastitom ekranu javne grupe, **Traži u ovom
  razgovoru** pretražuje poruke grupe, a **Izvezi razgovor** ih ispisuje, a **Mediji, linkovi i fajlovi** navodi fotografije, videe, glasovne poruke, muziku, fajlove i linkove grupe, svaku vrstu posebno, kao u razgovoru s kontaktom (vidi gore), svaki s skokom na svoju poruku; **Poruke sa zvjezdicom** i pretraga
  početnog ekrana obuhvataju i grupe. Član čiji je {=Erevos} od prije ove verzije vidi riječi, emoji naljepnice,
  koordinate lokacije i pitanje ankete, a ništa od reakcija, prikvačenih poruka, izmjena i brisanja. **Odaberi** bira
  više poruka da ih zajedno kopirate, proslijedite ili obrišete, vaša anketa ima **Završi anketu**, a **+** ima i
  **Kartica kontakta**. **Za sve** se pri brisanju nudi samo ako je sve što ste izabrali vaše.
- **Imenovanje člana:** upišite **@** u polje za poruku i članovi čija imena počinju onim što slijedi prikažu se iznad
  njega: dodirnite jednog da unesete cijelo njegovo ime. Član imenovan tako dobije obavijest o poruci čak i ako je
  utišao grupu. Računaju se samo cijela imena, pa **@Ana** ne imenuje Anu Mariju. Raniji Erevos prikazuje samo riječi i
  obavještava kako kažu postavke grupe.
- **Još ne:** poruke koje nestaju u grupama, te grupe preko telefona u blizini.

## Javne grupe {#public-groups}

Javna grupa je grupa u koju svako ko ima njen link, ili njen QR kod, može zatražiti ulazak: za klub, ulicu ili
razred, gdje vam nisu svi kontakti. Iz menija početnog ekrana, **Javne grupe**: dajte joj ime i ime pod kojim ste u
njoj, izaberite ko ulazi i dodirnite **Napravi javnu grupu**. Vi ste njen vlasnik. Njene poruke šifrirane su s kraja
na kraj pomoću MLS-a i idu svakom članu kao u svakoj grupi, a nijedan server ne saznaje ko je u njoj.

- **Link:** dodirnite ime grupe na vrhu za njen link i QR kod, i **Podijeli link**. Ko ga otvori, ili skenira kod
  kamerom telefona, bira ime koje grupa vidi i dodirne **Zatraži pridruživanje**. Link se može i zalijepiti pod
  **Pridruži se putem linka**. Svaki član ima link i može ga proslijediti dalje.
- **Opis:** vlasnik ili admin ga piše na ekranu same grupe, pod **Opis**, i dodirne **Sačuvaj**; svi u grupi ga čitaju.
- **Ulazak dok niste tu:** zahtjev čeka na vašem serveru, zapečaćen tako da ga otvara samo vaš telefon, dok se Erevos
  ne otvori na vašem telefonu: gleda svakih nekoliko sekundi dok je Erevos na ekranu, a otprilike svakog minuta u
  pozadini. Tada ih pušta, i grupa se prikazuje na njihovom telefonu.
- **Ulazak u grupu:** **Svi koji imaju link** ili **Admin odobrava ulazak**: tada onaj ko traži čeka pod **Zahtjevi
  za pridruživanje** da vi ili neki admin dodirnete **Primi** ili **Odbij**. Vaš telefon ga ipak pušta, kad to čuje.
- **Admini:** pod **Članovi** dodirnite **Moderiraj** pored člana, a zatim **Postavi za admina**. Admini isključuju
  pisanje, uklanjaju i zabranjuju pristup članovima, puštaju one koji traže i brišu poruku za sve; samo vi moderirate
  admine, a vas ne moderira niko.
  - **Isključi mikrofon:** njegov telefon ništa ne šalje u grupu, a nijedan telefon ionako ne prikazuje ono što
    njegov pošalje. **Dozvoli pisanje** to poništava.
  - **Ukloni:** od tada ne čita ništa što se u grupi kaže i može ponovo zatražiti ulazak putem linka.
  - **Zabrani pristup:** uklonjen je, a ono što njegov telefon kasnije traži odbija se. **Ukloni zabranu**, pod **Pod
    zabranom**, to poništava. Zabrana zaustavlja isti telefon, a ne nekoga ko se vrati s novim redom na serveru: protiv
    toga izaberite **Admin odobrava ulazak** ili promijenite link.
  - **Obriši za sve:** posljednje poruke navedene su na dnu; **Obriši** uklanja jednu s telefona svakog člana. Ko ju
    je već pročitao, možda je sačuvao kopiju.
- **Promijeni link:** link i QR kod koji su dosad podijeljeni odmah prestaju raditi, a svaki član dobija novi.
  Zahtjevi koji još čekaju na starom gube se.
- **Predaj grupu:** pod **Moderiraj** nekog člana. Njegov telefon je od tada vlasnik i pušta ljude, pa se link mijenja
  u link na njegovom serveru; vi ostajete admin. Ako se vaš telefon izgubi prije nego što je predate, niko više ne može
  nikoga pustiti, iako grupa ide dalje za one koji su u njoj.
- **Zatvori grupu** uklanja sve članove. **Napusti grupu** nekog člana traži od vašeg telefona da ga ukloni.
- **Grupa za jednokratnu upotrebu,** za jednu priliku: prije nego je napraviš, pod **Ističe** izaberi **Nakon jednog
  dana**, **Nakon 3 dana** ili **Nakon 7 dana**. Kad joj istekne vrijeme, {=Erevos} svakog člana je briše, svaki po satu
  svog telefona, s porukama, fotografijama i datotekama, sljedeći put kad je otvoren, i njen link prestaje raditi. Kad
  ističe određuje se kad se grupa pravi i nikad se ne mijenja. Ekran same grupe kaže kad ističe. Član sa starijim
  Erevosom je zadržava, a do tada je svako mogao sačuvati kopiju ili snimak ekrana.
- **Najviše 30 članova, ili 100 ako je pustite da raste.** Grupa koja se pravi sada je postkvantna i prima 30. Ko traži da
  uđe u punu grupu čeka, a ekran grupe vas pita šta da se uradi: **Pusti je da raste** je vodi do 100 članova, i ono što
  se piše od tada nije postkvantno; **Neka ostane postkvantna** je drži na 30, i oni koji čekaju ne ulaze. Da bi porasla
  treba joj odgovor s telefona svakog člana: do tada na ekranu piše **Grupa će uskoro porasti** i ko nedostaje, i još
  možete da se predomislite. Javna grupa napravljena ranije prima 100.
- **Svaki telefon u javnoj grupi treba ovu verziju Erevosa.** Grupe napravljene od kontakata rade kao i prije.

**Zašto:** samo telefon vlasnika mijenja grupu i pušta ljude, pa se promjene nikad ne sudaraju i nijedan server ne
mora slagati ih po redu. Zato grupa ide dalje i bez njega, ali niko novi ne ulazi: predajte je prije nego što
promijenite telefon.

### Šta javna grupa otkriva

> Svako ko ima link može čitati grupu od trenutka kad ga puste, nikad ono što je rečeno prije, a link se može
> proslijediti dalje: promijenite ga da to zaustavite.

- **Link** svakome ko ga vidi pokazuje ime grupe i adresu vašeg servera.
- **Svaki član vidi svakog člana:** izabrano ime, ključ napravljen samo za ovu grupu, adresu njegovog servera i
  identifikator pošiljaoca njegovog reda. Ključ ne govori ništa o tome ko je u svojim razgovorima, niti u kojim je
  drugim grupama. Red je onaj na kojem čitaju samo njegove javne grupe, a ne onaj iz njegovog linka za kontakt, isti u
  svakoj njegovoj javnoj grupi ({=Erevos} prije verzije 2.0.0 navodi onaj iz svog linka za kontakt).
- **Imena su izabrana, a ne dokazana:** svako se može nazvati kako god hoće. Početak ključa svakog člana prikazuje se
  pored imena, a vlasnik i admini su označeni.
- **Sve što se kaže može kopirati** svako u grupi: šifriranje s kraja na kraj drži vani servere, a ne članove.
- **Serveri** ništa ne čitaju i ne saznaju nikoga u grupi. Vaš vidi zahtjeve kako stižu na vrata grupe, koliko ih je i
  kada, ali ne i od koga. Članovi mogu puniti redove jedni drugima onim što se ne može pročitati, do onoliko koliko
  server prima.

## Kanali i zid {#channels}

**Zid**, pored stavke **Razgovori** na vrhu početnog ekrana, prikazuje dvije stvari i ništa drugo: ono što pišu kanali koje
pratiš, i ono što tvoji ljudi pišu za tebe. Odvojen je od razgovora, sam broji šta je novo, i ne pušta zvuk, osim ako to
zatražiš za neki kanal. Sa **Sve**, **Kanali** i **Moji ljudi** biraš šta vidiš.

- **Piši svojim ljudima:** dodirni **Šta ima novo?**, napiši, dodaj fotografije ako želiš, i izaberi **Ko to vidi**: svi tvoji
  kontakti, jedna od tvojih lista, ili ljudi koje izabereš. Svako to dobije kao svoju šifrovanu poruku, i ne vidi ko je to još
  dobio. Srca i odgovori stižu samo tebi. Nestaje sa svakog telefona nakon 1, 7 ili 30 dana, kako izabereš, ili nikad. Onaj
  kome izgledaš van mreže sazna da si vidio/la njegovu objavu tek kad mu pišeš.
- **Moji ljudi** sadrži tvoje liste, na primjer Porodica. One su samo na ovom telefonu, i niko ne saznaje da je na nekoj. Tu možeš
  izabrati i da ne vidiš nečije objave; o tome nema obavijesti.
- **Prati kanal:** otvori njegov link, ili skeniraj njegov QR kod. Prije nego što ga počneš pratiti, Erevos pokaže šta je. U
  privatnom kanalu drugi čitaoci te ne vide, a vlasnik vidi čitaoca bez imena, osim ako ga navedeš. **Sa zvukom**, na dnu kanala,
  javlja svaku novu objavu; bez toga kanal ostaje tih.
- **Napravi svoj:** **Kanali** → **Napravi svoj kanal**. U njemu pišeš samo ti. Izaberi ko ulazi: **Ko god ima link**, **Koga ja
  prihvatim**, ili **Svi, javno**. Novi link poništava stari, a čitaoca možeš ukloniti.
- **Privatni kanali** primaju do 100 čitalaca, i svaka objava se šifruje za svakog posebno, postkvantno kao u tvojim
  razgovorima. Server ništa ne čita i niko mu ne kaže da je to kanal, mada može pogoditi. Oni koji dođu kasnije vide
  posljednjih 10 objava, ako dopustiš.
- **Javni kanali** su na popisu na serveru, gdje ih svako nađe pod **Nađi kanale**. **Nisu šifrovani: mogu ih čitati server i svi
  drugi.** Svaka objava je potpisana, pa niko, ni server, ne može pisati u ime kanala niti promijeniti riječ. Pretraga se radi na
  tvom telefonu, i server ne saznaje šta si tražio/la. Vidiš otprilike koliko ih čita, nikad ko. Nemaju odgovora ni srca.
- **Prijavi ga**, u meniju javnog kanala, javlja onome ko vodi server, bez tvog imena. On može ukloniti kanal. Na tvom vlastitom
  serveru javni kanali su isključeni dok ih ne uključiš.

> Obrisana objava nestaje s telefona na koje je stigla čim se na njima otvori {=Erevos}, ali ko ju je pročitao mogao ju je kopirati.
> Zid je na telefonu koji drži prostor, još ne na njegovim povezanim uređajima, i nikad ne prikazuje ništa iz skrivenih razgovora.
> Obje strane trebaju ovu verziju {=Erevos}a.

## Kako Erevos bira put {#paths}

Kad pošaljete poruku, Erevos sam bira put:

1. **Telefon te osobe je u blizini** (na vrhu razgovora piše **U blizini**): poruka ide preko veze u blizini, a i
   preko servera kad on postoji.
2. **Inače, sa serverom:** ide preko servera, a kratka poruka ide i {=Erevos} telefonima povezanim u blizini, pa telefon te
   osobe može odgovoriti u blizini ako je jedan od njih. Ako server nije dostupan, važi ta kopija, a ti telefoni je
   prenose i do servera vašeg kontakta, kao u [Razgovor s telefonom u blizini](#nearby).
3. **Inače, bez servera,** ide {=Erevos} telefonima povezanim u blizini, kao u koraku 2.
4. **I preko LoRa veze,** kad je postavljen radio, a server nije mogao preuzeti tekst, kao u [Preko LoRa
   radija](#lora). Ako nema nikakvog puta, poruka čeka, označena s **Na čekanju**, i odlazi sama čim se put pojavi,
   kao u [Poslano, stiglo i pročitano](#relay); linija ispod razgovora kaže zašto.
5. [~] **I SMS-om,** na samom kraju, kad ste ga uključili za taj kontakt i ništa drugo nije prenijelo tekst, kao u
   [SMS](#sms).

Svaki put je šifriran s kraja na kraj: nijedan server ni telefon između ne može pročitati ono što šaljete.

**Putevi**, pod **Postavke** → **Server i mreže**, pokazuju svaki put na prvi pogled. Na vrhu jednom riječju kažu odlaze li vaše poruke sada: **Šalje**; **Povezivanje…**, dok se server pita prvi put ili se Tor pokreće; **Na čekanju**, kad je neki put uključen ali sada nikoga ne doseže; ili **Nema veze**, kad nijedan put nije uključen. Kad ih nešto zadržava, **Šta prvo uraditi** kaže šta, s dugmetom do mjesta gdje se to radi: postaviti server kad ništa ne prima poruke, ili provjeriti internet na telefonu kad server ne odgovara{~, ili postaviti Erevos kao SMS aplikaciju kad je SMS uključen, a Erevos nije SMS aplikacija}. Zatim pokazuju koliko vaših poruka čeka da ode, s narandžastom tačkom za svaku, te karticu za server, Nostr, telefone u blizini, LoRa{~, SMS} i Tor, svaku s time kakav je put sada i linijom ispod, punom kad radi, blijedom kad je uključen ali sada nikoga ne doseže, i isprekidanom kad je isključen. Kartica telefona u blizini imenuje vaše kontakte koji su sada u blizini{~; kartica SMS-a one za koje je spreman i one do kojih ne stiže, bez povezanog broja}. Kartica otvara postavke svog puta. Prikazuje samo otvoreni prostor, nikad skrivene razgovore ni njihove kontakte. Na početnom ekranu, red ispod gornje trake su takođe **Putevi**, čim je server postavljen: tačka za svaki put, riječ, i koliko vaših poruka čeka; dodir ih otvara. Kad server neko vrijeme nije dostupan, traka ispod tog reda to kaže: **Sada odlaze samo tekstovi**, s putevima koji ih još nose, jer fotografije, datoteke i glasovne poruke čekaju server; ili **Sada ne odlazi ništa**. Kad ponovo odgovori, **Sve ponovo odlazi** se vidi nekoliko sekundi. Dodir na traku otvara **Putevi**, a **✕** je skriva dok ne kaže nešto drugo.

| Linija ispod razgovora | Šta uraditi |
| --- | --- |
| **Poslano u blizini, šifrirano s kraja na kraj.** | Ništa: telefon te osobe je u blizini i ima poruku. |
| **Poslano preko servera, šifrirano s kraja na kraj.** | Ništa: poruka je na putu. |
| **Poslano {=Erevos} telefonima u blizini, šifrirano s kraja na kraj, jer server nije dostupan.** | Stiže samo ako je jedan od njih telefon te osobe: sačekajte **✓✓** ili provjerite server. |
| **… Ako njegov telefon nije među njima, oni poruku predaju njegovom serveru kad dođu do interneta, a isto radi i ovaj telefon.** | Ništa: stiže kad jedan od njih, ili ovaj telefon, dođe do interneta. Sačekajte **✓✓**. |
| **Poslano preko LoRa veze, šifrirano s kraja na kraj, jer server nije dostupan.** | Stiže ako {=Erevos} te osobe ima radio na istoj mesh mreži, u dometu: sačekajte **✓✓** ili provjerite server. |
[~] | **Poslano SMS-om, šifrirano s kraja na kraj, jer ništa drugo nije moglo.** | Ništa: košta SMS, a mobilni operater vidi da ste pisali na njihov broj. **✓✓** stiže čim server ili Nostr budu dostupni. |
| **Na čekanju. Server nije dostupan (ili Nema servera), a telefon te osobe nije u blizini.** | Ništa: odlazi sama čim je server ili telefon te osobe u blizini može preuzeti, a tada prikazuje **✓**. Bez servera upišite njegovu adresu, kao u [Razgovor preko servera](#relay), ili priđite telefonu te osobe. |
| **Na čekanju. Preduga je za LoRa vezu.** | Ništa: odlazi čim je server ili telefon te osobe u blizini može preuzeti. Ili je pošaljite u kraćim dijelovima. |
[~] | **Na čekanju. Preduga je za SMS.** | Ništa: ide čim je server ili njihov telefon u blizini može prenijeti. Ili je pošaljite u kraćim dijelovima. |
| **Nije poslano. Server više nema red ovog kontakta.** | Zamolite tu osobu da vam piše ili da vam da svoj novi link za kontakt. |
| **Ova verzija ne može šifrirati, pa su razgovori preko servera isključeni.** | Ponovo izgradite aplikaciju: ova verzija je starija od svog šifriranja. |

**Tvoja mreža,** na dnu stranice **Putevi**, broji šta je otišlo i stiglo svakim putem otkad je prostor otvoren: server, Tor, Nostr, telefoni u blizini i LoRa. Čuva se
samo u memoriji i ne kaže ništa o tome za koga je bilo.

## Erevos na vlastitim serverima {#own-servers}

Erevosu nisu potrebni serveri onoga ko ga pravi. LPHL-ovi su samo ono što nudi prvo: za svaku stvar ispod možete koristiti svoj, iz aplikacije, bez instaliranja ičega drugog na telefon.

- **Poruke, fotografije i datoteke:** čekaju, šifrirane s kraja na kraj, na malom serveru. Da koristite svoj, ili svoje grupe: u **Novom razgovoru**, **Nemam pozivnicu**, zatim **Imam vlastiti server**, i upišite njegovu adresu i kod koji ste dobili. Kasnije su to dvoje adresa servera i token pod **Za napredne korisnike**.
- **Pozivi:** ništa više za podesiti. Server za pozive dolazi s vašim serverom, pa s vlastitim serverom poziv također ide preko vašeg servera, gdje ne ide direktno s telefona na telefon (pogledajte [Koliko ste vidljivi?](#direct)).
- **Rezervne kopije:** pod **Rezervne kopije**, **I na server** šalje svaku kopiju, šifriranu, u folder na serveru koji izaberete, na primjer vaš Nextcloud. Pogledajte [Rezervne kopije](#backup).
- [~] **Zbirka:** u njenim postavkama, **I na WebDAV serveru** čuva njene šifrirane datoteke na serveru koji izaberete. Pogledajte [Zbirka](#collection).
- **Modeli za govor i prevođenje:** tamo gdje Erevos traži da ih preuzme, **Preuzmi s drugog servera…** prima vaš web folder s istim datotekama. Erevos provjerava svaku datoteku i odbija onu koja je izmijenjena.
- **Bez ikakvog servera:** **Počnite bez servera**, na istom ekranu. Tekstovi tada idu preko javnih Nostr servera, ili direktno između telefona koji su blizu. Pogledajte [Bez ikakvog servera](#nostr).

**Šta još stiže do LPHL-a:** samo telefon čiji je server LPHL-ov pita LPHL-ov web server, jednom dnevno, je li izašla nova verzija (pogledajte [Obavijest kad izađe nova verzija](#updates)); **Provjeri ažuriranja** pita GitHub. {~Link za kontakt za web stranicu i pozivnica SMS-om otvaraju|Link za kontakt za web stranicu otvara} stranicu na LPHL-ovom web serveru, koji ne dobija ništa od onoga što link kaže: taj dio nikad ne napušta telefon. Iste stranice na drugom serveru također se čitaju, kad ih zalijepite ili skenirate.

**Da sami postavite server:** pogledajte [Vlastiti server](#own-relay), odmah ispod.

## Vlastiti server {#own-relay}

Server koji sami pokrećete je najsigurniji, jer onaj ko vodi server vidi ko se na njega povezuje. Izvorni kôd sadrži
sve u \`deploy/relay\`.

- **Na vlastitoj mreži:** pokrenite server na računaru, otvorite port 7879 u njegovom zaštitnom zidu (firewall) i na
  svakom telefonu upišite \`ws://<njegova adresa>:7879\`. Kad završite, ponovo zatvorite port.
- **Na internetu:** server (VPS) s Debianom 12 ili Ubuntuom 22.04 ili novijim, ime domene (ili besplatno
  \`sslip.io\` ime) i otvoreni portovi 80 i 443. Jedna naredba instalira server iza Caddyja, s certifikatom od Let's
  Encrypta i nasumičnim tokenom. Svaki telefon tada koristi \`wss://<vaša domena>\` i taj token. Ista naredba postavlja
  i server za pozive, kojem trebaju otvoreni i port 3478 i UDP portovi od 50000 do 50999.

Redovi i poruke na čekanju čuvaju se na disku servera, kao i šifrirani dijelovi fotografija i datoteka dok se ne
preuzmu (ukupno najviše 1024 MB), pa ponovno pokretanje ništa ne gubi, a nijedan zahtjev se ne zapisuje.
Poruke poslane za kasnije također se tamo čuvaju do svog vremena, najviše 10.000 ili 256 MB: server vidi kada svaka
treba otići, ali ne i šta kaže.

**Zašto:** ono što server čuva ima ograničenja, pa telefoni koji ga koriste ne mogu napuniti njegov disk ni memoriju.

**Njegov vlastiti ključ:** datoteka s ključem servera (\`EREVOS_RELAY_KEY\`, koju postavlja ta jedna naredba) je ono što
on dokazuje pri svakoj vezi, pa ga telefoni prepoznaju po tom ključu, a ne po certifikatu (pogledajte [Vlastiti ključ
servera](#relay)). Čuvajte tu datoteku, i u njegovim rezervnim kopijama: s novom datotekom, svaki telefon koji je znao
stari ključ odbija server dok neko na njemu ne dodirne **Ima novi ključ**.

**Pozivnice:** server može svakom telefonu dati vlastiti token, u datoteci tokena, a zatim tim telefonima dozvoliti da
pozivaju druge, svaka pozivnica za jedan telefon (pogledajte [Pozivnice na server](#relay)). Uključite to s
\`EREVOS_RELAY_INVITES=on\` pored \`EREVOS_RELAY_TOKENS\`; server tada sam upisuje redove pozvanih telefona u tu
datoteku, s tim ko ih je pozvao i kada, a uklanjanje reda isključuje taj telefon, samo njega: telefoni koje je on pozvao
zadržavaju svoje, pa da i njih isključite, obrišite svaki njihov red (svaki kaže ko ga je pozvao). Putem pozivnica pušta
najviše 100 telefona (\`EREVOS_RELAY_MAX_INVITED\`). \`erevos-relay free-line NAME\`, pokrenuto dok je server
zaustavljen, čini red jednim od vaših: telefon koji ga je pozvao više ga ne može povući, i više se ne računa među 100.
Telefon koji dođe s tokenom servera (\`EREVOS_RELAY_TOKEN\`) jednom traži vlastiti red, koji server dodaje kao jedan od
vaših, uz napomenu da je došao s tokenom servera i kada, najviše 50 dnevno: tako možete dijeliti taj token, obrisati red
bilo kojeg pojedinačnog telefona, a zatim promijeniti token bez isključivanja ostalih. \`deploy/relay/README.md\` kaže
kako.

**Prijava:** s datotekom tokena server može dozvoliti telefonima i da se prijave preko OpenID Connect pružaoca usluge,
kao što je Authentik, za vlastiti token, a svaki nalog provjerava svakog sata, uklanjajući njegove telefone nakon 3
dana bez odgovora i još dvije neuspjele provjere svakog telefona u razmaku od sat vremena (pogledajte [Prijava na
server](#relay)). Jedan preglednik može pokrenuti 10 prijava u minuti. S \`EREVOS_RELAY_OIDC_GROUP\` mogu samo nalozi
iz te grupe.
Potrebni su klijent kod pružaoca usluge, nekoliko postavki i \`/signin/\` proslijeđen serveru kao običan HTTP:
\`deploy/relay/README.md\` kaže kako.

> Nikad ne objavljujte token tamo gdje ga drugi mogu pročitati. Onaj ko vodi server vidi IP adrese koje se povezuju,
> identifikatore redova, te kada i koliko stiže. Ne može čitati poruke, koje su šifrirane s kraja na kraj.

## Kućni server {#home-relay}

Pod **Postavke** → **Server i mreže** → **Kućni server** prostor može imati drugi server s vlastitim redom: server kod
kuće, na Raspberry Piju ili starom računaru, ili bilo koji drugi server kojem vjerujete. Nije obavezan.

- **Šta radi:** vaš link za kontakt i svaka poruka navode taj red pored vašeg servera. Dok vaš server nije dostupan,
  kontakti pišu tamo, a Erevos pri svakom pogledu preuzima ono što tamo stigne. Ono što šaljete ide preko njega kad
  vaš vlastiti server ne radi.
- **Kako ga postaviti:** pokrenite server kao u [Vlastiti server](#own-relay), upišite njegovu adresu (i token, ako ga
  ima) i izaberite **Sačuvaj**. Kontakti ga saznaju iz vaše sljedeće poruke ili iz vašeg novog linka za kontakt.
- **Šta vidi:** ono što vidi vaš server, adresu ovog telefona kad preuzima poruke (ali ne kad mu se pristupa samo preko
  Tora), te kada i koliko stiže. Skriveni razgovori ga ne koriste.
- **Samo preko Tora:** prekidač za svaki kućni server. Taj server nikad ne vidi adresu ovog telefona, bez obzira na to šta
  je za ostalo postavljeno u Toru. Bez upisanog tokena daje token za kupon: vaš server, server samog prostora, potpisuje
  kupon naslijepo, pa nijedan server ne može znati čiji je token. Kupon se uzima do sat vremena nakon što je potpisan, u nasumično vrijeme, pa se vremena koja su vidjela dva servera ne poklapaju, a token stiže od kućnog servera u roku od sat
  vremena. Token traje 90 dana, a Erevos sam uzima novi kupon nasumičnog dana između 30. i 60. dana. Ograničenje: kad na serveru ima malo telefona,
  onaj ko vodi oba mogao bi i dalje pogađati samo po vremenima. Tako dva prostora (vidi [Druga lozinka](#second)) mogu
  koristiti jedan drugome server kao kućni server, a nijedan server ih ne povezuje. Oba servera moraju imati uključene
  kupone, a treba verzija s Torom, na Androidu (vidi [Preko Tora](#tor)).
- **Automatski od vašeg servera:** prekidač, uključen dok ga ne isključite, na svakom uređaju. Kad vaš server navede
  server s kojim je uparen (to podešava onaj ko ga vodi), prostor bez kućnog servera sam uzima taj, s tokenom od
  kupona: ništa za upisivanje i ništa za raditi kad vaš server navede drugi. Pristupa mu se kao što prostor pristupa
  vašem serveru: direktno u **SPEED** i **ANONYMOUS**, a samo preko Tora u **INVISIBLE** (vidi [Koliko ste
  vidljivi](#direct)). Direktno, i taj server vidi adresu ovog uređaja, a kupon se potpisuje i uzima odmah, pa bi onaj
  ko vodi oba servera mogao znati da je to isti uređaj. Da ne bi mogao, uključite **Samo preko Tora** (Android) za taj
  server: Erevos tada napušta svoje mjesto tamo, sa svime što u njemu još čeka, i uzima novo preko Tora, što može
  potrajati do jednog dana. Ako kasnije izaberete INVISIBLE, adresa je od tada skrivena, ali mjesto ostaje isto.
  Verzija 3.0.2 (Lite 3.2.2) uključila je prekidač jednom u svakom prostoru, i tamo gdje je bio isključen; prostor
  koji ga je već koristio preko Tora ostaje tako. Kad ga isključite, pušta kućni server koji je uzeo, a uklanjanje
  kućnog servera rukom to isključuje za taj prostor; kućni server koji ste sami upisali ostaje kakav je. Skrivena
  mjesta nikad ne uzimaju takav. Ako vaši skriveni razgovori koriste taj isti server, isključite ovo ili za njih
  izaberite drugi: jedan server koji vidi oba reda mogao bi ih povezati.
- **Za skrivene razgovore:** svako skriveno mjesto može imati vlastiti kućni server, pod **Za napredne korisnike** na
  svom ekranu kad nije izabran nijedan razgovor, dok je otvoreno. Čuva se samo s tim mjestom, zapečaćen njegovim
  PIN-om, pa prostor ne zna ništa o njemu, a gleda se dok je mjesto otvoreno. Koristite drugi server, a ne server
  prostora: jedan server koji vidi oba reda povezao bi ih.

**Više od jednog:** **Dodajte još jedan kućni server** daje do još dva, svaki s vlastitim redom, na primjer jedan kod
kuće i jedan kod prijatelja. Kontakti ih probaju prikazanim redom, a Erevos preuzima ono što stigne na svaki. Vaš link
za kontakt navodi ostale samo dok ostaje dovoljno kratak za jedan QR kod; ostali stižu do kontakata s vašom sljedećom
porukom. Kontakt sa starijim Erevosom koristi samo prvi.

## VPN aplikacije {#vpn}

U **Postavke** → **Server i mreže** → **VPN aplikacije** Erevos ono što šalje šalje kroz vašeg vlastitog
pružatelja VPN-a, dok ostatak telefona nastavlja kao prije: nije potreban VPN za cijeli telefon, a onaj koji tamo
možda već imate ne zamjenjuje se. Serveri tada vide adresu VPN-a, a ne vašu. Jedna postavka za cijelu aplikaciju:
svaki prostor, i njegovi skriveni razgovori, idu istim putem. Isključen je dok ga ne postavite.

1. Dodirnite **Izaberi .conf datoteku** ili **Skeniraj QR kod**: vaš pružatelj VPN-a daje WireGuard konfiguraciju
   kao malu datoteku ili kao QR kod (Proton VPN, Mullvad i drugi; i vaš vlastiti server).
2. Ili, pod **Proxy**, upišite adresu i port SOCKS5 ili HTTPS proxyja, s imenom i lozinkom ako ih traži, i
   dodirnite **Isprobaj i sačuvaj**: proxy koji ne odgovara ne ostaje uključen. **Skeniraj QR kod** tamo to popunjava iz linka socks5://, https:// ili ss://. Na Androidu to može biti i **Shadowsocks** 2022 server, kao proxy Erevos servera: njegova adresa, port, enkripcija i ključ. Put do njega je šifrovan ključem, a sat telefona mora biti tačan unutar 30 sekundi.
3. Uključite prekidač na vrhu. Piše **Povezano** čim VPN odgovori.
4. Dodirnite **Provjeri sada** da vidite koju adresu vidi server za pozive: to kaže tek kad je pitao. U prostoru gdje je Tor uključen ne pita: tamo server ne vidi nijednu od dvije adrese.

- **Nikad bez VPN-a** je uključeno dok ga ne isključite (dok ne dodate VPN prikazuje se isključeno i ne može se mijenjati): kad VPN padne ništa ne izlazi, ono što pošaljete
  čeka na telefonu, šifrirano, i traka to kaže, uz **Poveži ponovo**. Isključeno, Erevos ide direktno dok je VPN
  pao, i serveri vide vašu internet adresu. Jednu stvar ne zadržava: uz WireGuard datoteku koja kroz VPN šalje samo neke adrese, ostale idu direktno, kako datoteka traži.
- **Rezervni proxy:** pod WireGuard možete, pored datoteke, dodati SOCKS5, HTTPS ili Shadowsocks 2022 proxy,
  upisan ili iz njegovog QR koda (**Skeniraj QR kod** na toj kartici), kakav je proxy Erevos servera. Kad WireGuard server ne
  odgovara, Erevos ide kroz taj proxy, i sam se vraća na WireGuard čim on odgovori; ekran to u međuvremenu kaže.
  Uz uključeno **Nikad bez VPN-a**, ništa ne izlazi direktno čak ni ako oba padnu.
  Kad je isključeno, ako se do Shadowsocks proxyja dođe, ali on ne odgovara, kao s pogrešnim ključem, opet ništa ne izlazi. Ne isprobava se prije nego
  što zatreba. Samo na telefonu.
- **Više od jednog:** WireGuard datoteka, proxy i DNS put ostaju sačuvani zajedno na telefonu: dodavanje jednog ne briše
  ostale. Pod **Šta Erevos koristi** dodirnite ono što želite; ostali čekaju, i ništa ne ide kroz njih. **Ukloni ovaj
  VPN** briše samo ono iz otvorene kartice.
- **DNS put,** na telefonu, za mrežu koja ne pušta van ništa osim traženja imena: pod **DNS put** upišite zonu i
  ključ koje vam daje onaj tko drži Soar server, i dodirnite **Isprobaj i sačuvaj**. Ono što Erevos šalje tada ide
  unutar DNS pitanja i odgovora, preko imenskih servera mreže na kojoj ste i javnih, do tog servera, koji ga otvara
  odande. Imenski serveri vide samo da se traži ime njegove zone; put je šifriran do servera, kojeg prepoznaje
  njegov ključ, a ono što Erevos šalje ostaje unutra šifrirano s kraja na kraj. Spor je, za poruke, ne za
  datoteke, i pozivi možda neće proći. Uz uključeno **Nikad bez VPN-a**, ništa ne ide direktno dok put ne stigne do
  svog servera. Zona i ključ Erevosovog vlastitog Soar servera već su upisani. **DNS put kad ništa ne izlazi**, nakon što ste to dozvolili, sam otvara taj put kad dvije minute ni vaš server ni Nostr nisu dostupni, a vaš
  VPN nije uključen; obavijest na početnom ekranu to kaže dok je otvoren, a zatvara se sam čim se uobičajeni put
  ponovo otvori. Nikad dok radi Tor, za prostor, razgovor ili račun, ni uz uključeno **Nikad bez VPN-a**. Nikad se ne otvara sam prije nego što to dozvolite: prvi put pita početni ekran i kaže šta to košta: mreža koja posmatra može iz tih DNS pitanja zaključiti da ovaj telefon ima Erevos. Vaš odgovor se čuva, a prekidač ga mijenja.
- **Šta ide kroz njega:** poruke, fotografije i datoteke, karte, sigurnosne kopije na server i ažuriranja.
  Obavještenja dok je Erevos zatvoren, tamo gdje ih donosi UnifiedPush aplikacija, stvar su te aplikacije: ona se
  sama povezuje na svoj server, izvan ovog VPN-a.
- **I pozivi idu kroz njega,** na telefonu: samo preko servera za pozive, do kojeg se dolazi kroz VPN, i nikad
  direktno između dva telefona, pa druga strana i server za pozive vide adresu VPN-a. Pozivu može trebati trenutak
  duže da se poveže. Ako se do servera za pozive tako ne može doći, poziv se ne uspostavlja, a onaj koji stigne
  bilježi se kao propušten, s razlogom. Na računaru nema poziva dok je VPN uključen. {+U razgovorima preko Matrixa stariji poziv ide kroz njega. Element Call ne: dok je VPN uključen, svaki put prvo
  pita da li da pozoveš ili se javiš bez VPN-a, jer tada druga osoba i server poziva vide tvoju pravu adresu; poruke
  ostaju u VPN-u. U INVISIBLE, ili s uključenim **Nikad bez VPN-a**, nema
  nijednog takvog poziva.}
- **I Tor ide kroz njega,** na telefonu: u prostoru gdje je [Tor](#tor) uključen, Tor do svoje mreže i svojih mostova dolazi kroz VPN, pa server VPN-a vidi samo da koristite Tor. Snowflake mostovi do svojih dolaze preko UDP-a, koji ovaj VPN ne prenosi, pa se ne koriste dok je uključen, a automatski mostovi probaju druge puteve. Uz uključeno **Nikad bez VPN-a** i Tor čeka dok je VPN pao. Telefoni u blizini, vaši vlastiti uređaji na istoj Wi-Fi mreži i LoRa uopće ne koriste internet.
- **Kućni uređaji izvan VPN-a**, isključeno dok ga ne uključite, direktno dolazi do adresa vaše kućne mreže:
  servera ili diska kod kuće, do kojih VPN obično ne može doći.
- **Postkvantno:** sopstveni ključevi WireGuarda nisu: ko sada snima tunel mogao bi da ga otvori kvantnim računarom
  napravljenim kasnije, do onoga što Erevos šalje unutra, što je posebno šifrovano, postkvantno u četovima i malim
  grupama. Datoteka sa **PresharedKey** umešava i taj ključ. Sa datotekom provajdera **Mullvad** {=Erevos} sam
  dogovara postkvantni ključ sa njegovim serverom pre nego što bilo šta drugo prođe; ako server ne odgovori za nekoliko
  sekundi, tunel radi bez njega. Ekran VPN-a kaže šta imate, sa svakim provajderom, a početna kaže jednom za svaku
  datoteku kad se VPN povezao bez postkvantnog ključa.
- **Na računaru** aplikacija prima SOCKS5 ili HTTPS proxy, još ne WireGuard datoteku, i tamo ništa nikad ne
  zaobilazi proxy koji ne odgovara. **U pregledniku** Erevos ne može sebi postaviti VPN: koristite proširenje za
  preglednik svog pružatelja VPN-a, koje radi isto samo za preglednik.

**Zašto:** VPN za cijeli telefon kroz sebe šalje svaku aplikaciju, a Android dopušta samo jedan u isto vrijeme. Ovaj
je samo za Erevos, pa radi pored bilo kojeg drugog, ili bez ijednog. Datoteka sadrži vaš ključ: Erevos je čuva
šifriranu, samo na ovom uređaju, i nijedna sigurnosna kopija je ne nosi.

## Preko Tora {#tor}

Pod **Postavke** → **Server i mreže** → **Tor**, **Što ide preko Tora** određuje koji zahtjevi ovog prostora prema
njegovim serverima idu preko mreže Tor. Svaki prostor ima vlastiti izbor:

| Izbor | Šta ide preko Tora |
| --- | --- |
| **Ništa** | Ako to ne promijenite. Server i Nostr serveri vide IP adresu vašeg telefona za sve. |
| **Poruke** | Ono što pišete i ono što vašim kontaktima nešto javlja, na primjer da je poruka pročitana. Slike, datoteke i glasovne poruke idu direktno, što je brže: za njih server vidi IP adresu vašeg telefona. |
| **Sve** | I datoteke. Ništa ne ide na server bez Tora. |

**Zašto:** novi prostor počinje s **Ništa**, jer Tor usporava poruke; prostor napravljen prije zadržava svoj izbor. S
**Poruke**, ono što pišete skriva Tor i nikad ne čeka na njega, dok slike, datoteke i glasovne poruke, koje su velike,
idu direktno, pa time i brže.

- **Uključivanje Tora:** s **Ništa** na **Poruke** ili **Sve**, Erevos prvo pita **Uključiti Tor?** i kaže da će poruke
  biti sporije; **Otkaži** zadržava **Ništa**.

- **Jedan razgovor samo preko Tora:** u Erevos razgovoru, **Detalji** → **Preko Tora** šalje poruke i datoteke tog
  razgovora samo preko Tora, vlastitim Tor krugovima, bez obzira na izbor ovog prostora; isključeno je dok ga ne
  uključite. Server tada za taj razgovor ne vidi IP adresu vašeg telefona, i nijedan Tor izlaz ga ne nosi zajedno s
  drugim razgovorom. Sporije je, a ono što ide čeka dok se Tor pokreće. Pozivi ne idu preko Tora. Skriveni razgovori
  ga također imaju, svaki u svojim **Detaljima**.
  Isto je na vašim povezanim uređajima: uključeno ili isključeno na jednom, uključeno je ili isključeno na svima. Na
  uređaju bez Tora, kao što je web aplikacija, taj razgovor ne šalje ništa dok je uključeno.
  Vrijedi i za Nostr tekstove tog razgovora te njegove fotografije i datoteke na Nostr serverima datoteka, čak i kad
  je izbor ovog prostora **Ništa**: Tor se za njih pokreće i ništa ne ide direktno. Dok vaš kontakt prvi put ne napiše
  u vlastiti red razgovora, njegove prve poruke dolaze u red prostora, koji se čita onako kako prostor kaže. Vidi [Ko
  vidi vašu IP adresu](#ip).

- **Šta skriva:** server više ne vidi IP adresu vašeg telefona, samo izlaz iz Tora (ili ništa, za server s
  \`.onion\` adresom). Vaša telefonska kompanija ili Wi-Fi mreža vide samo da koristite Tor, ali ne i koji server.
- **Šta košta:** ono što ide preko Tora sporije stiže i odlazi, a prvo pokretanje Tora traje neko vrijeme. Ekran
  pokazuje dokle je Tor stigao. Da bi štedio bateriju, Erevos šalje smanjeno popunjavanje koje je Tor napravio za
  telefone: popuna koju Tor šalje da sakrije kada razgovarate ide svakih 9 do 14 sekundi, a ne svakih nekoliko, i
  nikakva ne stiže na telefon.
- **Šta ne pokriva:** pozive, čiji zvuk i slika idu direktno između telefona ili preko servera za pozive; telefone u
  blizini{~ i SMS}, koji ne koriste internet.
- **Samo na Androidu:** {=Erevos} na računaru i web-aplikacija još nemaju Tor, pa tamo sve ide direktno.

> S **Poruke**, poruka nikad ne čeka na Tor: poruka koju Tor nije mogao odnijeti do servera odmah ide direktno, kao i
> poruke dok se Tor pokreće, ili minut nakon što nije mogao doći do servera; zatim se Tor ponovo pokušava. S **Sve**,
> ništa ne ide na server bez Tora:
> kad Tor ne može doći do servera, poruka čeka i ponovo se pokušava; Erevos se nikad sam ne vraća na vašu vlastitu
> vezu.

### Mostovi

Tamo gdje je sam Tor blokiran, **Mostovi** na istom ekranu omogućavaju Toru da umjesto toga do svoje mreže dođe preko
mostova. Postavljeno je na **Bez mostova** dok ne izaberete drukčije, svaki prostor ima vlastiti izbor, a važi samo
dok nešto ide preko Tora.

| Izbor | Šta je to |
| --- | --- |
| **Automatski** | Erevos redom pokušava načine dok se Tor ne poveže: direktno, obfs4 mostove, Snowflake, zatim vaše redove, ako ih imate. Pamti 30 dana onaj koji je radio na Wi-Fi mreži i na mobilnim podacima, i njega prvo pokušava; na drugoj mreži traži ponovo. Sa uključenim **Moja mreža je pod nadzorom** nikad ne pokušava direktno, pa mreža vidi samo most. |
| **obfs4** | Obfs4 mostovi s kojima dolazi Tor Browser. Onome ko prati mrežu Tor izgleda kao nasumični bajtovi. Cenzor koji ih zna može ih blokirati. |
| **Pahulja** (Snowflake) | Preko preglednika volontera, preko WebRTC-a, onako kako ide videopoziv. Da ga pronađe, Erevos pita Snowflakeov posrednik (broker) preko CDN-a, iza imena druge stranice, a STUN serveri kažu telefonu njegovu vlastitu adresu: vide tu adresu, nikad vaše poruke. Sporije, i teško ga je blokirati. |
| **Vlastiti** | Redovi mostova s bridges.torproject.org, s bridges@torproject.org putem e-maila ili od @GetBridgesBot na Telegramu, zalijepljeni jedan po redu; zatim dodirnite **Koristi ove mostove**. Rade obfs4, Snowflake, WebTunnel, meek i obični mostovi. |

- **Samo preko njih:** s mostovima Tor nikad ne ide direktno do svojih relaya. Kad nijedan most ne odgovara, s **Sve**
  poruke čekaju, kao kad Tor ne može doći do servera; s **Poruke** idu na server bez Tora dok neki most ne odgovori.
  Redovi koji nisu mostovi ne prihvataju se, i Tor ostaje isključen.
- **Provjeri moju vezu**, ispod, kaže da li se Tor povezuje, i kojim načinom, nikad adresu telefona. Sa
  **Automatski**, traži ponovo od početka.
- **Njihova promjena** dok Tor radi zatvara njegove veze i ponovo ih pravi na novi način.
- **Samo na Androidu:** aplikacija sadrži lyrebird, Torov vlastiti program za obfs4, Snowflake, WebTunnel i meek.
  Računar i web-aplikacija još nemaju Tor, pa nemaju ni mostove.

## Preko Nostra {#nostr}

Pod **Postavke** → **Server i mreže** → **Nostr**, **Tekstovi preko Nostra** je **Uključeno** dok to ne promijenite.
Tada ono što pišete kontaktu čiji {=Erevos} također čita na Nostru ide prvo preko vaših servera: vašeg servera, pa kućnih
servera kontakta, pa vašeg kućnog servera; a preko javnih Nostr servera tek kad ga nijedan nije preuzeo. Svaki prostor ima
vlastiti izbor i vlastite Nostr servere.

- **Kako je zapečaćeno:** šifrirano s kraja na kraj kao i uvijek, zatim zapečaćeno još jednom za ključ koji je vaš
  kontakt dao samo ovom razgovoru, i potpisano ključem napravljenim samo za taj jedan tekst (NIP-59 gift wrap). Nostr
  serveri vide da je neko pisao ključu koji ne imenuje nikoga, kada i koliko veliko; ne vide ko je pisao, ni kome. Vaš
  server ne vidi ono što je išlo tim putem.
- **Šta Nostr serveri mogu saznati:** vaš telefon traži od svakog od njih sve svoje ključeve odjednom:
  server može saznati da se ti ključevi čitaju zajedno. Preko Tora nikad odakle: do svakog servera dolazi se vlastitim Tor
  krugovima, pa nijedan izlaz iz Tora ne prenosi ono što ide do dva servera, i nijedan ne može saznati da je to od
  jednog telefona. S **Ništa** ide izravno, pa vide IP adresu vašeg telefona, ali i dalje ne ko je kome pisao. Neki serveri odbijaju neke izlaze iz Tora, a neki izlazi ne mogu doći do nekog servera: nakon takvog
  neuspjeha sljedeći pokušaj ide preko drugog izlaza.
- **Kako ide:** s **Ništa**, tekstovi idu izravno do Nostr servera. S **Poruke**, preko Tora kad je Tor spreman, a preko
  vašeg servera dok se Tor pokreće. Sa **Sve**, samo preko Tora. Kad se put promijeni, Nostr veze se zatvore i ponovo
  otvore novim putem.
- **Nostr preko Tora:** na ekranu **Nostr**, **Nostr preko Tora** je **Isključeno** dok ga ne uključite.
  **Uključeno**, Erevos dolazi do Nostr servera i Nostr servera datoteka samo preko Tora i pokreće Tor za to, čak i kad
  je Tor prostora na **Ništa**; tekst koji ide tamo čeka dok se Tor pokreće. Dodaje samo Tor: kad je Tor za prostor
  uključen, Nostr ide preko Tora šta god ovo kaže, a razgovor s **Preko Tora** ide preko Tora šta god ovo kaže. Vidi
  [Ko vidi vašu IP adresu](#ip).
- **Serveri:** relay.damus.io, nos.lol i relay.primal.net, ako ih ne promijenite; možete dodati vlastite, najviše pet.
  Vašim kontaktima se javljaju serveri na kojima čitate, i oni vam tamo pišu; dovoljan je jedan koji preuzme tekst.
- **Šta ostaje na vašem serveru:** pozivi, reakcije i oznake da je poruka stigla ili pročitana; i ono što pišete kontaktima čiji {=Erevos} ne čita na Nostru. Slike, datoteke i glasovne poruke idu preko vašeg servera kad je jedan između vas; bez servera između vas idu i preko Nostra (pogledajte Bez ikakvog servera), a tako i ono što uspostavlja poziv, sa **SPEED**.
- **Kojim je putem išla:** zadržite prst na poruci: njen meni kaže **Poslano preko Nostra** ili **Stiglo preko Nostra**
  kad ju je preuzeo neki Nostr server. Od sada kaže i **Poslano preko servera**, **Stiglo preko servera**, **Poslano na
  njihov obližnji telefon**, **Stiglo s obližnjeg telefona** ili **Poslano preko LoRa**; starija poruka ne kaže ništa. I
  napomena ispod poruka kaže **Poslano preko Nostra**. Dva telefona jedan pored drugog prvo predaju jedan drugom
  tekstove u blizini, zatim preko servera; Nostr nosi tekst samo kad ga serveri nisu preuzeli.
- **Što su serveri zadnje učinili:** ekran **Nostr** za svaki server pokazuje je li preuzeo posljednji tekst koji je dobio
  i koliko sekundi nakon toga, ili zašto nije, te čita li vaš telefon na njemu. Čuva se samo na ovom telefonu, dok se
  Erevos ne zatvori. Tekst nikad ne čeka Nostr servere dok ga vaši serveri preuzimaju.
- **Na računaru, u web-aplikaciji i na Sailfish OS-u:** tamo nema Tora, pa Erevos do Nostr servera dolazi izravno,
  kao i do vašeg servera, i oni vide IP adresu tog uređaja; tamo čita dok je Erevos otvoren. Sa **Sve** za prostor, ili
  s uključenim **Nostr preko Tora**, kako ga može donijeti rezervna kopija s telefona, ne dolazi ni do jednog tamo, i
  ekran **Nostr** to kaže.

**Zašto:** Nostr serveri su javni, pa Erevos do njih, kad je Tor uključen za prostor, dolazi preko Tora, i oni nikad ne
saznaju gdje je vaš telefon; s **Ništa** dolazi do njih izravno. Tamo idu samo tekstovi, kao rezerva vaših servera:
tekst koji je otišao tamo ide ponovno preko vašeg servera, ako ne stigne, dok oznake da je poruka stigla ili pročitana ne
bi imale nikakvu, a poruci poslanoj za kasnije potreban je vaš server da je čuva do njenog vremena. Bez servera između
vas, tamo idu i slike, datoteke i glasovne poruke (pogledajte Bez ikakvog servera).

> Tekst koji je išao preko Nostra ide ponovno preko vašeg servera ako telefon vašeg kontakta u roku od pet minuta ne
> javi da je stigao, a kontakt ga vidi jednom. Kad ga ne preuzmu ni vaši serveri ni neki Nostr server, čeka i ide ponovno,
> kao svaka poruka.

- **Skriveni razgovori:** i oni čitaju na Nostru, dok su otvoreni, a i zatvoreni dok je za njih uključeno **Primanje
  dok su zatvoreni** i dok je prostor otvoren (pogledajte [Skriveni razgovori](#hidden)). Zatvoreni i dalje
  prikazuju „New message“: sa svakim tekstom preko Nostra vaš kontakt vašem serveru šalje i zvono, poruku koja ništa
  ne kaže, koju vaš server broji kao jednu, kao i prije. Bez servera, njihov link za kontakt i QR kod kažu gdje čitaju
  na Nostru, s ključem samo tog mjesta, a tekstovi, reakcije i oznake da je poruka stigla idu tamo, kao s telefona
  bez servera.

### Bez ikakvog servera {#nostr-only}

Telefon bez servera, bez pozivnice i bez LPHL naloga ipak može početi: njegov link za kontakt i QR kod kažu gdje čita na
Nostru, i to je dovoljno za razgovor.

- **Da počnete:** u ekranu **Dodaj kontakt**, pod **Za napredne korisnike**, dodirnite **Počnite bez servera**, zatim
  **Prikaži moj QR kod** ili **Podijeli moj link za kontakt**, i dajte ga nekome ko koristi {=Erevos}. Onaj ko ga doda
  piše vam preko Nostra i prikazuje se kao zahtjev za razgovor, koji prihvatate. I vi možete dodati njegov link ili QR
  kod, na isti način.
- **Šta ide:** tekstovi, naljepnice, reakcije, izmjene i oznake da je poruka stigla ili pročitana, sve preko Nostra; i fotografije, datoteke i glasovne poruke. Glasovna poruka ide u wrapovima kao tekst. Fotografija do 3 MB ide u komadima od 32 KB, po jedan wrap, poslanim prije poruke koja je nudi; drugi telefon ih čuva, šifrirane s ostatkom prostora ili skrivenih razgovora za koje su stigli, dok ne stignu svi, najviše četiri dana. Veća fotografija, video ili bilo koja druga datoteka, do 20 MB, ide kao jedan blob, šifriran na telefonu, na Blossom poslužitelj datoteka (blossom.primal.net, blossom.band ili nostr.download), preko Tora kako kaže izbor Tora za prostor (izravno s **Ništa**): poslužitelj čuva samo ono što ne može pročitati. Za grupe je potreban server, ili drugi telefon u blizini. Pozivi se uspostavljaju preko Nostra i idu direktno s telefona na telefon sa **SPEED** (pogledajte [Koliko ste vidljivi?](#direct)); sa **ANONYMOUS** potreban im je server ili drugi telefon u blizini, a sa **INVISIBLE** ih nema. Skriveni razgovori i tako rade, samo preko Nostra, ali poziv tamo traži server ili drugi telefon u blizini (pogledajte [Skriveni razgovori](#hidden)).
- **Kad ne stigne:** Nostr serveri čuvaju tekst dva dana. Dok telefon vašeg kontakta ne javi da je stigao, Erevos mu ga
  ponovo daje jednom dnevno, dvije sedmice.
- **Server sam od sebe:** kad vaš kontakt ima server koji mu dozvoljava da poziva, njegov {=Erevos} sam šalje vašem pozivnicu
  za njega, jednom, u razgovoru, bilo da ste se prvi put sreli preko Nostra ili u blizini, preko Bluetootha, Wi-Fi mreže
  ili QR koda. Vaš telefon je sam prihvata (sa **ANONYMOUS** ili **INVISIBLE** prvo pita, jer njegov server tada vidi
  vašu internet adresu), i od tada rade i grupe, a pozivi se uspostavljaju iz bilo koje mreže, sa svima. Računa se kao
  jedna od njegovih pozivnica, a kad ste unutra, njegov razgovor s vama to kaže, s **Povuci** ispod te linije. Neko čiji
  zahtjev za razgovor niste prihvatili ne bira server za vas: njegova pozivnica čeka dok ga ne prihvatite, najviše
  sedmicu.
- **Stariji {=Erevos}** ne čita Nostr dio linka: dopire do vas samo u blizini, dok ne budete imali server.

**Zašto:** Nostr je samo način ulaska. Nikome ne treba pozivnica da počne, a kad jedno od vas ima server, on prenosi
ono što je preveliko za Nostr.

## Koliko ste vidljivi? {#direct}

**Koliko ste vidljivi?** stoji na vrhu **Postavki**, ispod pretrage: tri izbora o tome ko vidi internet adresu (IP
adresu) vašeg telefona, koja otprilike pokazuje gdje je telefon, i na kojoj mreži. Svaki prostor ima svoj, a prostor je
na **SPEED** dok ne izaberete drugi, osim ako je u njemu uključen Tor. **Šta se mijenja**, ispod njih, otvara njihov
ekran, koji kaže ono što kaže ovaj odjeljak. Poruke su šifrirane s kraja na kraj u sva tri.

- **SPEED:** serveri i vaši kontakti vide vašu adresu. Erevos ne pita prije onoga što slijedi: radi to odmah. Pozivi i
  video pozivi s kontaktom idu direktno s telefona na telefon gdje mogu, najbrže moguće, a preko servera za pozive gdje
  ne mogu; kad između vas dvoje nema servera, poziv se uspostavlja preko Nostra. Grupni pozivi ne idu direktno preko
  interneta: idu preko servera za pozive, ili između telefona na istoj Wi-Fi mreži.
- **ANONYMOUS:** vidi je samo server, i vaš [kućni server](#home-relay) ako ga prostor ima, nikad vaši kontakti. Prije
  svakog od slučajeva koji slijede Erevos jednom kaže ko bi vidio adresu, a vi birate hoćete li nastaviti (pogledajte
  [Ko vidi vašu IP adresu](#ip)). Pozivi idu samo preko servera za pozive, koji skriva adresu svakog telefona od
  drugog, ili između dva telefona na istoj Wi-Fi mreži. Poziv od kontakta bez servera između vas dvoje ne zvoni:
  razgovor ga prikazuje kao propušten, i kaže da **SPEED** propušta takve pozive. Tor samo za poruke, ili Nostr preko
  Tora, izabrani na svojim ekranima, drže prostor na ANONYMOUS.
- **INVISIBLE:** niko je ne vidi. Sve iz prostora ide preko Tora, i datoteke i Nostr: serveri vide adresu Tora, nikad
  vašu, a vaši kontakti ne vide nikakvu. Poruke i datoteke idu i stižu sporije, a prvo pokretanje Tora traje neko
  vrijeme. Nema glasovnih ni video poziva, jer pozivi ne idu preko Tora: ako pokušate jedan, Erevos kaže zašto, poziv
  kontakta ne zvoni (razgovor ga prikazuje kao propušten, u INVISIBLE), a poziv koji je u toku se završava kad se
  izabere INVISIBLE. **Sve**, na ekranu Tora (**Postavke** → **Server i mreže** → **Tor**), takođe je INVISIBLE.

**Ko vidi vašu internet adresu sa SPEED:**

- Serveri koji nose ono što šaljete i vaše pozive: vaš, vašeg kontakta i onaj na koji vas kontakt pozove.
- Telefon vašeg kontakta, u pozivu ili kad poruka ili datoteka ide direktno, i pomoćni serveri, koji svakom telefonu kažu njegovu vlastitu adresu.
- Server koji je vaš kontakt izabrao za datoteku.
- Javni Nostr serveri, kad se dva telefona upare kodom od 8 cifara.
- [~] Radio stanica ili TV kanal iz Zbirke, dok se pušta.
- [~] Stranica s koje dolazi popis spam brojeva, u **Telefonu**.

Nijedan od njih ne vidi šta pišete ili govorite: to ostaje šifrirano s kraja na kraj.

**Šta ne mijenja nijedan od njih:**

- Razgovori postavljeni na **Preko Tora** nikad se ne spajaju direktno, a i dalje pitaju. Skriveni razgovori takođe
  zovu i javljaju **piše…** direktno, kao ovi; njihova ostala upozorenja i dalje pitaju.
- Erevos i dalje pita prije nego otvori web link ili pokaže pregled linka, i prije nego donese poruke telefona pored
  ovog sa servera koji ovaj telefon ne koristi.
- Tor isključen na svom ekranu ostavlja prostor na **ANONYMOUS**: ništa se ne spaja direktno dok ponovo ne izaberete
  **SPEED**, što isključuje Tor, i Nostr preko Tora, u tom prostoru.

**Dobro je znati:**

- **I poruke idu direktno** (Android): dok je razgovor na ekranu, oboje imate otvoren {=Erevos} i na **SPEED** ste,
  ono što pišete, glasovne poruke, reakcije, izmjene, brisanja i ✓✓ idu direktno s vašeg telefona na telefon vašeg
  kontakta, i u skrivenim razgovorima. Server tada ne vidi ništa od toga, osim šifrovanih kopija za povezane uređaje
  koje neko od vas ima, a telefon vašeg kontakta vidi vašu adresu. Njihov telefon kaže kad je svaku sačuvao; ako 3
  sekunde ne kaže ništa, ista poruka sama ide preko servera, i prikazuje se jednom. Držite poruku da vidite kojim je
  putem otišla. Preko servera idu kao i uvijek kad je {=Erevos} tamo zatvoren ili u pozadini, kad je neko od vas
  isključio **Posljednji put viđen**, u grupama, u razgovorima **Preko Tora**, s računara, uz **ANONYMOUS** ili
  **INVISIBLE**, i uz uključen VPN aplikacije.
- **I fotografije i datoteke idu direktno** (Android): idu direktno s vašeg telefona na telefon vašeg
  kontakta, dok oboje imate otvoren {=Erevos} i na **SPEED** ste. Ono što je manje od 1 MB ide kao
  poruke, dok je razgovor na ekranu. To je najbrži put, naročito na istom Wi-Fi-ju. Datoteka
  tada ne ide ni preko jednog servera, osim šifrirane kopije za povezane uređaje koje neko od vas ima, a telefon vašeg
  kontakta vidi vašu adresu. Gdje to ne može, ili ako se prekine, ide preko servera, a drugi telefon preuzima samo ono
  što nedostaje. Za datoteku veću od 32 MB prvo se pita. Grupe, fotografije za jedno gledanje, razgovori postavljeni
  na **Preko Tora**, računari i ono što šaljete sa **ANONYMOUS** ili **INVISIBLE** uvijek idu preko servera.{+ To važi samo za vlastite razgovore aplikacije
  Erevos: datoteka u razgovoru druge mreže ide preko servera te mreže.}
- **Poziv ne ide uvijek direktno:** neke mreže, naročito mobilne, ne puštaju ništa izvana. Tada ide preko servera za
  pozive, preko kojeg se poziv uspostavlja iz bilo koje mreže. Kada nijedno od vas nema server za pozive, ekran poziva
  kaže **Poziv se nije uspostavio direktno**, a razgovor zadržava taj red.
- **Stariji {=Erevos}** zvoni za takav poziv, a zatim se ne može povezati.
- **Bez servera** Erevos čuje takav poziv samo dok čita na Nostru: na Androidu, ako se pusti da spava radi štednje
  baterije, može ga propustiti; na računaru, u web-aplikaciji i na Sailfish OS-u tamo čita samo dok je otvoren.
- **Pomoćni serveri, za napredne korisnike:** za poziv direktno s telefona na telefon, svaki telefon pita pomoćni server
  koja je njegova vlastita internet adresa. Pomoćni server vidi tu adresu, jednom po pozivu, i ništa od samog poziva.
  Ako ne izaberete drugačije, Erevos prvo pita onaj pored vašeg servera i onaj pored LPHL-ovog servera, a dva javna,
  Cloudflareov i Nextcloudov, samo kad nijedan od njih ne odgovori. Na njihovom ekranu, sa **SPEED**, **Moji serveri**
  primaju do tri vaša, a **Nijedan** ne pita nijednog: direktan poziv se tada uspostavlja samo tamo gdje se dva telefona
  sama nađu, kao na istoj Wi-Fi mreži. **Provjeri sada** ih pita kao što to čini poziv, pa i oni tada vide vašu adresu.

## Ko vidi vašu IP adresu {#ip}

Internet adresa vašeg telefona, njegova IP adresa, otprilike pokazuje gdje ste i kojeg provajdera koristite. Ne
pokazuje šta pišete. Ko se spoji na vaš telefon, vidi je, osim ako veza ne ide preko Tora.

- **Vaš server i serveri vaših kontakata:** vide je. Da je sakrijete, izaberite **INVISIBLE** na vrhu **Postavki**,
  uključite Tor za poruke prostora (**Postavke** → **Server i mreže** → **Tor**) ili **Preko Tora** u **Detaljima**
  jednog razgovora. Pogledajte [Koliko ste vidljivi?](#direct) i [Preko Tora](#tor).

- **Javni Nostr serveri i Nostr serveri datoteka:** vide je, osim ako veza ne ide preko Tora. Uključite **Nostr preko
  Tora** pod **Postavke** → **Server i mreže** → **Nostr**, ili **Preko Tora** za jedan razgovor. Na
  računaru, u web-aplikaciji i na Sailfish OS-u nema Tora: tamo je krije od njih samo **Tekstovi preko Nostra** na
  **Isključeno**. Vidi [Preko Nostra](#nostr).
- **Kod od 8 cifara**, pod **Uz mene je**, **Daleko je** i **Imam njegov kod**: dva telefona se sreću na tim istim javnim Nostr
  serverima, pa bez Nostra preko Tora oni vide adresu, ali ne i kod ni linkove za kontakt. Erevos to kaže prije prvog
  puta.

- **Pozivi:** nikad ne idu preko Tora, pa ih **INVISIBLE** nema. Server za pozive, vaš ili vašeg kontakta, vidi adresu,
  ali ne i ono što se govori. Poziv između obližnjih telefona na istoj mreži ostaje na toj mreži. Sa **SPEED** poziv ide
  direktno s telefona na telefon gdje može, a preko servera za pozive gdje ne može: telefon vašeg kontakta vidi adresu u
  oba slučaja, a tako i pomoćni serveri koji svakom telefonu kažu njegovu.

- **Datoteka na serveru koji je odabrao vaš kontakt:** server vidi adresu kad vaš telefon preuzima datoteku. Tor je
  sakriva.

- **Web linkovi koje otvarate:** sajt je vidi, kao i svaka web-stranica. Da je sakrijete, otvarajte linkove u Tor
  Browseru. Pregled linka također se preuzima s njegovog sajta, pa sajt vidi adresu na isti način.
  S uključenim **Preko Tora** za preglede linkova, ne vidi.

- **Server kontakta:** dok vaš prostor nema vlastiti server, ili samo posuđeno mjesto na jednom, kontakt vam može dati
  mjesto na svom, i ono stiže s njegovom porukom. Njegov server tada vidi adresu, pa Erevos pita prije nego ga prihvati,
  osim ako je prostor na **SPEED**, ili na **INVISIBLE**, koji sve šalje preko Tora. Ako se ne prihvati, pozivnica se
  odbacuje.

- **Grupe:** poruka u Erevos grupi ide preko servera, koji vidi adresu. Tor za prostor je sakriva; grupa nema vlastiti
  prekidač.

- **Rezervne kopije, {~server Zbirke, liste radija i TV-a, |}pregledi linkova i ažuriranja:** svako ima svoj prekidač
  **Preko Tora**, na svom ekranu, isključen dok ga ne uključite. Vidi [Rezervne kopije](#backup),
  {~[Zbirka](#collection), |}[Razgovor preko servera](#relay) i [Ažuriranja](#updates).

- [~] **Radio stanice i TV kanali:** svaki vidi adresu dok se pušta. **Puštaj preko Tora**, u postavkama Zbirke na
  Androidu, isključeno dok ga ne uključite, pušta ih samo preko Tora. Vidi [Zbirka](#collection).

Sa **ANONYMOUS** ili **INVISIBLE** Erevos upozorava jednom prije svakog od ovih slučajeva, s naslovom **Vaša IP adresa
može biti vidljiva**, dugmetom **Vodič** koje otvara ovaj odjeljak i, gdje može, dugmetom koje to popravlja, poput
**Preko Tora za ovaj razgovor**. **Nastavi** ide dalje. Za ono što šaljete, kaže se jednom za cijelu mrežu, ne u svakom
razgovoru: poslije toga razgovor ili grupa bez Tora pokazuje samo diskretan red iznad mjesta gdje pišete, **Bez Tora:
serveri vide tvoju internet adresu.**, s **Preko Tora za ovaj razgovor** i **Vodič** pored njega.

Nakon vodiča isto pitanje se vraća, a ono što ste slali, poput glasovne poruke ili datoteke, čeka na njega. Poziv
koji ovdje zvoni to kaže ispod poziva, a javljanje ide dalje. Skriveni razgovori čuvaju ono što je rečeno kod sebe,
odvojeno od prostora.

Sa **SPEED**, što je zadano, ne pita prije ovih slučajeva: idu odmah, i ne prikazuje se nikakav
diskretan red. I dalje pita prije nego otvori web link ili pokaže pregled linka{+, prije onoga što ide na Matrix, XMPP
ili druge Nostr aplikacije}, i prije nego donese poruke telefona pored ovog sa servera koji ovaj telefon ne koristi; a
skriveni razgovori, i razgovori postavljeni na **Preko Tora**, i dalje pitaju. Pogledajte [Koliko ste vidljivi?](#direct).

Obližnji telefoni{~, LoRa i SMS| i LoRa} ne koriste internet, pa ne pokazuju nikakvu IP adresu.

## Matrix {#matrix}

U **Postavke** → **Server i mreže** → **Matrix**, prostor se može prijaviti na Matrix račun, za razgovor s ljudima koji
koriste Element ili drugu Matrix aplikaciju. Erevos sam razgovara s Matrix serverom, kao Element: nikakav most nije
između.

- **Prijava:** vaš Matrix ID, kao @ime:matrix.org, i njegova lozinka. Erevos postaje novi uređaj računa, nazvan
  Erevos. Prijava i ključevi uređaja čuvaju se šifrovani u ovom prostoru, i nalaze se u rezervnim kopijama: nakon
  vraćanja prostor se ponovo prijavljuje, kao novi uređaj. Njegovi skriveni razgovori mogu imati vlastiti Matrix račun,
  pogledajte [Skriveni razgovori](#hidden).
- **Jedinstvena prijava:** na Androidu, kad vaš Matrix server prijavljuje ljude negdje drugdje (kao što matrix.org
  traži za nove račune), **Prijava jedinstvenom prijavom (SSO)** otvara preglednik na toj stranici, a on se vraća u
  Erevos kad se tamo prijavite; server s više pružatelja pušta vas da odaberete jednog. Preglednik ne ide preko Tora,
  pa ta stranica vidi vašu adresu. Budući da nema lozinke za dati, Erevos pravi ključeve unakrsnog potpisivanja računa
  samo kad ih server primi bez ponovnog pitanja; inače provjerite ovaj uređaj emojijima ili QR kodom s drugog svog
  uređaja, ili unesite sigurnosni ključ.
- **Razgovori:** **Novi razgovor** počinje šifrovani razgovor s Matrix ID-om. Pozivi se prikazuju prvi, s
  **Pridruži se** i **Odbij**. Napišite ime umjesto Matrix ID-a da tražite ljude u imeniku korisnika vašeg Matrix
  servera, koji tako sazna koga ste tražili; **Pokreni** počinje razgovor s onim koga dodirnete.
- **Grupe:** **Nova grupa**, na Matrix ekranu, pravi šifrovanu grupu od imena i Matrix ID-ova koje napišete, svaki
  pozvan da uđe, kako je pravi Element; svi u njoj vide ko su ostali. **Pridruži se grupi** ulazi u grupu po njenoj adresi,
  kao #name:matrix.org. Javna grupa možda nije šifrovana, i tada to kaže njen ekran. U grupi, **Pozovi** poziva nekog
  drugog, ako vam grupa to dozvoljava.
  Kad u grupi otkucate **@**, nude se njeni članovi; poruka imenuje one napisane cijele, i njihove aplikacije im to
  jave.
- **Članovi:** u grupi **Članovi** navode njene ljude i pokazuju ko je **vlasnik**, **admin** ili **moderator**, kako
  kažu njihovi nivoi ovlaštenja. Gdje vaš nivo dopušta, preimenujete grupu, postavite njenu **Temu**, **Postavi za
  admina** ili **Ukloni kao admina**, **Ukloni** nekoga (poruke grupe mu više ne stižu) ili ga **Zabrani** (ne može se
  ponovo pridružiti dok ga admin ne pusti).
- **Šifrovanje:** poruke su šifrovane s kraja na kraj Matrixovim vlastitim šifrovanjem (Olm i Megolm, kroz
  vodozemac). Razgovor koji nije šifrovan to kaže. U šifrovanoj sobi, poruka koja je stigla bez šifrovanja označena je **Nije šifrovano**, a izmjena koja je stigla bez šifrovanja ne mijenja ništa što je stiglo šifrovano.
- **Nije anonimno:** Matrix server vidi vaš račun, ko s kim razgovara i kada, i, bez Tora, odakle. U razgovoru s
  ljudima na drugim serverima, vide to i ti serveri.
- **Preko Tora:** na Androidu, Matrix slijedi izbor ovog prostora pod **Postavke** → **Server i mreže** → **Tor**. S
  **Poruke** sve, i fotografije, ide preko Tora čim je Tor spreman, a direktno dok se Tor pokreće ili kad ne uspije;
  sa **Sve** samo preko Tora; s **Ništa** direktno. Matrix ekran kaže kojim putem ide sada.
- **Poruke od prije:** poruka poslana prije nego što se Erevos prijavio, ili ona čiji ključ još nije stigao, prikazuje
  se zaključana. Prikazuje se mirno, s isprekidanom ivicom, kao **Ova poruka se ovdje nije otvorila**, i otvara se sama čim ključ stigne; **Zašto?** kaže više. **Zatraži ponovo** traži ključ od vaših drugih uređaja i uređaja pošiljaoca; prihvata se samo odgovor uređaja pošiljaoca ili vašeg uređaja koji ste provjerili.
- **Fotografije i datoteke:** **Fotografija** i **Datoteka** ih šalju, do 50 MB, šifrovane na telefonu prije nego što
  odu na Matrix server, koji tako čuva samo ono što ne može pročitati. Primljena fotografija preuzima se tek kad
  dodirnete **Prikaži fotografiju**; **Sačuvaj** čuva bilo koju datoteku na telefonu.
  Dodirnite prikazanu fotografiju da je vidite preko cijelog ekrana, kao u razgovoru s kontaktom: dva prsta ili
  dvostruki dodir je uvećavaju, okreće se s telefonom, a **Sačuvaj** je čuva (pogledajte Fotografije i datoteke, pod
  [Razgovor preko servera](#relay)).
- **Naljepnice:** naljepnica koju pošalju Element, FluffyChat ili Element X prikazuje se u razgovoru; **Prikaži
  naljepnicu** je preuzima preko vašeg Matrix servera. **Naljepnica** šalje vaše naljepnice napravljene od fotografija
  (**Moje**) kao slike, šifrirane gdje je i razgovor. Tu su i ugrađeni kompleti: svaka naljepnica ide kao njena slika,
  napravljena na vašem uređaju, s riječima za aplikacije koje prikazuju samo njih.
- **Reakcije, odgovori, izmjene i brisanje:** zadržite prst na poruci da otvorite njen meni: izaberite reakciju na vrhu,
  **Odgovori** da joj odgovorite, **Kopiraj** za njene riječi, a na svojoj poruci **Uredi** ili **Obriši**. Odgovor
  iznad svojih riječi prikazuje poruku na koju odgovara, a dodir na to vodi do poruke. Reakcije se vide ispod poruke;
  dodirnite jednu da reagirate isto, ili svoju da je povučete. Nisu šifrovane, kako ih šalje Element, ni u šifrovanom
  razgovoru: Matrix server vidi koja je poruka dobila koju reakciju i od koga. Samo vi možete mijenjati svoje poruke, a
  izmijenjena piše **Uređeno**. **Obriši** povlači vašu poruku za sve u razgovoru, kad potvrdite; ne može se poništiti,
  a razgovor zadržava red koji kaže da je obrisana.
- **Više poruka:** **Odaberi**, u meniju poruke, bira je, a dodir dodaje druge; zatim **Kopiraj**, **Proslijedi** ili
  **Obriši**. **Obriši** ih povlači za sve u razgovoru, nakon što potvrdite: vaše i, gdje vaš nivo dopušta, tuđe. Ne
  može se poništiti.
- **Ovaj telefon ili svi:** **Obriši**, za jednu poruku ili više, prvo pita: **Ovaj telefon** ih briše samo ovdje, i
  ostaju skrivene ako ponovo stignu; **Za sve** ih povlači kako je gore rečeno, a nudi se samo kad se svaka može
  povući.
- **Piše:** ko sada piše u razgovoru, kako kaže Matrix server, vidi se ispod s **piše…**. Erevos to kaže za vas samo
  ako uključite **Reci kad pišem** na ekranu Matrix; isprva je isključeno, jer ide preko Matrix servera nešifrirano,
  pa server saznaje svaki put kad pišete.
- **Na mreži:** u razgovoru s jednom osobom ispod njenog imena piše **Na mreži**, **Odsutan** ili **Ne ometaj**, s
  riječima koje je postavila, ili kad je posljednji put bila na mreži, kako kaže njen Matrix server, a njena slika na
  popisu razgovora ima zelenu tačku dok je na mreži. Neki serveri to ne kažu. Erevos to kaže za vas samo ako uključite
  **Reci kad sam na mreži** na ekranu Matrix; isprva je isključeno, jer ide preko Matrix servera nešifrirano.
- **Oznake:** vaše poruke prikazuju **✓** kad ih je preuzeo Matrix server, a **✓✓✓** kad su ih pročitali svi ostali
  članovi razgovora, kako to Matrix aplikacija svakog od njih javlja njegovom serveru (potvrde o čitanju). Matrix nema
  oznaku za poruku koja je stigla na telefon, pa nema ni **✓✓**. Zadržite prst na svojoj poruci i izaberite **Ko je
  pročitao** da vidite ko ju je pročitao i kada, i ko nije (prvih 100). Matrix aplikacija može biti podešena da ne
  šalje potvrde o čitanju: njen član se tada prikazuje kao da nije pročitao.
- **Profilne slike:** Matrix soba, ili osoba u razgovoru s jednom osobom, prikazuje svoju sliku na popisu razgovora, a
  tako i XMPP kontakt. **Odaberi fotografiju**, na ekranu Matrix, postavlja vašu za vaše kontakte; **Ukloni** je
  uklanja. Slike nisu šifrirane ni u jednoj Matrix ili XMPP aplikaciji: server ih vidi, a vaši kontakti vide vašu.
- **Ranije poruke:** razgovor s više historije na Matrix serveru gore prikazuje **Učitaj ranije poruke**; svaki dodir
  donosi još, a razgovor ostaje tamo gdje ste čitali. Poruka čiji ključ još nije stigao prikazuje se zaključana.
- **Glasovne poruke:** zadržite prst na mikrofonu ispod polja za poruku da snimate, i pustite da pošaljete; prevucite
  ulijevo prije nego što pustite da odbacite snimak. Minut je najviše, a pritisak kraći od sekunde ne šalje ništa. S
  TalkBackom ga dodirnite jednom da počnete, a ponovo da pošaljete. U šifrovanom razgovoru šifruje se kao fotografija, a
  Element i druge Matrix aplikacije puštaju je kao glasovnu poruku. Onu koja stigne pušta **Pusti**, a preuzima se tek
  kad je pustite. Njen talasni oblik ide s njom, kako ga Element crta, a ona koja stigne s talasnim oblikom prikazuje ga
  ispod **Pusti**, obojen dok se pušta.
- **Provjera emojijima:** u razgovoru s jednom osobom, **Provjera emojijima** vama oboma pokazuje sedam slika; ako su
  iste, istim redom, dodirnite **Podudaraju se** na oba telefona. Tada niko ne može neprimjetno biti u sredini, a
  razgovor piše **Provjereno emojijima**. **Provjerite ovaj uređaj drugim svojim**, na Matrix ekranu, radi isto s
  vašim Elementom, da vjeruje uređaju Erevosa. Element može pokrenuti i jedno i drugo.
- **Provjera QR kodom:** kad su obje strane prihvatile provjeru, a obje aplikacije to mogu, kartica pokazuje kod i
  **Fotografiši njihov kod**. Neka druga aplikacija fotografiše kod koji se vidi ovdje (u Elementu: **Skeniraj**), pa
  odgovorite **Da, kaže** kad kaže da je provjera uspjela; ili fotografišite kod koji pokazuje njihova aplikacija.
  **Uporedi emoji umjesto toga** ide drugim putem. Kod sadrži ključeve dva računa (ili uređaja) i jednokratnu tajnu,
  pa kod nekoga između ne odgovara. Ništa se ne smatra pouzdanim dok obje strane ne kažu da su gotove.
- **Sigurnosni ključ:** pod **Sigurnosni ključ** na Matrix ekranu upišite sigurnosni ključ (ili frazu) koji je
  napravio Element: ranije poruke se otvaraju iz rezervne kopije ključeva računa, novi ključevi idu u nju, a vaši
  drugi uređaji vjeruju ovom. Račun bez njega ovdje može **Napravite sigurnosni ključ**; zapišite ga, jer ga Erevos
  ne čuva.
- **Pozivi:** dvije pločice na vrhu razgovora zovu glasom ili videom, preko Element Calla, aplikacije za pozive
  Elementa i Elementa X, koju Erevos nosi u sebi i prikazuje preko aplikacije, u svom prozoru: na Androidu, u
  web-aplikaciji i na računaru (Windows, macOS i Linux). Strelica nazad u njemu, ili tipka Esc, smanjuje prozor u ugao
  preko Erevosa, pa možete dalje koristiti Erevos tokom poziva; dodir na mali prozor vraća ga na punu veličinu. Dok
  poziv nije počeo, dugme **Zatvori** ispod njega ga prekida, za slučaj da nikad ne počne. Pozivi vama ovdje zvone kao
  Erevosovi vlastiti, dok je ovaj prostor otvoren: **Javi se** otvara Element Call u pozivu, **Odbij** to javlja onome
  ko zove. Zvuk i slika su šifrovani s kraja na kraj, ključevima koje imaju samo oni u pozivu, i idu preko medijskog
  servera (LiveKit) koji navodi vaš Matrix server, a on vidi adresu ovog uređaja; Matrix server bez njega ne može
  zvati. Ono što Element Call kaže Matrix serveru ide preko Erevosa, i preko Tora kao ostatak Matrixa, ali sam poziv
  nikad ne ide preko Tora. Element Call ne dopire ni do jednog trackera. Stariji Matrix pozivi udvoje, kakve pravi FluffyChat, ovdje takođe zvone (vidi **Stariji poziv**). Dok je Matrix poziv u toku ili zvoni, drugi poziv, Erevosov vlastiti ili na XMPP-u, ne
  zvoni i prikazuje se kao propušten, i obrnuto. Na Androidu, Nazad ili napuštanje Erevosa smanjuje prozor poziva
  iznad drugih aplikacija (slika u slici). Sailfish OS nema Matrix pozive.
- **U web-aplikaciji i na računaru:** preglednik ili računar jednom pita za kameru i mikrofon; na računaru samo prozor
  poziva može koristiti kameru. Kuda ide zvuk i koji se mikrofon koristi, odlučuje računar ili preglednik. U
  web-aplikaciji Element Call dolazi s druge, vlastite adrese, erevos-call.lphl.nekten.eu, a na računaru iz odvojenog
  dijela aplikacije, pa ne može pročitati ništa od Erevosa: ni njegove ključeve, ni njegove razgovore.
  Web-aplikacija provjerava datoteke Element Calla prema istom potpisanom izdanju kao i sama aplikacija prije nego ga
  pokrene, pa prvi poziv u web-aplikaciji traje malo duže, dok preuzima i provjerava Element Call.
  **Zašto:** kod Element Calla ne piše Erevos, pa radi odvojeno od Erevosa, gdje nikad ne može doći blizu njegovih
  ključeva i razgovora.
- **Obavijesti:** poruka koja stigne prikazuje obavijest i broji se u broju na ikoni Erevosa, kao u Erevosovim vlastitim
  razgovorima, dok je ovaj prostor otvoren; na računaru, dok Erevos radi. Na Androidu, **Obavijesti** na dnu razgovora
  ga utišavaju ili mu daju vlastiti zvuk; utišani razgovor se ne broji. **Izgled razgovora** pored njih daje razgovoru
  vlastiti izgled.
- **Opcije razgovora:** dugme s klizačima pored mjesta gdje pišete, ili **⋯** gore, otvara ih sve u jednoj urednoj
  listi, uvijek pri ruci koliko god razgovor bio dug: **Obavijesti**, **Izgled razgovora**, PIN, snimke ekrana i
  poruke koje nestaju pod **Ovaj razgovor**, pa pretraga, mediji, dan i izvoz pod **Pronađi**.
- **Dok je ovaj prostor zatvoren:** na Androidu, **Javi da je stigla poruka** pod **Dok je ovaj prostor zatvoren** na
  ekranu Matrixa pušta ovaj prostor da kaže „Nova poruka“ kad nešto stigne na Matrixu dok je otvoren drugi prostor,
  kao što to rade njegovi razgovori s **I dok je otvoren drugi prostor** pod **Postavke** → **Obavijesti** → **U
  pozadini**, što je također potrebno. Nikad ne kaže šta, od koga ni u kojem razgovoru, a poziv tada ne zvoni: samo
  ključ prostora otvara ono što je stiglo. Za to Matrix server javlja vlastitom serveru ovog prostora svaku poruku, bez ijedne
  njene riječi, pa Matrix server saznaje adresu tog servera, a taj server kad stižu poruke. Isključeno dok ga ne uključite;
  treba server ažuriran za to, do kojeg Matrix server može doći.
- **Niti:** zadržite poruku i izaberite **Odgovori u niti** da odgovorite u niti. Nit se otvara na zasebnom ekranu, a
  poruka s odgovorima kaže koliko ih ima; dodirnite je da otvorite nit. Aplikacije bez niti prikazuju odgovore kao
  obične odgovore.
- **Ankete:** **Anketa**, pod **+**, postavlja pitanje s više opcija. Dodirnite opciju u oblačiću da je izaberete, a
  ponovo da je povučete; svi vide ko je šta izabrao. Ko je napravio anketu može je zadržati i izabrati **Završi
  anketu**: poslije toga nijedan glas ne važi.
- **Lokacije:** **Lokacija** šalje gdje ste, jednom, kao Element; ide šifrovana kao razgovor i prikazuje se s **Otvori
  u kartama** na Androidu.
- **Pregledi linkova:** kad su **Pregledi linkova** uključeni, kao za razgovore s kontaktima, prvi link u poruci ide s
  pregledom koji je napravio vaš telefon, u šifrovanom razgovoru takođe šifrovan. Preko Tora samo s uključenim **Preko Tora** u **Pregledima linkova**, i nikad na skrivenom mjestu.
- **Prikvačivanje i proslijeđivanje:** **Prikvači**, u meniju poruke, prikvači je na vrh sobe za sve, ako soba
  dozvoljava; traka iznad razgovora prikazuje posljednju prikvačenu poruku, dodir ide do nje a zatim prikazuje
  sljedeću. **Otkvači** je skida. **Proslijedi** šalje kopiju u drugi razgovor ovog računa; kopija s originalom ne
  dijeli ništa. Razgovor koji nije šifrovan to kaže pored imena, jer njegov server čita kopiju poslanu tamo.
- **Pronalaženje grupa:** **Pronađi grupu**, na Matrix ekranu, pretražuje javne sobe vašeg Matrix servera, ili drugog
  koji upišete, a on tada saznaje šta tražite. **Prostori** navode sobe u prostorima u kojima ste, da im se
  pridružite. **Pretraži poruke** traži samo među porukama sačuvanim na ovom telefonu i nikoga ne pita.
- **Omiljeni:** zadržite razgovor na listi za **Učini omiljenim** (ide prvi), **Nizak prioritet** (ide posljednji) i
  **Napusti i zaboravi**, što i Matrix server natjera da ga zaboravi, pa ga vaše druge Matrix aplikacije više ne
  prikazuju. Čuvaju se u vašem računu, pa vaše druge Matrix aplikacije sortiraju isto.
- **Novi račun:** na ekranu prijave, **Napravi novi račun** pravi ga na Matrix serveru koji to dozvoljava, iz servera,
  imena i lozinke. Ako server traži, Erevos traži da prihvatite njegove uslove, da date token za registraciju ili da
  uradite korak na stranici samog servera, poput captche, koja se otvara u pregledniku, ne preko Tora. Server koji
  traži e-mail adresu pravi račune samo na svojoj web stranici; napravite ga tamo, pa se prijavite ovdje.
- **Uređaji:** **Uređaji**, na Matrix ekranu, navode uređaje računa s vremenom kad je svaki posljednji put viđen.
  **Preimenuj** daje jednom novo ime. **Odjavi ostale uređaje** ih skida s računa: gube ključeve i više ne mogu čitati
  ono što stiže. Matrix server prvo traži vašu lozinku.
- **Stariji pozivi:** u razgovoru s jednom osobom pločice za poziv pitaju **Element Call** ili **Stariji poziv**.
  Stariji poziv radi s FluffyChatom, Nhekom i Elementom na računaru, i zvoni ovdje kad zovu. Njegovi signali idu kao
  razgovor, šifrovani u šifrovanom razgovoru, preko vašeg servera kad ga prostor ima, inače preko servera za pozive
  vašeg Matrix servera; sam poziv je šifrovan (DTLS-SRTP).

**Zašto:** Erevosovi vlastiti razgovori skrivaju ko s kim razgovara; Matrix server to ne može. Zato su Matrix
razgovori odvojeni i označeni, za ljude do kojih biste inače došli samo preko Matrixa.

- **Šta poruka nosi:** oznake za izgled riječi, kao podebljano i skrivene riječi, prikazuju se kao u Erevos razgovoru
  (pogledajte [Razgovor preko servera](#relay)) i idu s porukom, pa ih i Element prikazuje. Od onoga što šalje druga
  aplikacija prikazuju se samo podebljano, kurziv, precrtano, kod i skrivene riječi: ništa se u tome ne pokreće,
  nijedna slika se ne preuzima, a link pokazuje kamo zaista vodi. Web adrese se mogu dodirnuti, a Erevos pita prije
  nego što otvori neku. Pored **Fotografija** i **Datoteka** su **Kamera**, **Video**, **Kartica kontakta** i
  **Kvalitet fotografije**: kartica kontakta ide kao .vcf datoteka koju otvara svaka aplikacija, a ona koja stigne
  prikazuje se kao kartica čim dodirnete **Prikaži**, s **Dodaj u kontakte**; video ide bez dijelova koji govore gdje
  je snimljen ili kojim telefonom. Poruka koju proslijedite označena je kao **Proslijeđeno** samo na vašem telefonu,
  pa drugi nikad ne saznaju odakle je došla.
- **Prikvačene, na kraju i imenovane:** prikvačivanje sobe čini je vašom omiljenom na Matrixu, pa je i vaše druge
  Matrix aplikacije prikazuju prikvačenom, a sobe niskog prioriteta dolaze na kraj. Na popisu početnog ekrana vaša
  posljednja poruka pokazuje ✓✓✓ čim je svi u sobi pročitaju. **Imenujte ih ovdje** (osoba) ili **Imenujte ga ovdje**
  (grupa), na dnu razgovora, daje sobi vaše ime, samo na ovom telefonu; nikome se ne javlja.
- **Nacrti:** ono što upišete, a ne pošaljete, ostaje kao nacrt razgovora, šifrovano samo na ovom telefonu. Vraća se
  kad ponovo otvorite razgovor, i nakon što se Erevos zatvorio, a popis početnog ekrana ga pokazuje u redu razgovora
  kao **Nacrt**. Matrix nit nema svoj nacrt.
- **Pošalji kasnije:** zadržite **Pošalji**, ili, kad je poruka napisana, dodirnite **+**, a zatim **Pošalji
  kasnije**, i izaberite vrijeme (**Za 1 sat**, **Večeras u 20:00**, **Sutra u 09:00** ili bilo koji dan i vrijeme) i
  dodirnite **Pošalji kasnije**. Poruka čeka na ovom telefonu, šifrovana, isprekidano nakon poruka razgovora s njenim
  vremenom, i odlazi s ovog telefona u to vrijeme dok je Erevos otključan, na Androidu i u pozadini; inače čim se
  ponovo otključa. Samo tekst. Dodirnite je da je pošaljete odmah ili obrišete. U skrivenim razgovorima odlazi samo
  dok su otvoreni, osim ako primaju i zatvoreni. Poruka koju je vratila vraćena sigurnosna kopija, a čije je vrijeme
  bilo prije vraćanja, ne odlazi sama: telefon s kojeg je kopija došla možda ju je već poslao.
- **Pošalji ponovo:** vaša poruka koja pokazuje **Nije poslano** ima u svom meniju **Pošalji ponovo** i **Obriši**.
- **Podsjeti me:** meni poruke ima **Podsjeti me**. Izaberite vrijeme: poruka, s imenom svog razgovora, ide u
  **Razgovor sa sobom** i tada vas podsjeti. Potrebno je da je **Erevos** uključen u [Moduli](#modules).
- **Poruke koje nestaju:** **Poruke koje nestaju**, u **Opcije razgovora**, postavlja vrijeme za nove poruke, poslane
  ili primljene: 5 minuta, 1 sat, 1 dan ili 1 sedmicu nakon što je svaka poslana. Tada odlaze s ovog telefona, a vaše
  se povlače i za sve u razgovoru (njihove aplikacije ih prikazuju kao obrisane), ili čim Erevos ponovo radi. Ono što
  su drugi poslali ostaje kod njih. **Poruka koja nestaje**, pod **+**, to radi samo za sljedeću poruku. Poruke koje
  su već u razgovoru ostaju.
- **Blokiranje:** **Blokiraj**, u razgovoru s jednom osobom, dodaje je na popis ignorisanih vašeg računa: ništa njeno
  ne stiže do vašeg Matrix računa, ni u jednoj od njegovih aplikacija, i ne javlja joj se. **Blokirani kontakti**, na
  Matrix ekranu, navodi ih, s **Odblokiraj**.

## XMPP {#xmpp}

U **Postavke** → **Server i mreže** → **XMPP**, prostor se može prijaviti na XMPP račun, za razgovor s ljudima koji
koriste Conversations, Monal, Gajim, Dino ili drugu XMPP aplikaciju. Erevos sam razgovara s XMPP serverom, kao te
aplikacije: nikakav most nije između.

- **Prijava:** vaša XMPP adresa, kao name@example.org, i njena lozinka. Erevos nalazi server iz adrese; **Server**
  treba samo kad ga ne nađe (ime, ime:port ili wss:// adresa). Erevos postaje novi uređaj računa. Prijava i ključevi
  uređaja čuvaju se šifrovani u ovom prostoru, i nalaze se u rezervnim kopijama: nakon vraćanja račun nastavlja kao novi
  uređaj. Njegovi skriveni razgovori mogu imati vlastiti XMPP račun, pogledajte [Skriveni razgovori](#hidden).
- **Niko između:** na Androidu, gdje server to može, prijava se veže za samu vezu kojom ide. Tako onaj ko se ubacio
  između, čak i s certifikatom koji izgleda ispravno, ne može je proslijediti kao svoju: Erevos to kaže i ne prijavljuje
  se. Kad se račun jednom tako prijavi, Erevos od njegovog servera ne prihvata ništa manje. **Ipak se prijavi**, na XMPP
  ekranu, prvo pita i služi za server za koji znate da to ne može; **Provjeri ponovo** to poništava. Ne mijenja ono što
  vidi sam server. Prvi put je manje sigurno: na starijoj vrsti veze (TLS 1.2), neko između može učiniti da izgleda kao
  da se ne može vezati, i Erevos ne može znati zašto nije vezana. Dok je povezan, XMPP ekran kaže da li je veza vezana.
  Zato se prvi put prijavite na mreži kojoj vjerujete.
- **Razgovori:** **Novi razgovor** dodaje adresu u vaše kontakte, traži od osobe da vam dopusti da vidite kada je na
  mreži, kao što rade druge XMPP aplikacije, i otvara razgovor. Ko traži da vas doda, stoji na vrhu liste i na XMPP
  ekranu, s **Prihvati** i **Odbij**. Kontakti koje račun već ima su pod **Kontakti**.
- **Šifrovanje:** poruke su šifrovane OMEMO-om, za svaki njihov uređaj i za druge uređaje vašeg računa, koji čitaju
  zajedno: s OMEMO 2 za uređaj čija aplikacija to ima, kao Kaidan, a s verzijom 0.3, koju govore Conversations, Monal,
  Gajim i Dino, za ostale. To je Erevosov vlastiti kod, nerevidiran, provjeren prema drugim OMEMO bibliotekama. Ako
  njihove aplikacije nemaju OMEMO, Erevos to kaže i piše samo kad za taj razgovor izaberete **Piši bez šifrovanja**;
  **Ponovo šifriraj** vraća nazad.
- **Njihovi ključevi:** na dnu razgovora su otisci njihovih uređaja. Uporedite ih s onim što pokazuje njihova
  aplikacija, na drugi način, a ne u razgovoru. Ključ koji se promijenio otkad je prvi put viđen to kaže. Ključ ovog
  uređaja je na XMPP ekranu, dvaput: onako kako ga pokazuju aplikacije s OMEMO 0.3 i onako kako ga pokazuje Kaidan.
  Jedan uređaj ima jedan ključ u oba, napisan na dva načina.
- **Oznake:** jedna kvačica pri slanju, dvije kad ga njihova aplikacija ima, tri kad pročitaju, kao u Erevosovim
  vlastitim razgovorima, za aplikacije koje šalju te oznake.
- **Odgovori, uredi, reaguj, obriši:** zadržite prst na poruci za njen meni: **Odgovori** odgovara na nju, **Uredi**
  mijenja riječi vaše poruke, **Obriši** povlači vašu poruku za sve u razgovoru, a emotikoni reaguju na nju; dodir na
  reakciju ispod poruke reaguje isto, ili povlači vašu. Rade s aplikacijama koje rade isto, kao što rade
  Conversations, Dino, Gajim, Monal i Kaidan; druge aplikacije prikazuju odgovor s citatom onoga na što odgovara, a
  izmjenu kao novu poruku. Riječi odgovora i izmjene šifrovane su kao razgovor, ali na koju poruku se odnosi odgovor,
  izmjena, reakcija ili brisanje, i emotikon reakcije, idu onako kako ih te aplikacije šalju, nešifrovano, pa ih XMPP
  serveri vide. U grupi se na poruku može odgovoriti, reagovati ili je obrisati kad je grupa vrati. Dodir na citat
  odgovora vodi na poruku na koju odgovara. **Proslijedi** šalje jednu ili više poruka u drugi XMPP razgovor. **Prikvači
  samo za mene** drži poruku na vrhu razgovora, samo na ovom telefonu. **Odaberi** bira više poruka za kopiranje,
  prosljeđivanje ili brisanje; **Obriši** tamo povlači samo vaše.
- **Ovaj telefon ili svi:** **Obriši**, za jednu poruku ili više, prvo pita: **Ovaj telefon** ih briše samo ovdje, i
  ostaju skrivene ako ponovo stignu; **Za sve** ih povlači kako je gore rečeno, a nudi se samo kad se svaka može
  povući.
- **Pisanje:** kad aplikacija druge osobe javi da piše, **piše…** se prikaže ispod razgovora. Erevos to javlja o vama
  samo ako uključite **Reci kad pišem** na ekranu XMPP, i samo kontaktu koji vidi vašu prisutnost, nikad u grupi;
  isprva je isključeno, jer ide preko XMPP servera nešifrirano, pa server saznaje svaki put kad pišete.
- **Na mreži:** ispod imena kontakta piše **Na mreži**, **Odsutan** ili **Ne ometaj**, s riječima koje je postavio,
  ili kad je posljednji put bio na mreži, kako kažu njegove aplikacije, a njegova slika na popisu razgovora ima zelenu
  tačku dok je na mreži; samo za kontakt koji vam dopušta da vidite njegovu prisutnost. Kao u svakoj XMPP aplikaciji,
  kontakti koji vide vašu prisutnost vide kad je Erevos povezan; ide preko XMPP servera nešifrirano.
- **Profilne slike:** Matrix soba, ili osoba u razgovoru s jednom osobom, prikazuje svoju sliku na popisu razgovora, a
  tako i XMPP kontakt. **Odaberi fotografiju**, na ekranu XMPP, postavlja vašu za vaše kontakte; **Ukloni** je
  uklanja. Slike nisu šifrirane ni u jednoj Matrix ili XMPP aplikaciji: server ih vidi, a vaši kontakti vide vašu.
- **Blokiranje:** **Blokiraj**, na dnu razgovora, sprečava da poruke, pozivi i zahtjevi te osobe stignu na vaš XMPP
  račun, u bilo kojoj njegovoj aplikaciji, kako to radi XMPP server (XEP-0191); ona za to ne saznaje. **Odblokiraj**
  je ponovo propušta. Ko je blokiran u drugoj aplikaciji računa, blokiran je i ovdje.
- **Poruke od prije:** ono što je stiglo dok je Erevos bio zatvoren preuzima se iz arhive servera pri povezivanju, ako
  je server čuva. Poruka poslana prije nego što se ovaj uređaj prijavio, ili nije bila za njega, prikazuje se
  zaključana.
- **Kad veza padne:** ako server neko vrijeme čuva sesiju, kao većina, Erevos je nastavlja čim opet ima veze, bez
  ponovnog preuzimanja svega. Poruka dobija kvačicu tek kad server kaže da je ima; ona koju nije dobio ide ponovo sama,
  i stiže jednom.
- **Fotografije i datoteke:** **Fotografija** i **Datoteka**, pod **+**, šalju jednu do 50 MB, ili manje ako vaš XMPP
  server prima manje, preko slanja datoteka servera. U šifrovanom razgovoru prvo se šifruje na ovom telefonu, ključem
  napravljenim samo za nju, a ključ ide u poruci, šifrovan OMEMO-om, pa server čuva samo ono što ne može pročitati;
  Conversations, Monal, Gajim i Dino je otvaraju. U razgovoru pisanom bez šifrovanja datoteka ide kakva jeste.
  Fotografija, zvuk ili datoteka koja stigne preuzima se tek kad dodirnete **Prikaži fotografiju**, **Pusti** ili
  **Sačuvaj**. Na Androidu, datoteke idu preko Tora kao i razgovor. Dodirnite prikazanu fotografiju da je vidite preko
  cijelog ekrana, kao u razgovoru s kontaktom: dva prsta ili dvostruki dodir je uvećavaju, okreće se s telefonom, a
  **Sačuvaj** je čuva (pogledajte Fotografije i datoteke, pod [Razgovor preko servera](#relay)).
- **Naljepnice:** **Naljepnica** šalje vaše naljepnice napravljene od fotografija (**Moje**) kao fotografije, šifrirane
  kao i razgovor; druge XMPP aplikacije ih prikazuju kao fotografije. Tu su i ugrađeni kompleti: svaka naljepnica ide
  kao njena slika, napravljena na vašem uređaju. Paket naljepnica koji pošalje druga aplikacija (XEP-0449) ne preuzima
  se: prikazuje svoje riječi.
- **Glasovne poruke:** zadržite prst na mikrofonu ispod polja za poruku da snimate, i pustite da pošaljete, kao u
  Matrix razgovoru. Ide kao zvučna datoteka, šifrovana kao razgovor, kako je šalje Conversations. Glasovna poruka iz
  Conversationsa ili druge XMPP aplikacije (datoteka .m4a ili .ogg) takođe se prikazuje kao glasovna poruka, s **Pusti**
  i svojim trajanjem.
- **Grupe:** **privatna grupa** je samo za svoje članove, i svaki vidi ko su ostali. Svaka poruka u njoj šifrovana je
  OMEMO-om za uređaje svakog člana, kao u privatnim grupama Conversationsa, pa je XMPP serveri ne mogu čitati; ono što je
  napisano prije vašeg ulaska prikazuje se zaključano. **Kanal** je svaka druga grupa: nije šifrovan, pa ga svi u njemu,
  i serveri, mogu čitati, a njegov ekran to kaže. Na XMPP ekranu **Nova grupa** pravi privatnu grupu na vašem XMPP
  serveru od imena i kontakata koje izaberete, a **Pridruži se grupi** ulazi u jednu preko njene adrese, kao
  ime@conference.example.org, s njenom lozinkom ako je traži. Ispod privatne grupe **Članovi** nabraja njene ljude s
  njihovim ključevima, za poređenje kao u razgovoru, i bilježi svakoga ko nema OMEMO ključeve i ne može čitati
  šifrovano; njen administrator može **Dodaj ljude**. Kontakt koji vas pozove u grupu prikazuje se pod **Pozivi u
  grupe**, s **Pridruži se** i **Odbij**; poziv bilo koga drugog se ne prikazuje. Vaše grupe prate ostale XMPP
  aplikacije vašeg računa preko njegovih zabilješki: grupa kojoj se tamo pridružite pridružena je i ovdje, a **Napusti
  grupu** je napušta i tamo. Kanal javlja samo za poruke koje vas spominju. U grupi se **vlasnik** i **admin** prikazuju
  pored članova koji to jesu, a **Opis** grupe prikazuje se ispod njene teme. Gdje server grupe svakoj osobi daje oznaku
  koja ostaje njena, Erevos razlikuje ljude po njoj, a ne po imenu: **Nije osoba koja je prije imala ovo ime** se
  prikazuje kad je neko drugi uzeo ime, a **Prije se zvao/la Ana** kad je osoba promijenila svoje.
- **Upravljanje grupom:** admini grupe vide **Upravljanje grupom** na njenom ekranu. Oni postavljaju **Temu**; vlasnik
  je može i **preimenovati**. U privatnoj grupi svaki član ima **Ukloni** (poruke grupe više ne idu toj osobi, a admin
  je može ponovo dodati) i **Zabrani** (ne može ući dok admin ne dopusti); vlasnik može člana **postaviti za admina**
  ili ga **ukloniti kao admina**. U kanalu **Upravljanje grupom** navodi ko je unutra, svakoga s **Ukloni**. Admini ne
  mogu ukloniti druge admine; samo vlasnik. Vlasnik postavlja i **Opis** grupe; neki serveri ga ne dopuštaju, i Erevos
  to kaže.
- **Pozivi:** dvije pločice na vrhu razgovora zovu osobu, glasom ili videom, na istom ekranu poziva kao Erevosovi
  vlastiti pozivi, a njeni pozivi ovdje zvone isto tako, dok je ovaj prostor otvoren; poziv od nekoga ko nije u vašim
  kontaktima prikazuje se samo kao propušten. Radi s aplikacijama koje zovu kao Conversations (Jingle, sa zvonjenjem
  XEP-0353). Sam poziv je šifrovan (DTLS-SRTP), ali otisak njegovog ključa ide preko XMPP servera takav kakav je, bez
  šifrovanja s kraja na kraj, pa bi se ti serveri mogli postaviti između. Ide preko servera za pozive ovog prostora kad
  postoji, inače preko TURN servera XMPP servera, i samo preko njega, pa druga osoba ne saznaje vašu adresu; bez ijednog
  od njih ide direktno, i saznaje je. Poziv nikad ne ide preko Tora: server za pozive ili TURN server vidi adresu ovog
  telefona.
  U glasovnom pozivu svako od vas može uključiti video: **Dodaj video**, na ekranu poziva, uključuje vašu kameru i prvo
  pita drugu osobu, koja bira **Ne sada** ili **Uključi video**. Video počinje samo ako ona kaže da, a ne ostavlja poziv
  kakav je bio. Radi s aplikacijama koje dodaju video pozivu kao Conversations.
- **Grupni pozivi:** u privatnoj grupi u kojoj ste, dvije pločice na vrhu pokreću glasovni poziv ili videopoziv u grupi,
  a poziv pokrenut u jednoj od vaših grupa zvoni ovdje, dok je ovaj prostor otvoren. Dok u grupi traje poziv, to kažu
  pločica na vrhu i red ispod njenog imena, a dodir na bilo koje od to dvoje pridružuje vas pozivu, dok ne ode njegova
  posljednja osoba. Radi s aplikacijom Dino, koja u grupama zove na isti način (MUJI): svaki poziv ima vlastitu sobu na
  servisu za grupe, kojoj se mogu pridružiti samo članovi grupe, a svaki telefon u pozivu povezuje se direktno sa svakim
  drugim, kao u Erevosovim vlastitim grupnim pozivima, preko servera za pozive ovog prostora ili TURN servera XMPP
  servera, najviše osam osoba. Kao u pozivu s jednom osobom, poziv je šifrovan (DTLS-SRTP), ali otisci njegovih
  ključeva, i pozivnice, idu preko XMPP servera takvi kakvi jesu, a servis za grupe vidi ko je u pozivu i kada. Vlastiti
  XMPP račun skrivenih razgovora zove u svojim grupama na isti način, dok su skriveni razgovori otvoreni; dok su
  zatvoreni, uz uključeno **Primanje dok su zatvoreni**, poziv koji stigne u jednoj od njegovih grupa prikazuje se kao
  propušten.
- **Nije anonimno:** XMPP server vidi vaš račun, vaše kontakte, ko s kim razgovara i kada, i, bez Tora, odakle. Server
  druge osobe vidi isto o svojim razgovorima s vama.
- **Preko Tora:** na Androidu, XMPP slijedi izbor ovog prostora pod **Postavke** → **Server i mreže** → **Tor**: s
  **Poruke** ide preko Tora čim je Tor spreman, a direktno dok se Tor pokreće ili kad ne uspije; sa **Sve** samo preko
  Tora; s **Ništa** direktno. XMPP ekran kaže kojim putem ide sada. Gdje Erevos ne može otvoriti vlastitu vezu (web
  aplikacija, računar), koristi WebSocket servera, direktno, a server bez njega tamo nije dostupan.
- **Obavijesti:** poruka koja stigne prikazuje obavijest i broji se u broju na ikoni Erevosa, kao u Erevosovim vlastitim
  razgovorima, dok je ovaj prostor otvoren; na računaru, dok Erevos radi. Na Androidu, **Obavijesti** na dnu razgovora
  ga utišavaju ili mu daju vlastiti zvuk; utišani razgovor se ne broji. **Izgled razgovora** pored njih daje razgovoru
  vlastiti izgled.
- **Opcije razgovora:** dugme s klizačima pored mjesta gdje pišete, ili **⋯** gore, otvara ih sve u jednoj urednoj
  listi, uvijek pri ruci koliko god razgovor bio dug: **Obavijesti**, **Izgled razgovora**, PIN, snimke ekrana i
  poruke koje nestaju pod **Ovaj razgovor**, pa pretraga, mediji, dan i izvoz pod **Pronađi**.
- **Dok je ovaj prostor zatvoren:** na Androidu, **Javi da je stigla poruka** pod **Dok je ovaj prostor zatvoren** na
  ekranu XMPP-a pušta ovaj prostor da kaže „Nova poruka“ kad nešto stigne na XMPP-u dok je otvoren drugi prostor, kao
  što to rade njegovi razgovori s **I dok je otvoren drugi prostor** pod **Postavke** → **Obavijesti** → **U
  pozadini**, što je također potrebno. Nikad ne kaže šta, od koga ni u kojem razgovoru, a poziv tada ne zvoni: samo
  ključ prostora otvara ono što je stiglo. Za to XMPP server javlja serveru ovog prostora svaku poruku dok nijedna
  aplikacija računa nije uključena, pa XMPP server saznaje ime tog servera, a taj server kad stižu poruke. Isključeno dok ga ne
  uključite; treba server ažuriran za to, do kojeg XMPP serveri mogu doći (njegov vlasnik otvara port za njih), i XMPP
  server koji šalje obavijesti neaktivnim aplikacijama, kao većina.
- **Novi račun:** na ekranu prijave, **Napravi novi račun** pravi ga na XMPP serveru koji to dozvoljava (XEP-0077), iz
  adrese i lozinke. Server koji traži captchu, ili pravi račune samo na svojoj web stranici, to kaže i daje svoju
  stranicu ako je ima; napravite račun tamo, pa se prijavite ovdje.
- **Lozinka i brisanje:** **Račun**, na XMPP ekranu, ima **Promijeni lozinku** i **Obriši račun**, što briše račun sa
  servera zauvijek, poslije dva pitanja, drugo traži adresu. Erevos zaboravlja njegove ključeve; adresa se možda neće
  moći ponovo napraviti.
- **Pronalaženje grupa:** **Pronađi grupu** ima **Grupe na vašem serveru**, one koje server dozvoljava svima da nađu,
  i **Pretraži javne grupe**, što pita search.jabber.network: on saznaje riječi koje tražite i vidi ime vašeg servera,
  a vaš server ne. Javna grupa je kanal, nije šifrovana.
- **Lokacije:** **Lokacija** šalje gdje ste kao geo: link, kao Conversations, šifrovan kao razgovor; ona koja stigne
  tako prikazuje se kao lokacija, s **Otvori u kartama** na Androidu.
- **Pregledi linkova:** u razgovoru pisanom bez šifrovanja, kad su **Pregledi linkova** uključeni, prvi link ide sa
  svojim pregledom (XEP-0511), a pregled koji stigne tako prikazuje se ispod riječi. Šifrovani razgovor ne šalje
  nijedan, jer bi serverima rekao šta je link.

**Zašto:** Erevosovi vlastiti razgovori skrivaju ko s kim razgovara; XMPP server to ne može. Zato su XMPP razgovori
odvojeni i označeni, za ljude do kojih biste inače došli samo preko XMPP-a.

- **Šta poruka nosi:** oznake za izgled riječi i web adrese koje se mogu dodirnuti, kao u razgovoru na Matrixu, s
  **Kamera**, **Video**, **Kartica kontakta** i **Kvalitet fotografije** (pogledajte [Matrix](#matrix)). U grupi, kad
  upišete @, vidite njene članove, a dodir upisuje ime tog člana u grupu, kao što to radi Conversations.
- **Vaše ime za kontakt:** **Imenujte ih ovdje**, na dnu razgovora s kontaktom, čuva vaše ime za njega u vašim
  kontaktima na vašem XMPP serveru, pa ga prikazuju i vaše druge XMPP aplikacije. Kontakt to ne saznaje. Ostavite
  prazno da se ponovo prikaže njegova adresa.
- **Nacrti:** ono što upišete, a ne pošaljete, ostaje kao nacrt razgovora, šifrovano samo na ovom telefonu. Vraća se
  kad ponovo otvorite razgovor, i nakon što se Erevos zatvorio, a popis početnog ekrana ga pokazuje u redu razgovora
  kao **Nacrt**.
- **Pošalji kasnije:** zadržite **Pošalji**, ili, kad je poruka napisana, dodirnite **+**, a zatim **Pošalji
  kasnije**, i izaberite vrijeme (**Za 1 sat**, **Večeras u 20:00**, **Sutra u 09:00** ili bilo koji dan i vrijeme) i
  dodirnite **Pošalji kasnije**. Poruka čeka na ovom telefonu, šifrovana, isprekidano nakon poruka razgovora s njenim
  vremenom, i odlazi s ovog telefona u to vrijeme dok je Erevos otključan, na Androidu i u pozadini; inače čim se
  ponovo otključa. Samo tekst. Dodirnite je da je pošaljete odmah ili obrišete. U skrivenim razgovorima odlazi samo
  dok su otvoreni, osim ako primaju i zatvoreni. Poruka koju je vratila vraćena sigurnosna kopija, a čije je vrijeme
  bilo prije vraćanja, ne odlazi sama: telefon s kojeg je kopija došla možda ju je već poslao.
- **Pošalji ponovo:** vaša poruka koja pokazuje **Nije poslano** ima u svom meniju **Pošalji ponovo** i **Obriši**.
- **Podsjeti me:** meni poruke ima **Podsjeti me**. Izaberite vrijeme: poruka, s imenom svog razgovora, ide u
  **Razgovor sa sobom** i tada vas podsjeti. Potrebno je da je **Erevos** uključen u [Moduli](#modules).
- **Poruke koje nestaju:** **Poruke koje nestaju**, u **Opcije razgovora**, briše nove poruke s ovog telefona toliko
  nakon slanja, a **Poruka koja nestaje**, pod **+**, to radi samo za sljedeću poruku. Druga strana ih zadržava: XMPP
  nema načina da ih tamo obriše. Poruke koje su već ovdje ostaju.
- **Prikazuj me kao da nisam na mreži:** na dnu razgovora s jednom osobom, **Prikazuj me kao da nisam na mreži**
  pokazuje vas toj osobi kao da niste na mreži, šta god vaš račun pokazuje svima ostalima, i ne govori joj ništa o
  tome šta čitate ili pišete, niti da su njene poruke stigle. Zajednička grupa vas i dalje pokazuje. Vrijedi samo za
  vezu ovog telefona.
- **Provjera uživo:** ispod **Njihovi ključevi**, **Provjera uživo** pokazuje kod vaše adrese i ključeva, kao što to
  radi Conversations. Tamo fotografišite njihov: svaki njihov uređaj čiji se ključ poklapa označava se kao provjeren.
  Ključ koji se razlikuje ne označava ništa i kaže to: neko je možda između, ili su promijenili aplikaciju. Ništa se
  ne šalje.
- **Blokirani kontakti:** XMPP ekran navodi koga račun blokira, s **Odblokiraj**.

## Razgovori s drugim Nostr aplikacijama {#nostr-chats}

Pod **Postavke** → **Server i mreže** → **Nostr razgovori**, prostor može imati vlastiti Nostr ključ, za razgovor u
četiri oka ili u grupama s ljudima koji koriste Damus, Amethyst, Primal, 0xchat ili drugu Nostr aplikaciju koja šalje
privatne poruke kako traži NIP-17. To nije [Preko Nostra](#nostr), koji prenosi Erevosove vlastite razgovore.

- **Ključ:** **Izradi Nostr ključ** izrađuje jedan za ovaj prostor; **Ili donesite ključ iz druge Nostr aplikacije**
  uzima nsec ključa koji već imate, i čita ono što njegovi serveri još čuvaju. Ključ i njegovi razgovori čuvaju se
  šifrirani u ovom prostoru, i nalaze se u rezervnim kopijama: nakon vraćanja ostaju onakvi kakvi su bili. Njegovi
  skriveni razgovori mogu imati vlastiti Nostr ključ, pogledajte [Skriveni razgovori](#hidden). **Prikaži tajni ključ
  (nsec)** ga prikazuje, da ga zapišete ili prenesete u drugu aplikaciju: tko ga ima čita ove razgovore i piše kao vi.
- **Vaš Nostr ključ:** dajte njegov npub ljudima koji vam trebaju pisati, s **Kopiraj** ili **Prikaži QR kod**. **Vaše
  ime**, ako ga date, javno je: druge Nostr aplikacije prikazuju ga umjesto vašeg npub-a. Tamo se mijenja samo
  ime: slika ili riječi koje je druga aplikacija vašeg ključa stavila u vaš profil ostaju.
- **Razgovori:** **Novi razgovor** uzima njihov npub (ili nprofile), s njihovog profila u njihovoj aplikaciji, ili ime
  kao ime@example.org (NIP-05). **Prikaži ljude koje pratite**, ispod toga, navodi ljude koje prati vaš Nostr ključ
  (njegov javni popis praćenih, tražen i na serverima koji prikupljaju takve popise te na serverima na kojima vaš ključ
  piše), s njihovim imenima: dodirnite jednu osobu da joj napišete. Kad nikoga ne nađe, kaže zašto, čiji je popis
  tražio i kako je svaki server odgovorio. Ništa se ne učitava dok ne dodirnete, a profilne slike se ne učitavaju.
  Razgovori su i na popisu početnog ekrana, svaki označen s **Nostr**; dugme **Nostr** prikazuje samo njih, a tamo **Dodaj kontakt** otvara ovaj ekran. **Imenujte ih ovdje** daje razgovoru ime koje vidite samo vi.
- **Grupe:** **Nova grupa** pravi jednu od dvoje ili više ljudi s kojima razgovarate, najviše dvadeset, s imenom ako
  želite. Nostr grupe nemaju administratore: grupa su ljudi koje njezine poruke navode, svaka poruka ide svakome od
  njih, šifrirana za svakoga, i nikoga se kasnije ne može dodati ni ukloniti; grupa s drugim ljudima je nova grupa.
  **Dajte ime grupi** preimenuje je za sve, s vašom sljedećom porukom. Poruka koju druga aplikacija pošalje vama i
  drugima također se prikazuje kao grupa, svaka poruka s onim tko ju je napisao.
- **Fotografije i datoteke:** **Fotografija** i **Datoteka**, pod **+**, šalju jednu do 20 MB. Šifrira se na ovom
  telefonu ključem napravljenim samo za nju (AES-GCM, kako traži NIP-17) i stavlja na Blossom poslužitelj datoteka,
  koji čuva samo ono što ne može pročitati; njezin ključ ide u poruci, šifriran kao i poruke, a slanje potpisuje ključ
  napravljen samo za to, pa poslužitelj ne saznaje čija je. Na Androidu datoteke idu preko Tora kao i ovi razgovori.
  **Poslužitelji datoteka** kažu kamo idu, na prvi koji je primi: blossom.primal.net, blossom.band i nostr.download,
  ako ih ne promijenite. Fotografija ili datoteka koja stigne dohvaća se tek kad dodirnete **Prikaži fotografiju** ili
  **Sačuvaj**, i otvara se samo ako je ona koja je poslana. Dodirnite prikazanu fotografiju da je vidite preko cijelog
  ekrana, kao u razgovoru s kontaktom: dva prsta ili dvostruki dodir je uvećavaju, okreće se s telefonom, a
  **Sačuvaj** je čuva (pogledajte Fotografije i datoteke, pod [Razgovor preko servera](#relay)).
- **Reakcije:** zadržite poruku da otvorite njen meni i reagirate s 👍, ❤️, 😂, 😮, 😢 ili 🙏, ili jednom od ostalih iza
  **+**; ispod se vide reakcije, posljednja od svake osobe, kako ih šalju druge Nostr aplikacije (NIP-25). Dodirnite
  reakciju ispod poruke da dodate istu, ili svoju da je povučete; aplikacije ostalih se mole da je uklone.
- **Odgovori:** **Odgovori**, u meniju poruke koju zadržite, odgovara na nju. Poruka se prikazuje iznad polja za poruku,
  s ✕ da je ostavite, a zatim iznad vašeg odgovora u razgovoru, gdje dodir vodi do nje. I druge Nostr aplikacije je
  prikazuju kao odgovor (NIP-17 je označava kao odgovor). I fotografija, datoteka ili glasovna poruka koju pošaljete dok
  se ona prikazuje odgovara na nju. **Kopiraj**, u istom meniju, uzima riječi poruke.
- **Glasovne poruke:** zadržite prst na mikrofonu ispod polja za poruku da snimate, i pustite da pošaljete; prevucite
  ulijevo prije nego što pustite da odbacite snimak. Minut je najviše, a pritisak kraći od sekunde ne šalje ništa. Ide
  kao datoteka: šifrovana na ovom telefonu i stavljena na poslužitelj datoteka, s trajanjem u poruci; hoće li je druga
  aplikacija puštati kao glasovnu poruku ili kao zvučnu datoteku, odlučuje ta aplikacija. Onu koja stigne s trajanjem
  pušta **Pusti**, a preuzima se tek kad je pustite.
- **Prikvači samo za mene:** drži poruku na vrhu razgovora, samo na ovom telefonu; niko drugi je ne vidi.
- **Odaberi:** bira više poruka za **Kopiraj**, za **Proslijedi** u drugi Nostr razgovor (fotografije i datoteke šalju
  se ponovo) ili za **Obriši**. Brisanje ih uklanja s ovog telefona i traži od aplikacija ostalih da obrišu i vaše:
  njihove aplikacije to mogu ali ne moraju učiniti.
- **Ovaj telefon ili svi:** **Obriši** prvo pita: **Ovaj telefon** ih briše samo ovdje, i ostaju skrivene ako ponovo
  stignu; **Za sve** takođe traži od aplikacija drugih da obrišu vaše (NIP-09), što one mogu ili ne moraju učiniti.
- **Naljepnice:** **Naljepnica** šalje vaše naljepnice napravljene od fotografija (**Moje**) kao fotografije, šifrirane:
  druge Nostr aplikacije ih prikazuju kao fotografije. Tu su i ugrađeni kompleti: svaka naljepnica ide kao njena slika,
  napravljena na vašem uređaju.
- **Šifrovanje:** svaka poruka šifrira se za drugu osobu i vi je potpisujete, a zatim je ponovo omata ključ izrađen samo
  za tu poruku, s vremenom pomaknutim unatrag do dva dana (NIP-17, s NIP-44 i NIP-59). Serveri vide kome je namijenjena,
  ne i tko ju je napisao, kada ni što piše. Kopija ide na vaše vlastite servere, da vaše druge Nostr aplikacije s ovim
  ključem čitaju zajedno. To je Erevosov vlastiti kod, bez revizije, provjeren primjerom iz samog NIP-17 i prema
  nostr-tools.
- **Gdje stižu vaše poruke:** serveri na koje druge aplikacije šalju vaše poruke: relay.damus.io, nos.lol i
  relay.primal.net ako ih ne promijenite, najviše tri. Erevos ih javlja drugim aplikacijama (popis kind 10050) kad se
  promijene i jednom tjedno. Šalje na servere koje navodi aplikacija druge osobe; aplikacija koja ne navodi nijedan još ne
  može primiti poruku, i Erevos to kaže. Ključ donesen iz druge aplikacije čita tamo gdje je ta aplikacija rekla da
  stižu vaše poruke (njen vlastiti popis kind 10050), osim ako ste ih ovdje promijenili, i taj popis ponovo javlja, pa
  obje aplikacije dobivaju iste poruke; te servere čita od njihova početka, i jednom dohvaća ono što serveri navedeni u
  starijim popisima ključa još čuvaju.
- **Stare privatne poruke:** mnoge aplikacije još šalju i čuvaju privatne poruke na stariji način (NIP-04, kind 4);
  Damus i Primal su ih godinama prikazivali. Erevos ih čita i on, stare i nove, i prikazuje ih u istim razgovorima: na
  serverima na koje stižu vaše poruke i na najviše četiri druga servera, onima koje čita druga aplikacija vašeg ključa
  (njen popis kind 10002, za ključ donesen iz druge aplikacije) te relay.damus.io, nos.lol i relay.primal.net. I te
  poruke su šifrirane, ali serveri vide tko je kome pisao i kada. Sam Erevos šalje samo na NIP-17 način.
- **Javne objave:** u razgovoru s jednom osobom, **Javne objave** prikazuju ono što ta osoba objavljuje za sve (kind 1)
  i objave drugih koje je ponovo podijelila, najnovije prvo, po trideset odjednom, a **Starije objave** donose još.
  Namijenjeno je samo čitanju: odavde se ne može odgovoriti, reagirati ni objavljivati. Traži se kad se otvori, na
  serverima koji služe za traženje i na onima na kojima, prema njenom popisu servera (NIP-65), piše, onako kako određuje
  izbor Tora za ovaj prostor, i ništa se od toga ne čuva. Slike i linkovi se ne otvaraju: prikazuju se kao adrese, koje
  se mogu kopirati. Objava s upozorenjem o sadržaju prikazuje svoje riječi nakon dodira na **Prikaži**. Račun koji
  objavljuje samo za sve, poput računa nekog projekta, ne šalje privatne poruke: njegov razgovor ostaje prazan, a
  njegove su objave ovdje.
- **Javni feed:** na početnom ekranu dugme **Javno** prikazuje jedan feed s onim što ljudi koje prati vaš Nostr ključ
  objavljuju za sve, i onim što su ponovo podijelili, te s porukama javnih Matrix soba u kojima ste (soba kojima se može
  pridružiti bilo ko), najnovije prvo, kao u Amethystu: lice onoga ko je pisao, s malim **N** ili **M**, ime, kada,
  riječi, fotografije u objavi (jedna u punoj širini, dvije do četiri u mreži) i, za prvu vezu, kartica sa slikom,
  stranicom, naslovom i jednim redom. Kod Matrixa red ispod imena kaže sobu i njen server: dodirnite ga da se soba
  otvori. Dolaze i druge kad stignete do kraja, ili s **Starije objave**; povucite popis nadolje za najnovije (u
  pregledniku **Traži ponovo**). Praćenje ljudi i dalje se radi u drugoj Nostr aplikaciji s istim ključem. Vaš popis
  praćenih, gdje oni pišu (njihovi NIP-65 popisi) i njihove objave traže se samo dok se feed vidi, na serverima za
  traženje, na onima koji skupljaju popise i na onima na koje oni pišu, kako kaže izbor Tora ovog prostora; imena samo za
  objave koje se vide. Ništa se ne čuva.
  **Fotografije**, iznad feeda, jesu izbor koji važi za privatnost. Fotografija ili kartica veze dolazi sa servera na
  koji ju je stavio onaj ko je napisao objavu, a taj server vidi adresu s koje je donesena, preko Tora adresu izlaza
  Tora, i da ju je neko otvorio. **Uvijek** ih prikazuje odmah, preko Tora kad je Tor uključen u ovom prostoru; **Samo
  preko Tora** ih prikazuje samo kad je Tor uključen, a inače na dodir; **Na dodir** ne donosi nijednu prije nego je
  dodirnete. **Pregledi linkova** uključuju ili isključuju kartice. Ništa se ne donosi dok se feed ne vidi, fotografija
  se drži samo dok se vidi njena objava, i nijedna se ne čuva; ona koja ne stigne prikazuje **Prikaži fotografiju** za
  novi pokušaj. Donose se samo adrese na internetu, nikad adresa ovog telefona ili vaše kućne mreže.
  Ispod Nostr objave: **Odgovori** piše odgovor, **Podijeli ponovo** je pokazuje vašim pratiocima (prvo pita), srce je
  označava da vam se sviđa, a strelica dijeli vezu na nju. Njene tri tačke: **Kopiraj tekst**, **Javne objave** onoga ko
  ju je pisao, **Pošaljite poruku**, i **Povuci** za vlastitu objavu. Dodirnite objavu da se otvori s brojem onih kojima
  se svidjela i koji su je ponovo podijelili, te s odgovorima na nju. **Nova objava**, olovka, piše javnu objavu, s do
  četiri fotografije. Odgovori, ponovna dijeljenja, sviđanja i objave javni su i potpisani Nostr ključem prostora: svako
  ih može pročitati, i vidi se da su vaši; fotografija koju dodate stavlja se nešifrirana na server datoteka prostora,
  kako i treba kod javne objave. Ispod Matrix poruke: **Odgovori**, **Reaguj** (izbor od šest) i dijeljenje (veza
  matrix.to), a u njenim trima tačkama **Kopiraj tekst** i **Otvori sobu**. Uvijek je to ključ i račun ovog prostora,
  nikad vlastiti skrivenih razgovora.
- **Ankete:** u javnom feedu anketa se prikazuje sa svojim odgovorima, za **Glasajte** i, dok je otvorena, s
  **Rezultati**. **Nova objava** pa **Anketa** pravi jednu: do 10 odgovora, jedan ili više za izbor, otvorena 1, 3 ili 7
  dana. Glasovi su javni: svako može vidjeti šta ste izabrali. Vašu reakciju ispod objave povlačite ponovnim dodirom.
- **Vlastiti emoji:** u javnom feedu emoji koje prave druge aplikacije učitavaju se kao fotografije objava, kako kažu
  **Fotografije** i Tor gore. U privatnim razgovorima prikazuju se kao :ime: i nikad se ne učitavaju.
- **Oznake:** jedna ✓ čim jedan od njihovih servera prihvati poruku. NIP-17 ništa ne vraća: ni kada je njihova aplikacija
  ima, ni kada je pročitaju. Čitanje razgovora ovdje nikome ništa ne javlja.
- **Nije anonimno:** vaš ključ isti je za sve kojima pišete, i svatko tko ima npub može mu pisati. Serveri na koje stižu
  vaše poruke vide da ih vaš ključ čita i, bez Tora, odakle. Samo veza koja čita vaše servere kaže im tko čita, kad server
  to zatraži (NIP-42); slanje i traženje ljudi nikada.
- **Preko Tora:** na Androidu, Nostr razgovori slijede izbor ovog prostora pod **Postavke** → **Server i mreže** →
  **Tor**: s **Poruke** idu preko Tora čim je Tor spreman, a direktno dok se Tor pokreće ili kad ne uspije; sa **Sve**
  samo preko Tora; s **Ništa** direktno. Ekran kaže kojim putem idu sada. U web aplikaciji i na računaru idu direktno.
- **Obavijesti:** poruka koja stigne prikazuje obavijest i broji se u broju na ikoni Erevosa, kao u Erevosovim vlastitim
  razgovorima, dok je ovaj prostor otvoren; na računaru, dok Erevos radi. Na Androidu, **Obavijesti** na dnu razgovora
  ga utišavaju ili mu daju vlastiti zvuk; utišani razgovor se ne broji. **Izgled razgovora** pored njih daje razgovoru
  vlastiti izgled.
- **Opcije razgovora:** dugme s klizačima pored mjesta gdje pišete, ili **⋯** gore, otvara ih sve u jednoj urednoj
  listi, uvijek pri ruci koliko god razgovor bio dug: **Obavijesti**, **Izgled razgovora**, PIN, snimke ekrana i
  poruke koje nestaju pod **Ovaj razgovor**, pa pretraga, mediji, dan i izvoz pod **Pronađi**.
- **Još ne:** datoteke koje druga aplikacija šifrira na drugi način (prikazuju se kao datoteka koju Erevos ne otvara).

**Zašto:** mnogi ljudi su na Nostru i tamo će ostati. Tako im pišete iz Erevosa, odvojeno i označeno, jer je Nostr ključ
isti za sve kojima pišete, dok Erevosovi vlastiti razgovori skrivaju tko s kim razgovara.

- **Šta poruka nosi:** kao u razgovoru na Matrixu (pogledajte [Matrix](#matrix)), i **Lokacija**, koja šalje gdje ste
  kao geo: adresu i link karte koji svaka Nostr aplikacija može prikazati; mjesto poslano tako prikazuje se kao
  mjesto. U grupi, kad upišete @, vidite njene članove, imenovane tako da svaka Nostr aplikacija zna na koga se misli.
  Poruka koju proslijedite označena je kao **Proslijeđeno** samo na vašem telefonu.
- **Nacrti:** ono što upišete, a ne pošaljete, ostaje kao nacrt razgovora, šifrovano samo na ovom telefonu. Vraća se
  kad ponovo otvorite razgovor, i nakon što se Erevos zatvorio, a popis početnog ekrana ga pokazuje u redu razgovora
  kao **Nacrt**.
- **Pošalji kasnije:** zadržite **Pošalji**, ili, kad je poruka napisana, dodirnite **+**, a zatim **Pošalji
  kasnije**, i izaberite vrijeme (**Za 1 sat**, **Večeras u 20:00**, **Sutra u 09:00** ili bilo koji dan i vrijeme) i
  dodirnite **Pošalji kasnije**. Poruka čeka na ovom telefonu, šifrovana, isprekidano nakon poruka razgovora s njenim
  vremenom, i odlazi s ovog telefona u to vrijeme dok je Erevos otključan, na Androidu i u pozadini; inače čim se
  ponovo otključa. Samo tekst. Dodirnite je da je pošaljete odmah ili obrišete. U skrivenim razgovorima odlazi samo
  dok su otvoreni, osim ako primaju i zatvoreni. Poruka koju je vratila vraćena sigurnosna kopija, a čije je vrijeme
  bilo prije vraćanja, ne odlazi sama: telefon s kojeg je kopija došla možda ju je već poslao.
- **Podsjeti me:** meni poruke ima **Podsjeti me**. Izaberite vrijeme: poruka, s imenom svog razgovora, ide u
  **Razgovor sa sobom** i tada vas podsjeti. Potrebno je da je **Erevos** uključen u [Moduli](#modules).
- **Poruke koje nestaju:** **Poruke koje nestaju**, u **Opcije razgovora**, briše nove poruke, poslane ili primljene,
  s ovog telefona toliko nakon slanja. Vaše nose to vrijeme (NIP-40), pa ih njihova aplikacija i serveri koji ga
  poštuju tada brišu; oni koji ga ne poštuju ih zadržavaju. **Poruka koja nestaje**, pod **+**, to radi samo za
  sljedeću poruku. Poruka koja stigne sa svojim vremenom odlazi u to vrijeme.
- **Blokiranje:** **Blokiraj**, na dnu razgovora, odbacuje na ovom telefonu ono što taj ključ šalje, nepročitano; ne
  vraća se ako ga odblokirate. Ne javlja mu se: Nostr ne može nikoga spriječiti da vam piše. **Blokirani kontakti**,
  na ekranu Nostr razgovora, navodi ih, s **Odblokiraj**.
- **Provjera uživo:** u razgovoru s jednom osobom, **Provjera uživo** pokazuje kod vašeg ključa. Fotografišite kod
  koji pokazuje njihova aplikacija (nostr:npub…): razgovor se označava kao provjeren kad je to ključ ovog razgovora.
  Ništa se ne šalje.

## SMS {#sms}

Na Androidu Erevos može biti SMS aplikacija telefona: pod **Postavke** → **Telefon i SMS** → **SMS** → **Erevos kao
SMS aplikacija** dodirnite **Postavi Erevos kao SMS aplikaciju**. Početni ekran tada prikazuje SMS i Erevos razgovore
na jednom popisu.

> **Erevos ne šifrira SMS i MMS poruke.** One putuju kao i svaki SMS i ostaju u Androidovoj vlastitoj pohrani SMS
> poruka, gdje ih vidi svaka aplikacija kojoj je dozvoljeno čitanje SMS poruka i gdje ih sadrže Androidove rezervne
> kopije. Samo su Erevos razgovori šifrirani s kraja na kraj.

- **SMS poruke od ranije:** nema ničeg za uvoz. Erevos prikazuje SMS i MMS poruke koje su već na telefonu, iz
  Androidove vlastite pohrane, gdje ostaju za svaku drugu SMS aplikaciju. Android ih čuva, a Erevos ih ne zapečaćuje,
  kao i kod svake SMS aplikacije.
- **Ako Erevos ne postane SMS aplikacija:** Android 15 i noviji to može uskratiti aplikaciji instaliranoj iz
  preglednika. Pod **Postavke** → **Telefon i SMS** → **SMS** → **Erevos kao SMS aplikacija** dodirnite **Otvori
  zadane aplikacije** → **SMS aplikacija** → Erevos. Ako Android kaže da je to ograničena postavka, otvorite
  **informacije o aplikaciji Erevos**, dodirnite **⋮** gore desno → **Dozvoli ograničene postavke** i ponovo izaberite
  Erevos.
- **Kad stigne SMS:** obavijest kaže „New message“, bez toga ko ga je poslao ili šta kaže. Ako nikakva ne stiže,
  **Erevos kao SMS aplikacija** prikazuje **Dozvoli obavijesti** dok ih Android uskraćuje.
- **Jednokratni kodovi:** SMS koji kaže da sadrži kôd (banke, prijave), na bilo kojem od jezika aplikacije, dobija
  **Kopiraj kod** ispod sebe u razgovoru, a i na svojoj obavijesti, a da se kôd tamo ne prikazuje; na Androidu 12 i
  novijem dugme na obavijesti prvo traži da otključate telefon. Kopira se samo njegovih 4 do 8 cifara, nikad broj
  telefona, iznos, datum ili vrijeme, a Android ih ne prikazuje u pregledu. Svaka aplikacija koja čita međuspremnik
  može ih pročitati, pa kôd zalijepite što prije.
- **Odgovor iz obavještenja:** **Postavke** → **Telefon i SMS** → **SMS** → **Šta SMS kaže, u svom obavještenju**, u
  početku isključeno, pokazuje u obavještenju SMS-a ko je pisao i šta dok je ovaj prostor otvoren, s **Odgovori**,
  koje šalje običan SMS preko SIM-a na koji je stigao, i **Označi kao pročitano**. Ko vidi ekran vidi i to;
  zaključano, ili s drugim otvorenim prostorom, obavještenje opet kaže samo „Nova poruka“, a ono s jednokratnim
  kodom uvijek.
- **Ako se ne prikazuju SMS poruke:** Android 15 i noviji uskraćuje dozvolu za SMS aplikaciji instaliranoj iz
  preglednika. Pod **Postavke** → **Telefon i SMS** → **SMS** → **Erevos kao SMS aplikacija** dodirnite **Dozvoli
  SMS**. Ako Android kaže da je to ograničena postavka, otvorite **informacije o aplikaciji Erevos**, dodirnite **⋮**
  gore desno → **Dozvoli ograničene postavke** i dozvolite SMS pod **Dozvole**. Razgovori poslani kao RCS („chat“ u
  Google Messages) ostaju u toj aplikaciji i ne prikazuju se. **Erevos kao SMS aplikacija** kaže koliko SMS razgovora
  Erevos čita, ili zašto ih nije mogao pročitati.
- **Pisanje nekome ko ima {=Erevos}:** ide preko Erevosa, šifrirano s kraja na kraj, čim je njegov broj povezan s
  njegovim kontaktom. Povežite ga ručno u SMS razgovoru, ili neka ga pronađe skrivena pozivnica. Od tada njegov SMS
  razgovor otvara njegov razgovor.
- **Njegove SMS poruke u razgovoru:** SMS i MMS poruke s njegovim brojem, one od ranije i one koje stižu, prikazuju se
  među porukama razgovora po vremenu, svaka uokvirena i označena sa **SMS (nije šifriran)**, sa svojim ✓ i svojim
  fotografijama. Zadržite prst na jednoj da je kopirate, proslijedite ili obrišete, kao u SMS razgovoru. Ostaju u SMS
  porukama telefona, nikad u zapečaćenoj historiji razgovora; prikazuje se samo razgovor s tim jednim brojem, ne i
  grupni MMS, i samo dok je Erevos SMS aplikacija ili smije čitati SMS poruke, nikad u skrivenim razgovorima.
  Najnovije se prikazuju prve: **Prikaži ranije SMS poruke**, iznad njih, donosi još, a i pretraga razgovora ih
  pronalazi. Otvaranje razgovora čita sve njegove, i ranije, pa nijedna ne ostaje u broju na početnom ekranu. Broj na
  kartici njegovog kontakta radi isto, a da ga ne povezuje.
- **Običan SMS toj osobi:** na primjer kad nema interneta. **Običan SMS** u **Detalji** razgovora otvara njen SMS
  razgovor da ga tamo napišete, a **+** → **Pošalji kao SMS**, ili **Kao SMS** kad zadržite prst na strelici za
  slanje, šalje ono što ste upisali kao SMS, nakon pitanja. U razgovoru se prikazuje kao SMS. Telefonska kompanija ga
  može pročitati. SMS ne može nestati niti odgovoriti na poruku: s uključenom štopericom, ili kad se odgovara na
  poruku, Erevos to kaže kad pita.
- **Skrivene pozivnice:** s prvim SMS-om na broj koji nije kontakt, Erevos šalje i kratku skrivenu pozivnicu. Nijedna
  ne ide na broj Erevos kontakta, povezan ili na kartici njegovog kontakta. Telefon bez Erevosa ne prikazuje ništa;
  telefon s Erevosom odgovara preko servera i njih dvoje postaju kontakti. Sam odgovara samo na broj koji poznaje, u
  vašim kontaktima ili onaj kojem ste pisali SMS-om; za svaki drugi prvo pita, **Poziv putem SMS-a**, jer pošiljatelj
  SMS-a može biti lažan. Svaki broj se pita najviše jednom mjesečno, a **Isključi pozivnice**, pod **Postavke** →
  **Telefon i SMS** → **SMS** → **Pronađi Erevos na broju**, ih zaustavlja.

**Zašto:** kako bi se dva {=Erevos} telefona pronašla samo na osnovu broja telefona, bez servera koji zna brojeve.
Pozivnica je podatkovni SMS, koji aplikacije za poruke ne prikazuju, pa telefon bez Erevosa ne prikazuje ništa.

- **Svi ostali:** običan SMS, označen kao SMS. Telefonska kompanija ga može pročitati, kao što čita svaki SMS.
- **✓ i ✓✓✓:** vaš SMS prikazuje ✓ kad ode, a ✓✓✓ kad izvještaj mreže o isporuci kaže da je stigao na telefon te
  osobe, ili „nije isporučeno“. Neke telefonske kompanije ne šalju izvještaje o isporuci; tada ostaje ✓. SMS ne može
  reći je li pročitan.
- **Fotografije, glasovne poruke i kartice kontakata (MMS):** **+** → **Fotografija** dodaje fotografiju, smanjenu da
  stane u jedan MMS (oko 280 KB), bez ičega u njoj osim slike. Držite mikrofon, kad ništa nije otkucano, da snimite
  glasovnu poruku do minute, poslanu kao MMS u AMR-u, formatu koji puštaju aplikacije za poruke na telefonima. **+** →
  **Kartica kontakta** šalje kontakt iz kontakata telefona kao vCard, bez vaših bilješki o njemu i njegovih grupa, a sa
  njegovom slikom samo ako još stane. **+** → **Naljepnica** šalje jednu od ugrađenih naljepnica kao njenu sliku, samu u
  jednom MMS-u. Fotografije, glasovne poruke i kartice kontakata koje stignu prikazuju se u razgovoru, za puštanje ili
  čuvanje (**Sačuvaj** otvara novi kontakt s podacima kartice). MMS je jednako otvoren kao SMS: operater ga može
  vidjeti.
- **Video (MMS):** **+** → **Snimi video** traži od aplikacije kamere video u MMS kvalitetu, do 30 sekundi male
  slike, što većina kamera poštuje; **Video s telefona** uzima samo onaj koji je već dovoljno mali, oko 280 KB, jer
  Erevos ne smanjuje video. Video koji stigne pokazuje ▶ u razgovoru, a dodir ga pušta u video aplikaciji telefona.
- **MMS u inostranstvu:** MMS čeka kod operatera dok ga telefon ne preuzme preko mobilnih podataka, koji u
  inostranstvu mogu koštati. **Postavke** → **Telefon i SMS** → **SMS** → **MMS** ih preuzima odmah, ali, ako to ne
  uključite, ne u romingu: tada se jedan pojavi u svom razgovoru kao **MMS** s veličinom i **Preuzmi (može
  koštati)**, i ispod **MMS**, za broj koji još nema razgovor. Potpuno isključeno, svaki MMS čeka dodir.
- **Gdje ste:** **+** → **Lokacija** šalje gdje ste kao SMS s geo: adresom i OpenStreetMap linkom, koji otvara svaki
  telefon. Geo: adresa, ili link OpenStreetMapa, Google Mapsa, Apple Mapsa ili Wazea, u SMS-u koji stigne prikazuje se
  kao mjesto, za otvaranje u aplikaciji za karte; kratak link ostaje link, jer bi se morao preuzeti da bi se znalo
  mjesto.
- **Reakcije s iPhonea ili Google Messagesa:** kad neko bez Erevosa reaguje na vaš SMS, njegov telefon to šalje kao
  riječi, Liked “Vidimo se u 8” ili Reacted 😂 to “Vidimo se u 8”: razgovor to pokazuje kao 👍 ili 😂 ispod poruke koju
  navodi, posljednje s tim riječima, a ne kao zasebnu poruku; povučena (Removed a like from …) nestaje. Za sada se
  čitaju samo one napisane na engleskom; ona čija poruka nije nađena ostaje kako je stigla.
- **Prikvačene za vas:** zadržite prst na poruci i izaberite **Prikvači samo za mene** da je prikvačite iznad razgovora.
  SMS nemaju prikvačenih poruka: čuva se samo na ovom telefonu, šifrirana SMS podacima prostora, i druga osoba nikad ne
  sazna.
- **Više poruka:** zadržite prst na poruci i izaberite **Odaberi**, pa dodirnite druge: **Kopiraj** ih stavlja u jedan
  tekst, **Proslijedi** ih šalje kao jednu u nacrt drugog razgovora, a **Obriši** ih briše s telefona, s **Poništi**
  nekoliko sekundi.
- **Novi SMS:** u dijelu **SMS** liste razgovora, dugme dolje je **Novi SMS** i otvara samo to, i kada su Erevosovi
  razgovori uključeni.
- **Biranje primaoca:** pod **Novi SMS** dodirnite **Kontakti** da biste izabrali iz kontakata, uz pretragu, ili samo
  ukucajte: kontakti čije ime ili broj odgovara onome što kucate prikazuju se ispod polja, a dodir ga popunjava. Kontakt
  s više brojeva prikazuje po jedan red za svaki. Za grupu se svaki izabrani kontakt dodaje brojevima koji već postoje.
  To su kontakti telefona i, uz otključan Erevos, oni čuvani samo u Erevosu i vaši Erevos kontakti s brojem, nikad
  imena skrivenih razgovora. Kad su otvoreni samo SMS, prikazuju se samo kontakti telefona. Android prvo pita sme li
  Erevos da ih čita.
- **Grupni MMS:** pod **Postavke** → **Telefon i SMS** → **SMS** → **Novi SMS** upišite nekoliko brojeva odvojenih
  zarezima i dodirnite **Napiši**. Svaka poruka ide svima njima kao jedan MMS, pa i sam tekst, a njihovi odgovori
  stižu u isti razgovor, svaki s autorom. Svi u njemu vide svačiji broj, a telefonska kompanija vidi sve.
- **Dvije SIM kartice:** SIM kartica za slanje prikazuje se iznad polja za poruku; jednom dodirnite **Izaberi SIM
  karticu** da Erevosu dozvolite da ih vidi. Vaš izbor se čuva za taj broj; do tada Erevos odgovara preko SIM kartice
  na koju je stigla posljednja poruka. Svaka poruka prikazuje svoju SIM karticu.
- **SMS kasnije:** zadržite prst na okruglom dugmetu **Pošalji** iza polja, ili, kad je SMS napisan, dodirnite **+**,
  a zatim **Pošalji kasnije**, i izaberite vrijeme, kao u razgovoru. SMS se prikazuje na kraju razgovora označen sa
  **Zakazano**; dodirnite ga da ga otkažete. Odlazi u to vrijeme, i kad je Erevos zatvoren i zaključan; ako je telefon
  tada isključen, čim se ponovo uključi i otključa. Do tada nije u SMS porukama telefona, gdje bi ga druge aplikacije
  vidjele, a telefonska kompanija ga nema. Čeka zaključan ključem samog telefona (Android Keystore), a ne lozinkom
  vašeg prostora, jer ga Android mora poslati dok je Erevos zaključan: to je zaštita koju svaki SMS ima kad se
  pošalje, jer poslani SMS ostaju u SMS porukama telefona. Samo tekst, na jedan broj.
- **Linkovi:** web adresa u SMS-u je podvučena i otvara se kao u razgovoru, kad je vidite cijelu.
- **Imena iz vaših kontakata:** na početku isključeno, pa se SMS brojevi prikazuju kao brojevi. **Imena**, iznad
  popisa u dijelu **SMS**, ih otključava (kao i **Prikazuj imena iz mojih kontakata** pod **Postavke** → **Telefon i SMS** → **SMS** →
  **Imena iz vaših kontakata**): imena koja kontakti vašeg telefona daju SMS brojevima i slike koje za njih imaju, ili
  inače one vaših kontakata koji se čuvaju samo u Erevosu, na popisu i u razgovoru. Ponovo dodirnite **Imena** za samo
  brojeve. Erevos ih samo čita da bi ih prikazao i ne čuva nikakvu kopiju.
- **Pošiljaoci s imenom:** SMS od imena umjesto broja, kao od banke, otvara se za čitanje, ali se na njega ne može
  odgovoriti.
- **Podsjeti me:** zadržite poruku za **Podsjeti me**: ide u **Razgovor sa sobom** s imenom razgovora, i podsjeti vas
  u vrijeme koje izaberete.
- **Poruke koje nestaju:** s Erevosom kao SMS aplikacijom, **Poruke koje nestaju**, u **Opcije razgovora**, briše nove
  SMS-ove tog razgovora s ovog telefona toliko nakon slanja, ili čim Erevos ponovo radi. Drugi telefon ih zadržava:
  SMS se tamo ne može obrisati. Poruke koje su već ovdje ostaju.

### Šifrirani SMS kad ništa drugo ne radi

Kad server, Nostr, telefoni u blizini i LoRa svi zakažu, tekst {=Erevos} kontaktu s povezanim brojem može ići SMS-om,
šifrirano s kraja na kraj kao svaka {=Erevos} poruka. Isključeno je dok ga ne uključite: za sve takve kontakte pod
**Postavke** → **Telefon i SMS** → **SMS** → **SMS kad ništa drugo ne radi** (**Uključi za sve kontakte**), ili za
jedan u **Detaljima** njegovog razgovora → **SMS kad ništa drugo ne radi**.

- **Koliko košta:** svaki SMS košta koliko kaže vaša tarifa. Kratak tekst zauzima 3 SMS-a, duži do 10; u inostranstvu
  SMS može koštati mnogo više.
- **Šta vidi mobilni operater:** koji je broj pisao kojem, kada i koliko SMS-ova, kao kod svakog SMS-a; nikad šta je
  napisano, jer to ide kao ista šifrirana poruka koju bi nosio server.
- **Šta ide:** samo tekstovi i brisanja. Ne fotografije, datoteke, glasovne poruke, pozivi, reakcije ni oznake da je
  poruka stigla ili pročitana, ni tekstovi duži od oko 800 latiničnih slova (400 grčkih), ni prva poruka novom
  kontaktu, koja nosi ključeve. Te čekaju, označene **Na čekanju**, kao u [Kako Erevos bira put](#paths). Skriveni
  razgovori nikad ne idu SMS-om.
- **Oba telefona** trebaju {=Erevos} kao SMS aplikaciju, i broj kontakta povezan s njegovim razgovorom. Ti SMS-ovi su
  skriveni podatkovni SMS-ovi za Erevos, koje nijedna SMS aplikacija ne prikazuje, i ništa od njih ne ostaje u SMS
  porukama telefona.
- **Kojim je putem išla:** držite poruku: njen meni kaže **Poslano SMS-om** ili **Stiglo SMS-om**. **✓✓** stiže čim
  server ili Nostr ponovo budu dostupni: nijedan SMS se ne vraća sam od sebe.
- **Vaš broj za vaše Erevos kontakte:** pod **Postavke** → **Telefon i SMS** → **SMS** → **SMS kad ništa drugo ne radi**
  upišite svoj broj s pozivnim brojem zemlje (npr. +387 61 234 567) i dodirnite **Daj moj broj mojim Erevos
  kontaktima**. Samo uz to vaše da, Erevos daje vaš broj, šifrovan, svakom vašem Erevos kontaktu, i onima koje kasnije
  dodate ili prihvatite, i kaže da li je Erevos vaša SMS aplikacija. Nikad zahtjevu za poruke, ni iz skrivenih
  razgovora. Svako ga vidi u vašem razgovoru, u redu s **Poveži** i **Ne**: povezuje ga samo njegov dodir, jer
  povezan broj donosi svoje SMS u taj razgovor i tamo ide SMS kad ništa drugo ne radi, po cijeni njegove tarife.
  **Prestani davati moj broj** čini da ga njihovi telefoni odvežu, ali ko ga je vidio možda ga je zadržao. Svako od njih
  daje svoj samo uz svoje vlastito da.

**Zašto:** SMS stiže do telefona bez ikakvog interneta, gdje god postoji mobilna mreža. Ali košta i govori mobilnom
operateru ko s kim razgovara, što Erevos inače skriva; zato je SMS posljednji put, i samo kad ga vi izaberete.

> Uključite ga samo za one do kojih morate doći ovako. Mobilni operater, i svako ko vidi njegove zapise, zna iz ovih
> SMS-ova da vaša dva broja razgovaraju, i kada.

### Održavanje reda u SMS porukama

- **Zadržavanje prsta:** na popisu zadržite prst na SMS razgovoru za ono što s njim možete: **Prikvači na vrh**,
  **Arhiviraj**, **Označi kao spam**, **Blokiraj** i **Obriši**, te **Dodaj u kontakte** za broj koji nije nijedan od
  vaših kontakata. U razgovoru **⋮** na vrhu prikazuje isto, a prvo **Traži u ovom razgovoru**, **Mediji, linkovi i
  fajlovi**, **Idi na dan** i **Izvezi razgovor** (pogledajte [Prvi koraci](#start)), a takav broj ima **Dodaj u
  kontakte** i ispod svog imena: novi kontakt s tim brojem.
- **Prikvačeno:** do 10 SMS razgovora ostaje na vrhu popisa, prikvačeno. **Otkvači** vraća jedan na njegovo mjesto.
- **Arhivirani razgovori:** izvan popisa, pod **Arhivirano** na vrhu početnog ekrana. Razgovor se sam vraća na popis
  kad od te osobe stigne novi SMS, ili s **Vrati iz arhive**.
- **Imena grupnih MMS-ova:** zadržite grupni MMS i izaberite **Imenujte ga ovdje** da mu date vaše ime, samo na ovom
  telefonu.
- **Ono što je razgovora:** u **Opcije razgovora**, razgovor ima **Izgled razgovora**, kao razgovor, i, s jednim
  brojem, **Obavijesti**: utišajte ga na neko vrijeme ili zauvijek, ili mu dajte vlastiti zvuk, ili nijedan. To
  vrijedi dok je prostor otvoren; kad je zatvoren, svaki SMS obavještava kako kažu postavke.
- **Opcije razgovora:** dugme s klizačima pored mjesta gdje pišete, ili **⋯** gore, otvara ih sve u jednoj urednoj
  listi, uvijek pri ruci koliko god razgovor bio dug: **Obavijesti**, **Izgled razgovora**, PIN, snimke ekrana i
  poruke koje nestaju pod **Ovaj razgovor**, pa pretraga, mediji, dan i izvoz pod **Pronađi**.
- **Otpad:** obrisani razgovor čeka u **Otpad** 30 dana, a zatim ga Erevos briše iz SMS poruka telefona. Do tada ga
  **Vrati** vraća na popis; **Obriši sada** i **Isprazni otpad** brišu odmah, zauvijek. SMS koji stigne nakon što je
  razgovor otišao u otpad ponovo se prikazuje na popisu. Samo SMS aplikacija smije brisati SMS poruke.
- **Spam:** filter koji radi samo na telefonu, po pravilima, i ništa nikud ne šalje. SMS s broja koji nije kontakt i
  kojem nikad niste odgovorili ide u **Spam** kad ima link s riječima koje pokušavaju prevariti, kao zadržani paket
  ili nagrada, ili jednu od riječi koje dodate pod **Postavke** → **Telefon i SMS** → **SMS** → **Filter spama**.
  **Označi kao spam** i **Nije spam** zauvijek odlučuju za neki broj. SMS koji uhvate vlastite riječi filtera (link s riječima koje pokušavaju prevariti, s telefonskog broja koji nije ni u jednom kontaktu telefona i kojem nikad niste odgovorili) stiže bez obavijesti i bez zvuka, jer telefon zna i te riječi; svaki drugi spam, po vašim riječima, vašim pravilima ili iz inostranstva, i dalje pokazuje „New message“, jer ta obavijest dolazi prije nego što se Erevos otvori, a ostatak filtera ostaje šifriran u prostoru. Broj koji ste označili kao **Nije spam** ili ga puštate da prođe također stiže tiho kad šalje takve riječi, osim ako je u kontaktima telefona. Kad je **Filter spama** isključen, svaki SMS ima svoju obavijest: telefon čuva samo je li filter uključen, kako kaže prostor otvoren posljednji.
  Svaki razgovor u **Spam**, u folderu i na vrhu razgovora,
  kaže zašto je tamo: broj je blokiran, vi ste ga označili, vaše pravilo navodi pošiljaoca, broj iz inostranstva, vaša
  riječ, ili link i koje riječi.
- **Slova koja liče:** prevarantska SMS poruka koja zamijeni slovo drugim slovom iz drugog pisma koje izgleda isto, poput ćirilične а u latiničnoj riječi, ili u riječ sakrije znak koji se ne vidi, ne prolazi filter: čita riječi kako izgledaju. Pošiljalac se nikad ne uspoređuje tako, jer pošiljalac koji liči na dopuštenog nije taj pošiljalac.
- **Pravila o pošiljaocima:** pod **Filter spama**, **Pošiljaoci** prima ime pošiljaoca, kakva šalju trgovine i banke
  (slova, bez dijakritičkih znakova i bez razlike velikih i malih), ili broj, gdje \`*\` znači bilo šta:
  \`+4470*\` je svaki broj koji tako počinje, \`1234*\` svaki kratki broj koji tako počinje, a s poznatim pozivnim
  brojem vaše zemlje, \`69*\` je i svaki broj \`+3069...\`. **U spam** šalje njihove poruke tamo; **Propusti** na njih
  ne primjenjuje pravila filtera, kao za vašu banku ili porodicu, iako broj koji ste označili kao spam, ili blokirali,
  i dalje ide tamo. **Šalji brojeve iz inostranstva u spam** šalje tamo svaki broj napisan s drugim pozivnim brojem
  zemlje od **Pozivni broj vaše zemlje**, koji Erevos uzima iz brojeva kojima odgovarate, a vi ga možete promijeniti.
  Broj napisan bez pozivnog broja je odavde. Dodirnite pravilo da ga uklonite.
- **Blokiranje:** **Blokiraj** u meniju razgovora, ili **Postavke** → **Telefon i SMS** → **SMS** → **Blokirani
  brojevi**, stavlja broj na Androidov vlastiti popis blokiranih brojeva: Android odbija njegove SMS i MMS poruke i
  pozive, a svaki prostor i aplikacija za telefon vide isti popis. Samo SMS aplikacija ili aplikacija za telefon smiju
  ga vidjeti i mijenjati.
- **Nacrti:** ono što upišete, a ne pošaljete, ostaje uz taj razgovor, a popis to prikazuje kao **Nacrt**. SMS koji
  nije mogao otići također tamo ostaje kao nacrt.
- **Brzi tekstovi:** držite **+** pored polja, ili izaberite **Brzi tekstovi** u njemu, za kratke riječi koje često
  pišete (Na putu sam, Zovem vas kasnije): dodir stavlja jedan u polje, da ode takav ili s još nečim. **Dodaj** čuva
  vaš, a držanje jednog ga uklanja; od tada je lista vaša, šifrovana uz SMS prostora, svaki prostor svoju.
- **Povlačenje SMS-a:** SMS koji pošaljete prvo čeka 5 sekundi na kraju razgovora: tada ga dodirnite da ga vratite u
  polje za poruku. **Postavke** → **Telefon i SMS** → **SMS** → **Povlačenje SMS-a** postavlja **Isključeno**, 5 ili
  10 sekundi. Kad napustite Erevos, odlazi odmah.
- **Koliko košta slanje:** duži SMS iznad polja pokazuje red s brojem znakova i u koliko SMS-ova ide: 160 znakova u
  jednom SMS-u, ili 153 u svakom dijelu dužeg, ali 70, ili 67, čim ima grčko malo slovo, akcent ili emoji.
  **Postavke** → **Telefon i SMS** → **SMS** → **Bez akcenata (jeftinije)** šalje običan SMS bez akcenata, a grčki
  velikim slovima, kako su pisali stari telefoni (ΚΑΛΗΜΕΡΑ), pa opet prima 160; ne onaj s emojijem, ni MMS.
- **Pošalji ponovo:** vaša poruka koja nije otišla, ili nije isporučena, to kaže: dodirnite je da je ponovo pošaljete.
  Zadržite prst na bilo kojoj poruci za **Proslijedi**, **Pošalji ponovo** i **Obriši**, s njenim riječima za
  označavanje i kopiranje; obrisana poruka ima i **Poništi**.
- **Proslijedi:** zadržite prst na poruci → **Proslijedi**, zatim upišite broj i dodirnite **Napiši**, ili izaberite
  kontakt pod **U Erevos razgovor**. Otvara se u tom razgovoru, da je tamo pročitate i pošaljete. Na broj ide i njena
  slika, kao MMS; u razgovor samo njene riječi.
- **Svaki prostor svoje:** prikvačeni i arhivirani razgovori, otpad, oznake spama i nacrti pripadaju prostoru,
  zapečaćeni njegovom lozinkom. Same SMS poruke ostaju u SMS porukama telefona: drugi prostor ih vidi onakve kakve
  jesu, a razgovor koji je ovdje u otpadu tamo se prikazuje dok se ne obriše s telefona.

### Na vašim povezanim uređajima

SMS poruke telefona mogu se prikazati i na [povezanim uređajima](#devices) ovog prostora: računaru, pregledniku,
tabletu. Tamo ih čitate i odgovarate, a telefon šalje odgovor kao SMS. Isključeno je dok ne uključite, na telefonu:
**Postavke** → **Telefon i SMS** → **SMS** → **I na mojim povezanim uređajima** → **Šalji moje SMS poruke i na moje
uređaje**.

- **Šta ide:** posljednjih 50 razgovora s popisa i iz **Arhivirano**, svaki sa posljednjih 50 poruka, end-to-end
  šifrirano kao sve što uređaji dijele. Starije, one u **Otpad** i u **Spam**, te fotografije ostaju na telefonu:
  poruka s fotografijom kaže **📷 Fotografija, na telefonu**. Imena idu samo dok ih telefon prikazuje (**Imena iz
  vaših kontakata**).
- **Odgovaranje:** ono što napišete na uređaju prikazuje se kao slanje dok ga telefon ne pošalje, s SIM kartice koju
  koristi za taj broj, a zatim je među porukama samog telefona. Ona koju telefon nije mogao poslati to kaže: dodirnite
  je da je ponovo pošaljete. Telefon šalje svaku samo jednom, i najviše 60 na sat s uređaja, da izgubljen uređaj ne
  bi mogao poslati poplavu SMS poruka; ona koja je čekala više od jednog dana ne odlazi.
- **Pročitano:** razgovor pročitan na uređaju označen je kao pročitan i na telefonu.
- **Obavijesti:** nova SMS poruka daje obavijest i na uređaju, kako kažu njegove postavke obavijesti.
- **Preko telefona:** SMS poruke dolaze i odlaze samo dok je ovaj prostor otvoren na telefonu, kao sve što ide preko
  telefona. Na uređaju su ekrani telefonski, bez onoga što radi samo telefon: brisanje, blokiranje, slanje kasnije,
  fotografije i pozivnice.
- **Svaki prostor svoje:** prekidač pripada prostoru. Mjesto skrivenih razgovora nikad ne šalje SMS poruke na uređaje.
- **Isključivanje:** **Zaustavi SMS poruke na mojim uređajima**, na telefonu, skida ih sa svih uređaja.

**Zašto:** samo telefon ima SIM karticu, pa samo telefon šalje i prima SMS poruke. Uređaji ih vide preko telefona,
end-to-end šifrirano kao ostalo, a telefonski operater ne vidi ništa više nego prije.

## Telefon {#phone}

**Kako izgleda:** **Pozivi** imaju naslov u bojama izdanja, **Nedavni**, **Tastatura** i **Favoriti** jedno pored
drugog u jednom staklu, dvije pločice iznad poziva (**Propušteni danas**: dodir pokazuje samo propuštene; lica tvojih
favorita: dodir zove) i pozivi svakog dana u jednom staklu. Zupčanik gore otvara **Postavke** telefona; **Kontakti**
su u traci dolje. U **Kontaktima** su kontakti svakog slova jedno staklo ispod slova, slova sa strane vode do njih, a
tvoji favoriti se vide gore kao lica.

Na Androidu Erevos može biti aplikacija za telefon: pod **Telefon** u meniju dodirnite **Postavke** → **Postavi Erevos
kao aplikaciju za telefon**. Svaki poziv se tada prikazuje na Erevosovom vlastitom ekranu za pozive, a tel: linkovi i
dugme za poziv na telefonu otvaraju Erevosovu tastaturu. **Telefon** se otvara i sa slušalice na vrhu početnog
ekrana, i ima vlastitu ikonu među aplikacijama telefona, **Telefon**, zelenu sa slušalicom na Erevosovom znaku, koja
otvara tastaturu. Svaka od njih, kao i tel: link, otvara ga kad je Erevos otključan: s lozinkom, nakon što je
upišete, osim ako se Telefon otvara bez nje (pogledajte Lozinka Erevosa, ispod). Do tada kartica na vrhu kaže
**Erevos nije aplikacija za telefon**; na malom telefonu prikazuje samo taj naslov, a dodir na njega otvara
**Postavke** Telefona.

- **Hitni pozivi:** hitni broj (112 ili broj vaše zemlje) poziva se odmah, bez pitanja za SIM: bira ga Android. Kad
  je Erevos zaključan, a Telefon iza lozinke, **Hitni poziv** na ekranu lozinke otvara Androidovu tastaturu za hitne
  pozive, bez lozinke.
- **Traži kontakte:** na vrhu Telefona upišite ime, broj ili dio jednog od njih: kontakti s brojem prikazuju se
  umjesto kartica, svaki broj u svom redu. Dodirnite jedan da ga pozovete, ili zadržite prst na njemu da ga stavite
  na tastaturu. Traži u kontaktima telefona i, kad je Erevos otključan, u onima koji se čuvaju samo u Erevosu i u
  vašim Erevos kontaktima s brojem; nikad u skrivenim razgovorima.
- **Kontakti dok birate:** dok kucate na **Tastaturi**, kontakti koje pronađe prikazuju se na listi iznad broja: onaj čiji
  broj sadrži otkucane cifre, ili čije ime počinje njima na slovima tipki, kao 2 za ABC (i ΑΒΓ). Svaka tipka pokazuje
  svoja slova na jeziku aplikacije. Dodirnite kontakt da biste ga pozvali, ili ga zadržite da biste njegov broj stavili na
  tastaturu. Na malom ekranu, gde iznad broja nema mesta, prvi se pojavljuje iznad tipki, a **još**, pored njega, nabraja
  ostale.
- **Ekran za pozive:** ko zove, ili koga vi zovete, s imenom i fotografijom koje mu daju kontakti vašeg telefona; dok
  je Erevos otključan, broj povezan s jednim od vaših Erevos kontakata prikazuje ime koje ste mu dali, kao i broj
  kontakta koji se čuva samo u Erevosu; broj kontakta otvorenih skrivenih razgovora, samo dok su otvoreni. Prikazuje
  se preko zaključanog ekrana i ne treba mu lozinka, jer se na poziv mora moći odgovoriti dok je Erevos zaključan.
  Dolazni poziv prikazuje **Answer**, **Decline** i **Message**, a Android zvoni
  vlastitom melodijom kontakta; tipke za jačinu zvuka ga utišavaju. U pozivu: **Mute**, **Keypad** za tonove koje
  traži neki meni, **Speaker**, **Hold**, **Add call** i **End**. Kad je telefon na uhu, ekran se gasi. Izgleda kao
  Erevos: iza je Svila u vašoj boji, fotografija s talasima koji se šire oko nje, a dugmad na staklenoj ploči dolje,
  sa širokim **End**; svijetao ili taman kao Erevos. Kad su **Efekti kretanja** isključeni, ništa se ne pomjera.
  Pozivi samog Erevosa s jednom osobom izgledaju isto.
- **Kuda ide zvuk:** s Bluetooth uređajem ili slušalicama, dugme pored **Keypad** kaže kuda ide zvuk, a dodir vam
  omogućava da izaberete: telefon, zvučnik, slušalice ili Bluetooth uređaj.
- **Drugi poziv:** poziv koji stigne tokom poziva prikazuje **Hold and answer**, **End and answer** i **Decline**. Kad
  je poziv na čekanju, red ispod imena to kaže: dodirnite ga, ili **Swap**, da razgovarate s drugim. **Merge** spaja
  ta dva u jedan poziv, kad to vaša telefonska kompanija dozvoljava.
- **Konferencijski poziv:** kad se pozivi spoje, ekran poziva umjesto fotografije prikazuje osobe u njemu. Pored
  svake, **Odvoji** vam daje da razgovarate samo s njom dok ostali čekaju na čekanju, a **Prekini** izbacuje samo
  nju; svako se prikazuje samo gdje operater to dozvoljava.
- **Video pozivi preko operatera:** gdje ih SIM kartica i mreža podržavaju (ViLTE, preko 4G ili 5G), dolazni video
  poziv prikazuje **Javi se s videom** i **Samo zvuk**; u pozivu se druga strana vidi preko cijelog ekrana, a vaša
  kamera u uglu, s **Isključi kameru** i **Promijeni kameru**. Poziv bez videa prikazuje **Video** kad obje strane
  mogu, a kad druga strana zatraži, Erevos vas pita: **Uključi video** ili **Ostani na zvuku**. Da pokrenete jedan,
  upišite broj i dodirnite **⋯** → **Video poziv**. Android jednom traži kameru. Kao svaki telefonski poziv, prenosi
  ga operater i može ga vidjeti; ništa od ovoga se ne prikazuje gdje mreža nema video pozive.
- **Odbijanje porukom:** **Message**, na pozivu koji zvoni, odbija ga brzim odgovorom, ili onim koji napišete, a vaš
  telefon ga šalje pozivaocu kao SMS; prikazuje se među vašim SMS porukama. Pod **Telefon** → **Postavke**, **Brzi
  odgovori** ih mijenja: **Dodaj odgovor**, **Ukloni**, **Sačuvaj** i **Koristi uobičajene odgovore**. Čuvaju se na
  telefonu, nezapečaćeni, jer ih ekran za pozive prikazuje dok je Erevos zaključan.
- **Snimanje poziva:** isključeno dok ga ne uključite pod **Telefon** → **Postavke** → **Snimanje poziva**. Treba
  Android 12 ili noviji i **Shizuku**, besplatnu aplikaciju otvorenog koda, jer Android ne daje zvuk poziva nijednoj
  aplikaciji. Dugme tamo otvara njegovu stranicu: preuzmite najnoviji .apk, instalirajte ga, otvorite i pratite
  korake (bežično otklanjanje grešaka), pa dodirnite **Dopusti** u Erevosu. Shizuku se zaustavi pri svakom ponovnom
  pokretanju telefona: otvorite ga i pokrenite ponovo, ili mu u njegovim postavkama dopustite da se pokreće sam. U
  pozivu **Snimi** prvo pita pristaje li druga strana: pitajte je, kako traži zakon u Grčkoj i mnogim drugim
  zemljama. Zatim glas na liniji kaže da se poziv snima; ako ga telefon ne primi, ekran vam kaže da to kažete sami.
  Crvena linija pokazuje koliko dugo traje. **Prekini snimanje** ga završava, kao i kraj poziva ili drugi poziv na
  koji se javite. Hitni pozivi i pozivi s više osoba se ne snimaju. Radi i sa zaključanim Erevosom: snimka se
  šifrira dok nastaje, za prostor koji ste posljednji otvorili, i ulazi kad se taj prostor otvori. Tada je pod
  **Snimke** u Telefonu: **▶** je pušta, a dodir na red nudi **Uzvrati poziv**, **Pošalji SMS**, **Sačuvaj kopiju
  izvan Erevosa** (tamo nešifrirana) i **Obriši ovu snimku**. Dug poziv je u dijelovima od pola sata. Ulazi
  šifrirana u vaše sigurnosne kopije. Neki telefoni daju samo jednu stranu, i tada popis to kaže. Shizuku drži
  otvorena vrata za programere: imajte ga samo ako želite snimanje i ne dopuštajte u njemu aplikaciju koju ne
  poznajete.
- **Tastatura:** pod **Telefon** upišite broj i dodirnite **Pozovi**; zadržite **0** za +. Kad zadržite prst na
  polju za broj, ono lijepi broj. **Add call**, tokom poziva, otvara tastaturu kad je Erevos otključan.
- **Govorna pošta:** s praznom tastaturom zadržite **1** (označeno oo) da pozovete govornu poštu, preko SIM kartice
  izabrane iznad **Pozovi**. Ako SIM kartica nema broj govorne pošte, Telefon to kaže: daje ga operater. Gdje
  operater šalje poruke kao snimke (vizuelna govorna pošta), **Govorna pošta** se pojavi pored **Favoriti**: svaka
  poruka s tim ko ju je ostavio, kada, koliko traje i njenim riječima kad su stigle. **▶** je pušta, **■** je
  zaustavlja; dodir na red nudi **Uzvrati poziv**, **Pošalji SMS** i **Obriši ovu poruku**. **Pozovi govornu poštu**
  na vrhu je poziva. Erevos ih pušta iz Androidove memorije i ne čuva kopiju; dok je Erevos zaključan, kartica se ne
  pojavljuje.
- **Brzo biranje:** s praznom tastaturom zadržite tipku od 2 do 9 da pozovete njen broj. Tipka bez broja vam da da
  izaberete: upišite ime ili broj i dodirnite kontakt, ili **Koristi** upisani broj. Pod **Telefon** → **Postavke**,
  **Brzo biranje** pokazuje osam tipki; dodirnite jednu da je promijenite ili ispraznite. Brzo biranje se čuva
  šifrovano u prostoru i radi kad je Erevos otključan. Dok se Telefon otvara bez lozinke, **Brzo biranje i kad je
  Erevos zaključan** (isprva isključeno) omogućava da radi i tamo: kopija brojeva, bez imena, tada stoji na telefonu
  izvan prostora, pa ih može pozvati svako ko drži otključan telefon. Jedan prostor u isto vrijeme. Može pokazati da
  prostor postoji: ko vidi neki drugi vaš prostor nalazi da tipke pozivaju brojeve koji nisu iz tog prostora. Kopija
  se briše kad se Telefon vrati iza lozinke, kad se isključi zaključavanje i kad se druga lozinka ukloni ili ponovo
  postavi dok je otvoren drugi prostor; tada ga ponovo uključite. Rezervna kopija čuva samo za koji je prostor, nikad
  brojeve: nakon vraćanja, taj prostor ponovo zapisuje kopiju čim se otvori. Držanje tipke bez broja pokazuje gdje se
  uključuje.
- **Postavke poziva:** pod **Telefon** → **Postavke**, **Postavke poziva** otvaraju Androidove vlastite ekrane za
  ono što operater čuva o pozivima svake SIM kartice: **Preusmjeravanje, čekanje i vaš broj** i **Broj govorne
  pošte**; s dvije SIM kartice prvo dodirnite SIM. Pod **Pitaj operatera** svako dugme bira kod mreže (**Provjeri**
  preusmjeravanje \`*#21#\`, **Isključi sve** \`##002#\`; poziv na čekanju \`*#43#\`, **Uključeno** \`*43#\`,
  **Isključeno** \`#43#\`; prikaz vašeg broja \`*#31#\`), a odgovor se prikaže u poruci Androida. Da sakrijete broj
  samo za jedan poziv, upišite \`#31#\` ispred broja.
- **Dvije SIM kartice:** iznad **Pozovi** dodirnite SIM karticu preko koje zovete; prvi put **Izaberi SIM karticu**
  traži od Androida da Erevosu dozvoli da ih vidi. Broj koji pozovete bez izbora pita **Pozovi preko** koje. Erevos
  za svaki broj čuva SIM karticu koju ste koristili, zapečaćenu u prostoru, i sljedeći put zove preko iste. Ekran za
  pozive navodi SIM karticu svakog poziva.
- **Pozivi:** pod **Telefon**, **Nedavni** navodi Androidovu historiju poziva, najnovije prve, pod svakim danom: ko,
  kakav je bio poziv, preko koje SIM kartice i kako. **Svi**, **Propušteni**, **Dolazni**, **Odlazni** i, kad je neki
  poziv blokiran, **Blokirani** ih filtriraju; s dvije SIM kartice, **SIM 1** ili **SIM 2** zadržava pozive te SIM
  kartice. Uzastopni pozivi s istim brojem prikazuju se jednom, s brojem poziva. **☏** uzvraća poziv; dodir na red
  prikazuje njegove pozive, koliko je koji trajao, te **Pozovi** (s dvije SIM kartice, po jedno za svaku), **Pošalji
  SMS**, **Dodaj u kontakte** za broj koji nije nijedan od vaših kontakata, i **Izmijeni broj prije poziva**. Kad se
  tamo vide, propušteni pozivi nestaju iz Androidove obavijesti, a ta obavijest otvara **Nedavni**.
- **Brisanje poziva:** u pozivima reda, **Obriši ovaj poziv** (ili **Obriši ova 3 poziva**, za red od više njih)
  briše ih iz Androidove historije poziva, **Obriši** pored jednog od više njih briše samo taj, a **Obriši sve pozive
  s ovim brojem**, kad ih ima više, briše sve, i starije. Prvo se na nekoliko sekundi prikazuje **Poništi**; do tada
  su samo sakriveni.
- **Favoriti:** kontakti označeni zvjezdicom u kontaktima vašeg telefona, s njihovim fotografijama. Dodir poziva
  zadani broj kontakta, ili pita koji, kad ih ima više, a nijedan nije zadani; kad zadržite prst, prikazuje sve.
- **Više za broj:** čim se na tastaturi otkuca broj, **⋯** pored njega nudi **Dodaj u kontakte**, **Dodaj postojećem kontaktu** (otvore se tvoji kontakti: dodirni onaj kome ćeš dodati broj, ili napravi novi), **Pošalji SMS** i **Kopiraj broj**. U **Nedavnima** pozivi reda nude isto, te **Otvori kontakt** za broj koji je jedan od tvojih kontakata. U **Favoritima** drži pritisnut kontakt da vidiš njegove brojeve, svaki sa **Pošalji SMS** i **Kopiraj broj**, te **Otvori kontakt**. Svi oni imaju i **Razgovaraj u {=Erevos}u**: otvara razgovor onoga ko ima taj broj, ili nudi da ga pozoveš. Dok je Erevos zaključan, Telefon samo zove i kopira broj: bez SMS-a, bez promjena u tvojim kontaktima. Svaka tipka, **Pozovi** i Enter na tastaturi kratko vibriraju; u **Postavke** → **Izgled** → **Vibracija na dodir** to isključuješ. Pogledajte [Izgled](#appearance).
- **Wi-Fi pozivanje i HD glas:** ekran za pozive to kaže ispod imena kad poziv ide preko Wi-Fi mreže ili s HD glasom,
  a **Nedavni** to kaže za svaki poziv.
- **Blokiranje:** pod **Telefon** → **Postavke**, **Blokiraj telemarketing** blokira pozive s brojeva koje neke zemlje
  drže za telemarketing: Francuska (01 62, 01 63, 02 70, 02 71, 03 77, 03 78, 04 24, 04 25, 05 68, 05 69, 09 48,
  09 49 i od 09 475 do 09 479, po odluci ARCEP-a 2022-1583), Španija (400, od 17. oktobra 2026), Čile (809), Indija
  (140) i Brazil (0303, koji pozivaoci tamo smiju izostaviti od avgusta 2025). Druge zemlje nemaju takve brojeve, ili
  Erevos nije siguran da ih imaju, pa se za njih ništa ne blokira. Pod **Brojevi koji počinju s** upišite početak
  dodatnih brojeva za blokiranje, s pozivnim brojem zemlje (+33 162) ili onako kako ga ovdje birate (0162), i
  dodirnite **Blokiraj**; **Ukloni** uklanja jedan. Ovo nikad ne blokira broj iz kontakata vašeg telefona. Blokirani
  poziv ne zvoni i ne ostavlja obavijest; prikazuje se u **Nedavni**, pod **Blokirani**. Android jednom pita smije li
  Erevos filtrirati pozive (**Dozvoli Erevosu da filtrira pozive**): bez toga blokirani poziv zazvoni na trenutak
  prije nego što ga Erevos prekine. Ono što je blokirano isto je u svakom prostoru, pa ništa ne govori o drugom, i
  čuva se na telefonu bez imena.
- **Blokirani brojevi:** pod **Telefon** → **Postavke**, **Blokirani brojevi** je Androidov vlastiti popis, isti kao
  **Postavke** → **Telefon i SMS** → **SMS** → **Blokirani brojevi**: upišite broj i dodirnite **Blokiraj**, ili
  dodirnite jedan da ga odblokirate. U **Nedavni** pozivi reda prikazuju **Blokiraj ovaj broj** ili **Odblokiraj ovaj
  broj**, s **Poništi**. Android odbija njihove pozive prije nego što zazvone, kao i njihove SMS i MMS poruke. Svaki
  prostor vidi isti popis.
- **Nepoznati brojevi i spam:** za broj koji nije među vašim kontaktima, ekran poziva ispod broja kaže odakle je
  (državu i zastavu, i grad fiksnog broja kad ga broj otkriva) i da li je mobilni, fiksni, besplatan ili skuplji
  poziv: pročitano samo iz broja, na telefonu. Pod **Telefon** → **Postavke**, **Lista spama** preuzima cijelu listu
  brojeva poznatih po spamu s https:// adrese koju upišete: jedan broj po redu s pozivnim brojem zemlje, ili početak
  brojeva i zatim \`*\`, pa kakvi su to pozivi. Erevos nema svoju; izaberite listu kojoj vjerujete. Bez Tora, server
  liste vidi internet adresu telefona, i Erevos to prvo kaže. Ekran poziva broja s liste prikazuje **Mogući spam**;
  **Spam pozivi bez zvuka** ih pušta da zvone bez zvuka (Android 10 i noviji), nikad poziv kontakta. U **Nedavnim**,
  **Prijavi kao spam** na broju koji nije među vašim kontaktima dodaje ga samo na ovom telefonu, a **Nije spam** ga
  uklanja; **Zaboravi moje prijave** ih briše. Nijedan broj se nikad nigdje ne traži. **Preuzimaj je ponovo svake
  sedmice** je ponovo donosi s iste adrese kad je stara sedmicu dana, s otključanim Erevosom, preko Tora kad je Tor
  put prostora uključen; isključeno je dok ga ne uključite.
- **Grupa kontakata na neko vrijeme:** pod **Telefon** → **Postavke**, **Blokiraj grupu kontakata** navodi grupe
  (oznake) kontakata vašeg telefona. **Blokiraj** pored jedne blokira pozive njenih kontakata **Na sat vremena**,
  **Do sutra ujutro** (7:00) ili **Dok ne ukinem blokadu**; red ispod grupe kaže do kada, a **Ukini** to završava
  ranije. Takav poziv blokira se kao i ostali: ne zvoni, a prikazuje se u **Nedavni**, pod **Blokirani**. Erevos samo
  čita grupe i čuva identifikator grupe i vrijeme, ne i njeno ime. Dok je grupa blokirana, ekran **Telefon** to kaže
  na vrhu, do kada, s **Ukini**.

**Zašto:** poziv se filtrira i dok je Erevos zaključan, pa ono što je blokirano ne može biti zapečaćeno unutar
prostora; a kad je isto za svaki prostor, ne pokazuje ništa ni o jednom od njih.

- **Lozinka Erevosa:** ekran **Telefon**, s tastaturom, pozivima i favoritima, iza nje je kao i ostatak Erevosa. Samo
  ekran za pozive nije, osim ako ne dozvolite da se Telefon otvara bez nje: pod **Telefon** → **Postavke**, **Otvaraj
  Telefon bez lozinke** (na početku isključeno, a prikazuje se samo dok Erevos ima lozinku). Dok je Erevos
  zaključan, ikona Telefona, tel: link i obavijest o propuštenom pozivu tada otvaraju tastaturu, **Nedavni** i
  **Favoriti**, koje Android čuva za svaku aplikaciju za telefon, samo s imenima iz kontakata telefona: nikad onih
  koji se čuvaju samo u Erevosu ili onih iz skrivenih razgovora, i bez SIM kartice sačuvane za neki broj. Tamo možete
  zvati, ništa više: bez brisanja, blokiranja, SMS-a ili dodavanja u kontakte. **Otvori Erevos** na vrhu prikazuje
  ekran za lozinku, kao i Erevosova vlastita ikona nakon što je Erevos bio u pozadini više od 30 sekundi, osim ako ga
  je u pozadinu poslao poziv upućen odatle. **Drži Telefon iza lozinke** to isključuje.
- **Ako Erevos ne postane aplikacija za telefon:** kao i kod SMS-a, Android 15 i noviji to može uskratiti aplikaciji
  instaliranoj iz preglednika. Pod **Postavke** dodirnite **Otvori zadane aplikacije** → **Aplikacija za telefon** →
  Erevos. Ako Android kaže da je to ograničena postavka, otvorite **informacije o aplikaciji Erevos**, dodirnite
  **⋮** gore desno → **Dozvoli ograničene postavke** i ponovo izaberite Erevos. **Dozvoli pozive i kontakte** se
  prikazuje dok Android još uskraćuje pozive, historiju poziva ili kontakte.
- **Nakon ponovnog pokretanja telefona:** dok prvi put ne otključate telefon, odgovara Androidov vlastiti ekran za
  pozive.
- **Šta je telefonski poziv:** običan telefonski poziv, kao i kod svake aplikacije za telefon: prenosi ga telefonska
  kompanija i može ga prisluškivati. Pozivi vašim Erevos kontaktima iz razgovora su nešto drugo: šifrirani s kraja na
  kraj, preko interneta.

## Kontakti {#contacts}

Na Androidu, **Kontakti** u meniju prikazuje kontakte telefona: one u Androidovim vlastitim kontaktima, koje koriste i
vaše druge aplikacije, pa nema ničeg za uvoz. Android jednom pita smije li ih Erevos čitati i mijenjati (**Dozvoli
kontakte**). Otvaraju se i s osobe na vrhu početnog ekrana, i imaju vlastitu ikonu među aplikacijama telefona,
**Kontakti**, ljubičastu s osobom na Erevosovom znaku, koja ih otvara iza Erevosove brave: s lozinkom, nakon što je
upišete.

- **Pronalaženje nekoga:** **Traži kontakte** traži u svakom polju: imenima, brojevima (kako god da su napisani, sa ili
  bez pozivnog broja zemlje), e-mail adresama, adresama, firmi, rođendanu i bilješci. **Favoriti** prikazuje samo
  kontakte sa zvjezdicom.
- **Kontakt:** dodirnite jedan da vidite sve o njemu. Dodirnite broj da ga pozovete{~, ili **SMS** pored njega da mu
  pišete u Erevosu}; dodirnite e-mail ili adresu da je otvorite. **Dodaj u favorite** na vrhu daje mu zvjezdicu, u
  Androidovim kontaktima, pa ga i aplikacija za telefon navodi među favoritima.
- [~] **Na vrhu kontakta:** da li si uživo provjerio da su to oni, i na koliko načina razgovarate: Erevos, razgovori s njima
  spojeni na drugim mrežama i SMS. **Poruka** piše najsigurnijim od njih, šifrirano gdje takav postoji; **Pozovi** i
  **Video** idu preko Erevosa kad su u njemu. Kad je najsigurniji njihov razgovor u {=Erevos}u, **Poruka** glasi **Razgovaraj u {=Erevos}u**.
- **Dijelovi kontakta:** pored zvjezdice, **✎ Uredi**; ispod **Gdje razgovarate** dolaze njegovi **Detalji**
  (brojevi, e-pošte, adrese, rođendan, bilješka, grupe), **Obavještenja i izgled** (njegov ton zvona), **Čuvanje i
  premještanje** (njegov QR kod, .vcf datoteka, gdje se čuva) i **Opasno** (**Obriši**). **Podešavanja razgovora u Erevosu**, u njegovom dijelu za Erevos, otvara podešavanja tog razgovora: poruke koje nestaju, kako stižu, šta vide, njegov sigurnosni broj. Njegova fotografija može biti i **Fotografija njegovog razgovora u Erevosu**, ona koju si dao tom razgovoru.
- [~] **Gdje razgovarate:** na kontaktu prvo dolazi njegov razgovor u Erevosu i SMS njegovog broja, zatim razgovori
  spojeni s njim, svaki s **Poruka**, i svaki jednom riječju kaže kako čuva tvoje poruke: **Šifrirano**, **Nije
  šifrovano**, ili da ih sama usluga čita. **Utišaj** na vrhu utišava njegov razgovor u Erevosu.
- [+] **Na drugim mrežama:** na kontaktu, ili na bilo kojem razgovoru dugo pritisnutom na početnoj, pod **Ista
  osoba drugdje**, **Spoji njihov razgovor** pokazuje tvoje druge razgovore, Erevosove i one na SMS, XMPP, Nostr, Matrix,
  Telegram, Signal, Session i Messenger; dodirni **To je ta osoba** na njihovom, i pojavi se pod **Na drugim
  mrežama**, s **Poruka** da pišeš tamo. Svaki razgovor se spaja sa svakim drugim, i spojen s jednim razgovorom
  osobe, spojen je sa svima. Samo ti ih spajaš: Erevos to nikad ne radi zato što ime, fotografija ili broj izgledaju
  isto. Svaki razgovor zadržava svoju mrežu i svoje ključeve, pa ih provjeri u tom razgovoru; ništa se ne šalje
  jednom mrežom za drugu. **Nije** to poništava.
  Razgovor već spojen s nekim drugim pokazuje, pre izbora, šta dolazi s njim; **Nije** vraća obe osobe kakve su bile.
  Bez druge uključene mreže, uključi jednu u **Moduli**.
  SMS razgovor s jednim od brojeva same kartice kontakta, baš tim, njen je razgovor: sam se spaja s karticom, kao što
  su SMS poruke Erevos kontakta u njegovom razgovoru, a **Nije** ga drži odvojeno. Broj koji je na više kartica ne spaja se sam ni s jednom.
- [+] **Prije spajanja:** **To je ta osoba** prvo pokazuje šta spajanje pravi, jednu karticu i koliko načina, a **Spoji u jednu karticu** ih spaja; **Otkaži** ih ostavlja odvojeno.
- [+] **Jedan razgovor po osobi:** razgovori spojeni s jednom osobom vide se na početku kao jedan red, onaj koji se
  posljednji pomaknuo, sa znakom svoje mreže na slici; prikačivanje, arhiviranje, utišavanje i označavanje važe za
  svaki njen razgovor. Dodirni ga, i svaka njena poruka, iz svake mreže, vidi se na jednom mjestu, svaka sa svojom
  mrežom iznad, a njeni razgovori su pročitani. **Ide preko** kaže preko koje mreže ide ono što pišeš: one njene
  posljednje poruke, a dodir na nju je mijenja. **Pošalji** šalje tekst tamo, kao što taj razgovor šalje; datoteke,
  glasovne poruke, odgovore i poruku koja sama nestaje šalješ u svakom razgovoru, koji se otvara dodirom na poruku.
  Ako ne ode, tvoje riječi ostaju ovdje. Razgovor zaključan vlastitim PIN-om ostaje svoj red i izvan jednog prikaza, a
  razgovori skrivenog mjesta nikad se ne spajaju.
  Izgleda kao svaki razgovor, sa svojim oblačićima i danima, i otvara se na najnovijoj poruci. Spaja se i SMS razgovor
  s jednim brojem, pa se njeni razgovori spajaju u svakoj kombinaciji; tekst koji ide preko SMS-a otvara njen SMS
  razgovor s tvojim riječima, da ga pošalješ tamo.
- **Novi kontakt** i **Uredi:** ime i prezime, firma i radno mjesto, onoliko brojeva, e-mail adresa i adresa koliko
  vam treba, svaki sa svojom vrstom (**Mobilni**, **Kuća**, **Posao**, **Ostalo**), rođendan (dan/mjesec/godina, ili
  dan/mjesec) i bilješka. Novi kontakt čuva se **Samo na ovom telefonu** ili na nalogu s kojim telefon sinhronizuje
  kontakte (Google), kako izaberete. Ono što Erevos ne prikazuje od kontakta, kao što su posebni podaci druge
  aplikacije, ostaje kakvo je bilo.
- **Fotografija:** dodirnite sliku na vrhu kontakta za **Izaberi fotografiju** iz fotografija telefona, **Snimi
  fotografiju** kamerom ili **Ukloni fotografiju**. Izrežete je u kvadrat, a Erevos je ponovo iscrtava, pa se ne
  čuva ništa što je fotografija govorila osim same slike (mjesto, telefon). Čuva se s kontaktom u Androidovim
  kontaktima, gdje je telefon prikazuje kad ta osoba zove.
- **Melodija zvona:** na kontaktu, **Izaberi melodiju** otvara Androidov vlastiti birač, sa zvukovima telefona i
  onima koje ste dodali; telefon zvoni njome kad taj kontakt zove. **Zadana melodija zvona** tamo vraća vlastitu
  melodiju telefona.
- **.vcf datoteke:** **Uvezi iz .vcf datoteke** u meniju ekrana Kontakti čita vCard datoteku koju je sačuvao neki drugi
  telefon ili aplikacija (bilo koju njenu verziju, i one sa starih grčkih telefona) i čuva one kojih još nema među vašim
  kontaktima, s njihovim fotografijama: **Samo u Erevosu**, izabrano na početku, zapečaćene u ovom prostoru (niže), ili,
  kako izaberete pod **Sačuvano u**, u Androidovim kontaktima, **Samo na ovom telefonu** ili na nalogu, i s njihovim
  grupama, gdje ih vidi svaka aplikacija kojoj je dopušteno čitati kontakte. **Sačuvaj kao .vcf datoteku** tamo čuva
  prikazane kontakte (sve, favorite, grupu ili ono što je pretraga pronašla) kao jednu datoteku, u folderu koji
  izaberete; na kontaktu čuva samo taj jedan. Datoteka je izvan Erevosa i nije zapečaćena: svako ko je ima može
  pročitati kontakte.
- **QR kodovi:** **QR kod** na kontaktu prikazuje njegov vCard kao QR kod, koji kamera drugog telefona čita kao
  kontakt za dodavanje: njegovo ime, brojeve, e-mail adrese, adrese i bilješku, bez fotografije (duga bilješka ili
  mnogo adresa izostavljaju se da stane). Svako ko ga vidi može ga pročitati. **Pročitaj QR kod kontakta** u meniju
  čita kod s fotografije koju snimite ili izaberete, ovdje na telefonu, i s njim započinje novi kontakt, koji se čuva
  tek kad ga sačuvate. Nečiji {=Erevos} QR kod započinje kontakt s njegovim {=Erevos} ID-om.
- **Duplikati:** **Pronađi duplikate** u meniju navodi kontakte koji izgledaju kao ista osoba sačuvana dvaput: isto
  ime (njegove riječi bilo kojim redom), broj ili e-mail. **Spoji** zadržava najpotpuniji od njih, sa svim brojevima,
  e-mail adresama i adresama ostalih, njihovim bilješkama, i njihovom fotografijom, melodijom, zvjezdicom i grupama
  kad on to nema, a ostale briše; **Spoji sve** to radi za svaki skup. **Nisu isti** skriva skup dok ponovo ne
  otvorite popis.
- **Rođendani:** dugme **Rođendani** ispod pretrage navodi kontakte s rođendanom, prvo sljedeći, s brojem preostalih
  dana i godinama koje osoba puni. **Podsjetnici za rođendane** u meniju (na početku isključeni) postavljaju obavijest
  ujutro na svaki od njih, od 9:00, čak i kad je Erevos zatvoren; na zaključanom ekranu kaže samo da je nečiji
  rođendan. To su samo rođendani kontakata telefona, nikad kontakata koji se čuvaju samo u Erevosu.
- **Kontakti sa SIM kartice** u meniju čita kontakte sa SIM kartica telefona i kopira one kojih još nema na telefonu
  (na početku su svi izabrani) u Androidove kontakte, samo na ovom telefonu ili na nalog. SIM kartica zadržava svoje.
- **Samo u Erevosu:** pod **Sačuvano u** novi kontakt može se umjesto toga čuvati **Samo u Erevosu**: zapečaćen u
  ovom prostoru kao i njegovi razgovori, nikad u Androidovim kontaktima, pa ga nijedna druga aplikacija ni nalog ne
  vide, a druge aplikacije prikazuju samo njegov broj; Erevosov ekran za pozive prikazuje njegovo ime dok je Erevos
  otključan. Na popisu ima lokot, a dugme **Samo u Erevosu** prikazuje samo njih.
  **Čuvaj samo u Erevosu** na kontaktu telefona premješta ga unutra, s fotografijom i zvjezdicom, i briše ga iz
  kontakata telefona; **Premjesti u kontakte telefona** ga vraća van. Njegova fotografija zapečaćena je s njim.
  Grupe, melodije zvona i podsjetnici za rođendane pripadaju Androidu, pa on ništa od toga nema. Poziv{~ ili SMS} prema
  njemu i dalje ide preko telefona i prikazuje se u zapisniku poziva{~ i SMS porukama} telefona kao i svaki drugi.
  Erevosova rezervna kopija sadrži te kontakte, zapečaćene.
- **U skrivenim razgovorima:** **Kontakti** na vrhu otvorenih skrivenih razgovora navodi njihove vlastite kontakte,
  koji se čuvaju samo tamo i zapečaćeni su s njima: ne prikazuju se nigdje drugdje, čak ni u kontaktima prostora, a
  ekran ne prikazuje ništa kad se skriveni razgovori zatvore. Novi kontakt tamo je uvijek njihov. Kontaktu se može dati
  fotografija, jer skriveni razgovori ostaju otvoreni dok je birate ili snimate. Njihov meni ima samo ono što je
  njihovo: **Uvezi iz .vcf datoteke** zadržava kontakte iz datoteke s njima, zapečaćene, nikad u kontaktima telefona;
  **Sačuvaj kao .vcf datoteku** čuva prikazane, ili jedan na njegovoj kartici, u folderu koji izaberete (izvan
  Erevosa i nešifrirano); **Pročitaj QR kod kontakta** započinje jedan od njihovih kontakata. {=Erevos} ID upisan ili
  pročitan tamo dodaje osobu u skrivene razgovore, nikad u razgovore prostora. Poziv nekom od njih preko aplikacije
  za telefon zatvara skrivene razgovore kad je Erevos van ekrana više od 30 sekundi, i prikazuje se u njenom zapisniku
  poziva.
- **{=Erevos} ID:** {=Erevos} ID kontakta je link za kontakt koji prikazuje njegov {=Erevos}, pod **Kopiraj moj link za
  kontakt** ili kao njegov QR kod. Na kartici kontakta, ili pod **{=Erevos} ID** kad ga pišete, zalijepite ga ili ga
  pročitajte sa **Snimi QR kod** ili **Izaberi fotografiju QR koda**: **Dodaj u Erevos** (ili **Sačuvaj**) dodaje
  osobu u vaše Erevos razgovore, koji se otvaraju s njom, i povezuje kontakt s njom, a razgovor preuzima ime kontakta
  ako nema vlastito. Kontakt koji je Erevos kontakt prikazuje početak njegovog ključa kao **{=Erevos} ID**.
- **Erevos kontakti:** kontakt koji je ista osoba kao jedan od Erevos kontakata vaših razgovora prikazuje se s njim
  kao jedna kartica: preko broja povezanog s njim u Erevosu, preko njegovog {=Erevos} ID-a, ili sa **Izaberi iz mojih
  {=Erevos} razgovora** na njegovoj kartici, veza zapečaćena u prostoru, nikad u Androidovim kontaktima (**Nije ovaj
  Erevos kontakt** to poništava). Kartica tada ima **Razgovaraj u {=Erevos}u**, **Pozovi** i **Video**, šifrirano s kraja na kraj
  preko Erevosa umjesto preko telefonske kompanije. Kontakt iz razgovora koji nije nijedan kontakt ima vlastitu
  karticu, gdje **Dodaj u kontakte** pravi kontakt, a **Poveži s jednim od mojih kontakata** ga povezuje s
  onim koji imate, čija ga kartica tada prikazuje; dugme **Erevos kontakti** navodi ih sve. Na popisu, zeleni štit pored kontakta znači da ste ga proverili uživo [sigurnosnim brojem](#safety), pa je to sigurno ta osoba; kontakt samo s Erevos razgovorom umesto toga pokazuje mali znak razgovora, a njegova kartica kaže kako da ga proverite. Erevos kontakt bez
  vlastitog imena preuzima ime kontakta povezanog s njim, kad se povežu ili kad se otvori kartica tog kontakta; ime
  koje ste mu dali u Erevosu ostaje, a ono koje ste ispraznili tada se vraća iz kontakta. U skrivenim razgovorima to
  su vlastiti kontakti skrivenih razgovora, a njihov razgovor se otvara tamo.
- **Pozivi i poruke:** kartica kontakta navodi {~njegove posljednje pozive iz zapisnika poziva telefona, njegove SMS
  poruke i |}njegove poruke u Erevosu, najnovije prve; dodirnite jedno da {~uzvratite poziv, napišete SMS ili |}otvorite
  razgovor.{~ Pozivi se prikazuju kad dozvolite Erevosu da čita zapisnik poziva (**Prikaži pozive**). Erevos ih samo
  čita da bi ih prikazao i ne čuva nikakvu kopiju.}
- **Druge aplikacije:** **Dodaj u kontakte** druge aplikacije (broj u aplikaciji za telefon, e-mail u pošti) može se
  otvoriti u Erevosu: novi kontakt s onim što je ta aplikacija dala, ili popis na kojem dodirnete kontakt kojem to
  dodajete. Aplikacija koja prikazuje ili mijenja kontakt može ga i otvoriti u Erevosu, iza Erevosove brave. Android
  pita koju aplikaciju da koristi; izaberite Erevos. Aplikacija koja traži da izaberete kontakt, ili broj, e-mail ili
  adresu, dobija samo onaj koji dodirnete, iz kontakata telefona: oni koji se čuvaju samo u Erevosu tamo se nikad ne
  prikazuju.
- **Obriši** uklanja kontakt s telefona, sa svakog naloga na kojem se čuva; kontakt koji se čuva samo u Erevosu, iz
  Erevosa.
- **Grupe:** **Grupe** u meniju ekrana Kontakti (tri tačke) navodi Androidove vlastite grupe, kao što su Porodica ili
  Posao, s brojem članova u svakoj, i pravi nove. Otvorite jednu za **Dodaj kontakte**, uklonite kontakt sa **×**,
  **Preimenuj** je ili **Obriši grupu** (njeni kontakti ostaju). Na kontaktu, **Izaberi grupe** ga stavlja u grupe ili
  vadi iz njih. Dugmad ispod pretrage prikazuju kontakte jedne grupe. Grupa se čuva na nalogu, kao i njeni kontakti:
  kontakt ulazi u nju samo ako se čuva i na tom nalogu.

## Zaključavanje lozinkom {#lock}

Pod **Postavke** → **Privatnost i sigurnost** → **Zaključavanje i druga lozinka**, **Zaključavanje pri otvaranju
Erevosa** ima dva izbora: **Bez zaključavanja** i **Lozinka**.

1. Dodirnite **Lozinka**, upišite je dvaput (najmanje 4 znaka) i dodirnite **Sačuvaj**.
2. Od tada Erevos traži lozinku svaki put kad se otvori, i ponovo nakon 30 sekundi u pozadini. Na Androidu, čim Erevos ode u pozadinu, telefon prekrije njegove ekrane običnim pokrivačem u boji njihove pozadine: ako se vratite u roku od 30 sekundi, pokrivač nestane prije nego što se išta vidi; ako se vratite kasnije, ostaje dok se ne pojavi ekran za lozinku, pa se ništa od prostora ne vidi prije lozinke. Tih 30 sekundi broji sat koji promjena vremena na telefonu ne pomjera. 30 sekundi možeš promijeniti na istom mjestu, pod «Ponovo zaključaj nakon»: odmah, 30 sekundi, 1 minut ili 5 minuta, za cijeli telefon; pokrivač{~, Kolekcija} i imena kontakata prate vrijeme odabrano tamo. Vlastiti PIN razgovora i skriveni razgovori zadržavaju svojih 30 sekundi. Uz **Odmah**, biranje fotografije ili datoteke iz Erevosa i dalje ti daje 30 sekundi, a prozor preko Erevosa, kao kad Android traži dozvolu, ne zaključava ništa.
3. **Promijeni lozinku** je mijenja, a **Zaključaj sada** odmah zaključava Erevos: na Androidu se njegov ekran istog trena prekrije.

- **Rečenica, ne kratak PIN:** ono što proverava lozinku čuva se u skladištu ključeva telefona, pa kopija memorije
  nije dovoljna za isprobavanje lozinki. Ali ko probije bezbednost samog telefona, kao što to rade forenzički alati na
  nekim telefonima, mogao bi da pogađa na svojim računarima, a PIN od 6 cifara, milion kombinacija, pada za nekoliko
  dana. Rečenica od 4 ili 5 reči ne. Ispod kratke nove lozinke, ili PIN-a skrivenih razgovora, Erevos to kaže, i
  prihvata je tek posle **Ipak koristi**. Ko ima rezervnu kopiju i njenu lozinku može iste pokušaje da radi na njoj:
  tamo je kratak PIN najslabiji.
- **Zaključan, a i dalje prima:** kad se Erevos zaključa, ekran za lozinku dolazi ispred otvorenog prostora, koji
  nastavlja raditi iza njega: poruke i pozivi i dalje stižu, sa svojim obavijestima, a poziv se prikazuje preko
  ekrana za lozinku. Njegovi ekrani se zatvaraju, i skriveni razgovori, a ekran za pozive više ne prikazuje imena
  njegovih kontakata. Njegova lozinka ga ponovo otvara; lozinka drugog prostora ga prvo zatvara, ne zadržavajući ništa
  od njega u memoriji.
- [~] **Samo SMS-ovi:** kad je Erevos zaključan, ikona SMS-a, dugme **SMS** na widgetu i obavijest o novom SMS-u i dalje
  traže lozinku, ali zatim otvaraju samo SMS-ove: popis SMS razgovora telefona, svaki u svom redu, same razgovore,
  **Arhivirano**, **Spam** i **Otpad**, te **Novi SMS**. Ništa drugo od prostora se ne vidi. Sve ostalo, kontakt,
  razgovor, **Postavke**, sama ikona Erevosa ili narandžasti lokot **Otključaj sve** na vrhu, ponovo traži lozinku, a
  zatim otvara cijeli prostor. Tako se kod koji je stigao SMS-om može pročitati s nekim pored vas, a ostatak Erevosa
  ostaje zatvoren.
- **Samo kontakti:** na isti način, ikona Kontakata, dugme **Kontakti** na widgetu i obavijest o rođendanu traže
  lozinku, a zatim otvaraju samo kontakte: njihov popis, karticu kontakta (bez vaših razgovora i poziva s njim),
  **Uredi**, grupe, duplikate, SIM karticu i uvoz. **Pozovi** i dalje otvara birač brojeva telefona. Razgovor{~, SMS|},
  **Postavke** ili narandžasti lokot **Otključaj sve** na vrhu ponovo traži lozinku, a zatim otvara cijeli prostor.
  Druga ikona, widget ili obavijest, kad su otvoreni {~samo SMS-ovi ili |}samo kontakti, traži lozinku kao kad je Erevos
  zaključan, a zatim otvara ono što označava: ikona Kontakata samo kontakte, {~ikona SMS-a samo SMS-ove, |}sama ikona
  Erevosa cijeli prostor.

- **Vidjeti šta kucate:** svako polje za lozinku, PIN ili token, ovdje i svuda u Erevosu, ima oko na kraju: dodirnite
  ga da vidite šta kucate, i ponovo da se sakrije. Ponovo je skriveno svaki put kad se polje iznova pojavi, a na
  Androidu se od tastature traži da to ne pamti.
- **Pogrešne lozinke:** nakon 5 pogrešnih pokušaja, svaki sljedeći vas tjera da čekate, prvo 30 sekundi, a svaki put
  dvaput duže, do jednog sata. Broj pokušaja ostaje i nakon ponovnog pokretanja. Čekanje se mjeri vlastitim satom
  telefona od njegovog uključivanja, koji niko ne može postaviti, pa ga pomjeranje datuma i vremena unaprijed ne
  prekida; ako se telefon isključi i ponovo uključi tokom čekanja, čeka ponovo od početka, jer se vrijeme koje je već
  proteklo ne može znati. U web-aplikaciji i na računaru ide isto dok god Erevos ostaje otvoren, a počinje ponovo od
  početka kad se Erevos opet otvori. Tačna lozinka prekida čekanje, ali ne briše pogrešne pokušaje prije nje: zaboravljaju se jedan po jedan, jedan za svaki sat bez novog pogrešnog pokušaja. Nakon što se telefon isključi i uključi, za to se računa samo vrijeme otkad je uključen; u web-aplikaciji i na računaru, datum i vrijeme između dva otvaranja.
- **Uzorak:** pored **Lozinka** na ekranu za zaključavanje. Uključite ga ovdje, pod **Uzorak**, svojom lozinkom, i
  nacrtajte ga dvaput: otvara ovaj prostor, i kad se Erevos sam zaključa. Drugi, postavljen u skrivenim razgovorima,
  otvara samo njih (vidi [Skriveni razgovori](#hidden)): svaki otvara svoje, u istom polju, a bez postavljenog se ne
  otvara ništa. Nakon što se Erevos ili telefon pokrene, prvo jednom ide lozinka ili otisak prsta. Ko vas gleda dok ga
  crtate, ili pročita tragove na staklu, može otvoriti Erevos: gdje je to previše, ostavite ga isključenim.
  Uklanjanjem zaključavanja uklanja se i on, a sigurnosne kopije ga izostavljaju.
- **Šta je zapečaćeno:** kontakti svakog prostora, ključevi njegovih razgovora, njegove poruke, postavke servera i
  izgled čuvaju se na telefonu zapečaćeni ključem koji otvara samo njegova lozinka. Ako telefon više ne daje Erevosu ključeve koje je čuvao u spremištu ključeva telefona, kao što se može desiti nakon ažuriranja sistema, Erevos ne počinje sam kao nov: kaže **Erevos ne može pročitati svoje ključeve**, ništa ne zapisuje, a **Nastavi** vodi u podešavanje, gdje se može vratiti rezervna kopija.
- **Popis odmah:** početni ekran čuva zapečaćenu kopiju svojih prvih redova, pa se popis prikaže čim se prostor
  otvori, a zatim se ažurira. Uvijek je iste veličine, pa nikome ne govori koliko ima razgovora ni koji se prostori
  koriste, i nikad ne sadrži ono što je rekla poruka koja nestaje.

**Zašto:** svaka isprobana lozinka namjerno košta vremena i mnogo memorije (PBKDF2, zatim Argon2id), kako onaj ko
kopira ono što telefon čuva ne bi mogao brzo isprobavati lozinke; a neko ko drži telefon čeka duže nakon svakog
pogrešnog pokušaja. Brojač je jedan za cijeli telefon, čuva se i nakon ponovnog pokretanja, jer ekran za lozinku
dolazi prije nego što se otvori bilo koji prostor, a čekanje se mjeri tamo gdje ga pomjeranje sata ne može skratiti.

> Ne postoji način da se vrati zaboravljena lozinka: ne čuva se ništa što bi moglo otvoriti podatke bez nje. Samo
> otisak prsta ili lice, dok je uključeno, i dalje otvara prvi prostor (pogledajte ispod).

### Praćenje u linkovima

U **Podešavanja** → **Privatnost i sigurnost** → **Praćenje u linkovima** linkovi gube, prije nego što se otvore i
prije nego što ode poruka s njima, ono što samo bilježi gdje su kliknuti ili podijeljeni: utm_…, fbclid, gclid i
slično, i nekoliko onih koji prate samo na nekim sajtovima (si na YouTubeu, na primjer). Stranica je ista bez njih, i
ništa drugo u linku se ne mijenja. Uključeno je dok ga ne isključiš, za cijeli telefon; isključeno, linkovi se
otvaraju i šalju kako su napisani.

### Kako me vidi onaj tko vodi server

U **Podešavanja** → **Privatnost i sigurnost** → **Kako me vidi onaj tko vodi server** možeš ovom telefonu dati nekoliko riječi, npr. *Moj Pixel*, za onoga tko vodi server koji koristiš, da razlikuje tvoj telefon od ostalih. Prazno je dok ga ne upišeš; **Upiši model telefona** upisuje model, koji još možeš promijeniti. Idu samo te riječi, samo kad telefon dobije sljedeće mjesto na serveru (pozivnicom, prijavom ili otvorenim mjestom), a server od njih čuva samo slova, brojke, razmake i , . -, pored tog mjesta. Ništa ne ide samo od sebe: ni tvoje ime, ni model telefona. Svaki prostor ima svoje: drugi prostor ih nikad ne šalje sa svojim mjestima. Daj svakom prostoru različite riječi: isti model u dva prostora serveru odaje da su jedan telefon.

### Snimci ekrana

U **Podešavanja** → **Privatnost i sigurnost** → **Snimci ekrana** (Android) biraš kada Erevos ostaje izvan snimaka
ekrana, snimanja ekrana i nedavnih aplikacija, gdje se njegov posljednji ekran tada vidi prazan:

- **Isključeno:** snimci ekrana rade svuda.
- **Sa zaključavanjem lozinkom** (kao prije): u prostoru sa uključenim zaključavanjem lozinkom, i u skrivenim razgovorima u svakom prostoru.
- **Uvijek:** svaki ekran Erevosa, u svakom prostoru, od ekrana lozinke nadalje, i pozivi.

Šta god izabereš, razgovor sa **Blokiraj snimke ekrana** i fotografija za jedno gledanje ostaju izvan njih. Ekran poziva samog telefona takođe prati ovo podešavanje{+, kao i ekran poziva preko Matrixa}. Podešavanje je telefonovo, isto u svakom
prostoru. Na računaru i u web aplikaciji ne postoji.

**Zašto:** bez njega posljednji ekran Erevosa ostaje kao slika u nedavnim aplikacijama dok se Erevos ponovo ne otvori,
pa ko na trenutak drži otključan telefon tamo vidi tvoje razgovore. Podešavanje je isto u svakom prostoru da ne bi
odalo koji se prostor otvorio.

**Aplikacije koje čitaju ekran** (Android), pod **Privatnost i sigurnost**: aplikacija s Androidovom dozvolom Pristupačnosti
može čitati ono što je otvoreno na ekranu, u svakoj aplikaciji, i nikakvo šifrovanje je ne zaustavlja. Erevos pokazuje koje imaju dozvolu, javlja ti za novu,
i uz **Drži Erevos dalje od njih** dopušta da ga čitaju samo one koje kažu da pomažu osobama s invaliditetom.

**Na Windowsu** ista stranica može sakriti prozor Erevosa od snimaka ekrana, snimanja i dijeljenog ekrana. Program koji je već na računaru
i dalje ga može pročitati na druge načine.

### Otisak prsta ili lice

Na Androidu 11 i novijem, s otiskom prsta ili licem podešenim u postavkama telefona, Erevos se može otvarati i njime.
Isključeno je dok to ne uključite.

1. S uključenim zaključavanjem lozinkom, pod **Otisak prsta ili lice** dodirnite **Uključi**.
2. Upišite lozinku prostora u kojem ste, dodirnite **Uključi** i dodirnite senzor (ili pogledajte telefon).
3. Od tada ekran za lozinku ima dugme **Otisak prsta ili lice**. Lozinka uvijek radi, a
   **Isključi** to isključuje. Dugme je tu čim se pojavi ekran za lozinku.

- **Samo prostor prve lozinke:** otisak prsta nikad ne otvara prostor druge lozinke, ni skrivene razgovore. Uključen
  u prostoru koji otvara druga lozinka, ne otvara ništa: prvi put kad se isproba, sam se isključuje, a lozinka otvara
  Erevos. Postavka izgleda isto u svakom prostoru.
- **Pod prisilom:** neko ko vas drži može vam pritisnuti prst na telefon, ili ga prinijeti vašem licu. Ako se to može
  desiti, držite ovo isključenim: tada mu treba lozinka, a vi mu možete dati drugu.
- **Kako se čuva:** ključ prvog prostora zapečaćen je ključem u sigurnom hardveru telefona (Android Keystore) koji
  radi samo odmah nakon jake provjere otiska prsta ili lica, jednom za svaku upotrebu. Taj ključ se čuva u sigurnom
  području telefona, a ne u njegovom zasebnom sigurnosnom čipu, ako ga ima, kako bi Android odmah tražio prst ili
  lice: čip počinje svaku upotrebu s malim kašnjenjem, a prst ili lice se u svakom slučaju provjerava u sigurnom
  području. Ključ koji je napravio stariji Erevos možda je još u čipu: jednom isključite ovo i ponovo uključite, za
  novi ključ. Dodavanje ili uklanjanje otiska prsta ili lica tjera Android da odbaci taj ključ: tada se ovo
  isključuje, i ponovo ga uključujete. Ključ koji prestane raditi na neki drugi način također ovo isključuje, nakon
  tri pokušaja zaredom u kojima se nije mogao upotrijebiti. Ako samo telefon tada nije odgovorio, ostaje uključeno i ovaj put se traži lozinka. Zašto se isključilo piše u **Zapisu za testiranje**. Ništa ne napušta telefon.
- **Kad opcija nedostaje:** ako telefon Erevosu ne nudi otisak prsta ni lice, ekran s lozinkom (ako ste ga uključili) i
  **Otisak prsta ili lice** u zaključavanju kažu zašto: ništa nije podešeno, nedostaje sigurnosno ažuriranje, ili telefon
  sada ne dopušta aplikacijama da ga koriste. Ako njegova podešavanja to već dopuštaju, isključite to tamo i ponovo
  uključite. Erevos zbog toga ništa ne isključuje, a dugme se vraća čim ga telefon ponudi. Ako ste u međuvremenu dodali ili
  uklonili otisak ili lice, uključite ga ponovo.
- **Kad telefon odbije ključ:** ključ više ne traži i da telefon bude otključan: na nekim telefonima
  Keystore je smatrao telefon zaključanim dok je bio otvoren, i odmah odbijao čak i novi ključ. Ako Erevos stalno
  kaže da mu telefon nije dao da koristi ključ, otvori lozinkom i jednom isključi i ponovo uključi otključavanje
  otiskom ili licem: novi ključ nastaje bez tog pravila. Do tada, ponovno pokretanje telefona to riješi na neko vrijeme. Kad telefon odbije ključ napravljen ranije, kao nakon Smart Locka, Erevos nakon lozinke nudi **Obnovi ključ**: jedan dodir, telefon jednom ili dvaput traži otisak ili lice, a novi ključ radi svaki put; ono što otvara ostaje isto.
- **Koje lice:** lice se računa samo tamo gdje Android ocjenjuje svoje otključavanje licem kao jako, kao na Pixelu 8 i
  novijim; drugdje je to otisak prsta.
- **Pogrešne lozinke** se broje kao i prije: otisak prsta ne mijenja broj.
- **Ne na računaru ni na webu:** nudi se samo na Androidu. Isključivanje zaključavanja isključuje i ovo.

**Zašto:** prst je lakše iznuditi nego lozinku, a svako čiji prst ili lice telefon poznaje mogao bi ga koristiti, pa
nikad ne otvara prostor druge lozinke ni skrivene razgovore. Uključen u drugom prostoru, čuva ključ koji ne otvara
ništa, istog oblika, pa ono što je sačuvano ne pokazuje u kojem je prostoru uključen.

## Druga lozinka {#second}

Ako vas neko prisili da otvorite Erevos, upišite drugu lozinku umjesto svoje. Ona otvara zaseban, prazan Erevos s
vlastitim kontaktima, serverom i izgledom. Vaši pravi razgovori ostaju skriveni, i ništa u aplikaciji ne pokazuje da
postoje.

1. S uključenim zaključavanjem lozinkom dodirnite **Postavi drugu lozinku**.
2. Upišite je dvaput i dodirnite **Sačuvaj**. Mora se razlikovati od vaše vlastite lozinke.

- **Izgled:** drugi prostor počinje s izgledom prostora u kojem je postavljen, kako se ne bi isticao.
- **Jedna po jedna:** ponovno postavljanje druge lozinke zamjenjuje prethodnu. **Ukloni drugu lozinku** je uklanja.
- **Iz pretrage:** u otvorenom prostoru upiši lozinku drugog prostora u **Traži razgovore** i pritisni Enter: otvoreni
  prostor se zatvara, ništa od njega ne ostaje, i otvara se drugi, kao sa **Zaključaj sada** i njegovom lozinkom.
  Traje jednako dugo što god upišeš, pa vrijeme ne pokazuje postoji li drugi prostor. Pogrešna lozinka, ili lozinka
  otvorenog prostora, samo je pretraga; lozinka za paniku radi samo na ekranu lozinke.
- **Premještanje razgovora tamo:** u **Detalji** razgovora dodirni **Premjesti u drugi prostor**, upiši lozinku drugog
  prostora i dodirni **Premjesti**. Razgovor ide tamo sa svojim porukama, imenom, slikom i izgledom, te razgovorima
  uvezenim u njega, šifriran ključem tog prostora, a taj prostor ostaje zatvoren. Sigurnosni broj ostaje isti, a
  telefonu te osobe odmah se javlja da od sada piše tamo. Stavka se vidi u svakom prostoru, a lozinka se provjerava kao
  u pretrazi: pogrešna, ili lozinka otvorenog prostora, ne premješta ništa. Razgovor s nekim s kim drugi prostor već ima
  svoj razgovor ostaje gdje jest. Tko pročita drugi prostor forenzičkim alatom mogao bi vidjeti da je razgovor došao
  odnekud drugdje: njegov kontakt ga i dalje zna po ključu ovog prostora.
  Ako taj prostor još nema server, Erevos nudi server ovog prostora: **Premjesti sa serverom ovog prostora** premješta
  razgovor i daje tom prostoru ovaj server da ga zadrži, a server tada može znati da su oba prostora na jednom telefonu.
- **Diskrecija:** radi privatnosti, aplikacija nikad ne pokazuje je li postavljena druga lozinka. U web-aplikaciji s
  uključenim obavijestima dok je Erevos zatvoren, broj na ikoni Erevosa ostaje dok je Erevos zatvoren: ako se ne slaže
  s prostorom koji otvarate, može nagovijestiti drugi (**Broj na ikoni** to isključuje).{~ Na Androidu i ono što je
  kamera snimila dok je Erevos bio zaključan može nagovijestiti drugi prostor dok čeka svoj: vidite **Kamera prije
  lozinke** u [Zbirka](#collection).}

## Popunite drugi prostor {#second-fill}

Prostor koji se otvara drugom lozinkom i u kojem nema ničega može izgledati kao da postoji samo da bi se pokazao.
Nekoliko minuta učini da izgleda korišteno:

1. **Ljudi:** dodajte nekoliko pravih kontakata s kojima vam ne smeta da vas vide, i pišite im povremeno: razgovor bez
   poruka, ili sa svima iz jednog dana, upada u oči.
2. **Izgled:** malo ga promijenite, kao i svatko: pozadinu, boje, svoje ime.
3. **Server:** dajte mu vlastiti, kao prvom prostoru{~, i stavite nekoliko fotografija u njegovu Zbirku}.
4. **Koristite ga:** otvarajte ga povremeno, da mu najnovije poruke ne budu sve stare.

- **Ništa što vodi do drugog:** ne isti kontakti, nijedan razgovor koji govori o drugom prostoru, nijedna lozinka
  zapisana u njemu.
- **Premještanje razgovora tamo** (vidite [Druga lozinka](#second)) odmah ga popunjava, uz ono što to govori
  forenzičkom alatu.

**Zašto:** tko vas prisili da otvorite Erevos i nađe ga praznog možda neće povjerovati; onome koji izgleda živo, hoće.

## Skriveni razgovori {#hidden}

Svaki prostor ima 4 mjesta za skrivene razgovore, od kojih se svako otvara samo vlastitim PIN-om, i nikad se ne
prikazuju među vašim ostalim razgovorima. Nigdje za njih nema dugmeta. Svako mjesto može sadržavati jedan razgovor ili
više njih, pa 2 prostora imaju 8 mjesta.

**Zašto:** svako mjesto već ima vlastiti PIN, pa razgovor sam na jednom mjestu ima vlastiti ključ, a mjesto može
sadržavati i više razgovora pod jednim PIN-om. Broj mjesta je fiksan iz dva razloga:

- **Da se ništa ne vidi.** Sva 4 mjesta postoje od prvog pokretanja, popunjena nasumičnim podacima dok se ne koriste.
  Onaj ko vas natjera da otvorite telefon, ili kopira ono što on čuva, ne može saznati imate li skrivene razgovore, ni
  koliko. S ključem za svaki razgovor, zapečaćene datoteke rasle bi sa svakim novim skrivenim razgovorom i odale bi
  koliko ih ima.
- **Da ostane brzo.** PIN upisan u pretragu isprobava se na svakom mjestu, a svaki pokušaj je namjerno spor
  (Argon2id, koji uzima mnogo memorije i vremena, kako se PIN-ovi ne bi mogli brzo pogađati). S 4 mjesta otvaranje
  ostaje kratko i uvijek traje jednako, pa ni vrijeme ne govori koliko se mjesta koristi.

Broj se kasnije može povećati bez ikakvog gubitka, uz cijenu malo sporijeg otvaranja; smanjenje bi obrisalo ono što
sadrže uklonjena mjesta.

1. Pokrenite mjesto na jedan od dva načina: pod **Postavke** → **Privatnost i sigurnost** → **Skriveni razgovori**
   izaberite od **Mjesto 1** do **Mjesto 4**, dodirnite **Postavi PIN skrivenih razgovora**, upišite ga dvaput i
   dodirnite **Sačuvaj**; ili otvorite **Detalji** razgovora, dodirnite **Premjesti u skrivene razgovore**, upišite PIN od 6 ili više znakova (novi PIN traži šest; ranije postavljeni i dalje otvara), dodirnite **Novi skriveni razgovori**, izaberite mjesto, a zatim **Pokreni i
   premjesti**. Zapamtite koja mjesta koristite: radi privatnosti, Erevos ne može reći koja su slobodna.
2. Da ih otvorite, upišite PIN u **Traži razgovore** na početnom ekranu i pritisnite Enter (tipku za pretragu na
   tastaturi). Ili zadržite prst na **Dodaj kontakt** trenutak: otvara se polje za PIN, uz kratku vibraciju na Androidu, isto u svakom prostoru;
   upišite ga i dodirnite **Otvori**. Otvara se samo mjesto s tim PIN-om. Pogrešan PIN je samo pretraga, ili samo
   zatvara polje: ništa se ne dešava.
3. Otvaraju se s naslovom **Skriveni razgovori**, s **Kontakti** i **Promijeni PIN** na vrhu, i navode svoje razgovore
   i grupe kao što početni ekran navodi vaše: najnovije prve, svaki s onim što je posljednje rečeno, kada i koliko ih
   nije pročitano. Dodirnite jedan da ga otvorite. Strelica nazad ih zatvara.
4. Da premjestite drugi razgovor na neko mjesto, otvorite njegove **Detalji**, dodirnite **Premjesti u skrivene
   razgovore**, upišite PIN tog mjesta i dodirnite **Premjesti**. Razgovor napušta vaš popis sa svojim porukama,
   imenom, slikom i izgledom, te razgovorima uvezenim u njega, a njegov sigurnosni broj ostaje isti. Telefonu te
   osobe odmah se javlja da od sada piše u skrivene razgovore; poruka koju pošalje upravo u tom trenutku možda neće
   stići.
5. Da vratite razgovor među razgovore prostora, otvorite ga u skrivenim razgovorima, zatim njegove **Detalji**,
   dodirnite **Vrati u moje razgovore** i **Premjesti**. Ide sa svojim porukama, imenom, slikom, izgledom i uvezenim
   razgovorima, a njegovom telefonu se javlja kamo da piše.

- **Jedan razgovor, gdje god bio:** razgovor premješten u skrivene ostaje jedini razgovor koji imaš s njima, s istim ključem. Ako ih ponovo dodaš u svoje razgovore, pišu samo tamo, i skriveni razgovor više ništa ne prima od njih; ako ga vratiš dok tamo već imaš razgovor s njima, dva postaju jedan, i Erevos prvo pita. Za skriveni razgovor odvojen od drugog, dodaj ih iz skrivenih razgovora: ima vlastiti ključ. U grupama u kojima ste tada zajedno prikazuju se po imenu koje imaju u grupi i ne predlažu se kao kontakt: njihov red izgleda kao red člana ispod kog ste dodirnuli **Nije potrebno**.
- **Server, Nostr i telefoni u blizini:** skriveni razgovori imaju vlastiti red na serveru i vlastite ključeve. Dok su
  otvoreni, ili primaju i zatvoreni, stižu i do telefona kontakta u blizini, kao vaši ostali razgovori (pogledajte
  [Razgovor s telefonom u blizini](#nearby)), ali ih drugi telefoni nikad ne nose, i nikad ne idu preko LoRa{~ ni SMS-om}. Bez servera, njihov link za kontakt kaže gdje čitaju na Nostru, s ključem samo tog mjesta, a
  tekstovi idu tamo, kao s telefona bez servera; za fotografije, glasovne poruke, pozive i grupe potreban je server. Dok
  su zatvoreni, njihove poruke čekaju na serveru, ili na Nostru dva dana, osim ako je uključeno **Primanje dok su
  zatvoreni**.
- **Primanje dok su zatvoreni:** prekidač na vrhu svakog mjesta. Kad je uključen, njegovi skriveni razgovori primaju
  kao i vaši ostali razgovori dok je prostor otvoren, bez obzira na to koji je ekran prikazan i s Erevosom u
  pozadini: njihovi kontakti odmah vide da je poruka stigla, obavijest kaže samo „New message“, na Androidu poziv zvoni
  s „Incoming call“ i bez imena (na ekranu poziva, **Javi se** ga prima bez PIN-a, na ekranu bez imena i lica, a skriveni razgovori ostaju zatvoreni{+ (Matrix poziv prvo traži PIN, jer njegov ekran pokazuje imena)}; mali znak, PIN i **Poveži** ih otvaraju i tu odgovaraju), a podsjetnik iz njihovog Razgovora sa sobom prikazuje obavijest koja kaže samo **Reminder**. Ono što im
  stigne preko Nostra tada se također čita{+, a njihovi vlastiti Matrix, XMPP i Nostr računi ostaju povezani (pogledajte
  dolje)}. Poziv koji se završio prije nego što ste ih otvorili, ili je predugo zvonio, prikazuje se kao propušten. Ništa
  od njih se nigdje ne prikazuje dok ih PIN ne otvori. Novo mjesto počinje s ovim uključenim; mjesta postavljena ranije
  ostaju kakva su bila dok to ne uključite. Za to se ključ mjesta čuva šifriran s prostorom, među nasumičnim ključem za
  svako drugo mjesto, pa otvaranje prostora ne pokazuje koja mjesta primaju, ni koja su postavljena. Ali onaj ko otvori
  prostor i kopira ono što telefon čuva mogao bi otvoriti i to mjesto, bez PIN-a: PIN ih tada skriva od pogleda onoga ko
  drži telefon, ali ne i od forenzičkog alata. Kad je isključen, njihov ključ je samo iza PIN-a, a njihove poruke čekaju
  na serveru dok ih ne otvorite. Rezervne kopije zadržavaju prekidač.
- **Tačka za nepročitano:** uz uključeno **Primanje dok su zatvoreni**, prekidač ispod toga (isključen, osim ako ga
  uključite). Uključen, dok neki od razgovora ili grupa tog mjesta ima nepročitanu poruku{+, ili je neki od njegovih
  vlastitih Matrix, XMPP ili Nostr razgovora dobio poruku otkad ste ga zadnji put otvorili}, mala tačka se pojavi na
  lupi u **Traži razgovore** na početnom ekranu: nikad koliko, ni gdje. Nestaje čim ih pročitate. Ko vidi razgovore
  prostora vidi i nju, i može pretpostaviti da postoje skriveni razgovori. Mjesta koja imaju samo **Javi kad stigne
  poruka** nemaju tačku: prekidač bi se morao čuvati tamo gdje ga prostor može pročitati.
- **Svjetlo ili tačka na ekranu za zaključavanje:** uz uključeno **Primanje dok su zatvoreni** i zaključavanje
  lozinkom, još dva prekidača, svaki isključen dok ga ne uključite, kažu na ekranu za zaključavanje da neki od
  razgovora ili grupa mjesta ima nepročitanu poruku. **Svjetlo na ekranu za zaključavanje** daje svjetlu iza logotipa
  drugu boju i ono dolazi zdesna: stranac ne vidi ništa čudno, ali ko dobro poznaje Erevos može to pogoditi. **Tačka
  na ekranu za zaključavanje** pokazuje malu tačku pored **Uzorak**, vidljivu svakome ko pogleda zaključani telefon.
  Nijedno ne kaže koliko, ni gdje, i oboje nestaju čim ih pročitate. Čitač ekrana izgovara tačku, ne svjetlo. Nakon
  što se Erevos ili telefon pokrene, ne pokazuju ništa dok Erevos jednom ne otvorite njegovom lozinkom.
- **Zatvaraju se sami** kad je Erevos bio u pozadini više od 30 sekundi, kao što se vlastiti PIN razgovora ponovo
  zaključava, ali ne tokom poziva, ni dok za njih birate fotografiju ili datoteku ili snimate fotografiju.
- **Dok su otvoreni,** poruka koja stigne pušta zvuk za nove poruke, kao u vašim ostalim razgovorima. S Erevosom u
  pozadini prije nego što se zatvore, obavijest kaže „New message“ samo ako je za to mjesto uključeno **Primanje dok
  su zatvoreni** ili **Javi kad stigne poruka**.
- **Kao vaši ostali razgovori:** ono što sada ne može otići čeka, označeno s **Na čekanju**, samo preko njihovog
  servera, ili preko Nostra bez servera (pogledajte **Na čekanju** pod [Razgovor preko servera](#relay)), **Pošalji
  kasnije** radi kao tamo, a razgovor izvezen iz druge aplikacije može se uvesti u detalje skrivenog razgovora
  (pogledajte [Uvezeni razgovori](#import)). I tamo se kontakt može dodati s fotografije njegovog QR koda, snimljene
  ili izabrane dok oni ostaju otvoreni. Svako mjesto ima vlastiti **Razgovor sa sobom**, prvi na svom popisu
  (pogledajte **Razgovor sa sobom i podsjetnici** pod [Prvi koraci](#start)).
- **Grupe:** **Nova grupa**, ispod njihovog popisa, pravi grupu s njihovim kontaktima, kao na početnom ekranu
  (pogledajte [Grupni razgovori](#groups)), a ona se prikazuje na njihovom popisu među njihovim razgovorima. Njeni
  članovi su samo kontakti tog mjesta, a onaj koga iz nje dodate kao kontakt postaje kontakt tog mjesta. Ono što se u
  njoj piše ide samo preko servera tog mjesta, u vlastiti red tamo, nikad na telefon u blizini; dok je mjesto
  zatvoreno, čita se samo s uključenim **Primanje dok su zatvoreni**, a **Javi kad stigne poruka** ga ne broji. Njeni
  pozivi zvone samo dok su skriveni razgovori otvoreni: poziv započet dok su zatvoreni prikazuje se kao propušten.
  Grupa tamo nema vlastiti PIN, i nijedna nije javna.
- [+] **Matrix, XMPP i Nostr:** ispod njihovog popisa, **Matrix**, **XMPP** i **Nostr** otvaraju ekrane tih mreža
  (pogledajte [Matrix](#matrix), [XMPP](#xmpp) i [Razgovori s drugim Nostr aplikacijama](#nostr-chats)) za vlastite
  račune skrivenih razgovora, odvojene od računa prostora: Matrix račun i XMPP račun za prijavu, te Nostr ključ. Prijave
  i ključ čuvaju se šifrovani ključem skrivenih razgovora, i ništa od toga ne vidi se izvan skrivenih razgovora: njihovi
  razgovori su samo u popisu skrivenih razgovora i ne dodaju ništa broju na ikoni Erevosa ni popisu na početnom ekranu.
  Računi se povezuju dok su skriveni razgovori otvoreni, a i dok su zatvoreni ako je **Primanje dok su zatvoreni**
  uključeno, kao što primaju sami skriveni razgovori: tada poruka tamo prikazuje obavijest koja kaže samo „New message“,
  a na Androidu Matrix ili XMPP poziv zvoni s „Incoming call“ i bez imena i javlja se PIN-om kao i njihovi ostali
  pozivi; poziv na koji se ne odgovori na vrijeme prikazuje se kao propušten, a tako i XMPP grupni poziv koji stigne dok
  su zatvoreni. Kad je isključeno, računi se povezuju samo dok su skriveni razgovori otvoreni, a dok su zatvoreni ništa
  ne stiže. Njihovi razgovori zovu kao razgovori prostora, s vlastitog računa skrivenih razgovora; poziv na njega, dok
  su skriveni razgovori otvoreni, zvoni zvukom zvona telefona, ili vlastitim
  zvukom razgovora, i oni ostaju otvoreni dok ne završi. Njihov Matrix račun
  nema **Javi da je stigla poruka**.
- **Povezani uređaji:** ispod njihovog popisa, **Povezani uređaji** povezuje ove skrivene razgovore zasebno s istim
  mjestom na računaru ili u pregledniku, iznutra, odvojeno od prostora i njegovih povezanih uređaja: njihovi
  razgovori, poruke i vlastiti računi idu tamo, a ništa od toga se ne vidi u prostoru (vidi **Skriveni razgovori i
  druge lozinke** pod [Povezani uređaji](#devices)). Nepovezani, nalaze se samo na ovom telefonu.
- **Pregledi linkova** imaju vlastiti prekidač u detaljima skrivenog razgovora, za sve razgovore tog mjesta,
  isključen dok ga ne uključite (pogledajte **Pregledi linkova** pod [Razgovor preko servera](#relay)).
- **Javi kad stigne poruka** (Android): na vrhu mjesta dok je **Primanje dok su zatvoreni** isključeno. Kad je
  uključeno, dok je mjesto zatvoreno obavijest kaže samo „New message“, ili koliko ih je stiglo, kao za ostale
  razgovore, s Erevosom u pozadini ili na ekranu, za svaku poruku jednom, i kad je Erevos bio zatvoren i ponovo
  pokrenut; ono što je stiglo dok je mjesto bilo otvoreno ne daje nijednu kad se zatvori. To što je vaša poruka
  stigla ili pročitana, kucanje i novi ključevi ne daju nijednu, kao ni poziv koji je zvonio (pogledajte **Zvonjava
  poziva kad su zatvoreni**); poziv koji nije zvonio računa se kao poruka. Poruka ili brisanje koje su drugi {=Erevos}
  telefoni prenijeli do servera (pogledajte **Prenose ih drugi telefoni** u [Razgovor s telefonom u blizini](#nearby))
  ne može reći šta nosi, jer telefoni koji ga prenose to ne smiju znati: računa se kao poruka, pa i brisanje
  prikazuje „New message“, a prva poruka razgovora može se računati kao dvije; a poruka poslana bez zvuka oglašava se
  kao i obično (pogledajte **Slanje bez zvuka**). Potrebni su **Primaj i zvoni** i **Javi da je stigla poruka** pod
  **U pozadini**, što prekidač kaže kad nisu uključeni, i server koji čeka (od 18. oktobra 2026); server od prije
  23. oktobra 2026 može samo reći da nešto čeka, pa se tada i za to prikazuje „New message“, jednom dok ne otvorite
  to mjesto. Za to prostor drži red na serveru za svako od svoja 4 mjesta, a oni koji se ne koriste prave se uzalud na
  istom serveru, pa otvaranje prostora ne pokazuje ni jesu li postavljeni skriveni razgovori ni koji, dok god koriste
  server prostora; server se pita samo koliko je poruka stiglo, jer ih broji po bajtu koji svaka nosi (pogledajte šta
  server vidi, iznad), nikad se ne traže same poruke. Onaj ko vidi obavijest i ne nađe ništa novo u vašim razgovorima
  mogao bi pretpostaviti da ih ima još. Nakon što obrišete ili blokirate nekoga u mjestu, prva poruka nekoga novog,
  preko linka za kontakt ili QR koda mjesta, ne pravi nijednu: vidi se kad otvorite mjesto. Rezervne kopije ovo
  zadržavaju.
- **Zvonjava poziva kad su zatvoreni** (Android): ispod **Javi kad stigne poruka**, dok je **Primanje dok su
  zatvoreni** isključeno. Kad je uključeno, dok je mjesto zatvoreno, a Erevos u pozadini ili na bilo kojem ekranu,
  poziv od jednog od njegovih kontakata tjera telefon da zvoni i prikaže „Incoming call“ bez imena, kao što to radi
  poziv iz vaših ostalih razgovora. Na ekranu koji zvoni dodirnite **Javi se** ili mali znak, upišite PIN i dodirnite
  **Poveži** da se javite; **Odbij** zaustavlja zvonjenje. Ko dodirne **Javi se** bez PIN-a, ne stiže dalje od polja za
  PIN. Zvonjenje traje oko 45 sekundi. Potrebni su **Primaj i zvoni** pod **U pozadini**, što prekidač kaže kad nije
  uključeno, i server koji čeka, a koristi vlastiti red na serveru za svako od 4 mjesta, pri čemu se oni koji ne zvone
  prave uzalud na istom serveru, isto kao i obavijest o porukama iznad, pa otvaranje prostora ništa ne
  odaje. Pozivalac samo zvoni na red tamo; sam poziv čeka u vlastitom redu razgovora dok ga PIN ne otvori. Kontakt
  kojeg ste obrisali i dalje može natjerati telefon da zvoni, ali poziv se nikad ne može povezati. Poziv upućen s
  povezanog računara zvoni samo dok su skriveni razgovori otvoreni. Rezervne kopije ovo
  zadržavaju.
- **S ekrana za zaključavanje, uzorkom:** uz uključeno zaključavanje lozinkom, otvorite skrivene razgovore i na vrhu
  dodirnite **Uzorak za ekran za zaključavanje**. Nacrtajte dvaput uzorak od najmanje 8 od 16 tačaka: linija se vidi
  samo prvi put, a onaj koji se lako pogodi se odbija. Od tada na ekranu za zaključavanje dodirnite **Uzorak** i
  nacrtajte ga: ti skriveni razgovori se odmah otvaraju, dok ostatak Erevosa ostaje zaključan, a kad ih zatvorite
  vraća se ekran za zaključavanje. Njihov PIN ostaje i radi kao prije.
- **Šta uzorak pokazuje:** kartica **Uzorak** je na ekranu za zaključavanje svakog Erevosa, postavljen ili ne, i ne
  govori ništa o skrivenim razgovorima. Nikakva linija ne prati prst, a pogrešan uzorak dobija isti odgovor kao onaj
  nacrtan gdje nijedan nije postavljen. Nakon pet pogrešnih, sljedeći čeka 30 sekundi, pa svaki put duže, do jednog
  sata; lozinka za to vrijeme radi.
- **Dva rizika uzorka:** ko vas gleda dok ga crtate može ga i sam nacrtati, a prst na staklu ostavlja tragove koji ga
  mogu odati: poslije obrišite ekran. Otvara ove skrivene razgovore bez vaše lozinke, pa ga ne postavljajte gdje je to
  previše. **Ukloni uzorak**, na istom mjestu, ga uklanja.
- **Kad uzorak ne radi:** nakon što se Erevos ili telefon ponovo pokrene, prvo jednom ide lozinka ili otisak prsta.
  Dok su otvoreni samo skriveni razgovori, za promjenu njihovog PIN-a ili uzorka i za premještanje razgovora unutra
  ili van prvo treba otvoriti Erevos lozinkom. Sigurnosne kopije izostavljaju uzorak: na novom telefonu ga nacrtajte
  ponovo. Uz čitač ekrana, na istom mjestu se postavlja PIN od najmanje 6 znakova za ekran za zaključavanje, koji se
  upisuje pod **Uzorak**. U pregledniku ili na računaru isto rade dugmad **PIN za ekran za zaključavanje** tamo i
  **PIN** ispod tačaka.
- **Novi PIN za mjesto** (iz **Skriveni razgovori** u **Postavke**, ili **Novi skriveni razgovori**) pokreće ga
  prazno i zamjenjuje ono što je bilo u njemu. Da ih zadržite i promijenite samo PIN, otvorite ih i tamo koristite
  **Promijeni PIN**. Svaki PIN mora se razlikovati od ostalih i od lozinke koja otvara Erevos.
- **Pogrešni PIN-ovi u pretrazi** broje se odvojeno od onih na ekranu za zaključavanje: nakon pet, pretrage neko
  vrijeme prestaju pokušavati, tiho, a ekran za zaključavanje nikad ne čeka zbog njih.
- **PIN drži vani onoga ko uzme telefon,** a ne onoga ko kopira ono što on čuva: s forenzičkim alatom na otključanom
  ili rootanom telefonu PIN-ovi se mogu isprobavati bez čekanja. Svaki pokušaj košta Argon2id (mnogo memorije i
  vremena), ali PIN od 4 cifre je samo 10.000 pokušaja. Ako se toga bojite, koristite duži PIN ili nekoliko riječi.
- **Diskrecija:** svaki prostor ima sva 4 mjesta od početka, a ona koja se ne koriste popunjena su nasumičnim
  podacima koji izgledaju kao korišteni, a pretraga svaki put isprobava svako mjesto. Tako se ništa ne vidi o tome
  jesu li postavljeni ikakvi skriveni razgovori, ni koliko.

### Razgovor zaključan PIN-om {#chat-pin}

Razgovor ili grupa može imati vlastiti PIN, odvojeno od skrivenih razgovora: ostaje među vašim razgovorima, ali se
otvara samo svojim PIN-om.

1. Otvorite razgovor, dodirnite **⋮** na vrhu za njegove **Detalji**, a zatim **Zaključaj PIN-om** (u grupi: ime
   grupe na vrhu, a zatim **Zaključaj PIN-om**).
2. Upišite PIN od najmanje 4 znaka dvaput, a zatim **Zaključavanje**.

- **Otvaranje:** traži PIN. Ponovo se zaključava kad ga napustite, otvorite drugi razgovor ili je Erevos van ekrana
  više od pola minute (kao i zaključavanje lozinkom).
- **Iza PIN-a** se ništa od razgovora ne vidi: nijedna njegova poruka ne iscrtava se dok se ne upiše PIN, a sa
  staklom, pozadinom ili vlastitom scenom stila ekran za PIN leži na gustom mrazu koji ništa ne propušta.
- **Na popisu** prikazuje svoje ime s lokotom i **Zaključano PIN-om**, ništa od svojih poruka, ni u pretrazi, u
  **Poruke sa zvjezdicom** ni u **Uvezeni razgovori**. Obavijest kaže samo **New message**, kao za svaki razgovor.
- **Pogrešni PIN-ovi** broje se na telefonu, za sve razgovore odjednom i odvojeno od onih na ekranu za zaključavanje:
  nakon pet, sljedeći pokušaj čeka, svaki put duže.
- **Zaboravili ste PIN?** Ispod PIN-a, gdje prostor ima lozinku, **Zaboravili ste PIN?** ga uklanja lozinkom koja
  otvara prostor. Bez lozinke ništa ga više ne može otvoriti: brisanje kontakta je tada jedini način.
- **U skrivene razgovore:** razgovor koji premjestite u skrivene razgovore nosi svoj PIN sa sobom, koji tamo ništa ne
  traži, jer ih čuva vlastiti PIN skrivenih razgovora. Kad se vrati među razgovore, isti PIN ponovo se traži.
- **Da ga uklonite:** **Detalji** → ponovo **Zaključaj PIN-om**, i upišite njegov PIN.
- **Zna ga samo ovaj telefon,** a svaki povezani uređaj ima vlastiti. Rezervne kopije ga zadržavaju.
- [~] **I {+na Matrixu, XMPP-u, Nostru i }u SMS-u:** {+razgovor na Matrixu, XMPP-u ili Nostru ima **Zaključaj PIN-om** na dnu,
  a }SMS razgovor {-ima **Zaključaj PIN-om** }ispod reda **Običan SMS**, i radi isto: na popisu njegovo ime s lokotom, nijedna njegova poruka u
  pretrazi, a lozinka prostora skida zaboravljeni PIN. **Blokiraj snimke ekrana** je pored, samo na ovom telefonu
  (Android): drugima se ne javlja. Razgovori skrivenog mjesta ne nude ni jedno ni drugo, jer ih čuva njihov PIN i
  izvan snimaka ekrana su dok su **Snimci ekrana** uključeni.

**Zašto:** neki razgovori trebaju ostati tamo gdje jesu, ali ne i biti otvoreni za onoga ko na trenutak drži
telefon. PIN se čuva samo kao njegov Argon2id, pa se ne može pročitati s telefona, a pogađanje je sporo. To je brava
na ekranu, a ne vlastiti ključ: poruke razgovora ostaju šifrirane s ostatkom prostora, a onaj ko kopira ono što
telefon čuva dok je prostor otvoren i dalje bi ih mogao pročitati. Za razgovor koji se ne smije ni vidjeti, koristite
skrivene razgovore.

## Zbirka {#collection}

Zbirka je šifrirano mjesto za vaše fotografije, datoteke i foldere, u svakom prostoru i u svakom skrivenom mjestu, svako sa svojom: ona prostora otvara se samo u prostoru, ona skrivenog mjesta samo u tom skrivenom mjestu, i ništa na telefonu ne govori da neko mjesto ima Zbirku. Njena ikona, dvije slike s sitnom lokotom, nalazi se na početnom ekranu lijevo od lokota i na vrhu razgovora skrivenog mjesta. To je modul, na Androidu, u aplikaciji za računar, u web aplikaciji i na Sailfish OS-u: **Postavke** → **Općenito** → **Moduli**.

- **Unutra:** kartice na vrhu: **Fotografije** u mreži po mjesecima, **Video snimci**, **Muzika**, **Kartice** (kartice koje napravite i .pkpass karte) i ostali **Fajlovi** u popisima, svaka s folderima iznad koji imaju nešto njeno (**Fajlovi** i prazne). **+** snima fotografiju kamerom, koja ide direktno ovamo, a u galeriju ili na Immich samo ako to uključiš (niže), donosi datoteku iz datoteka telefona, do 16 GB, šifriranu dok se čita, bez kopije prije, ili pravi novi folder. Dugo pritisnite da odaberete više, da ih premjestite, pošaljete ili izbrišete; dugo pritisnite folder da ga preimenujete ili izbrišete, čime njegove datoteke ostaju.
- **Šifrirana:** svaka datoteka je šifrirana vlastitim ključem, u dijelovima sa slučajnim nazivima među dijelovima razgovora, pa ništa na telefonu ne razlikuje datoteku Zbirke od fotografije iz razgovora. Samo vlastiti katalog Zbirke, zapečaćen kao razgovori, kaže šta je šta. Zbirka ostaje izvan snimaka ekrana i zatvara se kad se prostor zaključa.
- **Traži ponovo:** gde prostor ima lozinku, Zbirka je traži svaki put kad se otvara, i ponovo kad je Erevos bio napušten duže od 30 sekundi, pre nego što išta pokaže; otisak prsta ili lice takođe rade gde otključavaju Erevos. Pogrešne lozinke se broje kao na ekranu zaključavanja. Zbirka skrivenog mesta ne traži ništa više, jer se skriveni razgovori zatvaraju čim napustite Erevos.
- **Iz razgovora ili druge aplikacije:** dugo pritisnite fotografiju ili datoteku u razgovoru, pa **Spremi u Zbirku**: kopira se u Zbirku mjesta tog razgovora. Iz Dijeljenja druge aplikacije, **Pošalji u** ima **Zbirku** prvu i pita u koji folder; ulazi kakva je stigla, već šifrirana, pa nikad ne leži nešifrirana na telefonu. Može imati do 16 GB; ona veća od 200 MB može ići samo u Zbirku, jer razgovor prima najviše 200 MB.
- **Iz Zbirke van:** fotografija se otvara preko cijelog ekrana, za listanje i zumiranje, s **Pošalji u razgovor**, **Spremi na telefon**, **Informacije** i **Izbriši**. Spremanje na telefon ili otvaranje datoteke drugom aplikacijom izvodi je nešifriranu, a Erevos to kaže unaprijed. Slanje u razgovor ostavlja kopiju u Zbirci. Iz Zbirke skrivenog mjesta datoteke idu samo u razgovore i grupe tog skrivenog mjesta, nikad u one prostora, a Zbirka prostora nikad u skriveno mjesto. Prevucite, ili koristite strelice, za sljedeću ili prethodnu fotografiju; **Projekcija slajdova** gore ih prikazuje jednu za drugom, svake 4 sekunde, do dodira.
- **Iz razgovora:** **+** ispod polja poruke, pa **Zbirka**, otvara Zbirku mjesta tog razgovora: dodirnite fotografije ili datoteke za slanje, pa **Pošalji**, i idu u taj razgovor.
- **Sigurnosne kopije:** sigurnosna kopija sadrži Zbirku s ostatkom telefona. **Postavke** → **Podaci i uređaji** → **Zbirka**, ili tri tačke u Zbirci, mogu ostaviti tu Zbirku izvan kopija napravljenih dok je otvorena: svaka Zbirka ima svoj izbor.
- **Na WebDAV serveru:** u podešavanjima Zbirke, **I na WebDAV serveru** kopira datoteke te Zbirke kakve jesu, i dalje šifrovane, u folder na serveru koji izabereš, Nextcloud, ownCloud ili bilo koji koji govori WebDAV: upiši adresu foldera, korisničko ime i, najbolje, lozinku za aplikaciju, pa dodirni **Poveži**; **Provjeri vezu** ih prvo provjeri. Svaki prostor i svako skriveno mjesto ima svoj izbor i svoj server; prvo se nudi server sigurnosnih kopija. Ide samo ono čega tamo još nema, dio po dio, dok je mjesto otvoreno, i nastavlja gdje je stalo kad mreža padne; datoteka obrisana ovdje briše se i tamo, sa sljedećim kopiranjem. Ništa drugo u folderu se ne dira, čak ni dijelovi datoteka koje ovaj telefon ne poznaje, kao oni drugog telefona čija se Zbirka, vraćena iz sigurnosne kopije ovog, kopira u isti folder. Ali datoteka obrisana na takvom telefonu nestaje i sa servera, i sa svakog telefona koji je ima samo tamo: nakon prelaska ne briši ništa u Zbirci starog telefona. Server vidi samo dijelove sa nasumičnim imenima, u podfolderu sa nasumičnim imenom, i ne može ih otvoriti. Telefon kojem nedostaje datoteka, kao nakon sigurnosne kopije vraćene na novi telefon, uzima je odande kad je otvori, i čuva samo dijelove koji se otvaraju ključem datoteke; ako je server nema cijelu, Erevos to odmah kaže i čuva ono što je stiglo. Erevos pokazuje koliko je od nje stiglo, s **Otkaži**: ono što je stiglo ostaje, a sljedeći put stiže samo ostatak; muzika, video snimci, PDF-ovi i **Otvori drugom aplikacijom** je takođe prvo preuzimaju. Dok je sve kopirano, sigurnosne kopije napravljene dok je mjesto otvoreno mogu izostaviti njegove dijelove, i nakon ponovnog pokretanja Erevosa, dok se ne doda ili obriše neka datoteka. Prije nego što ih izostavi, svaka sigurnosna kopija pita server, i uzima ih ako mu neki nedostaje. Ima svoj prekidač **Preko Tora**, isključen dok ga ne uključite: uključen, kopija ide samo preko Tora, bez obzira na Tor podešavanje prostora, pa server ne vidi vašu IP adresu; sporije je i čeka dok se Tor pokreće. Gdje nema Tora, u aplikaciji za računar i u web-aplikaciji, server s uključenim prekidačem ne dobija ništa. Ispod servera, red kaže koliko je vlastitih datoteka ove Zbirke, šifrovanih, tamo, i kad je posljednja kopija počela i završila; fotografije iz razgovora i rezervne kopije nisu među njima. Nakon svake kopije Erevos ponovo izlista folder, a dio koji tamo nije cijel ide ponovo sa sljedećom kopijom. Datoteka koja nije cijela ni na ovom telefonu ni na serveru navodi se po imenu nakon kopije: samo telefon koji je još ima može je ponovo poslati tamo, a do tada sigurnosne kopije uzimaju datoteke ove Zbirke; ako je nema nijedan, obriši je iz Zbirke. **Provjeri** gleda bez ikakve promjene: svaki dio je tu, svoje veličine, a 4 od njih, nasumično izabrana, preuzimaju se i otvaraju svojim ključem, pa se vidi dio koji je server promijenio ili zamijenio. **Vrati datoteke kojih nema na ovom telefonu** odmah preuzima svaku datoteku koja ovdje nije cijela, kao nakon rezervne kopije vraćene na novi telefon, s **Otkaži**: ono što je stiglo ostaje, a Erevos kaže koliko ih se vratilo i koliko ih ni server nema cijelih.
- **Sa Nextcloudom, kao LPHL-ovim:** u tom obrascu, i u **Dodaj server** rezervnih kopija, upiši adresu svog Nextclouda pod **Tvoj Nextcloud** i dodirni **Prijava preko Nextclouda**: prijavi se u pregledaču, kao u Fasouliju, preko Authentika ili kako se već tamo prijavljuje, i izaberi **Odobri pristup**. Erevos dobija svoju lozinku za aplikaciju i popunjava obrazac svojom fasciklom u tvojim datotekama, **Erevos/Collection** ili **Erevos/Backups**, napravljenom ako je nema, pored Fasoulijeve, koju nikad ne čita; zatim dodirni **Poveži**. Tu lozinku opozivaš u Nextcloud → Podešavanja → Bezbednost. Prijava slijedi prekidač **Preko Tora** servera za koji se prijavljuje: uključen, Erevos pita vaš Nextcloud samo preko Tora, ali sama stranica u pregledaču ide kao i uvijek.
- **Na tvojim povezanim uređajima:** u podešavanjima Zbirke, **I na mojim povezanim uređajima** šalje tu Zbirku na [povezane uređaje](#devices) njenog prostora ili skrivenog mjesta, a prekidač važi za sve. Datoteka dodana, preimenovana, premještena ili obrisana na jednom takva je na svima. Sličice stižu odmah; sama datoteka stiže odmah na istom Wi-Fi-ju, inače kad je otvoriš, sa WebDAV servera ako ga Zbirka ima, ili preko servera do 100 MB. Svaki komad se čuva tek kad se otvori ključem datoteke, a prekinut prijenos nastavlja od komada koji je falio. Datoteka se drugdje briše samo kad se obriše na jednom od tvojih uređaja, nikad zato što tamo fali. Zbirka skrivenog mjesta ide samo na povezane uređaje tog mjesta.
- **Muzika, video i PDF:** PDF se čita stranicu po stranicu unutar Erevosa (Android 11 i noviji), dešifriran samo u memoriji. Muzika i video se reproduciraju direktno iz svojih šifriranih dijelova, nikad iz kopije: video preko cijelog ekrana (na Androidu ekran ostaje upaljen dok se reproducira), muzika sa sljedećima iz foldera, i nastavlja s ugašenim ekranom, s reprodukcijom, pauzom, sljedećim i prethodnim u obavještenju i na zaključanom ekranu telefona, i tamo samo s tim. Popis nastavlja nakon što se prostor zaključa, osim ako je u postavkama Zbirke uključeno **Zaustavi reprodukciju kad se prostor zaključa**; **Zaustavi** i dugme za paniku ga završavaju. Obavještenje pokazuje samo **Reprodukcija**, osim ako je uključeno **Prikaži naslov u obavještenju**. **Otvori drugom aplikacijom** predaje datoteku dok se dešifrira, bez kopije na telefonu, dok ne izađete iz Zbirke; druga aplikacija može zadržati svoju.
- **Karte:** ukrcajna karta, ulaznica ili kartica kupca kao .pkpass datoteka, kakve avio-kompanije, dvorane i trgovine šalju za Apple Wallet, otvara se u **Kartice** kao karta u svojim bojama, s bar-kodom velikim na bijelom za skeniranje, a ispod nje su **Detalji**; istekla karta, ili ona koju je izdavač poništio, to kaže. Datoteka .pkpasses pokazuje karte koje sadrži, a **Sačuvaj svaku kao zasebnu kartu** čuva svaku kao zasebnu datoteku. **Ažuriraj kartu** traži od izdavača karte njenu najnoviju verziju, poput novog izlaza ili sjedišta, samo kroz Tor, pa izdavač vidi da karta pita, ne tvoju IP adresu; nova verzija zauzima mjesto stare, pod istim imenom. Ako Tor ne stigne do tamo, ili server izdavača odbija Tor, **Direktno** pita bez Tora, i server izdavača tada vidi tvoju IP adresu, kao i svaka web-stranica; dok prostor šalje sve kroz Tor, **Direktno** ne postoji. Erevos prikazuje kartu onako kako je opisuje njena datoteka, ne provjeravajući ko ju je potpisao, i čuva je šifrovanu u Zbirci. QR kod se vidi svuda; ostali bar-kodovi (Aztec, PDF417, Code 128) na Androidu, drugdje kao njihov tekst. Na Androidu ekran ostaje upaljen i na punoj svjetlini dok se vidi bar-kod karte, da ga čitač pročita; čim se karta zatvori, ekran je opet onakav kakvim ga telefon podešava.
- **Kartice:** kartica **Kartice** čuva kartice koje sami napravite, poput kartice vjernosti, knjižnične kartice ili lične karte, i .pkpass karte odozgo. **+** u **Kartice**, ili **Nova kartica** u **+** Zbirke, pravi jednu: dajte joj ime, pa **Fotografiraj bar-kod** ili **Iz fotografije** čita bar-kod na telefonu, ili upišite njegov broj. Vrsta bar-koda se pronađe sama (**Automatski**: EAN-13, EAN-8 ili UPC-A kad to kažu cifre i kontrolna cifra, inače Code 128) ili je sami izaberete; **Bez bar-koda** pravi karticu samo s brojem. Na Androidu se čita i crta svaka vrsta koju karte štampaju: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, Codabar, ITF, QR, Aztec, Data Matrix i PDF417; pregled pokazuje bar-kod kakav će biti. Da biste čuvali obje strane kao jednu karticu, kao za ličnu kartu, vozačku dozvolu ili zdravstvenu karticu, dodajte fotografije za **Prednja strana** i **Stražnja strana**, Erevosovom vlastitom kamerom, koju nijedna druga aplikacija ne vidi, ili iz svojih fotografija; bar-kod na fotografiji jedne strane se također čita, ako broj još nije dat. **Bilješka** nije obavezna. Ništa se ne čuva dok ne dodirnete **Sačuvaj**; fotografije se čuvaju manje, uspravne, bez mjesta i vremena snimanja. Otvorena kartica pokazuje svoje ime, svoj bar-kod velik na bijelom s brojem ispod, pa svoje fotografije; na Androidu ekran ostaje uključen i što svjetliji dok se vidi, kao za .pkpass kartu. **Promijeni karticu** je mijenja. U **Kartice** prve idu omiljene (**Favorit** u meniju, tri tačke, kartice ili .pkpass karte), pa one koje su najviše otvarane na ovom uređaju, pa najnovije. Svaka kartica ima boju i može biti **Članska kartica**, **Karta** ili **Lična karta**, kako izaberete dok je pravite, a na vrhu se vidi kakva će biti; red iznad kartica pokazuje samo jednu vrstu. Lista je hrpa, prva kartica otvorena a ostale ispod nje, a bar-kod se vidi tek kad dodirnete njegovu karticu; uz **Velike kartice s bar-kodom** u postavkama Zbirke svaka se vidi velika sa svojim kodom, i ko vidi ekran, vidi i kodove. Lična karta pokazuje samo kraj svog broja: **Pokaži broj** i dodir na svaku sliku pokazuju ostalo, svaki put kad je otvorite. Kartica je datoteka Zbirke (.erevoscard), šifrirana kao svaka datoteka tamo, a ide u rezervne kopije i na povezane uređaje kao svaka datoteka. Na računaru i u pregledniku s fotografije se čita samo QR kod i crtaju se samo QR kodovi; ostali bar-kodovi tamo pokazuju svoj broj kao tekst, a njihov broj se može upisati.
- **Originali u galeriji:** s uključenim **Izbriši original iz galerije nakon uvoza**, fotografija ili video izabran iz datoteka telefona briše se iz galerije čim je u Zbirci, nakon što Android zatraži da potvrdite. Potreban je Android 11 ili noviji. Ako Android ne kaže koja je to fotografija galerije (kao iz **Nedavnih** u biraču datoteka), original ostaje i Erevos to kaže: izaberite je iz **Slika** ili iz memorije telefona.
- **Fotografije i video:** u **+**, **Kamera** je Erevosova vlastita: fotografije i video jedno za drugim, s blicem i prednjom kamerom, pravo u Zbirku, i nijedna druga aplikacija ih ne vidi, osim ako pošalješ kopije van (niže); fotografija se nikad nigdje ne zapisuje, ni na trenutak, i ne nosi ništa osim slike. Gdje ih proizvođač telefona nudi, kao na Pixelu, uz **Fotografija** stoje **Noć** i **Portret**: to su telefonovi vlastiti, rade se na njemu, i ništa ne izlazi. Dodir izoštrava i podešava svjetlo tamo; dva prsta zumiraju, a dugmad iznad okidača prelaze na široki objektiv (**0.5×**), **1×**, **2×** i **5×** gdje ih telefon ima. **Zatvori**, ili Nazad, odmah nakon fotografije ili videa čeka da se sačuva i tek onda zatvara kameru: ništa što se još snima ne propada, a ako se ne može sačuvati, kamera ostaje otvorena i kaže zašto. Nakon 15 sekundi kamera se ipak zatvara, a ono što se još čuva i dalje se čuva. Slika ispunjava cijeli ekran (fotografija ili video zadrži tačno ono što se vidi, u obliku ekrana), a na njoj su okrugla staklena dugmad: gore **Zatvori**, blic i **Više**, koja dugim pritiskom kažu svoje ime; između njih, **Sve šifrirano** jednim dodirom kaže šta biva s onim što snimite. **Više** ima pločice za mrežu, HDR (**HDR video** za video, gdje ga telefon snima), tajmer od 3 ili 10 sekundi, **Zvuk okidača** (bez zvuka gdje zakon to dozvoljava) i, za video, HD, Full HD ili 4K, a ispod klizač **Svjetlina**; podešava je i sunce pored kvadrata fokusa, povučeno gore ili dolje. Prevlačenje duž slike prelazi na sljedeći način. Dok se video snima, gore se vidi sat, a svjetlo može ostati uključeno. Dolje lijevo, **u Zbirci** broji ono što ste upravo snimili: nikad sličicu, da se sa zaključanim Erevosom ništa ne vidi prije lozinke. **Iz galerije** unosi mnogo fotografija i video snimaka odjednom; s uključenim **Izbriši original iz galerije nakon uvoza**, Android pita jednom za sve. HEIC i AVIF fotografije se vide među **Fotografijama** (Android prikazuje HEIC od 9 i AVIF od 12); ona koju uređaj ne može prikazati nudi **Otvori drugom aplikacijom**. Ispod fotografije, **Uredi** je okreće za po četvrtinu i reže okvirom koji vučete za uglove: čuva se kao nova fotografija, a ona od koje je nastala ostaje kakva je bila. **Informacije** kažu da li fotografija ili video govori gdje je snimljen. JPEG, PNG, WebP ili GIF fotografija sačuvana van ili otvorena drugom aplikacijom izlazi bez mjesta i vremena snimanja i bez telefona, osim ako je u postavkama Zbirke uključeno **Fotografije izlaze s mjestom i vremenom**; video ili HEIC fotografija izlazi kakva jeste, a Erevos prvo kaže ako navodi mjesto. Kamera, galerija i **Uredi** su na Androidu; u desktop aplikaciji i u pregledniku vide se i AVIF fotografije.
- **Makro, histogram i fotografije drugih kamera:** gdje telefon ima zasebnu stražnju kameru koja fokusira bliže od glavne, lala na početku dugmadi za zum je **Makro**: ta kamera, koliko god blizu može (ne s **Noć** ni **Portret**); gdje je nema, glavna kamera ili njen širokougaoni objektiv (ispod 1×) sama fokusira izbliza. **Više** → **Histogram** pokazuje gore koliko je slika svijetla, tamna lijevo i svijetla desno, pa se previše bijelo nebo ili previše crne sjene vide prije snimanja. Na Androidu, dok je Zbirka uključena, druga aplikacija kamere (sama telefonska, Open Camera…) može s Erevosom pokazati ono što je upravo snimila: izaberi Erevos kad pita koja aplikacija to pokazuje. Erevos tada pokazuje samo tu fotografiju ili video, čak i sa zaključanim telefonom, i ništa drugo s telefona ni iz Erevosa. **Zadrži u Erevosu, šifrovano** traži da se telefon otključa, uklanja gdje je snimljeno i telefon (fotografija se iznova crta i zadržava svoj Ultra HDR na Androidu 14 i novijim; slika i zvuk videa kopiraju se kakvi jesu), šifruje i nudi Zbirku, poslije lozinke Erevosa ako je Erevos zaključan. Čim uđe, Android pita da li da obriše original iz galerije; ako kažeš ne, ostaje tamo. Neke kamere, poput Googleove, pokazuju snimljeno samo svojom galerijom. Samo JPEG fotografije i video tako dolaze u Erevos: RAW i HEIC fotografije ostaju u galeriji kamere.
- **Ultra HDR, RAW i Pro:** u **Fotografija**, **Više** → **Ultra HDR** (uključen dok ga ne isključiš, gdje ga kamera pravi) čuva u svakoj fotografiji koliko su njeni svijetli dijelovi zaista bili svijetli, za ekrane koji prikazuju HDR; svaki drugi ekran je prikazuje kao i uvijek. **RAW** (gdje ga kamera daje) čuva svaku fotografiju i onako kako ju je senzor vidio, DNG datoteku pored fotografije, šifrovanu na isti način, za program za obradu fotografija. Kamera ga daje samo kao datoteku, pa DNG i njegova fotografija na trenutak prolaze nešifrovani kroz keš Erevosa; Erevos iz DNG-a čisti ime telefona, vrijeme i mjesto. **Pro** (fotografije i video, gdje kamera dozvoljava) ručno podešava **Osjetljivost (ISO)**, **Brzinu zatvarača** i **Fokus** sa − i +; dodir na vrijednost je vraća na automatski, a ono što je podešeno vidi se gore dok je **Više** zatvoreno. RAW i Pro se nikad ne koriste s **Noć**, **Portret** ni **HDR**, a Pro se isključuje svaki put kad se kamera zatvori. Gdje proizvođač ne daje **Noć**, Erevos ima svoju **Noć**: svaka fotografija je šest snimaka jedan za drugim, spojenih u jedan, s manje šuma i malo svjetlijim tamnim dijelovima. Drži telefon mirno tih nekoliko sekundi; ono što se u međuvremenu pomjerilo vidi se kao u najoštrijem od šest. Pravi se na telefonu, u memoriji, bez blica, i ništa ne izlazi. Gdje kamera snima više od 16 megapiksela, fotografija **Noć** ima pola širine i visine.
- **Na televizoru:** na Androidu fotografija, video ili pjesma otvorena u Kolekciji ima dolje **Na televizoru**. **Potraži televizore** nalazi televizore na istoj Wi-Fi mreži koji puštaju s mreže (DLNA, kao većina pametnih televizora), bez Googlea, a onaj koji dodirnete to pušta, s **Pauza**, **Pusti** i **Zaustavi**. Televizor dobija datoteku nešifrovanu, preko Wi-Fi mreže, i ekran to kaže prije: ko god koristi televizor ili može da vidi tu mrežu može je vidjeti. Erevos je daje samo tom televizoru, pod linkom koji niko ne može pogoditi, i daje televizoru Erevos kao naslov, nikad ime datoteke. Zaustavlja se na **Zaustavi**, kad ga zatvorite i kad se Erevos zaključa. I Sada svira, za radio-stanicu ili pjesmu, i video ili TV kanal koji svira imaju **Na televizoru**, gore ili dolje desno. Stanicu ili kanal ovaj telefon preuzima direktno s interneta i prosljeđuje televizoru kao jedan običan tok, koji televizori puštaju i kad ne puštaju ni HLS ni https; stanica vidi IP adresu Wi-Fi mreže, televizor nikad ne dobija njen link, a ona koja svira preko Tora se ne daje. Video koji televizor možda ne pušta (HEVC ili HDR, kako telefoni snimaju, ili nije MP4) prvo se na telefonu pretvara u običan MP4, što potraje: ekran kaže dokle je stiglo, s **Otkaži**; dok se pravi (minutama, za dug video) cijeli video je nešifrovan u Erevosovoj vlastitoj keš memoriji, koju nijedna druga aplikacija ne čita, a ako Android u međuvremenu zatvori Erevos, ostaje tamo dok se Erevos ponovo ne pokrene; kad je gotova, kopija se odmah šifruje i briše kad se zaustavi. Zaključavanje Erevosa ili zatvaranje ekrana to otkazuje. Sve ide direktno preko Wi-Fi mreže, ne preko Tora niti VPN-a Erevosa, a Android to može zaustaviti dok je Erevos u pozadini.
- **Kamera prije lozinke:** dok je Erevos zaključan, ikona kamere i **Kamera** na ikoni Erevosa odmah otvaraju kameru, bez lozinke. Ono što snimi, fotografije i video snimci, šifrira se dok se snima, za prostor otvoren posljednji put, i vidi se tek nakon lozinke tog prostora, u njegovoj Zbirci; kamera kaže koliko je snimila. Ništa se drugo odande ne otvara, čak ni ono što je upravo snimila: zaključana kamera ne drži nijedan ključ koji išta otvara, pa ko drži telefon može dodati onome što čeka, a ništa od toga ne vidjeti. Ono što je snimljeno za jedan prostor nikad se ne vidi u drugom, a ono što čeka nije ni u jednoj rezervnoj kopiji: vraćanje rezervne kopije ga briše. **Otvori kameru bez lozinke**, u postavkama Zbirke, uključeno je dok ga ne isključite, i važi za ovaj telefon, isto u svakom prostoru; isključeno, ikona kamere čeka lozinku. Uključeno, može pokazati da neki prostor postoji: dok nešto čeka neki prostor, leži na telefonu kao datoteke koje drugi prostor, kad se otvori, ostavlja tamo, pa ko vidi taj drugi prostor i pročita telefon forenzičkim alatom nalazi ih. Gdje druga lozinka mora ostati neprimijećena, isključite ga. Ono što još čeka druge prostore briše se kad prostor prve lozinke ukloni svoju drugu lozinku ili isključi svoje zaključavanje. Radi kad se na telefonu jednom otvori prostor s lozinkom. Samo na Androidu.
- **Kopije izvan Erevosa:** na Androidu postavke Zbirke imaju još prekidača za ono što snimi Erevosova kamera, svaki isključen dok ga ne uključiš. **Fotografije i video s kamere idu i u galeriju** stavlja kopiju svake fotografije i videa u galeriju telefona, u mapu Erevos (Android 10 i noviji); kopija koja još nije zapisana, kao kad se Erevos u međuvremenu zatvorio, zapisuje se kad se prostor ili skriveno mjesto ponovo otvori. **Fotografije i video s kamere idu i na Immich** šalje svaki, takav kakav je, na tvoj vlastiti Immich server (immich.app): upiši njegovu adresu i API ključ napravljen u Immichu samo za Erevos, pa dodirni **Poveži**. **Unesene fotografije i video idu i na Immich** čini isto za svaku fotografiju i video koji uđu u Zbirku iz galerije, datoteka telefona ili druge aplikacije. Idu jedan po jedan dok je prostor ili skriveno mjesto otvoreno, i ponovo kasnije kad server nije dostupan; u postavkama piše koliko ih čeka. Redak na vrhu Zbirke kaže kad nešto nije otišlo, i zašto, ili da čekaju Wi-Fi; dodirni ga za ove postavke. Čekaju Wi-Fi, jer video može potrošiti velik dio paketa podataka, osim ako uključiš **I preko mobilnih podataka**; **Pošalji sada** ih šalje odmah. S uključenim njegovim **Preko Tora**, ili s prostorom na **INVISIBLE**, sve za Immich ide samo preko Tora, osim stranice za prijavu u pregledniku za **Zaključane** (niže), a datoteka veća od 64 MB ne ide. **Prikaži Immich u Zbirci** dodaje karticu **Immich** s fotografijama i videom s tog servera, najnovije prvo: dohvaćaju se dok se prikazuju i drže samo u memoriji, a video se reproducira sa servera. Iznad, **Sve**, **Albumi** i **Folderi** biraju šta se prikazuje: vaši albumi na serveru, uključujući one podijeljene s vama, ili folderi u kojima su njegove datoteke, kao u **Folderima** samog Immicha; **Nazad** ponovo izlazi. API ključu za to trebaju **album.read** i **folder.read**, ili sve dozvole. **Zaključane**, na Androidu, prikazuju fotografije i videozapise koje ste zaključali u Immichu: prijavite se e-poštom i lozinkom svog Immich računa (**Prijava e-poštom i lozinkom**), ili s **Prijava u pregledniku** na Immichovoj stranici (preko Authentika, ili kako vas već prijavljuje vaš server), a zatim unesite svoj Immich PIN. Prijavljujete se jednom: prijava se čuva za prostor, šifrovana njegovim ključem, i od tada se traži samo PIN. E-pošta, lozinka i PIN idu samo na vaš server, preko Tora gdje sve za Immich ide preko Tora; preglednik nikad ne ide preko Tora, pa tu Erevos prvo pita. Za preglednik, vaša usluga prijave mora dopustiti adresu app.erevos:/immich-callback (app.erevos.plus:/immich-callback u Erevosu+). PIN se ne čuva; kad napustite **Zaključane**, ili kad se prostor zaključa, odmah se ponovo zaključavaju, a Immich to čini i nakon 15 minuta. **Odjava iz Immicha** završava prijavu, ovdje i na serveru, kao i dugme za paniku; vidi se među uređajima u postavkama Immich računa, gdje je možete i ukloniti. Ne u Zbirci skrivenog mjesta. Ono što je kamera snimila prije lozinke ide čim uđe u Zbirku. Ove kopije nisu šifrirane: u galeriji ih vidi svaka aplikacija koja smije vidjeti tvoje fotografije, kao i sve kamo ih galerija kopira, npr. Google Fotografije; na Immichu ih vide server i tko god ga vodi. U Zbirci ostaju šifrirane, a brisanje jedne ostavlja drugu. Na skrivenom mjestu kopije izvan Erevosa mogu pokazati da ono postoji.
- **U aplikaciji za računar:** na Linuxu, macOS-u i Windowsu Zbirka radi i tamo, s datotekama šifriranim u Erevosovom vlastitom folderu na računaru. **+** donosi datoteku s računara, šifriranu dio po dio; kamere nema. Fotografije, tekstovi, PDF-ovi (u ugrađenom pregledniku PDF-a), muzika i video otvaraju se samo u memoriji Erevosa, nikad kao nešifrirana kopija na disku, do 1 GB svaki, a muzika i video bilo koje veličine, čitani dio po dio iz svojih šifriranih dijelova dok se puštaju; datoteka se zatvara, a muzika ili video staje, kad se prostor zaključa ili dugmetom za paniku. **Spremi na računar** prvo pita, kao na telefonu; **Otvori drugom aplikacijom** tu nema.
- **U pregledniku i na Sailfish OS-u:** web aplikacija, i na početnom ekranu iPhonea, i {=Erevos} na Sailfish OS-u takođe imaju Zbirku. **+** donosi datoteku biračem datoteka samog preglednika, čitanu i šifriranu dio po dio, pa velika nikad nije cijela u memoriji; njeni dijelovi čuvaju se u prostoru preglednika, ili na Sailfish OS-u u Erevosovom vlastitom folderu. Preglednik daje stranici samo ograničen prostor: kad ga nestane, ništa od datoteke se ne čuva, i Erevos to kaže. Fotografije, tekstovi, muzika i video otvaraju se samo u memoriji, do 256 MB svaki, i zatvaraju se kad se prostor zaključa; PDF se tu ne prikazuje: spremite ga da ga čitate drugom aplikacijom. **Spremi na ovaj uređaj** (na Sailfish OS-u **Spremi na telefon**) prvo pita; u pregledniku prima do 256 MB, dok Sailfish OS u Preuzimanja upisuje datoteku bilo koje veličine dio po dio. U pregledniku WebDAV server mora pustiti web aplikaciju, kao za rezervne kopije; Sailfish OS nema kopiju na WebDAV-u.
- **Formati:** na Androidu se puštaju MP3, AAC i M4A, FLAC, Ogg i Opus, WAV, AMR, MP4, MKV, WebM i 3GP, i datoteka koja je stigla bez tipa, prepoznata po nastavku imena, kako datoteke iz drugih aplikacija često stižu. U aplikaciji za računar i u pregledniku, ono što preglednik od toga pušta: ni 3GP ni AMR.
- **Ekran plejera:** dodirni traku muzike koja svira na dnu Zbirke, ili **Sada svira** ispod muzičke datoteke, za omot, naslov, izvođača i album kako ih datoteka navodi (inače njeno ime), traku koju dodirneš ili povučeš na drugo mjesto, prethodnu, pusti ili pauziraj i sljedeću, **Nasumično**, **Ponavljaj** (listu, ili samo tu datoteku) i brzinu, od 0.5× do 2×, i listu, s označenom onom koja svira: dodirni drugu da je pustiš. Video, ili muzika od 10 minuta i duže, počinje gdje si stao: mjesto se čuva u katalogu Zbirke, šifrirano s njim, nigdje drugdje na telefonu, i samo za ovaj uređaj. Obavještenje i zaključani ekran pokazuju naslov, izvođača i omot samo kad je **Prikaži naslov u obavještenju** uključeno; inače samo **Reprodukcija**.
- **Titlovi:** datoteka .srt ili .vtt u istom folderu kao video, s njegovim imenom (film.mkv i film.srt, ili film.en.srt), prikazuje se kao njegovi titlovi, čitana iz šifriranih dijelova kao i video; **Titlovi uključeni** na vrhu ih isključuje, i ponovo uključuje.
- **Liste za reprodukciju:** na vrhu **Muzike**, **Nova lista za reprodukciju** pravi jednu; pjesme ulaze u nju iz svog menija (**Dodaj u listu za reprodukciju**) ili izabrane zajedno (zadrži jednu, pa **Lista za reprodukciju**). Otvori je da je pustiš redom ili nasumično, pomjeriš pjesmu gore ili dolje, ili je izbaciš: ostaje u Zbirci. Liste se čuvaju šifrirane sa Zbirkom, nikad nešifrirane.
- **Radio:** kartica **Radio** ima stanice internet radija, svaku po njenom linku; **+** tamo dodaje jednu. Samo https linkovi: Erevos ne otvara nešifrirani http, pa se stanica koja ima samo http link ne može dodati. Link liste (.m3u, .pls) čita se jednom, kad se dodaje, za link samog toka; HLS tok (.m3u8) svira na telefonu. Stanica svira kao muzika, s istim obavještenjem, istim **Zaustavi reprodukciju kad se prostor zaključa** i dugmetom za paniku; naslov koji šalje vidi se na ekranu reprodukcije, a u obavještenju samo kad je uključeno **Prikaži naslov u obavještenju**. Osim ako je uključeno **Puštaj preko Tora**, niže, stanica, i ko vodi njen server, vidi IP adresu tvog uređaja dok svira, kao i svaki sajt, a Erevos to kaže prije nego što zasvira prva. Erevos stanici ne šalje ništa drugo, i samo „Erevos“ kao ime. Stanice se čuvaju šifrirane sa Zbirkom.
- **Pronalaženje stanice:** **Dodaj stanicu** traži i u Radio Browseru (radio-browser.info), slobodnom imeniku stanica u koji svako može dodati: šalju mu se samo riječi koje upišeš, kad pritisneš **Traži**, i vidi IP adresu tvog uređaja, kao i stanica. Prikazuju se samo stanice za koje ima https link; dodir dodaje jednu. S uključenim **Preko Tora** u **Listama radija i TV-a**, niže, pretraga ide preko Tora i Radio Browser ne vidi vašu IP adresu.
- **Gotova lista jedne zemlje:** **Dodaj stanicu** s **Dodaj stanice ove zemlje** dodaje i najslušanije stanice Radio Browsera u zemlji koju izaberete, do 100, svaku sa https linkom. Radio Browser se pita jednom, kada ga pritisnete, i vidi IP adresu vašeg uređaja, osim ako je **Preko Tora** uključeno pod **Listama radija i TV-a**.
- **Lista s mnogo stanica:** link liste (.m3u, .pls) koji navodi mnogo stanica dodaje svaku od njih, a **Uvezi datoteku liste** dodaje stanice iz .m3u ili .pls datoteke na vašem uređaju, koja se čita tamo i ne šalje nikamo. Dodaju se samo stanice s https linkom (najviše 500 iz jedne liste), a Erevos kaže koliko ih je izostavljeno.
- **Kad tok padne:** ako server stanice, ili proxy na putu, završi tok, ili mreža na trenutak nestane, Erevos sam ponovo traži stanicu nakon 1, 2, 4… sekunde (najviše 30), dok god želite da svira, na Androidu, na računaru i u pregledniku. Nakon 12 pokušaja zaredom staje i kaže to.
- **TV:** kartica **TV** drži TV kanale, svaki po njegovom https linku, u grupama koje im daje njihova lista, s redom za prikaz jedne grupe i pretragom po imenu. Dodir pušta kanal preko cijelog ekrana, kao video (na Androidu ekran ostaje upaljen dok se reproducira), s istim **Zaustavi reprodukciju kad se prostor zaključa** i dugmetom za paniku; TV vodiča nema. Pušta se na Androidu, u aplikaciji za računar i u pregledniku; tamo se HLS tok pušta preko hls.js, i samo kad njegov server pusti web aplikaciju da ga čita.
- **Dodavanje kanala:** **+** u **TV** dodaje listu po njenom linku (.m3u), koja se čita jednom kad se dodaje, datoteku liste s tvog uređaja (**Uvezi datoteku liste (.m3u)**), koja se čita tamo i ne šalje se nikamo, ili jedan kanal po njegovom linku. Dodaju se samo kanali s https linkom, svaki link jednom, do 15.000 u svakoj Zbirci, a Erevos kaže koliko ih je izostavljeno. Drži kanal pritisnut da ga preimenuješ, obrišeš njega ili cijelu njegovu grupu, ili da ga pošalješ s **Pošalji u razgovor**, niže; meni radio stanice također ima **Pošalji u razgovor**.
- **Stanica ili kanal u razgovoru:** **Pošalji u razgovor** šalje ga kao karticu, kontaktu ili grupi, čim se razgovor otvori. Dodir na karticu pušta ga tamo: stanica nastavlja u razgovoru, s **Pauza** i **Zaustavi** na kartici, a kanal ispuni ekran. Ništa se ne pušta samo i ništa se ne traži od njegovog servera prije dodira. Taj server je izabrao onaj ko ga je poslao, i on vidi IP adresu tvog uređaja dok se pušta, pa uz **ANONYMOUS** ili **INVISIBLE** Erevos to kaže jednom za svaki razgovor. S uključenim **Puštaj preko Tora**, niže, ili u razgovoru koji ide samo preko Tora, pušta se samo preko Tora. Ono iz skrivenih razgovora staje čim se zatvore. Erevos Lite, raniji Erevos, SMS i razgovori drugih mreža dobijaju ime i link kao tekst.
- **iptv-org:** **Dodaj kanale** nudi iptv-org (github.com/iptv-org/iptv), javnu listu besplatnih kanala: **iptv-org po državi**, prvo regija tvog uređaja, ili **iptv-org: svi kanali**, preko 10.000. Njegov server vidi IP adresu tvog uređaja kada se lista preuzima, a svaki kanal kada se pušta, osim ako je uključeno **Puštaj preko Tora**. S uključenim **Preko Tora** u **Listama radija i TV-a**, niže, lista se preuzima preko Tora, pa njen server ne vidi vašu IP adresu; svaki kanal je i dalje vidi kada se pušta, osim ako je uključeno i **Puštaj preko Tora**.
- **Šta kanal vidi:** osim ako je uključeno **Puštaj preko Tora**, niže, kanal, i ko god drži njegov server, vidi IP adresu tvog uređaja dok se pušta, kao i svaki sajt, a Erevos to kaže prije nego što se pusti prvi. Logotipi se prikazuju samo s uključenim **Prikaži logotipe kanala** u postavkama Zbirke, jer i server svakog logotipa vidi tvoju IP adresu; inače ikona televizora. Kanali se čuvaju šifrovani sa Zbirkom.
- **Liste radija i TV-a preko Tora:** u postavkama Zbirke, kartica **Liste radija i TV-a** ima **Preko Tora**, isključeno dok ga ne uključite. Uključeno, Erevos traži samo preko Tora, bez obzira na Tor podešavanje prostora, pretragu u Radio Browseru, listu ili TV listu preko linka, listu iptv-org i logotipe kanala, pa njihovi serveri ne vide IP adresu vašeg uređaja. Sporije je i čeka dok se Tor pokreće. Samo puštanje stanica i kanala ima svoj prekidač, odmah ispod.
- **Puštaj preko Tora:** na Androidu postavke Zbirke imaju i **Puštaj preko Tora**, isključeno dok ga ne uključiš. Uključeno, stanice i kanali se puštaju samo preko Tora, pa ni oni ni ko vodi njihove servere ne vide IP adresu tvog uređaja; ako se Tor ne pokrene, ništa se ne pušta direktno umjesto toga. Sporije je i čeka dok se Tor pokreće, a TV kanal može sporo krenuti ili na trenutak zastati. Dok prostor šalje sve preko Tora, puštaju se preko Tora i kad je isključeno. Isključeno, puštaju se direktno: prije nego što se pusti prvi, Erevos kaže da njegov server vidi tvoju IP adresu, s dugmetom **Puštaj preko Tora** koje ga uključuje i pušta preko Tora, i **Nastavi**, koje pušta direktno. Samo Android ih pušta preko Tora: drugdje, kad je uključeno, ne puštaju se, a Erevos kaže zašto; na računaru ni dok prostor šalje sve preko Tora.

**Zašto:** neke fotografije i datoteke, pasoš, ugovor, slika, ne smiju ni stajati u galeriji da ih čita svaka aplikacija ni putovati u razgovoru. Zbirka ih čuva istim šifriranjem kao razgovore, odvojeno od njih. Kad se datoteka spremi na telefon ili otvori drugom aplikacijom, ona je izvan Erevosa, nešifrirana.

## Rezervne kopije {#backup}

Rezervna kopija sadrži sve što Erevos čuva na ovom telefonu: svaki prostor, s njegovim kontaktima, ključevima
njegovih razgovora, porukama, fotografijama, datotekama, glasovnim porukama, uvezenim i skrivenim razgovorima, {+njegovim
Matrix, XMPP i Nostr računima, }njegovim Razgovorom sa sobom, zaključavanje i lozinku za paniku, i postavke koje idu s
vama na drugi telefon. Unutar nje svaki prostor ostaje zapečaćen vlastitom lozinkom, a rezervna kopija je ponovo
zapečaćena vlastitom lozinkom. Njene fotografije, datoteke i glasovne poruke idu u zasebne datoteke pored nje, do 4 MB
svaka, čija imena počinju kao njeno; automatska kopija koristi i datoteke prethodnih: držite zajedno cijeli folder. Nalazi se pod **Postavke** → **Podaci i uređaji** →
**Rezervne kopije**.

**Zašto:** telefon se izgubi, pokvari ili zamijeni, a nijedan server ne čuva ništa od Erevosa da bi ga vratio: bez
rezervne kopije, razgovori, fotografije i ključevi na njemu nestaju s njim. Rezervna kopija se šifrira vlastitom
lozinkom prije nego što napusti Erevos, pa mjesto koje je čuva ne čita ništa iz nje.

**Podsjetnik nakon dvije sedmice:** bez rezervne kopije 14 dana, ručne ili automatske, početni ekran kaže **Napravi
rezervnu kopiju**, s brojem dana; jedan dodir otvara Rezervne kopije, **Ne sada** ga ponavlja za tri dana. Ne na
povezanom uređaju.

**Prekinuto vraćanje:** ako se Erevos zatvori dok vraća rezervnu kopiju (ugašen ili telefon isključen), telefon može
biti dijelom rezervna kopija, dijelom od ranije. Pri sljedećem pokretanju početni ekran kaže **Vraćanje nije završeno**:
vratite istu rezervnu kopiju ponovo (jedan dodir otvara Rezervne kopije). **Ne sada** ga ponavlja pri sljedećem
pokretanju. Ručno napravljena rezervna kopija ga takođe završava.

1. **Napravi rezervnu kopiju:** pod **Napravi rezervnu kopiju** dodirnite **U folder**, izaberite folder (na telefonu,
   memorijskoj kartici ili u aplikaciji za oblak koja tamo prikazuje svoje foldere; na računaru, bilo koji folder),
   upišite lozinku za rezervnu kopiju dvaput (najmanje 12 znakova, ili četiri riječi) i dodirnite **Sačuvaj**. U
   pregledniku dugme je **Napravi rezervnu kopiju**, a rezervna kopija i njene datoteke idu u meni za dijeljenje ili u
   preuzimanja: prva odmah, a svaka sljedeća nakon dodira na **Sačuvaj**. Dok se pravi, njena kartica kaže šta radi i
   dokle je stigla. Zatim kaže kolika je ukupno, s datotekama pored nje, kad je počela i kad je završila (vrijeme u
   njenom imenu je vrijeme početka), i šta nije u njoj: sam Erevos i ono što čuva samo neko vrijeme{~, ni datoteke
   Zbirke koje su cijele na njenom WebDAV serveru, koje vraćanje uzima odande, ni Zbirka koju držite izvan rezervnih
   kopija}. Na Androidu i u aplikaciji za računar Erevos je zatim ponovo čita iz foldera, kao nakon svake automatske
   kopije (vidi **Provjera rezervnih kopija** niže), i kaže šta je našao. Kad završi, to kaže obavještenje.
   U međuvremenu, na Androidu, tiho obavještenje također pokazuje dokle je stigla, s trakom, kao za svaku rezervnu kopiju koja traje duže od nekoliko sekundi, automatsku ili poslanu na server; nestaje kad kopija završi. Pored postotka, u Rezervnim kopijama i u obavještenju, piše otprilike koliko još traje korak u toku. Automatska rezervna kopija, ili ona zatražena s **Napravi i provjeri sada**, pokazuje svoju traku i u Rezervnim kopijama, i kad napustite ekran i vratite se.
2. **Automatske rezervne kopije:** izaberite **Svakih 6 sati**, **Svaki dan** ili **Svake sedmice**, zatim folder i
   lozinku. Erevos pravi kopiju dok je otvoren, čim je posljednja starija od toga: kad se otvori prostor, svakih 15
   minuta, i kad ode u pozadinu, prije nego što se zaključa; nikad bez otvorenog prostora. Svaka upisuje samo
   fotografije, datoteke i glasovne poruke koje su nove od prethodne, a za ostalo ponovo imenuje datoteke prethodnih,
   pa jedna svakih 6 sati malo košta. Folder čuva 3 najnovije, sa svakom datotekom koja im treba, i briše datoteke
   koje ne treba nijedna od njih. Ona koja nije uspjela pokušava se ponovo kad se otvori prostor, ili sat kasnije.
   Ispod njih su **Napravi kopiju
   sada**, **Promijeni folder** i **Promijeni lozinku**; **Isključeno** ih zaustavlja, a napravljene ostaju u folderu.
   Mogu ići i samo na server, bez foldera ovdje: **WebDAV** pri prvom pokretanju ih tako postavlja, svaki dan, a njihova
   kartica tada kaže **Samo na** i ime servera, uz **Izaberi folder** za još jednu kopiju pri ruci. **Prestani slati**,
   za taj server, također ih zaustavlja.
3. **I na server:** rezervna kopija može ići i u folder na serveru koji izaberete i koji govori WebDAV, kao vaš
   vlastiti Nextcloud. **Dodaj server** pod **I na server**, ili **Na server (WebDAV)** pod **Napravi rezervnu
   kopiju**, traži adresu foldera, korisničko ime i, najbolje, lozinku aplikacije samo za Erevos: dodirnite **Poveži**,
   i prva kopija ide tamo. S uključenim automatskim rezervnim kopijama, na Androidu i u aplikaciji za računar, svaka
   ide i tamo: server čuva 3 najnovije, sa svakom datotekom koja im treba, a svaka šalje samo ono što je novo. Prije
   nego što ponovo iskoristi fotografiju ili datoteku koju je prethodna kopija već poslala, svaka je pročita nazad sa
   servera da provjeri je li još onakva kakva je poslana, pa preuzima i njih: s mnogo fotografija to je mnogo podataka,
   i preko mobilnih podataka ili Tora. Bez njih, i u web aplikaciji, koja ne pravi rezervne kopije sama, jedna ide tamo
   kad je pošaljete, s lozinkom koju upisujete svaki put: **Pošalji rezervnu kopiju sada**, pod **I na server**. Pod
   **Napravi rezervnu kopiju** dugme tada kaže **Na** i ime servera, i odmah šalje jednu; s uključenim automatskim
   kopijama šalje jednu od njih, s njihovom lozinkom, i nijednu u folder. Erevos je zatim provjeri na serveru (vidi
   **Provjera rezervnih kopija** niže) i kaže kolika je ukupno i kad je počela i završila. Kopija poslana s vlastitom
   lozinkom ide cijela svaki put, sa svakom fotografijom i datotekom, a server čuva 3 najnovije cijele: Erevos to kaže
   dok traži lozinku, a na Androidu i koliko je to otprilike. Isključivanje automatskih kopija zadržava server, za
   kopije koje šaljete; **Prestani slati** ga zaboravlja, a one koje su tamo ostaju. Svaki server ima prekidač **Preko
   Tora**, na svojoj kartici i u obrascu koji ga dodaje, isključen dok ga ne uključite (vidi **Na serveru** niže). Na
   Androidu obrazac ima i **SSH (SFTP)**, za svaki server na koji se prijavljujete putem SSH-a, bez instaliranja ičega
   drugog tamo: upišite **Server**, **Port** ako nije 22, **Korisničko ime** i **Folder**, koji već mora postojati, i
   **Lozinku**, ili je ostavite praznom i dodajte red ispod **Ključ ovog telefona** u \`.ssh/authorized_keys\` tog
   korisnika na serveru. Prije prve prijave Erevos pokazuje otisak ključa servera i pita **Je li ovo vaš server?**;
   čuva taj ključ i nikad ne šalje ništa, ni lozinku ni rezervnu kopiju, serveru koji pokaže drugi. Tamo ide isto što
   ide i preko WebDAV-a: rezervne kopije šifrirane na telefonu, pod nasumičnim imenima. Da uporedite otisak, pokrenite
   na serveru \`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub\`; ključ koji Erevos vidi može biti i ecdsa ili rsa, u
   datotekama pored te. Ako se prijavljujete samo ključem telefona, imajte na umu da novi telefon ima novi ključ:
   dijelovi rezervne kopije dati prijateljima vraćaju server i njegov otisak, ali ništa čime se prijavljuje, pa Erevos
   tada pokazuje red novog telefona, koji prvo treba dodati na serveru.
4. **I na Google Drive:** na Androidu, automatske rezervne kopije mogu ići i na vaš Google Drive, u folder po imenu
   {=Erevos} koji Erevos tamo napravi, ili samo tamo. **Prijavite se na Google**, pod **I na Google Drive**, prvo kaže što
   Google tada zna, kao **Google Drive** pri prvom pokretanju: kopije odlaze šifrirane i Google ih ne može pročitati,
   ali zna ko ste, vidi kad jedna stigne i koliko je velika, i može to predati ako se traži; u INVISIBLE kaže još i da
   se prijava odvija u vašem pregledniku, izvan Erevosa, ne preko Tora. Googleova stranica zatim u pregledniku pita
   smije li Erevos čuvati datoteke na vašem Google Driveu: Erevos ima pristup samo datotekama koje je tamo napravio,
   ničemu drugom na vašem Google Driveu. Svaka automatska rezervna kopija tada ide i tamo, poslana i provjerena kao na
   serveru, a folder čuva 3 najnovije. Bez foldera na telefonu i bez servera, njihova kartica kaže **Samo na Google
   Drive**. **Prestani slati** oduzima Erevosu pristup kod Googlea, a kopije koje su tamo ostaju. Zahtjevi Googleu idu
   kako kaže izbor Tora prostora, kao rezervne kopije na server. Nema ga u Erevosu iz F-Droida: instaliran preko
   Erevosa koji je tamo slao rezervne kopije, ne šalje nijednu, kaže to pod **I na Google Drive**, a njegovo
   **Prestani slati** i dalje oduzima Erevosu pristup kod Googlea.
5. **Vrati:** dodirnite **Vrati rezervnu kopiju**, izaberite datoteku i upišite njenu lozinku. Erevos pita još jednom,
   nađe datoteke rezervne kopije pored nje ili traži da ih izaberete, ili njihov folder (za automatsku kopiju
   izaberite svaku datoteku foldera, jer neke njegove datoteke mogu počinjati kao ime ranije kopije), a zatim stavlja rezervnu
   kopiju umjesto svega što je na telefonu i otvara se onakav kakav je bio kad je kopija napravljena, s lozinkama koje
   su se tada koristile. Ako neka od njenih datoteka nedostaje, oštećena je ili pripada drugoj kopiji, Erevos kaže koja, i ništa se ne mijenja, osim ako izaberete da vratite ostalo bez nje: tada fotografije, datoteke i glasovne poruke na telefonu ostaju kakve jesu, a one koje ona sadrži se ne vraćaju. **Vrati sa servera** gleda u folder u koji idu automatske rezervne kopije, ili u onaj koji navedete s
   korisničkim imenom i lozinkom, i prikazuje rezervne kopije koje su tamo, najnovije prve: izaberite jednu, upišite
   njenu lozinku, i vraća se na isti način, s njenim datotekama odande. **Vrati s Google Drivea** radi isto s kopijama u
   njegovom folderu {=Erevos}, nakon prijave na Google kad automatske kopije ne idu tamo.
   Dok se vraća, traka ispod **Vrati rezervnu kopiju** pokazuje dokle je stiglo, a na Androidu i tiho obavještenje s trakom, kao kad se pravi rezervna kopija; oboje nestaje kad se Erevos ponovo otvori onakav kakvim ga ima rezervna kopija.

- **Čuvajte lozinku rezervne kopije:** bez nje ništa ne otvara rezervnu kopiju, i niko je ne može vratiti. Bez
  zaključavanja lozinkom, lozinka rezervne kopije je sve što je štiti. Ko ima datoteku može na njoj isprobavati lozinke
  onoliko brzo koliko mu računar ide, bez telefona koji bi ga usporavao, pa kratka lozinka ne izdržava: Erevos ne
  prihvata nijednu kraću od 12 znakova.
- **Automatske rezervne kopije čuvaju svoju lozinku na telefonu,** pa im lozinka ne treba svaki put. Onome ko otvori
  njihov folder i dalje trebaju lozinke prostora da bi čitao razgovore.
- **Šta zauzima prostor:** na Androidu, **Izmjeri** pod **Šta zauzima prostor** pokazuje koliko prostora Erevos zauzima na telefonu, po vrsti: {~Zbirka s fotografijama i datotekama|fotografije i datoteke} iz razgovora, glasovne poruke, historija razgovora, Tor i ostaci nedovršenih upisa. Svaka automatska rezervna kopija sadrži sve to, pa se tako vidi zašto je velika. Gledaju se samo imena i veličine datoteka, na telefonu, i ništa se ne šalje.
- **Ostaci:** fotografije i datoteke koje više ne navodi nijedan razgovor{~, Zbirka|} ni uvoz, poput onih iz uvoza prekinutog na pola, ostaju na telefonu i u svakoj rezervnoj kopiji. Pod **Ostaci** upiši jedan po jedan, ili više odjednom odvojenih zarezom ili razmakom, PIN svakog svog skrivenog razgovora i lozinku svakog drugog prostora, pa dodirni **Pronađi ostatke**: Erevos čita koje datoteke navodi svako od njih i ovaj prostor, i pokazuje koliko ne navodi nijedno. **Obriši ih** ih briše, nakon još jedne potvrde. Mjesto koje tamo nisi otvorio gubi svoje fotografije i datoteke: prvo otvori sva. Datoteka upisana u posljednjem danu nikad se ne uzima{~, kao ni ono što je kamera snimila dok je Erevos bio zaključan, dok čeka svoj prostor}, a već napravljene rezervne kopije čuvaju sve. Prije nego što išta prebroji, pita jeste li upisali svaki PIN i lozinku: ne može znati imate li skrivene razgovore ili drugi prostor, pa pita svaki put, i ne broji ništa dok to ne kažete.
- **Posljednja potvrđena rezervna kopija:** tamo gdje se mogu praviti automatske rezervne kopije, kartica na vrhu **Rezervnih kopija** kaže kada je napravljena najnovija za koju se zna da je tu i gdje, šta rezervna kopija sadrži, da li je starija nego što bi smjela biti i zašto posljednja nije uspjela, ako nije. **Proba vraćanja** traži lozinku automatskih rezervnih kopija, kao što bi je tražilo vraćanje, provjerava da je prava, zatim ponovo čita najnoviju rezervnu kopiju sa svakog mjesta i otvara je, kao **Provjeri sada**. Ništa od onoga što Erevos čuva se ne mijenja: saznajete da još znate lozinku i da se rezervna kopija otvara, prije dana kada vam zatreba. Kartica kaže i da li je ta rezervna kopija pročitana nazad otkad je napravljena: ona koja postoji još nije ona za koju se zna da se otvara. **Napravi i provjeri sada** pravi jednu i čita je nazad; ono što je našla zadnja **Proba vraćanja** ostaje napisano. Druga mjesta za kopije i zauzet prostor su pod **Više izbora**.
- **Server koji ništa ne kaže:** Erevos čeka oko tri minute na znak života, duže za datoteku koja je na putu i preko Tora, zatim ga ostavlja, kaže to na kartici i pokušava ponovo kasnije. Vraćanje ne čeka automatsku kopiju koja ide na server: ona tu staje, i pravi se drugi put.
- **Provjera rezervnih kopija:** nakon svake kopije u mapu, automatske ili napravljene ručno, na Androidu i u aplikaciji za računar, Erevos je ponovo čita iz mape: otvara se svojom lozinkom, svaki dio koji navodi je tu, svoje veličine, a dva nasumično odabrana dijela čitaju se cijela. U mapi aplikacije u oblaku ta aplikacija možda još šalje kopiju na svoj server dok je Erevos čita: tada provjera koja je ne nađe cijelu pogleda ponovo nekoliko puta tijekom otprilike četiri minute. Nakon kopije napravljene ručno, **Provjeri ponovo** ispod onoga što je njena provjera našla pogleda još jednom, dok njen prostor ostaje otvoren. Na serveru tada gleda samo popis: kopija i svaki dio koji navodi su tu, svaki veličine s kojom je poslan, pa se ništa ne preuzima. **Provjeri sada** uz to preuzima najnoviju kopiju sa servera i deset njenih dijelova. Dio koji nedostaje ili je oštećen prikazuje se crveno: napravi kopiju sada, pa provjeri ponovo. **Potpuna provjera mape** čita cijeli svaki dio tamo i uspoređuje ga sa SHA-256 koji je kopija za njega zapisala: nekoliko minuta za mnogo GB, i ništa ne napušta telefon. Kad neki Erevosov fajl na telefonu postoji, a ne može se pročitati, početni ekran kaže **Dio onoga što Erevos čuva ne može se pročitati**: ništa se ne čuva preko njega i nijedna automatska rezervna kopija se ne pravi dok ne vratite rezervnu kopiju ili ne dodirnete **Počni prazno**, što oštećeni fajl stavlja na stranu i ništa ne briše. Oštećena stranica poruka javlja se samo unutar prostora, ili skrivenih razgovora, kojem pripada.
- **Na serveru:** rezervna kopija koja ide tamo zapečaćena je svojom lozinkom kao i ostale, a ta lozinka nikad ne
  napušta telefon, pa je server ne može otvoriti. Ime joj je nasumično, a datoteka izgleda kao nasumični bajtovi,
  jedne od nekoliko veličina, pa ni jedno ni drugo ne kaže da je Erevosova niti koliko tačno sadrži. Njene
  fotografije, datoteke i glasovne poruke idu kao zasebna slanja, sva iste veličine, svako također pod nasumičnim
  imenom i zapečaćeno lozinkom rezervne kopije, vezano za tu kopiju i za svoje mjesto u njoj, pa nijedno ne može
  neprimjetno biti zamijenjeno, izostavljeno ili uzeto iz druge kopije; server čuva svaku dok je treba jedna od kopija
  koje čuva, a zatim je briše. Imena su im iste dužine kao ime kopije, ali ih veličina razlikuje od nje, pa ih server može prebrojati i tako otprilike znati koliko kopija sadrži. Ono što je tamo ostavila prekinuta kopija briše se prije nego što ode sljedeća, pa server kojem je ponestalo mjesta opet ga ima. Datoteka koju server drži zaključanom, kao što Nextcloud može i do sat vremena nakon što prekine slanje koje je trajalo duže nego što dopušta, odmah ide pod drugim imenom; samo folder koji drži zaključanim svako ime zaustavlja kopiju, i Erevos to kaže. Server ipak vidi vaš nalog, kad jedna stigne i otprilike koliko je velika. Na Androidu rezervne kopije idu tamo kako kaže izbor
  prostora pod **Postavke** → **Server i mreže** → **Tor**{+, kao i Matrix}: sa **Sve** samo preko Tora, pa server ne vidi
  adresu telefona; s **Poruke** preko Tora čim je Tor spreman, a direktno dok se Tor pokreće ili kad ne uspije; s
  **Ništa** direktno, i server vidi adresu telefona. Kopija prvo čeka do dvije minute da se Tor pokrene, a **I na
  server** kaže kojim putem ide sada. U aplikaciji za računar šalje ih sama aplikacija, ne njena stranica, jer
  stranica ne može doći do takvog servera; u web aplikaciji šalje ih preglednik, koji dolazi samo do servera podešenog
  da pusti web aplikaciju (CORS), što Nextcloud sam po sebi nije. Nijedna nema Tor za to: dok neki prostor šalje
  **Sve** preko Tora, odatle ne ide nijedna. U web aplikaciji lozinka servera čuva se u pregledniku, zapečaćena
  ključem koji preglednik ne daje van. **Vrati sa servera** preuzima onu koju izaberete na isti način, preko Tora kako
  kaže prostor, i tamo ništa ne piše; lozinka upisana za to koristi se samo za to vraćanje i ne čuva se. Preko Tora
  ne stiže nijedna datoteka rezervne kopije veća od 64 MB, a direktno nijedna veća od 100 MB, koliko Erevos najviše
  prima pri preuzimanju: tada preuzmite kopiju i njene datoteke sa servera i dodirnite **Vrati rezervnu kopiju**. Erevos
  stariji od ove verzije ne otvara takvu kopiju. Google Drive nije jedan od tih servera: ima svoje mjesto, **I na Google
  Drive** gore, jer Google vezuje kopije za vaš račun.
  Prekidač **Preko Tora** svakog servera, isključen dok ga ne uključite, ima prednost nad izborom prostora za taj
  server: uključen, njegove rezervne kopije idu samo preko Tora, bez obzira na Tor podešavanje prostora, i čekaju da
  se Tor pokrene, pa server ne vidi adresu telefona. **Vrati sa servera** i obrazac koji dodaje server imaju isti
  prekidač, a prijava s Nextcloudom slijedi prekidač servera za koji se prijavljuje: sama stranica u pregledaču ide
  kao i uvijek. Aplikacija za računar i web-aplikacija nemaju Tor: server s uključenim prekidačem odatle ne dobija
  ništa. Dijelovi rezervne kopije koje dajete prijateljima ([Dijelovi rezervne kopije kod prijatelja](#backup-pieces))
  ne nose prekidač.
- **Šta rezervna kopija sadrži:** kad njena lozinka otvori rezervnu kopiju, a prije **Zamijeni sve**, Erevos kaže šta je
  u njoj: kad je napravljena, koliko je velika s fotografijama, datotekama i glasovnim porukama{~, i koliko SMS-ova i
  poziva telefona sadrži|}. Ona napravljena na ovom telefonu to kaže, osim ako je Erevos u međuvremenu ponovo instaliran
  na njemu, kao nakon formatiranja telefona. Kaže i da ono što je napisano poslije nije u njoj, pa se rezervna kopija
  starija od vaših razgovora ne vraća nehotice. Ništa se ne kaže o prostorima u njoj: svaki je i dalje šifriran svojom
  lozinkom, a ništa ne kaže koliko ih je. Rezervna kopija čuva, šifrirano s ostalim, kad je napravljena; ona od prije
  ove verzije to kaže samo ako to kaže ime njene datoteke (erevos-backup-2026-11-30-0501…), a stariji Erevos to ne uzima
  u obzir.
  Prije **Zamijeni sve** kaže i, u tri kratke liste, šta se vraća, šta počinje ili se povezuje iznova i šta se ne
  vraća, prema svakom dijelu Erevosa i onome što ova rezervna kopija sadrži.
- **Razgovori koji su se nastavili nakon kopije:** vraćanje vraća ključeve svakog razgovora kakvi su tada bili. Poruke
  koje su stigle nakon kopije i već su pročitane nisu u njoj. Razgovor koji se nastavio nakon kopije prestao bi otvarati
  nove poruke, pa svaki vraćeni razgovor, onaj prostora i onaj svakog skrivenog mjesta kad se otvori, sam i tiho
  započinje novi razgovor sa svakim kontaktom, iz najnovijih ključeva koje mu je dao, a njegov {=Erevos} nastavlja u njemu.
  Vaše poruke koje još imaju jednu oznaku (✓) same idu ponovo: oba telefona ponovo šalju, jednom, svoje poruke iz
  posljednje dvije sedmice koje još imaju jedan ✓, a drugi telefon pokazuje svaku samo jednom, čak i ako ju je već imao.
  Ne šalju se ponovo poruke zakazane za kasnije, sigurnosne poruke i fotografije za jedno gledanje. Isto se događa kad
  god se poruke kontakta prestanu otvarati na ovom telefonu, na primjer jer je vratio stariju rezervnu kopiju: Erevos
  sam i tiho započinje novi šifrirani razgovor s njim, najviše jednom na sat, a poruke koje su već u razgovoru ostaju
  kakve jesu. U skrivenim razgovorima, kad se server ne može dosegnuti, prva poruka novog razgovora ide i preko Nostr
  servera kontakta. Razgovor premješten iz prostora u njegove skrivene razgovore započinje novi razgovor ključem tog
  prostora, pa njegov sigurnosni broj ostaje isti.
  Gdje su ključevi koje svaki telefon čuva od drugoga prestari da bi se njima započelo, kao nakon rezervne kopije
  starije od najnovijih ključeva jednog telefona, ili u razgovoru davno premještenom u skrivene razgovore, svaki telefon
  također sam daje drugome svoje najnovije ključeve, izvan razgovora, čim se poruka drugoga ne otvori, i novi razgovor
  započinje njima, kad oba telefona imaju Erevos koji to radi. Skriveni razgovori sve ovo rade samo dok su otvoreni,
  osim ako je uključeno **Primanje dok su zatvoreni**.
  Dok razgovor to radi, njegovi **Detalji** u jednom redu kažu dokle je stigao na ovom telefonu: šta još treba da se
  desi, ili u koliko sati je posljednji put započeo razgovor ili dao svoje ključeve, još jedan dan nakon toga.
  S kontaktom čiji je {=Erevos} stariji, zamolite ga ponovo za njegov link
  za kontakt. Prije nego što
  vraćeni razgovor ponovo piše, njegovi razgovori preskaču ključeve koje su možda koristili od kopije, pa nijedan ključ
  nikad ne zapečaćuje dvije poruke: poruka zapečaćena dvaput omogućila bi onome ko je sačuvao oba paketa da ih pročita
  zajedno. U grupi vraćeni član traži od Erevosa admina da ga ponovo unese, što uspijeva dok je grupa otišla samo malo
  dalje; inače tražite da vas ponovo dodaju.
- [+] **Matrix, XMPP i Nostr:** računi svakog prostora i njegovih skrivenih razgovora nalaze se u rezervnoj kopiji. Nostr
  ključ se vraća sa svojim razgovorima, kakvi su bili. XMPP račun se vraća sa svojom prijavom, kontaktima, razgovorima i
  ključevima koje poznaje od drugih, i nastavlja kao novi uređaj računa: zadržava svoj identitetski ključ, pa aplikacije
  vaših kontakata i dalje poznaju njegov ključ, ali dobija novi ID uređaja, novi resource i nove ključeve, svaki
  razgovor počinje ispočetka, a stari uređaj se skida s lista uređaja računa čim se poveže. Ne može pročitati poruke
  šifrovane za stari uređaj nakon kopije. Matrix račun se na ovom telefonu pušta, bez odjave na serveru, što bi ugasilo
  uređaj na telefonu s kojeg je kopija došla; prostor se ponovo prijavljuje, kao novi uređaj, a njegov sigurnosni ključ
  otvara ranije poruke. Vraćeni kakvi su bili, razgovori takvog uređaja ponovo bi koristili ključeve poruka koje drugi
  odbijaju, a telefon s kojeg je kopija došla možda još koristi uređaj.
- **Zatvoreni razgovori:** rezervna kopija čuva i ono što trebaju **Zvonjava poziva kad su zatvoreni** i **Javi kad
  stigne poruka** skrivenih razgovora, te **I dok je otvoren drugi prostor**. Tako nakon vraćanja, i na drugom
  telefonu, rade kao prije. Rezervna kopija od prije ove verzije nema ništa od toga: njeno vraćanje ostavlja ih kakve
  ih telefon ima.
- **Postavke:** rezervna kopija čuva postavke koje su vaše, a ne telefona: jezik,{~ module,} vibraciju, obavijesti u
  pozadini i broj na ikoni, uštedu baterije, privatnost ekrana, kvalitet fotografija, otvara li se Telefon bez lozinke,
  i kako Erevos dolazi do telefona u blizini (prenoseći njihove poruke, na istom Wi-Fi-ju, preko Wi-Fi Directa, Wi-Fi
  Awarea i LoRa radija, koji se ponovo uključuje samo tamo gdje ga ovaj telefon poznaje). Na Androidu čuva i brze
  odgovore Telefona i pozive koje odbija, one iz grupe kontakata samo tamo gdje ovaj telefon ima grupu tog imena na
  istom nalogu. Automatske rezervne kopije i njihov server vraćaju se sa svojom lozinkom, ali ne i sa svojim folderom,
  u koji Android pušta da piše samo telefon na kojem je izabran: na drugom telefonu **Rezervne kopije** kažu da
  izaberete jedan, a do tada idu samo na server.
- **Jedan po jedan telefon:** rezervna kopija vraćena na drugom telefonu čita iste redove na serveru kao i prvi, i
  svaki preuzima poruke koje drugi tada nikad ne dobije. Koristite je za prelazak na novi telefon, a ne za držanje
  dva.
- **Stari telefon je izgubljen:** telefon koji je izgubljen ili ukraden i još je uključen i dalje čita redove na
  serveru koje je poznavao, pa poruke poslane tamo mogu stići do njega, a nikad do novog telefona. Nakon vraćanja
  rezervne kopije na novom telefonu dodirnite **Stari telefon je izgubljen** pod **Rezervne kopije** (nakon vraćanja
  kopije s drugog telefona Erevos na to upozorava) i recite **Promijeni redove**. Svaki prostor i njegovi skriveni
  razgovori tada prelaze na nove redove na serveru, svaki sljedeći put kad se ovdje otvori, a vaši kontakti i grupe se
  obavještavaju tiho. Stari redovi se ovdje čitaju dok svaki kontakt ne počne pisati u nove, najviše 14 dana, a
  linkovi za kontakt i QR kodovi koje ste dali prije vrijede 14 dana, a zatim više ne. Ono što dolazi preko Nostra{+,
  XMPP-a ili Matrixa} i dalje stiže na stari telefon. Nakon još jednog vraćanja, dodirnite ga ponovo.
- **Diskrecija:** svaki prostor prikazuje isti ekran Rezervne kopije, a rezervna kopija sadrži svaki prostor, pa ni
  jedno ni drugo ne govori koliko ima prostora ni jesu li postavljeni skriveni razgovori. Imena datoteka kažu da je to
  Erevos rezervna kopija, a njihov broj i veličina otprilike pokazuju koliko se čuva.
- [~] **SMS poruke telefona:** na Androidu, **Stavljaj SMS poruke u rezervne kopije** od tada dodaje SMS i MMS poruke
  telefona svakoj rezervnoj kopiji, s najviše 32 MB njihovih slika, dok je Erevos SMS aplikacija. Zapečaćene su
  lozinkom rezervne kopije kao i ostalo. Vraćanje rezervne kopije vraća u SMS poruke telefona svaku poruku koju još
  nema, i ne briše nijednu; Erevos tada također mora biti SMS aplikacija, inače se ostalo vraća bez njih. SMS poruke
  pripadaju telefonu, iste su u svakom prostoru. Stariji Erevos ne otvara rezervnu kopiju koja sadrži SMS poruke.
- [~] **Pozivi telefona:** na Androidu, **Stavljaj pozive u rezervne kopije**, pod **Pozivi telefona**, od tada dodaje
  svakoj rezervnoj kopiji historiju poziva telefona (njegovih 10.000 najnovijih poziva, bez govorne pošte) i
  Androidovu vlastitu listu blokiranih brojeva, dok Android dopušta Erevosu da čita historiju poziva; blokirane
  brojeve samo dok je Erevos aplikacija Telefon ili SMS. Isključeno je dok ga ne uključite, a izbor ide u rezervne
  kopije. Zapečaćeni su lozinkom rezervne kopije kao i ostalo. Vraćanje rezervne kopije dodaje telefonu svaki poziv i
  svaki blokirani broj koji još nema, i ne briše nijedan; Erevos tada mora biti aplikacija Telefon (**Postavke** →
  **Telefon i SMS** → **Telefon**), inače se ostalo vraća bez njih. Android čuva otprilike 500 najnovijih poziva svake
  SIM kartice, pa stariji vraćeni mogu nestati kako stižu novi pozivi. Stariji Erevos ne otvara rezervnu kopiju koja
  sadrži pozive.
- [~] **Red u SMS porukama:** prikvačeni i arhivirani razgovori svakog prostora, otpad, nacrti, filter spama i oznake,
  koliko SMS čeka da bi se mogao povući, SMS poruke za kasnije (**SMS kasnije**), pozivnice, imena iz vaših kontakata,
  smiju li poruke Erevos kontaktima ići SMS-om, i SIM kartica izabrana za svaki broj nalaze se u svakoj rezervnoj
  kopiji, zapečaćeni lozinkom prostora kao i ostalo. Izabrana SIM kartica vraća se samo na istom telefonu, jer svaki telefon daje svojim SIM karticama vlastite oznake: na drugom, SMS poruke i pozivi idu preko njegove podrazumijevane SIM kartice dok tamo ne izaberete jednu. SMS za kasnije čije je vrijeme došlo prije vraćanja ne odlazi sam,
  jer ga je telefon s kojeg je kopija došla možda već poslao: prikazuje se kao neposlan, a dodir na njega šalje ga ili
  briše. Onaj čije vrijeme tek dolazi odlazi u svoje vrijeme. Stariji Erevos ne otvara rezervnu kopiju koja ih sadrži;
  ona koju je napravio stariji {=Erevos} vraća se kao i uvijek, bez njih.
- **Šta se nikad ne vraća:** ono što pripada samom telefonu ne dolazi ni s jednom rezervnom kopijom, pa ga vraćanje
  na drugom telefonu ne može donijeti: otisak prsta ili lice, čiji ključ Android čuva u čipu tog telefona; folderi u
  koje Erevos smije pisati, kao onaj automatskih rezervnih kopija, u koje ga Android pušta samo na telefonu na kojem
  su izabrani; ono što Android dozvoljava Erevosu{~ i koje aplikacije obavljaju pozive i šalju SMS}, što samo vi možete
  dozvoliti na svakom telefonu, pa se nakon vraćanja na Androidu otvaraju **Dozvole**{~ za uključene module}; {~historija
  poziva i Androidova vlastita lista blokiranih brojeva, osim ako je **Stavljaj pozive u rezervne kopije** bilo
  uključeno, kao gore; |}i broj pogrešnih
  lozinki.{+ XMPP račun se vraća kao novi uređaj samog sebe, a Matrix se ponovo prijavljuje, kao gore,}{- Povezani uređaji se ponovo povezuju, kao dolje.}{+ a povezani
  uređaji se ponovo povezuju, kao dolje.}
- **Povezani uređaji:** veza ostaje s telefonom i računarom na kojima je napravljena, i nijedna rezervna kopija je ne
  čuva, ali rezervna kopija čuva ono što telefonu na kojem se vrati omogućava da zatraži od svakog od njih da se
  ponovo poveže. Nakon vraćanja rezervne kopije na drugom telefonu, tamo otvorite **Postavke** → **Podaci i uređaji**
  → **Povezani uređaji**: pod **Iz rezervne kopije** dodirnite **Zatraži ponovno povezivanje** za svaki uređaj koji je
  još vaš, ili **Zaboravi** za onaj koji nije. Uređaj, koji mora biti uključen, prikazuje zahtjev: tamo dodirnite
  **Ponovo poveži** samo ako ste kopiju vratili vi, inače **Ne sada**. Tada se povezuje s novim telefonom bez koda za
  skeniranje, zadržava svoje razgovore i dobija ono što je stiglo od tada; poruke koje su stigle na stari telefon
  nakon kopije ostaju samo na njemu. Kad se jednom ponovo poveže, ni stari telefon ni iko s istom kopijom ne dopire do
  njega. Zahtjev vrijedi 14 dana, a uređaji skrivenog mjesta traže se iznutra tog mjesta. Uređaj sa starijim Erevosom
  ne prikazuje zahtjev: na njemu dodirnite **Odvoji ovaj uređaj**, a zatim ga povežite kao prvi put, pogledajte
  [Povezani uređaji](#devices). Kontakti s ovom verzijom prestaju pisati vašim računarima dok se ne povežu ponovo: telefon im daje novi popis svojih uređaja koji ne navodi nijedan. Ako sat ovog
  telefona kasni za satom izgubljenog, taj popis nestaje čim mu oni pišu, a detalji njihovog razgovora mogu reći da se
  promijenio dan nakon što ste vratili kopiju. Vlastita rezervna kopija povezanog računara sadrži razgovore telefona
  kakvi su bili, ali
  ne i vezu za pisanje u njima: kad se vrate, mogu se tamo čitati, ali ne i pisati u njima, a Erevos to jednom kaže. Da
  biste pisali u njima, ponovo povežite taj računar s telefonom: razgovori koje telefon još ima ostaju, s onim što je
  stiglo u međuvremenu, a ostali nestaju. Na telefonu odvojite uređaj koji je to bio prije. Rezervne kopije pravite na
  telefonu.
- **Verzije:** rezervna kopija se otvara samo u Erevosu jednako novom kao onaj koji ju je napravio, ili novijem. Kopija
  novijeg Erevosa se odbija, a ništa se ne mijenja: prvo ažurirajte Erevos na najnoviju verziju. Erevos prije 6.0.0 za
  kopiju od 6.0.0 nadalje kaže da nije rezervna kopija Erevosa: ažurirajte i njega.

## Dijelovi rezervne kopije kod prijatelja {#backup-pieces}

Lozinka vaših rezervnih kopija može otići prijateljima u dijelovima, pod **Postavke** → **Podaci i uređaji** →
**Dijelovi rezervne kopije**: odaberite **2 od 3**, **2 od 4**, **3 od 4** ili **3 od 5**, zatim isto toliko kontakata,
i dodirnite **Dajte dijelove**. S uključenim automatskim rezervnim kopijama Erevos provjerava je li lozinka koju
upisujete njihova. Sa serverom pod **I na server** dijelovi mogu sadržavati i njegovu adresu, korisničko ime i lozinku,
tako da se s njima mogu pronaći i otvoriti rezervne kopije tamo. Svaki kontakt dobiva poruku koja kaže što je to, a
njegov {=Erevos} čuva dio odvojeno od razgovora, pod **Dijelovi koje čuvate za prijatelje**.

1. **Da je vratite:** zamolite dovoljno njih za njihove dijelove. Svaki dodirne **Prikaži kod** pored vašeg, a vi
   dodirnete **Skeniraj kod** pod **Sastavite svoje dijelove**; ili oni dodirnu **Kopiraj** i pošalju vam tekst na
   drugi način, a vi ga zalijepite i dodirnete **Dodaj**; ili, dok vaš telefon još ima račun, dodirnu **Vrati ga u
   vašem razgovoru**. Zatim dodirnite **Sastavi**: Erevos pokazuje lozinku, a sa serverom u dijelovima **Vrati s tog
   servera** navodi rezervne kopije tamo.
2. **Nova lozinka:** čim vaše rezervne kopije dobiju novu lozinku, ranije dani dijelovi više ne vrijede: dajte nove.

- **Što dio pokazuje:** ništa. Manje dijelova nego što treba ne govori ništa o lozinci, koliko god računalne snage se
  uloži: s njima je svaka lozinka jednako vjerojatna kao bilo koja druga. Svaki dio ima istu veličinu, kakva god da je
  lozinka, i ništa u njemu ne imenuje vas ni ostale prijatelje.
- **Na vašem telefonu:** poruka ostaje u razgovoru, ali njen dio ne: kad ode, ništa na vašem telefonu ne čuva
  dijelove, samo kome su otišli. Tko otvori neki vaš prostor saznaje kome ste dali dijelove, ne i lozinku. Dijelovi
  idu samo kontaktima prostora, ne u skrivene razgovore.
- **Što ne može spriječiti:** dovoljno prijatelja zajedno može otvoriti vaše rezervne kopije ako dobiju i datoteku:
  odaberite ljude koji se ne poznaju svi međusobno. Netko se može predstaviti kao vi, s novog broja ili novog računa,
  da dobije dijelove: prijatelj treba vratiti dio samo vama uživo, ili u razgovoru koji već ima s vama. Prijatelj
  čiji je {=Erevos} stariji od ove verzije vidi poruku, ali ne čuva dio.

**Zašto:** rezervna kopija sigurna je koliko i njena lozinka, a jaka lozinka lako se izgubi. Podijeljena ovako
(Shamirovo dijeljenje tajne), nijedan prijatelj sam, ni nijedan server, ne drži ništa što je otvara.

## Prelazak na novi telefon {#new-phone}

Sve što Erevos čuva prelazi na novi telefon u jednoj rezervnoj kopiji: svaki prostor sa skrivenim razgovorima,
kontaktima, porukama, fotografijama{~, datotekama i Zbirkom| i datotekama}, računi i serveri, zaključavanje, lozinka za paniku i vaše
postavke. Nijedan server ne čuva kopiju za vas, pa ništa ne dolazi samo od sebe: nosi ga rezervna kopija, zapečaćena
svojom lozinkom.

1. **Na novom telefonu instalirajte {=Erevos}:** istu verziju kao na starom telefonu, ili noviju, jer stariji {=Erevos}
   odbija kopiju koju je napravio noviji. Bez interneta ga stari telefon može dati, pogledajte
   [Erevos obližnjem telefonu](#give-app).
2. [~] **Na starom telefonu ga pripremite:** da bi i SMS poruke telefona prešle, uključite **Stavljaj SMS poruke u
   rezervne kopije** pod **Rezervne kopije**, a za njegovu historiju poziva **Stavljaj pozive u rezervne kopije**. Zbirka izostavljena iz kopija ostaje iza: vratite je unutra, ili joj dajte
   WebDAV server, pogledajte [Zbirka](#collection).{+ Imajte pri ruci svoj sigurnosni ključ za Matrix, jer se Matrix
   ponovo prijavljuje na novom telefonu.}
3. **Na starom telefonu napravite kopiju:** pod **Postavke** → **Podaci i uređaji** → **Rezervne kopije** dodirnite
   **Napravi rezervnu kopiju**, ili **Napravi kopiju sada** s automatskim kopijama. Napravite je posljednju, tik prije
   prelaska, i od tada ne otvarajte Erevos na starom telefonu: ono što stigne poslije čeka na serverima novi.
4. **Prenesite je:** kopirajte rezervnu kopiju i svaku datoteku čije ime počinje kao njeno, sve u jednom folderu, na
   novi telefon, kablom, memorijskom karticom ili aplikacijom za oblak. Kopija na vašem serveru ne treba kopiranje.
5. **Na novom telefonu vratite:** pri prvom pokretanju dodirnite **Već imam {=Erevos} na drugom telefonu** (ili prođite
   prvo pokretanje).{~ Na Androidu, zbog SMS poruka, neka Erevos i tamo bude SMS aplikacija.} Zatim pod **Postavke** →
   **Podaci i uređaji** → **Rezervne kopije** dodirnite **Vrati rezervnu kopiju** i izaberite datoteku, ili **Vrati sa
   servera** i dajte adresu servera, korisničko ime i lozinku; upišite lozinku rezervne kopije i recite da. Erevos se
   otvara kakav je bio stari telefon, s istim lozinkama. U web-aplikaciji red glasi **Prelazim s drugog preglednika ili telefona**, pogledajte [U drugom pregledniku](#another-browser).
6. **Na novom telefonu ponovo podesite ono što pripada telefonu:** **Dozvole** se otvaraju za ono što Android treba
   dozvoliti. Zatim ponovo uključite otisak prsta ili lice (pogledajte [Zaključavanje lozinkom](#lock)), ponovo
   izaberite folder automatskih kopija pod **Rezervne kopije**, i SIM za svaki broj{+, i prijavite se u Matrix njegovim
   sigurnosnim ključem}.
7. **Na starom telefonu obrišite Erevos:** kad novi telefon pokaže vaše razgovore i nove poruke stižu tamo, dodirnite
   **Obriši sve sada** pod **Postavke** → **Privatnost i sigurnost** → **Gumb za paniku**. Ne **Obriši me odasvud**: to
   briše redove na serverima koje čita novi telefon.

- **Jedan telefon odjednom:** oba telefona čitaju iste redove na serverima, a poruka ide onom koji je prvi uzme, pa je
  drugi nikad ne dobije. Držite stari zatvoren od kopije nadalje, i obrišite ga na kraju.{~ Do tada ne brišite nijednu datoteku njegove Zbirke: nestala bi i sa servera Zbirke, a novi telefon je možda ima samo tamo.}
- **Vaši kontakti:** svaki prostor zadržava svoj server, svoj token i svoj kućni server, pa nema ničega za ponovno
  upisivanje ni pozivnice za traženje. Vaši kontakti vam pišu kao prije.
- **Skriveni razgovori:** svako skriveno mjesto dolazi s kopijom, svako sa svojim PIN-om, a ništa na novom telefonu ne
  govori da ih ima, pogledajte [Skriveni razgovori](#hidden).
- [+] **Matrix, XMPP i Nostr:** Nostr ključ nastavlja kakav je bio, XMPP račun kao novi uređaj samog sebe, a Matrix se
  ponovo prijavljuje kao novi uređaj, a njegov sigurnosni ključ otvara ranije poruke, pogledajte
  [Rezervne kopije](#backup).
- **Povezani uređaji:** na novom telefonu, pod **Postavke** → **Podaci i uređaji** → **Povezani uređaji**, dodirnite
  **Zatraži ponovno povezivanje** za svaki računar ili preglednik koji je još vaš, zatim **Ponovo poveži** na njemu:
  zadržava svoje razgovore, bez koda za skeniranje. Uređaje skrivenog mjesta iznutra tog mjesta. Uređaj sa starijim
  Erevosom: na njemu dodirnite **Odvoji ovaj uređaj**, zatim ga povežite s novim telefonom kao prvi put. Pogledajte
  [Rezervne kopije](#backup).
- [~] **Zbirka:** dolazi u datotekama kopije. Ona izostavljena iz kopija dolazi samo s svog WebDAV servera, svaka datoteka
  kad se otvori; ona bez jednog i drugog ostaje na starom telefonu, a brisanje je briše.
- **{~Moduli i postavke:** uključeni moduli, jezik|Postavke:** jezik} i druge postavke dolaze s kopijom. Ono što Android čuva za svaki
  telefon ostaje tamo, kao ono što dopušta Erevosu{~; historija poziva i njegovi blokirani brojevi dolaze također kad je
  uključeno **Stavljaj pozive u rezervne kopije**}.
- **Nedostaje datoteka:** ako datoteka kopije nedostaje ili je oštećena, Erevos kaže koja i ne mijenja ništa, osim ako
  izaberete da vratite ostalo bez nje: tada razgovori prikazuju fotografije koje je sadržavala kao da nisu na ovom telefonu.
- **Ako je stari telefon izgubljen:** vratite najnoviju kopiju na novi telefon čim možete, i sa svog servera, zatim
  dodirnite **Stari telefon je izgubljen** pod **Rezervne kopije**, da ne čita ništa više vaše na serverima. Ako ste
  izgubili lozinku kopije, prijatelji koji drže njene dijelove mogu je vratiti, pogledajte
  [Dijelovi rezervne kopije kod prijatelja](#backup-pieces).

**Zašto:** Erevos ne čuva ništa vaše na serveru koji bi to mogao vratiti, pa nijedan račun ne nosi vaše razgovore na
novi telefon. Jedna rezervna kopija, zapečaćena svojom lozinkom, nosi sve, i samo je vi možete otvoriti.

## U drugom pregledniku {#another-browser}

Web-aplikacija čuva vaš Erevos u onom jednom pregledniku u kojem je otvorena. Drugi preglednik, ili isti na drugom
uređaju, počinje prazan, i ništa ne prelazi samo od sebe. Kako prelazi zavisi od toga gdje je vaš Erevos.

**Preglednik je povezan s vašim telefonom.** Vaš Erevos je na telefonu, a preglednik je jedan od njegovih povezanih
uređaja:

1. U novom pregledniku otvorite adresu i dodirnite **Poveži s mojim telefonom**, pored **Već imam Erevos na
   telefonu**. Skenirajte kôd telefonom i, za cijelu historiju, izaberite **Sve** i **I fotografije i datoteke**.
2. Na telefonu, pod **Postavke** → **Podaci i uređaji** → **Povezani uređaji**, dodirnite **Odvoji** ispod starog
   preglednika.

**Web-aplikacija je sam vaš Erevos**, kao na iPhoneu bez telefona pored njega. Prenosi ga rezervna kopija:

1. U starom pregledniku, pod **Postavke** → **Podaci i uređaji** → **Rezervne kopije**, dodirnite **Napravi rezervnu
   kopiju**. Sačuvajte kopiju i svaku datoteku čije ime počinje kao njezino. Kopiju na vašem serveru ne treba
   kopirati, ako taj server pušta web-aplikaciju do sebe. Od tada ne otvarajte Erevos u starom pregledniku.
2. U novom pregledniku otvorite adresu. Pri prvom pokretanju dodirnite **Prenesite ovdje**, pored **Prelazim s drugog
   preglednika ili telefona**, zatim **Otvori rezervne kopije** i **Vrati rezervnu kopiju**: izaberite kopiju pa sve
   njezine datoteke, ili dodirnite **Vrati sa servera**. Upišite lozinku rezervne kopije i recite da. Erevos se otvara
   kakav je bio, s istim lozinkama.
3. U starom pregledniku, čim novi pokaže vaše razgovore i nove poruke počnu stizati tamo, dodirnite **Obriši sve
   sada** pod **Postavke** → **Privatnost i sigurnost** → **Gumb za paniku**. Ne **Obriši me odasvud**: to briše
   redove na serveru koje čita novi preglednik.

- **Prvo otisak:** da uporedite otisak ključa izdanja prije nego što upišete lozinku rezervne kopije, dodirnite
  **Počnite**, provjerite ga pod **Postavke** → **Privatnost i sigurnost** → **Ova web-aplikacija** (pogledajte
  [Na iPhoneu, iz preglednika](#iphone)), pa vratite kopiju pod **Rezervne kopije**.
- **Jedno mjesto u isto vrijeme:** stari i novi preglednik čitaju iste redove na serveru, kao dva telefona,
  pogledajte [Prelazak na novi telefon](#new-phone).
- **S telefona:** rezervna kopija napravljena na telefonu vraća se u pregledniku na isti način.

**Zašto:** ono što preglednik čuva pripada samo tom pregledniku, a Erevos ne čuva ništa vaše na serveru koji bi vam
to mogao vratiti. Dakle, ili ga telefon daje novom pregledniku, ili ga prenosi rezervna kopija.

## SOS {#sos}

Kad vam treba pomoć, Erevos može obavijestiti kontakte koje ste ranije izabrali, u **Postavke** → **Privatnost i
sigurnost** → **SOS**; isti ekran se otvara i preko **SOS** u meniju **⋯** početnog ekrana, odmah ispod gumba za
paniku.

1. **Ko ga dobija:** dodirnite kontakte, do 10. Prikazuju se samo kontakti ovog prostora, nikad kontakti skrivenog
   razgovora.
2. **Šta kaže:** vaše riječi, ili **SOS: Treba mi pomoć.** ako ostavite prazno; a **S tim gdje sam**, na Androidu,
   šalje i gdje je telefon. Kad ga odaberete, Android jednom pita smije li Erevos vidjeti gdje je telefon.
3. **Odbrojavanje prije slanja:** 5, 10 ili 15 sekundi.
4. **SOS:** dodirnite crveni gumb. Počinje odbrojavanje, s **Otkaži**, dok telefon traži gdje ste; na kraju vaše riječi
   idu svakom kao poruka njegovog razgovora, šifrovane s kraja na kraj, s mjestom na karti i kao riječi, za stariji
   Erevos ili LoRa{~ ili SMS}. Ako se mjesto ne pronađe za još nekoliko sekundi, ide bez njega, i to kaže.

- **Gdje nema puta:** čeka u tom razgovoru, kao svaka poruka, i ide sam čim ga server, telefon u blizini ili LoRa{~ ili SMS}
  mogu preuzeti. Ekran kaže kolikima je otišao i za koliko njih još čeka.
- **Nikad samo:** šalje ga samo vaš dodir, i ne ide nikome drugom. U opasnosti prvo pozovite 112 ako možete.
- **Zaustavlja ga samo Otkaži:** kad ga dodirnete, izlazak s ekrana ne zaustavlja odbrojavanje; ako Erevos ode iz prvog
  plana ili se zaključa tokom njega, SOS ide odmah, s mjestom gdje ste ako ga je telefon dotad našao. Zaključavanje
  čeka do 15 sekundi da prvo ode, i preko servera; ono što dotad nije otišlo ide pri sljedećem otključavanju.
- **Kad vam stigne SOS:** na Androidu zvoni kao alarm, čak i s utišanim zvonom, i pokazuje se preko drugih aplikacija;
  zaključan, ekran kaže samo da ste nekome potrebni. Da se čuje i uz Ne ometaj, propustite ga jednom: Android
  **Postavke** → **Aplikacije** → **Erevos** → **Obavijesti** → **Erevos: nekome si potreban** → **Zanemari Ne
  ometaj**. Onaj od kontakta skrivenog razgovora ne zvoni kao alarm. Vaš SOS tako zvoni na njihovom telefonu samo ako
  je njihov {=Erevos} dovoljno nov, i najviše jednom u minuti za isti kontakt.
- **Od lozinke za paniku:** [lozinka za paniku](#panic) postavljena dok je ovaj prostor otvoren šalje i ovaj SOS, tiho,
  prije nego što se Erevos obriše.

**Zašto:** u hitnom slučaju nema vremena otvarati svaki razgovor i pisati. Kontakti se biraju mirno unaprijed, a jedan
dodir radi ostalo.

## Prekidač za osobu u opasnosti {#dead-switch}

Vaše riječi same idu kontaktima koje odaberete ako ne otvorite Erevos koliko odaberete. **Postavke** → **Privatnost i
sigurnost** → **Prekidač za osobu u opasnosti**.

1. **Ko ga dobija:** dodirnite kontakte, do 10. Vide se samo kontakti ovog prostora, nikad kontakti skrivenog
   razgovora.
2. **Šta kaže:** vaše riječi, ili uobičajene koje kažu da niste mogli otvoriti Erevos; **S tim gdje sam sada** dodaje
   gdje je telefon kad ga postavljate.
3. **Ako ne otvorim Erevos:** 6 ili 12 sati, 1, 2 ili 3 dana, ili sedmicu. Zatim **Postavi**.

- **Kako ide:** svako od njih dobija sigurnosnu poruku u svom razgovoru (vidi Pošalji kasnije), šifrovanu s kraja na
  kraj i čuvanu na serveru, koji je sam šalje u njeno vrijeme, čak i ako je ovaj telefon izgubljen, slomljen ili
  ugašen. Svaki put kad otvorite Erevos nakon lozinke, odgađa se za isto toliko. Dok je server ne čuva, ne može otići
  bez ovog telefona: ekran to kaže.
- **Zaustavite ga:** obrišite ga u razgovoru ili dodirnite **Zaustavi sve** na ovom ekranu.
- **Obriši i ovaj telefon:** isključeno, osim ako nakon upozorenja odaberete 24, 48 ili 72 sata ili sedmicu. Tada, ako
  se Erevos toliko ne otvori nakon lozinke, u bilo kojem prostoru, briše se na ovom telefonu pri sljedećem pokretanju,
  prije lozinke: svaki prostor, svaki razgovor{~, Zbirku} i ključeve. Samo rezervna kopija vraća nešto, a ugašen telefon,
  putovanje bez otvaranja Erevosa ili zaboravljena lozinka također ga brišu. Nije u rezervnim kopijama ni na telefonu
  na koji pređete. Ko čita memoriju ovog telefona mogao bi znati da je takvo vrijeme postavljeno, ne iz kojeg
  prostora.
- **Šta se računa kao otvaranje:** Erevos otvoren poslije lozinke i dodirnut njegov ekran, i bez interneta, u bilo
  kojem prostoru. Provjerava se i kada se ekran lozinke ponovo pojavi. Telefon s pogrešnim satom, unaprijed, može se
  obrisati ranije.
- **Zaustavi sve** zaustavlja svaku sigurnosnu poruku koja čeka u ovom prostoru, i one postavljene u razgovoru.

**Zašto:** ako vam se nešto desi, ili vam uzmu telefon, ljudi koje ste odabrali saznaju to bez da iko mora išta
uraditi.

## Gumb za paniku {#panic}

Kad ste u opasnosti, Erevos se može odmah obrisati, u **Postavke** → **Privatnost i sigurnost** → **Gumb za paniku**:
dodirnite **Obriši sve sada** i potvrdite s **Obriši**. Na Androidu, u web aplikaciji, na računalu i na Sailfish OS-u.

Da ga brzo nađete u nuždi, on je i prvi, crvenom bojom, u meniju **⋯** početnog ekrana, a dugo držanje lokota na vrhu
početnog ekrana odmah ga otvara. Dodir na lokot i dalje zaključava; samo dugo držanje otvara gumb za paniku, a tamo
**Obriši sve sada** i dalje pita još jednom.

- **Što se briše:** svaki prostor s njegovim skrivenim razgovorima, s njihovim kontaktima, porukama, fotografijama,
  datotekama i ključevima; zaključavanje i njegove lozinke; {+Matrix, XMPP i Nostr računi i }tokeni servera; postavke i
  lozinka automatskih rezervnih kopija, i njihovog servera. Na Androidu se Erevos zatim zatvara, a sljedeći put se
  otvara kao tek instaliran. S odabranim **I automatske rezervne kopije u** prvo se brišu datoteke kopija ondje.
- **Što ostaje:** ono do čega Erevos ne može doći: rezervne kopije koje ste kopirali drugdje ili poslali na server
  (njihova ih lozinka i dalje štiti), ono što server čuva za vas dok ne istekne, i ono što imaju vaši kontakti.
- **I na njihovim telefonima:** ondje izaberite razgovore čije se poruke brišu i na drugoj strani. Kad **Obriši sve
  sada** briše, Erevos prvo traži od telefona tih kontakata da obrišu poruke svog razgovora s vama, kao što radi
  **Obriši poruke** → **Oba telefona**, i na to čeka najviše nekoliko sekundi. Isključen telefon ih briše kad njegov
  {=Erevos} sljedeći put provjeri server. Bez puta do servera u tom trenutku, zahtjev ne ide i ne pokušava se ponovo.
  Traži to i lozinka za paniku, s onim što joj je pripremljeno (vidi Lozinka za paniku niže); aplikacija za paniku ne.
  Skriveni razgovori se ne mogu izabrati.

1. **Iz aplikacije za paniku:** na Androidu aplikacija za paniku poput Ripplea jednim pokretom briše aplikacije koje
   odaberete. Instalirajte jednu i u njoj odaberite Erevos: Erevos otvara ovaj zaslon, nakon svoje lozinke, i pita.
   Dodirnite **Recite da**.
2. **Samo ta aplikacija:** samo aplikacija kojoj ste rekli da može obrisati Erevos, i to samo dok je **Aplikacija za
   paniku smije obrisati Erevos** uključeno. Erevos provjerava ime aplikacije i njezin potpis: druga aplikacija, ili
   isto ime koje je netko drugi ponovno instalirao, ne može. Ažuriranje aplikacije koje prelazi na novi ključ na način
   koji Android dopušta (rotacija ključa) i dalje je pouzdano. **Prestani vjerovati** to završava.
4. **Kad je Erevos odbio:** ako je pouzdana aplikacija tražila brisanje dok je prekidač bio isključen, ili potpisana
   drugim ključem, ovaj zaslon to kaže crveno, s danom i satom. Kad je aplikacija potpisana drugim ključem, **Vjeruj
   aplikaciji … ovakvoj kakva je sada** joj ponovno vjeruje: recite da samo ako ste je sami ažurirali.
3. **Nakon brisanja:** zaboravlja se i aplikacija za paniku: recite joj ponovno da kad opet postavite Erevos.

- **Na računalu i na Sailfish OS-u:** nema aplikacije za paniku, samo **Obriši sve sada**, uz **I automatske rezervne
  kopije u** njihovu mapu ako to odaberete. Na računalu se Erevos zatim ponovno pokreće kao tek instaliran; na Sailfish
  OS-u se zatvara. Stavka privjeska za Erevos ostaje na računalu, ali ono što je zapečaćivala je nestalo, pa ne otvara
  ništa.
- **Što ne može sakriti:** na telefonu se i bez lozinke i dalje vidi da je Erevos instaliran i da ga aplikacija za
  paniku smije obrisati, ali ne i što je u njemu bilo.
- **Obavještavanje drugih aplikacija (Android):** pod **Obavijesti druge aplikacije** biraš aplikacije koje Erevos
  obavještava kad briše, kao panik aplikacija, dugmetom, panik lozinkom ili panik aplikacijom. Svaka te prvo pita smije
  li Erevos. Fasouli se tada zaključa: zatvori se i pri otvaranju ponovo traži svoje zaključavanje.

**Zašto:** na granici ili pri uhićenju možda nema vremena otvoriti svaki razgovor. Jedan dodir, ili pokret aplikacije
za paniku, ne ostavlja ništa za otvoriti.

### Lozinka za paniku

Kad je zaključavanje lozinkom uključeno, isti zaslon ima i odjeljak **Lozinka za paniku**: zasebnu lozinku koja,
upisana na zaslonu za zaključavanje, briše Erevos kao **Obriši sve sada**. Na Androidu, u web aplikaciji, na računalu
i na Sailfish OS-u.

1. Dodirnite **Postavi lozinku za paniku**, upišite je dvaput (najmanje 4 znaka) i dodirnite **Sačuvaj**. Mora se
   razlikovati od svake lozinke vaših prostora: Erevos odbija onu koja otvara prostor, a lozinka nijednog prostora ne
   može to postati kasnije.
2. Upisana na zaslonu za zaključavanje, prikazuje **Pogrešna lozinka**, kao i svaka pogrešna, a Erevos odmah briše
   sve. Na Androidu se Erevos zatim zatvara, a sljedeći put se otvara kao tek instaliran, a brišu se i automatske
   rezervne kopije u njihovoj mapi kad je uključeno **I automatske rezervne kopije u** pod **Iz aplikacije za
   paniku**; drugdje ostaju.
3. **Isključi lozinku za paniku** opet je čini samo pogrešnom lozinkom. Ponovno postavljanje zamjenjuje prethodnu.
   Isključivanje zaključavanja lozinkom isključuje i nju.

- **Ništa je ne pokazuje:** Erevos od prvog pokretanja čuva mjesto za lozinku za paniku, nasumično dok se neka ne
  postavi i istog oblika poslije, i provjerava ga svakom lozinkom upisanom na zaslonu za zaključavanje, na isti način
  i jednako dugo. Zato ni ono što telefon čuva ni trajanje provjere ne pokazuju je li neka postavljena, a ni ovaj
  zaslon vam to ne može reći: ako niste sigurni, postavite je ponovo.
- **Samo na zaslonu za zaključavanje:** upisana bilo gdje drugdje gdje Erevos traži lozinku, samo je pogrešna lozinka.
  Rezervne kopije je čuvaju onakvu kakva je bila kad su napravljene. Dok pogrešni pokušaji tjeraju zaslon za
  zaključavanje da čeka (pogledajte [Zaključavanje lozinkom](#lock)), čeka i ona.
- **Šta prvo šalje:** prije brisanja tiho šalje, najviše nekoliko sekundi, ono što joj je prostor otvoren kad ste je
  postavili pripremio dok ste ga koristili: vaš [SOS](#sos), s mjestom gdje vas je Erevos zadnji put našao u zadnjih 6
  sati, ako jeste, i zahtjeve da se obrišu razgovori izabrani pod **I na njihovim telefonima**. Zaključan prostor ne
  može ništa poslati, pa ih šifrira unaprijed, svakih 12 sati dok ga koristite i ponovo kad ih promijenite, trošeći
  svaki put po jedan ključ poruke svakog od tih razgovora. Svaki prostor radi isto, bila lozinka za paniku njegova ili
  ne, pa ni to ništa ne pokazuje. Dok je Erevos zaključan Tor ne radi, pa u prostoru koji ide preko Tora i za
  razgovore s **Preko Tora** ne šalje ništa. SOS kaže kada je telefon bio tamo gdje kaže.

**Zašto:** netko vas može natjerati da otvorite Erevos. S lozinkom za paniku možete izgledati kao da dajete svoju, a
ono što bi vidio nestalo je prije nego što se zaslon promijeni.

## Obriši me odasvud {#forget}

Kad želiš da nestane ono što serveri čuvaju o tebi, u **Postavke** → **Privatnost i sigurnost** → **Obriši me odasvud**:
dodirni **Obriši me odasvud** i dvaput reci da. Tvoj telefon zadržava sve što ima; ovo nije [Gumb za paniku](#panic), koja
briše telefon.

- **Što nestaje:** svaki red koji ovaj prostor ima na serverima, s porukama koje u njemu čekaju: tvoj, onaj koji imenuje tvoju
  vezu za kontakt, redovi tvojih grupa, tvojih kontakata, tvog kućnog servera, {+oni za obavijesti Matrixa i XMPP-a, }vrata tvojih
  javnih grupa i povezanih uređaja. Također poruke koje server drži da ih pošalje kasnije, datoteke koje su stigle i čekaju na
  njemu te pozivnice koje si napravio/napravila a nitko ih nije upotrijebio. Skriveni razgovori koji primaju i dok su zatvoreni
  odlaze s prostorom, ostali kad ih otvoriš dok je prostor zaustavljen. Popisi na ekranu izostavljaju skrivene razgovore, da
  nikad ne pokažu da ih ima. Erevos traži i od svakog Nostr servera da zaboravi ključeve na kojima tvoji razgovori
  čitaju (zahtjev da nestane, NIP-62): preko Tora kad je Tor uključen, izravno kad je isključen. Kad je Tor uključen, ali
  još nije spreman, Nostr se ne pita; pričekaj da bude i obriši ponovo.
- [+] **Matrix, XMPP, Nostr:** s opcijom **Odjavi se i s Matrixa i XMPP-a te obriši Nostr račun napravljen ovdje** ti se računi
  ovdje odjavljuju. Sami računi ostaju na svojim serverima, koji su njihovi, a ne Erevosovi. Nostr račun donesen iz druge
  aplikacije ostaje kakav jest.
- **Prostor se zaustavlja:** ne prima i ne šalje ništa, pa se nijedan red ne pravi odmah ponovo (Erevos sam iznova napravi izgubljen
  red). **Pokreni ponovo** to završava: prave se novi redovi, kao kad ih je server izgubio, a kontakti se obavještavaju tiho. Daj im
  i novu vezu za kontakt, jer stare imenuju redove kojih više nema.
- **Do čega ne dopire:** telefona tvojih kontakata, Nostr servera koji ne rade što se traži{-, te}{+,} datoteka poslanih preko servera za
  datoteke{+ te Matrix i XMPP servera}. Zaslon navodi što je obrisano, što je već nestalo i što nije dosegnuto; **Obriši ponovo**
  pokušava ostalo.

**Zašto:** server, čak i onaj kojem vjeruješ, mjesto je koje čuva nešto od tebe. Ovo je jedan dodir koji sve uzima natrag bez
brisanja telefona, za kad napuštaš server ili zatvaraš poglavlje života.

## Uvezeni razgovori {#import}

Vaši stari razgovori iz Telegrama i WhatsAppa mogu doći u Erevos, za čitanje, sa svojim fotografijama, videozapisima,
glasovnim porukama i datotekama, a oni iz Vibera sa svojim riječima. Ostaju na ovom telefonu, zapečaćeni u prostoru u
koji ih unesete, i ne idu nikome, osim ako jedan podijelite s osobom s kojom je vođen (niže).

Prvo izvezite razgovor iz druge aplikacije:

- **WhatsApp:** otvorite razgovor, zatim **Više**, **Izvezi chat**, **Uključi medije**, i sačuvajte .zip na telefon.
  **Bez medija** donosi samo riječi.
- **Telegram Desktop:** **Izvezi historiju razgovora**, format **JSON**, s fotografijama, videozapisima, glasovnim
  porukama i datotekama koje želite. Zatim napravite .zip od foldera koji je napravio (na Windowsu: desni klik na
  njega, **Pošalji na**, **Komprimovana (zipovana) fascikla**) i kopirajte .zip na telefon. Samo **result.json**
  donosi samo riječi.
- **Viber:** sam Viber ne izvozi razgovore. Na Androidu, aplikacija **Backup Text for Viber** čuva razgovor kao
  .html datoteku: kopirajte je na telefon. Dolaze samo riječi, s Viberovim emotikonima kao emoji. Vaše vlastite
  poruke tamo nemaju ime, pa dolaze kao **Ja**, već izabrano kao vi. Poruke s datumom prije nego što je Viber
  postojao, kao 1970, potiču s telefona s pogrešnim satom: dolaze bez vremena.

Zatim:

1. U Erevosu otvorite **Postavke** → **Podaci i uređaji** → **Uvezeni razgovori** i dodirnite **Uvezi datoteku**, a
   zatim izaberite datoteku.
2. Erevos kaže šta je pronašao, s brojem fotografija i datoteka i koliko su ukupno velike. Dodirnite svoje ime, kako
   bi se vaše poruke prikazivale desno, i dodirnite **Zadrži**. Datoteke dolaze jedna za drugom, a Erevos kaže koliko
   ih je i koji je njihov dio unesen. **Otkaži** tada to zaustavlja i ne zadržava nijednu.
3. Sami obrišite izvezenu datoteku s telefona: Erevos čuva vlastitu zapečaćenu kopiju, ali datoteka koju ste
   sačuvali nije zapečaćena.

Da biste nastavili razgovor u Erevosu, i drugoj osobi treba {=Erevos}:

1. S **Dodaj kontakt** dodajte je kao kontakt preko servera, kao u [Razgovor preko servera](#relay).
2. Otvorite uvezeni razgovor, dodirnite **Nastavi u Erevosu** i izaberite tu osobu.
3. Njen razgovor sada prikazuje stare poruke ispred novih, kao da su oduvijek bile u Erevosu: u oblačićima, po
   danima, s vremenima, i **Nastavljeno u Erevosu** između njih i novih. **Otvori razgovor** vodi vas tamo, a kontakt
   kojem niste dali ime preuzima ime uvezenog razgovora.

**Iznutra iz razgovora:** razgovor s kontaktom ima **Uvezeni razgovori** u svojim **Detalji**, iznad **Privatnost**.
**Uvezi razgovor ovdje** unosi datoteku direktno u taj razgovor, bez prolaska kroz **Postavke**: kad datoteka sadrži
nekoliko razgovora, kao što to radi Telegramov izvoz svih razgovora, pita koji se nastavlja ovdje i nudi najduži. Svaki
uvezeni razgovor koji se tamo nastavlja naveden je s tri dugmeta:

- **Samo u razgovoru** ga vadi iz **Postavke** → **Podaci i uređaji** → **Uvezeni razgovori**: prikazuje se samo u
  tom razgovoru, kao da je oduvijek bio tamo. Razgovor unesen iz detalja razgovora čuva se tako od početka.
  **Prikaži i u „Uvezeni razgovori“** ga vraća na popis, a to radi i sam popis, kad tog kontakta više nema.
- **Odvoji** prestaje ga prikazivati u razgovoru; ostaje u **Uvezeni razgovori**, za čitanje ili nastavljanje s
  nekim drugim.
- **Obriši** ga briše s telefona, s njegovim fotografijama i datotekama, nakon pitanja.

**Zašto:** stari razgovor pripada osobi s kojom je vođen, pa se unosi, čuva i briše tamo gdje s njom razgovarate, a
popis u **Postavke** čuva samo ono što nema kamo drugo. Ništa od toga ne napušta telefon, osim ako ga podijelite.

- **Fotografije, videozapisi, glasovne poruke i datoteke** dolaze iz .zip datoteke, svaka zapečaćena u ovom prostoru
  kao datoteka u razgovoru. Fotografije se prikazuju u razgovoru kad dođete do njih, a naljepnice kao naljepnice;
  dodirnite fotografiju ili datoteku da je vidite samu i **Sačuvaj** je. Glasovne poruke i pjesme puštaju se direktno
  u razgovoru dodirom; videozapis se pušta u vlastitoj aplikaciji telefona kad se sačuva. Zadržite prst na uvezenoj
  poruci da je **Kopiraj** ili **Otvori** njenu datoteku. **Traži u ovom razgovoru** pronalazi i uvezene poruke.
  Datoteke veće od 4 GB, i one koje izvoz ne sadrži, ostaju izvan, a razgovor kaže gdje je neka bila.
- **Prostor na telefonu:** dok .zip dolazi, telefonu treba otprilike dvostruko više slobodnog prostora od njegove
  veličine, jer Erevos čita njegovu kopiju i čuva datoteke zapečaćene. I uvezene datoteke su u rezervnim kopijama,
  kao i ostale datoteke.
- **Samo za čitanje:** uvezene poruke ne šalju se kao poruke, pa ih drugi telefon ima samo ako s njim podijelite
  razgovor. Erevos ne može pokazati ko ih je zaista napisao.
- **Obavještenja i pozivi** iz druge aplikacije izostavljaju se, a razgovor kaže koliko ih je.
- **I u skrivenim razgovorima:** u **Detalji** skrivenog razgovora, **Uvezi razgovor ovdje** zadržava razgovor s tim
  mjestom, šifriran njegovim ključem, i prikazuje ga samo u tom razgovoru, nikad u **Postavke** → **Podaci i uređaji**
  → **Uvezeni razgovori**; tamo se može samo obrisati. Razgovor premješten u skrivene razgovore nosi sa sobom
  razgovore uvezene u njega, koji se tamo čuvaju samo u njemu, i vraća ih ako se vrati.
- **Obriši poruke** u razgovoru ostavlja uvezene: njih obrišite u **Detalji** razgovora, pod **Uvezeni razgovori**,
  ili u **Postavke** → **Podaci i uređaji** → **Uvezeni razgovori**.

**Podijelite ga s tom osobom:** osoba s kojom se uvezeni razgovor nastavlja može ga i sama imati. U **Detalji** njenog
razgovora, pod **Uvezeni razgovori**, dodirnite **Podijeli s kontaktom** i njeno ime; u **Postavke** → **Podaci i
uređaji** → **Uvezeni razgovori** razgovor koji se s nekim nastavlja ima isto dugme, koje otvara razgovor s tom osobom.
Erevos kaže koliko poruka i koliko MB ide, i prvo pita. Zatim svi razgovori uvezeni s njom idu zajedno, ma koliko veliki
bili, svaka poruka sa svakom sačuvanom fotografijom, videozapisom, glasovnom porukom i datotekom, samo njoj, šifrirano s
kraja na kraj preko vašeg servera, a razgovor kaže da ste ga podijelili.

- **Na njenoj strani** ne treba ništa raditi: njen {=Erevos} odmah čuva poruke, kaže u razgovoru ko ih je podijelio, odakle
  i koliko, i prikazuje ih prije novih, samo za čitanje, kao uvezeni razgovor. Fotografije i datoteke stižu postepeno, a
  ispod tog reda piše koliko ih je stiglo, **Datoteke: 3 od 10**. Strane su zamijenjene: ono što ste vi napisali
  prikazuje se kao vaše, s njene lijeve strane, a u razgovoru dvoje ono što je ona napisala prikazuje se kao njeno,
  desno; u grupi svako zadržava svoje ime. Čuva se samo u vašem razgovoru tamo, a može ga obrisati u njegovim
  **Detalji**. Njeni povezani uređaji čuvaju samo poruke.
- **Ponovo podijeljen**, zauzima mjesto kopije koju je imala, pa nikad nije tamo dvaput. Razgovor koji je neko podijelio
  s vama ne dijeli se dalje.
- **Samo s njom:** samo s Erevos kontaktom s kojim se razgovor nastavlja, nikad s grupom, i ne može se proslijediti. U
  skrivenim razgovorima radi isto, a na njenoj strani ostaje na mjestu gdje je vaš razgovor, i u skrivenim.
- **U krugovima:** fotografije i datoteke idu poslije poruka, po nekoliko desetina MB odjednom: svaki krug čeka na vašem
  serveru dok ga njen telefon ne preuzme i ne obriše tamo, i onda ide sljedeći. Tako ide razgovor bilo koje veličine,
  svaka datoteka do 4 GB, i treba mu malo prostora na serveru, koji dijele i druge datoteke; kad je server pun, Erevos
  čeka i pita ponovo, svaki put malo kasnije. Nastavlja se kad god Erevos radi na oba telefona, i nakon što je neki bio
  ugašen ili van mreže neko vrijeme; krug koji se ne preuzme za 12 dana ponovo se stavlja na server prije nego istekne.
  Datoteka u međuvremenu obrisana s ovog telefona navodi se kao ona koja je ostala.
- **Dokle je stiglo** vidi se ispod vašeg reda u razgovoru, **Dijeljenje, 40%**. Dodirnite ga za **Prekini dijeljenje**:
  ono što čeka na serveru se uklanja, a njen {=Erevos} briše ono što je stiglo. Ako ona obriše razgovore, zaustavlja se na
  isti način.
- **Sa servera s kojeg njihov {=Erevos} ne uzima sam**, razgovori čekaju kod njih dodir na njihov red; onda piše dokle su
  stigli, **Stiže, 40%**, a vaš red kaže **Dijeljenje · njihov telefon ga preuzima**. Ako nisu mogli doći, kažu to oba
  telefona, a njihov dvaput zavibrira: dodirnu ga da pokušaju ponovo. Uzimanje odande bez Tora pokazuje tom serveru
  njihovu internet adresu, i {=Erevos} to prvo kaže.
- **Stariji Erevos** umjesto toga dobija datoteku, **Razgovor (Telegram).json**, s porukama unutra kao tekst, i nijednu
  fotografiju ni datoteku.

> Datoteka uvezenih razgovora raste s onim što unesete, pa njena veličina otprilike govori koliko je uvezeno, ali ne
> i u koji prostor.

## Izgled {#appearance}

**Izgled** prati Fasouli i LPHL stranicu. Nalazi se pod **Postavke** → **Izgled**, u dijelovima od kojih se svaki
otvara zasebno: **Stil i boje** (površina, staklo, stil, tema, boje i tekst na obojenim površinama opisani ispod, s
**Pregled**), **Pozadina**, **Poruke**, a na Androidu i **Ikone u pokretaču** i **Widget**.

| Postavka | Izbori |
| --- | --- |
| **Površina** | **Ravno**, ili **Glass** kao na lphl.nekten.eu. Staklo dolazi u dvije vrste: **Ploče** (svaka kartica je staklena ploča iznad pozadine) i **Jedna ploča** (svaki ekran na jednoj mat staklenoj ploči). |
| **Stil** | **Classic** (Erevosova tamna i zlatna), **Modernist** (Inter Tight), **Nocturne** (uvijek tamni, s vlastitim bojama), **Neon** (cijan i magenta LED svjetla koja sijaju, iznad mreže koja se pruža do sunca na zalasku), **Matrix** (zeleno na crnom u monospace pismu, s kodom koji pada u pozadini), **Paper** (plavo nalivpera na krem podlozi, u serifnom pismu, preko linija s crvenom marginom), **Aurora** (ljubičasto na skoro bijelom, mekano i zaobljeno, iznad mrlja svjetla boje mente, jorgovana i breskve), **Material You** (vlastite boje telefona, na Androidu 12 i novijem) i **Prilagođeno** (vaša vlastita pozadina i naglasak). |
| **Tema** | **Prema uređaju**, **Svijetla** ili **Tamna**. Nocturne, Neon i Matrix su uvijek tamni, Paper i Aurora uvijek svijetli, a Prilagođeno je svijetlo ili tamno, kakva je njegova pozadina. Material You je prati. |
| **Boje** | Vlastite boje stila, jedna od dvanaest LPHL paleta, ili **Moja boja**. Izbor palete pod stilom s vlastitim bojama vraća stil izabran prije. |
| **Prilagođeno** | Kad je izabrano **Prilagođeno**: njegova **pozadina** (osam svijetlih, osam tamnih) i njegov **naglasak**. Tekst i površine prave se iz pozadine, a svaka boja se provjerava da je čitljiva na njoj. **Gotovo** prikazuje svaki stil i svaki gotov izgled kao karticu, s njegovim bojama i redom o njemu, i da li prati Temu. Osim stilova: **Offset** (ravan topli papir s narandžastom; zvao se Topli papir), **Riso**, **Kraft** i **Novinski papir**, ravni kao štampa, svaki s vlastitim tamnim papirom noću; **Nacrt**; i četiri u jednoj boji, kao terminali: **Amber**, **Frost**, **E-ink** i **Crvena soba**. Jedan dodir postavlja Prilagođeno s pozadinom i naglaskom, slova, oblačiće i pozadinu; sve se može promijeniti poslije. **Lica osoba** i **Lica grupa** uzimaju svako svoj oblik: Krug, Zaobljeni kvadrat, Kvadrat ili List (na početku osobe okrugle, grupe zaobljeni kvadrati). Razgovor na drugoj mreži (Matrix, XMPP, Nostr{~, SMS}) ima isto lice, u istim bojama i istom obliku, s malim znakom mreže u uglu. U listi razgovora vremena i naslovi odjeljaka su sitnim slovima pisaće mašine, nepročitan razgovor ima tanku crtu naglaska slijeva, a katanac na početnom ekranu uzima boju naglaska. |
| **Tekst na obojenim površinama** | **Bijela**, **Kao u paleti** ili **Moja boja**. |
| **Font** | Slova svakog teksta: **Kao u stilu**, **Kao na telefonu**, **Serifni** (sitne crtice na krajevima slova, kao u knjigama) ili **Jednake širine** (svako slovo jednako široko, kao na pisaćoj mašini). **Uska** stavlja sav tekst u uska slova, a **Okrugla** u okrugla. Ispod, **Debljina imena**, **Debljina naslova** i **Debljina teksta** biraju svaka koliko je ta vrsta teksta debela, ili je ostavljaju kako je stil ima. |
| **Lako čitljiv prikaz** | Prvi u Izgledu, kad se ekran teško vidi: veća slova, jake boje u kojima svaki tekst ima kontrast od 7:1 ili više i svaki rub se vidi, bez stakla, pozadine, zamućenja i pokreta. Dok je uključen vrijedi iznad izbora ispod, koji ostaju za kad ga isključiš. Unutra: vlastita lako čitljiva slova, tri veličine slova (izabrano dugme ima ✓), «Jači kontrast» za čisto crna ili bijela slova, i «Bez efekata pokreta i zamućenja», uključeno od početka. Ako tvoj telefon prikazuje velika slova, početni ekran ga jednom ponudi. U njemu traka na dnu ima {~četiri dugmeta (Poruke, Pozivi, Kontakti, Ostalo; pod «Ostalo» Zbirka, Uređaji, Postavke i vodič)|tri dugmeta (Poruke, Kontakti, Ostalo; pod «Ostalo» Uređaji, Postavke i vodič)}, svako dugme ima najmanje 56 dp, i nijedno dugme nije samo znak: njegova riječ je ispod. Kao i ostatak izgleda, ide na tvoje povezane uređaje kad dijele postavke. Početni ekran tada pokazuje na vrhu ploču «Poruke» sa onim što je novo i od koga, dugmad «Napiši» i «Traži», ispod tvoje prikačene razgovore kao «Omiljene osobe» s velikim licima; razgovor s nečim novim je u okviru s cijelom posljednjom porukom, a pročitani slijede bez okvira. U razgovoru sve poruke počinju slijeva: tuđe u okviru, tvoje s linijom lijevo od njih, a iznad svake ko ju je napisao i kada, «Anna, 15:10», a kod tvojih riječima gdje je: «Čeka ovdje», «Poslano», «Stiglo», «Pročitano». Glasovna poruka piše «▶ Preslušaj» i koliko traje. Gore razgovor piše «Nazad» i «Pozovi» riječima; video pozivi su u detaljima razgovora. «Pitaj prije poziva», uključeno od početka, pita «Pozvati Annu?» prije nego što poziv zazvoni. Kad ništa ne nosi poruke, red iznad polja to kaže: pišeš kao i uvijek, a odlaze čim bude veze. {~U Pozivima su današnji propušteni pozivi odvojeno na vrhu, svaki s velikim «Uzvrati poziv: Anna»; svaki poziv kaže svoju vrstu riječju pored svoje strelice, «Dolazni poziv», «Odlazni poziv», «Propušteni poziv», s dugmetom «Pozovi» riječima.} Poziv koji zvoni pokazuje «Javi se» ispunjeno i veliko, a daleko ispod «Odbij», samo s okvirom; po jedan dodir. Na početnom ekranu katanac je u ploči, pored imena: «Zaključavanje». {~Ispod ploče jedan red ima «Usluge» i, kad u njemu ima nečega, «Otpad». }«Podsjetnik», «Pozovite nekoga», gumb za paniku i ono što sadrži ⋯ početnog ekrana nalaze se pod «Ostalo». Putevi i red o primanju ne prikazuju se dok je sve u redu; kad nešto nije u redu, jedna kartica kaže šta, uz «Popravi». Pročitano stoji pod «Danas», «Ove sedmice» i «Starije». Razgovor s kontaktom čita se kao nit: vrijeme u koloni lijevo, linija nadolje s tačkom za svaku poruku, punom za vaše i praznom za tuđe, a iznad svake ko ju je napisao; poruka koja nestaje prikazuje traku koja se prazni i «Nestaje za 58 sekundi»; ispod imena kontakta provjerenog uživo piše «Provjeren kontakt». Na vrhu razgovora ime i kako je razgovor zaštićen imaju cijelu širinu, a pozivi i **Detalji** su u svom redu ispod njih; dolje polje ima cijelu širinu, a **Priloži**, **Naljepnica**, **Nestajanje** i mikrofon su ispod njega. Riječ ispod dugmeta nikad se ne prekida u sredini: smanjuje se dok ne stane. Dok je uključen, Izgled nudi samo ono što se još menja (tema, lica, veličina teksta poruka, traka, ikone, vidžet i vibracija) i kaže da ostalo čeka; razgovor tada nema svoj izgled. |
| **Početna i razgovori** | Pod **Početni ekran**, **Lista** ili **Mapa ljudi**; pod **Razgovori**, **Balončići** ili **Nit**, svako kartica sa malom slikom. Mapa ljudi stavlja one s kojima si skoro razgovarao bliže «Ti» u sredini, na tri kruga, **Danas**, **Ove sedmice** i **Starije**: do 15 lica, najnovija, svako u obliku koji si izabrao, sa imenom ispod, i prstenom u boji naglaska s brojem kad ima nešto novo; ostali su na jedan dodir pod «još N». Svako lice čuva svoje mjesto i ne skače kad stigne poruka: samo se njegov krug mijenja s vremenom. Dodir na lice pokazuje karticu s posljednjom porukom, «Otvori razgovor» i, za Erevos kontakt, «Pozovi»; drugi dodir otvara razgovor. **Lista / Mapa** ispod pozdrava mijenja odmah, i ostaje. Uz pretragu ili otvorenu arhivu vidi se lista. Čas nakon što se početni ekran pojavi, kao mapa ili kao lista, redovi na vrhu (sažetak, Nepročitano i Putevi, prikačena lica) sami se pomaknu gore iz vida, da stane više mape ili razgovora; povuci prema dolje da se vrate. Čitač ekrana čita mapu kao listu, krug po krug. Nit stavlja poruke na liniju vremena: vrijeme u koloni lijevo, linija s tačkom za svaku poruku, punom za tvoje i praznom za tuđe, iznad «Ti» ili ime, a ispod riječima gdje je tvoja. Glasovna poruka ima okrugli ▶; poruka koja nestaje pokazuje traku koja se prazni i «Nestaje za 58 sekundi». Lako čitljiv prikaz zadržava svoju listu i svoju nit. Izgled razgovora ima **Ovaj razgovor**: **Kao cijela aplikacija**, **Mjehurići** ili **Nit**, samo za taj razgovor, pa jedan razgovor može biti Nit dok ostali zadrže mjehuriće. U niti, dugi pritisak na vrijeme ili ime poruke otvara njen izbornik, kao i na njene riječi. |
| **Početni ekran od kartica** | Pod **Početni ekran**, **Niz kartica** pravi od početnog ekrana kartice jednu preko druge, zatvorene osim vrha: ime, koliko poruka čeka i nekoliko riječi. Dodir otvara jednu na njenom mjestu: nepročitane razgovore, posljednje poruke razgovora s poljem za odgovor, sedmicu iz Agende{~, tvoje fotografije}. Biraš ih u **Kartice početnog ekrana**, i pod ⋯: nepročitano u jednoj kartici ili u po jednoj za svaku mrežu, razgovor ili grupu, folder, poruke sa zvjezdicom, Agendu, zid ili jedan njegov kanal, bilješke, zakačenu ili onu koju izabereš, i podsjetnike{~, svaki deo Zbirke, člansku kartu ili ulaznicu, a na Androidu propuštene pozive i omiljene}. Drži karticu da je pomeriš, obojiš, ostaviš otvorenu, sakriješ joj tekst ili je skloniš. **Svi razgovori** otvara cijeli spisak, a Nazad vraća na kartice. Skriveni razgovori se tu nikad ne vide. Razgovor ili bilješka sa svojim PIN-om pokazuje samo ime{~, a gde Zbirka traži lozinku njene kartice pokazuju samo svoje, dok ne uključiš **Prikaži šta je u Zbirci**. Dok kartica Zbirke pokazuje šta je u njoj, Android ostavlja početni ekran van snimaka ekrana i nedavnih aplikacija}. |
| **Pozadina** | Ono što je iza svakog ekrana: **Zadano za stil** (vlastita scena ili sjaj stila), **Jednobojno**, ili uzorak blago iscrtan u boji naglaska: **Kružići**, **Mreža**, **Pruge**, **Zvijezde**, **Svjetla** (meki krugovi svjetla) ili **Gradijent**; ili **Fotografija**, vaša vlastita fotografija, smanjena, ponovo iscrtana i zapečaćena, ispod vela kako bi tekst bio čitljiv (**Promijeni fotografiju** bira drugu). Ekran za lozinku umjesto toga prikazuje vlastitu pozadinu stila. Uz fotografiju, **Zamućenje fotografije** je traka od oštre do potpuno zamućene: zamućena, pločice i okviri se bolje ističu. |
| **Poruke** | Kako razgovor iscrtava poruke: oblačići **Zaobljeno** ili **Uglato**, ili **Linija**, bez oblačića, s linijom pored teksta, kao u zapisniku. U oblačićima su poruke druge strane pločice kao tvoje, u svojoj boji koja se čita na svakoj pozadini. **Boja tvojih poruka** i **Boja primljenih poruka**: **Automatski**, kako ih pravi izgled, ili boja po tvom izboru; posvijetli se ili potamni samo koliko treba da se riječi čitaju na njoj. |
| **Veličina teksta** | Koliko je velik tekst poruka: **Mali**, **Normalni**, **Veliki** ili **Veći**. Ostatak ekrana ostaje kakav jest. |

Tek instaliran Erevos počinje s **Glass** (**Ploče**), **Modernist**, **Prema uređaju**, **Moja boja** u nebeskoplavoj, tekstom **Kao u paleti**, fontom **Kao na telefonu** i porukama **Uglato**. Izgled izabran ranije ostaje kakav je bio.

Neon, Matrix, Paper i Aurora iscrtavaju vlastitu scenu iza svakog ekrana, Prilagođeno zadržava pozadinu koju ste
izabrali, a Material You boje telefona. **Glass** radi sa svima: scena ostaje iza stakla, u pločama, a za Prilagođeno, gotov izgled i Material You, **Iza stakla** pod **Površina** bira **Sopstvena pozadina** ili **Pozadina stakla**. **Stil i boje** se otvara s gotovim izgledima; svaki drugi izbor iz tabele je pod **Prilagodi**. Ekran lozinke prikazuje izgled prvog prostora, koji god da je bio otvoren posljednji. Kiša stoji
mirno kad je telefon podešen na smanjenje pokreta.

**Pregled** prikazuje nekoliko poruka i dugmadi u izgledu koji ste izabrali. Svaka kombinacija se provjerava kako bi
tekst uvijek bio dobro čitljiv, i na staklu.

- **Svaki prostor zadržava vlastiti izgled.**
- **Ekran za lozinku** prikazuje posljednji korišteni izgled. Zato se čuva izvan zapečaćenih podataka: ne govori ništa
  o vašim razgovorima, ali onaj ko otvori telefon vidi koji izgled koristite.
- **Material You** uzima boje koje Android pravi iz vaše pozadine (Android 12 i noviji), svijetle ili tamne kako kaže
  **Tema**, sa zaobljenim dugmadima i blago zaobljenim karticama, u vlastitom fontu telefona. Nova pozadina mijenja ih
  i u Erevosu, kad se ponovo prikaže. Čitaju se na telefonu i ne idu nikud. Na starijem Androidu i na računaru se ne
  nudi.
- **Ikone u pokretaču** (Android): boja svake Erevosove ikone među aplikacijama telefona, **Erevos** (crvena, otvara
  Erevos razgovore, ili razgovor koji ste ostavili otvoren){~, **Telefon** (zelena, otvara tastaturu), **SMS** (plava,
  otvara SMS popis)} i **Kontakti** (ljubičasta): crvena, narandžasta, zelena, plava, ljubičasta ili tamna. Svaki dodir
  otvara ono što njegova ikona navodi, i kad je Erevos prikazivao neku drugu od njih. Boja pripada telefonu, a ne
  svakom prostoru, jer se ikone prikazuju prije nego što se Erevos otključa. Nakon promjene neki pokretači uklanjaju
  ikonu s početnog ekrana: ponovo je dodajte s popisa aplikacija.
- **Oblik** (Android, pod **Ikone u pokretaču**): {~ikona **Telefona**, ikona **SMS**-a, ikona **Kamere** i }ikona
  **Kontakata** imaju po jedanaest oblika: **Danas** (Erevosovo L s malim tamnim oblačićem), **A · Bez crne** (simbol
  bijel i veći pored L), **B · Simbol naprijed** (veliki bijeli simbol i malo L), **C · Svijetli oblačić** (bijeli
  oblačić sa simbolom u boji ikone) i **D · Aplikacija sa L unutra** (sam oblik aplikacije, bijel, s Erevosovim L
  unutra). Još šest slika vlastitu podlogu: **E · Tanka linija** (tanke svijetle linije na dubokom tonu boje), **F ·
  Staklo** (stakleni disk na grafitu, osvijetljen bojom), **G · Blago** (blag svijetli ton, linije u dubokom), **H ·
  Grafit** (simbol u srebrnom metalu na grafitu, s jednim dodirom boje), **I · Signal** (tanka bijela linija na crnom,
  s jednom točkom boje) i **J · Providno** (simbol u mat staklu nad kuglom svjetla u boji; kad se izabere, dolazi u
  boji u kojoj je ikona nacrtana: {~Telefon zeleno, SMS plavo, Kamera ljubičasto, }Kontakti narančasto). Svaka ikona
  ima svoj oblik i svoju boju: nova boja zadržava oblik, novi oblik zadržava boju. Nakon ažuriranja svaka ikona ostaje
  kakva je bila.
- **Boja iz teme** (Android, pod **Ikone u pokretaču**): ikona Erevosa{~, ikona **Telefona**, ikona **SMS**-a, ikona
  **Kamere**} i ikona **Kontakata** uzimaju boju najbližu boji teme, kao početni ekran, i mijenjaju se s njom: s
  paletom, stilom, **Mojom bojom** i, uz Material You, s pozadinom telefona. Android prikazuje samo boje s kojima je
  aplikacija napravljena, pa ikona uzima najbližu od 37 (dvanaest nijansi, svaka duboka, živa ili blaga, i tamna).
  Prekidač to uključuje za sve ikone; **Iz teme**, prva među bojama ikone, samo za nju, a vlastita boja to opet
  isključuje. Kod **H · Grafit** i **I · Signal** mijenja se samo dodir boje. Pod **Boje**, **Ikone prate** ih
  prikazuje kakve će biti.
- [~] **Kamera** (Android, pod **Ikone u pokretaču**): kamera Erevosa jednim dodirom. **Stavi Kameru među aplikacije
  telefona** dodaje posebnu ikonu (narandžastu na početku, u bilo kojoj boji), a kad držite ikonu Erevosa, nudi i
  **Kameru**, koju možete prevući i na početni ekran. Oboje otvara kameru Zbirke, a ono što snimi ide pravo u Zbirku:
  dok je Erevos zaključan, odmah, a ono što je snimila vidi se tek nakon lozinke (**Otvori kameru bez lozinke**, u
  postavkama Zbirke); kad je to isključeno, iza lozinke Erevosa i Zbirke. Nijedno se ne vidi dok je Zbirka isključena
  u **Moduli** ili dok kalkulator stoji umjesto Erevosa.
- **Tačke i brojevi na ikonama** (Android): Android daje tačku ili broj obavijesti aplikaciji, a ne jednoj od njenih
  ikona, pa na većini pokretača, poput onih na Pixelu i GrapheneOS-u, Samsungovog, Xiaomijevog i Kvaesitsa, svaka
  obavijest Erevosa (poruka, {~SMS, |}poziv, rođendan) izgleda jednako na ikonama Erevos{~, Telefon, SMS i| i} Kontakti; tu
  Erevos to ne može promijeniti. Da tačka ostane samo za neke obavijesti, isključite je za ostale u postavkama
  Androida za Erevosove obavijesti, gdje svaka vrsta obavijesti ima svoj prekidač. Pokretači Huaweija i Honora primaju
  broj za svaku ikonu: tamo, uz **Postavke** → **Obavijesti** → **Broj na ikoni** → **Prikaži broj**, Erevosova
  vlastita ikona pokazuje poruke koje broji njegova obavijest, {~ikona SMS nepročitane SMS poruke, ikona Telefon
  propuštene pozive, |}a ikona Kontakti današnji rođendan, svaki broj samo na svojoj ikoni.
- **Kalkulator umjesto Erevosa** (Android, pod **Ikone u pokretaču**): kalkulator koji radi prikazuje se među
  aplikacijama telefona umjesto ikone Erevosa. Dodirnite **Stavi kalkulator na njegovo mjesto**, dvaput upišite kod od
  4 do 12 cifara i dodirnite **Sačuvaj**. Od tada otvarajte kalkulator, upišite kod, pa **=**: Erevos se otvara i
  traži svoju lozinku kao uvijek. Svaki drugi račun samo je račun. **Promijeni kod** ga mijenja; **Ponovo prikaži
  ikonu Erevosa** vraća ikonu, u njenoj boji, i zaboravlja kod. Skrivena je samo ikona: Androidov popis aplikacija,
  obavijesti, nedavne aplikacije te {~ikone Telefon, SMS i Kontakti|ikona Kontakti} i dalje {~pokazuju|pokazuje} Erevos. Telefon čuva samo hash
  koda: to su vrata, a ne brava. Kad se Erevos obriše, lozinkom za paniku ili Androidovim **Obriši pohranu**, nijedan
  kod ga više ne otvara: kalkulator tada otvara Erevos, kao novi, a Erevosova ikona vraća se na njegovo mjesto.

  **Zašto:** ko god baci pogled na telefon vidi kalkulator, a ne aplikaciju za poruke; lozinka i dalje čuva ono što je
  unutra.
- **Donja traka**: kako izgleda traka u dnu glavnih ekrana, nacrtana kako će izgledati. **Skup ikona**: **Obris**, kao prije, **Puni**, **Erevos pločice** (obojena pločica s bijelim znakom, kao Katanac na početnom ekranu), **Krugovi**, **Prstenovi**, **Staklo** ili **Neon**. **Boje ikona**: **U boji izgleda**, **Erevos** (boje pločica) ili paleta koja svakoj kartici daje njenu boju. **Oblik trake**: **Kapsula sa svijetlim okvirom**, kao prije, **Lebdeća dugmad**, **Pričvršćena dolje** ili **Mala kapsula**. **Riječi ispod ikona**: **Ispod svake ikone**, **Samo ispod odabrane** ili **Bez riječi**. **Početni izgled** je vraća kakva je bila. Traka se mijenja samo kad to ovdje odabereš, Lako čitljiv prikaz zadržava svoju traku, a i widget ima skup **Erevos pločice** i boje **Erevos**.
- **Widget** (Android): kako widget izgleda, iscrtan onako kako će izgledati. **Skup ikona**: oblik ikona (**Puni**,
  kao prije, **Krugovi**, **Pločice**, **Zaobljeni kvadrati**, **Mjehurići**, **Prstenovi**, **Staklo**, **Neon**,
  **Dvobojni** ili **Obris**). **Boje ikona**: paleta koja svakom dugmetu daje njegovu boju (**Duga**, **Pastelno**,
  **Neon**, **Zalazak sunca**, **More**, **Šuma**, **Jesen**, **Bombon**, **Lavanda**, **Vatra**, **Led** ili **Retro
  80-e**), ili **U boji widgeta**. **Boja**: pozadina widgeta, **Kao aplikacija** (njena svijetla ili tamna i vaša
  boja), ili tamna, svijetla, staklo, bez pozadine, jedna od deset boja ili jedan od četiri prelaza. **Raspored**:
  **Traka**, **Veliki** (ime aplikacije i koliko je novih, nikad od koga ni šta), **Mreža**, **Samo ikone**,
  **Lebdeće** (bez pozadine) ili **Kapsula**; za **Veliki** i **Mrežu** napravite widget visok dva reda na početnom
  ekranu. **Početni izgled** ga vraća kakav je bio. Pod **Redoslijed tipki**, redoslijed {~pet|dva} dugmeta, slijeva
  nadesno: dodirnite ↑ ili ↓ da pomjerite dugme; **Početni redoslijed** ih vraća. Pripada telefonu, isti je u svakom
  prostoru.
- **Vibracija na dodir** (Android): kratka vibracija kad dodirneš tipku na tastaturi, Pošalji, Enter ili prekidač, i kad se otvori meni; nikad dok skroluješ. Uključena je, osim ako je ovdje ne isključiš. Pripada telefonu, ista u svakom prostoru.

- **Pretraga na dnu:** stavlja pretragu pored **Dodaj kontakt**, a njeno polje tačno iznad tastature, za veliki
  telefon koji držiš jednom rukom. Na početku isključeno.

## Na računaru {#desktop}

Erevos radi i na računaru, s Linuxom, macOS-om ili Windowsom, kao zasebna aplikacija. Razgovara preko servera,
šifrirano s kraja na kraj kao na telefonu, i čuva svoje kontakte, poruke i postavke zapečaćene na isti način.

Tastaturom, **Tab** prelazi s dugmeta na dugme i s polja na polje, ovdje i u pregledniku, a okvir u boji vašeg izgleda pokazuje gdje ste; **Enter** ili razmaknica pritišće.

1. Instalirajte ga. Na Linuxu: paket za sisteme zasnovane na Archu (\`erevos-linux-x86_64.pacman\`, sa
   \`sudo pacman -U\`) ili AppImage. Na Macu: otvorite sliku diska i prevucite Erevos u Applications. Nema plaćeni
   Appleov potpis, pa ga prvi put dozvolite pod **Postavke sistema → Privatnost i sigurnost → Ipak otvori**. Na
   Windowsu 10 ili 11: pokrenite \`erevos-windows-x64-setup.exe\`, koji instalira Erevos samo za vas, bez
   administratora, i stavlja ga u meni Start; ili, da ga nosite na USB sticku, raspakujte \`erevos-portable-x64.zip\` i pokrenite \`Erevos.exe\` u njegovom folderu Erevos, bez ikakve instalacije (pogledajte prenosivu aplikaciju niže). Nijedan nema plaćeni potpis, pa prvi put Windows kaže da je zaštitio vaš računar:
   dodirnite **Više informacija**, a zatim **Ipak pokreni**.
2. Postavite server i dodajte kontakte kao na telefonu, pogledajte [Razgovor preko servera](#relay). **Kopiraj moj
   link za kontakt** kopira vaš link, da ga zalijepite tamo gdje treba.

- **Šta radi samo telefon:** Bluetooth, Wi-Fi Aware i LoRa, i njihovi testovi. Kontakte na istoj Wi-Fi mreži dosiže
  kao i telefon, pogledajte [Razgovor s telefonom u blizini](#nearby). Ostalo je isto: prostori i druga lozinka,
  skriveni razgovori, glasovne poruke, uvezeni razgovori i rezervne kopije.
- **Gdje čuva stvari:** u vlastitom folderu (na Linuxu \`~/.config/Erevos\`, na Macu
  \`~/Library/Application Support/Erevos\`, na Windowsu \`%APPDATA%\\Erevos\`), zapečaćene kao na telefonu.
  Njegovo spremište ključeva zapečaćeno je privjeskom za ključeve sistema (na Macu Keychain, na Windowsu ključ vašeg
  Windows naloga). Na Linux sistemu bez privjeska za ključeve (KWallet ili GNOME Keyring), ili s onim koji Erevos ne
  pronalazi, Erevos se otvara s napomenom i ne čuva ništa: pokrenite privjesak za ključeve ili Erevosu dajte
  \`--password-store=gnome-libsecret\`. Pokrenut s \`--plain-secrets\`, svoje spremište ključeva čuva tamo onakvo kakvo
  jeste, čitljivo vašem korisniku: tada postavite zaključavanje lozinkom. Čim Erevos nađe privjezak za ključeve, sljedeće
  pokretanje njime zapečati ono što je tako čuvano.
- **Prenosiva aplikacija, za Windows i Linux** čuva sve u folderu \`data\` pored sebe, i ništa na računaru: nosite cijeli folder Erevos na USB sticku. U njemu je \`Erevos.exe\` za Windows i \`Erevos.AppImage\` za Linux, nad istim folderom \`data\`: na bilo kojem od ta dva sistema to je isti Erevos, s istim razgovorima i istim povezanim uređajem. Svoje spremište ključeva ne šifruje ključem vašeg naloga na računaru, koji se otvara samo na jednom računaru, nego pristupnom frazom koju birate prvi put i upisujete svaki put kad se otvori. Niko je ne može poništiti, čak ni tvorci Erevosa: bez nje samo rezervna kopija vraća vaše razgovore. Da prenesete razgovore iz instaliranog Erevosa, napravite tamo rezervnu kopiju i vratite je u prenosivu. Ostavite datoteku \`PORTABLE.txt\` u folderu: bez nje (i, na Windowsu, bez foldera \`data\`) radi kao instalirana aplikacija. Stariji Erevos ne otvara folder \`data\` koji je otvorio noviji, da ga ne bi pokvario: kaže to i ništa ne mijenja. Za Linux stick mora biti formatiran kao exFAT ili NTFS, koje čita i Windows: na FAT32, s kojim dolazi većina stickova, Linux ne pokreće nijedan program sa sticka. Formatiranje briše stick, pa prvo kopirajte folder Erevos negdje drugdje i poslije ga vratite. Linuxu za AppImage treba i FUSE 2 (paket \`libfuse2\`, na nekim sistemima \`fuse2\` ili \`libfuse2t64\`); bez njega ga pokrenite u terminalu sa \`./Erevos.AppImage --appimage-extract-and-run\`, koji raspakuje program, ne vaše podatke, u privremeni folder računara dok radi. Sam sistem i dalje može zabilježiti da je program radio, kao za svaki program, a Windows zadržava pravilo zaštitnog zida ako ste ga dozvolili; ništa od vaših razgovora ni ključeva.

**Zašto:** bez privjeska za ključeve, spremište ključeva ležalo bi na disku onakvo kakvo jeste, čitljivo vašem
korisniku, pa Erevos tamo ne čuva ništa osim ako to ne izaberete sa \`--plain-secrets\`: nijedno mjesto za lozinku tamo
ne leži nezapečaćeno iznenada.

- **Windowsov zaštitni zid** pita, prvi put kad se Erevos otvori, smije li koristiti mrežu. Dozvolite to na privatnim
  mrežama, inače ga telefoni i računari na istoj Wi-Fi mreži ne mogu dosegnuti; serveri rade u oba slučaja.
- **Glasovne poruke** snimljene na računaru su Opus, a na telefonu AAC. Obje se puštaju na oba.
- **Fotografije** dolaze iz datoteka računara; kamere nema. **Sačuvaj** pita gdje da stavi fotografiju ili datoteku.
- **Računar i telefon mogu dijeliti nalog:** povežite računar s telefonom, i oba imaju iste razgovore i kontakte,
  pogledajte [Povezani uređaji](#devices). Ili rezervna kopija premješta sve s jednog na drugi, pogledajte
  [Rezervne kopije](#backup), a od tada koristite samo jedan.
- **U pozadini:** kad zatvorite njegov prozor, Erevos radi i dalje u sistemskoj traci (na Macu, u Docku), osim ako to
  isključite: **Postavke** → **Obavijesti** → **U pozadini** → **Izađi pri zatvaranju**. I dalje čeka na serveru: poziv
  zvoni, vlastitim zvonom, i vraća prozor, a obavijest kaže koliko poruka nije pročitano, nikad od koga ni šta, dok se
  Erevos opet ne prikaže. Otvarate ga preko njegove ikone u sistemskoj traci, ili ponovnim pokretanjem Erevosa, a
  izlazite iz njega preko menija te ikone (na Macu, preko njegovog menija). Gdje radna površina ne prikazuje sistemsku
  traku, kao GNOME bez proširenja za to, ponovno pokretanje Erevosa vraća prozor. Kad iz njega izađete, ne prima ništa:
  poruke čekaju na serveru, a poziv se prikazuje kao propušteni poziv kad se otvori.
- **Pozivi** zvone dok se Erevos vidi, vlastitim zvonom: dva kratka svake 3 sekunde, dok se poziv ne primi ili ne
  završi.
- **Dosad testirano** na Linuxu. Verzije za Mac i Windows grade se i otvaraju na GitHubovim računarima, još ne od
  strane neke osobe.
- **S tastature:** Ctrl+K pretražuje razgovore, Alt+↓ i Alt+↑ idu na sljedeći i prethodni, ↑ u praznom
  polju mijenja tvoju posljednju poruku, Shift+Enter pravi novi red, a Ctrl+/ pokazuje spisak. Na Macu ⌘ radi isto što i Ctrl.

## Povezani uređaji {#devices}

Isti nalog na telefonu i na računaru, ili u pregledniku: isti razgovori, kontakti i poruke na oba. Telefon ostaje
nalog: samo on dodaje kontakte, te povezuje i odvaja uređaje. Svaki povezani uređaj ima vlastite ključeve, koje
telefon potpisuje u popis uređaja naloga i daje svojim kontaktima. Kontakti s ovom verzijom tada pišu i svakom
uređaju, šifrirano s kraja na kraj, pa on dobija njihove poruke i kad je telefon isključen; za one sa starijim
verzijama telefon prosljeđuje računaru ono što stigne i za njih zapečaćuje ono što računar napiše. Kontakti vide isti
nalog i isti sigurnosni broj, bez obzira na to koju verziju Erevosa imaju.

**Zašto:** svaki uređaj ima vlastite ključeve, nikad kopiju ključeva naloga: Erevos nema server koji bi mogao
isključiti izgubljeni uređaj, pa uređaj nikad nije ništa više od stavke na popisu koji telefon potpisuje, a odvajanje
je dovoljno. Popis uvijek ima četiri mjesta, a ona koja nijedan uređaj ne zauzima sadrže ključeve napravljene uzalud,
pa kontakti ne mogu saznati koliko uređaja imate. A s telefonom kao nalogom, kontakti s bilo kojim starijim Erevosom
dosežu vas kao i prije.

Da povežete računar:

1. Na računaru, u prostoru bez vlastitih razgovora (nova instalacija, prostor koji otvara nova lozinka ili razgovori
   povezanog računara vraćeni iz njegove rezervne kopije), otvorite **Postavke** → **Podaci i uređaji** → **Povezani
   uređaji**. Ondje se **Poveži s mojim telefonom** nalazi na prvom mjestu i odmah prikazuje mali QR kod: ništa se ne
   upisuje.
2. Na telefonu skenirajte kod kamerom: Erevos pita **Poveži … s ovim telefonom?** Izaberite koji dio historije
   ide (**Sve**, **Posljednji mjesec**, **Posljednja sedmica** ili **Ništa**), da li **I fotografije i datoteke**, pa
   dodirnite **Poveži**. To je sve: telefon daje računaru ono što mu treba preko Nostra, šifrovano od kraja do kraja,
   računar telefonu pokazuje vlastiti kod, a sigurnosni kodovi se upoređuju sami, pa vi ništa ne upisujete niti
   upoređujete.
   Za više sigurnosti, uključite **Provjeri sigurnosnim kodom** prije **Poveži**: oba ekrana tada pokazuju kod od četiri
   grupe po pet cifara, a računar se povezuje tek kad na njemu dodirnete **Podudaraju se**; **Razlikuju se** pravi novi
   kod. Računar sa starijim Erevosom čeka: povežite ga na drugi način, ispod.
3. Ako se Nostr ne može dosegnuti, ili računar ne može koristiti server, javlja to. Ondje dodirnite **Poveži
   drugačije**: ako traži server, LPHL-ov je već upisan, pa dodirnite **Prijava preko LPHL** za vlastiti token računara,
   ili upišite drugi server i njegov token. Dajte ime uređaju i dodirnite **Poveži s mojim telefonom**: tada prikazuje
   veći QR kod. Skenirajte ga telefonom, ili kopirajte kod, zalijepite ga na telefonu pod **Kod s računara** i
   dodirnite **Dalje**. Telefon prikazuje ime računara i kod od četiri grupe po pet cifara; izaberite kao gore i
   dodirnite **Poveži**.
4. Samo tako i računar prikazuje kod: ako je isti kao na telefonu, dodirnite **Podudaraju se**. Ako nije, dodirnite
   **Razlikuju se**: neko drugi je možda pročitao njegov QR kod, a njemu ništa nije otišlo. Skriveni razgovori povezuju
   se samo tako, iznutra, s punim kodom.

Android tablet, ili drugi telefon s Androidom ili Sailfish OS-om, povezuje se i dodirom, s NFC-om na oba. Na tabletu dodirnite **Poveži novi uređaj**, zatim **Poveži drugačije** i **Poveži s mojim telefonom**; na telefonu dodirnite **Poveži novi uređaj** pa **Dodirni telefone** ispod **Tablet ili drugi telefon: dodirni ih**, i držite ih leđima uz leđa. Telefon uzima kod tableta kao da ga je skenirao, a ostalo ide kao u 3 i 4: uporedite na oba kod od četiri grupe po pet cifara. Računar ili pregledač zadržava QR kod.

Razgovori tada stižu na računar, a nakon njih i izabrane poruke.

**Moji uređaji:** **Povezani uređaji** se otvaraju na **Moji uređaji**: prvo ovaj telefon, zatim svaki povezani uređaj na svojoj kartici, sada otvoren ili zatvoren od kada, sa jednom reči o tome šta je tamo isto. Dodirni karticu za njegovu stranu: red za svaku stvar koja mu ide (razgovori i grupe, kontakti, fotografije i fajlovi, podešavanja{~, SMS, Zbirka}{+, nalozi mreža}), prekidači za ono što ide, i **Sigurnost i napredno** da ponovo preneseš poruke{+, pošalješ naloge} i da ga odvežeš. Red kaže **Isti · 14:05** tek kada sam uređaj kaže da ima sve što mu je telefon poslao, a da otad ništa nije poslato; do tada kaže **Poslato, još nije potvrđeno**, a zatvoren uređaj to kaže čim se otvori. Erevos stariji od ovog to nikad ne kaže, pa pokazuje samo šta je otišlo. Na povezanom uređaju, **Moji uređaji** pokazuju isto o njemu samom, i telefon koji drži nalog.

Dok se čitaju **Povezani uređaji** ili podešavanja privatnosti i sigurnosti, mali točak to pokazuje; ako se ne mogu pročitati, to piše, sa
**Pokušajte ponovo**, i nikad riječi same greške, koje bi mogle imenovati datoteku ili podešavanje.

- **Poruke** od kontakata stižu na oba, a svaki ih čuva jednom: poruka koja ponovo stigne u roku od 30 dana (do 2000
  od jednog kontakta) ne čuva se ponovo, čak ni nakon što je tamo nestala ili je obrisana. Za to svaki uređaj čuva,
  30 dana, koje su poruke stigle i kojeg dana, ali ne i šta su rekle, i nakon što su nestale ili obrisane, i u
  rezervnoj kopiji napravljenoj u međuvremenu; telefon to čuva i za kontakt koji je povezao uređaj. Ono što napišete
  na računaru ide kontaktu s ovom verzijom direktno s njega, kad je on pisao računaru, a inače preko telefona:
  telefon to prikazuje kao vaše, a kontakt to dobija od naloga. Ono što napišete na telefonu prikazuje se i na
  računaru. Oznake čitanja, reakcije, prikvačene poruke, glasovi, brisanje s oba telefona, imena, tajmeri, izgledi i
  slike razgovora, prikazivanje kao da niste na mreži i prihvatanje zahtjeva idu u oba smjera. Zvjezdica, ili brisanje
  na **Ovaj telefon**, urađeno na telefonu ide i na računar; urađeno na računaru, ostaje tamo.
- **Kad je telefon isključen**, kontakti s ovom verzijom i dalje dosežu računar, a računar njih: stiže ono što pišu,
  čitaju i na šta reaguju, a ide ono što vi pišete. Ako telefon ostane isključen toliko dugo da se njegov red na
  serveru napuni (1000 poruka), ono što pišu i čitaju i dalje stiže na računar, dugačka glasovna poruka cijela; ono na
  šta reaguju, što prikvače, za šta glasaju ili što obrišu, kao i njihovi pozivi, ne prolazi dok se telefon ponovo ne
  uključi. Za kontakte sa starijim verzijama (i njihovo dodavanje) i grupe **telefon
  mora biti uključen** i dosezati server: ono što računar u međuvremenu napiše čeka na serveru i odlazi kad se telefon
  vrati. Nekoga novog čiji je link kontakta iz ove verzije računar dodaje i kad je telefon isključen: sam započinje
  razgovor s njim, ta osoba vidi tvoj račun kao zahtjev, a telefon je dodaje i sam čim se uključi. Dva ili više povezanih uređaja dosežu i jedni druge direktno: kad je telefon isključen, svaki i dalje
  prikazuje ono što drugi pišu, čitaju i na šta reaguju, i promjene koje prave na kontaktima; onaj koji je propustio
  prvu poruku drugog dobija novu dan ili više kasnije. Računar koji je bio isključen duže nego što server čuva poruke
  (14 dana), ili je propustio prvu poruku kontakta njemu, ipak dobija ono što taj kontakt napiše kasnije: njegov
  {=Erevos} počinje ispočetka s njim dan ili više kasnije, zatim sve rjeđe, dok ne odgovori. Nakon što vas kontakt
  obriše i ponovo doda, računar počinje ispočetka i s njegovim uređajima.
- **Fotografije i datoteke** koje stignu ostaju na serveru dok ih ne preuzmu i telefon i računar; tada ih telefon tamo
  briše. Ona koju računar nikad ne preuzme nestaje kad se on odvoji, ili nakon 14 dana, kao i svaka nepreuzeta.
- **Razgovor sa sobom** je isti na svakom uređaju: bilješka, fotografija, datoteka ili glasovna poruka napisana na
  jednom ide na ostale, kao i podsjetnik koji ste postavili, promijenili ili vidjeli i bilješka koju ste obrisali; od
  dvije promjene iste bilješke ostaje kasnija. Ono što je napisano prije povezivanja ide jednom, u oba smjera, čim oba
  imaju ovu verziju. Podsjetnik se prikazuje na svakom uređaju u svoje vrijeme, a viđen na jednom nestaje s ostalih.
  Fotografija ili datoteka bilješke ide kao kopija na serveru, tamo obrisana čim je preuzeta, ili, za dva uređaja ili
  više, ostavljena tamo dok ne istekne (14 dana). Bilješke skrivenih razgovora idu samo unutar njihove vlastite veze,
  niže.
- **Postavke:** jezik, izgled (stil, boje, veličina teksta) i **Posljednji put viđen** isti su na svim uređajima
  prostora: promijenjeni na jednom, mijenjaju se i na drugima. Fotografija iza ekrana ostaje na uređaju na kojem je
  izabrana, kao i sve što se tiče samo jednog uređaja: lozinke, PIN-ovi i kod za paniku, vrijeme zaključavanja,
  vibracija, server i Tor,{~ moduli,} ime uređaja. Uređaj koji treba da zadrži svoje: **Postavke** → **Podaci i uređaji**
  → **Povezani uređaji** → **Iste postavke na svim uređajima** isključeno. Ponovo uključen, odmah preuzima postavke
  drugih. Skriveni razgovori zadržavaju svoje.
- **Preko Tora za jedan razgovor:** prekidač **Preko Tora** u **Detaljima** Erevos razgovora isti je na svakom
  uređaju: uključen ili isključen na jednom, uključen je ili isključen na svima. Na uređaju bez Tora, kao što je web
  aplikacija, taj razgovor ne šalje ništa dok je uključen. Uređaj sa starijom verzijom ga nikad ne isključuje na
  ostalima. Vidi [Preko Tora](#tor).
- **Na istom Wi-Fiju:** telefon i računar na istom Wi-Fiju ili hotspotu (s uključenim **Pronađi Erevos na istoj Wi-Fi mreži**)
  daju jedno drugom ono što se mijenja direktno tamo, i bez interneta; server ipak dobija svoju kopiju, koja tada ništa
  više ne mijenja. Samo prostora: veze skrivenih razgovora idu preko servera.
- **Pozivi** zvone na telefonu i na računaru. Javite se na bilo kojem: drugi prestaje zvoniti i kaže da je poziv
  prihvaćen na drugom uređaju. Odbijanje poziva na jednom odbija ga na oba. S kontaktom s ovom verzijom računar sam
  zove i prima pozive, i kad je telefon isključen; s kontaktom sa starijom verzijom zove preko telefona, koji mora
  ostati uključen samo da uspostavi poziv. U oba slučaja sam poziv ide direktno između računara i kontakta, šifriran
  između njih.
- **Pošalji kasnije** radi i na računaru. Kontaktu s ovom verzijom računar sam predaje poruku serveru, uz kopiju za
  svaki njegov uređaj, pa ona ode u svoje vrijeme i kad je vaš telefon isključen, a stigne na njegove uređaje i kad je
  njegov telefon isključen; kontaktu sa starijom verzijom ide preko telefona. Svaki vaš uređaj je pokazuje kao
  zakazanu, a ako je obrišete na bilo kojem prije njenog vremena, povlači se svuda.
- **Grupe** su i na računaru, s njihovim porukama, fotografijama, datotekama i glasovnim porukama. Pišite u njima,
  odgovarajte, reagujte, glasajte, prikvačujte, brišite svoje poruke za sve, dodajte i uklanjajte članove,
  preimenujte grupu ili je napustite, tamo kao i na telefonu: telefon to radi za računar, kao svoje. Fotografija ili
  datoteka koju telefon čuva ide na računar kao kopija na serveru, koja se tamo briše kad je računar preuzme. Ono što
  članovi kasnije urade s porukom (reakcija, glas, prikvačivanje, brisanje za sve) prikazuje se i na računaru, kao i
  zvjezdica ili brisanje na **Ovaj telefon** urađeno na telefonu. Poruka koju telefon nije mogao poslati u grupu (na
  primjer u grupu zatvorenu u međuvremenu) prikazuje se na računaru kao **Telefon nije poslao**. Pravljenje grupe,
  javne grupe i grupni pozivi za sada ostaju na telefonu.
- **Grupe ostaju na** uređaju po tvom izboru: na telefonu, pod **Postavke** → **Podaci i uređaji** → **Povezani
  uređaji** → **Grupe ostaju na**, izaberi **Ovaj telefon** ili povezani računar. Ključevi grupa se tada premještaju
  tamo, nikad kopirani, pa grupe tamo rade i kad je telefon isključen, i tamo se mogu praviti nove; telefon i ostali
  uređaji pišu u njima preko njega, pa mora biti uključen. Članovi ne vide ništa novo: tebe, kao i uvijek, samo što tvoje
  grupne poruke stižu u drugi red. Za premještanje oba moraju biti uključena i server, a javne grupe ostaju na telefonu
  (prvo izađi iz njih). Da bi odvojio taj računar, prvo vrati grupe na telefon. Ako je izgubljen, ipak ga odvoji: grupe se tada na
  telefonu prikazuju kao napuštene. Računar sa starijim Erevosom ne može ih držati.
- **Skriveni razgovori i druge lozinke** nikad ne idu s vezom prostora: svaki se povezuje zasebno, iznutra. Za mjesto
  skrivenih razgovora: na računaru otvorite to mjesto njegovim PIN-om, novo i prazno kakvim ga ostavlja novi PIN; ono samo dobija vlastiti red na serveru, na istom serveru kao vaši razgovori; zatim dodirnite **Povezani uređaji** ispod
  njegovog popisa, i **Poveži s mojim telefonom**. Na telefonu otvorite isto mjesto njegovim PIN-om, dodirnite
  **Povezani uređaji** ispod njegovog popisa i skenirajte kod računara kamerom dok mjesto ostaje otvoreno, ili ga tamo
  zalijepite; zatim kao gore. Kod prikazan na mjestu povezuje samo mjesto, a kod prostora samo prostor: ako ga pročita
  drugo, jednostavno nestane, a **Poveži s mojim telefonom** počinje ispočetka na računaru. Mjesto tada ima vlastitu vezu, s vlastitim ključevima i vlastitim
  popisom uređaja, koji potpisuje njegov vlastiti račun, pa njegovi kontakti s ovom verzijom pišu izravno na mjesto
  računara. Njegove poruke, kontakti, grupe, pozivi, fotografije i datoteke i njegov Razgovor sa sobom idu između dva
  mjesta kao oni prostora između povezanih uređaja{+, a tako i njegovi vlastiti računi Matrix, XMPP i Nostr, uvijek, i ponovo kad se promijene}. Ništa od toga se ne vidi u prostoru, na njegovim ekranima ni na
  njegovim povezanim uređajima, a veza prostora nikad ne nosi ništa od nekog mjesta: ono što mjesto čuva o svojoj vezi
  šifrirano je njegovim vlastitim ključem, među vrijednostima napravljenim ni za šta za ostala mjesta, u datoteci iste
  veličine bilo da je neko mjesto povezano ili nijedno. Veza radi dok je mjesto otvoreno, i dok je zatvoreno ako je
  **Primanje dok su zatvoreni** uključeno; zatvoreno bez toga, ništa od njega se ne usklađuje, a ono što stiže čeka na
  serveru (14 dana) dok se ne otvori, na obje strane. Na računaru nove grupe i grupni pozivi ostaju na telefonu, razgovor
  se ne može premjestiti u mjesto niti iz njega (premjestite ga na telefonu), a poziv javljen tamo zaustavlja zvonjenje
  telefona samo dok je mjesto otvoreno na telefonu. Skriveni razgovori pišu uređajima kontakta s ovom verzijom kao i
  vaši ostali razgovori, pa ih oni dobijaju i kad je telefon kontakta isključen, a kontaktu izgledaju kao razgovori
  telefona koji nikad nije povezao uređaj. Razgovor premješten u skrivene razgovore na telefonu napušta računar.
  Premješten u skrivene razgovore, ili iz njih u vaše razgovore, razgovor piše samo telefonu kontakta, kao stariji
  {=Erevos}, dok se ne vrati tamo gdje je napravljen: njegovom Erevosu se to prvo javlja, pa njegovi uređaji prestaju
  pisati vašim, a on iz toga može saznati da je razgovor prestao znati za povezane uređaje: ako mu je dao popis vaših
  uređaja, da je otišao u skrivene razgovore. Prostor koji otvara druga lozinka povezuje se samo iznutra, s vlastitim
  uređajima.
- **Ponovo prenesi poruke**, na telefonu, ponovo šalje dio historije, s njegovim reakcijama, prikvačenim porukama,
  glasovima i zvjezdicama; ono što računar već ima ne čuva se dvaput. Kad se dio historije izgubi na putu,
  računar kaže **Neke starije poruke nisu stigle**, i kako da ih prenesete.
- [+] **Matrix, XMPP i Nostr**: dobija ih svaki povezani uređaj, i prate promjene na telefonu: račun iz kojeg se tamo odjavi, ili zamijenjen drugim, nestaje i s uređaja. Računar se prijavljuje na Matrix i
  XMPP račune ovog prostora i uzima ključ njegovih Nostr razgovora, svaki kao novi uređaj za sebe: telefon zadržava
  svoj. Za računar koji je već povezan dodirnite na telefonu **Pošalji račune** ispod njega. XMPP i Nostr stižu sami.
  Matrix server rijetko dopušta da telefon prijavi novi uređaj: tada to kaže **Povezani uređaji** na računaru, a
  **Prijavite se na Matrix** tamo otvara Matrix s upisanim ID-om, jednom, za lozinku. Ključevi računa dolaze s
  telefona, pa nisu potrebni ni sigurnosni ključ ni provjera emojijima, a ranije poruke se otvaraju iz njegove
  rezervne kopije ključeva. Računar koji već ima vlastiti račun na nekoj od tih mreža zadržava ga, a ono što još nije
  moglo stići (na primjer jer nije bilo veze) pokušava se ponovo svaki put kad se otvori. Kad se odvoji, računar se
  odjavljuje s računa koje je prenio. Mjesto skrivenih razgovora povezano zasebno daje svoje vlastite račune na isti
  način, iz svojih vlastitih **Povezani uređaji**, na isto mjesto na računaru: nikad one prostora, a oni prostora
  nikad ne idu njemu. Svaki uređaj se prijavljuje kao on sam, nikad s kopijom ključeva telefona, koja bi se tada
  koristila dvaput i pokvarila šifriranje; tako se svaki može odjaviti sam, s uređaja računa.
- [~] **Nakratko na računaru** (Android): nekoliko razgovora ovog telefona u pregledaču računara koji nije vaš, ili na
  kom ništa ne treba da ostane. Ništa se ne povezuje trajno. U **Povezani uređaji** dodirnite **Nakratko na
  računaru**, otvorite u pregledaču računara adresu koja tamo piše, i dodirnite **Skeniraj kod** da pročitate kod te
  stranice. Zatim označite razgovore koji će se videti, uključite **Samo čitanje** ako odande niko ne treba da piše, i
  dodirnite **Prikaži 1 razgovor**. Stranica prikazuje te razgovore onakve kakvi su na telefonu, a ono što tamo
  napišete šalje telefon. Telefon mora da ostane uključen; može biti zaključan. Na istom Wi-Fi-ju razgovaraju
  direktno; inače se sastaju na serveru za pozive pored vašeg servera, šifrirano između njih, a telefon prvo pita za
  dvocifreni broj koji stranica pokazuje, pa nastavite samo ako je taj računar pred vama. Stranica tada ima pristup
  telefona tom serveru za pozive, koji sam prestaje najkasnije za 12 sati. Skriveni razgovori, razgovori sa svojim
  PIN-om ili sa zabranjenim snimcima ekrana, zahtevi za poruke i ono što se vidi ili čuje samo jednom tamo se nikad ne
  vide, a glasovne poruke i fajlovi otvaraju se samo na telefonu. Zatvara se posle 10 minuta bez ičega urađenog tamo,
  najkasnije za sat vremena, čim promenite prostor ili upotrebite kod za paniku, sa stranice, dugmetom **Zatvori
  sada** na telefonu, ili iz njegovog obaveštenja. Erevos ne ostavlja ni poruke ni ključeve na računaru, ali zaražen
  računar može da zadrži ono što je prikazao: izaberite samo ono što vam treba.
- [~] **SMS**: SMS poruke telefona mogu se prikazati i na uređajima, i odgovara im se tamo preko telefona, kad se uključi
  pod **Postavke** → **Telefon i SMS** → **SMS** → **I na mojim povezanim uređajima**, vidi [SMS](#sms).
- **Odvoji**, na telefonu, odmah isključuje uređaj: ništa mu više ne ide, i ništa što pošalje ne prima se. Kontaktima
  s ovom verzijom to se javlja sljedeći put kad telefon dođe do servera: prestaju mu pisati i više ništa od njega ne
  primaju. Tako se isključuje izgubljeni računar. Ako je uključen, to mu se javlja, a razgovori naloga ga napuštaju. Na
  računaru, **Odvoji ovaj uređaj** radi isto odande.
- **Do četiri** uređaja povezuje se s jednim telefonom. Rezervna kopija ne nosi veze, ali nakon vraćanja kopije na
  drugom telefonu, taj telefon traži od svakog uređaja koji je još vaš da se ponovo poveže, jednim dodirom na svaki,
  pogledajte [Rezervne kopije](#backup). Gdje Erevos ima zaključavanje lozinkom, povezivanje prvo traži lozinku prostora, i na brzi način; kaže šta povezivanje predaje, i ne donosi nijednu poruku osim ako izaberete više.
- **Riječ za svaki uređaj:** u **Povezanim uređajima** na telefonu svaki uređaj pokazuje **Drži nalog** (ovaj
  telefon), **Pouzdan** (povezan), **Na čekanju** (Podudaraju se još nije dodirnuto na njemu) ili **Odvezan**, s danom.
  **Izgubio sam uređaj** kaže, prije nego dodirneš **Odveži sada**, šta se dešava odmah a šta ne: ono što je izgubljeni
  računar imao ostaje na njemu, iza njegovog PIN-a, dok ne izađe na internet, i Erevos ne može vratiti ključeve koje
  uređaj već ima. Na računaru, **Izgubio sam telefon** kaže šta i dalje radi bez telefona i šta da radiš: vrati
  rezervnu kopiju na novi telefon, i traži ponovno povezivanje samo od uređaja koje imaš u rukama.
- **Šta ide na njih:** ispod uređaja, telefon pokazuje šta povezani uređaji dobijaju: razgovore, grupe, kontakte,
  datoteke i oznake čitanja{~, i **Zbirku** i **SMS** kada ih dodirnete}. Skriveni razgovori se povezuju zasebno, a
  PIN, otisak prsta, dozvole i LoRa ostaju na svakom uređaju. Dok poruke stižu, **Povezani uređaji** na računaru kažu **Donosim tvoje poruke…** s brojem pristiglih do sada, i možete ga koristiti u međuvremenu; tamo **Isto na oba** kaže šta ide u oba smjera, a ako se telefon ne javi 45 minuta, kartica kaže šta i dalje radi bez njega.

## Na iPhoneu, iz preglednika {#iphone}

Erevos nema aplikaciju u App Storeu. Na iPhoneu radi kao web-aplikacija, dodana na početni ekran iz Safarija, bez
Apple naloga. Razgovara preko servera, šifrirano s kraja na kraj kao na telefonu, i čuva svoje kontakte, poruke i
postavke zapečaćene na isti način, u Safarijevoj pohrani za aplikaciju.

1. Otvorite u pregledniku **Safari** adresu Erevos servera koju ste dobili. Erevos pokazuje kako da ga dodate: dodirnite
   **Podijeli** (na iOS-u 26, pod **•••**), zatim **Dodaj na početni zaslon**, a zatim otvorite Erevos s početnog
   ekrana. Potreban je iOS 17 ili noviji.
2. U Erevosu otvorite **Postavke** → **Privatnost i sigurnost** → **Ova web-aplikacija** i uporedite otisak ključa
   izdanja s onim koji ste dobili uz adresu, znak po znak. Ako se razlikuje, obrišite aplikaciju i javite to onome ko
   vam je dao adresu.
3. Postavite zaključavanje lozinkom (u Erevosu, **Postavke** → **Privatnost i sigurnost** → **Zaključavanje i druga
   lozinka**). Na webu je to najvažnije: pogledajte ispod.
4. Postavite server i dodajte kontakte kao na telefonu, pogledajte [Razgovor preko servera](#relay).

> **Nikada ne brišite Erevos s početnog ekrana, ni njegove podatke u pregledniku, da biste ga ažurirali: s njim odlaze
> njegovi kontakti, poruke i postavke, a samo ih rezervna kopija vraća.** Ažurira se sam, pogledajte
> [Ažuriranja](#updates).

**Kako sama sebe provjerava.** Web-aplikacija je kôd koji šalje server, pa bi server koji je provaljen, ili kojem je
to naređeno, mogao poslati izmijenjen kôd. Erevos tom kodu ne vjeruje na riječ:

- Prvi put kad se otvori, preuzima svoj kôd s popisom svih datoteka i njihovih otisaka, potpisanim ključem izdanja,
  koji ima samo osoba koja pravi izdanja; server ga nema. Provjerava potpis i svaku datoteku, čuva ih na iPhoneu i od
  tada pokreće samo njih. Server ih ne može promijeniti.
- Ažuriranje se prihvata samo ako je potpisano istim ključem i novije od onog koje se koristi; pokreće se sljedeći
  put kad se Erevos otvori. Nepotpisano ili starije se odbija, i Erevos to kaže.
- Ko god želi, može provjeriti server: \`node pwa/release.mjs verify https://<adresa>\` provjerava potpis i svaku
  datoteku koju server daje, a \`scripts/reproduce-web.sh <verzija> https://<adresa>\` ponovo gradi to izdanje iz
  njegovog izvornog koda i provjerava da svaka datoteka ispada ista.

**Šta preostaje.** Ovo su stvarna ograničenja; znajte ih:

- **Prvi put** kad je otvorite, vjerujete serveru: on šalje dio koji provjerava. Korak 2 je način da otkrijete
  pogrešan.
- **Sam dio koji provjerava** (service worker) Safari ponovo preuzima najmanje jednom dnevno, i Safari ga može
  zamijeniti a da ne pita Erevos. Erevos tada provjerava novi prema potpisanom izdanju i upozorava vas (**Erevos je
  izmijenjen bez dozvole**), ali server koji zna kako mogao bi zaobići tu provjeru. Ako vidite upozorenje, ne otvarajte
  ponovo Erevos s tog servera dok se to ne objasni. Sa zaključavanjem lozinkom vaši razgovori ostaju zapečaćeni.
- **Nema Bluetootha ni veze u blizini**{~, ni SMS-a}: Safari ih ne dozvoljava.
- **Samo dok je otvorena:** iOS zaustavlja web-aplikacije u pozadini, pa poruke stižu kad otvorite Erevos; do tada
  čekaju na serveru.
- **Pozivi** zvone dok je Erevos otvoren, vlastitim zvonom: dva kratka svake 3 sekunde. Safari ga pušta da zvoni tek kad
  ste dotakli Erevos otkad se otvorio, i ne kad je iPhone na nečujnom. Dok je Erevos zatvoren, poziv ne zvoni: prikazuje
  se samo obavijest „Poziv“, ako su obavijesti uključene. Apple web-aplikaciji ne dopušta ništa više; da zvoni kao
  telefon, trebala bi aplikacija iz App Storea.
- **Obavijesti** dok je Erevos zatvoren isključene su dok ih ne uključite: u Erevosu, **Postavke** → **Obavijesti** →
  **Obavijesti dok je Erevos zatvoren** → **Uključi** (iOS 16.4 ili noviji, s početnog ekrana). Kad stignu poruke, ili
  zazvoni poziv, vaš server šalje push preko Applea, a Erevos prikazuje koliko je poruka stiglo otkako ste ga
  posljednji put otvorili (**3 nove poruke**), ili **Poziv** kad je samo zazvonio poziv, na jeziku aplikacije, ništa
  više. Broj je šifriran za vaš iPhone: Apple vidi kada nešto stigne za vaš iPhone i da on koristi {=Erevos}, ali nikad
  šta ni od koga. Sa serverom ili Erevosom pošiljaoca starijim od 2.0.0, ili s porukom koju su drugi telefoni prenijeli
  do servera, nema broja: Erevos prikazuje **Nova poruka**, ili **Nove poruke** kad ih je stiglo više, dok ga ne
  otvorite. Obavijesti su po prostoru, nikad za skrivene razgovore, a vaš server mora biti podešen da ih šalje. Stižu i
  za vlastiti red svakog kontakta: vaš server tada ima jednu push adresu za redove svih vaših kontakata, a Apple dobija
  po jedan push za svaki kontakt koji je pisao, u razmaku od 15 sekundi, pa iz takvog niza može pretpostaviti koliko
  ih je pisalo odjednom, ali nikad ko. Ikona Erevosa na početnom ekranu tada pokazuje i broj: nepročitane poruke u
  prostoru koji je bio otvoren, koje ostaju u broju i kad se Erevos zatvori, i one koje su stigle poslije (ono što je
  stiglo bez broja broji se kao jedna), nikad iz skrivenog razgovora. **Postavke** → **Obavijesti** → **Broj na
  ikoni** to isključuje. Obavijesti rade preko push servisa Applea, Googlea (Chrome, kao i Edge na Androidu, Brave i
  Opera), Mozille (Firefox) i Microsofta (Edge na Windowsu): preglednik koji koristi neki drugi ne može ih uključiti,
  osim ako onaj ko vodi vaš server dozvoli njegov push servis. Svaki prostor koji ih uključi ima svoju push adresu, pa
  nijedan server nikad ne dobija adresu drugog prostora, i adresa ne povezuje vaše prostore. Za to svaki takav prostor
  ima svoj service worker u pregledniku: ko može vidjeti postavke preglednika može ih prebrojati, a time i koliko
  prostora ima uključene obavijesti. Zahtjev za razgovor od nekoga novog, preko vašeg linka za kontakt, možda će se
  prikazati tek kad se Erevos otvori. Broj na ikoni prikazuje se i na Macu uz Safarijevo „Dodaj u Dock“, i u
  web-aplikaciji instaliranoj iz Chromea ili Edgea na Windowsu, macOS-u ili ChromeOS-u. Nikakav natpis **Nova poruka**
  ne prikazuje se preko Erevosa dok je otvoren na ekranu. Ekran **Obavijesti dok je Erevos zatvoren** kaže kad
  preglednik ili telefon ne dopuštaju obavijesti i, nakon što ih isključite, kad vaš server još nije mogao biti
  obaviješten i možda još šalje poneku: Erevos mu to kaže čim ga može dohvatiti. Kad preglednik promijeni svoju push
  adresu, ili je push servis odbaci, Erevos sam daje vašem serveru novu kad se vrati na ekran.
- **Provjeri obavijesti**, pored **Isključi** kad su uključene, ponovo daje tvom serveru push adresu za prostor,
  njegove kontakte i njegove grupe, i kaže da li ovaj uređaj dozvoljava obavijesti i ima push adresu, i za koliko njih
  ju je tvoj server preuzeo, s vremenom provjere; nikad samu adresu. Kad obavijest nije stigla, pokazuje da li nešto
  nedostaje iPhoneu ili serveru, i popravlja šta može.
- **Dozvole:** u Erevosu, **Postavke** → **Općenito** → **Dozvole** prikazuje šta preglednik dozvoljava Erevosu: radi
  li s početnog ekrana, obavijesti dok je zatvoren (potrebne kad ih je ovaj prostor uključio), mikrofon za pozive,
  kameru za videopozive i čuva li preglednik Erevosove podatke trajno. Bez toga Safari može obrisati podatke kad na
  iPhoneu ponestane prostora, pa je rezervna kopija sigurnosna mreža. Svaka stavka ima objašnjenje zašto i dugme s
  vlastitim pitanjem preglednika; tamo gdje preglednik više ne pita, kaže gdje je postavka (**Postavke → Obavijesti →
  Erevos** ili **Postavke → Aplikacije → Safari → Mikrofon**). Samo čita ono što preglednik kaže. Preglednik ne
  dozvoljava Erevosu da čita uštedu baterije ili Način rada niske potrošnje, pa toga tamo nema. Nakon svakog novog
  potpisanog izdanja otvara se sama kad nedostaje nešto što trebaju poruke, pozivi ili podaci. U drugom pregledniku
  (Chrome, Firefox) isto je, s postavkama tog preglednika.
- **Rezervne kopije** se prave ručno: **Napravi rezervnu kopiju** čuva kopiju i njene datoteke preko izbornika za dijeljenje (Datoteke,
  iCloud Drive ili druga aplikacija). Preglednik daje datoteku tek nakon dodira, pa nema automatskih rezervnih kopija.
- **Glasovne poruke** snimljene na iPhoneu su AAC; puštaju se svuda.
- **Apple** pravi Safari i mogao bi ga promijeniti, kao i kod svake aplikacije na iPhoneu.

## Na Sailfish OS-u {#sailfish}

Na Sailfish OS telefonu Erevos je zasebna aplikacija: ista aplikacija kao u pregledniku, prikazana vlastitim
preglednikom Sailfisha unutar Sailfish prozora, s kodom instaliranim s aplikacijom, a ne preuzetim sa servera.
Razgovara preko servera, šifrirano s kraja na kraj kao na telefonu, i čuva svoje kontakte, poruke i postavke
zapečaćene na isti način.

1. Dozvolite aplikacije izvan Jolla Storea: **Postavke → Nepouzdani softver → Dozvoli nepouzdani softver**.
2. Kopirajte \`erevos-sailfish-aarch64.rpm\` na telefon (Preuzimanja) i dodirnite ga u **Datoteke**, a zatim
   **Instaliraj**. Iz terminala (način rada za programere) to je \`pkcon install-local erevos-sailfish-aarch64.rpm\`.
   Potreban je Sailfish OS 5 u svojoj 64-bitnoj (aarch64) verziji.
3. Postavite zaključavanje lozinkom (u Erevosu, **Postavke** → **Privatnost i sigurnost** → **Zaključavanje i druga
   lozinka**). Pogledajte ispod zašto je ovdje važno.
4. Postavite server i dodajte kontakte kao na telefonu, pogledajte [Razgovor preko servera](#relay).

- **Šta radi samo Android:** Bluetooth, Wi-Fi Aware, Wi-Fi Direct{~, LoRa i SMS| i LoRa}. Ista Wi-Fi mreža i ovdje radi, kao na
  računaru: pogledajte [Razgovor s telefonom u blizini](#nearby). Zaštitni zid Sailfish OS-a već propušta njegov port,
  47905: samo zaštitni zid koji ste sami pooštrili treba pravilo za njega. Ostalo je isto: prostori i druga lozinka,
  skriveni razgovori, glasovne poruke, uvezeni razgovori i rezervne kopije.
- **Gdje čuva stvari:** u \`~/.local/share/erevos\` na telefonu, zapečaćene kao na telefonu. Sailfish nema privjesak
  za ključeve za aplikacije, pa se spremište ključeva tamo čuva onakvo kakvo jeste, čitljivo vašem korisniku, a time i
  svakoj aplikaciji koja radi kao vi: zaključavanje lozinkom je ono što ga zapečaćuje.
- **Rezervne kopije** idu u \`Documents/Erevos\` na telefonu, ručno ili svaki dan; kopirajte ih odatle na memorijsku
  karticu ili drugi uređaj. **Sačuvaj** stavlja fotografiju ili datoteku u Preuzimanja.
- **Pozivi** zvone dok se Erevos vidi, vlastitim zvonom: dva kratka svake 3 sekunde, a telefon vibrira gdje može, dok
  se poziv ne primi ili ne završi. Poziv koji stigne prije nego što ste dotakli Erevos otkad se otvorio može se
  prikazati bez zvuka.
- **Dok je zatvoren:** s otvorenim prostorom, mali pomoćnik Erevosa čeka na serveru dok Erevos nije na ekranu ili je
  zatvoren, i ne uzima ništa. Obavještenje kaže samo koliko je poruka stiglo, nikad od koga ni šta, a poziv zvoni
  melodijom telefona, kako je profil postavlja, najviše 45 sekundi; dodir na bilo koje od njih otvara Erevos. Skriveni
  razgovori tada ne kažu ništa. Zaključavanje prostora ga zaustavlja, a nakon ponovnog pokretanja telefona ponovo čeka
  tek kad Erevos otvori prostor. Kao i ostatak Erevosa ovdje, ide direktno, bez Tora. Svako čekanje budi telefon
  otprilike jednom u minuti, kao na Androidu.
- **Dosad testirano** na Sailfishovom pregledniku (Gecko 91) na računaru, uz razgovor s preglednikom preko servera. Ista Wi-Fi
  mreža provjerena je naspram one na računaru, na računaru. Još ne na Sailfish telefonu.

## Ažuriranja {#updates}

Erevos pita GitHub za ažuriranja samo kad dodirnete dugme, kao u Fasouli: redovna provjera bi GitHubu svaki dan
govorila da ovaj telefon ili računar ima {=Erevos}. Na Androidu vam javlja i kad izađe nova verzija, a da ne pita GitHub,
kao što kaže **Obavijest kad izađe nova verzija** ispod. Da ažurirate:

1. Otvorite **Postavke** → **Općenito** → **Ažuriranja** (ili **Provjeri ažuriranja** na dnu prvog ekrana ovog
   vodiča).
   Prikazuje verziju koju imate, kao **Erevos 2.0.0**.
2. Dodirnite **Provjeri ažuriranja**. GitHub tada vidi internet adresu ovog uređaja, ništa drugo; na Androidu je vidi
   i server web-aplikacije, koji sadrži potpis ažuriranja od računara za izdanja. Dok sve u
   prostoru ide preko Tora (**Sve** pod Torom), Erevos ne provjerava, jer bi to zaobišlo Tor.
   S uključenim **Preko Tora**, na ovom ekranu (isključeno dok ga ne uključite), pita samo server web-aplikacije,
   preko Tora, a ne GitHub: GitHub se ne pita i ništa ne vidi adresu. Sporije je i čeka dok se Tor pokreće; i radi i
   dok sve u prostoru ide preko Tora.
3. Kad postoji nova verzija: na Androidu dodirnite **Instaliraj**. Preuzima se, provjerava prema izdanju (njegova
   veličina i SHA-256), i otvara se Androidov instalater: tamo dodirnite **Instaliraj**. Od Androida 14 Android samo pita
   da li da je instalira, Erevos se zatvara, a obavještenje kaže kada je nova verzija tu; pozivi preko zaključanog
   ekrana ostaju kako ste ih podesili. S kalkulatorom umjesto Erevosa, ili kad su obavještenja Erevosa isključena, ono
   ne stiže: ponovo otvorite Erevos malo kasnije. Ako napustite Erevos prije nego što Android pita, pitaće kad se vratite. Erevos je nudi tek kad je
   računar za izdanja, koji svoj ključ čuva van mreže, potpisao tu verziju i njen SHA-256: onaj ko bi sam preuzeo
   GitHub nalog ne bi mogao instalirati vlastiti APK. Do tada kaže da je verzija izašla, ali još nije potpisana. Kad
   server web-aplikacije nije dostupan, kaže to, s razlogom, a kad se potpis tamo ne podudara, kaže i to: u oba
   slučaja ništa se ne instalira. Preuzimanje čija veza neko vrijeme ne donosi ništa samo počinje ispočetka, ukupno
   tri puta; onda Erevos to kaže i ništa se ne instalira. Prvi put Android traži da dozvolite instaliranje aplikacija
   iz Erevosa. Na računaru i Sailfish OS-u **Otvori stranicu za preuzimanje** otvara stranicu izdanja: uzmite datoteku
   koju Erevos navodi, onu za paket koji imate, i ažurirajte kao u tabeli ispod.
   Preko Tora nova verzija se javi, ali se ovdje ne preuzima, jer je njen paket veći nego što Tor u Erevosu prima: na
   trenutak isključite **Preko Tora** da je instalirate, ili je preuzmite sa stranice izdanja u Tor Browseru.

[~] **Web-aplikacija** (na iPhoneu ili u pregledniku) ažurira se sama: nova potpisana verzija pokreće se sljedeći put
kad se Erevos otvori, a **Postavke** → **Privatnost i sigurnost** → **Ova web-aplikacija** → **Potraži ažuriranje**
traži odmah. **Nikada ne brišite Erevos s početnog ekrana, ni njegove podatke u pregledniku, da biste ga ažurirali: s
njim odlaze njegovi kontakti, poruke i postavke, a samo ih rezervna kopija vraća.**

Verzija poput **4.0.0-rc.1** je probna verzija prije 4.0.0 (kandidat za izdanje): instalira se i ažurira kao svaka
druga, a 4.0.0 dolazi poslije nje.

### Erevos, Erevos+ ili Erevos Lite, i beta verzije {#update-channel}

Na Androidu, **Ažuriranja** kažu i koje se verzije nude ovom telefonu:

- **Sljedeće ažuriranje**: **Erevos Lite** (Erevosovi vlastiti razgovori i pozivi, ništa drugo; verzije 3.2.x),
  **Erevos** (njegovi vlastiti razgovori, Telefon, SMS i Kolekcija; verzije 3.0.x) ili **Erevos+** (sve to, uz
  Telegram, Messenger, Signal, Session, Matrix, XMPP i Nostr; verzije 3.1.x). Na početku je odabrano ono što imate.
  Svaki je posebna aplikacija, s vlastitim podacima, pa je odabir drugog prelazak, a ne ažuriranje: **Provjeri
  ažuriranja** ga pronalazi i pita **Pređi na …**. Ovaj Erevos tada pravi kopiju svega, šifrovanu, ovdje na telefonu
  (svaki prostor, s njegovim kontaktima, porukama i postavkama{~, i datoteke Zbirke, i kad je izvan sigurnosnih kopija, osim ako ih njen WebDAV server ima sve cijele}), a Android instalira drugu aplikaciju pored ove, ako
  već nije tu. Otvorite je u roku od jednog dana: pita da li da donese vaše razgovore i preuzima ih; ništa ne napušta
  telefon. Prostori se zatim otvaraju svojim lozinkama, kao nakon svakog vraćanja. SMS i pozivi telefona ostaju u
  telefonu: postavite novu aplikaciju kao aplikaciju za SMS i telefon, ako ih koristite. Od trenutka prelaska stara
  aplikacija ništa ne prima i ne šalje i prikazuje samo prelazak, da tamo ne ostane nijedna poruka koju nova nema;
  **Otkaži prelazak** je otvara kao prije. Ako se pitanje Androida nije pojavilo ili ste rekli ne, **Instaliraj** tamo pita ponovo.
  Kad ga nova preuzme, stara nudi **Obriši sve ovdje** i **Deinstaliraj**;
  prelazak koji nije preuzet u roku od jednog dana se briše, a stara aplikacija se otvara kao prije. I nova aplikacija
  koja je već podešena pita, a ono što donese zamjenjuje sve što ima. Prelazak traži slobodan prostor na telefonu za
  kopiju svega: Erevos to kaže unaprijed kad ga nema dovoljno. F-Droid verzija nema **Provjeri ažuriranja**, pa ne
  može započeti prelazak: koristite [Rezervne kopije](#backup).
- **Beta verzije**: isključeno, nude se samo redovne verzije. Uključeno, i beta verzije (kao **7.0.1-beta.1**): izlaze
  prve, za isprobavanje, i mogu imati problema. Beta ga na početku ima uključenog. Isključite ga da napustite beta
  verzije: sljedeća redovna verzija s brojem builda većim od bete koju imate instalira se preko nje i sve zadržava, bez
  deinstaliranja.

Erevos+ treba Android 8.0 ili noviji: na starijem telefonu ne može se izabrati, i telefon ostaje na Erevosu.

Obavještenje o novoj verziji prati isti izbor. Računar za izdanja potpisuje svako izdanje i njegove bete posebno, pa se
jedno nikad ne instalira kao drugo.

### Šta je novo {#whats-new}

**Postavke** → **Općenito** → **Šta je novo** (i **Šta je novo** u **Ažuriranja**) ukratko kaže šta je svaka verzija
promijenila, najnovija prva, samo po svom broju; verzija koju imate kaže **Ova verzija**. Svako izdanje dodaje svoje.
CHANGELOG izvornog koda opisuje svaku promjenu u cijelosti.
Svaka verzija, tamo kao i ovdje, prvo kaže šta se mijenja **Za vas**, ono što vidite i koristite, a zatim šta se
promijenilo **Ispod haube**: ispravke, brzina, baterija i sigurnost iznutra.

Nakon ažuriranja, kad se Erevos prvi put otvori, red od Erevosa iznad razgovora to kaže: dodir otvara **Šta je
novo**, **✕** ga zatvara. **Nakon ažuriranja** → **Ne reci ništa** u **Šta je novo** ga isključuje. Nova instalacija ne
kaže ništa.

### Obavijest kad izađe nova verzija {#release-notice}

Na Androidu, jednom dnevno, Erevos pita LPHL-ov server je li izašla nova verzija. Kad jeste,
**Erevos** se prikazuje na vrhu razgovora, prikvačen, sa svojom ikonom: **Izašao je Erevos 3.3.0. Dodirnite da vidite
šta je novo i ažurirate.**, označen dok ga ne otvorite, a i obavijest kaže **Erevos 3.3.0 is out**. Dodirnite bilo
koje za **Ažuriranja**, a zatim **Provjeri ažuriranja**. Nestaje kad budete imali tu verziju.

- **Samo kad je potpisano:** važi tek kad je računar za izdanja potpisao i verziju i njeno ime, istim potpisom koji
  omogućava da je **Ažuriranja** instalira. Zato stiže tek kad se ta verzija može instalirati, a sam server je ne može
  izmisliti.
- **Samo na LPHL-ovom serveru:** prostor pita samo dok koristi LPHL-ov server i ne šalje sve preko Tora (**Sve** pod
  Torom): server tada ne vidi ništa što već ne vidi. Prostor na drugom serveru, ili bez servera, ne pita ništa; tamo vam
  to kaže **Provjeri ažuriranja**.
  Prekidač **Preko Tora** u **Ažuriranjima**, jedan za ovo obavještenje i za **Provjeri ažuriranja**, samo na ovom
  telefonu, tjera ga da pita preko Tora: server tada ne vidi adresu telefona, a pita i prostor koji šalje sve preko
  Tora. Nova verzija se javi, ali se instalira samo s isključenim prekidačem.
- **Da to isključite:** **Postavke** → **Općenito** → **Ažuriranja** → **Javi mi kad izađe nova verzija**.
- Radi od verzije koja to ima uključeno: prethodna ne kaže ništa. Nije u F-Droid verziji, koju ažurira F-Droid.

**Zašto:** kako niko ne bi morao gledati na GitHubu, jednu po jednu, svaku novu verziju, a GitHub nikad ne saznaje
koji telefoni imaju Erevos: pitani server je onaj s kojim telefon već razgovara, a ono što kaže važi samo s potpisom
računara za izdanja, koji se čuva van mreže.

Ostatak ovog dijela je za ručno ažuriranje.

**Gdje su nove verzije:** na Erevosovoj stranici izdanja, \`https://github.com/azzinder/erevos-releases/releases\`.
Najnovija je na vrhu, kao **Erevos 2.0.0**, s datotekom za svaki
sistem. Pet najnovijih ostaje tamo.

**Provjerite datoteku** ako možete, na računaru: svako izdanje ima \`SHA256SUMS\`, a u folderu s preuzetim
datotekama \`sha256sum -c --ignore-missing SHA256SUMS\` mora za svaku reći **OK**.

**Prvo napravite rezervnu kopiju** (**Postavke** → **Podaci i uređaji** → **Rezervne kopije** → **Napravi rezervnu
kopiju**), pogledajte [Rezervne kopije](#backup). Ažuriranje zadržava sve, ali rezervna kopija traje minut i štiti od
svakog iznenađenja.

| Na | Kako ažurirati |
| --- | --- |
| **Android** | **Postavke** → **Općenito** → **Ažuriranja** → **Provjeri ažuriranja** → **Instaliraj**, ili ručno: otvorite stranicu izdanja na telefonu, dodirnite \`erevos-android.apk\`, a zatim **Instaliraj**. Instalira se preko verzije koju imate i zadržava sve. Jednom dozvolite instaliranje iz preglednika, kad Android to zatraži. |
| **Linux, zasnovan na Archu** | \`sudo pacman -U erevos-linux-x86_64.pacman\` |
| **Linux, AppImage** | Zamijenite stari \`erevos-linux-x86_64.AppImage\` novim i učinite ga izvršnim. |
| **macOS** | Otvorite \`erevos-macos.dmg\` i prevucite Erevos u Applications, **Zamijeni**. Zatim ga ponovo dozvolite pod **Postavke sistema → Privatnost i sigurnost → Ipak otvori**. |
| **Windows, instaliran** | Zatvorite Erevos i pokrenite novi \`erevos-windows-x64-setup.exe\`: instalira se preko verzije koju imate. Windows može ponovo upozoriti: **Više informacija**, a zatim **Ipak pokreni**. |
| **Prenosivi, Windows i Linux** | U Erevosu: **Postavke** → **Općenito** → **Ažuriranja** → **Provjeri ažuriranja** → **Ažuriraj stick**. Preuzima novu verziju na stick, za Windows i Linux zajedno, uzima je samo ako ju je potpisao ključ izdanja, i ponovo se otvara kao nova verzija; folder \`data\` ostaje kakav jeste. Ili ručno: zatvorite Erevos, raspakujte novi \`erevos-portable-x64.zip\` i premjestite folder \`data\` iz starog foldera Erevos u novi. Prenosivi \`.exe\` ranijih izdanja čuvao je svoje stvari na računaru, u \`%APPDATA%\\Erevos\`: umjesto toga pokrenite \`erevos-windows-x64-setup.exe\`, koji ih tamo nalazi, ili napravite rezervnu kopiju i vratite je u novu prenosivu. |
| **Sailfish OS** | Dodirnite \`erevos-sailfish-aarch64.rpm\` u **Datoteke**, a zatim **Instaliraj**, ili \`pkcon install-local erevos-sailfish-aarch64.rpm\`. |
| **iPhone, preglednik** | Ništa ne treba raditi: web-aplikacija sama preuzima novu potpisanu verziju kad se otvori, pogledajte [Na iPhoneu](#iphone). |

- **Kontakti, razgovori i postavke ostaju** na svakom sistemu: nalaze se u Erevosovom vlastitom folderu, a ne u
  aplikaciji.
- **Android, prvi put sa stranice izdanja:** Erevos izgrađen na računaru za testiranje potpisan je drugim ključem, i
  Android odbija da instalira preko njega (**Aplikacija nije instalirana**). Napravite rezervnu kopiju,
  deinstalirajte {=Erevos}, instalirajte onaj sa stranice izdanja i vratite rezervnu kopiju. Nakon toga se svako
  ažuriranje instalira preko njega.
- **{=Erevos} iz F-Droida**, kad bude tamo, ažurira F-Droid: njegova **Ažuriranja** prikazuju verziju i to kažu, bez
  **Provjeri ažuriranja**. Potpisan je istim ključem kao Erevos sa stranice izdanja: F-Droid svaku verziju ponovo
  gradi iz izvornog koda i dijeli potpisanu datoteku sa stranice izdanja samo kad njegova gradnja ispadne ista. Zato
  se svaki instalira preko drugog i sve ostaje: da pređete s jednog na drugi, instalirajte drugi, iste verzije ili
  novije. Onaj iz F-Droida nema **Provjeri ažuriranja**, ni **S obližnjeg telefona**, ni rezervne kopije na Google
  Drive: prelaskom na njega to prestaje, a vraća se s drugim.
- **Nikad starija:** ne instalirajte stariju verziju preko novije. Njeni podaci mogu biti u obliku koji starija ne
  može pročitati. Umjesto toga vratite rezervnu kopiju napravljenu tom starijom verzijom.
- **Izdanje kojem nedostaje vaš sistem** to kaže u svojim napomenama: ta izgradnja nije uspjela, pa uzmite prethodno
  izdanje.

## Erevos obližnjem telefonu {#give-app}

Bez interneta, Android telefon s Erevosom može ga dati telefonu pored sebe, pod **Postavke** → **Općenito** → **Daj
Erevos obližnjem telefonu** (i u **Ažuriranja**). Oba telefona moraju biti na istoj Wi-Fi mreži, ili drugi na
hotspotu ovoga: prvo uključite hotspot u postavkama Androida.

1. **Na telefonu koji daje:** dodirnite **Pokreni**. Pojavljuje se QR kod, s veličinom paketa, a ispod adrese koje
   umjesto toga možete upisati u preglednik.
2. **Na telefonu bez Erevosa:** skenirajte kod njegovom kamerom. Njegov preglednik otvara stranicu, s telefona koji
   daje, s **Preuzmi Erevos**: preuzmite ga i otvorite datoteku, i Android ga instalira. Prvi put Android traži da
   dopustite instaliranje aplikacija iz tog preglednika. Stranica prikazuje SHA-256 paketa i njegova certifikata:
   moraju biti oni koje telefon koji daje prikazuje pod **Za usporedbu**.
3. **Na telefonu sa starijim Erevosom:** radije otvorite **Postavke** → **Općenito** → **Ažuriranja** → **S
   obližnjeg telefona** i fotografirajte kod. Erevos preuzima paket i otvara Androidov instalacijski program samo ako
   je njegov SHA-256 onaj iz koda, ako je to Erevos, potpisan istim certifikatom kao Erevos ondje, i noviji.

- **Koliko dugo:** telefon koji daje poslužuje ga dok se vidi njegov zaslon, najviše deset minuta, a ranije staje sa
  **Zaustavi**. Odgovara samo na nasumičnoj adresi koju nitko ne pogađa, samo telefonima na svojoj mreži, i ničim
  osim paketom i njegovom stranicom: nijedan razgovor, kontakt ni postavka ne ide s njim.
- **Što ne može provjeriti umjesto vas:** preglednik samo preuzima. Telefon s izmijenjenim Erevosom prikazao bi svoj
  certifikat, pa čim imate internet usporedite certifikat s onim na web stranici ili stranici izdanja Erevosa. Sam
  Erevos, u **Ažuriranja**, odbija paket potpisan drukčije.
- **Ne iz trgovine:** {=Erevos} instaliran u dijelovima, kako neke trgovine instaliraju, ne može se dati u cijelosti i to
  kaže. {=Erevos} iz F-Droida, potpisan istim ključem, daje se kao svaki drugi, ali to kaže na svom ekranu i na stranici:
  i na drugom telefonu ažurirat će ga onda samo F-Droid, a Erevos tamo koji nije iz F-Droida pita prije nego što ga
  instalira. F-Droidov Erevos ne prima ništa u **Ažuriranja**: ažurira ga F-Droid.
- Samo na Androidu. Svatko na istoj mreži tko vidi kod može također preuzeti Erevos; ondje nema ničeg drugog za uzeti.

**Zašto:** gdje je internet prekinut, ili nadziran, ili telefon uopće ne dolazi do web stranice, Erevos i dalje može ići
iz ruke u ruku, a telefon koji ga prima može provjeriti da je pravi.

## Ekrani za testiranje {#tests}

Tri ekrana pod **Postavke** → **Za testiranje** služe za testiranje veza, korak po korak.

- **Test radija (Android):** **Dozvole** traži od Androida ono što je radiju potrebno, **Pokreni** i **Zaustavi**
  uključuju i isključuju Bluetooth i Wi-Fi Aware, **Pošalji pozdrav** šalje običnu testnu poruku na Test radija
  telefona u blizini (razgovor je ne prikazuje), a **Zapisnik** pokazuje šta se desilo.
- **Test servera (Wi-Fi):** **Napravi red** pravi red na serveru i prikazuje dva identifikatora. **ID za slanje** dajte
  telefonu koji vam piše, a **ID za primanje** čuvajte u tajnosti. **Pošalji** i **Primi** ručno prenose poruke.

> I s jednim telefonom možete isprobati razgovor preko servera: vaši razgovori i vaši **Skriveni razgovori** imaju
> svaki vlastiti red na serveru i vlastite ključeve. Napravite oba reda na istom serveru, u jednom dodirnite **Podijeli
> moj link za kontakt** i kopirajte ga, zatim ga dodajte u drugom i pišite u oba smjera. Vlastiti link razgovora
> odbija se kao kontakt.

**Zapis za testiranje** bilježi, kad ga uključite, što Erevos radi i greške na koje nailazi, da se može naći kvar: nikad
ono što piše u poruci ili datoteci, ni imena, brojeve, adrese ili ključeve. Ostaje samo na ovom telefonu, šifriran u
prostoru u kojem ste ga uključili, 24 sata, i bilježi samo dok je taj prostor otvoren, ništa dok su otvoreni skriveni
razgovori; kad ga isključite, sve se briše. **Podijeli** ga šalje, kao tekst, u aplikaciju koju odaberete, na primjer u
razgovor s onim tko traži kvar. Bilježi i svaki put kad Erevos, u prvom planu, zastane pola sekunde ili duže, i nakon čega, da se nađe spor ekran. Kaže i što ga je zadržalo i koliko dugo: šifriranje, memorija telefona, čitanje i pisanje onoga što čuva, crtanje ekrana ili nešto drugo, a ništa od toga dok su skriveni razgovori otvoreni. I kada fotografija ili datoteka počne odlaziti ili dolaziti, i kako je završilo: mreža, otprilike veličina i koliko je trajalo, nikad ime ni čija je. I koliko su razgovori glatki: koliko je razgovoru trebalo da pokaže poruke, i za svako pomicanje prstom sličice u sekundi, najsporiju sličicu i koliko ih je bilo sporo, s brojem poruka u razgovoru, nikad koji razgovor. I koliko brzo sve ide: jednom u minuti, za ono što je u njoj radilo, koliko puta i koliko je trajalo (poslana poruka, njen put do ovog telefona, vijest da je vaša stigla, poslana ili preuzeta fotografija, odgovor servera, otvaranje razgovora), nikad za koga.

## Šta je danas zaštićeno {#privacy}

Erevos jasno kaže šta štiti, a šta još ne štiti.

| Šta | Danas | Dolazi |
| --- | --- | --- |
| **Nalog, broj telefona, e-mail** | Nije potrebno ništa od toga. Kontakti su parovi jednosmjernih redova na serveru. | |
| **Kontakti i njihova imena, ključevi, postavke servera, izgled** | Zapečaćeni na telefonu ključem svakog prostora. | |
| **Poruke preko servera** | Šifrirane s kraja na kraj: PQXDH s ML-KEM-768 na početku, zatim double ratchet. Server ih ne može čitati, a kad oba telefona dobiju poruku jedan od drugog, ne može ih ni razlikovati po razgovoru: svaka je još jednom zapečaćena za telefon kojem ide. Vidi koje su poruke koje neko čita, koje su riječ između telefona, a koje pozivi koji zvone, jer to svaka kaže. Još nisu nezavisno provjerene. | Nezavisna provjera. |
| **Poruke telefonu u blizini** | Šifrirane s kraja na kraj, isto kao preko servera. Onaj ko prisluškuje u blizini može saznati da su {=Erevos} telefoni blizu jedan drugog, te kada i koliko šalju; na istoj Wi-Fi mreži to može svako na njoj, a preko Wi-Fi Directa svako ko se pridruži vlastitoj Wi-Fi mreži telefona. Dok telefon vašeg kontakta nije poznat, drugi {=Erevos} telefoni povezani u blizini dobijaju vaše kratke poruke, zapečaćene. | |
| **Poruke koje prenose drugi telefoni** | Zapečaćene dvaput: s kraja na kraj za vaš kontakt, i za njegov server. Telefon koji prenosi poruku vidi na koji server ide, kada i koliko je velika; ne vidi od koga je ni za koga. Njegov server vidi na koji server ide, a taj server vidi server prenosioca, ali ne i njegov telefon. Čuvaju se zapečaćene na telefonu, najviše tri dana: one za druge u datoteci telefona, čija veličina otprilike pokazuje koliko ih ima; vaše vlastite u vašem prostoru, zapečaćene njegovim ključem. Skriveni razgovori se nikad ne prenose. | |
| **Poruke preko LoRa veze** | Šifrirane s kraja na kraj, isto kao preko servera. Svako s radiom, kilometrima daleko, može saznati da vaš radio šalje, kada i koliko, a njegov signal može se pratiti do mjesta gdje se nalazi. Erevos sprječava da vaš radio javlja svoje ime i lokaciju (uloga Client hidden, GPS isključen, bez fiksne pozicije) osim ako mu to ne dozvolite; i dalje odgovara radiju koji pita za njegovo ime. Svaki Erevos na mesh mreži dobija vaše LoRa poruke, zapečaćene. | Postavljanje imena radija iz Erevosa. |
[~] | **Poruke SMS-om, kad ništa drugo ne radi** | Šifrirano s kraja na kraj, isto kao preko servera, u skrivenim podatkovnim SMS-ovima. Isključeno dok ga ne uključite. Mobilni operater vidi koji je broj pisao kojem, kada i koliko SMS-ova; nikad šta je napisano. Svaki košta koliko jedan SMS. | |
| **Ko s kim razgovara** | Server vidi IP adrese, identifikatore redova, te kada i koliko. S drugim serverom vaš server nikad ne vidi vašu adresu. S mjesta posuđenog na serveru kontakta vidi je svaki server kojem šaljete. [Preko Tora](#tor), kad ga uključite, s **Poruke** nijedan server je ne vidi za ono što pišete, a sa **Sve** ni za slike i datoteke; s mostovima, tamo gdje je Tor blokiran, mreža vidi samo most. Snowflakeov posrednik i STUN serveri vide vašu adresu. | Tor na računaru. |
| **Veza sa serverom** | TLS, a unutar njega, kad je ključ servera poznat, kanal do tog ključa: server pri svakoj vezi dokazuje da ga ima, a token i svaki zahtjev idu šifrirani za njega, pa neko između s certifikatom za ime servera ne može da se predstavi kao server. Serveru koji je jednom dokazao svoj ključ nikad se više ne pristupa bez njega. Server stariji od ove aplikacije radi kao i prije, a **Kako ste sada povezani** to kaže. Prvi ključ dolazi od servera prvi put kad ga se pita, ili iz linka za kontakt: onaj ko je između upravo tog prvog puta mogao bi dati svoj. Sa serverom novim kao ova aplikacija i postkvantno je: nov ML-KEM ključ pri svakoj vezi. [Vlastiti ključ servera](#relay). Nije nezavisno provjereno. | Ključ našeg servera ugrađen u aplikaciju i u pozivnice. |
| **Tekstovi preko Nostra** | Šifrirani s kraja na kraj kao preko servera, zatim još jednom umotani za ključ koji je vaš kontakt dao samo tom razgovoru, potpisani ključem napravljenim samo za taj tekst. Nostr serveri vide kada i koliko je veliko, i da ključ koji ne imenuje nikoga dobija tekst; vaš telefon čita sve svoje ključeve na jednoj vezi, preko Tora kad je Tor uključen, pa server može saznati da se čitaju zajedno, a odakle samo kad je Tor isključen. Vaš server ih vidi samo kao rezervu, i zvono za skrivene razgovore. [Preko Nostra](#nostr). | |
[~] | **SMS** | Običan SMS čita telefonska kompanija, kao i svaki SMS. Na broj povezan s Erevos kontaktom umjesto toga ide preko Erevosa. Skrivena pozivnica je još jedan kratki SMS koji telefonska kompanija vidi. | |
| **Kontakti telefona** | U Androidovim vlastitim kontaktima, a Erevos ih ne zapečaćuje, kao i kod svake aplikacije za kontakte: vidi ih svaka aplikacija kojoj je dozvoljeno da ih čita, a nalog (Google) ih može sinhronizovati. Erevos ih nikud ne šalje. .vcf datoteka sačuvana od njih je izvan Erevosa, nezapečaćena.{~ Pozivi i SMS poruke kontakta čitaju se iz vlastitog zapisnika poziva i SMS poruka telefona samo da bi se prikazala njegova historija, i nigdje se ne čuvaju.} | |
| **Kontakti koji se čuvaju samo u Erevosu** | Zapečaćeni ključem prostora, ili ključem skrivenih razgovora za njihove, u jednoj datoteci za svaki prostor čija veličina otprilike pokazuje koliko ih ukupno ima, ali ne i čiji su; njihove fotografije svaka u vlastitoj datoteci. Nikad u Androidovim kontaktima. .vcf datoteka sačuvana od njih, i od onih iz skrivenih razgovora, je izvan Erevosa, nešifrirana. Pozivi{~ i SMS poruke} prema njima idu preko telefona i prikazuju se u njegovom zapisniku poziva{~ i SMS porukama}. | |
[~] | **Telefonski pozivi** | Obični telefonski pozivi: prenosi ih telefonska kompanija i može ih prisluškivati, kao i kod svake aplikacije za telefon. Android čuva historiju poziva, a Erevos je ne zapečaćuje, kao i za svaku aplikaciju za telefon; Erevos je čita, kao i favorite, da bi ih prikazao, iz nje briše samo pozive koje vi obrišete, i ne čuva nikakvu kopiju. SIM kartica izabrana za svaki broj zapečaćena je u prostoru; brzi odgovori i ono što je blokirano (samo prefiksi, identifikatori grupa i vremena, isto za svaki prostor) čuvaju se na telefonu, nezapečaćeni. | |
| **Uvezeni razgovori** | Zapečaćeni u prostoru u koji su uneseni, kao i njihove fotografije i datoteke, svaka u svojim dijelovima kao i datoteka razgovora. Veličina datoteke, i broj dijelova, otprilike govore koliko je uvezeno, ali ne i gdje. | Viberove fotografije i datoteke, i datoteke veće od 4 GB. |
| **Historija poruka** | Čuva se na telefonu, zapečaćena u svom prostoru, bez ograničenja, u stranicama iste veličine pomiješanim za sve prostore. Vidi se samo koliko sve zajedno zauzima, a ne kojem prostoru pripada. Brisanje na oba telefona i poruke koje nestaju oslanjaju se na {=Erevos} drugog telefona. | |
| **Poruke u blizini** | Otvaraju se samo u prostoru koji ima taj kontakt. Poruka za drugi prostor čeka u memoriji, najviše šest sati, dok se taj prostor ne otvori. Poruka za skrivene razgovore otvara se samo dok su otvoreni, ili primaju i zatvoreni, a prostor nikad ne sazna da je neki njihov kontakt u blizini. | |
| **Glasovne poruke** | Šifrirane s kraja na kraj preko servera ili u blizini, u dijelovima: server, ili onaj ko prisluškuje u blizini, može otprilike saznati koliko je svaka duga. Svaki zvuk zapečaćen je u vlastitoj datoteci; broj datoteka i njihove veličine otprilike pokazuju koliko ih se čuva, ali ne i u kojem prostoru. Otpečaćen u kešu samo dok se pušta. | Zvučne datoteke sve iste veličine. |
| **Fotografije i datoteke** | Šifrirane s kraja na kraj, preko pohrane datoteka servera, u dijelovima iste veličine: server vidi koliko ih je i kada, dakle otprilike koliko su velike. Vaš server vidi vašu adresu, kao i kod poruka; kontakt ih preuzima preko vlastitog servera. Fotografije gube lokaciju, telefon i vrijeme, osim ako su poslane kao datoteka; datoteka zadržava ono što govori u sebi. Zapečaćene na telefonu u svojim dijelovima, prikazane iz memorije. Sačuvane kopije su izvan Erevosa. Rezervne kopije ih sadrže, zapečaćene lozinkom kopije, u zasebnim datotekama. Sa **SPEED**, mogu ići direktno na telefon kontakta, koji tada vidi vašu adresu; nijedan server tada nema datoteku, osim kopije koja čeka na vašem za vaše povezane uređaje, ili na njihovom za njihove. | |
| **Na računaru** | Zapečaćeno kao na telefonu, u vlastitom folderu aplikacije. Njeno spremište ključeva zapečaćeno je privjeskom za ključeve sistema (na Windowsu ključem vašeg naloga); na Linux sistemu bez njega Erevos ne čuva ništa osim ako nije pokrenut sa \`--plain-secrets\`, a tada ga čuva onakvo kakvo jeste. | |
| **Rezervne kopije** | Zapečaćene vlastitom lozinkom, sadrže svaki prostor onako kako je zapečaćen na telefonu, s njegovim fotografijama, datotekama i glasovnim porukama u zasebnim datotekama pored kopije. Njihova imena kažu da je to Erevos rezervna kopija, a njihov broj i veličina otprilike pokazuju koliko se čuva. Automatske rezervne kopije čuvaju svoju lozinku na telefonu. Idu na server samo ako ga dodate: nasumični bajtovi pod nasumičnim imenima, zaokruženih veličina; server vidi vaš nalog i kada, i vašu adresu osim ako idu preko Tora. | |
| **Oznake ✓✓ i ✓✓✓** | Telefon kontakta saznaje, šifrirano, kada je vaš dobio i pročitao njegove poruke. U grupi koja nije javna, to saznaje i telefon onoga ko je poslao poruku. Server, ili onaj ko prisluškuje u blizini, vidi još jednu malu poruku. | Prekidač da se ne javlja kada čitate. |
| **Otisak prsta ili lice (Android)** | Isključeno dok se ne uključi. Otvara samo prostor prve lozinke: njegov ključ zapečaćen je u Android Keystoreu, upotrebljiv samo odmah nakon jake provjere otiska prsta ili lica, i odbacuje se kad se oni promijene. Neko ko vas drži može upotrijebiti vaš prst. | |
| **Obavijesti (Android)** | U pozadini: „Erevos – Ready for calls and messages“ (ne na zaključanom ekranu), „Incoming call“ ili „Incoming video call“ – „Open Erevos to answer“, i „New message“ ili koliko ih je stiglo; kad ga zaustavi Android ili lozinka, „Closed by Android“ ili „Locked“ – „Open it to receive calls and messages again“; podsjetnik, „Reminder“ ili koliko ih je; nova verzija, „Erevos X is out“, ili da je tu, „Erevos je ažuriran na X“. Nikad od koga ni šta. Na zaključanom telefonu obavijest o porukama kaže samo „Erevos“. Skriveni razgovori kojima je to dozvoljeno prikazuju istu obavijest, brojanu s ostalima: onaj ko je vidi i ne nađe ništa novo mogao bi pretpostaviti da ih ima još. Kao aplikacija za telefon, obavijest o telefonskom pozivu navodi ko zove, i preko zaključanog ekrana, kao kod svake aplikacije za telefon, ali nikad imenom koje znaju samo skriveni razgovori: poziv od jednog od njihovih kontakata prikazuje broj. | |
| **Widget{~ i Telefon} (Android)** | Widget, kad se doda, prikazuje koliko ima {~propuštenih poziva, nepročitanih SMS poruka i |}novih poruka, nikad od koga ni šta.{~ Telefon se otvara bez lozinke samo ako to dozvolite: tada svako ko drži otključan telefon vidi pozive i favorite koje Android čuva, samo s imenima iz kontakata telefona.} | |
| **Pozivi** | Šifrirani s kraja na kraj (DTLS-SRTP, čiji se ključ šalje u šifriranom razgovoru). Između dva dovoljno nova {=Erevos}a, njegovi kadrovi se šifriraju još jednom ključem dogovorenim u razgovoru: postkvantno. Sa **ANONYMOUS**, preko servera za pozive: telefon vašeg kontakta ne vidi vašu IP adresu; server na kojem on radi vidi adresu oba telefona, kada i koliko dugo, i koliko prolazi. Sa **SPEED**, direktno s telefona na telefon gdje može, inače preko servera za pozive: telefon vašeg kontakta vidi vašu adresu u oba slučaja, a vide je i pomoćni serveri. Na istoj Wi-Fi mreži svaki telefon vidi adresu drugog. Sa **INVISIBLE** nema poziva. Serveri vide kada poziv počinje zvoniti. | Zvonjenje u web-aplikaciji dok je zatvorena. Pozivi preko Bluetootha (walkie-talkie tamo radi). |
| **Grupni razgovori** | Šifrirani s kraja na kraj pomoću MLS-a (RFC 9420); uklonjeni članovi nakon toga ništa ne čitaju. Kopija svakog člana zapečaćena je zasebno, pa serveri ne mogu saznati ko je u grupi; svaki server ipak vidi da poruka stiže u red. Članovi vide ključeve i adrese servera jedni drugih. Fotografije, datoteke i glasovne poruke idu preko pohrane datoteka servera pošiljaoca, kao i kontaktu, i ostaju tamo 14 dana. Nije nezavisno provjereno. | |
| **Grupni pozivi** | Glasovni i video, šifrirani s kraja na kraj između svaka dva telefona u pozivu (DTLS-SRTP, čiji se ključevi šalju u šifriranju grupe). U postkvantnoj grupi, između dovoljno novih {=Erevos}a, takođe postkvantni. Preko servera za pozive nijedan telefon ne vidi IP adresu drugog; server na kojem on radi vidi adresu svakog telefona, kada i koliko dugo, i koliko prolazi. Svaki član, u pozivu ili ne, saznaje ko je u njemu. Serveri vide kada poziv počinje. | Video s više od četiri osobe, preko servera; više od osam osoba. |
| **Javne grupe** | Kao grupni razgovori, a svako ko ima link može zatražiti ulazak i čitati od trenutka kad ga puste. Zahtjevi stižu na server vlasnika zapečaćeni za telefon vlasnika: server vidi koliko ih je i kada, ali ne i od koga. Članovi vide izabrana imena jedni drugih, ključeve napravljene samo za tu grupu, adrese servera i identifikatore pošiljaoca redova. Nije nezavisno provjereno. | |
| **Pregledi linkova** | Isključeni dok se ne uključe. Tada, dok šaljete link, vaš telefon preuzima njegovu stranicu direktno sa sajta, koji vidi vašu IP adresu i vrijeme, ali ne i za koga je poruka. Pregled ide unutar šifrirane poruke; telefon koji je primi ništa ne preuzima. S uključenim **Preko Tora** stranica se preuzima samo preko Tora i sajt ne vidi vašu IP adresu. Nijedan dok prostor šalje sve preko Tora, osim ako je **Preko Tora** uključeno; u skrivenim razgovorima samo s vlastitim prekidačem njihovog mjesta. | |

## Transparentnost {#transparency}

Šta čuva server iza Erevosa (lphl.nekten.eu) i šta je od njega traženo. Ova stranica izlazi unutar svakog izdanja,
pa je potpisana s izdanjem, kao i aplikacija.

**Zahtjevi vlasti.** Zaključno s ovim izdanjem: nijedan. Nijedna vlast, sud ni kompanija nije tražila podatke o
bilo kome ko koristi {=Erevos}, i od nikoga nije traženo da prešuti takav zahtjev. Ako ovaj pasus ikad nestane, ili
više ne kaže „nijedan“, shvatite to kao znak. **Zašto:** zahtjev koji dolazi s naredbom da se prešuti ne može se
reći, ali rečenica koja se prestane pisati može se primijetiti. To radi samo dok se obnavlja: svako izdanje to
ponovo kaže.

Šta server čuva, i koliko dugo:

| Šta | Koliko dugo |
| --- | --- |
| **Poruke koje čekaju**, šifrirane s kraja na kraj | Dok se ne preuzmu, najviše 14 dana. |
| **Fotografije i datoteke**, šifrirane, u dijelovima | Kao i poruke: dok se ne preuzmu, najviše 14 dana. |
| **Poruke poslane za kasnije**, šifrirane | Dok ne dođe njihovo vrijeme. |
| **Redovi**, nasumični identifikatori bez imena | Dok ih njihov telefon ne koristi 180 dana. |
| **Pristupni redovi**: za svaki telefon, SHA-256 njegovog tokena i ime: nasumična slova i cifre za onaj pozvan od Erevosa 6.0.0 (prije toga ono koje je upisao onaj ko je pozvao), ili LPHL korisničko ime za one koji su se prijavili preko LPHL-a | Dok se red ne ukloni. |
| **Push adrese web-aplikacije**, za obavijesti dok je web-aplikacija zatvorena | Dok se ne isključe u web-aplikaciji. |

Šta ne čuva:

- **Nema popisa veza.** Server ne piše nikakav zapisnik o tome ko se povezao ni kada, a web server ispred njega i
  web-aplikacije ne vodi zapisnik pristupa od 24. oktobra 2026. Greške se zapisuju, a greška može navesti adresu.
- **Nema kontakata, imena ni brojeva telefona.** Nema ih šta čuvati.

Šta i dalje vidi dok radi: IP adrese koje se povezuju, kada poruke stižu i odlaze, i koliko su velike, kao što kaže
[Šta je danas zaštićeno](#privacy). Tokom poziva preko servera za pozive, IP adrese telefona u njemu.

**Kopije.** Folder servera kopira se svaki dan, s porukama na čekanju i dalje šifriranim s kraja na kraj. Kopije sadrže
ono što navodi tabela iznad, onoliko dugo koliko se čuvaju.

**Drugi koji nešto vide:** hosting kompanija (netcup), koja vodi mašinu i njenu mrežu, i Hetzner, koji drži
drugu mašinu LPHL-a, gdje se dnevne kopije čuvaju šifrovane; LPHL-ova prijava (Authentik),
koja vidi svaku prijavu preko LPHL-a; a za web-aplikaciju s obavijestima dok je zatvorena, push usluga preglednika
(Apple, Google ili Mozilla), koja vidi da je obavijest stigla, nikad šta.

**Svako obećanje i njegova provjera:** stranica [Šta Erevos obećava](https://github.com/azzinder/Erevos/blob/main/docs/promises.md) (na engleskom) navodi šta Erevos obećava o tvojim porukama, s
kodom koji drži svako obećanje i provjerom koja padne ako se ono prestane držati. To nije revizija.

## Licenca {#licence}

**Erevos, by azzinder.** Copyright © 2026 azzinder.

Erevos je slobodan softver, pod licencom GNU Affero General Public License, verzija 3 ili bilo koja novija verzija
(AGPL-3.0-or-later): svako ga smije koristiti, proučavati, dijeliti i mijenjati. Ko god dijeli Erevos, izmijenjen ili
ne, ili za druge preko mreže pokreće izmijenjen Erevos, mora poštovati tu licencu i podijeliti izvorni kod svoje verzije
s onima koji je dobiju.

### Dodatni uslovi

Prema odjeljku 7 licence, ovi uslovi vrijede i za Erevos:

- **Ime autora.** Kopije i izmijenjene verzije zadržavaju napomenu „Erevos, by azzinder“ u dijelu O Erevosu u
  aplikaciji, [Šta je Erevos](#about).
- **Izmijenjena verzija to kaže.** Jasno kaže da je izmijenjena i ne predstavlja se kao izvorni Erevos.
- **Ime i logo.** Licenca ne daje pravo na ime „Erevos“ ni na njegov logo: izmijenjena verzija koja se daje drugima
  dobija drugo ime.

### Bez garancije

Erevos se daje u nadi da će biti koristan, ali **bez ikakve garancije**: čak ni da se može prodati ili da odgovara
određenoj svrsi. Licenca kaže više.

### Ko ga je napravio

Erevos nastaje **ljudski vođenim agentskim inženjerstvom (human-directed agentic engineering)**: osoba koja ga održava
određuje zamisao, ograničenja, šta svaka promjena mora da uradi i kada je gotova; alati umjetne inteligencije pišu,
pokreću provjere i ispravljaju.

Erevos osmišljava, vodi i održava azzinder: bira njegove funkcije i način na koji rade, sigurnosni model i strukturu,
testira ga na stvarnim uređajima i odlučuje šta ulazi u svako izdanje. Alati umjetne inteligencije korišteni su opširno
za pisanje koda i tekstova, uvijek prema uputama i zamisli osobe koja ga održava.

Dijelovi koje su napravili drugi zadržavaju svoje autore i licence, pogledajte
[Napravljeno uz otvoreni kod drugih](#about). Potpuni tekstovi dolaze s izvornim kodom Erevosa: \`AUTHORS.md\`,
\`CREDITS.md\` i folder \`LICENSES\`. Svaka kopija Erevosa nosi i datoteku \`NOTICES.txt\`, s licencom Erevosa, \`AUTHORS.md\` i svakim paketom od kojeg je Erevos napravljen, svaki s tekstom svoje licence: unutar Android aplikacije, u folderu aplikacija za računalo i Sailfish, i u web aplikaciji na \`/NOTICES.txt\`. Sama licenca je na [gnu.org](https://www.gnu.org/licenses/agpl-3.0.html).

**Zašto:** slobodna licenca štiti vas samo ako je možete pročitati. Ona kaže šta smijete raditi s Erevosom i šta vam
duguje svako ko ga mijenja.

Ovaj dio se otvara i iz **Postavke** → **Općenito** → **Licenca**.

## Šta dolazi {#coming}

Šifriranje s kraja na kraj je tu, preko servera i preko veze u blizini, i većina onoga što slijedi gradi se na njemu.

- **Više načina da ostanete u kontaktu:** Tor mostovi za mjesta gdje je Tor blokiran su tu, pogledajte [Preko
  Tora](#tor). Sljedeće: Tor na računaru.
  - **LoRa radiji (Meshtastic):** tu su, pogledajte [Preko LoRa radija](#lora). Sljedeće: postavljanje imena radija
    iz Erevosa.
  - [~] **SMS:** Erevos kao SMS aplikacija je tu, s MMS fotografijama, grupnim MMS-om i dvije SIM kartice, pogledajte
    [SMS](#sms).
  - [~] **Telefon:** Erevos kao aplikacija za telefon je tu, s vlastitim ekranom za pozive, pogledajte [Telefon](#phone).
  - **E-mail, QR kodovi, USB, NFC:** za kad ništa drugo ne prolazi.
- **Pozivi:** glasovni i video pozivi su tu, a na Androidu zvone u pozadini, pogledajte [Razgovor preko
  servera](#relay), a tu je i walkie-talkie koji radi čak i preko Bluetootha.
- **Grupe:** grupni razgovori, s fotografijama, datotekama i glasovnim porukama, te grupni glasovni i video pozivi su
  tu, pogledajte [Grupni razgovori](#groups). Sljedeće: video s više od četiri osobe, preko servera na koji poziv sam
  prelazi, i dalje šifriran s kraja na kraj.
- **Donošenje vaših razgovora:** Telegram i WhatsApp već dolaze, sa svojim fotografijama i datotekama, a Viber sa
  svojim riječima, pogledajte [Uvezeni razgovori](#import). Sljedeće: Viberove fotografije i datoteke.
- **Više sistema:** javne grupe i grupni pozivi i na povezanim uređajima; nalog, njegovi pozivi i njegove grupe već su
  na računaru, pogledajte [Povezani uređaji](#devices). Linux, macOS i Windows su tu, pogledajte [Na
  računaru](#desktop), iPhone iz preglednika, pogledajte [Na iPhoneu](#iphone), i Sailfish OS, pogledajte [Na
  Sailfish OS-u](#sailfish); a tu su i rezervne kopije, pogledajte [Rezervne kopije](#backup).

## Pitanja {#faq}

### Ne sjećam se lozinke.

Ne postoji način da se vrati. Erevos ne čuva ništa što bi moglo otvoriti vaše podatke bez nje. Samo ako je uključeno
otključavanje [otiskom prsta ili licem](#lock), još uvijek otvara prvi prostor: tamo postavite novu lozinku pomoću
**Promijeni lozinku**.

### Kontakt koji je u blizini nikad ne prikazuje „U blizini“.

- Pišite mu: telefoni saznaju koji je koji iz prve poruke koja
  stigne u blizini. Pronalaze se samo kontakti, pa prvo dodajte jedno drugo.
- Držite prostor otvoren na oba telefona: Erevos na ekranu, ili u pozadini s **U pozadini** postavljenim na **Primaj
  i zvoni**.
- Provjerite je li Bluetooth uključen (a na Androidu 12 i starijem i lokacija), i smije li Erevos pronalaziti uređaje
  u blizini (postavke Androida → Aplikacije → Erevos → Dozvole).
- Približite telefone. Ako jedan od njih nema Wi-Fi Aware, sreću se preko Bluetootha, koji se sporije pokreće.
- Ili povežite oba na jednu Wi-Fi mrežu, ili na hotspot jednog telefona, s uključenim **Pronađi Erevos na istoj Wi-Fi
  mreži**. Neke javne Wi-Fi mreže drže uređaje na sebi razdvojenima: tamo to ne može raditi. Bez zajedničke Wi-Fi
  mreže, **Napravi Wi-Fi mrežu s telefonima u blizini** im omogućava da je naprave (Android 10 i noviji); dajte tome
  do minut-dva.

### Preko LoRa veze ništa ne stiže.

- Oba radija trebaju istu regiju i isti prvi kanal (njegovo ime i ključ) u aplikaciji Meshtastic, i moraju biti u
  dometu jedan drugog, ili radija između njih.
- **LoRa radio**, pod **Postavke** → **Server i mreže**, mora reći **Povezano**. Ako ne kaže, zatvorite aplikaciju
  Meshtastic: radio se povezuje s jednom po jednom aplikacijom.
- Idu samo tekstovi, i to samo kad server nije dostupan i nijedan telefon nije u blizini.
- U EU radio smije slati samo ograničeno svakog sata: nakon mnogo poruka, čeka.

### Kod kontakta nije dodan.

Kontaktu na drugom serveru potreban je link s ključem tog servera, koji imaju linkovi iz ažurnog Erevosa: linija ispod
razgovora navodi taj server. Kod iz starijeg Erevosa nema ključeve i odbija se: zatražite novi.

### Može li server čitati moje poruke?

Ne. Poruke preko servera šifrirane su s kraja na kraj, a ključeve imaju samo dva telefona. Server ipak vidi koji se
redovi koriste, te kada i koliko stiže ([Vlastiti server](#own-relay)). Uporedite sigurnosni broj, kao u [Razgovor
preko servera](#relay), da biste bili sigurni da niko nije između. Još ništa nisu provjerili nezavisni stručnjaci.

### Zašto Erevos ne traži moj broj telefona?

Zato što mu ne treba. Svaki kontakt je par jednosmjernih redova na serveru, pa nijedan server ne čuva popis ko koga
poznaje.

### Radi li na iPhoneu ili računaru?

Na računaru, da: Linux, macOS i Windows, pogledajte [Na računaru](#desktop).
Na iPhoneu, da, iz preglednika, kao web-aplikacija, pogledajte [Na iPhoneu](#iphone).
`;
