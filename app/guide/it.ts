// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/** The user guide in Italian. Its format: lib/guide.ts. The same sections, in the same order and shape, as the English one. */
export const guide = `
## Che cos’è Erevos {#about}

{~Erevos è una cassaforte privata e un modo privato di parlare, in un’unica app.|Erevos Lite è il modo privato di parlare di Erevos, e nient’altro.} Ciò che dici{~ e ciò che custodisci} resta
cifrato sul tuo dispositivo, e nessuno ha bisogno del tuo numero di telefono, della tua email o di un account per trovarti.

- **Parla:** messaggi, chiamate vocali e video e gruppi, cifrati end-to-end. Tramite un server, tramite Nostr o senza
  alcuna rete internet, attraverso telefoni vicini o una radio LoRa. Scegli quanto sei visibile: SPEED, ANONYMOUS o
  INVISIBLE, in cima alle **Impostazioni**.
- **Custodisci:** {~la Raccolta tiene foto, video, musica e file, ognuno cifrato con la sua chiave, e la fotocamera di
  Erevos ci mette direttamente ciò che scatta, mai nella galleria del telefono. Le sue **Tessere** tengono carte fedeltà con il loro codice a barre, i due lati di un documento d’identità, carte d’imbarco e biglietti. }Una seconda password apre uno spazio
  nascosto, le chat nascoste aspettano dietro un PIN e un pulsante antipanico cancella tutto in un colpo.
- **Decidi:** un backup cifrato di tutto, in una cartella, sul tuo server o su Nextcloud. Il server di LPHL, uno tuo o
  nessuno: scegli tu, e puoi cambiare quando vuoi. {~Anche il tuo server Immich può comparire nella Raccolta.}
- **Aspetto:** gli stili LPHL: Classic, Modernist e Nocturne, dodici palette e il vetro come su lphl.nekten.eu.

{-**Erevos+** è la stessa app con di più: chat con persone su Telegram, Messenger, Signal, Session, Matrix, XMPP e
Nostr, su Android 8.0 o successivo. Ci passi, o torni indietro, in **Aggiornamenti**: vedi
[Erevos, Erevos+ o Erevos Lite, e beta](#update-channel).}

> I messaggi sono **crittografati end-to-end**, sia tramite un server sia da vicino, ma niente è stato ancora verificato
> da esperti indipendenti. [Che cosa è protetto oggi](#privacy) dice esattamente che cosa lo è e che cosa no.

Questa guida si apre da **Guida** nel menu della schermata principale (i tre puntini in alto). La ricerca in cima trova
qualsiasi parola al suo interno. La guida è in tutte le lingue dell’app, e appare in quella che hai scelto,
vedi [Lingua](#start).

### Chi lo fa, e perché

- **Chi:** Erevos, by azzinder: la stessa persona che ha fatto [Fasouli](https://github.com/azzinder/lphl-chrima-releases/releases/latest), un’app privata per le tue finanze.
- **Dove:** non importa. Quello che conta è che il server e l’app per il browser sono di chi lo fa
  (lphl.nekten.eu).
- **Per chi:** per chiunque voglia parlare con le sue persone senza dare un numero di telefono, un’email o un
  account: amici, famiglie, gruppi, e chi vive dove internet viene tagliato o sorvegliato. E per chi, pur non avendo
  niente da nascondere, vuole tenere privato il proprio spazio personale, al riparo da occhi indiscreti.
- **Perché:** perché le app più note chiedono un numero di telefono, sanno chi parla con chi, e smettono di funzionare
  quando internet cade. Perché i «termini d’uso» di alcune non ci tutelano, e abbiamo dubbi su come proteggono la
  nostra privacy. Perché ad altre mancano funzioni di cui abbiamo bisogno. Erevos non chiede nulla, e trova una strada
  attraverso qualunque cosa ci sia: internet, il Wi-Fi, il Bluetooth, un telefono vicino.
- **Chi paga:** nessuno: niente pubblicità, niente investitori, nessuna raccolta di dati. Chi vuole può aiutare con i
  costi di gestione, come il server: **Impostazioni** → **Generali** → **Sostieni Erevos** ha i modi per farlo,
  Liberapay, PayPal, Monero e Bitcoin. Donare o no non cambia nulla nell’app.
  **Perché:** ogni modo si apre fuori da Erevos, nel browser o in un wallet, solo quando lo tocchi, quindi Erevos stesso
  non invia nulla e non sa mai chi ha donato. PayPal sa chi dona; Monero non mostra né chi ha donato né quanto; Bitcoin
  non mostra nomi, ma quello che l’indirizzo ha ricevuto è pubblico.
- **Contatto:** **Impostazioni** → **Generali** → **Contatto** aggiunge l’autore come contatto, e gli scrivi nello
  stesso Erevos, con crittografia end-to-end, senza numero di telefono né email.

### Fatto con l’open source degli altri

Erevos stesso è software libero, con licenza AGPL-3.0-or-later, vedi [Licenza](#licence), ed è costruito sul lavoro
open source di altri. Queste sono le parti principali, ognuna con i suoi autori e la sua licenza:

- **Element Call** (Element; AGPL-3.0): le chiamate Matrix.
- **Arti, lyrebird, Snowflake e WebTunnel** (The Tor Project; Arti MIT o Apache-2.0, lyrebird BSD-2-Clause, Snowflake
  BSD-3-Clause, WebTunnel MIT): Tor dentro l’app, e i bridge Tor su Android.
- **vodozemac** (Matrix.org Foundation; Apache-2.0): la cifratura di Matrix.
- **OpenMLS** (OpenMLS Authors; MIT): i gruppi cifrati.
- **Le librerie RustCrypto e dalek-cryptography** (i loro sviluppatori; MIT o Apache-2.0 per RustCrypto, BSD-3-Clause per
  dalek-cryptography): la cifratura stessa.
- **React Native, Expo e react-native-webrtc** (Meta, 650 Industries e la comunità React Native WebRTC; MIT): l’app e le
  sue chiamate.
- **Electron** (Electron contributors; MIT): l’app per computer.
- **I caratteri Inter** (Rasmus Andersson e gli Inter Project Authors; SIL Open Font License 1.1): i caratteri
  dell’app.

L’elenco completo, ogni pacchetto con la sua licenza, è nel file \`CREDITS.md\` che arriva con il codice sorgente di
{=Erevos}.

**Perché:** perché chi li ha fatti ha dato il proprio lavoro liberamente e ha chiesto di essere nominato, e perché devi
poter vedere di che cosa è fatto Erevos.

Questa parte si apre anche da **Impostazioni** → **Generali** → **Informazioni su Erevos**.

## Per iniziare {#start}

Erevos si scarica dalla sua pagina delle versioni, un file per ogni sistema: vedi [Aggiornamenti](#updates) per dove, e
per come aggiornarlo. Funziona su Android, su computer (Linux, macOS e Windows), su Sailfish OS e, dal browser, su
iPhone. Se sei nuovo, aprilo e basta: al primo avvio, come qui sotto, Erevos prende da solo un posto per i tuoi messaggi
sul server di LPHL, senza numero di telefono, e-mail o account. Un invito da qualcuno che lo usa, un codice QR o un
link, ti porta dentro subito, con quella persona già tra i tuoi contatti (vedi Invitare qualcuno di nuovo, in [Chat
tramite un server](#relay)).

La primissima volta che si avvia, Erevos si configura in pochi brevi passi, con un punto per ciascuno, tutti prima che
si apra il suo primo spazio: **Benvenuto in Erevos**, con ciò che non dai (né numero di telefono, né e-mail, né nome
utente, né account: aggiungi persone con un codice QR o un link) e un nome per i tuoi contatti se lo vuoi, con la lingua
in alto; poi **Scegli un tema**: **Sistema**, **Chiaro** o **Scuro**, con lo schermo che cambia appena tocchi, e sotto i look pronti di [Aspetto](#appearance), o quello di Erevos{~; poi **Cosa userai?**, i moduli (vedi [Moduli](#modules)): ciò che disattivi non funziona affatto. Le chat di
Erevos, il Telefono, gli SMS e la Raccolta sono attivi all’inizio}{+, le altre reti, sotto **Altre reti**, disattivate}.
Poi:

1. **Quanto sei visibile?**: le tre scelte di [Quanto sei visibile?](#direct), con SPEED già scelta. A passi finiti,
   Erevos prende da solo un posto per i tuoi messaggi sul server di LPHL, senza invito e senza account (vedi **Un posto
   aperto** in [Chat tramite un server](#relay)), a meno che l’invito con cui Erevos è stato aperto non porti un server
   suo. **Altro server (per utenti esperti)**, sotto le scelte, sceglie invece gli altri modi per entrare, un account su
   un server o un server tuo, la cui pagina si apre a passi finiti; **Usa il server di LPHL** torna a quello di LPHL.
2. **Non perdere niente**: ogni autorizzazione che Erevos chiede, in cinque gruppi secondo ciò a cui servono (Notifiche,
   Chiamate, Messaggi, In background, Promemoria), con quante sono consentite. **Consenti tutto** pone prima le domande
   che Android pone in Erevos stesso{~, poi per Erevos come app Telefono e come app SMS}, poi apre una dopo l’altra ogni
   schermata delle impostazioni di Android, quando torni da quella prima; **Continua senza** le lascia a
   **Impostazioni** → **Generali** → **Autorizzazioni**. In un browser il passo ha ciò che chiede il browser, tranne le
   notifiche a web app chiusa, che passano dal server: le offre la schermata principale a passi finiti. L’app per
   computer non ha questo passo.
3. **Tienilo al sicuro**: una password per Erevos, digitata due volte, con un indicatore e quattro consigli per averne
   una più forte, l’impronta o il volto, e dove vanno i backup automatici: **Su questo dispositivo**, in una cartella
   che scegli, **WebDAV** (Nextcloud, ownCloud e altri) o, su Android, **Google Drive**, che prima dice che cosa Google
   sa allora, ciascuno impostato nella schermata Backup che apre **Fatto** (vedi [Backup](#backup)).

La freccia indietro, accanto al pulsante principale in ogni passo dopo il primo, e il tasto indietro di Android tornano
di un passo, con tutto come l’hai lasciato, e niente ne viene usato prima di **Fatto**, tranne le autorizzazioni{~, con
Erevos come app Telefono e come app SMS}, che Android mantiene dal momento in cui le concedi. Allora il primo spazio si
apre già visibile quanto hai scelto, bloccato con la tua password se ne hai scritta una, che non chiede di nuovo, e con
l’impronta o il volto attivi se l’hai scelto. La schermata principale dice **Pronto**, con il tuo nome, e offre **È
accanto a me** e **È lontano** per il tuo primo contatto, con ciò che un posto gratuito sul server di LPHL può fare ogni
giorno e una riga per un’autorizzazione ancora mancante. Fino a **Fatto**, Erevos riparte dal passo in cui l’hai
lasciato, con ciò che hai scelto, tranne la password, che non viene mai conservata: la scrivi di nuovo. Aperto con un
invito, Erevos lo mostra a passi finiti.

- **Il nome:** non è un nome utente: nessuno lo cerca, e non deve essere unico. Va, cifrato, solo a chi aggiungi, e **Il
  mio nome** sotto Impostazioni → Privacy e sicurezza lo cambia.
- **Passare da un altro telefono:** su Android, **Portalo qui**, accanto a **Ho già {=Erevos} su un altro telefono** nella
  prima schermata, salta il nome{~ e i moduli}, che il backup porta. Lo spazio si apre, **Apri Backup** lo ripristina
  (vedi [Passare a un nuovo telefono](#new-phone)), e i passi proseguono senza **Quanto sei visibile?**, che il backup
  porta anch’esso: le autorizzazioni, poi l’impronta e dove vanno i backup automatici, che restano con ogni telefono; un
  blocco con password portato dal backup risulta attivo. **Non ho ancora un backup** dice come farne uno, e **Inizia
  senza backup** comincia come qualcuno di nuovo.
- [~] **Su un computer o in un browser:** **Ho già Erevos sul mio telefono** salta i passi e apre **Dispositivi collegati**.

La schermata principale è l’elenco delle tue chat, con in cima quella che si è mossa per ultima. Ognuna mostra
l’immagine del contatto, l’ultimo messaggio con i suoi segni, quando è arrivato, e quanti dei suoi messaggi non hai
letto. Un orologio accanto significa che i suoi messaggi scompaiono. **Cerca nelle chat** trova una chat dal nome o
dall’ultimo messaggio e, sotto le chat, i messaggi che contengono quello che scrivi, in tutte le chat dello spazio:
toccane uno per aprire la sua chat in quel punto. In una chat, i suoi dettagli hanno **Cerca in questa chat**: ▲ e ▼
vanno a quello che ha trovato prima e dopo. Entrambe cercano solo su questo telefono: in quello che conserva sigillato{~,
e **Cerca in questa chat** anche negli SMS che mostra la chat di un contatto}; nelle chat nascoste si cerca solo dal loro
interno. Una chat lunga si apre ai suoi ultimi messaggi e disegna solo quelli vicini allo schermo, così scorre leggera per quanto sia lunga: quelli precedenti, tra cui quelli importati da Telegram
o WhatsApp, sono lì man mano che scorri verso l’alto;
andare a uno precedente (dalla ricerca, da un messaggio importante o da quello a cui risponde un messaggio)
ti porta direttamente lì.
Ogni chat si apre sul suo ultimo messaggio, con la barra dei messaggi sotto: le chat con i contatti{~, i gruppi e le
conversazioni SMS| e i gruppi}{+, come le chat Matrix, XMPP e Nostr}. Se scorri un po’ verso l’alto, in basso a destra compaiono frecce
rotonde, in ognuna: quella in alto va all’inizio della chat, quella in basso torna alla fine. In mezzo, se all’apertura
c’erano messaggi nuovi, una doppia spunta va al primo di essi, dove avevi lasciato, finché quel messaggio non si vede.
Dall’inizio, i messaggi successivi arrivano da soli mentre scorri verso il basso; scrivere un messaggio, o la
freccia in basso, riporta alla fine.

**Perché:** una chat lunga si apre ai suoi ultimi messaggi così si apre subito: disegnarla tutta in una volta sarebbe
lento, soprattutto sui telefoni più vecchi. Le chat nascoste restano fuori dalla ricerca della schermata principale
così che la schermata principale appaia uguale che uno spazio ne abbia o no: i loro messaggi si possono leggere solo
mentre il loro PIN le tiene aperte.

**In alto e in basso:** la schermata principale ti saluta secondo l’ora, e due schede dicono cosa aspetta: **Non
letti**, quanti messaggi in quante chat (toccala per vedere solo quelle, e di nuovo per tutte), e il prossimo
**Promemoria** (toccalo per aprire la Chat con me stesso, o, se non ce n’è, per scriverne uno). Sotto, in Tutti, le chat
fissate sono una fila di volti, prima **Io** (Chat con me stesso); tieni premuto un volto per le stesse scelte di una
riga. Un volto con qualcosa di nuovo ha l’anello del colore d’accento e nell’angolo quanti. In fondo, una barra porta a **Messaggi**{~, **Chiamate**}, **Contatti**{~, **Raccolta**} e **Dispositivi**; le
Impostazioni restano nel menu in alto. **Impostazioni** → **Aspetto** → **Stile e colori** → **Movimento** spegne gli
**Effetti di movimento**, che restano comunque fermi finché il telefono chiede meno movimento.
Scorri la riga di una chat a sinistra per **Silenzia** e **Archivia**. Con gli effetti di movimento le schede e le righe
salgono una dopo l’altra, le schermate entrano da destra e lo sfondo si ammorbidisce mentre la lista scorre sopra. In una chat gli ultimi messaggi
salgono, quello che invii arriva dalla barra, i puntini di «sta scrivendo…» saltellano, le barre di un messaggio vocale
si muovono mentre suona, una luce lenta gira intorno al microfono e i pannelli salgono dal basso.
{~Su un computer, o in una finestra del browser larga almeno 1000 punti, la barra sta a sinistra con **Impostazioni** in
fondo, e la chat di un contatto si apre accanto alla lista invece che sopra; da 1280 punti di larghezza, i **Dettagli** del contatto
stanno accanto alla chat. Trascina il bordo tra la lista e la chat, o tra la chat e i dettagli, per allargarne o restringerne uno; il computer lo tiene, e un doppio clic sul bordo lo rimette. Il pulsante in cima alla barra la lascia con le sole icone, poi la nasconde tranne un bordo sottile, poi la mostra di nuovo intera. Il pulsante in cima ai dettagli nasconde anche loro tranne un bordo sottile, il cui pulsante li riporta; anche toccare il nome li riporta.}{~ Lì si apre ogni chat, anche gruppi, e SMS}{+, e le chat Matrix, XMPP e Nostr}{~; la sua freccia indietro la chiude.}

**L’aspetto:** il saluto è grande e sfuma nel colore d’accento; se hai dato il tuo nome, ti saluta per nome. Sotto, due riquadri affiancati: **Non letti** con un piccolo anello luminoso e **Vie**, un punto per ogni via verso l’esterno, acceso finché funziona (toccalo per le Vie). Finché condividi dove sei, una pillola scura in cima lo dice; toccala per vedere con chi. Con il vetro, le schede sono vetro profondo, con i bordi illuminati dall’alto a sinistra; i tuoi messaggi brillano nell’accento e quelli degli altri sono di vetro. La foto di un contatto nei suoi dettagli e in una chiamata ha un alone di luce, che respira piano durante la chiamata finché gli **Effetti di movimento** sono attivi. Su un telefono con Android 12 o successivo il vetro è vetro vero: ciò che sta dietro la barra in basso, la barra del messaggio, la barra in alto di una chat, le schede della schermata principale e un foglio si sfoca, come in un browser.

**Righe, messaggi e +:** una chat con messaggi non letti brilla piano nella lista, con l’ultimo messaggio in grassetto. Con gli **Effetti di movimento** attivi, una che archivi con uno scorrimento svanisce, e un messaggio che tieni premuto si solleva dalla chat: la chat dietro si scurisce (e si sfoca in un browser), le reazioni arrivano sopra e quello che puoi fare sotto, su vetro. Anche il pannello sotto **+** è di vetro, e mentre una foto o un file si prepara, la riga sopra la barra conta quanto è crittografato. **+** gira la barra del messaggio come una carta, attorno alla sua linea mediana orizzontale, sfumando mentre gira: l’altra faccia ha **✕** e, con il campo vuoto, il campo stesso e sopra riquadri colorati, quattro per riga, ognuno con il suo nome: **Invia più tardi**, la fotocamera, una foto (o un video), un file, **Messaggio effimero**, il luogo, uno sticker e un promemoria, che entrano uno dopo l’altro. **✕** la rigira; un tocco sul campo, o accanto ai riquadri, porta subito la tastiera. Il resto aspetta dietro **Altro** sotto i riquadri: apre sotto la barra il pannello con ciò che la barra non ha, e **Meno** lo chiude. Con qualcosa di scritto, **+** apre tutto il pannello. Anche le tessere del pannello sono colorate, ognuna del suo colore come quelle della barra, e vengono a gruppi: prima le foto e la fotocamera, poi i file, la carta e gli schizzi, poi il luogo, il sondaggio, il contatto, il trillo e il promemoria.

**Un colore per ogni persona:** in un gruppo, ogni membro ha un colore suo, tratto dalla sua chiave, sempre lo stesso: lo prendono il suo nome e un bordo sottile a sinistra dei suoi messaggi, e anche l’anello intorno alla sua foto nell’elenco dei membri. **Vista di facile lettura** tiene l’unico colore chiaro. Per vedere subito chi ha detto cosa, dai un colore a tutta la nuvoletta di qualcuno: tieni premuto un suo messaggio e scegli **Colore per** e il suo nome, o tocca il punto accanto nell’elenco dei membri{+; anche nei gruppi Matrix e XMPP, dal messaggio}. **Automatico** lo toglie. Le parole dentro restano ben leggibili. Come **Filo**, come linee o in uno stile che brilla, solo il nome e il bordo prendono il colore. Resta per quel gruppo su questo dispositivo, cifrato, e nessun altro lo vede. Un messaggio a cui ti porta una risposta, una ricerca o una menzione si illumina nel colore di chi l’ha scritto (i tuoi nel colore d’accento), con un bagliore tenue finché gli **Effetti di movimento** sono attivi.

**Cartelle:** tieni premuta una chat nella home e tocca **Cartelle…** per metterla in una tua cartella, o crearne una nuova con dentro la chat; una chat può stare in più di una. Quando c’è una cartella, sotto i servizi compaiono pulsanti: **Tutte** e ogni cartella con i suoi non letti; un tocco mostra solo le sue chat. Tieni premuto il pulsante di una cartella per rinominarla o eliminarla; le sue chat restano come sono. Le cartelle restano solo su questo dispositivo, con gli altri dati dello spazio{~, e gli SMS hanno le loro cartelle}.

**Schizzo:** sotto **+** in una chat o in un gruppo, **Schizzo** apre un quadrato bianco su cui disegnare con il dito, con alcuni inchiostri e tre spessori, con **Annulla** e **Cancella tutto** (Annulla riporta ciò che Cancella tutto ha tolto; uscendo con un disegno fatto, prima chiede). **Invia** lo trasforma in immagine e lo invia come una foto, cifrato.

**Ricerca con filtri:** tocca la lente in cima alla schermata iniziale: la ricerca si apre in una cornice e sotto compaiono dei pulsanti: **Foto**, **Link**, **Messaggi vocali** e **File**, **In quale chat**, **Da chi**, e fin dove (**Oggi**, **Ultimi 7 giorni**, **Ultimi 30 giorni**, **Ultimo anno**). Scelto un tipo, non serve scrivere: si trovano tutti i messaggi di quel tipo. Le parole cercate sono illuminate in ogni messaggio trovato, le foto trovate appaiono in una griglia e un tocco apre la chat a quel messaggio. La ricerca avviene solo su questo dispositivo: niente va a un server.

**Thread e risposte:** sotto un messaggio a cui si è risposto, una pillola dice quante risposte ha il suo thread, con i volti di chi le ha scritte; toccala per aprire il thread. In un thread, **Al messaggio ↑** torna al suo primo messaggio nell’intera chat, e il campo dice **Rispondi nel thread…**. In un messaggio che risponde a un altro, la ↑ accanto alla citazione sale a quello e lo illumina per un attimo. Se sei salito mentre arrivano messaggi, la freccia in basso li conta: **↓ 3 nuovi messaggi**. In un gruppo, due che scrivono sono nominati entrambi, con i loro volti.

**Quando un messaggio non parte:** se un testo non può partire né aspettare, le sue parole tornano nel campo, e una striscia morbida sopra la barra del messaggio dice **Non inviato: il testo è tornato nel campo**, con il motivo. **Riprova** lo invia ancora una volta; **Cambia il testo** ti porta nel campo per correggerlo; **✕** nasconde la striscia. Quando il server non risponde per un po’, una striscia sopra la barra di una chat dice che puoi scrivere come sempre: i testi passano dalle vie che li prendono ancora, e foto, file e messaggi vocali aspettano qui, cifrati, e partono da soli appena il server risponde; oppure, quando niente prende i messaggi, che ciò che invii aspetta qui, cifrato. **✕** la nasconde finché non dice altro. Non nelle chat nascoste.

**Schermate vuote:** una chat senza messaggi mostra ciò che custodisce in un alone morbido, con **Saluta 👋** per inviare una prima parola con un tocco; la home senza chat ha **Aggiungi un contatto**.

**I dettagli di un contatto sul telefono:** sotto il volto, pulsanti rotondi: **Chiama**, **Video**, **Silenzia**, **Cerca** e **Rinomina** (tocca il volto per un’immagine). Sotto, le schede **Foto**, **File**, **Messaggi vocali** e **Link**, ognuna con quanti ce ne sono, aprono i media della chat su quel tipo.

**Messaggi vocali:** un messaggio vocale mostra un’onda; tocca il messaggio per farlo suonare dall’inizio e, mentre suona, tocca o scorri sull’onda per andare a quel punto. Quando non suona, tenerlo premuto apre il suo menu e scorrerlo di lato risponde, come per ogni messaggio. Mentre suona, la velocità accanto passa a **1×**, **1.5×**, **2×** e torna, anche per i successivi finché la chat è aperta. Scritto con **In parole** (solo sul telefono, mai inviato), le sue parole compaiono anche sotto finché la chat resta aperta.

**Chi ha reagito:** in un gruppo, tocca le reazioni sotto un messaggio per vedere chi ha reagito, con **Tutto** e una scheda per ogni emoji con quante, **Prima le più recenti** o **Prima le più usate**, e quando questo telefono l’ha saputo (non per reazioni di prima di questo aggiornamento). Tenerlo premuto apre ancora il suo menu.

**Fissate e archiviate:** tieni premuta una chat qualsiasi nella schermata principale, di un contatto o di un gruppo{~,
|}{+su Matrix, XMPP, Nostr o SMS}{-{~o una conversazione SMS}}, per **Fissa in alto**, **Archivia** e, su Android, **Silenzia questa chat**. Al massimo
10 chat restano fissate. Una chat archiviata lascia l’elenco finché non ne arriva un nuovo messaggio; tocca
**Archiviate** in alto per vedere ciò che hai archiviato,{~ SMS compresi,} e toccalo di nuovo per tornare. Le chat
nascoste hanno le proprie chat fissate e archiviate.

**Elimina messaggi:** la chat di un contatto o di un gruppo, tenuta premuta, ha anche **Elimina messaggi**: i suoi
messaggi se ne vanno, e il contatto o il gruppo resta. Se ne vanno solo da questo telefono, e il contatto o i membri
tengono i loro: per eliminare quelli di un contatto anche sul suo telefono, tocca il nome della chat e poi **Elimina
messaggi**, che chiede **Questo telefono** o **Entrambi i telefoni**; le chat nascoste lo chiedono anche dall’elenco.
Una chat bloccata con un PIN lo mostra solo quando è aperta.

- **L’immagine** è disegnata dalla chiave del contatto: la stessa chiave dà sempre gli stessi colori e la stessa luna{+
  (nei verdi con Matrix)}, così riconosci una chat a colpo d’occhio senza nessuna foto. Non è una verifica della chiave;
  il [codice di sicurezza](#relay) lo è.
- **La riga del server**, sotto la barra in alto, dice se è impostato un server e se la tua coda è pronta. Toccala per impostarne uno.
- **La lente** sta in alto{~, accanto al pulsante dei servizi,|} e resta mentre la lista scorre. Apre la ricerca in una cornice con i suoi filtri; **✕** o Indietro la chiude e cancella ciò che hai scritto. Si chiude anche da sola: quando una chat trovata o un’altra schermata si apre sopra la schermata principale, quando lasci il suo campo vuoto, e quando Erevos si blocca.
- **Chat con me stesso**, sempre prima tra le chat, con una puntina, contiene le tue note per te stesso: vedi Chat con
  me stesso e promemoria più sotto.
- [+] **Le chat Matrix**, una volta che hai fatto l’accesso a Matrix, sono nell’elenco con le altre, le più recenti
  prima, ognuna segnata **Matrix**, e un invito compare in cima. Il chip **Matrix** mostra solo loro, e lì
  **Aggiungi un contatto** avvia una chat Matrix: vedi [Matrix](#matrix).
- [+] **Le chat XMPP**, una volta che hai fatto l’accesso a XMPP, sono nell’elenco allo stesso modo, ognuna segnata
  **XMPP**, e chi chiede di aggiungerti, o un gruppo che ti invita, compare in cima. Il chip **XMPP** mostra solo loro,
  e lì **Aggiungi un contatto** avvia una chat XMPP: vedi [XMPP](#xmpp).
- [+] **Le chat Nostr**, quando lo spazio ha una chiave Nostr, sono nella lista allo stesso modo, ognuna segnata **Nostr**.
  Il pulsante **Nostr** mostra solo loro, con quanti messaggi non sono letti, e lì **Aggiungi un contatto** apre la schermata
  delle chat Nostr: vedi [Chat con altre app Nostr](#nostr-chats).
- **Segna tutto come letto**, nel menu ⋮, legge in un colpo ogni chat della parte dell’elenco in cui ti trovi (tutti i
  messaggi{~, SMS| o}{-{~ o|} Erevos}{+, Erevos, Matrix, XMPP o Nostr}), anche quelle silenziate e bloccate con PIN, dopo aver chiesto. Ognuna è
  letta come se l’aprissi, quindi chi ha scritto viene avvisato come allora; gli inviti e le persone che chiedono di
  aggiungerti restano finché non rispondi.{+ Le schermate di Matrix, XMPP e Nostr lo hanno sotto **Chat** per le proprie
  chat.} Le chat nascoste non le legge mai.
- [+] **Il feed pubblico**, quando lo spazio ha una chiave Nostr o è in una stanza Matrix pubblica, è un pulsante in più,
  **Pubblico**: un solo feed, come in Amethyst, con i post pubblici delle persone che la tua chiave Nostr segue e i
  messaggi delle stanze Matrix pubbliche in cui sei, dai più recenti. Ognuno mostra chi l’ha scritto (una piccola N o M
  dice la rete), quando, le sue parole, le sue foto dentro il post e una scheda per il suo link. Con entrambe attive,
  **Tutto**, **Nostr** e **Matrix**, sopra il feed, scelgono cosa si vede, e **Foto** sceglie come si prendono foto e
  schede. Sotto un post: rispondere, condividere di nuovo, mettere Mi piace e condividere; sotto un messaggio Matrix:
  rispondere, reagire e condividere. **Nuovo post**, la penna in basso, scrive un post pubblico, con fino a quattro
  foto. Vedi [Chat con altre app Nostr](#nostr-chats).
- **Aggiungi un contatto**, in basso, chiede dov’è l’altra persona, **È accanto a me**, **È lontano** o **Ho il suo codice**, e la
  aggiunge; le righe sotto aprono il tuo link, i contatti bloccati e le impostazioni del server. **Ricordamelo**, il
  pulsante con la campanella accanto, scrive un promemoria per te.
- **{~La cornetta verde e la persona viola|La persona viola}** in alto, su Android, {~aprono subito **Telefono** e **Contatti**, nei colori
  delle loro icone|apre subito **Contatti**, nel colore
  della sua icona} sulla schermata Home del telefono. {~Non sono|Non è} anche nel menu dei tre puntini.
- [~] **Il pulsante dei servizi**, sotto la barra in alto, dove resta mentre l’elenco scorre, quando in Moduli sono attive due parti con messaggi, dice quale parte
  dell’elenco si vede (**Tutti i servizi**, o quella scelta), con i segni dei servizi, i messaggi non letti di tutti
  e, in rosso, un servizio che ora non è connesso. Toccalo per la finestra **Servizi**: una scheda per ogni parte
  attiva, anche senza chat, ognuna con i suoi messaggi non letti (99+ oltre 99) e un punto, verde finché la sua rete è
  connessa, rosso con **Offline** quando non lo è. Una scheda mostra solo quella parte: **Tutti** tutte le chat,
  **SMS** solo gli SMS (con le chat il cui ultimo messaggio era un SMS; lì si dice se Erevos non è ancora l’app degli
  SMS), **Erevos** solo le chat di Erevos, quelle di ogni contatto, qualunque cosa sia arrivata per ultima{+, e
  **Matrix**, **XMPP**, **Pubblico** e **Nostr** le loro}. **Aggiungi** apre Moduli, per attivarne altri, e **Segna
  tutto come letto** legge la parte mostrata. Tieni premuta una scheda per spostarla prima o dopo o per nasconderla
  con **Nascondi**: un servizio nascosto resta attivo, ma non avvisa e non conta nel numero sull’icona
  (Telegram, le cui cartelle possono stare in home, sì), e le sue chat escono anche da **Tutti**
  (la ricerca le trova ancora), e aspetta in fondo alla finestra, dove un tocco lo mostra di nuovo. Ogni scheda tenuta premuta, anche **Tutti**, può
  diventare **Si apre per prima**: Erevos si apre lì dalla sua icona, e su **Tutti** finché non ne scegli nessuna. Le chat e i gruppi
  in **In silenzio** non contano, come nel numero sull’icona di Erevos, e ciò che scrivi nella ricerca non cambia i
  numeri. Sotto il pulsante, senza ricerca, vengono prima le chat con messaggi non letti, sotto **Non letti**, con
  **Segna tutto come letto** accanto, poi le altre sotto **Recenti**.
- **Il widget**, su Android: aggiungi Erevos dai widget della schermata Home. {~I suoi cinque pulsanti aprono
  **Telefono**, gli **SMS**, i **Messaggi** di Erevos, **Contatti** e la **Fotocamera**, dopo la password come qualsiasi link (il Telefono
  senza, se lo permetti). Sopra i primi tre mostra quante chiamate perse, SMS non letti e nuovi messaggi ci sono, mai
  chi o cosa; con chiamate perse, **Telefono** si apre su **Recenti**; la **Fotocamera** si vede finché la Raccolta è attiva.|I suoi due pulsanti aprono i **Messaggi** di Erevos e
  **Contatti**, dopo la password come qualsiasi link. Sopra **Messaggi** mostra quanti nuovi messaggi ci sono, mai
  chi o cosa.} Un pulsante toccato di nuovo mostra di nuovo la
  sua schermata, anche dopo che lì hai scelto un’altra scheda. Le sue parole seguono la lingua di Erevos.
  **Impostazioni** → **Aspetto** → **Widget** imposta l’ordine dei suoi pulsanti, il set di icone, i colori e la disposizione.
- **Nota veloce**, un secondo widget su Android: una riga con una matita. Toccala e, dopo la tua password, si apre una nota vuota della
  **Chat con me stesso**, pronta da scrivere. Sulla schermata Home stessa non si scrive, e non mostra mai le tue note
  né quante sono. Prende le icone e i colori del widget di Erevos.
- **Il lucchetto arancione** in alto blocca subito Erevos quando è impostata una password, o apre le impostazioni del
  blocco se non lo è.
- **I tre puntini** aprono il resto:

| Nel menu | Cosa apre |
| --- | --- |
| **Nuovo gruppo** | Una chat di gruppo con i tuoi contatti. Vedi [Chat di gruppo](#groups). |
| **Nuova uscita** | Fuori senza internet: dove si trova ognuno, SOS, testi brevi. Vedi [Uscite](#outing). |
| **Gruppi pubblici** | Un gruppo in cui chiunque abbia il suo link può chiedere di entrare, con un proprietario e degli admin. Vedi [Gruppi pubblici](#public-groups). |
| **Messaggi importanti** | I messaggi che hai segnato come importanti, in tutte le tue chat. Vedi Il menu di un messaggio, in Chat tramite un server. |
| **Telefoni vicini** | I tuoi contatti via Bluetooth e Wi-Fi Aware, o sulla stessa rete Wi-Fi, senza internet. Vedi [Chat con un telefono vicino](#nearby). |
| **Guida** | Questa guida. |
| **Impostazioni** | L’ultima riga, con un ingranaggio: tutto quello che puoi impostare, in gruppi, con una ricerca. Vedi Impostazioni più sotto. |

Dentro una chat, in alto ci sono il suo nome e la sua immagine, con il modo in cui viaggia: **Crittografato**
(end-to-end), **Online**, **Vicino** mentre il suo telefono è collegato al tuo via radio, o **sta scrivendo…**, con un
cronometro quando i messaggi della chat scompaiono. Accanto, il riquadro blu con una videocamera avvia una
videochiamata e quello verde con una cornetta una chiamata vocale. Tocca il nome, o **⋯** dopo di loro (**⋮** su
Android), per i **Dettagli** della chat: la sua immagine (toccala per cambiarla), **Chiama**, **Video**, **Rinomina** e
**Immagine**, poi **Messaggi effimeri**, **Blocca gli screenshot**, **Mostrati offline**, **Aspetto della chat**, il **Codice di sicurezza**,
**Sposta nelle chat nascoste**, **Sposta in un altro spazio** ed **Elimina messaggi**. **Fatto** li chiude.

**Media, link e file**, nei dettagli sotto **Cerca in questa chat**, elenca quello che contiene la chat, ogni tipo
nella sua scheda con quanti ce ne sono: **Foto** (in una griglia), **Video**, **Messaggi vocali**, **Musica**, **File**
e **Link**, i più recenti per primi sotto i loro mesi, anche quelli importati da Telegram o WhatsApp. Un tocco apre una
foto o un file da guardare o salvare, riproduce un suono lì stesso, o apre un link dopo averlo chiesto; tenuto premuto,
ognuno offre **Mostra nella chat**, che va al suo messaggio. Per uno non ancora preso dal server si va al suo punto nella
chat, dove un tocco lo prende. Il calendario in alto va a un giorno: i giorni che hanno qualcosa di quel tipo sono
segnati. **Vai a un giorno**, sotto nei dettagli, fa lo stesso per la chat stessa: va al primo messaggio di quel
giorno.

**Perché:** gli elenchi sono fatti su questo telefono da quello che conserva già, così nessun server sa che cosa
contiene una chat; e vengono lette solo le foto sullo schermo, come nella chat, così una chat con migliaia di foto si
apre veloce come una che non ne ha.

[~] **Anche {+su Matrix, XMPP, Nostr e }negli SMS:** {+una chat su Matrix, XMPP o Nostr ha in fondo **Cerca in questa chat**,
**Media, link e file**, **Vai a un giorno** ed **Esporta chat**, accanto a **Notifiche**, e }una conversazione SMS {-ha **Cerca in questa chat**, **Media, link e file**, **Vai a un giorno** ed **Esporta chat** }{+li
ha }per primi nel suo **⋮**. Guardano solo ciò che questo telefono conserva della chat: {+i messaggi che una chat Matrix
conserva (sotto la ricerca, **Carica i messaggi precedenti** ne prende di più vecchi dal suo server, come fa la cima
della chat), quelli di una chat XMPP o Nostr, e }ogni SMS e MMS della conversazione sul telefono; andare a un SMS più
vecchio carica la conversazione fino a lì. Niente di ciò che scrivi nella ricerca lascia il telefono. Foto e file sono
elencati, e un tocco porta a ciascuno nella chat, dove un tocco lo prende dal suo server come prima, così nessun
server sa quali hai guardato; le immagini di un MMS si vedono nell’elenco stesso. **Esporta chat** scrive la chat come
per un contatto, dopo la stessa domanda; anche la chat di un luogo nascosto, dopo che la domanda ha detto che il file
mostra che la chat esiste.

Una buona prima ora:

1. Apri **Impostazioni** → **Privacy e sicurezza** → **Blocco e seconda password** e imposta una password, così nessuno
   che prenda in mano il telefono può aprire Erevos.
2. Apri **Telefoni vicini** dal menu su due telefoni vicini tra loro, e consenti quello che chiede Android.
3. Aggiungetevi a vicenda con **Aggiungi un contatto** → **È accanto a me**, su entrambi i telefoni, come in [Chat con un telefono
   vicino](#nearby), e invia un messaggio: va da vicino, crittografato end-to-end, senza server e senza internet.
4. Per parlare da più lontano, imposta un server come in [Chat tramite un server](#relay).

### Chat con me stesso e promemoria

**Chat con me stesso** è sempre in cima alle chat, con una puntina, in ogni spazio. È una chat senza nessun altro
dentro: scrivi a te stesso note, link, foto, file e messaggi vocali, come in qualsiasi chat. Non va a nessun altro:
resta crittografata nello spazio, e va solo ai tuoi dispositivi collegati, crittografata end-to-end, così che ognuno
abbia le stesse note e gli stessi promemoria (vedi [Dispositivi collegati](#devices)). Un backup la prende tutta, note,
foto, file e messaggi vocali, come per le chat.

- **Un promemoria:** tocca **Ricordamelo** (il pulsante con la campanella accanto a **Aggiungi un contatto**), scrivi di che cosa
  ricordarti, scegli un’ora (**Tra 1 ora**, **Stasera 20:00**, **Domani 09:00**, o qualsiasi giorno, ora e minuto) e
  tocca **Ricordamelo**. Va nella Chat con me stesso, con una campanella e la sua ora. Nella chat, **+** →
  **Ricordamelo**, o tenere premuta la freccia di invio, dà un’ora anche alla nota che scrivi.
- **Da fuori:** il menu di un messaggio ha **Ricordamelo** in ogni chat. Un file di calendario (.ics) in una chat ha
  **Aggiungi ai promemoria**: mostra i suoi eventi, ognuno con quando ricorda (il suo primo avviso, o quando inizia), da
  aggiungere uno per uno o con **Aggiungi tutti**; uno già passato non è offerto. Parole o un file di calendario
  condivisi con Erevos da un’altra app hanno **Ricordamelo** o **Aggiungi ai promemoria** sopra le chat. Un file di
  calendario è letto solo sul telefono, mai inviato altrove. Un orario in un altro fuso orario è mostrato nel tuo; se il
  telefono non conosce il fuso, l’evento lo dice, per controllare l’orario, e si aggiunge solo col suo tocco. In una
  chat, **+** → **Promemoria** invia al contatto un promemoria come file di calendario: scrivi cosa, scegli quando e
  tocca **Invia**; ricorda solo se il contatto lo aggiunge, in {=Erevos} o nel suo calendario.
- **All’ora stabilita**, su Android, il telefono mostra una notifica, **Reminder** (o **3 reminders**) – «Open Chat
  with myself to read it», mai quello che dice, anche con Erevos chiuso e bloccato; se la tocchi, apre la Chat con me
  stesso, dopo la password. Finché non apri la chat, il promemoria appare sulla sua riga in cima alle chat, con un
  conteggio, e nella chat con un bordo colorato; visto lì, se ne va anche dalla notifica. Su un computer, nella web
  app, o con le notifiche disattivate, è lì che lo vedi. Se **Orari esatti** non è consentito (**Impostazioni** →
  **Generali** → **Autorizzazioni**), Android può mostrarlo con qualche minuto di ritardo.
- **Tenendo premuta una nota** hai **Copia**, **Apri** (una foto o un file), **Ricordamelo**, oppure **Cambia il
  promemoria** e **Nessun promemoria**, **Sposta in una cartella** e **Sposta nel cestino**.
- **Come schede o come chat:** le tue note si vedono come schede in due colonne, o di più su uno schermo largo: prima quelle
  fissate, poi le ultime. Tocca una scheda e la sua nota si apre su una pagina tutta sua, nel suo colore, dove spunti le
  caselle, aggiungi un elemento o cambi colore, cartella e testo; un messaggio vocale si ascolta sulla sua scheda. Il pulsante
  accanto alla lente trasforma le schede in una chat, una nota sotto l’altra, e viceversa. Ogni dispositivo tiene la sua scelta.
- **Colore e fissare:** tieni premuta una nota, o aprila, e scegli uno di sette colori. **Fissa** la tiene in alto. Entrambi
  vanno ai tuoi dispositivi collegati.
- **Il cestino:** una nota che elimini va nel cestino, con **Annulla** per qualche secondo, e viene eliminata per sempre dopo 30
  giorni. **⋯** → **Cestino** mostra cosa c’è e quanti giorni restano a ognuna: **Recupera**, **Elimina ora** o **Svuota il
  cestino**. Ciò che elimini lì è eliminato anche sui tuoi dispositivi collegati. Un dispositivo con un Erevos più vecchio non
  ha il cestino: lì sparisce subito. Gli eventi dell’Agenda non ci vanno.
- **Nella schermata Home** (Android): questa scelta nel menu di una nota mette solo quella nota nella schermata Home del telefono,
  come widget, dove spunti le caselle senza aprire Erevos. Erevos chiede prima: la legge chi vede il tuo schermo, e il suo testo
  resta sul telefono non cifrato, perché il widget lo mostri. Ciò che spunti lì entra nella nota la prossima volta che il suo
  spazio è aperto. La nota resta lì anche con un altro spazio aperto. Bloccata con un PIN, eliminata o tolta dal suo menu, sparisce subito da lì, e anche cancellare tutto la
  toglie. Le note con PIN e quelle delle chat nascoste non vengono mai offerte.
- **Cartelle:** **⋯** → **Nuova cartella** ne crea una. Sopra le note compaiono
  allora delle schede: **Tutte**, e una per ogni cartella, che mostra solo ciò che contiene; ciò che scrivi, invii o
  registri mentre una cartella è scelta ci finisce dentro. Una nota sta al massimo in una cartella: **Sposta in una
  cartella** la mette in un’altra, in una nuova o in **Senza cartella**. Tenendo premuta la scheda di una cartella, o
  toccandola di nuovo, hai **Rinomina la cartella** e **Elimina la cartella**; le sue note restano, senza cartella.
  Una nota va ai tuoi dispositivi collegati con la sua cartella, e una cartella rinominata o eliminata su uno lo è
  anche sugli altri; una vuota resta sul dispositivo dove è stata creata.
- Ogni spazio ha una sua Chat con me stesso, e così anche ogni posto di chat nascoste, in cima al loro elenco (vedi
  [Chat nascoste](#hidden)). I promemoria di un posto nascosto appaiono lì quando il suo PIN lo apre; il telefono li
  annuncia alla loro ora solo mentre **Ricevere da chiuse** è attivo per quel posto, nella stessa notifica. Un nuovo
  PIN per il posto, che lo fa ripartire vuoto, o la rimozione del posto tolgono i suoi promemoria dal telefono. Le
  note di un posto nascosto vanno solo ai dispositivi collegati a quel posto per conto suo, mai a quelli dello spazio
  (vedi [Dispositivi collegati](#devices)).
- **Da un’altra app:** un’app del telefono può chiedere di tenere qui una nota, come Fasouli per un pagamento in
  arrivo, con il suo promemoria. Erevos apre Chat con me stesso dopo la password, nello spazio che apri, e chiede prima
  **Tenere questa nota?**, con il testo e l’ora; solo **Aggiungi** la tiene. Niente torna all’app. Per un pagamento programmato il promemoria torna, ogni mese o come si ripete il pagamento: appena lo vedi, passa alla volta successiva.
- **Cambiare una nota:** **Modifica** nel menu di una nota ne cambia le parole, anche quelle di una foto o di un file;
  poi dice **Modificato** accanto alla sua ora, e la modifica va ai tuoi dispositivi collegati.
- **Elenchi e titoli:** **+** → **Elenco** apre un campo più grande per scrivere una nota, con pulsanti sopra: ☐ una
  casella da spuntare, • una voce di elenco, **H** un titolo, **B** grassetto e *I* corsivo. **Modifica** apre lo stesso
  campo. Una casella si spunta, o si toglie la spunta, toccandola, direttamente nella chat; sotto un elenco dice quante
  sono fatte. La nota è tenuta come la scrive Markdown (\`- [ ]\`, \`- \`, \`# \`), così resta leggibile in altre app di note.
- **Trovare una nota:** la lente in alto trova le note dalle loro parole, o dal nome di una foto o di un file, in tutte
  le cartelle. Anche la ricerca della schermata iniziale le trova, sotto **Note**: toccata, una apre Chat con me stesso
  su di lei, illuminata per un momento. Le note di un luogo di chat nascoste si trovano solo nella sua Chat con me
  stesso, una volta che il suo PIN lo ha aperto.
- **Tieni come nota:** parole, una foto o un file condivisi con Erevos da un’altra app hanno **Tieni come nota** sopra le
  chat: va in Chat con me stesso così com’è, senza promemoria, e la chat si apre.
- **Un PIN tutto suo:** **Blocca con un PIN** nel menu di una nota ne blocca le parole con un PIN che conosci solo tu:
  la nota mostra allora solo **🔒 Nota bloccata**, nessuna ricerca la trova e nessuna notifica la mostra; un tocco, o
  **Apri**, chiede il suo PIN. **Togli il PIN** rimette le sue parole. Una nota con una foto, un file o un messaggio
  vocale non si blocca. I PIN sbagliati contano insieme a quelli delle chat bloccate con PIN, e dopo alcuni il
  successivo aspetta. Un PIN dimenticato non si ritrova, e la nota non si può più leggere. Sui tuoi dispositivi
  collegati resta bloccata, con lo stesso PIN. Un Erevos di prima mostra una nota bloccata come vuota.
- **Versioni precedenti:** ogni modifica delle parole di una nota tiene quelle di prima, su questo dispositivo, per 30
  giorni, al massimo 20 per nota: **Versioni precedenti** nel suo menu le mostra, e **Ripristina questa versione** ne
  riporta una. Una nota bloccata con PIN non ne tiene nessuna. Le 5 più recenti vanno con la nota agli altri tuoi
  dispositivi, cifrate; un dispositivo con un Erevos più vecchio tiene solo le sue.
- **Cambiata su due dispositivi:** quando la stessa nota è stata cambiata su due dei tuoi dispositivi collegati prima
  che si sentissero, le due modifiche si uniscono riga per riga, su entrambi: una casella spuntata sul telefono e una
  riga aggiunta sul computer, per esempio. Dove entrambi hanno cambiato le stesse righe, restano le due versioni, una
  dopo l’altra, e la nota dice **Tenute due versioni** finché non la cambi. Le parole di ciascuno sono tra le sue
  versioni precedenti. **Confronta le due versioni**, nel suo menu, le mostra fianco a fianco, evidenziate le righe che mancano all’altra, e **Tieni questa** tiene l’una o l’altra. Con troppe modifiche per unirle, o troppo lunga una volta unita, non si taglia nulla: la versione dell’altro dispositivo resta la nota, e la tua diventa una nota a sé subito dopo. Una nota bloccata su un dispositivo resta bloccata: ciò che un altro vi ha cambiato prima di sapere del blocco va perso.
- **Joplin e Markdown:** **⋯** → **Importa e salva note** porta dentro note da un’esportazione Joplin (.jex) o da Markdown: un file .md,
  o uno .zip di questi in cartelle, come li salvano Joplin, Obsidian e altre app di note. Ognuna entra nella sua
  cartella, secondo quando è stata scritta, con le sue foto e i suoi file; una nota troppo lunga viene divisa, mai
  tagliata. Una barra mostra a che punto è, con **Annulla**: se si ferma, non resta niente
  di quel file. **⋯** → **Importa e salva note** salva anche le note mostrate, tutte o la cartella scelta, come .jex per Joplin o come .zip di Markdown,
  con le loro foto e i loro file, dove scegli: lì il file è fuori da Erevos, non cifrato. Le note bloccate con un PIN e i
  messaggi vocali restano in Erevos, e le note delle chat nascoste non vengono salvate fuori. Compatibile con Joplin,
  senza che nessuno di Joplin l’abbia fatto; non si usa la rete. Le foto portate dentro vengono ripulite di dove, quando e con cosa sono state scattate, come ogni foto; un HEIC entra come file.
- **Come pagina web:** **⋯** → **Importa e salva note** → **Salva come pagina web (.html)** scrive le note mostrate, tutte o la cartella scelta, in un
  file con dentro le loro foto e i loro disegni, nell’ordine della Cronologia. Lo apre qualsiasi browser, senza internet, e lo stampa.
  Prima ti avvisa: la pagina non è cifrata e chiunque abbia il file la legge. Le note bloccate con un PIN, i messaggi
  vocali, i file che non sono foto e gli eventi restano in Erevos, e foto di oltre 50 MB in tutto non ci stanno tutte:
  Erevos dice quante sono rimaste. Non per le note delle chat nascoste.
- **Disegno:** **+** → **Disegno** apre una pagina bianca per disegnare o scrivere con il dito o con una penna: sei
  inchiostri, quattro tratti (il più sottile per scrivere a mano), **Gomma** (un tocco toglie un tratto intero),
  **Annulla**, **Ripeti** e **Cancella tutto**. **Salva** lo tiene come una nota che resta un disegno: un tocco, o
  **Disegnaci sopra** nel suo menu, lo apre per disegnare ancora, e **Testo del disegno** gli aggiunge parole, che la
  ricerca trova. Va ai tuoi dispositivi collegati come una nota, cifrato; ridisegnato su due prima che sapessero l’uno
  dell’altro, si prende il più recente e l’altro resta come nota a sé accanto. **Salva come immagine** lo salva come PNG
  dove scegli (non dalle chat nascoste), e verso Joplin o Markdown esce come immagine. Niente legge la scrittura a mano
  come testo: servirebbe un servizio esterno o un modello grande. Un disegno non si blocca con un PIN. Un Erevos di
  prima ne mostra solo le parole.

**Perché:** una notifica appare sullo schermo bloccato a chiunque abbia in mano il telefono, quindi quello che dice un
promemoria resta crittografato nel suo spazio e ad Android viene detta solo la sua ora: la notifica non può dire a
nessuno che cosa volevi ricordare, né in quale spazio si trova. E le note non vanno a nessuno tranne ai tuoi
dispositivi, crittografate end-to-end tra loro come le tue chat: il server le trasporta solo crittografate.

- [~] **Da altre chat:** un messaggio di una {+chat Matrix, XMPP, Nostr o SMS}{-conversazione SMS} può venire anche qui, con un promemoria:
  **Ricordamelo** nel suo menu.

### La Cronologia {#timeline}

**Cronologia**, in alto nella Chat con me stesso, mostra un anno delle tue note in una pagina, mese per mese, nell’ordine in
cui le hai scritte. Ognuna ha il suo giorno, le sue prime parole e la sua cartella; toccane una per andarci in **Note**.

- **L’anno:** le frecce vanno agli altri anni che hanno note. Le barre sotto sono i dodici mesi, più alte dove
  hai scritto di più: toccane una per andarci. Tornando da una nota, la pagina è dove l’hai lasciata.
- **Fino a tre note in cima all’anno:** tieni premuta una nota, qui o in **Note**, e tocca **Metti in evidenza in cima al**
  suo anno. Riceve una ★, si vede anche sopra i mesi e resta al suo posto sotto; **Togli dalla cima del** suo anno lo annulla.
  È conservato cifrato con la nota: gli altri tuoi dispositivi collegati mostrano le stesse, e così la pagina web che salvi.
- **Una cartella:** scegline una nella striscia sopra e si vedono solo le sue note, anche nelle barre.
- **Una nota è nel giorno in cui è stata scritta**, anche se la cambi dopo o ha un promemoria; ciò che ti aspetta è
  nell’[Agenda](#agenda). Una nota bloccata con un PIN mostra solo che lo è.

La Cronologia è disegnata sul tuo dispositivo dalle note che hai: non conserva nulla di suo e non invia nulla.

### L’Agenda {#agenda}

La Chat con me stesso ha in alto tre schede: **Note** e **Cronologia**, come sopra, e **Agenda**, che mostra giorno per giorno ciò che ti aspetta.
Contiene gli eventi che scrivi, le note con un promemoria e gli appuntamenti concordati nelle tue chat. Tutto
resta cifrato nello spazio, come le tue note, e va solo ai tuoi dispositivi collegati.

- **Un evento:** **Nuovo evento** prende un titolo, un giorno e un’ora, o **Tutto il giorno**, un luogo, ogni quanto si ripete e
  quanto prima vuoi il promemoria. La notifica del telefono dice solo che c’è un promemoria, mai che cosa dice.
- **Settimana:** una griglia di giorni e ore. Tieni premuto un evento per un momento e trascinalo su un’altra ora o un altro giorno (con un mouse, trascinalo
  e basta); **Annulla** lo rimette a posto. Tocca un punto vuoto per un nuovo evento lì. Un lettore di schermo lo sposta con le sue azioni.
- **Mese:** ogni giorno con quello che ha: punti sul telefono, nomi dove c’è spazio. Tocca un giorno e i suoi eventi si vedono sotto il
  mese; **Nuovo evento** parte allora da quel giorno. Le frecce vanno al mese prima o dopo, e **Oggi** torna indietro.
- **3 giorni:** la stessa griglia con più spazio per ogni giorno. La prossima volta l’Agenda si apre come l’hai lasciata.
- **Uno che si ripete:** in **Si ripete**, ogni tot giorni, settimane, mesi o anni, nei giorni della settimana che scegli o, per
  esempio, il terzo lunedì del mese. Può finire in un giorno o dopo alcune volte. Se ne cambi, trascini o elimini uno, Erevos chiede
  se solo quel giorno o **Tutte le volte**.
- **Copia in un altro giorno**, dentro un evento, ne crea un altro uguale.
- **Sbiadito, con una linea tratteggiata:** un orario proposto in una chat ancora senza risposta. Un tocco apre la chat.
- **I compleanni** dei tuoi contatti si vedono anche qui, quelli del telefono quando Erevos può leggerne i contatti; nelle chat nascoste solo quelli dei
  contatti tenuti lì. Si disattivano in **Altri calendari**.
- **Un appuntamento con qualcuno:** in una chat o in un gruppo, **+** → **Appuntamento** invia un orario da concordare. L’altra
  persona risponde **Sì**, **No** o **Un altro orario**, e solo con un sì è in entrambe le Agende. Se ne trascini uno concordato, il nuovo
  orario va prima all’altra persona: finché non dice sì, vale il vecchio. Entrambi possono annullarlo. Un {=Erevos} precedente
  lo mostra come un sondaggio.
- **Altri calendari** si vedono anche qui, ognuno con il suo colore, e vengono **solo letti**: Erevos non vi scrive nulla. Su
  Android quelli del telefono (Google, Samsung e altri), quando lo permetti, e su ogni dispositivo uno con il suo link (Proton
  e altri), che viene chiesto ogni volta che si apre l’Agenda e, se la schermata iniziale ha la scheda dell’Agenda, anche quando questa appare, al massimo una volta ogni mezz’ora e di nuovo quando Erevos si apre. Chi ha un link così può leggere quel calendario, e il suo
  server vede il tuo indirizzo internet, a meno che non passi da Tor. I link restano cifrati, solo su questo dispositivo.
- **Invia in una chat** invia un evento di un altro calendario come appuntamento: titolo, orario e luogo, che vedi e
  puoi cambiare prima, mai i suoi invitati, le note o i link. Con **Invia anche i cambiamenti** attivo, com’è all’inizio, un cambiamento di
  orario, titolo o luogo va anche nella chat appena apri Erevos. Se l’evento viene eliminato lì, ti si chiede prima se dirlo.
- **Porta qui eventi una volta** copia gli eventi del prossimo anno da un file di calendario (.ics) o dal telefono, da spostare e
  cambiare come vuoi. Se li porti di nuovo, niente arriva doppio.
- **Le chat nascoste** hanno un’Agenda propria, dentro la loro Chat con me stesso. Per un appuntamento lì,
  **Mostra anche nella mia Agenda aperta**, all’inizio disattivato, mette in quella aperta solo **Occupato**, o un nome che scrivi, e il suo orario: mai
  con chi, né da dove viene. Tanto vede chi apre le tue chat. Quando cambia un evento di un altro
  calendario che hai inviato da lì, Erevos te lo chiede appena apri le chat nascoste, e invia il cambiamento solo se tocchi
  **Sì, invia**. Ciò che ricorda per questo resta dentro di esse.

**Perché:** un calendario racconta moltissimo di una persona, quindi ciò che concordi qui non sta su nessun servizio di calendario: solo sui tuoi
dispositivi e su quelli delle persone con cui l’hai concordato.

### Spostarsi con gli scorrimenti

- **Indietro:** scorri verso destra in qualsiasi punto di una schermata per tornare indietro, come fa la freccia
  indietro. Da sinistra esce una freccia rotonda; lascia quando è completa, o fai un colpo rapido, e sei tornato
  indietro. Se lasci prima, resti dove sei. In una chat fa quello che fa la sua freccia indietro: torna all’elenco delle
  chat, o esce dalle chat nascoste, chiudendole. Nei **Dettagli** di una chat li chiude.
- **Schede:** scorri verso sinistra o verso destra per andare alla scheda accanto, come quando tocchi la sua
  etichetta:{~ **Tutti**, **SMS**}{+,}{-{~ e}}{~ **Erevos**}{+, **Matrix**, **XMPP** e **Nostr**}{~ nella schermata principale (quelli
  attivi in Moduli), **Tastierino**, **Recenti** e **Preferiti** in **Telefono**,} i filtri in **Contatti**, e le serie
  di sticker.{~ Nella schermata principale le parti si scelgono nella finestra **Servizi**, con il pulsante sotto la
  barra in alto.}
- In una schermata con schede, uno scorrimento cambia solo la scheda, anche sulle righe del suo elenco, e oltre la
  prima o l’ultima scheda non fa nulla: torna indietro con la freccia indietro.{~ Una conversazione SMS si archivia o si
  elimina tenendola premuta.}
- **Letto con uno scorrimento:** nella schermata iniziale, scorri verso destra una chat con messaggi non letti, lontano dal
  bordo sinistro dello schermo, e viene segnata come letta quando sparisce **Annulla**, come aprendola: l’altra parte
  può sapere che l’hai letta, e i messaggi a tempo partono. Dal bordo sinistro lo scorrimento cambia ancora scheda. Una chat senza nulla da leggere, con lo stesso scorrimento, viene segnata **da leggere**, con un punto, solo su questo dispositivo: l’altra parte non lo sa. Aprirla dalla lista, o un nuovo messaggio, toglie il punto; anche scorrerla di nuovo. Tenuta premuta, una chat offre lo stesso con **Segna come letto** o **Segna come da leggere**.

### Impostazioni

**Impostazioni**, l’ultima riga del menu (i tre puntini), contiene tutto quello che puoi impostare in Erevos, in
gruppi, come fanno le impostazioni di un telefono. Nelle lingue diverse dall’inglese ha il nome in quella lingua e in
inglese, come **Impostazioni · Settings**, così la trovi anche in una lingua che non sai leggere.

- **Cerca nelle impostazioni,** in alto, trova un’impostazione dall’inizio delle sue parole, con o senza accenti, e
  mostra dove si trova, come {~**Telefono e SMS › SMS**|**Privacy e sicurezza › Chat nascoste**}. Toccala per aprirla.
- **Quanto sei visibile?** Sotto la ricerca, tre scelte per chi vede l’indirizzo internet del tuo telefono: **SPEED**,
  **ANONYMOUS** e **INVISIBLE**. Sotto ciascuna, un occhio aperto indica chi vede l’indirizzo; un occhio barrato, con
  il nome barrato, chi no. **Cosa cambia** apre la loro schermata. Vedi [Quanto sei visibile?](#direct).
- **Lingua · Language,** la riga sotto, apre l’elenco delle lingue, vedi Lingua più sotto.
- **Un gruppo** apre l’elenco delle sue impostazioni, e un’impostazione apre la sua schermata. Un’impostazione con
  parti, come {~**SMS**|**Backup**}, le elenca, e ogni parte si apre da sola. Una spiegazione lunga sotto un’impostazione mostra la sua prima frase, con **Altro** per il resto e **Meno** per richiuderla.
- **Si vede solo ciò che funziona qui:** su un computer, su Sailfish OS e nella web app non ci sono {~**Telefono e SMS**,
  |}Tor o LoRa, e un gruppo senza niente da impostare qui non appare.
- [~] **Solo i moduli attivi:** anche le impostazioni di un modulo disattivato, come {+**Matrix** o }**Telefono e SMS**,
  non appaiono: vedi [Moduli](#modules).

| Gruppo | Cosa contiene |
| --- | --- |
| **Generali** | **Lingua**, {~**Moduli**, |}**Aggiornamenti**, **Dai Erevos a un telefono vicino** (Android), **Novità**, **Informazioni su Erevos**, **Sostieni Erevos** e **Autorizzazioni** (Android e la web app). Vedi Lingua più sotto, {~[Moduli](#modules), |}[Aggiornamenti](#updates) e [Erevos a un telefono vicino](#give-app). |
| **Aspetto** | **Stile e colori** (finitura, vetro, stile, tema, colori e testo sulle aree colorate, con l’anteprima), **Sfondo**, **Messaggi** (la forma delle nuvolette), **Icone del launcher** (Android), **Widget** (Android) e **Vibrazione al tocco** (Android). Vedi [Aspetto](#appearance). |
| **Notifiche** | **In background** (Android e l’app per computer): ricevere e squillare mentre Erevos è chiuso, e l’avviso dei messaggi; su un computer, se Erevos continua a funzionare con la finestra chiusa. **Notifiche ad app chiusa**: Web Push nella web app, un’app UnifiedPush su Android. **Numero sull’icona**: quanti messaggi non sono stati letti, sull’icona di Erevos. Vedi [Su iPhone](#iphone) e [Su un computer](#desktop). |
| **Privacy e sicurezza** | **Quanto sei visibile?** (SPEED, ANONYMOUS o INVISIBLE: chi vede il tuo indirizzo internet, e come vanno le chiamate), **Blocco e seconda password** (blocco all’apertura di Erevos, la password, la privacy dello schermo, impronta o volto, la seconda password), **Chat nascoste** (i PIN dei 4 posti), **Aiuto da una persona di fiducia** (chi può chiedere di toccare questo telefono in una chiamata), **Pulsante di panico** (con la password di panico), **Calcolatrice al posto di Erevos** (Android, in Aspetto), **Screenshot** (Android) e **Questa web app** (solo la web app). Vedi [Quanto sei visibile?](#direct), [Blocco con password](#lock), [Seconda password](#second), [Chat nascoste](#hidden) e [Pulsante di panico](#panic). Vedi anche [Cancellami da ovunque](#forget). |
| **Server e reti** | **Vie**, **Server** (apre **Aggiungi un contatto** con **Per utenti esperti** aperto), **Server di casa**, **Tor** (Android), **Nostr**{+,}{- e} **Radio LoRa** (Android){+, **Matrix**, **XMPP** e **Chat Nostr**}. Vedi [Chat tramite un server](#relay), [Server di casa](#home-relay), [Tramite Tor](#tor), [Tramite Nostr](#nostr){+,}{- e} [Con una radio LoRa](#lora){+, [Matrix](#matrix), [XMPP](#xmpp) e [Chat con altre app Nostr](#nostr-chats)}. |
[~] | **Telefono e SMS** (Android) | **Telefono**, le impostazioni dell’app Telefono, le stesse di **Telefono** → **Impostazioni**. **SMS**, in parti: **Erevos come app per gli SMS**, **Scopri Erevos dietro un numero**, **SMS quando nient’altro funziona**, **Nomi dai tuoi contatti**, **Archiviate, Spam e Cestino**, **Filtro antispam**, **Numeri bloccati**, **Annullare l’invio di un SMS**, **Due SIM** (solo con due SIM) e **Nuovo SMS**. Vedi [Telefono](#phone) e [SMS](#sms). |
| **Dati e dispositivi** | **Backup**, **Pezzi del backup**, **Dispositivi collegati** e **Chat importate**. Vedi [Backup](#backup), [Pezzi del backup presso amici](#backup-pieces), [Dispositivi collegati](#devices) e [Chat importate](#import). |
| **Per i test** | **Test del server**, **Test radio** (Android) e **Registro per i test**. Vedi [Le schermate di test](#tests). |

### Lingua

Erevos è in inglese, greco, tedesco, francese, spagnolo, italiano, portoghese e serbo-croato. La prima volta che si
avvia, segue la lingua del telefono se è una di queste (un telefono in serbo, croato, bosniaco o montenegrino parte in
serbo-croato), altrimenti è in inglese. Per cambiarla, apri il menu (i tre puntini), tocca **Impostazioni**, la sua
ultima riga, e poi la prima riga lì, **Lingua · Language**. Nelle lingue diverse dall’inglese entrambe hanno il nome in
quella lingua e in inglese, come **Impostazioni · Settings** e **Lingua · Language**. Poi tocca la lingua, ognuna
chiamata con le sue parole: **Ελληνικά**, **English**,
**Deutsch**, **Español**, **Français**, **Italiano**, **Português** o **Srpskohrvatski**. Tutta l’app cambia
subito.

- **Questa guida** è anche lei in ciascuna di queste lingue, e chiama i pulsanti come li mostra l’app nella tua. Nelle
  lingue diverse dall’inglese e dal greco, una parola nuova nell’app può apparire in inglese per un po’, finché non
  viene tradotta.
- **Salvata sul telefono:** la scelta è salvata su questo telefono, fuori da ogni spazio, quindi anche la schermata
  della password appare in quella lingua, e ogni spazio si apre in quella lingua. Non è sigillata: chi ha in mano il
  telefono può vedere quale lingua hai scelto.
- **Gli avvisi di Android** (una chiamata in arrivo, nuovi messaggi, Erevos che riceve in background) sono in greco
  quando lo è Erevos, e in inglese in tutte le altre lingue.

## Moduli {#modules}

Erevos è fatto di parti, i suoi moduli: **Erevos** stesso (le sue chat, i suoi gruppi e le sue chiamate,
crittografati end-to-end, con le chat nascoste), il **Telefono**{- e}{+,} gli **SMS**{+ e le chat con app **Nostr**, **Matrix** e
**XMPP**}. La **Raccolta** (le tue foto e i tuoi file, cifrati) è anch’essa un modulo. Il Telefono e gli SMS ci sono solo su Android, la Raccolta su Android, nell’app per computer, nella web app e su Sailfish OS. Uno qualsiasi può essere attivo, anche Erevos stesso, uno o
più, almeno uno: **Impostazioni** → **Generali** → **Moduli** attiva o disattiva ciascuno in qualsiasi momento.

Al primo avvio, **Cosa userai?** li sceglie, ciascuno con ciò che fa (vedi [Per iniziare](#start)). Dopo un
aggiornamento ogni modulo resta attivo, come prima, finché non li cambi.

- **Disattivato:** un modulo disattivato non si avvia: niente di esso funziona, aspetta su un server o squilla, quindi
  Erevos è più leggero, si apre più in fretta e consuma meno batteria. Non compare da nessuna parte: non nella schermata
  principale, nel suo menu o nelle impostazioni, e le icone del Telefono e degli SMS escono dalle app del telefono. Un
  link, una notifica o il widget che ancora portano a esso dicono che è disattivato, con **Apri Moduli**.
- **Non si cancella nulla:** le sue chat, i contatti, gli account e le impostazioni tornano quando viene riattivato. I
  contatti, il blocco con password, gli spazi, i backup e le Impostazioni ci sono sempre, qualunque cosa sia attiva.
- **Di nuovo attivo:** un modulo attivato parte subito, e **Autorizzazioni** mostra ciò che Android deve consentire per
  esso, come al primo avvio.
- **Nuovo con un aggiornamento:** un modulo che arriva con un aggiornamento, come la Raccolta con la 7, è attivo, anche
  dove hai scelto i moduli prima che arrivasse, finché non lo disattivi.
- **Il Telefono o gli SMS disattivati** mentre Erevos è ancora l’app Telefono o l’app SMS: Android continua a dare a
  Erevos le chiamate o gli SMS, conservati come prima. **Apri App predefinite** sceglie un’altra app.
- **Il Telefono da solo:** senza nessun modulo che porti messaggi, la schermata principale lo dice, con **Telefono** e
  **Moduli**.
- [~] **Gli SMS del telefono su un dispositivo collegato:** un computer o un browser non ha SMS propri, quindi lì non
  sono un interruttore. Finché il telefono li dà, **Moduli** li mostra come del telefono, e si disattivano sul
  telefono: **Impostazioni** → **Telefono e SMS** → **SMS** → **Anche sui miei dispositivi collegati**, vedi
  [SMS](#sms).
- **Conservato sul telefono:** la scelta vale per questo telefono, uguale in ogni spazio, ed è conservata fuori dagli
  spazi, come le icone, perché il Telefono può aprirsi senza la password.

**Perché:** non tutti vogliono tutto. Chi usa {=Erevos} solo come telefono, o solo per Nostr, ottiene un’app che fa solo
quello, e un telefono che non aspetta in background messaggi che non arrivano mai.

## Chat con un telefono vicino {#nearby}

Mentre uno spazio è aperto, su qualsiasi schermata, Erevos cerca altri telefoni con {=Erevos} intorno a sé, via Bluetooth
e, dove il telefono ce l’ha, Wi-Fi Aware, e sulla rete Wi-Fi a cui è collegato, telefoni e computer allo stesso modo.
Non servono internet, SIM o una rete Wi-Fi. Porta i messaggi ai tuoi contatti, crittografati end-to-end come quelli
tramite il server.

Cerca solo quando **Cerca telefoni vicini** è attivo, in **Per utenti esperti** → **Vicino, senza internet**, in
**Aggiungi un contatto**: è spento finché non lo attivi, su entrambi i telefoni, e fino ad allora tutto passa dal server. Solo
**È accanto a me**, in Aggiungi un contatto, cerca anche senza, finché la sua pagina è aperta, per aggiungere un contatto.

1. Apri **Telefoni vicini** dal menu su entrambi i telefoni. La prima volta, Android chiede di trovare i dispositivi
   vicini (su Android 12 e precedenti, anche per la posizione); consentilo, o i telefoni non possono trovarsi.
2. Se non siete ancora contatti, aggiungetevi a vicenda: su entrambi i telefoni tocca **Aggiungi un contatto** e poi **È
   accanto a me**, e tocca **Le stesse · Collega** appena entrambi mostrano le stesse immagini, come in [Chat tramite un
   server](#relay). Senza un server ogni telefono dà solo le sue chiavi, e vi raggiungete solo da vicino, finché non ne
   avete uno.
3. Scegli il contatto, scrivi nella barra dei messaggi in basso e tocca la freccia di invio. Appena il suo telefono
   risponde, in cima alla chat c’è scritto **Vicino**.

- **Mentre uno spazio è aperto:** i collegamenti partono quando si apre uno spazio, qualunque schermata sia visibile, e
  si fermano quando si apre un altro spazio: se è bloccato, lo spazio continua dietro la schermata della password. Un
  messaggio da vicino appare nella schermata principale come uno arrivato tramite il server, e anche una chiamata squilla
  lì. Su Android restano attivi con Erevos in background, mentre **In background** è su **Ricevi e squilla**. Per
  risparmiare la batteria, in quel caso cerca i telefoni meno spesso: Wi-Fi Direct ogni dieci minuti, Wi-Fi Aware un
  minuto ogni cinque, e sulla stessa rete Wi-Fi ascolta gli altri venti secondi ogni due minuti. Così un telefono
  vicino può essere trovato qualche minuto dopo; i collegamenti già attivi restano attivi, e appena Erevos è visibile
  cerca con la stessa frequenza di prima.
- **Portata:** qualche decina di metri all’aperto, meno attraverso i muri.
- **Wi-Fi Aware:** più veloce, ma non tutti i telefoni ce l’hanno. Il Bluetooth funziona su tutti; con esso due telefoni si collegano anche quando solo uno vede l’altro, un minuto o due dopo. Per fermarlo,
  disattiva **Cerca con Wi-Fi Aware**, sopra **Trova Erevos sulla stessa rete Wi-Fi**.
- **La stessa rete Wi-Fi o un hotspot:** i telefoni su una stessa rete Wi-Fi, o sull’hotspot di un telefono, si
  trovano e si parlano direttamente, anche quando quella rete Wi-Fi non ha internet; anche l’app desktop. Se Android
  chiede se restare su una rete Wi-Fi senza internet, resta. Chiunque sia su quella rete Wi-Fi può capire che lì c’è
  un’app Erevos, non di chi. Il firewall di un computer deve lasciar entrare la porta 47905 (UDP e TCP). Per fermarlo,
  disattiva **Trova Erevos sulla stessa rete Wi-Fi** sotto **Per utenti esperti** → **Vicino, senza internet**, in
  **Aggiungi un contatto**.
- **Una rete Wi-Fi tutta loro (Android 10 e successivi):** senza una rete Wi-Fi in comune, due telefoni con {=Erevos}
  vicini creano una piccola rete Wi-Fi tutta loro (Wi-Fi Direct) e si parlano attraverso di essa come sulla stessa
  rete Wi-Fi: più veloce del Bluetooth, e una chiamata ci passa senza internet. Non chiede nulla; dove può, ogni
  telefono resta anche sulla sua rete Wi-Fi. Chiunque sia vicino può capire che lì c’è un telefono con {=Erevos}, e
  potrebbe entrare in quella piccola rete Wi-Fi, ricevendo solo byte sigillati. Richiede **Trova Erevos sulla stessa
  rete Wi-Fi** attivo; per fermare solo questo, disattiva **Crea una rete Wi-Fi con i telefoni vicini** sotto. È spento su ogni telefono finché non attivi **Crea una rete Wi-Fi con i telefoni vicini**: con questo, un estraneo vicino potrebbe ottenere un collegamento di rete con il telefono.
- **Su un telefono Samsung** **Cerca con Wi-Fi Aware** e **Crea una rete Wi-Fi con i telefoni vicini** sono
  disattivati finché non li attivi: mentre un’app li usa, Samsung chiede di disattivare la sua condivisione. Il
  Bluetooth e la stessa rete Wi-Fi funzionano anche senza.
- **Gli altri telefoni vicini** ricevono solo byte sigillati che non possono aprire, e solo finché il telefono del tuo
  contatto non è noto: da quel momento quello che invii va solo a lui. I messaggi vocali vanno solo a un contatto che
  si sa essere vicino. Foto e file richiedono il server.
- **Con anche un server,** ogni messaggio passa anche da lì, così niente va perso se il collegamento cade; la copia che
  arriva per seconda non viene mostrata di nuovo. Se il server non è raggiungibile, conta la copia arrivata da vicino.
- **Trasportati da altri telefoni:** quando il server non è raggiungibile e il tuo contatto non è vicino, anche i
  telefoni con {=Erevos} vicini prendono il tuo messaggio sigillato per il server del tuo contatto. Ognuno lo conserva, al
  massimo tre giorni, lo dà al massimo ad altri due telefoni che incontra, e lo consegna a quel server tramite il
  proprio server appena può; lo stesso fa il tuo. Non possono leggerlo, né capire da chi viene o per chi è: vedono solo
  l’indirizzo del server. Resta anche quando Erevos si chiude, sigillato sul telefono. I tuoi restano nel tuo spazio, e
  partono solo mentre è aperto. Il trasporto per altri è attivo finché non disattivi **Trasporta messaggi per altri**
  sotto **Per utenti esperti** → **Vicino, senza internet**, in **Aggiungi un contatto**, e solo per server su internet tramite
  TLS (wss://): uno sconosciuto vicino non fa mai raggiungere al tuo telefono, o al tuo server, uno su una rete locale
  o sul telefono stesso. I tuoi messaggi vengono trasportati dai telefoni vicini che lo hanno attivo.
- **Portati da altri telefoni:** al contrario, quando il tuo telefono non ha internet, un telefono con {=Erevos} accanto
  che ha internet, e trasporta per gli altri, prende ciò che ti aspetta sul tuo server e te lo dà da vicino. Erevos
  chiede una volta per ogni telefono così, anche per quello di un contatto, perché uno sconosciuto può passare i
  messaggi di un contatto per sembrare lui, e solo mentre è in primo piano: **Un telefono vicino a te ha internet.
  Deve portarti i tuoi messaggi?** Quel telefono sa quale coda del tuo server è la tua e quando la leggi; mai cosa
  dicono i tuoi messaggi, che apre solo il tuo telefono. Conoscendo la coda, potrebbe prendere i tuoi messaggi prima
  che ti arrivino, quindi appena il tuo telefono ha di nuovo internet passa da solo a una nuova coda e lo dice in
  silenzio ai tuoi contatti. Per le chat nascoste chiede a parte, e solo mentre sono sullo schermo, perché quel
  telefono saprebbe che c’è una seconda coda, e quindi che possono esserci chat nascoste. Mai per un server raggiunto
  solo tramite Tor. Il tuo telefono fa lo stesso per i telefoni accanto finché **Trasporta messaggi per altri** è
  attivo, mai finché passa da Tor, e da un server diverso dal suo solo dopo il tuo sì, avvisato che quel server vede
  allora l’indirizzo internet del tuo telefono.

**Perché:** un pacchetto non dice per chi è, quindi nessuno vicino può capire da esso di chi sia. Finché il telefono
del tuo contatto non risponde su un collegamento, nemmeno il tuo telefono può capire quale dei telefoni vicini sia il
suo: così i pacchetti brevi vanno a tutti, ognuno li prova, e dal primo che si apre, quel collegamento è del tuo
contatto. Un messaggio vocale, in pezzi più grandi, aspetta questo momento.

> Un messaggio da vicino si apre solo nello spazio che ha quel contatto. Uno per un altro spazio di questo telefono
> aspetta in memoria, al massimo sei ore, finché quello spazio non si apre. Uno per le chat nascoste si apre
> solo mentre sono aperte, o ricevono da chiuse, e fino ad allora aspetta allo stesso modo.

**Perché:** i collegamenti da vicino appartengono al telefono, non a uno spazio, e niente in essi ne nomina uno: quello
che arriva viene provato nelle chat dello spazio aperto, e conservato per un po’ in memoria per gli altri, mai scritto
sul telefono. Le chat nascoste li usano
anche loro, ma quello che sentono è loro: il collegamento su cui si è sentito un contatto nascosto è tenuto a parte da
quello dello spazio, solo in memoria e solo mentre quelle chat nascoste sono aperte o ricevono da chiuse, così lo spazio
non sa mai che uno dei loro contatti è vicino; e nell’aria i loro messaggi sembrano quelli dello spazio. Non portano mai
messaggi di altri, non vengono mai portate da altri, e non passano mai via LoRa{~ né via SMS}.

**Bluetooth che non si può seguire:** ciò che il tuo telefono trasmette via Bluetooth perché altri lo trovino dice
solo che vicino c’è un telefono con {=Erevos}, con un numero casuale che cambia ogni nove-dodici minuti, e da Android 8 in
poi da un indirizzo che cambia con esso. Così chi ascolta in un posto e poi in un altro non può capire che è lo stesso
telefono, almeno da Erevos. I collegamenti aperti restano aperti. I telefoni con un {=Erevos} più vecchio trovano il tuo,
e il tuo loro, come prima.

**Riposa per un po’:** per 15 minuti o un’ora Erevos non cerca nessun telefono vicino, il che risparmia batteria, e poi cerca di nuovo
da solo. **Bluetooth a lunga distanza**, all’inizio disattivato, raggiunge telefoni più lontani, più lentamente, mentre Erevos è sullo
schermo; serve attivo su entrambi i telefoni, con un Bluetooth che ne sia capace.

## Con una radio LoRa {#lora}

Con una radio LoRa Meshtastic collegata al telefono via Bluetooth o con un cavo USB-C, Erevos raggiunge un altro Erevos con una radio sulla
stessa mesh, a chilometri di distanza, senza internet: direttamente, o attraverso le radio Meshtastic che stanno in
mezzo. È disattivato finché non imposti una radio, e solo su Android.

1. Accendi la radio vicino al telefono, oppure collegala al telefono con un cavo USB-C, che la alimenta anche. Via cavo
   non si abbina nulla: Android chiede se Erevos può usare la radio; spunta **Sempre**, altrimenti lo chiede di nuovo
   ogni volta che la radio si riavvia. Se l’app Meshtastic è collegata alla radio, scollegala prima da lì: una radio si
   collega a una sola app per volta.
2. Apri **Impostazioni** → **Server e reti** → **Radio LoRa**, tocca **Trova la mia radio**, leggi quello che dice, e
   tocca la tua radio quando appare. Una radio non ancora associata chiede il suo PIN: appare sullo schermo della radio,
   oppure è 123456.
3. Una radio nuova non ha una **regione**, e senza non trasmette nulla: sceglila in **Impostazioni della radio**,
   nella stessa schermata. Erevos propone prima quella del fuso orario del telefono: controlla che sia il paese in cui
   ti trovi (EU_868 in tutta Europa). Quando il fuso orario e le impostazioni della lingua del telefono indicano
   regioni diverse, chiede in quale paese ti trovi e propone prima entrambe.
   Una radio già impostata su una regione diversa da quella del fuso orario del telefono viene segnalata, perché tu la controlli.
4. Il tuo contatto fa lo stesso con la sua, sulla stessa mesh: la stessa regione e lo stesso primo canale.
5. Scrivi come sempre. Quando il server non è raggiungibile e nessun telefono è vicino, un testo va via LoRa, e la
   riga sotto la chat lo dice. Quando il server l’ha preso, ma il tuo contatto ti ha scritto via LoRa nell’ultima ora,
   va anche via LoRa, perché potrebbe non avere internet.

- **Solo testo, e lentamente:** un messaggio va in pezzi di circa 220 byte, ognuno un secondo o due in onda, e la legge
  concede a una radio solo un certo tempo di trasmissione (nell’UE, un decimo di ogni ora). Così LoRa trasmette solo
  testi ed eliminazioni, e solo quando nient’altro lo fa. I messaggi vocali, le foto e i file aspettano nella chat,
  segnati **In attesa**, e partono da soli appena il server o un telefono vicino può riceverli; anche le chiamate hanno
  bisogno di uno dei due. Il primo messaggio a un contatto ci mette di più, perché contiene le chiavi.
- **Segni:** quando il tuo messaggio gli è arrivato via LoRa, il suo {=Erevos} lo dice anche via LoRa, quindi appare
  **✓✓**; **Letto** arriva con il suo messaggio successivo.
- **Che fine ha fatto:** tieni premuto un messaggio andato via LoRa: il suo menu dice cosa ha riferito la tua radio:
  attende sulla radio, è stato inviato, un’altra radio l’ha passato avanti, nessuna radio l’ha passato dopo tre
  tentativi, o non è stato possibile inviarlo in tempo. Solo **✓✓** dice che è arrivato sul suo telefono.
- **Anche tramite LoRa:** nei dettagli di una chat, finché la tua radio è collegata, i tuoi messaggi a quel contatto
  vanno via LoRa oltre che tramite il server, per chi spesso è senza internet. Ognuno occupa qualche secondo di
  trasmissione. Se la tua radio non è collegata quando uno parte, va via LoRa appena è collegata di nuovo.
- **Quando non arriva conferma:** un tuo testo andato tramite il server, per cui non è arrivato **✓✓** entro dieci
  minuti, va da solo anche tramite LoRa finché la tua radio è collegata, e un’altra volta a trenta minuti, a qualsiasi
  contatto; dalle chat nascoste solo finché sono aperte. Al massimo dieci testi l’ora, prima i più recenti; il suo
  menu dice allora che è andato tramite il server e tramite LoRa. Il telefono del contatto lo mostra una volta, dalla
  via arrivata prima.
- **Quando la radio si riavvia** con nuove impostazioni, ciò che attende parte da solo appena è di nuovo collegata.
- **Pezzi di scorta, e testi lunghi compressi:** un messaggio di due pezzi o più parte con pezzi di scorta dopo,
  uno ogni quattro, così l’{=Erevos} del tuo contatto ricostruisce i pezzi persi per strada, senza rimandare nulla;
  occupano un po’ più di tempo in onda. Un testo lungo parte compresso, più piccolo e senza perdere nulla, verso un
  contatto il cui {=Erevos} legge i messaggi compressi, così prende meno pezzi, o ci sta proprio; uno corto parte com’è.
- **A tutte le radio a portata:** ogni messaggio viene sentito da tutte le radio intorno, e ritrasmesso dalle radio
  Meshtastic, come fa Meshtastic. Ogni Erevos lo prova; solo quello del tuo contatto lo apre. Via LoRa non si trasporta
  niente per altri, tranne in un’uscita, vedi [Uscite](#outing).
- **Il suo nome e dove si trova:** le radio Meshtastic annunciano ogni tanto il loro nome a tutte le radio a portata, e
  dove si trovano se hanno il GPS o una posizione fissa, in chiaro. Erevos impedisce alla tua di farlo (**Tenuti
  nascosti**): imposta il suo ruolo su Client hidden, spegne il suo GPS e toglie una posizione fissa. Risponde comunque
  a una radio che chiede il suo nome, quindi dalle un nome che non dica niente di te, nell’app Meshtastic.
  **Annunciati a tutti quelli a portata** rimette il suo ruolo e il GPS, dopo un avviso; una posizione fissa si
  reimposta nell’app Meshtastic. Se la radio non mantiene le impostazioni, la schermata LoRa lo dice.
- **Resta collegata** mentre Erevos è in funzione, e si ricollega da sola quando la radio torna a portata. Una radio che non si è collegata per un’ora viene poi cercata ogni dieci minuti, anche in background, e subito quando Erevos torna in primo piano o si apre la sua schermata LoRa. **Disattiva
  LoRa** restituisce alla radio il suo ruolo e il GPS, se è collegata, poi la scollega e la dimentica. Le chat nascoste
  non passano mai via LoRa.
- **Impostazioni della radio:** oltre alla regione, **Salti** (quante volte le radio possono passarsi un messaggio, di
  solito 3), **Potenza** (**Massima consentita**, o **Più bassa**, che risparmia la batteria della radio e si sente
  meno lontano) e **Trasmissione** (spenta, la radio ascolta soltanto). Ognuna è spiegata con parole semplici sullo
  schermo. La radio si riavvia a ogni modifica e si ricollega da sola. I suoi canali restano nell’app Meshtastic.
- **Via cavo:** si collegano così le radio il cui USB è la loro porta seriale, come la Heltec T114, la RAK4631 e le
  schede ESP32-S3; le altre si collegano via Bluetooth. Via cavo, niente del collegamento passa via etere.
  Quando colleghi una radio, Android propone di aprire Erevos, sulla sua schermata LoRa; può proporlo anche per altre
  schede degli stessi produttori, dove basta **Annulla**.
- **Il suo GPS:** spento, e acceso solo durante un’uscita, così la radio tiene dove sei se il telefono tace. A una
  radio senza GPS, come la Heltec T114, lo dice invece il telefono durante l’uscita. In entrambi i casi lo dice solo
  sul canale cifrato proprio dell’uscita, ai suoi membri, mai su quello aperto.
- **Un ripetitore in alto:** per una radio di scorta lasciata su una cima o un tetto durante un’uscita: passa avanti ciò
  che sente, così gli altri arrivano più lontano, e dice solo il suo nome, una volta alla settimana. Attivalo qui,
  lasciala lì con la sua batteria, e rimettilo su **Disattivato** dopo.
- **Il firmware della radio:** per una Heltec T114 collegata via Bluetooth, **Il suo firmware** dice la versione e offre
  **Aggiorna la radio** quando ce n’è una più recente, provata con Erevos (solo su Android, mai durante un’uscita).
  Ognuna arriva con una nuova versione di Erevos, che conosce il suo pacchetto: Erevos lo prende dal suo server e lo
  controlla prima di inviarlo, così nessun server potrebbe dare alla radio un altro. Lascia la radio mentre va, e si
  ricollega dopo. Tieni il telefono accanto alla radio, entrambi carichi. Se non riesce, la radio aspetta nel suo
  bootloader: **Riprova** lo invia di nuovo da qui, o invia il firmware via cavo da un computer. Le altre radio si
  aggiornano nell’app Meshtastic o su flasher.meshtastic.org.
  Finché nessun firmware è testato con questa versione di Erevos, lo dice: non è un errore.

**Perché:** quello che una radio Meshtastic dice di sé va in chiaro, a chiunque ascolti a chilometri di distanza: il
suo nome e dove si trova potrebbero mostrare dove sei e collegare la radio a te, quindi Erevos la tiene in silenzio a
meno che tu non scelga altrimenti. E poiché la legge concede a una radio solo un certo tempo di trasmissione, LoRa è
riservata ai tuoi testi, quando nient’altro può trasmetterli, mai a quello che altri telefoni le farebbero trasportare.

> Una radio LoRa si sente a chilometri di distanza, e il suo segnale può essere seguito fino a dove si trova, che sia
> in silenzio o no. Quello che Erevos invia resta crittografato end-to-end, ma chiunque abbia una radio può capire che
> la tua trasmette, quando e quanto. Con **Annunciati a tutti quelli a portata**, chiunque abbia una radio può anche
> leggere il suo nome e dove si trova.

**Stesse impostazioni degli altri:** due radio si sentono solo con le stesse impostazioni. Nella schermata LoRa, **Mostra le mie** o **Copia le mie**
dà le tue agli altri come un codice che inizia con EREVOS-LORA, e **Incolla qui le loro** lo confronta con le tue e propone di
impostare la tua radio allo stesso modo. Chiede prima se la regione cambia. Quando un messaggio non parte via LoRa, Erevos
dice perché, come l’ha detto la radio.

## Dove sei, dal vivo {#live}

In una chat con un contatto, **+** → **Posizione** offre sotto il luogo **Oppure condividila dal vivo**: per 15
minuti, un’ora, 8 ore, o **Finché non la fermo**. Erevos invia allora dove vai ogni minuto, cifrato end-to-end, come
vanno i messaggi della chat: tramite il server, Nostr o un telefono vicino. Finché la tua radio LoRa è collegata e il
contatto è stato sentito via LoRa di recente, va anche via LoRa, ogni cinque minuti, in un piccolo pacchetto suo. Su
Android.

- **Mentre va:** si vede una notifica, con **Ferma**. Con **Finché non la fermo**, Erevos chiede una volta al giorno
  se continuare.
- **Nella chat:** una scheda sotto i messaggi fissati dice dov’è l’altro: quanto lontano e in che direzione, quanto
  più in alto o più in basso, da quanto, per quale via è arrivato, e quanta batteria ha la sua radio. **Mostra sulla
  mappa** lo mostra su una mappa tenuta sul telefono (vedi [Mappe senza internet](#maps)); senza mappa di lì, solo i
  luoghi, col nord in alto.
- **In un gruppo:** in un tuo gruppo, non pubblico, **+** → **Posizione** → **Oppure condividila dal vivo** condivide
  dove vai con ogni membro, ogni minuto, dentro i messaggi del gruppo, cifrato end-to-end con la sua chiave, mai via
  LoRa. La scheda **Mappa del gruppo** in alto mostra ogni membro che vi condivide la propria, quanto lontano, in che
  direzione e da quanto, e tutti sulla mappa; nessuno appare se non ha scelto di condividere. Uscire dal gruppo la
  ferma.
  Se qualcuno entra mentre condividi, ti viene detto, con **Interrompi la condivisione**. Un gruppo di oltre 30 altri
  non ce l’ha.
- **Chi vede dove sono:** in **Impostazioni** → **Privacy e sicurezza**, dice con chi condividi e fino a quando, e ha
  **Ferma tutto**. Il pulsante di panico ferma ogni condivisione, in silenzio.
  Mostra anche le uscite che vedono dove sei: **Ferma tutto** non le ferma, lascia l’uscita, o terminala se la guidi, in **Uscite**.
- **Le chat nascoste** condividono anche dal vivo, solo tramite le loro chat finché sono aperte, mai via LoRa; ogni
  condivisione si ferma, detto al contatto, quando si chiudono.

**Perché:** un luogo inviato una volta è vecchio dopo un minuto di cammino. Uno dal vivo va solo a chi scegli, solo
per quanto dici, cifrato end-to-end, e la domanda di ogni giorno impedisce che una dimenticata vada avanti per sempre.

> Chi riceve la tua posizione vede dove vai, ogni minuto, finché non si ferma. Via LoRa, chiunque abbia una radio può
> capire che la tua trasmette, ma non cosa né per chi.

## Uscite {#outing}

Per un’escursione, una scalata o una gita in barca dove non c’è internet: ognuno vede dove sono gli altri, tramite
radio LoRa e i telefoni vicini, cifrato end-to-end con la chiave propria dell’uscita. SOS, testi brevi, e un avviso
quando qualcuno si perde o si allontana. Su Android, meglio con una radio LoRa ciascuno (vedi [Con una radio
LoRa](#lora)).

1. Prima di partire, finché c’è internet, apri **Impostazioni** → **Server e reti** → **Uscite** → **Nuova uscita**:
   il nome, per quanto, chi viene (solo i tuoi contatti), le mappe che usa (vedi [Mappe senza internet](#maps)) e
   quale distanza è troppa.
   Oppure dal menu della schermata iniziale, **Nuova uscita**. Finché l’uscita dura, resta fissata in cima alle tue
   chat, in rosso quando si sente un SOS o parte il tuo; toccala per aprirla.
   Lì se ne vedono al massimo due; le altre in una riga che apre Uscite.
2. Ognuno riceve subito l’invito, con la chiave dell’uscita, e tocca **Ci sono**. A chi manca una delle sue mappe
   viene detto di scaricarla.
   **Pronto a partire** o **Non ancora pronto** apre un elenco su ogni telefono: le mappe dell’uscita (mai pronto finché ne manca una, è in arrivo o c’è solo in parte), dove sei (trovato negli ultimi 15 minuti), la radio se ce n’è una (collegata, regione impostata), chi è dentro e quando si è sentito qualcuno l’ultima volta, **«Sto bene» con timer**, e un invito a caricare telefono e radio, la cui batteria Erevos non può leggere.
3. Là fuori, tieni la radio collegata. Dove sei va via LoRa quando ti sei spostato di circa 100 metri, al massimo ogni
   due minuti, e ogni sei minuti quando resti fermo, così gli altri sanno che ci sei; tramite internet ogni minuto, dove
   c’è. L’uscita mostra ogni membro, quanto lontano e in che direzione, e sulla mappa.

- **SOS:** tieni premuto **SOS** per tre secondi. Va con dove sei, ogni mezzo minuto, poi ogni due minuti, finché un
  altro tocca **L'ho visto**, anche dopo la fine dell’uscita, un giorno al massimo; allora il tuo schermo dice **Il tuo
  SOS è stato visto**. Prima che il tuo telefono abbia trovato dove sei, va senza, e gli altri vedono l’ultimo punto che
  avevano di te. Accanto c’è **Chiama il 112**. I telefoni degli altri suonano una notifica come una sveglia e vibrano,
  anche bloccati, dicendo solo che un’uscita ha bisogno di loro.
- **SOS a tutti:** mentre va il tuo SOS, **SOS a tutti con una radio Meshtastic** chiede prima, poi lo invia non cifrato
  sul canale aperto delle radio a chiunque abbia una radio Meshtastic a portata: SOS, dove sei e l’ora, mai il tuo nome,
  ogni 5 minuti fino a **Ferma l’SOS a tutti**. Chiunque può leggerlo e non si può ritirare; non è un servizio di
  soccorso, e forse lo sentono in pochi. Ciò che torna su quel canale nel frattempo appare come da una radio
  sconosciuta, non cifrato, forse non vero.
- **«Sto bene» con timer:** nell’uscita, sotto **«Sto bene» con timer**, scegli **30 minuti**, **1 ora** o
  **2 ore**, e tocca **Sto bene** prima che scada il tempo. Dieci minuti prima, una notifica te lo chiede. Se non
  lo dici, il tuo telefono avvisa gli altri da solo, con dove sei, anche via LoRa, e i loro telefoni suonano come una
  sveglia; accanto a te vedono che non l’hai detto, e il tuo ultimo posto è sulla mappa. Toccare **Sto bene** dopo dice
  loro che stai bene. Solo sul tuo telefono; **Disattivato** lo ferma.
- **Il percorso:** finché dura un’uscita, il tuo telefono tiene dov’è andato, solo il proprio percorso, cifrato nello
  spazio e non inviato da nessuna parte. Quando l’uscita finisce, o la lasci, Uscite chiede se tenerlo: **Tienilo** lo
  tiene, cifrato, in **Percorsi tenuti**, dove **Mostra** lo disegna sulla mappa ed **Elimina** lo elimina; **Elimina**
  nella domanda lo elimina subito. Senza risposta entro 7 giorni, viene eliminato. I percorsi tenuti vanno nei backup
  dello spazio.
- **Mappe da telefono a telefono:** là fuori senza internet, un membro che ha le mappe dell’uscita tocca **Dai le
  mappe** accanto; gli altri sulla stessa Wi-Fi, o sull’hotspot di quel telefono, prendono da soli le mappe che
  mancano loro, da telefono a telefono, senza server, cifrate end-to-end con una chiave solo per i membri
  dell’uscita, e ogni mappa è controllata prima di essere tenuta. Una mappa arrivata così è tenuta per l’uscita, come
  una scaricata per essa. **Smetti di dare** la ferma; si ferma anche alla fine dell’uscita. Su Android e nell’app
  desktop.
- **Testi brevi:** fino a 160 byte ciascuno (in greco, circa 80 lettere), con quelli rapidi: **Sto bene**,
  **Aspettatemi**, **Torno indietro**, **Ho bisogno di aiuto**, **Qui**. Il **Pronti?** del capo chiede a tutti, che
  rispondono con un tocco.
- **Perso o lontano:** chi non si sente da oltre 15 minuti è detto **non sentito da oltre 15 minuti**, chi è più lontano
  di quanto l’uscita consente **più lontano del consentito**, con una notifica. Quindici minuti prima della fine, ognuno
  riceve anche una notifica. Accanto a ogni membro, **ti ha sentito … minuti fa** dice quando il suo telefono ha detto
  l’ultima volta di aver sentito il tuo.
  Un telefono che non ha ancora trovato dove si trova dice comunque ogni pochi minuti che c’è: appare **si sente, senza
  posizione**, non perso.
- **Tempo in onda:** l’uscita dice quanto dell’aria di quest’ora ha usato la tua radio. Oltre la metà, le posizioni
  vanno più di rado; verso la fine vanno solo posizioni e SOS, e i testi aspettano che l’aria si liberi.
- **Chiedi alla sua radio:** quando il telefono di un membro tace, **Chiedi alla sua radio dove si trova** interroga la
  sua radio sul canale proprio dell’uscita, una volta che il suo telefono ha detto qual è la sua radio. Risponde con
  dove le ha detto per ultimo il telefono, o dove l’ha trovato il suo GPS, preso solo se più recente di quanto arrivato
  dal telefono.
- **Questo telefono è la base:** un telefono lasciato dove c’è internet, con una radio, porta l’uscita tra LoRa e
  internet, così vede anche chi è a casa. Il telefono di un membro con una radio porta inoltre via LoRa ciò che gli è
  arrivato da un telefono vicino. Nient’altro viene portato. I telefoni della base e del capo tengono gli ultimi testi,
  gli SOS non ancora visti, le loro risposte e il tempo in più, per un’ora, al massimo 8, e li rimandano via LoRa a un
  membro che si risente dopo 10 minuti di silenzio; mai vecchie posizioni.
- **Per finire:** il capo ha **Più tempo**, che arriva via LoRa anche a chi è senza internet, e **Termina l'uscita per
  tutti**; gli altri **Lascia l'uscita**, e il capo lo sa. Dove sei smette allora di partire, e quando il suo tempo
  finisce. **Interrompi la condivisione** nella notifica della tua posizione ferma ciò che va alle chat; l’uscita vede
  ancora dove sei finché non la lasci.

**Perché:** lontano da internet, un telefono da solo non può dire dov’è il suo padrone. Una radio LoRa arriva a
chilometri, e la chiave propria dell’uscita tiene ciò che dice per i suoi membri.

> Chiunque abbia una radio può capire che delle radio trasmettono, quando, quanto e più o meno da dove, ma non chi né
> cosa. Il telefono lasciato come base vede tutto dell’uscita, come un membro.

## Mappe senza internet {#maps}

Una mappa tenuta sul telefono mostra dove sono i tuoi contatti quando non c’è internet: nella posizione dal vivo e in
un’uscita. **Impostazioni** → **Server e reti** → **Mappe senza internet**, nell’app su un telefono.

- **Da scaricare:** le mappe che offre il server di Erevos, fatte da OpenStreetMap, con strade, sentieri, fiumi, luoghi e vette, i nomi nella tua lingua dove OpenStreetMap li ha.
  **Scarica** ne prende una a pezzi; se si ferma, **Scarica di nuovo** riprende da dove si era fermata. Ciò che arriva
  è controllato con l’elenco, e cancellato se non è la mappa che dice l’elenco.
- **Nuova mappa:** **Nuova mappa** apre i continenti; scegline uno, poi un paese, poi una sua regione, fermandoti dove
  vuoi, oppure cerca un paese, una regione o una città e scegli quanto intorno. La ricerca si fa in un elenco sul
  telefono, quindi ciò che scrivi non lo lascia mai. Il server dice quanto è grande la mappa a ogni dettaglio (**Ogni
  strada e sentiero**, **Strade e paesi**, **Solo strade principali e città**), taglia quella che scegli dalla mappa del
  mondo quando la chiedi, e la cancella un’ora dopo che è sul tuo telefono, o un giorno dopo il taglio. Il server sa
  quale luogo scegli, e quanti dettagli, appena lo scegli, anche se non lo scarichi; con Tor, non il tuo indirizzo.
- **Solo una zona:** **Solo una zona** accanto a una mappa la mostra dal server, un pezzo alla volta: spostala finché
  la croce è dove vai, scegli da **25 km** a **150 km** intorno, e **Quanto spazio serve** dice la dimensione;
  **Scarica** scarica e tiene solo quel quadrato, con il nome che gli dai, non tutto il paese. Il server vede quale
  zona scarichi; tramite Tor non vede chi. Se si interrompe, ricomincia.
- **Con dati mobili** Erevos chiede prima, con la dimensione della mappa: **Scarica ora** o **Aspetta il Wi-Fi**.
- **Tramite Tor:** l’elenco e le mappe arrivano tramite Tor, così il server non vede il tuo indirizzo internet (vedi
  [Tramite Tor](#tor)). In ANONYMOUS e INVISIBLE sempre.
- **Sul telefono:** le mappe tenute e lo spazio che occupano; ognuna si può cancellare, e scaricare di nuovo più
  tardi.
- **Tenute cifrate:** ogni mappa e il loro elenco sono cifrati sul telefono, con una chiave nell’archivio sicuro del
  telefono stesso, non con la tua password: chi può aprire Erevos le vede, ma ciò che ne resta sul telefono dopo il
  pulsante antipanico non si apre mai, perché cancella prima la chiave. Le chat nascoste vedono le stesse mappe, e non
  ne scaricano né cancellano mai.
- **Aspetto della mappa:** **Solito**, **Per camminare** (i sentieri rossi e più larghi, e già da più lontano, le cime con la loro altezza prima) o **Grigio semplice** (solo grigi, l’acqua resta blu), per tutte le mappe; anche accanto a una mappa che riempie lo schermo. Da vicino, vie e strade hanno il loro nome lungo di esse, e un’autostrada senza nome il suo numero.
- **Rilievo:** curve di livello e pendii ombreggiati, disegnati nella mappa. In **Nuova mappa**, sotto le dimensioni, **Quanto spazio serve** chiede quanto è grande per il posto scelto, e **Scarica** lo prende; accanto a una mappa tenuta, **Rilievo** lo chiede per l’area di quella mappa. È tenuto a parte, nell’elenco come **Rilievo:** e il posto, e disegnato in ogni mappa del posto: linee ogni 100 m, ogni 20 m da vicino, l’altezza scritta su una ogni cinque. Il server lo fa dalle altezze che Mapterhorn raccoglie da fonti aperte, e sa il posto come per una nuova mappa; con Tor, non il tuo indirizzo.
- **Dove non c’è:** sotto una posizione dal vivo, una mappa del gruppo o un’uscita, **Trova una mappa** chiede al server
  il suo elenco, solo allora, e offre la mappa più piccola che ha il posto, con la sua dimensione.
- **Per un’uscita:** appena ci sei, le mappe scelte da chi la guida arrivano da sole, qualche minuto dopo, con il Wi-Fi,
  fino a 200 MB in tutto; altrimenti l’uscita dice **Mappa: manca** con la dimensione, e **Scarica ora**. Queste si
  cancellano un mese dopo la fine dell’uscita, a meno che non le abbia scaricate tu.
- **Sulla mappa:** trascinala per spostarla, **+** e **−** per avvicinarti o allontanarti. Il credito ai contributori
  di OpenStreetMap si vede su di essa.

**Perché:** caricare una mappa da internet dice al suo server dove guardi. Una mappa sul telefono funziona senza alcun
internet, e le mappe sono uguali per tutti, quindi scaricarne una dice solo che questo telefono l’ha presa. Una mappa tagliata quando la chiedi dice al server quale luogo hai scelto e quanti dettagli, e con Tor non il tuo indirizzo.

## Chat tramite un server {#relay}

Il server tiene code a senso unico: ogni telefono ha la sua coda, e chiunque abbia il suo **link
di contatto** può lasciarvi dei messaggi. Il server non ha account, nomi o numeri di telefono, e non può leggere i
messaggi: sono crittografati end-to-end, e solo i due telefoni hanno le chiavi. Ogni telefono può usare un suo server: un
messaggio a un contatto su un altro server viene sigillato per il suo e consegnato al tuo, che lo passa oltre, così il
suo server non vede mai l’indirizzo del tuo telefono. Un telefono senza server riceve un posto su quello del suo
contatto, vedi **Nessun server tuo** più sotto.

**Perché:** con le code e senza account, nessun server ha un elenco di chi conosce chi, e nessuno ha bisogno del tuo
numero di telefono o della tua email per raggiungerti: chi ha il tuo link di contatto può scrivere nella tua coda, e
solo tu la leggi.

1. Nella schermata principale, tocca **Aggiungi un contatto**. Finché manca qualcosa, in alto **Come ti colleghi ora** dice in
   parole semplici come ti raggiungono i tuoi contatti: tramite il tuo server, tramite Nostr senza server, o solo da
   vicino; quando tutto funziona, non viene mostrato. Con un server, un campo in cima trova un contatto per nome o
   aggiunge un link incollato lì. Poi viene una domanda, **Come vuoi collegarti con qualcuno?**, e ogni risposta apre una pagina a
   sé: **È accanto a me**, **È lontano** e **Ho il suo codice**, come in 4–6 sotto. Le prime due sono quelle grandi; **Ho il suo codice** si apre da **Incollalo**, nella riga **Ti hanno dato un codice o un link?** sotto di esse, e il modo di collegarsi, la cifratura e i percorsi vengono scelti da soli. Tre piccoli pulsanti sotto aprono il
   resto: **Il mio link**, **Contatti bloccati** e **Per utenti esperti**, dove sono le impostazioni del server stesso,
   e un telefono che non ha ancora un server ne ha uno in più, **Non ho un invito**, che apre la stessa pagina;
   **Impostazioni** → **Server e reti** → **Server** apre Aggiungi un contatto con queste impostazioni aperte.
2. In **Per utenti esperti**, scrivi l’**Indirizzo del server**: \`ws://<indirizzo del computer>:7879\` per un server sulla tua
   rete, o \`wss://relay.example.org\` per uno su internet. Aggiungi il **Token** se il server lo richiede.
3. Erevos crea da solo la tua coda sul server, qualche secondo dopo, e dice **Coda sul server creata**: funziona tutto, testi, foto, messaggi vocali,
   chiamate e gruppi, e **Come ti colleghi ora** scompare, perché non manca nulla. Se non ci riesce, la nota dice perché; **Crea la mia coda sul server**, sotto l’indirizzo, riprova.
4. **È accanto a me**, per qualcuno che ti sta vicino: su entrambi i telefoni, toccate **Aggiungi un contatto** e poi **È
   accanto a me**. I due telefoni si trovano da soli, via Bluetooth o sulla rete Wi-Fi che condividono, e ciascuno mostra **È
   stato trovato un telefono** con sei immagini. Guardate entrambi gli schermi: quando le immagini sono le stesse,
   nello stesso ordine, ciascuno tocca **Le stesse · Collega**, e siete contatti, senza server, senza internet e senza
   digitare nulla. **Non sono le stesse** lascia da parte quel telefono. Le immagini vengono da una chiave che i due telefoni
   creano tra loro, così un telefono che si mettesse in mezzo ne mostrerebbe a ciascuno di diverse; ogni telefono dà
   il suo link di contatto solo dopo che il suo proprietario ha detto sì, cifrato con quella chiave. La pagina cerca
   telefoni solo finché è aperta, anche con **Cerca telefoni vicini** spento, che resta spento; nelle chat nascoste e
   nella web app non cerca nulla. Sotto **Se non viene trovato** la pagina ha gli altri modi per qualcuno che ti sta
   vicino: un codice QR per la sua fotocamera, che è un invito dove il tuo server lascia invitare questo telefono, e
   altrimenti il tuo link di contatto; **Mostra un codice di 8 cifre**, che l’altra persona digita come in 6;
   **Scansiona il suo** e **Digita il suo codice**, per il suo; e, su Android, **Niente {=Erevos} sul suo telefono?**,
   che le dà l’app stessa. Il codice QR lì appare piccolo; un tocco lo mostra grande.
   Ogni telefono mostra, al posto di **È stato trovato un telefono**, il nome che l’altra persona si è data, e con più
   telefoni accanto a te **Chi è accanto a te?** li elenca prima: un telefono dice il suo nome, cifrato, solo ai
   telefoni accanto che hanno questa pagina aperta, e un nome non prova nulla, le immagini sì. Un contatto aggiunto
   con le immagini è **Verificato** fin dall’inizio, e **Siete collegati** lo dice; aggiunto in altro modo dice
   **Aggiunto**, e i dettagli della chat dicono **Aggiunto · non ancora verificato** sotto **Codice di sicurezza**
   finché non lo controlli di persona.
   La chat con qualcuno aggiunto così chiede una volta, sopra i messaggi, **È davvero …?**: **Controlla ora** apre il codice di sicurezza e il codice da fotografare, **Non ora** toglie la domanda per sempre. Se dopo un po’ non compare nessun telefono, **L’altro telefono non è stato
   trovato** dice che cosa probabilmente non va, con **Cerca di nuovo** e **Collega con un codice QR**.
5. **È lontano**, per qualcuno che non è con te: la pagina crea un invito, un link per una persona, dentro un messaggio
   pronto da inviare. Tocca **Invia l’invito** e scegli l’app con cui parte (in un browser e su un computer, **Copia
   l’invito**), oppure **Il codice QR dell’invito** per mostrarlo come codice. L’altra persona tocca il link: con
   {=Erevos} sul suo telefono si apre lì, e senza il link le mostra prima dove prenderlo. Il suo telefono entra poi nel
   tuo server con un accesso tutto suo, senza digitare nulla, e siete contatti. La pagina dice a che punto si è,
   **L’invito è pronto**, **In attesa che lo apra**, **Siete collegati**, e intanto puoi lasciarla: appena il suo
   telefono è entrato, compare nelle tue chat. Altro sugli inviti in Invitare qualcuno di nuovo, più sotto. Dove
   questo telefono non può creare un invito, ancora senza server, nelle chat nascoste o su un computer collegato, la
   pagina dà invece il tuo link di contatto da inviare: l’altra persona lo apre in {=Erevos}, o lo incolla in **Ho il suo
   codice**. Sulla pagina il link nel messaggio appare accorciato, senza la parte centrale; ciò che viene inviato,
   copiato o mostrato come codice QR è sempre il link intero. Sotto, **Siete al telefono adesso?** ha **Mostra un
   codice di 8 cifre**: di’ le cifre durante la chiamata, l’altra persona le digita come al punto 6, e siete subito
   contatti, senza inviare alcun invito. Serve a entrambi {=Erevos} aperto e internet, e resti su questa pagina finché non le ha digitate.
6. **Ho il suo codice**, per ciò che l’altra persona ti ha dato. Digita le 8 cifre che il suo telefono mostra in
   **È accanto a me** o in **È lontano** → **Mostra un codice di 8 cifre**, accanto a te o dette al telefono: allora ogni telefono ha
   l’altro come contatto. Il codice non lascia mai i telefoni: si dimostrano l’un l’altro di conoscerlo, e i loro link
   di contatto partono cifrati con una chiave che solo lo stesso codice dà. Si incontrano su server Nostr pubblici, che
   non vedono né il codice né i link, e chi tira a indovinare ha 3 tentativi prima che il codice si chiuda. Un codice
   dura 10 minuti. Sotto le cifre, incolla il suo link di contatto o il suo invito nel campo e tocca **Aggiungi**,
   oppure tocca **Scansiona il suo codice QR** e fotografa il codice QR sul suo schermo, o **Da una foto del suo
   codice QR** per uno screenshot o una sua foto che ti ha mandato. Erevos lo legge e lo aggiunge subito. Su un
   computer, su Sailfish OS e nella web app **Scansiona il suo codice QR** chiede una foto; su iPhone offre anche la
   fotocamera. Su Android apre lo scanner di Erevos: tieni il codice dentro la cornice e viene letto appena si vede, senza scattare foto né aprire la fotocamera di un’altra app; il pulsante della luce aiuta al buio. Lo stesso scanner si apre ovunque Erevos ti chieda di scansionare o fotografare un codice QR con la fotocamera. Puoi anche mettere **Scansiona QR** tra le impostazioni rapide del telefono: apre subito lo scanner, e ciò che legge va solo dove lo mandi, in Chat con me stesso o a uno dei tuoi contatti {=Erevos}, mai a un’altra app; lo apre anche un link erevos://scan. Su Android, il codice di una rete Wi-Fi offre **Connettiti a questa rete Wi-Fi**, da Android 11: la schermata di Android stesso chiede prima di aggiungerla, ed Erevos non ne tiene nulla; un luogo (geo:) si vede sulla mappa di Erevos; un evento del calendario offre **Aggiungi ai promemoria**, come un file di calendario. Anche le chat nascoste hanno questa pagina.
7. **Il mio link**, sotto le tre, è il codice QR e il link di contatto di questo telefono. Fai scansionare il codice
   all’altro telefono con la fotocamera, poi apri il link in {=Erevos}. La schermata **Aggiungi un contatto** mostra cosa
   contiene: tocca **Aggiungi alla chat** solo se l’hai scansionato tu stesso. **Aggiungi e collega a uno dei miei
   contatti** aggiunge anche lui, collegato al contatto che scegli, di cui la chat prende il nome. Il codice è corto,
   così qualsiasi fotocamera lo legge. Chi lo scansiona risponde con il proprio link di contatto, e poi questo
   telefono gli scrive per primo. Il codice è nuovo ogni volta che si apre la pagina, e vale una volta: il primo che
   lo scansiona diventa subito un contatto; chi lo scansiona dopo, o prende il link che condividi, scrive prima una
   richiesta di messaggio. **Codice QR grande, senza internet** mostra invece il codice intero, che funziona vicino
   senza internet, e **Codice QR piccolo** torna indietro. **Condividi**, sotto, invia un link corto che qualsiasi app
   lascia toccare; su Android apre {=Erevos}, che chiede prima di accettarlo. Per aggiungere qualcuno con il suo codice
   QR di contatto, il tuo telefono ha prima bisogno di un server. Questo codice QR funziona solo se entrambi i telefoni
   hanno un server, come dice la pagina: altrimenti usa **È accanto a me**, o un invito da **È lontano**. **Scansiona il
   suo** e **Da una foto del suo codice QR**, sotto, leggono da qui il codice dell’altro telefono. Lo stesso vale per
   contatto: finché è mostrato il codice di contatto piccolo e l’NFC è attivo su Android, l’altro telefono lo prende
   se appoggi il suo retro al retro del tuo. Funziona solo con Erevos in primo piano, non in background, e mai con il
   codice QR grande. Su Android, finché un codice QR di Erevos si vede per essere scansionato, qui o in qualsiasi altro punto di Erevos, lo schermo resta acceso e luminoso al massimo, fino a 3 minuti, così l’altra fotocamera lo legge subito; quando il codice si chiude, lo schermo torna come lo imposta il telefono.

**Tocca i telefoni**, su Android o Sailfish OS con NFC, viene per primo in **Aggiungi un contatto** quando questo telefono può farlo. Toccalo su entrambi i telefoni e tienili schiena contro schiena, sbloccati, per 2-3 secondi: con un tocco ciascuno dà all’altro il suo link di contatto, e ciascuno aggiunge l’altro già **Verificato**, come con le immagini di **È accanto a me**. Risponde solo un telefono con quella pagina aperta, solo mentre Erevos è in primo piano con lo schermo sbloccato, e per 10 minuti al massimo. Con l’NFC spento, **Accendi l’NFC** apre le impostazioni del telefono. Due telefoni con Sailfish OS hanno entrambi bisogno di Sailfish OS 5. **Oppure scansiona un codice QR**, sotto, è per un iPhone, un computer, o quando l’NFC non prende. Dopo i 10 minuti, **Tocca di nuovo** lo fa ripartire. Un tocco prova solo che un telefono era a pochi centimetri dal tuo, quindi tocca solo il telefono che vedi nella sua mano. I dettagli della chat dicono allora **Verificato col tocco** sotto **Codice di sicurezza**. Se li separi troppo presto, il telefono che ha preso il suo ma non ha potuto dare il tuo lo dice: toccali di nuovo.

Qualunque modo tu scelga, finisce su **Siete collegati**: la sua immagine, **Il suo nome nelle tue chat**, che il suo
telefono può aver detto e che puoi cambiare, e **Scrivi un messaggio** o **Aggiungi un’altra persona**. La nuova chat
appare nella schermata principale con il nome **contatto** e i primi caratteri della sua chiave, finché non ha un
nome: **Rinomina** nei suoi dettagli gliene dà uno. Subito dopo averlo aggiunto qui, **Collega a uno dei miei
contatti** sotto l’avviso che è stato aggiunto ti lascia scegliere invece uno dei tuoi contatti (**Non ora** lo lascia
così): la chat prende il nome di quel contatto, se non ne ha uno suo, e la scheda del contatto mostra la chat. Le chat
nascoste offrono solo i loro contatti, mai quelli del telefono. Basta che un telefono aggiunga l’altro: aggiungere un
link avvia una conversazione crittografata e dice all’altro telefono come rispondere, così elenca la chat la prossima
volta che controlla la sua coda, cosa che fa ogni pochi secondi.

**Che cosa vede il server di una chat:** tutti i tuoi contatti scrivono nella tua unica coda. Appena ogni telefono ha
ricevuto un messaggio dall’altro, ogni messaggio tra loro viene sigillato un’altra volta per il telefono a cui va, con
una chiave che quel telefono ha dato dentro la chat, così per il server ognuno è fatto di byte casuali di una tra poche
dimensioni, e non può capire da essi a quale conversazione appartengano. Il primo messaggio di una chat, e quelli
inviati prima che arrivi la risposta, lo mostrano ancora. Il server vede comunque quale indirizzo deposita ogni
messaggio, e quando. E ognuno dice al server, in un byte che legge, che cosa trasporta: un messaggio che qualcuno legge,
una comunicazione tra telefoni (che un messaggio è arrivato o è stato letto, la scrittura in corso, l’essere online, le
reazioni, nuove chiavi), o una chiamata che squilla. Così il server vede quali sono messaggi, e quando inizia una
chiamata, che le notifiche siano attive o no: è così che l’avviso di una web app chiusa può contarli, e l’avviso delle
chat nascoste chiuse.

### Modi per entrare nel server

Un server che richiede un token fa entrare un telefono in quattro modi. Ogni modo finisce con un token tutto del telefono
lì, così chi gestisce il server può togliere un singolo telefono da solo.

- **Un posto aperto:** un server che li dà, come quello di LPHL, dà da solo un posto a un telefono che lì non ne ha uno,
  senza invito e senza account. Al primo avvio, a passi finiti, Erevos ne prende uno sul server di
  LPHL e ci crea la tua coda (vedi [Per iniziare](#start)); **Usa il server di LPHL**, nella schermata principale di uno
  spazio senza server e senza chat, ne prende uno anch’esso. Il telefono fa il suo token da solo e dà al server solo il
  suo SHA-256. Un posto così è per le tue chat: non può invitare né prestare posti. Ogni giorno può creare 20 code, far
  passare dal server 300 MB di file, ciascuno di 100 MB al massimo, prendere 30 volte ciò che serve a una chiamata tramite il server e inviare 5000
  messaggi ad altri server: oltre uno di questi limiti, Erevos lo dice, e si riprende il giorno dopo. Allo stesso tempo
  può avere 8 MB di messaggi in attesa e 20 tenuti per dopo, e tutti i posti aperti insieme occupano al massimo la metà
  di ciò che il server tiene di ciascuna cosa, e dei file, così da non riempirlo mai per tutti. Il server di LPHL ne dà
  3000 al massimo, 300 al giorno e 5 al giorno a uno stesso indirizzo internet (uno IPv6 conta con tutta la sua rete,
  dai suoi primi 48 bit), e toglie quello il cui telefono non si è collegato da 100 giorni, o da 30 se non si è mai più
  collegato dopo il giorno in cui è stato creato; un altro server ne dà 1000, 100 e 3, e ne toglie uno dopo 60 giorni, o
  7, a meno che chi lo gestisce non abbia scelto altro. Se toglie il tuo, Erevos lo
  chiede di nuovo da solo, con lo stesso token, la prossima volta che raggiunge il server: la tua coda, i link e i
  contatti restano com’erano, perché il server tiene le code per mesi. Conta gli indirizzi solo per il giorno, in
  memoria, e non li annota mai. Quando non ne dà nessuno, la schermata principale dice perché, sopra i due modi per
  aggiungere qualcuno o sopra le chat, con **Riprova** e **Altro server**, ed Erevos riprova a ogni apertura.
- **Un invito:** un codice QR o un link da un telefono già sul server (vedi Invitare qualcuno di nuovo più sotto). Niente
  da scrivere, e siete subito contatti.
- **Un account:** **Accedi con LPHL**, quando il server lo offre (vedi Accedere al server più sotto). Qualsiasi account
  LPHL può farlo, su un massimo di 10 telefoni.
- **Il token del server:** l’unico token condiviso, da chi gestisce il server, scritto in **Token**. Erevos lo scambia
  subito, da solo, con un token tutto del telefono, con il nome che lì dai a te stesso negli inviti (\`phone\` se non
  hai dato un nome), lo dice, e da allora usa solo quello. Così anche questo telefono può invitare. Serve un server che
  accetti inviti, successivo a Erevos 3.1.0; con uno più vecchio, o con uno che non accetta inviti, il telefono tiene il
  token del server e non può invitare.
- **I limiti:** un telefono può avere 5 inviti in attesa insieme e farne 10 al giorno (il giorno secondo l’UTC); ognuno
  è per un telefono e dura 7 giorni. Il server fa entrare in tutto 100 telefoni su invito, contando anche gli inviti
  ancora in attesa, a meno che il suo gestore non abbia scelto diversamente. I telefoni entrati con un account o con il
  token del server non contano in quei 100: il server dà un token tutto loro a 50 telefoni al giorno entrati con il suo
  token, e un account ha 10 telefoni. Il server serve 512 connessioni insieme, chiunque siano, a meno che il suo gestore
  non abbia scelto diversamente.
- **Togliere un telefono:** chi gestisce il server cancella la sua riga nel file dei token del server: non può più usare
  il server, mentre i telefoni che ha invitato tengono il loro. Se ha mai avuto il token del server, cambia anche quel
  token, così non può tornare con quello. I telefoni con un token tutto loro continuano come sono: solo un telefono che
  ha ancora scritto il vecchio token (non aperto da allora, o con un {=Erevos} più vecchio) ha bisogno di quello nuovo.
- **Le chat nascoste** tengono il token del server scritto per loro: scambiarlo nello stesso momento di quello dello
  spazio mostrerebbe al server che sono di questo telefono. Quando il token del server cambia, scrivi quello nuovo nel loro
  **Per utenti esperti**.

**Perché:** il server dà a ogni connessione un suo thread, quindi ne serve solo un certo numero insieme; e aggiunge solo
un certo numero di righe al giorno per i telefoni entrati con il suo unico token, così un token finito dove non doveva
non può riempire il suo file dei token. I posti aperti sono contati allo stesso modo, perché nessuno possa prenderli
tutti, e uno che non dà alcun accesso non può far entrare altri.

### Invitare qualcuno di nuovo

Un codice QR o un link fa entrare qualcuno di nuovo: il suo telefono entra in {=Erevos} sul tuo server, con un accesso
tutto suo, senza scrivere nulla, e siete subito l’uno contatto dell’altro, senza richiesta di messaggio.

- **Per invitare:** nella schermata iniziale, tocca **Aggiungi un contatto** in basso, poi
  tocca **È lontano**. L’invito viene creato subito e compare dentro un messaggio pronto da inviare: tocca **Invia
  l’invito** e scegli l’app, oppure tocca **Il codice QR dell’invito** e faglielo scansionare con la fotocamera del suo
  telefono. **Per chi è?**, sotto, apre due campi, il suo nome nelle tue chat e **Il tuo nome, per quella persona**:
  compilali, oppure lasciali vuoti entrambi. Riaperto finché nessuno l’ha preso e gli resta almeno un giorno, mostra
  lo stesso invito, quindi non consuma nessuno dei 5 in attesa né dei 10 al giorno; **Invita un’altra persona** ne
  crea uno nuovo, e **Ritira questo invito** chiude il suo link finché nessun telefono l’ha preso. È per una persona,
  per 7 giorni, o meno se l’invito al server finisce prima. Chi lo prende per primo lo ha, quindi dallo solo a quella
  persona. I primi messaggi tra voi si aprono con chiavi fatte solo per quell’invito, che Erevos cancella 3 mesi dopo la sua fine: dopo, nemmeno chi entra in seguito in possesso di uno dei telefoni può aprirli. Per qualcuno che ti sta vicino, anche **È accanto a me** mostra un invito così come codice QR. Su un telefono
  Android con l’NFC attivo puoi anche darlo per contatto: appoggia il retro del suo telefono al retro del tuo mentre
  il codice è mostrato, e il suo telefono apre il link da solo, in {=Erevos} se è installato, altrimenti sulla pagina web
  di {=Erevos}, che offre {=Erevos}. Se l’NFC è spento, la pagina ti dice di attivarlo nelle impostazioni di Android.
- **Per entrare:** tocca il link che ti ha mandato, oppure scansiona l’invito con la fotocamera e apri il link in
  Erevos: apre **Un invito su {=Erevos}**, e tocchi **Accetta e inizia la conversazione** solo se è arrivato da quella persona. Dentro Erevos,
  anche **Ho il suo codice** in **Aggiungi un contatto** accetta un invito: tocca **Scansiona il suo codice QR** e fotografa
  l’invito sul suo schermo, o **Da una foto del suo codice QR**, o incolla il link nel campo lì e tocca **Aggiungi**.
  Erevos prende un accesso tutto suo al suo server e una coda lì, la aggiunge e dice **Benvenuto su Erevos**. Il suo
  primo messaggio lo dice al suo telefono, che aggiunge subito questo come contatto, con il nome che ha scritto.
- **Gli altri modi per entrare:** in **Aggiungi un contatto**, **Per utenti esperti** apre gli altri, per chi li cerca: **Accedi
  con LPHL** fa accedere questo telefono al server di LPHL con un account LPHL, nel browser (vedi Accedere al server più
  sotto), e poi aggiungi i tuoi contatti con i loro inviti o link; **Inizia senza server**, come in Senza nessun server,
  in Tramite Nostr; e le impostazioni del server, come in 1–3 sopra. Un invito è il modo più semplice per entrare, e
  sul server un telefono invitato ha solo un nome di lettere e cifre a caso.
- **Un server tuo:** nella stessa schermata, sotto **Dove aspettano i tuoi messaggi**, **Ho un server mio** prende l’indirizzo di un server che è tuo, o della tua famiglia, del tuo gruppo o del tuo lavoro, e il codice che ti hanno dato per esso (il token del server; lascialo vuoto se il server non ne ha). **Connetti** lo prova subito, e non viene tenuto nulla se il server non risponde. Finché questo telefono non ha ancora un server, anche **Non ho un invito** in **Aggiungi un contatto** apre questa schermata.
- **Un altro server:** sotto **Accedi con LPHL**, **Il mio account è su un altro server…** prende l’indirizzo di un altro server,
  come te l’ha dato chi lo gestisce, ad esempio relay.example.org: la scheda accede allora lì, col nome degli account
  che quel server accetta, o dice che non offre l’accesso, e allora chi lo gestisce può darti un invito. **Torna a**
  riporta quello di LPHL.
- **Cosa deve permettere il tuo server:** l’accesso tutto suo è un invito al tuo server (vedi Inviti al server più
  sotto), quindi arriva solo da un telefono con un token tutto suo su un server che accetta inviti. Conta tra i tuoi
  inviti, con un nome di lettere e cifre a caso, e resta anche quando il tuo se ne va. Un telefono con l’unico token
  condiviso del server lo scambia prima con uno tutto suo (vedi Modi per entrare nel server sopra); dove il server non lo
  fa, non crea nessun invito: prima accedi al server (sotto il **Token**, in **Per utenti esperti**), o prendi un
  invito per il server. Quando il tuo server non accetta inviti, l’invito vi rende comunque contatti, e il suo telefono
  usa il tuo server solo come glielo permette il tuo link di contatto, come in Nessun server tuo più sotto. Un invito
  così si apre solo su un telefono che ha già {=Erevos}.
- **Un telefono che ha già un server** tiene il suo: l’invito aggiunge solo te, e siete subito contatti lo stesso.
- **Che cosa viene conservato:** il tuo telefono conserva il segreto di ogni invito e il nome per quella persona,
  sigillati nello spazio, finché non viene usato o finiscono i suoi 7 giorni, al massimo 20 insieme. Sul server non c’è
  niente di tutto questo, tranne l’invito al server.
- [~] **Via SMS, a chi non ha ancora {=Erevos}:** su Android, la scheda di un contatto che non è in Erevos ha **Invita via
  SMS**. Scrive un SMS al suo primo numero con un link breve, nell’app per gli SMS (quella di Erevos quando è l’app per
  gli SMS del telefono), che puoi inviare o no. La pagina del link sul server web di LPHL gli offre {=Erevos} (l’app
  Android, o la web app su iPhone) e poi vi apre l’invito; nella web app su iPhone, incolla il link sotto **Ho un
  invito**. Tocca **Accetta e inizia la conversazione**: il suo telefono entra nel tuo server come sopra e risponde al tuo attraverso di esso, il
  che lo aggiunge, collegato a quel numero e con il nome della scheda. Il suo primo messaggio, che parte da solo, fa di
  te un suo contatto, con il nome che hai dato a te stesso nel tuo ultimo invito. L’invito sta dopo il **#** nel link,
  che non viene mai inviato a nessun server web, ma l’operatore telefonico vede l’SMS, come ogni SMS: quindi è per una
  persona, per due giorni, e quando i due giorni finiscono senza che nessun telefono l’abbia usato, il tuo telefono
  ritira il suo invito al server. Serve un server che lasci invitare il tuo telefono, come sopra.
- [~] **Parla in {=Erevos}, da un numero o un contatto:** su Android, il menu di un numero nel **Telefono** (sulla tastiera, in
  **Recenti**, **Preferiti** e nella **Segreteria**), una conversazione SMS tenuta premuta nell’elenco o il suo **⋮**, e la scheda
  di un contatto hanno **Parla in {=Erevos}**. Se uno dei tuoi contatti {=Erevos} ha quel numero, si apre la sua chat; se
  ce l’hanno in più d’uno, chiede chi. Altrimenti offre **Invita via SMS**, come sopra, o **Scegli dalle mie chat
  {=Erevos}** se c’è già, e allora il numero è suo. Solo il tuo telefono cerca il numero, nei tuoi contatti e nelle tue
  chat: nessun server viene interrogato. Non cerca mai nelle chat nascoste. Un invito scritto per lo stesso numero da meno di un giorno e non ancora usato viene dato di nuovo.

### Nessun server tuo

Un telefono senza server chatta via internet lo stesso: aggiungendo il link di un contatto il cui server presta posti,
prende un posto lì, senza token.

- **Come:** aggiungi il suo link come in 6, senza niente in **Server**. Erevos dice che ora hai un posto sul suo server,
  prestato tramite il suo link, e da allora lo usa come se fosse suo: il tuo link lo nomina, così anche gli altri ti
  raggiungono lì.
- **Chi presta:** il tuo link porta un biglietto per un posto sul tuo server solo quando attivi **Condividi un posto
  sul mio server con questo link**, in **Il mio link** in **Aggiungi un contatto**, e solo per il link mostrato in quel momento:
  la prossima volta che si apre la chat, è di nuovo disattivato. Il server ha bisogno di una chiave per l’invio in due
  passaggi, e presta solo dopo che chi lo gestisce attiva il prestito; può anche ritirare i posti di un biglietto. Un
  biglietto dura 30 giorni e dà fino a quattro posti. Chiunque veda un link con un biglietto può prendere un posto con
  esso, quindi dai un link del genere solo a chi intendi darlo.
- **Che cosa non fa un posto prestato:** i messaggi ai contatti su altri server vanno direttamente al loro server, che
  allora vede l’indirizzo del tuo telefono. Non conserva niente per dopo (un messaggio inviato più tardi aspetta sul
  telefono), non dà un server per le chiamate (le chiamate vanno direttamente tra i telefoni), e crea al massimo altre 4
  code e invia al massimo 50 MB di file al giorno. Il tuo link non presta niente a sua volta.
- **Invece, un server tuo:** scrivi il suo indirizzo in **Server**: il posto prestato viene lasciato, e i contatti
  conoscono quello nuovo dal tuo prossimo messaggio.
- **Un link senza biglietto** (da un server o un Erevos più vecchio): un server che non richiede token viene usato così
  com’è; altrimenti vi raggiungete solo da vicino, finché non hai un server.

**Perché:** un link con un biglietto è una chiave del tuo server per chiunque lo veda, quindi il tuo link ne porta uno
solo quando lo scegli, per il link mostrato in quel momento, e il server presta solo dopo che chi lo gestisce lo
permette. I file di un posto prestato sono limitati a poche foto e messaggi vocali al giorno, così non occupa mai tutto
lo spazio del server.

### Inviti al server

Un telefono con un token tutto suo su un server che accetta inviti può lasciare che un altro telefono usi quel server,
con un token tutto di quel telefono, così nessun token viene scritto o passato ad altri.

- **Per invitare:** in **Per utenti esperti** in **Aggiungi un contatto**, sotto il **Token**, tocca **Invita sul server**, scrivi
  per chi è e tocca **Crea l’invito**. Si apre un codice QR: fallo scansionare al suo telefono con la fotocamera e
  aprire il link in Erevos, oppure tocca **Condividi l’invito** e mandaglielo. Vale per un telefono per 7 giorni, e chi
  lo prende per primo lo ha, quindi mostralo solo a quella persona.
- **Per prenderne uno:** il link apre **Invito a un server**, con l’indirizzo del server: tocca **Usa questo server**
  solo se è arrivato da qualcuno che conosci. In Erevos, anche **Ho il suo codice** in **Aggiungi un contatto** accetta un
  invito: con **Scansiona il suo codice QR**, **Da una foto del suo codice QR**, o il suo link incollato nel campo lì.
  Erevos crea un token per questo telefono, lo conserva con l’indirizzo del server solo in questo spazio e crea lì la
  tua coda. Se il telefono usa un altro server, prima chiede, e i contatti conoscono la tua nuova coda dal tuo prossimo
  messaggio. Erevos accetta un invito a un server wss://, o a uno ws:// solo su una rete di casa (come
  \`ws://192.168.1.10:7879\`). Le chat nascoste non accettano inviti.
- **I tuoi inviti:** elencati sotto il pulsante, in attesa o in uso. **Ritira** ritira uno ancora in attesa, o esclude
  subito il telefono che l’ha preso, solo quello: i telefoni che ha invitato a loro volta tengono il loro. Tra questi
  c’è anche quello che il tuo telefono ha mandato da solo a un contatto senza server (vedi [Senza nessun
  server](#nostr-only)): quando il suo telefono è entrato con quell’invito, la chat con quel contatto lo dice, solo sul
  tuo telefono, con **Ritira** sotto quella riga finché c’è ancora.
- **Il loro resta:** un telefono che hai invitato tiene la sua riga sul server anche quando la tua se ne va, perché il
  telefono che ti ha invitato l’ha ritirata, l’account con cui hai fatto l’accesso non può più usare il server, o il suo
  gestore l’ha tolta, e così anche i telefoni che ha invitato. Solo i tuoi inviti ancora in attesa non fanno più entrare
  nessuno.
- **Che cosa conserva il server:** per quel telefono un nome di lettere e cifre a caso, che non dice nulla di chi è (il
  nome che hai scritto resta sul tuo telefono; un {=Erevos} prima della 6.0.0 dava al server quel nome, in lettere latine),
  che l’hai invitato tu, e un’impronta del suo token, non il token. Chi gestisce il server vede questo, e può togliere
  qualsiasi telefono. Un telefono può avere 5 inviti in attesa insieme, e farne 10 al giorno, e il server fa entrare solo
  un certo numero di telefoni su invito (100, a meno che il suo gestore non abbia scelto diversamente).
- **Chi può invitare:** un telefono con un token tutto suo, su un server il cui gestore ha attivato gli inviti (vedi
  [Gestire un server tuo](#own-relay)). Un telefono con l’unico token condiviso del server lo scambia prima con uno tutto
  suo (vedi Modi per entrare nel server sopra). Con un posto prestato non c’è **Invita sul server**.

**Perché:** il server conserva solo un’impronta di ogni token, mai il token, così il suo file non dice a nessuno come
connettersi. E un invito nomina un server wss://, o uno ws:// a casa, così non può mai mandare le richieste del tuo
telefono attraverso internet in chiaro.

### Accedere al server

Un server può far accedere i telefoni con un account di cui il suo gestore si fida, come LPHL, per un token tutto loro,
senza niente da scrivere in Erevos.

- **Per accedere:** scrivi l’indirizzo del server in **Server**. Quando il server lo offre, **Accedi con LPHL** appare
  sotto il **Token**. Toccalo: il browser apre la pagina di accesso, dove scrivi il tuo nome e la tua password, che
  Erevos non vede mai. La pagina del server mostra poi sei cifre. Su Android, tocca lì **Apri {=Erevos}** e Erevos
  completa l’accesso da solo; altrimenti scrivile come descritto di seguito. Tornato in Erevos, che ti porta
  direttamente in **Codice della pagina**, scrivile lì e tocca **Completa l’accesso**: il telefono conserva il suo
  token con l’indirizzo del server solo in questo spazio, e crea lì la tua coda. Scrivi il codice solo in Erevos sul
  tuo telefono e non darlo a nessuno, anche se te lo chiedono: chi lo scrive usa il server come se fosse te. Dopo 5
  codici sbagliati l’accesso è finito: accedi di nuovo. Erevos apre solo una pagina di accesso sull’indirizzo del
  server stesso, tramite https.
- **Accedere di nuovo** sullo stesso telefono prende il posto della sua riga sul server, quando il suo token è quello
  che ha ricevuto da quel server. Ogni telefono riceve una riga tutta sua, al massimo 10 per un account.
- **Che cosa vedono il server e LPHL:** il server dà alla riga del telefono il tuo nome utente (\`lphl:nekten\`), e ogni
  ora chiede a LPHL se l’account può ancora usarlo: quando l’account viene chiuso o disattivato, o LPHL non si può
  interpellare per 3 giorni, la riga se ne va, e il telefono non può più usare il server; i telefoni che ha invitato
  tengono il loro. LPHL vede ogni accesso e questi controlli, ma niente dei tuoi spazi, chat o contatti. Accedere da un
  altro spazio con lo stesso account mostra al server che sono entrambi tuoi.
- **Le chat nascoste** non accedono.

**Perché:** la pagina mostra il codice e tu lo scrivi in Erevos, non il contrario, così un link di accesso che qualcun
altro ti manda non gli fa ottenere nulla: solo chi ha fatto l’accesso vede il codice, e cinque codici sbagliati lo
chiudono. Erevos apre una pagina di accesso solo sull’indirizzo del server stesso, tramite https, così niente che
risponda al posto del server può mandarti su una pagina da un’altra parte. E un fornitore che non si può interpellare
per un po’ non esclude subito nessun telefono: lo fanno solo 3 giorni senza una risposta valida. E il pulsante **Apri
Erevos** è altrettanto sicuro: il link contiene solo le sei cifre, che non rivendicano nulla senza il segreto che ha
solo il telefono che ha avviato l’accesso, così un’app che avesse intercettato il link non ottiene nulla.

### La chiave del server

Appena Erevos conosce la chiave del tuo server (la chiede al server la prima volta, o gliela dà un link di contatto),
ogni connessione a quel server inizia con un controllo: il server deve dimostrare di avere quella chiave, e il token e
tutto quello che segue viaggiano crittografati per quella chiave, dentro la crittografia della connessione stessa
(TLS). In **Come ti colleghi ora**, Erevos dice allora che il tuo server ha dimostrato la sua chiave. Da quel momento,
questo spazio non raggiunge mai quel server senza il controllo.

- Un server più vecchio di questa app non dimostra nulla: funziona come prima, e **Come ti colleghi ora** dice che è più
  vecchio. Erevos riprova ogni ora.
- Un server che non riesce a dimostrare la chiave che Erevos conserva per lui non riceve nulla, e i tuoi messaggi
  aspettano; **Come ti colleghi ora** lo dice in rosso. Solo se il suo gestore ti ha detto che ha una chiave nuova,
  tocca **Ha una chiave nuova**: Erevos prende allora la chiave che il server dà subito dopo.

**Perché:** il certificato della connessione dice solo che chi risponde ha un certificato per il nome del server, che
un’azienda che emette certificati può dare anche a qualcun altro, per errore o perché costretta. La chiave del server è
solo sul server stesso, così nessuno nel mezzo può spacciarsi per lui, e un certificato rinnovato non cambia nulla.

**Post-quantistico:** con un server nuovo quanto questa app, quel controllo prende anche una nuova chiave
post-quantistica (ML-KEM) a ogni connessione, così nemmeno un computer quantistico costruito più avanti può aprire ciò
che è passato tra te e il tuo server, anche se qualcuno ha tenuto tutto. **Come ti connetti ora** dice allora
**Post-quantistico**. Un messaggio a un contatto su un altro server, tramite il tuo, è sigillato per quel server allo
stesso modo appena dà la sua chiave post-quantistica, che dimostra con la sua chiave. Con un server più vecchio tutto
funziona come prima, e non è ancora post-quantistico. Non ancora verificato.

### Il codice di sicurezza {#safety}

Apri la chat, tocca il suo nome e poi **Codice di sicurezza**. Entrambi i telefoni mostrano le stesse 60 cifre per voi
due. Confrontatele di persona o durante una chiamata: se coincidono, nessuno è nel mezzo. Se sono diverse, non fidarti
di quella chat, e aggiungi di nuovo il link, scansionato dal suo telefono. Quando ha collegato un dispositivo, dice
anche quando è cambiato l’ultima volta l’elenco dei suoi dispositivi: i tuoi messaggi vanno anche a ogni voce di
quell’elenco, quindi se in quel momento non ne ha collegato o scollegato uno, chiediglielo.

Se siete lontani, chiama il contatto dalla chat e tocca **Verifica** nella chiamata. Su entrambi i telefoni compaiono da sole sei immagini:
leggetele ad alta voce, in ordine. Se sono le stesse, toccate **Sono le stesse** su entrambi i telefoni; ognuno segna
l’altro per conto suo e dice che è stato verificato **in una chiamata**. Se non lo sono, forse qualcuno è in mezzo: non dire nulla di privato e provate ancora una volta.
Le immagini sono nuove ogni volta, e nessuno può sceglierle. Di’ di sì solo se conosci la voce, perché una voce si può
imitare. Di persona è più sicuro, perciò solo un contatto verificato di persona può aiutarti con Erevos Help. Entrambe le parti hanno bisogno di un {=Erevos} recente quanto questo;
non su un dispositivo collegato, né nelle chiamate di gruppo.

Uno accanto all’altro, potete verificare con i codici invece di leggere le cifre: sotto il numero ogni telefono
mostra un codice QR. Tocca **Fotografa il suo codice** e fotografa il codice sul suo telefono, poi lascia che faccia
lo stesso con il tuo. Quando corrisponde, la riga dice **Verificato di persona**. Ogni telefono segna l’altro solo in
base a ciò che ha visto lui stesso, e non viene inviato nulla. Se dice che non corrisponde, forse qualcuno è in mezzo:
non fidarti di quella chat. **Scegli una foto del suo codice** verifica invece una foto del suo codice che hai già. Il
segno **Verificato di persona**, con il giorno, resta finché non tocchi **Togli il segno**. Resta su questo telefono,
segue la chat quando entra nelle chat nascoste o ne esce, e non passa ai tuoi dispositivi collegati. Un codice di un
{=Erevos} più recente lo dice: aggiorna Erevos, poi rifai la foto. Il codice controlla anche le chiavi di firma
post-quantistiche (ML-DSA) dei due account, ciascuna dove entrambi i telefoni la hanno, così nemmeno lì corrisponde
una chiave infilata da qualcuno in mezzo; il numero di 60 cifre resta com’era. Un {=Erevos} di prima di questo
controllo legge il nuovo codice come uno di un {=Erevos} più recente: aggiornalo lì. Se sono state confrontate entrambe le chiavi, la nota
sotto la chat finisce con «anche con le chiavi post-quantistiche».

Su Android o Sailfish OS con NFC puoi toccare invece di fotografare: sotto il codice, tocca **Tocca i telefoni** su entrambi i telefoni e tienili schiena contro schiena. Ogni telefono controlla il codice dell’altro con le chiavi che ha, come con una foto, e dice **Verificato di persona** quando corrisponde; se no, lo dice, e qualcuno potrebbe essere nel mezzo. **Oppure scansiona un codice QR** torna ai codici.

**Perché:** il codice contiene solo un hash delle vostre due chiavi, in un ordine che distingue i due telefoni, quindi
una foto del tuo schermo non verifica nulla, e una foto del codice non dice chi siete a chi non ha già entrambe le
chiavi.

**L’etichetta sotto il nome:** in alto in ogni chat un’etichetta dice, con parole e colore, come è protetta.
**Crittografato · Verificato** (verde): crittografato end-to-end, e hai verificato di persona che è proprio lei o lui. **Crittografato ·
Non verificato** (arancione): crittografato end-to-end, ma il nome da solo non prova nulla finché non verifichi. **Crittografato
end-to-end** (verde): una chat su un dispositivo collegato, senza verifica da mostrare; un gruppo lo dice
sotto il suo nome. **PQ** accanto all’etichetta vuol dire che i messaggi della chat ora sono anche post-quantistici, e un
gruppo dice **· PQ** sotto il suo nome; toccata, l’etichetta dice sì o no, e perché non ancora. {+**Crittografato · Chiavi non confrontate** (arancione): una chat XMPP o Matrix le cui chiavi dei
dispositivi sono state prese come le ha date il server. **Solo fino al
server** (grigio): una chat Matrix o XMPP senza crittografia end-to-end, che il server può leggere. }{~**Non cifrato**
(rosso): gli SMS, che l’operatore telefonico può leggere. }Tocca l’etichetta per vedere cosa è nascosto a chi; quando
dice Non verificato, **Verifica contatto** apre il codice di sicurezza. Tieni premuto un messaggio per vedere dov’è:
**Aspetta su questo telefono**, **Sul server, cifrato**, **Arrivato sul suo telefono** o **Letto**. Un messaggio via
radio dice anche se la radio lo ha inviato e se è stato sentito.
Con **Dov’è il messaggio, dal vivo** attivo (**Aspetto** → **Movimento**), la riga sotto ogni tuo messaggio lo dice a
parole mentre va avanti: **aspetta qui**, **arrivato al server**, **arrivato al dispositivo**, **letto**; in un gruppo,
**arrivato a tutti i loro dispositivi** e **letto da tutti**{~; un SMS, **inviato**}.

**Gruppi post-quantistici:** un gruppo fino a 30 membri è post-quantistico: nemmeno un futuro computer quantistico aprirà ciò che vi è stato scritto. Lo è anche un gruppo pubblico creato ora; un gruppo pubblico più vecchio resta classico, come uno creato con più membri, e Erevos lo dice prima di crearlo. Un gruppo più vecchio diventa post-quantistico appena l’app di ogni membro lo permette, e lo dice nella chat; fino ad allora, e finché ha più di 30 membri, resta com’era. Chi ha un’app più vecchia non può entrare in un gruppo post-quantistico finché non la aggiorna. Un gruppo post-quantistico, creato così o diventato tale, ha al massimo 30 membri. Quando devono entrarne altri, Erevos chiede a chi lo gestisce: resta post-quantistico, oppure cresce fino a 100 membri e non lo è più, appena il telefono di ogni membro ha risposto. Ciò che è stato scritto prima resta protetto. Un gruppo che resta classico lo dice una volta nella sua chat; tocca il suo nome per vedere perché.

**Firme post-quantistiche:** appena l'app di un contatto ha dato alla sua la propria chiave post-quantistica, nella vostra chat, la sua la conserva per sempre e accetta una nuova conversazione da quel contatto, o da un suo dispositivo collegato, solo firmata con essa. Così nemmeno un computer quantistico costruito in seguito può iniziare una chat a suo nome. Il numero di sicurezza non cambia. Chi conosce solo dopo che un tale computer esiste non è coperto.

**Un nuovo dispositivo:** quando un contatto collega un dispositivo al suo account, o ne scollega uno, la sua chat lo dice: l’etichetta diventa ambra, **Crittografato · Nuovo dispositivo**, e una riga sopra i messaggi dice quando, con **Verifica di nuovo** ed **Era proprio la persona**. Prima del prossimo messaggio, foto, messaggio vocale o chiamata ti viene chiesto una volta **Sei sicuro?**: **Prima verifica** apre il numero di sicurezza, **Invia comunque** invia e non chiede più finché i suoi dispositivi non cambiano di nuovo. L’elenco dei dispositivi di ogni account è riempito per non dire quanti ce ne sono, ma mostra che uno è cambiato, collegato o scollegato; i tuoi contatti vedono lo stesso dei tuoi. Solo il suo account può collegare un dispositivo, mai il server, quindi conta se qualcun altro ha avuto il suo telefono.

### Presentare due contatti

Nei dettagli della chat di un contatto, **Presenta a un contatto** ti fa scegliere un altro dei tuoi contatti e
**Chiedi a entrambi**. Ognuno viene chiesto nella tua chat con lui, con un messaggio che nomina l’altro come lo hai
nominato tu; entrambi devono avere un nome. Ognuno risponde **Di’ di sì** o **Di’ di no** in quella chat. Diventano
contatti solo se entrambi dicono di sì: quello dalla cui chat hai fatto la presentazione scrive per primo, e il telefono
dell’altro lo accetta subito, con il nome che gli hai dato tu. Se uno dice di no, non succede nulla, e all’altro non
viene detto. Una presentazione aspetta una settimana.

**Perché:** tutto passa dentro la crittografia delle tue chat con ciascuno, quindi nessun server vede chi viene
presentato a chi. Tu passi solo il link di contatto che il secondo ha scelto di dare, dopo aver detto di sì. Poiché chi
presenta potrebbe spacciare qualcun altro, confronta il codice di sicurezza con il nuovo contatto come con ogni altro.

### Inviato, arrivato e letto

Sopra il primo messaggio di ogni giorno, in ogni chat, anche nei gruppi e in Chat con me stesso, il giorno si vede
bene: **Oggi**, **Ieri**, il giorno della settimana nell’ultima settimana, e prima il giorno con la data, come
**Martedì 10 novembre**.

Sotto ognuno dei tuoi messaggi a un contatto, **✓** dice che il server o un telefono vicino l’ha preso, **✓✓** che è
arrivato al suo telefono, e **✓✓✓** che l’ha letto. Il suo telefono lo dice al tuo, dentro la crittografia, la
prossima volta che ognuno controlla il server, o subito quando siete vicini. Un messaggio conta come letto appena la sua
chat appare sullo schermo. **Segna tutto come letto** nel menu ⋮ conta allo stesso modo: i loro telefoni lo sanno alla
successiva occhiata al server.

In un gruppo che non è pubblico, i tuoi messaggi hanno gli stessi segni, per tutti gli altri membri insieme: **✓** una
volta inviati, **✓✓** quando il messaggio è arrivato al telefono di ogni membro che era nel gruppo quando l’hai
inviato, e **✓✓✓** quando tutti l’hanno letto. Il telefono di ogni membro lo dice al tuo, in un messaggio di gruppo
silenzioso destinato solo a te, cifrato end-to-end come il resto del gruppo: che il messaggio è arrivato, un paio di
secondi dopo (insieme agli altri arrivati nel frattempo, in uno solo), e che è stato letto, appena il gruppo appare
sullo schermo. Tieni premuto un tuo messaggio e scegli **Chi l’ha letto** per vedere chi l’ha letto e quando, al
telefono di chi è arrivato e quando, e chi non ha ancora fatto né l’una né l’altra cosa, sotto **Non ancora**. Un
membro il cui {=Erevos} è più vecchio di questi segni non dice nulla, quindi resta sotto **Non ancora** e il messaggio
resta a **✓**. I gruppi pubblici non hanno segni. Un computer collegato a questo telefono mostra gli stessi segni.

- **Invio…:** nel momento in cui premi Invia, il telefono fa una breve vibrazione, il campo si svuota e il messaggio
  appare, segnato **Invio…** finché il server o il suo telefono non lo prende. Se non può partire e non può aspettare,
  le sue parole tornano nel campo. Se esci dalla chat mentre mostra **Invio…**, non va perso: parte, o aspetta segnato
  **In attesa**.
- **In attesa:** un messaggio che niente ha potuto prendere, perché il server non è raggiungibile e il suo telefono non
  è vicino, resta nella chat segnato **In attesa**, e parte da solo, in ordine, appena il server o il suo telefono vicino
  può prenderlo, mentre uno spazio è aperto; allora mostra **✓**. Un testo aspetta subito. Un messaggio vocale, una foto
  o un file prima chiede: **Lascia in attesa** o **Elimina**. Lo stesso chiede una foto o un file se la connessione cade durante l’invio. Un messaggio in attesa si elimina solo su questo telefono.
  Anche nelle chat nascoste aspetta, ma passa solo dal loro server, mai dal telefono vicino o via LoRa: mentre sono
  aperte, oppure, con **Ricevere da chiuse** attivo, mentre lo spazio è aperto. Quando la coda del contatto sul server è
  piena, un testo, un messaggio vocale, una foto o un file va comunque ai suoi dispositivi collegati, se ne ha, appare
  come inviato, e viene ritentato per il suo telefono finché le chat nascoste restano aperte: se si chiudono prima che
  parta, il suo telefono non lo riceve mai.
- **Perché aspetta:** sotto un messaggio segnato **In attesa**, una riga dice quando è stato provato l’ultima volta e
  che cosa l’ha fermato, come **Ultimo tentativo 14:27: il server non ha risposto in tempo**, e, per una foto o un
  file in parti, quante erano partite. **Non ancora provato da quando Erevos è aperto** dice che non c’è ancora stato
  modo di provarlo, e **Prima parte un messaggio precedente a questa persona** che aspetta il suo turno. Appena parte un altro messaggio a questa persona, ciò che aspetta per lei parte subito dopo. Il motivo
  resta solo finché Erevos è in funzione, non viene mai scritto sul telefono e non nomina alcun server.
- **Invia più tardi:** tieni premuta la freccia di invio e scegli **Più tardi…**, oppure tocca **+** e poi **Invia più
  tardi**. Scegli un’ora con un tocco (**Tra 1 ora**, **Stasera 20:00**, **Domani 09:00**) o il giorno, l’ora e i
  minuti, fino a un anno avanti, poi **Invia più tardi**. Il messaggio resta nella chat segnato **Programmato** con la
  sua ora. Va crittografato al server, che lo conserva e lo invia a quell’ora, anche se allora questo telefono è spento o
  bloccato, e il suo telefono lo mostra da quell’ora, non prima. Se ora nessun server è raggiungibile, aspetta su questo
  telefono e va al server appena ce n’è uno raggiungibile. Senza niente di scritto, l’ora che scegli vale per il prossimo
  messaggio, anche di testo, e la barra lo dice finché non parte; lo stesso se tocchi il campo mentre scegli. Mentre scegli, la freccia di invio
  invia all’ora mostrata, mai subito. Una foto o un file va subito al tuo server e resta lì finché non lo prende,
  al massimo 14 giorni dopo la sua ora. Ce l’hanno anche le chat nascoste, allo stesso modo, tramite il loro server.
  Fino alla sua ora, eliminalo per ritirarlo dal server, e non parte mai. Se prima di allora la sua coda sul server
  cambia, Erevos lo trattiene di nuovo per quella nuova la prossima volta che raggiunge il server.
  Con un token tutto di questo telefono, parte solo se il telefono ha ancora la sua riga su quel server in quel momento.
  Un messaggio senza suono resta senza suono. Un server di prima di questa funzione non conserva niente per dopo: allora
  il messaggio aspetta su questo telefono e parte alla sua ora mentre Erevos è in funzione, anche in background mentre
  **In background** è su **Ricevi e squilla** (più sotto), o alla prossima apertura di Erevos.
- **Messaggio di sicurezza:** scrivilo, tocca **+** e poi **Messaggio di sicurezza**, e scegli per quanto tempo: 6 o
  12 ore, 1, 2 o 3 giorni, o una settimana. Va subito al server, come uno inviato per più tardi, e il server lo invia da
  solo a quell’ora. Ogni volta che apri Erevos, dopo la sua password, slitta di nuovo di altrettanto, quindi parte solo
  se non apri Erevos in tempo: se il telefono viene perso, sottratto, si rompe o resta senza internet, o se ti è
  successo qualcosa. Erevos in background non lo sposta, e nemmeno la sua schermata della password, né una finestra
  lasciata aperta che nessuno tocca o in cui nessuno scrive da 10 minuti. Nelle chat nascoste slitta finché il loro
  posto riceve, o quando lo apri. Nella chat è segnato **Messaggio di sicurezza** con l’ora a cui partirebbe; eliminalo
  per fermarlo. Scrivilo in modo che dica cos’è: al tuo contatto arriva come un messaggio qualunque. Se il server non è
  raggiungibile quando apri Erevos, mantiene la sua ora. È cifrato una volta sola e va di nuovo al server così com’è ogni
  volta che slitta, quindi non costa nulla alla tua chat.
  **Perché:** un messaggio tenuto dal server non ha bisogno di niente di questo telefono per partire, quindi chi prende
  il telefono non può fermarlo, se non aprendo Erevos con la sua password.
- **Invia senza suono:** tieni premuta la freccia di invio e scegli **Senza suono**: il suo telefono mostra la
  notifica senza suono né vibrazione. Un Erevos di prima non lo sa e suona come al solito, e così Erevos come web app,
  la cui notifica arriva dal browser. Così anche la notifica di un posto di chat nascoste chiuso, con **Avvisa quando
  arriva un messaggio** attivo, e di uno spazio chiuso con **Anche mentre è aperto un altro spazio**: questi chiedono
  al server solo quanti ne sono arrivati, e il server non sa distinguere uno senza suono da un altro, perché solo il
  messaggio crittografato lo dice.
- **Link:** un indirizzo web in un messaggio è sottolineato, anche uno nudo come t.me/name o example.org/page, come lo
  mostrano Telegram e Signal; un indirizzo e-mail o il nome di un file (photo.jpg) no. Toccalo ed Erevos lo mostra
  intero, da aprire nel browser solo se è dove vuoi andare. Prima di allora non viene scaricato nulla.
- **Condividi da un’altra app** (Android): nel menu **Condividi** di un’altra app, come quello del browser per una
  pagina, scegli **Erevos**. Appena uno spazio è aperto, **Invia a** elenca le chat{~, i gruppi e le conversazioni SMS| e i gruppi}
  che la schermata principale ha mostrato per ultimi, poi ogni altra chat e gruppo{+, e le chat dei tuoi account Matrix,
  XMPP e Nostr}, con una ricerca; mai le chat nascoste. Parole e link si aprono nel campo del messaggio di quella che
  scegli, da leggere e inviare lì; una foto o un file parte appena quella chat o quel gruppo si apre, una foto con la
  qualità che hai scelto per le foto{~, e mai come SMS}. Un file può essere al massimo di 200 MB{+ in una chat di Erevos, di
  50 MB su Matrix e XMPP e di 20 MB su Nostr}. Viene cifrato appena arriva, con una chiave solo nella memoria di Erevos,
  e così aspetta sul telefono, anche mentre dai la password se Erevos si blocca prima; se ne va una volta inviato, o
  quando lasci **Invia a**.
- **Vede quando leggi:** il tuo telefono lo dice al suo, come il suo lo dice al tuo, a meno che quella chat non appaia
  offline (più sotto).
- **Quando arrivano i messaggi:** Erevos controlla il server ogni pochi secondi mentre è aperto e sbloccato, su
  qualsiasi schermata, e la schermata principale sposta da sola la chat in cima. Su Android ogni nuovo messaggio suona,
  con una notifica che dice solo quanti ne sono arrivati, anche mentre Erevos è visibile; nella chat o nel gruppo
  aperto sullo schermo suona solo il suono, e aprire una chat toglie dal conteggio quello che vi è arrivato. La
  scrittura in corso, e il fatto che un messaggio sia arrivato o sia stato letto, non ne fanno. Su
  Android continua anche in background, mentre **In
  background** è su **Ricevi e squilla** (più sotto): lì aspetta al server finché arriva qualcosa, un minuto alla
  volta, invece di chiedere ogni pochi secondi, e non chiede altro quando non è arrivato nulla, così la batteria dura,
  e una notifica dice solo quanti messaggi sono arrivati. Chiuso, bloccato, o
  altrimenti a lungo in background, non lo fa: i messaggi aspettano sul server, fino a 14 giorni, e arrivano quando
  Erevos si riapre. Una richiesta al server senza risposta in tempo (un’attesa lì il suo minuto e mezzo minuto in più,
  qualsiasi altra 45 secondi, una parte di un file 2 minuti) conta come fallita e viene ripetuta, così una connessione
  morta per strada, come quando la rete del telefono va in sospensione o cambia, non blocca nulla.

### Online, ultimo accesso, e apparire offline

Mentre la chat di un contatto è aperta sul tuo schermo, Erevos chiede ogni tanto al suo telefono se è aperta, e dice
che la tua lo è. Se la sua lo è, la chat dice **Online** sotto il suo nome con un punto verde, e la schermata
principale mostra il punto sulla sua immagine. Anche scrivere a qualcuno ti mostra online per due minuti. Tutto questo
passa dentro la crittografia, solo tra te e quel contatto: il server vede un messaggio ogni tanto, come con qualsiasi
chat.

Quando un contatto non è online, la sua chat dice quando ha avuto {=Erevos} aperto l’ultima volta, al minuto: **ultimo
accesso oggi alle 14:32**. Il tuo telefono dice il tuo ai tuoi contatti nello stesso modo, dentro quello che va
comunque a loro (un messaggio, o che ne è arrivato uno), e una volta quando uno apre la tua chat mentre Erevos è
chiuso sul tuo telefono, solo se è stato aperto da quando gli è stato detto l’ultima volta. È disattivato in un nuovo
spazio finché non lo attivi, in **Impostazioni** → **Privacy e sicurezza** → **Ultimo accesso**, o nei dettagli di una
chat qualsiasi; uno spazio creato prima della 7.0.1 lo tiene com’era, attivo a meno che tu non l’avessi disattivato.
Vale in entrambe le direzioni: disattivato, nessuno vede il tuo, e tu non vedi quello di nessuno; chi lo vedeva lo
perde con il tuo messaggio successivo. Si imposta per tutto lo spazio e i suoi dispositivi collegati, ogni spazio per
conto suo. Ogni luogo di chat nascoste ha un interruttore proprio, nei dettagli di una chat di lì, e un’ora propria:
finché sono aperte, solo loro contano come aperte, non lo spazio.
Queste ore sono esatte: quando passi dal tuo spazio alle sue chat nascoste, o da uno spazio a un altro, quello che lasci mostra proprio il minuto in cui si è aperto l’altro, e un contatto che hai in entrambi può capire così che sei sempre tu. Se ti importa, disattiva **Ultimo accesso** in uno dei due.

Con **Dire quando apro e chiudo Erevos** attivo (sotto **Ultimo accesso**, attivo a meno che tu non lo spenga), aprire Erevos lo
dice subito anche ai tuoi contatti, senza aspettare un messaggio: solo quelli con cui hai parlato negli ultimi 30 giorni
che mostrano anche la propria ora, ciascuno dopo un’attesa casuale fino a un minuto, al massimo ogni 15 minuti, mai una
chat che appare offline né una richiesta di messaggio. Quando Erevos si chiude, o le sue chat nascoste, chi è stato avvisato mentre era
aperto, e chi era ancora in attesa, sa subito quando si è chiuso, così il suo **Ultimo accesso** è quell’ora. Il server vede allora qualcosa andare
verso di loro quando apri e chiudi Erevos, quindi può capire quando lo fai: spegnilo, e la tua ora va solo con ciò che va comunque a loro.

Quando dei tuoi messaggi aspettano sul server da dieci minuti senza ✓✓, la chat lo dice sopra dove scrivi: **Il suo telefono non sembra averli ancora presi**, con il momento dell’ultimo segno; ✕ toglie la riga finché non aspetta un tuo messaggio più recente. Tocca la riga per vedere ciò che sa il tuo telefono: da quando il server li tiene, quando il suo telefono ha detto l’ultima volta che un messaggio era arrivato o ha avuto {=Erevos} aperto, e i motivi più comuni: il telefono è spento o senza internet, Android ha fermato {=Erevos} in background, oppure questo contatto appare offline, e allora il suo telefono prende i messaggi senza dirlo. Lo dicono anche i dettagli della chat, sotto **Il suo telefono**: **Riceve in background** dice **Sì** appena un tuo messaggio riceve il suo ✓✓ con il suo {=Erevos} chiuso, e **No · ultimo segno…** finché i tuoi aspettano. Il tuo telefono lo ricava da solo, dai ✓✓ che arrivano comunque: niente di nuovo va al tuo contatto né al server. Con **Ultimo accesso** disattivato da uno dei due, la riga dice solo che i tuoi messaggi aspettano, senza alcun orario del suo telefono, e i dettagli dicono che non si vede. Una chat che appare offline non mostra nulla di tutto questo. Lo sa solo il telefono: un dispositivo collegato non ne mostra nulla.

Sotto **Il suo telefono** c’è anche il **Codice di verifica della consegna** della chat, 8 lettere e cifre; toccalo per copiarlo. Se i tuoi messaggi raggiungono il server ma arrivano in ritardo, dallo a chi gestisce il server: il suo pannello mostra allora solo ciò che il server sa ora della coda di questa sola chat, quanti messaggi aspettano e da quanto, quando il telefono del tuo contatto ha chiesto l’ultima volta e se aspetta lì ora, e se ha le notifiche ad app chiusa. Non mostra mai cosa hai scritto, e non può leggere né inviare nulla. Ma chi gestisce il server sa che il codice viene da te, e vede quando il telefono del tuo contatto ha chiesto l’ultima volta anche se nasconde quando era online: dallo solo quando serve. Una nuova coda del tuo contatto dà un nuovo codice.

Mentre scrivi a un contatto che appare online, la sua chat mostra **sta scrivendo…** sotto il tuo nome per qualche
secondo, e la tua sotto il suo quando scrive. Viene detto al massimo ogni pochi secondi, solo mentre appare online, mai
a una richiesta di messaggio. Anche nei gruppi: il gruppo mostra **Anna sta scrivendo…** sotto il suo nome, detto ai
suoi membri allo stesso modo, ma non nei gruppi pubblici né in uno con più di 30 altri.

In **SPEED**, mentre la chat di un contatto (o un gruppo in cui è) è aperta e risulta online, un piccolo collegamento a
sé va direttamente tra i due telefoni, come una chiamata, e **sta scrivendo…** passa da lì, quindi il server non vede mai
quando scrivi; ogni telefono vede l’indirizzo internet dell’altro, come in una chiamata. Finché non è aperto, e in
ANONYMOUS e INVISIBLE, passa come prima crittografato end-to-end attraverso il server. **Dire quando scrivo**, sotto
**Ultimo accesso** nei dettagli di una chat, toglie solo le parole **sta scrivendo…**, per tutte le chat e i gruppi dello
spazio. Su Android il collegamento si apre comunque, per [i tuoi messaggi](#direct), quindi il telefono del tuo contatto
vede ancora il tuo indirizzo internet. Nessun collegamento si apre con **Ultimo accesso** disattivato, in una chat
**Tramite Tor** o con **Mostrati offline**, né in ANONYMOUS o INVISIBLE. Le chat nascoste, e i loro gruppi, lo dicono come
queste, direttamente anche in **SPEED**, qualunque cosa dica l’interruttore.

**Perché:** essere online viene detto solo tra te e un contatto la cui chat è aperta, dentro la crittografia, quindi
il server non vede più di un messaggio ogni tanto tra due persone che parlano. L’ora del tuo ultimo accesso viaggia
dentro quegli stessi messaggi, crittografata end-to-end: il server non la conosce mai. Dice però ai tuoi contatti
quando dormi o lavori, e di due contatti visti nello stesso minuto si può supporre che parlino tra loro: disattivalo
se ti importa. Qualcuno che ha solo il tuo link, e scrive come richiesta di messaggio, non riceve nulla finché non
accetti: né che hai letto, né che sei online o stai scrivendo, né quando hai fatto l’ultimo accesso. Finché non
accetti, si vedono solo le sue parole: foto e file aspettano senza essere scaricati, e i link non mostrano anteprima. Se i primi messaggi chiedono un codice, un PIN, una password o soldi, promettono soldi
facili, o il nome somiglia a quello di un tuo contatto, **Attenzione** lo dice sopra. Erevos lo cerca solo sul tuo
telefono, e non blocca nulla.

Per nasconderlo a un contatto, apri la sua chat, tocca il suo nome e poi **Mostrati offline**. Con questo attivo:

- **Non ti vede online**, né che stai scrivendo, e il tuo telefono non gli invia nulla mentre leggi.
- **I suoi messaggi restano ✓** sul suo telefono, non ✓✓ o ✓✓✓, mentre li leggi.
- **Quando gli scrivi**, appari online per due minuti, e ogni suo messaggio che leggi diventa subito ✓✓✓.
- **Nemmeno tu lo vedi online**, perché il tuo telefono non lo chiede, né il suo ultimo accesso; e non riceve nessun
  orario da te.

Si imposta per ogni chat, solo su questo telefono. Disattivalo di nuovo e vedrà quello che hai letto al tuo prossimo
controllo del server.

### Nomi ed eliminazione

Apri una chat, tocca il suo nome e poi **Rinomina** per darle un nome. Il nome resta su questo telefono, sigillato con
la chat: l’altro telefono non lo vede. Un nome vuoto riporta l’inizio della sua chiave, a meno che uno dei tuoi
contatti non sia collegato a lui: allora riprende il suo nome la prossima volta che si apre la sua scheda, finché il
collegamento resta (vedi [Contatti](#contacts)).

**Il mio nome:** in Impostazioni → Privacy e sicurezza → **Il mio nome** puoi scegliere il nome che i tuoi contatti vedono al posto di un codice. Viene detto cifrato, solo ai contatti che hai accettato, e lo imparano anche i tuoi gruppi privati: lì, chi non è tuo contatto appare come «Nome · 1a2b», con l’inizio della sua chiave. Se hai dato a un contatto un nome tutto tuo (**Rinomina**), continui a vedere il tuo; quello che ha scelto lui compare nei suoi **Dettagli** come «Si fa chiamare» e come suggerimento nel campo per rinominare. Ogni spazio ha il suo nome, e così ogni luogo di chat nascoste (nelle sue impostazioni, accanto a **Ricevere da chiuse**): un luogo nascosto non prende mai il nome dello spazio e parte vuoto, e lo stesso nome in due di essi dice a chi li vede entrambi che sono tuoi. Un nome può avere al massimo 40 caratteri.

Tocca il suo nome e poi **Immagine** per dargli un’immagine scelta da te, un segno su un colore, invece di quella
disegnata dalla sua chiave. Oppure tocca **Foto** (o **Scatta foto**) per una foto: tagliata quadrata, rimpicciolita e
ridisegnata, così non resta niente di quello che diceva oltre all’immagine (un luogo, un telefono), poi sigillata in un
file tutto suo. Anche questa resta su questo telefono, e va nei backup; **Immagine dalla sua chiave** riporta quella
disegnata.

Ogni chat può anche avere un aspetto tutto suo: tocca il suo nome e poi **Aspetto della chat** per le stesse scelte di
**Aspetto** (stile, tema, colori, carattere, sfondo, messaggi e la dimensione del loro testo), solo per quella chat. Un
gruppo ha **Aspetto della chat** dove si apre il suo nome (in un gruppo pubblico, sotto **⋯**), Chat con me stesso ce
l’ha in cima{+, e una chat su Matrix, XMPP o Nostr in fondo, accanto a **Notifiche**}. Come il nome, resta su questo
telefono, sigillato con la chat. **Come l’app** le ridà l’aspetto dell’app.

Per tenere una chat fuori da Erevos, tocca il suo nome e poi **Esporta chat**: i suoi messaggi vanno in un file di
testo, ogni giorno sotto la sua data e ogni messaggio con la sua ora e chi l’ha scritto, salvato nella cartella che
scegli (su un computer, dove scegli). Il file non è crittografato: chiunque lo abbia, o qualsiasi app che legge quella
cartella, può leggerlo. Foto, file e messaggi vocali sono solo nominati, e i messaggi effimeri sono esclusi. Ciò che è
stato importato nella chat da un’altra app di messaggi viene scritto insieme, e ogni messaggio dice da dove viene; una
chat importata ha **Esporta chat** anche nella propria schermata. Anche una chat nascosta si può esportare: la domanda
dice prima che il file, fuori da Erevos, mostra che la chat esiste, e che lì Erevos non può né nasconderlo né
cancellarlo.

**Perché:** un messaggio effimero viene escluso, e così una sua citazione, perché chi l’ha inviato voleva che
scomparisse, non che restasse in un file.

Per eliminare un messaggio, tienilo premuto e tocca **Elimina**. Per eliminare tutti i messaggi di una chat, tocca il
suo nome e poi **Elimina messaggi**.
In entrambi i casi Erevos chiede dove:

- **Questo telefono:** solo qui. L’altro telefono tiene i suoi.
- **Entrambi i telefoni:** anche il suo telefono li elimina, la prossima volta che controlla il server. Il suo {=Erevos} lo
  fa, ma un’app modificata, uno screenshot o una copia possono comunque conservarli.

### Eliminare e bloccare un contatto

Tocca il nome di una chat e poi **Elimina contatto** per dimenticarlo: la sua chat se ne va da questo telefono, ed
Erevos ti dà subito una nuova coda sul server. Agli altri tuoi contatti viene detto in silenzio, in un messaggio senza
niente dentro, e di nuovo 7, 14 e 21 giorni dopo finché non hanno scritto in quella nuova; quello che hanno scritto
nel frattempo in quella vecchia si vede ancora per 14 giorni. Quello che hai eliminato non viene avvisato, e niente di
quello che invia lì appare. Il tuo link di contatto resta com’era, quindi può ancora chiedere di parlare di nuovo con
esso, come richiesta di messaggio, come chiunque lo abbia.

**Perché:** tutti i tuoi contatti scrivono nella tua unica coda, quindi chi elimini sa ancora dov’è; appena si sposta,
non può più scriverti lì, e nemmeno chi ha inviato la spazzatura qui sotto. Il tuo link di contatto nomina una coda
tutta sua, che un’eliminazione lascia stare, così ogni link e codice QR che hai dato continua a funzionare.

**Una coda per ogni contatto:** su un server aggiornato per questo, ogni contatto scrive in una coda tutta sua, che
conosce solo lui, comunicata dentro i tuoi messaggi crittografati; la coda del tuo link di contatto serve allora solo
per i primi messaggi. Così il server non può capire da dove vanno i messaggi che due contatti scrivono allo stesso
telefono, ed eliminare o bloccare qualcuno elimina solo la sua coda: la tua si sposta solo se la conosceva anche lui,
come la conoscono i contatti di prima di questa funzione, e chi è arrivato tramite il tuo link di contatto prima del
suo primo spostamento. Anche i contatti di prima ne ricevono una tutta loro a turno, pochi alla volta, in silenzio, e
anche un loro {=Erevos} di prima la prende. Queste code si leggono senza token, così il token, che nomina il tuo telefono,
non le collega tra loro; tramite Tor, otto alla volta, ogni gruppo di otto su circuiti tutti suoi. Vengono comunque
create ed eliminate con il token, quindi un server che tiene dei log può collegarle in quel momento. Le chat nascoste e
i computer collegati tengono per ora una coda per tutti. La web app non ha Tor, quindi mentre è aperta aspetta su tutte
le code dei tuoi contatti insieme, da un unico indirizzo; con le notifiche ad app chiusa attive, il tuo server ha anche
un indirizzo push per tutte le code dei tuoi contatti (vedi [Su iPhone](#iphone)).

- **Blocca contatto**, sotto, fa lo stesso, e in più scarta quello che invia dopo, anche una richiesta. **Blocca**,
  accanto a **Rifiuta**, blocca una richiesta di messaggio: una richiesta conosce solo il tuo link di contatto, quindi
  sposta la tua coda solo finché il link nomina ancora quella, come fa fino al tuo primo spostamento. Chi hai bloccato
  è in **Contatti bloccati** in **Aggiungi un contatto**, con **Sblocca**. Aggiungerlo di nuovo dal suo link ti chiede prima di
  sbloccarlo; fino ad allora niente lo aggiunge, {~né la sua risposta a un invito via SMS né il suo link di contatto|nemmeno il suo link di contatto} in
  un gruppo. Ogni persona che scrive dal tuo link di contatto può far suonare il telefono, come fa qualsiasi messaggio:
  **Rifiuta** o **Blocca** ferma quella persona, **Notifiche** → **In silenzio** nella sua chat la zittisce senza
  rifiutarla, e **Nuovo link di contatto** ferma chi ha il vecchio link una volta passati i suoi 14 giorni.
- **Gruppi:** qualcuno in uno dei tuoi gruppi può ancora scriverti lì. Erevos dice in quanti gruppi siete insieme:
  lasciali, o chiedi al loro admin di rimuoverlo.
- **Quando il server non è raggiungibile**, la coda cambia appena risponde, e fino ad allora niente di quello che invia
  appare.
- **I messaggi programmati** che avevi per lui vengono ritirati dal server, subito o appena risponde, così non partono
  mai.
- **Spazzatura:** quando la tua coda si riempie di cose che non sono per nessuno qui, Erevos ti dà una nuova coda allo
  stesso modo e lo dice, al massimo una volta al giorno. Quando la spazzatura riempie la coda che nomina il tuo link di
  contatto, ricevi invece un nuovo link. Anche un’ondata di richieste di messaggio inventate conta come spazzatura,
  mentre un gruppo di richieste vere arriva comunque.
- **Nuovo link di contatto**, in **Il mio link** in **Aggiungi un contatto**, ti dà un nuovo link: i link e i codici QR che hai
  dato prima funzionano per altri 14 giorni, poi non più. I tuoi contatti non ne risentono. Se il server perde la coda
  che nomina il tuo link, ricevi un nuovo link allo stesso modo, ma quelli che hai dato prima smettono subito di
  funzionare.
- **Link per un sito web**, accanto, nelle chat dello spazio, ti dà un link da mettere su una pagina web, come la tua
  pagina dei contatti, con il nome che scegli. Apre una pagina che offre {=Erevos} a chi non ce l’ha ancora, su Android, un
  iPhone o un computer, e poi ti aggiunge. Chiunque lo veda può scriverti, quindi ciò che invia arriva come richiesta di
  messaggio, che accetti, rifiuti o blocchi. Non dà un posto sul tuo server e vale finché vale il tuo link di contatto:
  **Nuovo link di contatto** annulla anche lui.
- I **Link con un nome**, in **Il mio link**, nelle chat dello spazio, servono per un annuncio, un’associazione o un sito. Tocca
  **Nuovo link con un nome** e scrivi a cosa serve: quel nome lo vedi solo tu. Ognuno ha una sua identità, così due persone
  con due di essi non possono capire che sei la stessa persona, e nemmeno chi ne ha uno insieme al tuo link di sempre. Aprine uno per
  condividerlo, mostrare il suo codice QR o eliminarlo. Chi scrive con quel link arriva come richiesta di messaggio, che
  dice da quale link. {=Erevos} non gli dà mai il tuo nome o il tuo numero, e da quella chat non ci sono gruppi o presentazioni
  con quella persona. **Elimina il link** lo chiude subito per tutti quelli che lo hanno: le chat arrivate da lì restano, e anche gli altri
  tuoi link. Se qualcuno che hai già scrive con un altro tuo link, non viene accettato, per non far capire che sei tu; il link te
  lo dice. Cosa può ancora tradirti: ciò che scrivi, l’indirizzo del tuo server, che è in ogni link, se lo usano in pochi, e in SPEED una
  chiamata o una chat aperta, che mostra a ognuno il tuo indirizzo internet. Chi gestisce il tuo server può capire che i
  link sono dello stesso telefono. Se cambi server, non funzionano più.
  Due di queste chat spostate nello stesso posto nascosto ne condividono la coda, e da allora si può capire che sono della stessa persona.
- **Su un computer collegato** passa al telefono, che a sua volta lo elimina o lo blocca e sposta le sue code, anche
  quella del computer. Il telefono tiene chi è bloccato e lo dice al computer: aggiungerlo lì dal suo link ti chiede di
  sbloccarlo anche lì, e **Sblocca** lo sblocca anche sul telefono.
- **Nelle chat nascoste** si spostano solo le code di quel posto, subito la sua coda per gli squilli, così quello che
  hai eliminato non può più far squillare il telefono. Niente dello spazio o degli altri posti si sposta.

Il pulsante **Elimina** della scheda del contatto (vedi [Contatti](#contacts)) toglie solo la scheda, non la chat. Un
backup fatto prima di un’eliminazione o di un blocco riporta quel contatto: eliminalo o bloccalo di nuovo dopo averlo
ripristinato. Una volta ripristinato, la tua coda dice di essere più recente di qualsiasi altra conosciuta dai tuoi
contatti, e a ognuno viene detto di nuovo, così tutti scrivono dove leggi.

### Il menu di un messaggio

Tieni premuto un messaggio per il suo menu: le reazioni in alto, poi quello che puoi farci.

- **Reazioni:** toccane una, o **+** per altre. Appare sotto il messaggio su entrambi i telefoni, la tua illuminata;
  toccala di nuovo per ritirarla. Ognuno di voi ha una reazione per messaggio. Parte subito, o per niente: quando né il
  server né il suo telefono vicino possono prenderla, non cambia nulla.
- **Rispondi:** il tuo prossimo messaggio gli risponde, e lo mostra citato sopra le tue parole, su entrambi i
  telefoni. Tocca la citazione per andare al messaggio a cui risponde; **✕** la toglie. Un Erevos di prima di questa
  funzione mostra la risposta senza la citazione.
- **Rispondi nel thread:** gli risponde in un thread, come in un gruppo: il thread si vede da solo, con **Thread** in
  alto, e quello che invii lì gli risponde. Sotto un messaggio con risposte, **n risposte nel thread** lo apre;
  Indietro mostra di nuovo tutta la chat. Un Erevos precedente mostra ogni risposta con la sua citazione.
- **Inoltra:** ne invia una copia a un’altra chat: scegli un contatto, o un gruppo. Le sue parole, il suo sticker o il
  suo luogo partono da capo, un sondaggio come uno nuovo ancora senza risposte, e il suono di un messaggio vocale o i
  byte di una foto o di un file vengono inviati di nuovo, crittografati con una chiave nuova, così niente collega la
  copia al messaggio da cui viene. La copia dice **Inoltrato** sotto, non da dove; un Erevos di prima di questa
  funzione la mostra senza. Un messaggio effimero
  non viene inoltrato, e dalle chat nascoste un messaggio va solo alle stesse chat nascoste.
- **Importante:** lo segna come importante, solo su questo telefono, per ritrovarlo: **Messaggi importanti** nel menu
  della schermata principale li elenca da tutte le tue chat, e i dettagli di una chat elencano i suoi. Un tocco va al
  messaggio. I messaggi importanti delle chat nascoste appaiono solo nei dettagli delle loro chat.{~ }{+Le chat su Matrix,
  XMPP e Nostr, e le}{-{~Le}}{~ conversazioni SMS}{+,}{~ hanno anch’esse **Importante**, conservato cifrato solo su questo telefono: i
  **Messaggi importanti** di una chat elencano i suoi, e quelli della schermata principale li elencano con tutti gli
  altri, ognuno aprendo la sua chat al messaggio. In quelle chat, tenendo premuti una foto, un video, un messaggio
  vocale, un file o l’immagine di un MMS trovi anche **Salva nella Raccolta**, e tenendo premuti uno sticker o una
  foto arrivati trovi **Aggiungi ai miei sticker**; la scelta degli sticker negli SMS offre anche i tuoi, da inviare
  come MMS.}
- **Fissa:** lo fissa in cima alla chat, su entrambi i telefoni; ognuno di voi può usare **Non fissare più**. Con più di
  uno fissato, si vede l’ultimo; toccalo per andarci, e appare il successivo.
- **Copia:** mette le sue parole negli appunti, da incollare in un’altra app. Su Android la copia è segnata come
  privata, così l’avviso del telefono non mostra le parole, ma qualsiasi app che legge gli appunti può leggerle. Ciò che hai copiato in Erevos viene tolto dagli appunti dopo un minuto, e quando lo spazio si blocca, se è ancora ciò che gli appunti contengono.
- **Seleziona:** sceglie questo messaggio, e un tocco su altri li aggiunge; una barra offre allora **Copia**, che mette
  tutte le loro parole in un solo testo con l’ora e l’autore di ciascuno, **Inoltra**, che li invia a una chat, ed
  **Elimina**, che chiede una volta prima di eliminarli. **Indietro** smette di scegliere.
- **Modifica:** per un tuo messaggio, fino a un giorno dopo averlo inviato. Le sue parole vanno nel campo sotto
  **Modifica messaggio**: cambiale e invia, o **✕** per lasciarlo com’era. Entrambi i telefoni mostrano le nuove
  parole, con **Modificato** accanto all’ora. Si modificano solo le parole, non uno sticker, un luogo, un sondaggio, un
  messaggio vocale, una foto o un file, né parole che hai inoltrato. Uno che aspetta ancora di partire parte con le
  nuove parole, senza segno; uno inviato per dopo non si modifica. La modifica parte subito, o per niente, come una
  reazione, e la mostrano anche i tuoi dispositivi collegati. Un Erevos di prima di questa funzione tiene le vecchie
  parole.
  **Perché:** un giorno è tempo sufficiente per correggere un errore, e nessuno può cambiare quello che ha detto giorni
  fa. Il segno mostra che le parole non sono le prime.
- **Termina il sondaggio:** per un sondaggio tuo: non contano più voti e si vedono i risultati finali. Un Erevos di
  prima di questa funzione lo vede ancora aperto, e un voto inviato in quel momento può contare solo su alcuni telefoni.
- **Elimina:** su questo telefono, o su entrambi, come sopra.

Reazioni, risposte, messaggi fissati e modifiche viaggiano dentro la crittografia, come i messaggi.

- **Doppio tocco:** due tocchi rapidi su un messaggio inviano la tua reazione rapida, all’inizio un cuore, e altri due la ritirano. Scegline
  un’altra, o nessuna, in **Impostazioni** → **Aspetto**.
- **Leggi ad alta voce:** una voce del telefono o del computer legge il messaggio. Si usa solo una voce tenuta sul dispositivo, mai una che chieda a un server;
  se manca, Erevos lo dice, e su Android **Aggiungi una voce** apre la schermata del telefono da cui scaricarla.
- **I messaggi lunghi** si vedono ripiegati, con **Mostra altro** sotto.

### Come appaiono le parole

I segni scritti attorno alle parole cambiano come appaiono, nelle chat e nei gruppi, come in WhatsApp e Signal:
\`*grassetto*\`, \`_corsivo_\`, \`~barrato~\`, una parola tra apici inversi come codice (tre apici inversi attorno a
righe per un blocco di codice) e \`||parole||\`, nascoste dietro una barra grigia finché non le tocchi, sullo schermo,
nella riga della schermata principale e in una citazione (lì come ▒▒▒).

- **Solo attorno a parole:** un segno conta quando inizia una parola e ne finisce una, quindi \`2*3*4\`,
  \`snake_case\` e gli indirizzi web restano come sono. Grassetto, corsivo e barrato restano su una riga.
- **Gli altri vedono i segni:** un Erevos di prima e altre app mostrano le parole con i loro segni, come scritti.
- **Foto nascosta:** sotto **+**, **Foto nascosta** invia una foto che in chat appare sfocata, nelle chat con i contatti
  e nei gruppi, finché non la tocchi, e poi si apre da sola. Anche in **Media, link e file** appare sfocata. Un Erevos
  di prima la mostra come una foto qualsiasi.
- **Foto da vedere una volta:** sotto **+**, **Foto da vedere una volta** invia una foto che non appare mai in chat,
  nelle chat con i contatti e nei gruppi. **Fotocamera, da vedere una volta** ne invia allo stesso modo una che scatti
  sul momento. Chi la riceve la tocca e la vede una volta, da sola, senza screenshot dove il telefono lo consente;
  quando si chiude, {=Erevos} la elimina dal suo telefono, e la chat dice **Foto vista una volta**. Non si può inoltrare{~,
  salvare o mettere nella Raccolta| o salvare}, e il tuo telefono la elimina appena è arrivata. Nulla ferma una fotocamera puntata
  sullo schermo, e un Erevos precedente la mostra come foto nascosta.
- **Vocale da ascoltare una volta:** sotto **+**, **Vocale da ascoltare una volta** fa sì che il tuo prossimo vocale
  si possa ascoltare una sola volta, nelle chat con i contatti e nei gruppi; toccalo di nuovo per inviarli come al
  solito. Tieni premuto il microfono come sempre. In chat non mostra durata né forma d’onda, solo **Vocale da
  ascoltare una volta**. Chi lo riceve lo tocca e lo ascolta una volta; quando finisce o si ferma, o la chat si chiude,
  {=Erevos} lo elimina dal suo telefono, e la chat dice **Vocale ascoltato una volta**. Non si può inoltrare{~, salvare o
  mettere nella Raccolta| o salvare}, e il tuo telefono lo elimina appena è arrivato. Nulla ferma un altro telefono
  vicino all’altoparlante, e un Erevos precedente lo mostra come file audio.
- **Messaggio su carta:** sotto **+**, **Su carta** trasforma le tue parole per un contatto in un codice QR,
  crittografato end-to-end come ogni messaggio della chat, da stampare, tenere come immagine o mostrare su uno schermo,
  e portare a mano dove non c’è internet. Solo il suo {=Erevos} lo apre, da una foto, in **Contatti** → **⋯** → **Leggi
  un messaggio su carta**, e compare nella sua chat; che è arrivato lo sai appena il suo telefono raggiunge un server.
  Chi trova la carta non può leggerlo. Qualche centinaio di lettere al massimo; non dalle chat nascoste, e si crea sul telefono, non su un dispositivo collegato.
  Per una stampante economica o un foglio che può stropicciarsi, **In 2 codici** (fino a 4, secondo la lunghezza) mette
  lo stesso in codici più piccoli che si leggono più sicuramente, in qualsiasi ordine: da una foto di tutti o uno dopo
  l’altro.
- **Messaggi su una chiavetta USB:** sotto **+**, **Su una chiavetta USB** scrive tutto ciò che aspetta per un
  contatto, anche foto, messaggi vocali e file, in un file crittografato end-to-end, in una cartella che scegli ogni
  volta: una chiavetta USB, una scheda di memoria. Consegnalo a mano dove non c’è internet. Solo il suo {=Erevos} lo
  apre, in **Contatti** → **⋯** → **Apri messaggi da un file**. I messaggi aspettano ancora nella tua chat e partono
  da soli appena c’è una via, e compaiono una volta sola, qualunque arrivi prima: una chiavetta persa non perde
  niente. Se una via non c’è mai, un file scritto in risposta dice quali sono arrivati, e quelli non aspettano più.
  Espelli la chiavetta prima di toglierla: di un file tagliato non si apre niente. Chi lo trova non può leggerlo, ma
  vede che contiene messaggi crittografati, quanti e quanto grandi. Se non ti ha ancora risposto, chi ha già il tuo
  codice contatto può anche capire che viene da te. Circa 400 messaggi al massimo in un file, e non dalle chat
  nascoste, dai gruppi o da un dispositivo collegato.

**Perché:** un segno scritto nelle parole viaggia in esse, dentro la crittografia, senza niente accanto che lo
distingua.

### Messaggi effimeri

Apri una chat, tocca il suo nome e poi **Messaggi effimeri** per scegliere quanto durano i suoi nuovi messaggi una
volta letti: 5 minuti, 1 ora,
1 giorno o 1 settimana. Per far scomparire solo il prossimo messaggio, tocca il cronometro accanto al campo del
messaggio (o **Messaggio effimero** sotto **+**, o **Effimero** nel menu della freccia di invio): **Scompare 1 ora dopo
la lettura** appare sopra il campo. Tocca l’ora per sceglierne un’altra, o **✕** per disattivarlo. Va con il prossimo
messaggio che invii: parole, un messaggio vocale, una foto o un file, uno sticker, un luogo o un sondaggio, ora o più
tardi.{~ Un SMS non può scomparire: inviato come SMS, resta su entrambi i telefoni (Erevos lo dice prima), e il
cronometro si disattiva di nuovo.} Il suo tempo inizia quando l’altro telefono lo mostra sullo schermo, e la tua copia
inizia quando il suo telefono lo dice
(**✓✓✓**). Ogni messaggio dice quando scompare. L’altro telefono conosce l’impostazione della chat la prossima volta
che controlla il server, ed entrambi i telefoni possono cambiarla: vince la modifica più recente. I messaggi già nella
chat restano.

- **Finché non viene letto** un messaggio effimero resta su entrambi i telefoni, sigillato come il resto. Se il suo
  {=Erevos} non dice mai di averlo letto, la tua copia resta.
- **Mentre Erevos è chiuso:** un messaggio il cui tempo è scaduto viene eliminato alla prossima apertura della chat.
  Fino ad allora resta sul telefono, sigillato come il resto.
- **Non è una garanzia:** il suo {=Erevos} li elimina, ma un’app modificata, uno screenshot o una copia possono comunque
  conservarli.

### Blocca gli screenshot

Apri una chat, tocca il suo nome e poi **Blocca gli screenshot**: su Android, nessuno dei due telefoni può fare uno screenshot o una registrazione dello schermo della chat mentre si vede, e le app recenti la mostrano vuota. L’altro telefono lo scopre con il tuo prossimo messaggio, e ognuno dei due può disattivarlo di nuovo: vale la modifica più recente. La chat lo dice quando l’altra persona lo cambia.

**Perché:** ciò che scrivi resta tra voi due, a meno che qualcuno non voglia copiarlo apposta.

- **Solo su Android:** {=Erevos} su un iPhone, su un computer, in un browser o su Sailfish non può bloccare gli screenshot, e lì la chat lo dice.
- **Non è una garanzia:** una foto dello schermo fatta con un’altra fotocamera, o un’app modificata, la conserva comunque.
- **Avvisa degli screenshot,** nello stesso posto, non blocca nulla: quando uno di voi fa uno screenshot della chat, la chat lo dice a
  entrambi. Può dirlo solo Android 14 o successivo, e solo di uno fatto con i tasti del telefono. Quindi nessun avviso non è una promessa.

### Notifiche di questa chat

Su Android, apri una chat, tocca il suo nome e poi **Notifiche**; in un gruppo, tocca il suo nome (in un gruppo
pubblico, **⋯**) e poi **Notifiche**. **In silenzio** per 8 ore, 1 settimana o **Sempre**: i suoi messaggi non suonano e
non mostrano notifiche, quindi neanche l’icona di Erevos li conta; la lista li mostra comunque, con una campanella
barrata, e le sue chiamate suonano comunque. **Suono dei messaggi**, **Suoneria delle chiamate vocali** e **Suoneria delle
videochiamate** le danno un suono proprio per ciascuna delle tre cose (le videochiamate suonano come le chiamate vocali
finché non ne scegli un altro), dall’elenco di suoni di Android stesso, o **Senza suono**. Nei dettagli di una chat la
riga dice allora **In silenzio fino a** e l’ora, o **Suoni propri**.

**Come ti avvisa:** **Urgente** scende sullo schermo, suona anche nelle ore di silenzio e chiede di superare Non
disturbare, dove il telefono lo consente; **Importante** scende sullo schermo e suona nelle ore di silenzio; **Normale**
segue le impostazioni dell’app; **Silenzioso** mostra la notifica senza suono; **Solo nell’elenco** è silenziato per
sempre. Le **Ore di silenzio** sono in **Impostazioni** → **Notifiche** → **In background**: dalle 22:00, dalle 23:00 o da
mezzanotte un messaggio non suona, a meno che la sua chat sia Urgente o Importante; le chiamate squillano. Android chiede
se Erevos può mostrare notifiche appena hai un primo contatto, o quando arriva il primo messaggio o la prima chiamata, non alla prima apertura.
Urgente e Importante suonano con il loro suono, non con uno scelto per la chat.

**Dentro Erevos:** con una chat aperta, un messaggio in un’altra chat dello spazio mostra in alto una striscia per
qualche secondo, con chi ha scritto, **Nuovo messaggio** (mai le sue parole) e **Rispondi**, che apre quella chat. Mai per
le chat nascoste, né per una chat silenziata.

**Perché:** una chat in silenzio conta comunque nella lista, così niente di ciò che è arrivato va perso: solo il
telefono smette di chiamarti lì. I suoi suoni restano solo su questo telefono, con la chat nei dati cifrati dello
spazio, perché ogni telefono ha i suoi suoni: un dispositivo collegato tiene i suoi, e l’altro telefono non ne sa
niente.

- **Nelle chat nascoste** non ci sono livelli, e il primo suono proprio chiede prima: chi è vicino e lo sente può capire
  di quale chat si tratta, anche a telefono bloccato. La notifica continua a non dire nomi, e Android la tiene come una
  senza suono. La scelta resta cifrata, dentro le chat nascoste.{+ Lo stesso vale per le chat degli account Matrix, XMPP
  e Nostr di un posto nascosto: in silenzio, non dicono nulla, nemmeno «New message».}
- **Uno spazio chiuso, e le chat nascoste chiuse senza «Ricevere da chiuse»,** non sanno in quale chat è arrivato un
  messaggio, quindi lo segnalano come dicono le impostazioni dell’app.
- **Solo su Android** per ora: la web app segnala ogni chat come dicono le sue impostazioni.

**Rispondi dalla notifica** (Android): la notifica non dice mai chi ha scritto. Dai a una chat un segno che conosci solo tu, per esempio 🌻, e
avrà una seconda notifica, silenziosa, con quel segno e **Rispondi**; Android chiede il blocco del telefono prima di accettare la tua risposta. Mai per
le chat nascoste, né per una chat bloccata con un PIN.

### Messaggi vocali

Nella chat di un contatto, senza niente di scritto, tieni premuto il microfono alla fine della barra dei messaggi
mentre parli, e lascia per inviare; scorri a sinistra prima di lasciare per scartarlo invece. Una pressione di meno di
un secondo viene presa per uno sbaglio e non invia nulla. Dopo un minuto si invia da solo. La prima volta, Android
chiede se Erevos può usare il microfono: registra solo mentre lo tieni premuto. Con TalkBack, toccalo una volta per
iniziare e di nuovo per inviare. Tocca un messaggio vocale per riprodurlo, e toccalo di nuovo per fermarlo. I messaggi
vocali hanno gli stessi segni degli altri, e seguono l’impostazione dei messaggi effimeri della chat.

**Blocca, e ascolta prima:** mentre tieni premuto il microfono, scorri in alto fino al lucchetto e continua a registrare
con il dito sollevato. Poi tocca la freccia per inviare, **Annulla** per scartarlo, o **Ferma** per ascoltarlo prima:
aspetta sopra la barra dei messaggi con **Ascolta** e **Invia**, e ✕ lo elimina. Resta solo in memoria finché quella
chat è aperta, e una nuova registrazione prende il suo posto. Il walkie-talkie invia mentre parli, quindi non ha Ferma.
Un minuto al massimo: l’orologio diventa rosso negli ultimi dieci secondi, e al minuto si ferma e aspetta allo stesso
modo, mai inviato da solo. Uscire dalla chat mentre registra lo scarta senza inviarlo.

**Comandi rapidi:** scrivi **/** nella barra del messaggio vuota e si apre un elenco: **/posizione**, **/promemoria**,
**/sondaggio**, **/uscita** e **/effimero**. Scrivi qualche lettera per restringerlo e tocca un comando per aprire ciò che
nomina, come il pannello **+**. Il comando da solo non invia nulla. Le parole seguono la lingua dell’app, e funzionano
anche quelle inglesi.

**Cambia la mia voce:** nei dettagli della chat con un contatto, **Cambia la mia voce** invia i tuoi messaggi vocali
in quella chat **Più grave** o **Più acuta**, della stessa durata. Il telefono cambia il suono prima che il messaggio
parta, quindi la tua voce non lo lascia mai; se il cambio non riesce, il messaggio non viene inviato. Solo il tuo
telefono conosce l’impostazione. Rende la tua voce difficile da riconoscere a orecchio, ma chi ha la registrazione e
tempo potrebbe annullarne una parte. Su Android 10 e successivi, e nei browser che creano Opus da sé (WebCodecs); il
walkie-talkie mantiene la tua voce.

**In parole:** tieni premuto un messaggio vocale, nella chat di un contatto o in un gruppo, e scegli **In parole**: il
telefono scrive ciò che è stato detto, da leggere o copiare. La prima volta scarica un modello vocale di 268 MB,
quando lo dici tu, dal server di Erevos stesso, che vede il tuo indirizzo come per ogni download; poi tutto avviene
sul tuo telefono, e né il suono né le sue parole lo lasciano. Capisce circa cento lingue, tra cui il greco, e
riconosce quella parlata. Quando la confonde con un’altra, sceglila in **Lingua parlata**: non serve un altro download,
le parole vengono riscritte, e resta così finché non scegli di nuovo **Automatico**. Può sbagliare, e le parole non
vengono conservate. **Elimina il modello vocale**, sotto, libera lo spazio. Solo su Android, e serve un telefono con
circa 2 GB di memoria libera, perché mentre scrive ne occupa circa 1,5 GB; se non riesce, il tentativo successivo riapre
il modello. Dove nessuno parla, nel silenzio o nel rumore, non scrive nulla, invece di parole che nessuno ha detto.

**Parla per scrivere:** tocca il microfono accanto al campo del messaggio, in una chat o in un gruppo, e scegli **Parla per scrivere**: da allora, tenendo premuto il microfono ascolta invece di registrare un messaggio vocale, finché non scegli **Messaggio vocale** nello stesso menu. Parla; tocca **Fatto**, e le tue parole vengono scritte nel campo, da cambiare prima di inviarle. Usa lo
stesso modello vocale di **In parole**, scaricato una volta quando lo dici, e tutto avviene sul tuo telefono: né la
tua voce né le sue parole lo lasciano, e il suono non viene conservato. Ascolta fino a due minuti e può sbagliare.
Solo su Android. Qui **Lingua parlata** è una scelta a parte, per quello che dici tu. Ogni spazio conserva le proprie
scelte, e così le sue chat nascoste.

**Traduci:** tieni premuto un messaggio, nella chat di un contatto o in un gruppo, e scegli **Traduci**: il telefono lo
traduce nella tua lingua, da leggere o copiare, tra greco, inglese, tedesco, spagnolo, francese e italiano. Indovina
la lingua del messaggio; tocca un’altra sotto **Da** o **In** per cambiare l’una o l’altra. La prima volta per una
lingua scarica i suoi modelli di traduzione, da 60 a 95 MB ciascuno, quando lo dici, dal server di Erevos, che vede il
tuo indirizzo come per ogni download; due lingue nessuna delle quali è l’inglese passano per l’inglese, con un modello
per ciascuna. Poi tutto avviene sul telefono, e né il messaggio né la sua traduzione lo lasciano. I modelli sono
OPUS-MT, dell’Università di Helsinki (CC-BY 4.0). Può sbagliare, e la traduzione non viene conservata. **Elimina i
modelli di traduzione**, sotto, libera lo spazio. Solo su Android.

**Perché:** su Android 10 e successivi, nell’app web e su un computer, un messaggio vocale è Opus a 32 kbit/s, circa 240
KB al minuto, come li inviano Telegram, Element e Conversations: il massimo di chiarezza utile per la voce. Su Android 9
e precedenti, e in Safari prima di iOS 18.4 e macOS 15.4, è AAC a 64 kbit/s, circa 480 KB al minuto. Di più non si
sentirebbe in una voce, ma sarebbe più lento da inviare, soprattutto via Bluetooth. Ogni Erevos li riproduce entrambi:
Safari prima della 18.4 riproduce l’Opus quando Erevos lo riconfeziona per lui, e dove un browser non può riprodurne
uno, Erevos lo dice.

- **Tramite il server, o da vicino,** crittografati end-to-end come le parole, in più pezzi. Nessuno nel mezzo può
  ascoltarli, ma dai pezzi il server, o chi ascolta da vicino, può capire che è stato inviato qualcosa di lungo, e più o
  meno quanto. Da vicino vanno solo al telefono di un contatto che si sa essere vicino.
- **Sul telefono** ogni suono è conservato in un file tutto suo, sigillato con una sua chiave, che solo la cronologia
  sigillata della chat contiene. Quando il messaggio se ne va, eliminato, scomparso o perché il più vecchio, se ne va
  anche il suo file. Quanti di questi file ci sono, e le loro dimensioni, mostrano più o meno quanti messaggi vocali
  conserva il telefono, in tutti i suoi spazi insieme, non in quale.
- **Mentre viene riprodotto** il suono è dissigillato nella cache di Erevos, ed eliminato appena si ferma. Se Erevos
  viene chiuso mentre registra o riproduce, quello che è rimasto se ne va la prossima volta che si apre una chat.

**Continua a suonare:** esci dalla chat mentre un messaggio vocale suona, e continua, con una piccola barra per metterlo in pausa, cambiarne la velocità
o fermarlo. Mentre registri, il pulsante di pausa ferma per un momento e riprende nello stesso messaggio. Una registrazione interrotta perché sei uscito
dalla chat aspetta lì, solo in memoria, da ascoltare o da inviare. Nelle chat nascoste entrambe finiscono con la chat.

### Foto e file

Nella chat di un contatto, tocca **+** accanto al campo del messaggio, che si apre dove c’era la tastiera, poi **Foto**
per sceglierne una dalle foto del telefono, **Fotocamera** per scattarne una, o **File** per qualsiasi altra cosa, fino
a 200 MB. Sotto di essi, **Qualità della foto** imposta come partono le foto, ed
Erevos se lo ricorda:

- **Originale** (l’impostazione predefinita): la foto esattamente com’era, a dimensione piena, senza perdita di
  qualità. Viene tolto solo quello che dice oltre all’immagine: dove è stata scattata, il telefono, l’ora, le
  miniature. Il suo nome è semplicemente «photo».
  Anche una foto inviata con **File** (JPEG, PNG, GIF o WebP, fino a 64 MB) parte senza tutto questo, con il suo nome;
  per un file HEIC o AVIF, o più grande, Erevos chiede prima, perché non può toglierli.
- **90%** e **75%:** una foto nuova, più piccola, più veloce da inviare, che non dice nient’altro che la sua immagine.

Ciò che invii compare subito nella chat, con la parte già inviata. Continua anche se esci dalla chat, e quando la riapri mostra a che punto è, tranne nelle chat nascoste che si sono chiuse.
Le sue foto e i suoi file fino a 32 MB arrivano da soli; tocca uno più grande per prenderlo.
Continua ad arrivare anche se esci dalla chat, e quando la riapri mostra a che punto è. Nelle chat nascoste si ferma quando si chiudono, e il tocco successivo riprende da lì.
Finché una foto non è arrivata, il suo posto la mostra piccola e sfocata: quella piccola immagine è arrivata
dentro il messaggio cifrato. Una foto nascosta e una foto da vedere una volta non ce l'hanno, né quella di un Erevos più vecchio.
Tocca una foto per
vederla a tutto schermo, con le sue dimensioni: due dita o un doppio tocco la ingrandiscono, un dito la sposta mentre
è ingrandita, e un tocco nasconde o mostra ciò che ha intorno. Tocca un file per salvarlo. Erevos ruota con il
telefono finché la sua **Rotazione automatica** è attiva, e una foto mostrata da sola ruota anche quando è
disattivata. **Salva** mette una copia in una cartella che scegli la prima volta, e **Salva in un’altra cartella** la
cambia. Foto e file hanno gli stessi segni degli altri messaggi, e seguono l’impostazione dei messaggi effimeri della
chat.

- **Apri con un’altra app:** un file che non è una foto ha anche **Apri**, su Android: l’app del telefono per il suo
  tipo, un lettore PDF per esempio, lo legge dalla memoria di Erevos, senza che resti una copia sul telefono, e il
  collegamento viene lasciato quando si apre il file successivo o lo spazio si blocca. Erevos chiede prima, perché
  quell’app è fuori da Erevos e dalla sua cifratura, e non apre mai così pagine web, disegni o pacchetti di app, che
  potrebbero andare su internet fuori da Tor: salvali invece.
- **Come viaggiano:** ogni file viene crittografato sul telefono con una chiave tutta sua, in pezzi tutti della stessa
  dimensione, e messo sul tuo server. Al contatto vanno solo dove sono i pezzi e la chiave, crittografati end-to-end. Il
  suo telefono prende i pezzi tramite il suo server, così il tuo server non vede mai l’indirizzo del suo telefono,
  controlla ogni pezzo, e poi li elimina dal server. I pezzi che nessuno prende vengono eliminati dopo 14 giorni.
- **Che cosa vede il server:** quanti pezzi ci sono e la loro dimensione, quindi più o meno quanto è grande il file, e
  quando. Non che cosa sia o per chi.
- **Un file parte così com’è,** con qualsiasi cosa dica al suo interno: l’autore di un documento, o il luogo e il
  telefono di una foto se la invii con **File**. Invia le foto con **Foto**.
- **Sul telefono** ogni file è conservato nei suoi pezzi, come hanno viaggiato, sigillato con una sua chiave, che solo
  la cronologia sigillata della chat contiene. Quando il messaggio se ne va, se ne vanno anche i suoi pezzi. Quanti
  pezzi ci sono mostra più o meno quanto conserva il telefono, in tutti i suoi spazi insieme, non in quale. Una foto
  viene mostrata dalla memoria, mai scritta dissigillata. Il selettore di foto del telefono consegna una copia nella
  cache di Erevos, eliminata appena letta, e una foto scattata qui non viene conservata tra le foto del telefono.
- **Le foto e i file salvati** sono fuori da Erevos, non sigillati: chiunque abbia il telefono può aprirli.
- **Solo tramite il server:** i file hanno bisogno del suo archivio di file, anche quando il contatto è vicino. Un server
  più vecchio di questa versione non può accettare file: aggiornalo.
- **Più foto insieme:** scegline fino a 20, o condividile con Erevos da un’altra app, e si vedono prima in un foglio: scrivi qualcosa insieme, togline
  una, aggiungine un’altra e inviale come un blocco, con le parole sotto. Ognuna resta un messaggio a sé.
- **Cambia una foto prima che parta:** **Copri** mette un riquadro tutto nero su un volto, un nome o un numero, e niente
  di ciò che sta sotto lascia il telefono. **Trova i volti**, su Android, li cerca sul telefono stesso e può perderne uno girato o piccolo, quindi
  guarda tutta la foto. Ci sono anche **Ritaglia** e **Disegna**.
- **Un video,** su Android, si può tagliare a una sua parte o rimpicciolire prima che parta, solo sul telefono.
- **Scansiona un foglio** (Android), sotto **+**: fotografa una pagina, metti i quattro angoli sul suo bordo se Erevos non l’ha trovato, e
  invia una o più pagine come PDF. Tutto è fatto sul telefono.

### Altro sotto +

Sotto **+** c’è altro da inviare oltre a foto e file (anche la faccina alla fine del campo del messaggio apre gli
sticker):

- **Sticker:** uno dei 576 sticker integrati in Erevos, in 24 serie da 24 (tra cui **Lune**, **Cani**, **Grecia**,
  **Parole** e **Golosità**), disegnati da ogni telefono da sé: viaggia solo il loro nome, così non viene mai scaricato
  niente. Un Erevos di prima di questa funzione mostra invece la sua emoji. Tutti tranne le parole e le golosità si
  muovono un po’ per qualche secondo quando arrivano e quando li tocchi, poi stanno fermi; con l’impostazione del
  telefono che riduce le animazioni attiva, restano fermi. Le parole appaiono nella lingua dell’app.
- **Colpetto:** invia lo sticker della campanella come colpetto, cifrato end-to-end come ogni messaggio. Sotto, la chat
  dice **Hai dato un colpetto a NOME** o **NOME ti ha dato un colpetto**, e il suo telefono vibra due volte all’arrivo
  mentre {=Erevos} è in vista, a meno che la chat sia silenziata. Al massimo uno ogni 10 secondi. Un Erevos di prima mostra
  la campanella.
- **Come immagine:** in una chat di un’altra rete che accetta solo immagini, uno sticker integrato parte invece come la
  sua immagine: 512 per 512 con sfondo trasparente, disegnata sul tuo telefono o computer dalle stesse forme, ferma, con
  le parole nella lingua dell’app. Non viene scaricato niente per farla.
- **Miei**, tra gli sticker, contiene quelli che crei dalle foto. **Nuovo sticker da una foto** ne ritaglia uno
  quadrato, lo rimpicciolisce (512 per 512, al massimo circa 100 KB) e tiene solo la sua immagine, niente di dove o con
  che cosa è stata scattata. È conservato sigillato nello spazio, o nelle chat nascoste in cui è stato creato, e appare
  solo lì, fino a 100; tienine premuto uno per eliminarlo. Come il resto, va in un backup, sigillato, e mai agli altri
  dispositivi dell’account. Parte come parte una foto, crittografato end-to-end tramite il server, segnato come sticker,
  così appare da solo senza nuvoletta; un {=Erevos} di prima di questa funzione lo mostra come foto. Tieni premuto uno
  sticker che qualcuno ti ha inviato e tocca **Aggiungi ai miei sticker** per tenerlo.
- **Posizione** (su Android): invia dove ti trovi, una volta, come luogo. La prima volta, Android chiede se Erevos può
  usare la posizione. Il telefono cerca in tutti i modi che ha insieme: via satellite, quando hai consentito la posizione
  precisa, e con la sua posizione di rete, che su molti telefoni chiede a Google o al produttore del telefono. Si apre
  subito un foglio che dice che sta cercando; al chiuso, dove i satelliti si vedono male, può volerci fino a un minuto. Se
  non arriva niente in tempo, propone il luogo che il telefono ha trovato negli ultimi dieci minuti, dicendo quanto tempo
  fa, oppure dice perché non ne è stato trovato nessuno, con **Riprova** e la schermata del telefono che lo cambia. Erevos
  guarda solo quando tocchi, ti mostra il luogo prima che parta, e non ti segue dopo. Il messaggio contiene solo le
  coordinate, crittografate end-to-end. **Mostra sulla mappa**, su un telefono, apre sotto la mappa di Erevos stesso,
  quella tenuta sul telefono; se nessuna ha il luogo, lo dice, e al server non si chiede nulla prima che tocchi **Trova una
  mappa**: questo prende l’intero elenco di mappe del server, mai il luogo, e propone la mappa che lo ha, con la sua
  dimensione, che arriva con **Scarica**. Tocca quella mappa e riempie lo schermo: un dito la sposta, due che si avvicinano o si allontanano la portano più vicino o più lontano, come **+** e **−**, e **Torna al luogo** rimette il luogo al centro. **Apri nelle mappe** passa il luogo
  alla tua app di mappe, che potrebbe caricare la sua mappa da internet. Un Erevos di prima di questa funzione mostra le
  coordinate come parole.
- **Scheda contatto:** invia un contatto tra quelli del tuo telefono come scheda, con nome, numeri e indirizzi email,
  crittografati end-to-end. L’altra persona vede la scheda con **Aggiungi ai contatti**; un Erevos di prima di questa
  funzione la mostra come parole. Nelle chat nascoste scegli solo tra i contatti tenuti nel luogo nascosto, mai quelli
  del telefono.
- **Sondaggio:** una domanda con due opzioni o più, fino a 12, e, con **Più di una risposta**, più di una da scegliere.
  Tocca un’opzione per sceglierla, di nuovo per ritirarla; ogni opzione mostra quanti l’hanno scelta, e chi. I voti
  viaggiano dentro la crittografia, come le reazioni. Un Erevos di prima di questa funzione mostra la domanda e le sue
  opzioni come parole, a cui rispondere a parole.
- [~] **Richiesta di pagamento** (chiesta da un’altra app, come Fasouli): un importo e per cosa, come scheda. Chi la riceve
  tocca **Pagato** quando ha pagato, e il tuo telefono lo sa; non si può annullare. Poi **Segna in Fasouli**, su Android,
  la segna incassata lì. Erevos non sposta denaro e non conosce banche: la scheda dice solo cosa è stato chiesto. Solo
  nelle chat con un contatto, mai in quelle nascoste. Un Erevos precedente mostra l’importo come testo.

**Perché:** un pacchetto di sticker scaricato da internet direbbe a un server che questo telefono ha {=Erevos}, quindi gli
sticker sono integrati e viaggiano solo i loro nomi. I tuoi sono elencati in un unico valore sigillato della stessa
dimensione per ogni spazio e posto nascosto, usato o no, così un elenco in uso sembra uno che non lo è: 100 è quanto
contiene. Un luogo si invia solo da Android: su un computer o nella web app, il browser chiederebbe a un servizio
esterno dove si trova.

### Anteprime dei link

Un link in un messaggio è sottolineato, e si apre solo quando lo tocchi e lo confermi. Con **Anteprime dei link**
attivo, nei dettagli di una chat, un link che invii parte con la sua anteprima: mentre lo invii, questo telefono
scarica la pagina e ne prende il titolo, una riga di descrizione e una piccola immagine, che vanno dentro il messaggio,
crittografati end-to-end. Il telefono che lo riceve non scarica nulla: mostra quello che è arrivato. È disattivato
finché non lo attivi, e allora è attivo per tutte le chat dello spazio;
ogni posto di chat nascoste ha un suo interruttore, nei dettagli di una chat lì.

**Perché:** solo il telefono di chi invia scarica la pagina, così il telefono che riceve un link non raggiunge nessun
sito scelto da qualcun altro, e non mostra a quel sito niente di sé, nemmeno il suo indirizzo.

- **Il sito vede l’indirizzo internet di questo telefono**, e quando, come lo vedrebbe da un browser, ma non per chi è
  il messaggio. Con **Tramite Tor** attivo, nelle **Anteprime dei link**, la pagina e la sua immagine vengono
  scaricate solo tramite Tor, qualunque sia l’impostazione Tor dello spazio, quindi il sito non vede l’indirizzo. È
  più lento e aspetta mentre Tor si avvia; una pagina che ti manda altrove, o che non fa entrare Tor, non ha
  anteprima. Mentre tutto nello spazio passa da Tor (**Tutto** in Tor), le anteprime si creano solo con **Tramite
  Tor** attivo.
- {=Erevos} su un computer non ne crea, ma mostra lo stesso quelle che arrivano.
- **Via LoRa**, che trasmette poco, un messaggio parte senza la sua anteprima piuttosto che aspettare, e qui non ne
  tiene nessuna.
- Un’anteprima è quello che la pagina dice di sé, vero o no. Un Erevos di prima di questa funzione mostra il link senza.

### Chiamate vocali e videochiamate

Nella chat di un contatto, tocca la cornetta verde in alto per una chiamata vocale, o la videocamera blu accanto per
una videochiamata. La prima volta, Android chiede se
Erevos può usare il microfono, e la fotocamera per il video. Il suo telefono squilla mentre {=Erevos} è aperto lì, su
qualsiasi schermata dello spazio: tocca **Rispondi** o **Rifiuta**. Durante la chiamata puoi disattivare il microfono,
cambiare l’altoparlante, spegnere la tua fotocamera, passare dalla fotocamera anteriore a quella posteriore, e
**Chiudi**. Ogni chiamata lascia una riga nella chat, come quanto è durata, o
una chiamata persa.

- **Rispondere con video o solo con la voce:** una chiamata che squilla offre **Rispondi**, solo con la voce, e
  **Rispondi con video**, nelle chiamate di Erevos{+ e in quelle di XMPP e Matrix}; in una chiamata di gruppo sono
  **Partecipa** e **Partecipa con video**. Una videochiamata a cui rispondi solo con la voce inizia con la fotocamera
  spenta.
- **Dove va il suono** (Android): con cuffie Bluetooth o con filo collegate, **Altoparlante** diventa **Uscita audio**:
  mostra dove va ora il suono, **Telefono**, **Altoparlante**, **Cuffie** o **Bluetooth**, e un tocco li elenca tutti, le
  cuffie Bluetooth con il loro nome, per scegliere. Delle cuffie collegate all’inizio della chiamata, o durante, prendono
  il suono, come in una telefonata, e accendere la fotocamera lo lascia lì; quando si scollegano, il suono torna al
  telefono, o all’altoparlante in una videochiamata.
- **Attivare la fotocamera dopo:** **Attiva fotocamera**, nella schermata della chiamata, funziona quando l’app
  dell’altra parte può cambiare una chiamata mentre è in corso; una chiamata di gruppo resta come vi sei entrato.
- **Chiamate post-quantistiche:** tra due {=Erevos} abbastanza recenti, il suono e l’immagine di una chiamata vengono crittografati anche una seconda volta, fotogramma per fotogramma, con una chiave concordata nella vostra chat, che è post-quantistica: chi registra la chiamata oggi non potrà aprirla in futuro, nemmeno con un computer quantistico. La schermata della chiamata dice **Crittografato end-to-end, post-quantistico**; con un {=Erevos} più vecchio dall’altra parte dice **non post-quantistico**, e la chiamata va come prima. Una chiamata in un gruppo post-quantistico (fino a 30 membri) è anch’essa post-quantistica; in ogni altro gruppo la schermata dice **non post-quantistico**. L’immagine va allora in VP8.
- **Schermo registrato:** su Android 15 e successivi, finché lo schermo di una chiamata viene registrato, Erevos lo dice all’altra parte, e la chiamata lo mostra in rosso su entrambi gli schermi, anche in un gruppo. Lo sa solo un {=Erevos} recente quanto questo. Un Android più vecchio, un computer, un browser o una fotocamera puntata sullo schermo non dicono nulla: nessun avviso non vuol dire che nulla registri.
- **Aggiungere il video a una chiamata vocale:** in una chiamata vocale di Erevos, **Aggiungi video** accende la tua
  fotocamera quando l’altra persona dice sì; se dice no, la chiamata resta vocale.
- **La tua immagine:** in una videochiamata la tua fotocamera riempie lo schermo finché non arriva l’immagine
  dell’altro; poi passa in una piccola finestra nell’angolo in alto, su entrambi i telefoni, così ognuno vede l’altro
  e sé stesso.
  Trascinala con il dito dove vuoi, sopra i pulsanti: resta lì fino alla fine della chiamata.
- **Quanto è nitida l’immagine:** più nitida mentre la chiamata va diretta da telefono a telefono, con il Wi-Fi e con i
  dati mobili, dove può usare fino a circa 2 GB all’ora, tra inviati e ricevuti. Tramite un server per le chiamate ne
  usa fino a circa 1 GB. Su una rete debole diventa meno nitida da sola, per non fermarsi.
- **Qualità:** il pulsante con questo nome nella chiamata. **Automatico** arriva fino a 720p. **Meno dati** rende piccole
  tutte e due le immagini (360p), se anche il loro {=Erevos} lo ha. **1080p** ingrandisce l’immagine che invii, solo mentre
  la chiamata va diretta; solo per quello che invii può usare circa 2 GB all’ora, e scalda il telefono. Alla chiamata successiva torna Automatico.
- **Registrare una chiamata:** nella chiamata, **Registra chiamata** chiede prima all’altra parte. Nulla viene registrato
  prima del suo sì, e finché dura lo dicono entrambi gli schermi. Ognuno di voi può fermarla, e si ferma con la chiamata. Si
  registra solo l’audio, mai l’immagine; finché un microfono è muto, da lì non si registra nulla. La registrazione è nella
  chat, dove la ascolti come un messaggio vocale; oltre la mezz’ora arriva in parti. È cifrata, va nei backup di chi
  l’ha fatta, non sui suoi dispositivi collegati, e se ne va con i messaggi effimeri della chat. Entrambe le parti hanno bisogno di un {=Erevos} nuovo quanto
  questo, e di una chiamata **post-quantistica**. Non nelle chiamate di gruppo{+, né nelle chiamate delle altre reti}.
  Nessuno può impedire all’altra parte di registrare con un altro apparecchio, e in molti paesi registrare senza il sì
  dell’altra persona è reato.
- **Mostrare il tuo schermo:** in una chiamata, **Mostra lo schermo** lascia vedere dal vivo all’altra parte ciò che
  c’è sul tuo telefono (Android), anche fuori da Erevos, per esempio per un aiuto con un’impostazione. Guarda soltanto
  e non può toccare nulla, a meno che tu prepari **Aiuto da una persona di fiducia**, più sotto. Erevos non si vede
  mai: al suo posto c’è nero. Tutto il resto sì: foto, altre app, le loro notifiche e ciò che scrivi. Finisce con
  **Smetti di mostrare**, con **Ferma** nella sua notifica, quando lo schermo si spegne o si blocca, e con la
  chiamata. Intanto la tua fotocamera è spenta. Su un computer scegli uno schermo o una finestra, ed Erevos copre le
  tue chat finché mostri. Un iPhone, il browser di un telefono e Sailfish OS possono solo guardare. Tutte e due le
  parti hanno bisogno di un {=Erevos} recente come questo. Non nelle chiamate di gruppo{+, né in quelle XMPP e
  Matrix}. Nessuna banca e nessun servizio chiede di vedere il tuo schermo: se te lo chiedono, chiudi la chiamata.
- **Indicare sul suo schermo:** mentre un telefono Android ti mostra il suo schermo, tocca l’immagine e lì compare per
  un momento una freccia con il tuo nome. Non preme nulla. Le serve un permesso su quel telefono, **Mostra sopra altre
  app**, che {=Erevos} chiede prima di mostrare lo schermo; se Android non lascia attivarlo, apri prima lì le
  **Informazioni app** di {=Erevos}, tocca ⋮ e **Consenti impostazioni con limitazioni**. **Più vicino** ingrandisce
  l’immagine, e il dito la sposta.
- **Lasciare che qualcuno tocchi per te:** su Android, una persona di fiducia può anche toccare il telefono che
  mostri, per esempio per ingrandire le lettere. Serve una seconda piccola app, **Erevos Help**, e il suo permesso di
  accessibilità: preparala una volta, quando non sei al telefono con nessuno, da **Impostazioni → Privacy e sicurezza
  → Aiuto da una persona di fiducia**, e scegli lì chi può chiederlo.
  [Scarica Erevos Help](https://github.com/azzinder/erevos-releases/releases/latest/download/erevos-help-android.apk): il file arriva subito, senza pagine web, e Android chiede se installarlo. Non prenderla da nessun’altra
  parte.
  Si possono scegliere solo contatti che hai
  verificato di persona, e nessuno è attivo in partenza. In una chiamata in cui mostri il tuo schermo, l’altra parte
  tocca **Chiedi di toccare**, e tu dici sì in quella chiamata, per 5, 10 o 15 minuti. Per tutto il tempo si vedono
  sopra a tutto una cornice rossa e il pulsante **Ferma**, e quando tocchi tu lo schermo, aspetta. Non può mai aprire
  Erevos, installare un’app, cambiare permessi o blocco, né toccare dove il telefono riconosce una banca o una
  password. Erevos Help riconosce le banche dal nome e dagli schermi che non si lasciano fotografare, quindi qualcuna
  può sfuggirgli: tieni chiusa la tua banca. Quello che è stato aperto resta scritto in Erevos Help per 30 giorni,
  solo sul tuo telefono, mai chi ha aiutato. Non dove è attiva la Protezione avanzata di Android.
- **Cambiare fotocamera:** **Gira** passa alla fotocamera successiva. Su un computer compare solo se c’è più di una
  fotocamera.
- **La chat sul video:** in una videochiamata con un contatto, **Chat** mette la chat sopra la sua immagine,
  trasparente: trascinala dall’alto, ingrandiscila o rimpiccioliscila dall’angolo e scrivi come nella chat. ✕ o di
  nuovo **Chat** la nasconde. Non nelle chiamate di gruppo.
- **Come si collega la chiamata:** tieni premuto per un momento lo schermo della chiamata per vedere quanto audio
  dell'altro si è perso o è stato ricostruito, che si sente come vuoti, quante volte è successo, il tempo di andata e
  ritorno, il percorso della chiamata e quanto ci ha messo a squillare e a collegarsi. Un tocco lo chiude. Si misura solo
  sul tuo telefono e aiuta a capire perché una chiamata si sente male.

**Una chiamata a un telefono che la riceve in ritardo:** quando il suo telefono riceve la tua chiamata tardi, per
esempio perché legge tramite Tor, **Chiamata in corso…** resta visibile fino a un minuto e un quarto, e appena squilla
là, squilla per 45 secondi da quel momento, così una chiamata arrivata in ritardo non squilla sul suo telefono solo
per fermarsi subito. Il suo telefono legge inoltre una chiamata prima di tutto ciò che ha da inviare, e dopo un cambio
di rete (dal Wi-Fi ai dati mobili) torna subito ad aspettare chiamate.

**Una normale chiamata sulla rete mobile:** quando un contatto ha il suo numero di telefono collegato, o è collegato a
uno dei tuoi contatti con un numero (**Collega a uno dei miei contatti** nella sua chat, prima un numero di cellulare),
il tastierino arancione in cima alla sua chat, prima della videocamera, apre un tastierino con quel numero già
scritto{~, e lo stesso fa quello in cima a una conversazione SMS}. È {~il **Telefono** di Erevos quando Erevos è l’app
Telefono, altrimenti |}quello del telefono: tocca lì il tasto di chiamata. Una chiamata del genere
passa dalla rete dell’operatore telefonico e non è crittografata{~, come non lo è un SMS normale}. Le chat nascoste e i
computer non ce l’hanno.

- **Crittografata end-to-end:** la chiamata si avvia con messaggi tramite il server, o tramite Nostr quando non c’è
  nessun server tra voi, crittografati come gli altri. Questi portano la chiave che crittografa la chiamata stessa, così
  nessuno nel mezzo può ascoltare, nemmeno il server per le chiamate qui sotto.
- **Tramite il server per le chiamate:** un server configurato con il kit in \`deploy/relay\` ha accanto un server per
  le chiamate. Con **ANONYMOUS**, la chiamata passa da lì, così il telefono del tuo contatto non conosce il tuo
  indirizzo IP. Con **SPEED**, la chiamata va diretta da telefono a telefono dove può, nel modo più veloce, e tramite il
  server per le chiamate dove non può; il telefono del tuo contatto vede il tuo indirizzo in entrambi i casi. Via Wi-Fi
  o dati mobili, ovunque.
- **Senza un server per le chiamate** (un server sul tuo computer, per esempio, o nessun server): con **SPEED**, la
  chiamata va diretta da telefono a telefono via internet, senza chiedere prima. Ogni telefono vede allora l’indirizzo
  internet dell’altro, e un server di supporto dice a ciascuno il proprio. Alcune reti, soprattutto quelle mobili, non
  lasciano entrare nulla da fuori: la schermata della chiamata dice allora **Impossibile collegare direttamente la
  chiamata**, e un’altra rete, come un Wi-Fi, spesso aiuta. Con **ANONYMOUS**, Erevos chiede prima, e la chiamata
  funziona solo sulla stessa rete Wi-Fi. Con **INVISIBLE** non ci sono chiamate. Vedi [Quanto sei visibile?](#direct).
- **Senza internet:** sulla stessa rete Wi-Fi, sull’hotspot di un telefono, o sulla rete Wi-Fi che due telefoni creano
  (Wi-Fi Direct), con uno spazio aperto su entrambi, una chiamata non ha bisogno di nessun server: si avvia tramite il
  collegamento da vicino e va direttamente tra i telefoni (o i computer). Lo stesso vale per i messaggi di gruppo
  e le chiamate di gruppo.
- **In background (Android):** mentre uno spazio è aperto, Erevos continua a funzionare quando lo lasci, con Home, con
  Indietro nella sua prima schermata o togliendolo dalle app recenti, con una notifica silenziosa, «Erevos – Ready for
  calls and messages», che non appare sulla schermata di blocco. Resta in ascolto sul server e sui collegamenti con i
  telefoni vicini, così i messaggi arrivano: una notifica dice solo «New message», o quanti ne sono arrivati, e a
  telefono bloccato solo «Erevos». Una richiesta di messaggio, da qualcuno che ha solo il tuo link di contatto, fa la
  stessa notifica e lo stesso suono, e conta sull’icona, come qualsiasi messaggio. Una chiamata squilla con la suoneria
  del telefono e una notifica, «Incoming call» (o «Incoming video call») – «Open Erevos to answer», senza nome, anche
  sulla schermata di blocco e sul salvaschermo, e lo schermo si accende. Toccala per rispondere. Con il blocco con
  password attivo, una chiamata che squilla appare prima della password, ed Erevos si blocca appena finisce. Da
  bloccato, lo spazio continua dietro la schermata della password, quindi messaggi e chiamate arrivano comunque, e una
  chiamata appare sopra la schermata della password. Solo le chat e i gruppi di quello spazio arrivano così, e le chat
  nascoste con **Ricevere da chiuse** attivo; le altre chat nascoste dicono solo che è arrivato un messaggio, o
  squillano senza nome, se lo permetti (vedi Chat nascoste). Impostalo in **Impostazioni** → **Notifiche** → **In
  background**: **Ricevi e squilla** (l’impostazione predefinita) o **Solo mentre Erevos è visibile**, e **Avvisa dei
  nuovi messaggi** (l’impostazione predefinita) o **Nessun avviso**, che vale anche mentre Erevos è visibile. Anche lì,
  se Android li chiede, **Continua anche col risparmio batteria** e **Mostra le chiamate sulla schermata di
  blocco**. Sotto, **Solo lo spreco** (predefinito), **E i telefoni vicini** e **E il sonno** stabiliscono quanta batteria risparmia in secondo piano: la seconda spegne anche le radio per i telefoni vicini finché Erevos è in secondo piano, la terza lascia dormire anche il telefono, così Erevos guarda il server circa una volta al minuto e un messaggio o una chiamata può arrivare con uno o due minuti di ritardo.
- **E il sonno leggero:** una quarta scelta lì, tra **E i telefoni vicini** ed **E il sonno**. Il telefono può dormire, ma Erevos lascia aperta la sua attesa al server, così ciò che arriva sveglia il telefono e un messaggio o una chiamata arriva ancora subito dove la rete e Android lo consentono; Erevos guarda anche da solo ogni pochi minuti. È nuova e non ancora provata su molti telefoni: se con essa i messaggi arrivano in ritardo, scegline un’altra.
- **Quando Android lo chiude:** Android può comunque chiudere Erevos in background, per esempio quando il telefono ha
  poca memoria. Erevos tiene le sue chiavi solo finché uno spazio è aperto, quindi allora non può ripartire da solo: un piccolo guardiano suo, che Android lascia girare molto dopo aver chiuso l’app, chiede allora al server dello spazio aperto se sono arrivati messaggi, e dice solo «Nuovo messaggio», quanti, o «Chiamata in arrivo», mai chi; i messaggi stessi arrivano quando apri Erevos. Se il telefono chiude anche il guardiano, riparte da solo. Non aspetta nulla finché la VPN propria dell’app è attiva, per uno spazio o una chat che passa da Tor, per le chat nascoste, né con la notifica dei messaggi disattivata. Senza di lui, una notifica discreta dice «Chiuso da Android», con in breve il motivo dato da Android, e non arriva nulla finché non lo apri. Da Android 11 in poi, lo stesso punto in **Impostazioni** → **Notifiche** → **In background** dice anche quando
  è successo l’ultima volta e perché, come Android l’ha conservato, per un mese. Nulla di ciò lascia il telefono. Se il
  telefono aveva poca memoria, chiudere altre app aiuta; se Erevos si è bloccato, dicci quando.
- **Notifiche ad app chiusa (Android):** per un telefono che chiude comunque Erevos, o uno spazio che lasci
  bloccato. Con un’app UnifiedPush installata (come ntfy, che porta i push dal suo server), **Impostazioni** →
  **Notifiche** → **Notifiche ad app chiusa** → **Attiva** le chiede un indirizzo push per lo spazio, e il tuo server vi
  invia un push quando arriva qualcosa. Finché nessuno spazio è aperto, Erevos mostra allora «Nuovo messaggio» o quanti
  ne sono arrivati, o «Chiamata in arrivo» con «Apri Erevos per rispondere», o «Chiamata persa»: mai chi, né in quale
  spazio. Il push non porta né messaggi né mittente, e quello che dice è cifrato per questo telefono, ma il server
  dell’app UnifiedPush vede quando arriva qualcosa. Finché uno spazio è aperto, Erevos aspetta da solo sul server, come
  senza di esse. Ogni spazio ha un suo indirizzo, e l’app UnifiedPush mostra Erevos lo stesso numero di volte, quanti
  che siano gli spazi che le attivano. Il tuo server deve essere abbastanza recente da accettare questi indirizzi. Il
  pulsante antipanico li rimuove tutti.
  Chi vede Erevos in quella lista può capire che qualche spazio qui le ha attivate, anche uno che non mostri.
  Uno spazio su un altro server si registra con la chiave di quel server, che l’app UnifiedPush vede: lasciale disattivate
  in uno spazio che non mostri. In ANONYMOUS e INVISIBLE, l’app UnifiedPush si collega da sola al suo server, fuori da Tor,
  quindi quel server vede l’indirizzo internet del telefono: Erevos lo dice prima di attivarle.
  **Cambia app**, lì quando sul telefono ci sono due o più app UnifiedPush (come ntfy e NextPush), ti lascia sceglierne
  un’altra senza disinstallarne nessuna: ciò che era registrato con la vecchia se ne va, questo spazio si registra subito
  con la nuova, e un altro spazio che le ha attive passa a lei quando si riapre.
- **Il numero sull’icona:** con **Avvisa dei nuovi messaggi** attivo, quando esci da Erevos con messaggi non letti
  nelle chat e nei gruppi dello spazio aperto, la notifica resta, senza suono, e dice quanti sono, con quelli che
  segnala dopo; se ne va mentre Erevos è visibile, e torna quando lo lasci, finché non li hai letti. Non conta i
  messaggi di una chat in silenzio (vedi Notifiche di questa chat), né quelli di una chat nascosta quando esci. Il
  launcher di Android la mostra sull’icona di Erevos, come numero o, su alcuni telefoni come i Pixel, come punto.
  **Impostazioni** → **Notifiche** → **Numero sull’icona** lo disattiva: allora la notifica parla solo di ciò che è
  arrivato dall’ultima volta che avevi Erevos aperto, e il numero del launcher se ne va con lei. Un messaggio eliminato
  per tutti prima che tu lo legga, o letto su un computer collegato, non conta più.

  **Perché:** su Android solo una notifica può mettere un numero sull’icona di un’app, quindi la notifica resta finché
  ci sono messaggi in attesa; non dice più di quanti sono, come ha sempre fatto.
- **Uno spazio chiuso:** non riceve nulla, perché la sua chiave è in memoria solo mentre è aperto: i suoi messaggi
  aspettano sul suo server e arrivano quando lo apri. A meno che tu non scelga, in quello spazio, **Anche mentre è aperto
  un altro spazio** in **Impostazioni** → **Notifiche** → **In background** (l’impostazione predefinita è **Questo
  spazio solo quando è aperto**): allora, mentre un altro spazio è aperto e riceve, dice solo «New message», o quanti ne
  sono arrivati, con la stessa notifica di quello spazio, mai quale spazio, e le sue chat nascoste non dicono nulla.
  Quello che altri telefoni hanno portato al suo server conta come messaggio, anche le eliminazioni, e un messaggio
  inviatogli senza suono suona come al solito (vedi **Invia senza suono**). Per
  questo il telefono conserva gli indirizzi delle sue code sul suo server fuori dalla sua password, tra cui quella in cui
  scrive ciascuno dei suoi contatti, fino a 64 contatti, mai le sue chiavi, chi sono i suoi contatti o i messaggi, e
  chiede al server solo quanti ne sono arrivati, mai i messaggi stessi: restano lì finché lo spazio non si apre. A uno
  spazio che passa da Tor (**Messaggi** o **Tutto**, in **Cosa passa da Tor**) si chiede solo
  tramite Tor: mentre lo spazio aperto ha Tor disattivato, o il suo Tor si sta avviando o ha appena fallito, lo spazio
  chiuso non dice nulla, e quello che è arrivato viene detto appena lì Tor è pronto.

  **Perché:** uno spazio dietro una seconda password non deve mostrare di esistere, quindi questo è disattivato finché
  non lo attivi, e allora non dice più di quanto direbbe lo spazio aperto. Se gli si chiedesse direttamente dal
  telefono mentre un altro spazio è aperto, il suo server o qualcuno che osserva la rete potrebbe collegare i due spazi
  tramite l’indirizzo internet del telefono. Poiché ogni contatto scrive in una coda tutta
  sua, lo spazio deve chiedere anche di ciascuna di esse, altrimenti i loro messaggi non direbbero nulla. Il prezzo è
  che il suo server potrebbe capire che i due spazi sono su un unico telefono, e qualcuno che esamina il telefono con
  degli strumenti potrebbe scoprire che un secondo spazio conserva lì degli indirizzi, e quanti contatti ha.
- **Un punto per gli altri spazi:** in uno spazio con **Anche mentre è aperto un altro spazio**, **Punto negli altri
  spazi**, sotto (il predefinito è **Nessun punto**), mostra anche un piccolo punto sul lucchetto sopra le chat dello
  spazio aperto, appena è arrivato un messaggio a questo mentre era chiuso, finché non lo apri: mai quanti, né quale
  spazio. Funziona dove funziona la notifica: su Android, finché lo spazio aperto ha **Ricevi e squilla** e **Avvisa
  dei nuovi messaggi** attivi. Per questo il telefono tiene, accanto agli indirizzi sopra, solo se è arrivato un
  messaggio. Chi vede le chat dello spazio aperto vede anche il punto, e può intuire che c’è un altro spazio.
- **Quando il telefono si accende:** dove Erevos riceve in background, si avvia da solo dopo l’accensione del
  telefono, o dopo un aggiornamento di Erevos: **Avvia all’accensione del telefono**, in **Impostazioni** →
  **Notifiche** → **In background**, è l’impostazione predefinita, e **Aspetta che lo apra io** lì lo lascia chiuso
  finché non lo apri. Si avvia senza nessuno spazio aperto, perché uno spazio con password si apre solo con essa ed
  Erevos non conserva nessuna chiave sul telefono. Quindi, finché non apri uno spazio, non legge nessun messaggio, non
  mostra nulla di ciò che è arrivato e non squilla per nessuna chiamata. Solo gli spazi con **Anche mentre è aperto un
  altro spazio** chiedono al loro server se è arrivato qualcosa, senza prenderlo: una notifica silenziosa dice
  «Bloccato: dice solo che sono arrivati messaggi», e quando arriva qualcosa compare «Nuovo messaggio», o quanti ne
  sono arrivati, mai quale spazio, né chi o cosa; una chiamata conta come qualcosa che è arrivato, e non squilla. Gli
  spazi che passano da Tor non dicono nulla finché non si apre uno spazio. Se non c’è nessuno spazio così, o con
  **Nessun avviso**, solo una notifica silenziosa dice «Bloccato. Aprilo per ricevere di nuovo chiamate e messaggi.»,
  e toccarla apre Erevos. Nemmeno un Erevos senza password si apre da solo: anche lui dice che è bloccato finché non
  lo apri. Appena uno spazio è aperto, riceve e squilla come sempre. Solo su Android.

  **Perché:** dopo un riavvio Erevos non poteva dirti che dei messaggi aspettano finché non ti capitava di aprirlo.
  Senza la tua password non può comunque leggerli, quindi non dice più di quanto dice uno spazio chiuso.
- **Dove non può squillare:** fermato da Android (o dal risparmio batteria del telefono, o da un’impostazione del
  produttore del telefono), dopo il riavvio del telefono finché non apri Erevos e lo spazio una volta, in un altro
  spazio (dice solo che è arrivato un messaggio, se lo permetti, come sopra), o su un computer o nella web
  app mentre è chiusa. Lì una chiamata appare come chiamata persa quando Erevos si apre. Quando Android chiude Erevos
  mentre riceve e lo riavvia, come fa di solito, una notifica silenziosa lo dice: apri Erevos e lo spazio per ricevere
  di nuovo. Dopo **Forza interruzione**, con l’utilizzo della batteria impostato su Con restrizioni, o quando lo chiude
  l’impostazione del produttore del telefono, Android non riavvia nulla, quindi nessuna notifica lo dice: la notifica
  «Erevos» semplicemente sparisce, e niente squilla finché non apri Erevos. **Autorizzazioni** (più sotto) lo dice in
  anticipo se una di queste è impostata. Lo stesso fa una,
  «Locked», quando lo spazio che riceveva si chiude (dopo il ripristino di un backup, per esempio) ed Erevos lascia lo
  schermo chiedendo la password. Una richiesta di messaggio non può chiamarti finché
  non la accetti.
- **Autorizzazioni (Android):** **Impostazioni** → **Generali** → **Autorizzazioni** mostra che cosa Android permette a
  Erevos di fare per chiamate e messaggi in background (notifiche, la notifica delle chiamate e il suo comparire in
  primo piano, la notifica dei messaggi, con le sue notifiche «Messages without sound» e «Messages with a chat's own
  sound», che tengono anche il numero sull’icona, le chiamate sulla schermata di blocco, il funzionamento col risparmio
  batteria, il funzionamento in background con l’utilizzo della batteria non impostato su Con restrizioni, la non
  sospensione quando non è usato, i dati mobili in background, il microfono) e per altre cose (il suono per i nuovi
  messaggi, le notifiche sulla schermata di blocco, le chiamate attraverso Non disturbare, la fotocamera, i telefoni
  vicini, i contatti, gli orari esatti per {~gli SMS inviati più tardi e |}i promemoria, la notifica dei promemoria una
  volta arrivato un promemoria), ognuna con il perché e un pulsante che apre la domanda o l’impostazione di Android
  stesso. Dice anche quando il telefono è in silenzioso o in vibrazione, quando è attivo il risparmio energetico, e
  quando Non disturbare è attivo e non lascia passare le chiamate di Erevos. Sui telefoni Huawei, Honor, Xiaomi, OPPO,
  realme, OnePlus, vivo, Samsung e ASUS dice anche dov’è l’impostazione del produttore, che Erevos non può leggere:
  tocca **Fatto** quando è impostata. Dopo ogni nuova versione, e la prima volta, si apre da sola quando chiamate o
  messaggi hanno bisogno di qualcosa.
  Nella schermata principale, una riga sopra le chat dice se il telefono è pronto a ricevere anche con Erevos chiuso:
  quando manca qualcosa di ciò che serve a chiamate e messaggi, dice cosa, e **Correggi** apre **Autorizzazioni**; con
  **Solo mentre Erevos è visibile**, lo dice, e un tocco apre quell’impostazione.
  Nella web app mostra che cosa permette il browser, vedi [Su iPhone](#iphone).
- **Una chiamata alla volta.** Una chiamata continua mentre passi da una schermata all’altra dello spazio. Finisce
  quando lo spazio si chiude, e una chiamata nelle chat nascoste quando queste si chiudono, cosa che non fanno durante
  una chiamata. Anche togliere Erevos dalle
  app recenti chiude una chiamata.
- Le chiamate non passano da un telefono vicino o dal Bluetooth. Lì, **Talkie** sotto **+** trasforma la chat in un
  walkie-talkie, e sopra il campo appare **Talkie attivo**: tieni premuto il walkie-talkie alla fine della barra mentre
  parli, lascia, e viene riprodotto sul suo telefono man mano che arriva, se la chat con te è aperta
  lì; altrimenti, aspetta come messaggio vocale. È un messaggio vocale più piccolo (circa 3 KB al secondo), quindi va
  ovunque vada un messaggio, Bluetooth compreso.

**Perché:** le chiavi che aprono i messaggi di uno spazio sono in memoria solo mentre è aperto, e altrimenti sigillate
dietro la sua password. Così dopo il riavvio del telefono non si può leggere nulla e niente squilla finché non apri
Erevos e lo spazio una volta; e le chat nascoste, la cui chiave è in memoria solo mentre sono aperte a meno che
**Ricevere da chiuse** non la tenga con lo spazio, altrimenti dicono solo che è arrivato un messaggio, o squillano senza
nome, se lo permetti.

> Le impostazioni del server, la tua coda, i tuoi contatti e i loro nomi, le chiavi delle tue conversazioni e i
> messaggi sono conservati in questo spazio, sigillati. La cronologia non ha limiti: è conservata in pagine sigillate
> della stessa dimensione, mescolate con le pagine degli altri spazi e delle chat nascoste, quindi si vede solo quanto
> occupano tutte insieme, non di chi sono. Il resto è conservato della stessa dimensione per ogni spazio e per le chat
> nascoste, usati o no; quello che è più grande va in pagine come quelle della cronologia, in mezzo a loro. I messaggi
> eliminati possono restare per un po’ nella memoria del telefono, sigillati come il resto, finché qualcosa non viene
> scritto sopra di loro. I messaggi inviati o ricevuti da vicino sono conservati allo stesso modo.

**Da cuffie, orologio o auto** (Android): attivalo in **Impostazioni** → **Chiamate**, e il loro pulsante risponde, chiude e
silenzia una chiamata di Erevos. Il telefono allora sa che c’è una chiamata di Erevos, mai con chi. All’inizio disattivato, e mai per le chat nascoste.

**In una piccola finestra** (Android): esci da Erevos durante una videochiamata, e l’immagine continua in un angolo. Mai per le chat
nascoste. **Sfoca intorno a me** (Android), in una videochiamata, sfoca ciò che è dietro di te sul telefono stesso, prima che l’immagine
lo lasci. In una chiamata di gruppo, **Alza la mano** dice agli altri che vuoi parlare. La schermata della chiamata dice da dove passa: diretta
tra i telefoni, o tramite un server per chiamate, che non può ascoltarla.

### Perché Erevos chiede autorizzazioni (Android) {#permissions}

**Impostazioni** → **Generali** → **Autorizzazioni** elenca ogni cosa che Android lascia fare a Erevos, con a che cosa
serve e un pulsante che apre la domanda o l’impostazione di Android stesso. Ciò che serve a chiamate e messaggi viene
per primo; il resto puoi lasciarlo finché non usi ciò a cui serve.

**Perché:** Erevos aspetta da sé presso il suo server, senza un servizio push di Google o del produttore del telefono
in mezzo che gli dica che è arrivato qualcosa, così nessun altro viene a sapere quando ti scrivono. Android lascia che
un’app lo faccia a schermo spento solo se può restare attiva in background, a batteria, e mostrare le sue notifiche; e
una chiamata ha bisogno del microfono e di mostrarsi sopra la schermata di blocco. Senza, chiamate e messaggi arrivano
solo mentre Erevos è visibile.

## Chat di gruppo {#groups}

Dal menu della schermata principale, **Nuovo gruppo**: dagli un nome, spunta i contatti da invitare, e tocca **Crea il
gruppo**. Ne sei l’admin. Il telefono di ogni contatto risponde da solo la prossima volta che vi si apre {=Erevos}, ed
entra: il gruppo appare allora nella sua schermata principale, con un avviso di chi l’ha aggiunto. Un telefono entra
solo in un gruppo il cui admin è il contatto che gliel’ha chiesto, e un admin fa entrare un contatto solo come se
stesso, mai come qualcun altro. I gruppi passano dal server, quindi deve essere impostato.

**Perché:** solo il telefono dell’admin cambia il gruppo (chi ne fa parte, il suo nome), così nessun server deve
mettere in ordine le modifiche: ogni telefono le prende da quello. Per questo un membro esce chiedendolo all’admin, e
solo l’admin aggiunge o rimuove membri.

- **Chi si può invitare:** i contatti che hai accettato, in questo spazio. I membri che non sono contatti tra loro
  parlano comunque nel gruppo, e appaiono con l’inizio della loro chiave.
- **Aggiungi come contatto:** nell’elenco dei membri (**⋯**), **Aggiungi come contatto** sotto un membro che non è un
  tuo contatto gli chiede, in un messaggio che riceve solo lui, il suo link di contatto, e gli dà il tuo. Sul suo
  telefono la richiesta appare una volta, in cima al gruppo, e tocca **Invia** o **Non inviare**; se tocca **Non
  inviare**, non ti viene detto. Appena lo invia siete l’uno contatto dell’altro, con una chat tutta vostra, e **Nome**
  gli dà un nome, come fa sotto ogni contatto che non ne ha ancora uno. Nessuna risposta può voler dire che non ha
  ancora aperto il gruppo, ha detto di no, ha un {=Erevos} più vecchio, o ti ha ancora come contatto, cosa che non gli
  mostra nulla; dopo una settimana puoi chiedere di nuovo. Appena siete l’uno contatto dell’altro, in qualsiasi gruppo
  o con un link di contatto, quello che era stato chiesto negli altri vostri gruppi se ne va, e la sua richiesta non
  appare più. Un membro rimosso dal gruppo non chiede più nulla. Se due membri mostrano la stessa chiave, uno dei due
  non è chi dice di essere, e nessun link di contatto va a nessuno dei due o viene preso da nessuno dei due. Non nei
  gruppi pubblici. La richiesta è per il telefono che ha l’account; **Nome** funziona anche su un dispositivo
  collegato. **Non serve**, accanto ad **Aggiungi come contatto**, smette di suggerire quel membro in quel gruppo, solo su questo telefono; **Suggerisci di nuovo**, sotto, lo annulla.
- **Crittografato end-to-end per il gruppo:** MLS (RFC 9420). Ogni messaggio viene crittografato una volta per il
  gruppo, poi sigillato di nuovo per ogni membro, così quello che arriva alla coda di ogni membro non somiglia a niente
  di quello che ricevono gli altri, e nessun server può capire chi fa parte di un gruppo. Va direttamente alla coda di
  ogni membro, tramite il tuo server. Ogni settimana le chiavi di ogni telefono nel gruppo vengono rinnovate, quelle
  dell’admin da sole e quelle di ogni membro tramite l’admin, così le chiavi prese una volta da un telefono smettono di
  leggere il gruppo.
- **Membri:** tocca il nome del gruppo in alto, o **⋯** accanto. L’admin aggiunge contatti, rimuove membri e rinomina
  il gruppo. Un
  membro rimosso non legge più niente di quello che dice il gruppo da quel momento, e il gruppo resta sul suo telefono,
  in sola lettura, finché non lo elimina.
- **Thread:** tieni premuto un messaggio e scegli **Rispondi nel thread** per rispondergli in un thread, oppure tocca
  **n risposte nel thread** sotto un messaggio per aprirlo. Il thread si vede da solo, e ciò che invii lì gli risponde.
- **Descrizione:** l’admin del gruppo la scrive nel foglio dei membri, sotto **Descrizione**, e tocca **Salva**. Ogni
  membro la legge, anche chi entra dopo. Una modifica di chiunque altro viene ignorata.
- **Uscire:** **Lascia il gruppo** lo chiede all’admin, il cui telefono ti rimuove la prossima volta che vi si apre
  {=Erevos}. Il pulsante dell’admin è **Chiudi il gruppo**: rimuove tutti i membri.
- **Un solo admin:** un gruppo privato ha un admin, chi lo ha creato. **Perché:** le modifiche del gruppo devono
  arrivare in un solo ordine, e con MLS nessun server le mette in ordine, quindi due admin potrebbero cambiare il gruppo
  insieme e dividerlo in due. Un Erevos di prima di questa funzione accetta modifiche solo da chi ha creato il gruppo.
- **I membri a colpo d’occhio:** un membro che è tuo contatto, e condivide quando era aperto l’ultima volta, mostra un
  punto pieno e **Online**, o uno vuoto e quando c’era l’ultima volta.
- **Chi invia foto e video:** l’admin sceglie **Tutti i membri** o **Solo l’amministratore** nell’elenco dei membri.
  I telefoni con un {=Erevos} di prima non lo seguono: le foto e i video che inviano comunque non vengono mostrati agli
  altri. **Chi aggiunge membri** è sempre l’admin, per il motivo sotto **Un solo admin**.
- **Notifiche:** **Tutto**, **Solo quando mi menzionano** (un messaggio che ti menziona con @) o **Silenzia** (niente,
  nemmeno quello). Le chiamate squillano comunque. Solo su questo telefono.
- **Chiamate di gruppo:** la cornetta verde in cima al gruppo avvia una chiamata vocale al suo interno, e la
  videocamera blu accanto una videochiamata (anche **Videochiamata** sotto **⋯**). Mentre ne è in corso una, appare solo
  il suo pulsante, per unirsi. Squilla sui telefoni dei membri dove {=Erevos} è aperto, e chi risponde ne fa parte. Una
  chiamata in corso appare in cima al gruppo, per unirsi più tardi. Fino a otto persone: ogni telefono si collega a
  ciascuno degli altri, tramite il server per le chiamate, così nessun telefono vede l’indirizzo IP di un altro; senza
  un server per le chiamate, solo sulla stessa rete Wi-Fi. Crittografata end-to-end tra ogni coppia di telefoni, con le
  loro chiavi inviate nella crittografia del gruppo. In una videochiamata ogni telefono invia la sua immagine a ciascuno
  degli altri, quindi le immagini appaiono per un massimo di quattro persone; con di più, si fermano e il suono
  continua, finché non verrà predisposto un server per videochiamate più grandi. Una chiamata che squilla offre
  **Partecipa** e **Partecipa con video**.
- **Foto, file e messaggi vocali:** **+** accanto al campo invia una foto o un file, come nella chat di un contatto,
  con la stessa **Qualità della foto**; tieni premuto il microfono mentre parli, e lascia per inviare. Ognuno viene
  crittografato con una sua chiave e messo una volta sul tuo server, e al gruppo vanno solo dove si trova e la sua
  chiave, nella sua crittografia. Il telefono di ogni membro lo prende da lì tramite il suo server: fino a 32 MB da solo
  mentre il gruppo è aperto, uno più grande quando lo tocca. Tocca una foto per vederla intera, un file per salvarlo, un
  messaggio vocale per riprodurlo.
  - **Il server lo conserva 14 giorni,** crittografato, perché non può sapere quando ogni membro l’ha preso.
  - **Solo tramite il server,** anche quando i membri sono vicini.
  - **Un membro che entra dopo** non riceve quello che è arrivato prima, come per le parole. Un membro il cui {=Erevos} è
    di prima di questa versione non ne vede nulla.
  - **Sul telefono** ognuno è conservato nei suoi pezzi, sigillato, come nella chat di un contatto. Eliminare il gruppo
    qui li elimina.
- **Il menu di un messaggio,** tenendolo premuto, come nella chat di un contatto: le reazioni, **Rispondi**,
  **Inoltra**, **Importante**, **Fissa**, **Copia**, **Modifica** ed **Elimina**. Ogni membro ha una reazione per
  messaggio, e un sondaggio mostra chi ha scelto cosa. Un messaggio fissato lo è per tutti, e qualsiasi membro può usare
  **Non fissare più**. **Modifica** dà alle tue parole parole nuove per ogni membro, fino a un giorno dopo l’invio,
  segnate **Modificato**. **Elimina** chiede **Questo telefono** o, per un tuo messaggio, **Per tutti**:
  anche l’{=Erevos} dei membri lo elimina, e una tua foto, un tuo file o un tuo messaggio vocale lascia subito il tuo server
  invece che dopo 14 giorni. Anche qui **+** ha **Sticker**, **Posizione** e **Sondaggio**. I link sono sottolineati e
  prima di aprirli viene chiesto, e le **Anteprime dei link**, se attive, partono con i tuoi. Nel pannello dei membri, o
  nella schermata di un gruppo pubblico, **Cerca in questa chat** cerca tra i messaggi del gruppo ed **Esporta chat**
  li scrive su file, e **Media, link e file** elenca le foto, i video, i messaggi vocali, la musica, i file e i link del gruppo, ogni tipo a parte, come nella chat di un contatto (vedi sopra), ciascuno con il salto al suo messaggio; anche **Messaggi importanti** e la ricerca della schermata principale includono i gruppi. Un
  membro il cui {=Erevos} è di prima di questa versione vede le parole, l’emoji di uno sticker, le coordinate di un luogo
  e la domanda di un sondaggio, e niente di reazioni, messaggi fissati, modifiche ed eliminazioni. **Seleziona** sceglie
  più messaggi da copiare, inoltrare o eliminare insieme, un sondaggio tuo ha **Termina il sondaggio**, e **+** ha anche
  **Scheda contatto**. **Per tutti** è offerto nell’eliminazione solo se tutto ciò che hai scelto è tuo.
- **Nominare un membro:** scrivi **@** nel campo del messaggio e i membri i cui nomi iniziano con ciò che segue
  compaiono sopra: tocca uno per inserire il suo nome intero. Un membro nominato così viene avvisato del messaggio
  anche se ha silenziato il gruppo. Contano solo i nomi interi, quindi **@Anna** non nomina Anna Maria. Un Erevos di
  prima mostra solo le parole e avvisa come dicono le impostazioni del gruppo.
- **Non ancora:** messaggi effimeri nei gruppi, e gruppi tramite un telefono vicino.

## Gruppi pubblici {#public-groups}

Un gruppo pubblico è un gruppo in cui chiunque abbia il suo link, o il suo codice QR, può chiedere di entrare: per un
club, una strada o una classe, dove non tutti sono tuoi contatti. Dal menu della schermata principale, **Gruppi
pubblici**: dagli un nome e il nome con cui ti presenti al suo interno, scegli chi può entrare, e tocca **Crea il
gruppo pubblico**. Ne sei il proprietario. I suoi messaggi sono crittografati end-to-end con MLS e vanno a ogni membro
come in qualsiasi gruppo, e nessun server sa chi ne fa parte.

- **Il link:** tocca il nome del gruppo in alto per il suo link e il suo codice QR, e **Condividi il link**. Chi lo
  apre, o scansiona il codice con la fotocamera del telefono, sceglie il nome che vede il gruppo e tocca **Chiedi di
  entrare**. Un link si può anche incollare sotto **Entra con un link**. Ogni membro ha il link, e può passarlo ad
  altri.
- **Descrizione:** il proprietario o un admin la scrive nella schermata propria del gruppo, sotto **Descrizione**, e
  tocca **Salva**; tutti nel gruppo la leggono.
- **Entrare mentre non ci sei:** la richiesta aspetta sul tuo server, sigillata così che solo il tuo telefono la apra,
  finché Erevos non è aperto sul tuo telefono: controlla ogni pochi secondi mentre Erevos è visibile, e circa ogni
  minuto in background. Allora lo fa entrare, e il gruppo appare sul suo telefono.
- **Chi può entrare:** **Chiunque abbia il link**, o **Li accetta un admin**: allora chi chiede aspetta sotto **Chiedono
  di entrare**, finché tu o un admin non toccate **Fai entrare** o **Rifiuta**. È comunque il tuo telefono a farlo
  entrare, appena lo sa.
- **Admin:** in **Membri**, tocca **Modera** accanto a un membro, poi **Rendi admin**. Gli admin silenziano, rimuovono
  ed escludono membri, fanno entrare chi chiede, ed eliminano un messaggio per tutti; solo tu moderi gli admin, e
  nessuno modera te.
  - **Silenzia:** il suo telefono non invia nulla nel gruppo, e nessun telefono mostra comunque quello che il suo
    invia. **Lascia scrivere** lo annulla.
  - **Rimuovi:** non legge più nulla di quello che dice il gruppo da quel momento, e può chiedere di nuovo di entrare
    con il link.
  - **Escludi:** rimosso, e quello che il suo telefono chiede dopo viene rifiutato. **Togli l’esclusione**, sotto
    **Esclusi**, lo annulla. Un’esclusione ferma lo stesso telefono, non qualcuno che torna con una nuova coda sul
    server: contro questo, scegli **Li accetta un admin**, o cambia il link.
  - **Elimina per tutti:** gli ultimi messaggi sono elencati in fondo; **Elimina** ne toglie uno dal telefono di ogni
    membro. Chi l’ha già letto potrebbe averne tenuto una copia.
- **Cambia il link:** il link e il codice QR condivisi finora smettono subito di funzionare, e ogni membro riceve
  quello nuovo. Le richieste ancora in attesa su quello vecchio vanno perse.
- **Cedi il gruppo:** nel **Modera** di un membro. Da quel momento il gruppo è del suo telefono, che fa entrare le
  persone, quindi il link cambia in uno sul suo server; tu resti admin. Se perdi il telefono prima di cederlo, nessuno
  potrà più far entrare nessuno, anche se il gruppo continua per chi ne fa parte.
- **Chiudi il gruppo** rimuove tutti i membri. **Lascia il gruppo** di un membro chiede al tuo telefono di rimuoverlo.
- **Un gruppo usa e getta,** per un’occasione: prima di crearlo, in **Finisce**, scegli **Dopo un giorno**, **Dopo 3
  giorni** o **Dopo 7 giorni**. Quando il suo tempo finisce, l’{=Erevos} di ogni membro lo elimina, ciascuno secondo
  l’orologio del proprio telefono, con i suoi messaggi, foto e file, la prossima volta che è aperto, e il suo link
  smette di funzionare. Quando finisce si decide alla creazione del gruppo e non cambia mai. La schermata del gruppo
  stesso dice quando finisce. Un membro con un {=Erevos} più vecchio lo tiene, e fino ad allora chiunque può averne
  tenuto una copia o uno screenshot.
- **Fino a 30 membri, o 100 se lo lasci crescere.** Un gruppo creato ora è post-quantistico e ne contiene 30. Chi chiede di
  entrare in uno pieno aspetta, e la schermata del gruppo ti chiede cosa fare: **Lascialo crescere** lo porta fino a 100
  membri, e ciò che si scrive da allora non è post-quantistico; **Resta post-quantistico** lo tiene a 30, e chi aspetta
  non entra. Per crescere serve una risposta dal telefono di ogni membro: fino ad allora la schermata dice **Il gruppo sta
  per crescere** e chi manca, e puoi ancora cambiare idea. Un gruppo pubblico creato prima ne contiene 100.
- **Ogni telefono in un gruppo pubblico ha bisogno di questa versione di {=Erevos}.** I gruppi creati dai contatti
  funzionano come prima.

**Perché:** solo il telefono del proprietario cambia il gruppo e fa entrare le persone, così le modifiche non si
accavallano mai e nessun server deve metterle in ordine. Per questo il gruppo continua senza di lui, ma non entra
nessuno di nuovo: cedilo prima di cambiare telefono.

### Che cosa rivela un gruppo pubblico

> Chiunque abbia il link può leggere il gruppo da quando viene fatto entrare, mai quello che è stato detto prima, e il
> link può essere passato ad altri: cambialo per fermare tutto questo.

- **Il link** mostra il nome del gruppo e l’indirizzo del tuo server a chiunque lo veda.
- **Ogni membro vede di ogni membro** il nome scelto, una chiave creata solo per questo gruppo, l’indirizzo del suo
  server e l’ID mittente della sua coda. La chiave non dice niente di chi è nelle sue chat, né di quali altri gruppi fa
  parte. La coda è una su cui leggono solo i suoi gruppi pubblici, non quella del suo link di contatto, la stessa in
  ciascuno dei suoi gruppi pubblici (un {=Erevos} precedente alla 2.0.0 indica quella del suo link di contatto).
- **I nomi sono scelti, non verificati:** chiunque può chiamarsi come vuole. L’inizio della chiave di ogni membro
  appare accanto al nome, e il proprietario e gli admin sono segnalati.
- **Qualsiasi cosa venga detta può essere copiata** da chiunque nel gruppo: la crittografia end-to-end tiene fuori i
  server, non i membri.
- **I server** non leggono nulla e non sanno chi fa parte del gruppo. Il tuo vede le richieste arrivare alla porta del
  gruppo, quante e quando, non da chi. I membri possono riempire la coda l’uno dell’altro con cose illeggibili, fino a
  quanto accetta il server.

## I canali e la bacheca {#channels}

La **Bacheca**, accanto a **Chat** in alto nella schermata iniziale, mostra due cose e nient’altro: quello che scrivono i
canali che segui, e quello che i tuoi scrivono per te. È separata dalle tue chat, conta da sola le novità, e non suona se non lo
chiedi per un canale. Con **Tutto**, **Canali** e **I miei** scegli che cosa vedi.

- **Scrivi ai tuoi:** tocca **Che c’è di nuovo?**, scrivi, aggiungi foto se vuoi, e scegli **Chi lo vede**: tutti i tuoi
  contatti, una delle tue liste, o le persone che scegli. Ciascuno lo riceve come un suo messaggio cifrato, e non vede chi
  altro l’ha ricevuto. I cuori e le risposte arrivano solo a te. Sparisce da ogni telefono dopo 1, 7 o 30 giorni, come scegli,
  o mai. Chi ti vede offline viene a sapere che hai visto un suo post quando gli scrivi.
- **I miei** contiene le tue liste, per esempio Famiglia. Sono solo su questo telefono, e nessuno sa di essere in una. Lì puoi
  anche non vedere più i post di qualcuno, senza che venga avvisato.
- **Segui un canale:** apri il suo link, o scansiona il suo codice QR. Prima che tu lo segua, Erevos mostra che cos’è. In un canale
  privato gli altri lettori non ti vedono, e il proprietario vede un lettore senza nome, a meno che tu ne dia uno. **Con suono**, in
  fondo al canale, ti avvisa di ogni nuovo post; senza, il canale resta in silenzio.
- **Crea il tuo:** **Canali** → **Crea il tuo canale**. Ci scrivi solo tu. Scegli chi entra: **Chi ha il link**, **Chi accetto
  io**, o **Tutti, in pubblico**. Un nuovo link annulla il vecchio, e puoi togliere un lettore.
- **I canali privati** hanno fino a 100 lettori, e ogni post viene cifrato per ciascuno separatamente, post-quantistico come
  nelle tue chat. Il server non legge nulla e nessuno gli dice che è un canale, anche se può intuirlo. Chi arriva più tardi
  vede gli ultimi 10 post, se lo permetti.
- **I canali pubblici** sono in un elenco sul server, dove chiunque li trova con **Trova canali**. **Non sono cifrati: il server e
  chiunque altro possono leggerli.** Ogni post è firmato, così nessuno, nemmeno il server, può scrivere a nome del canale o cambiare
  una parola. La ricerca si fa sul tuo telefono, e il server non viene a sapere che cosa hai cercato. Vedi circa quanti lo leggono,
  mai chi. Non hanno risposte né cuori.
- **Segnalalo**, nel menu di un canale pubblico, lo dice a chi gestisce il server, senza il tuo nome. Può rimuovere un canale. Su un
  server tuo, i canali pubblici sono spenti finché non li accendi.

> Un post eliminato se ne va dai telefoni a cui è arrivato appena aprono {=Erevos}, ma chi l’ha letto può averlo copiato. La
> bacheca è sul telefono che ha lo spazio, non ancora sui suoi dispositivi collegati, e non mostra mai nulla delle chat
> nascoste. Serve questa versione di {=Erevos} da entrambe le parti.

## Come Erevos sceglie la strada {#paths}

Quando invii un messaggio, Erevos sceglie la strada da solo:

1. **Il suo telefono è vicino** (in cima alla chat c’è scritto **Vicino**): va tramite il collegamento da vicino, e
   anche tramite il server quando ce n’è uno.
2. **Altrimenti, con un server:** va tramite il server, e un messaggio breve va anche ai telefoni con {=Erevos} collegati da
   vicino, così il suo può rispondere da vicino se è uno di loro. Se il server non è raggiungibile, conta quella copia, e
   quei telefoni la portano anche al server del tuo contatto, come in [Chat con un telefono vicino](#nearby).
3. **Altrimenti, senza server,** va ai telefoni con {=Erevos} collegati da vicino, come in 2.
4. **E via LoRa,** quando è impostata una radio e il server non ha potuto prendere un testo, come in [Con una radio
   LoRa](#lora). Senza nessuna strada, il messaggio aspetta, segnato **In attesa**, e parte da solo appena ce n’è una,
   come in [Inviato, arrivato e letto](#relay); una riga sotto la chat dice perché.
5. [~] **E via SMS,** per ultimo, quando l’hai attivato per quel contatto e nient’altro ha preso un testo, come in
   [SMS](#sms).

Ogni strada è crittografata end-to-end: nessun server e nessun telefono nel mezzo può leggere quello che invii.

**Vie**, in **Impostazioni** → **Server e reti**, mostra ogni via a colpo d’occhio. In cima dice in una parola se i tuoi messaggi partono ora: **Invio attivo**; **Connessione…**, mentre il server viene interpellato per la prima volta o Tor si avvia; **In attesa**, quando una via è attiva ma ora non raggiunge nessuno; oppure **Nessuna connessione**, quando nessuna via è attiva. Quando qualcosa li trattiene, **Cosa fare prima** dice cosa, con un pulsante verso dove si fa: impostare un server quando niente prende i messaggi, o controllare l’internet del telefono quando il server non risponde{~, o rendere Erevos l’app per gli SMS quando gli SMS sono attivi ma Erevos non è l’app SMS}. Poi dice quanti tuoi messaggi aspettano di partire, con un punto arancione per ognuno, e mostra una scheda per il server, Nostr, i telefoni vicini, LoRa{~, gli SMS} e Tor, ognuna con com’è ora e una linea sotto, piena quando funziona, tenue quando è attiva ma ora non raggiunge nessuno, e a trattini quando è spenta. La scheda dei telefoni vicini nomina i tuoi contatti vicini ora{~; quella degli SMS quelli per cui è pronto e quelli che non raggiunge, senza numero collegato}. Una scheda apre le impostazioni della sua via. Mostra solo lo spazio aperto, mai le chat nascoste né i loro contatti. Nella schermata principale, la riga sotto la barra in alto è anche **Vie**, una volta impostato un server: un punto per ogni via, la parola, e quanti tuoi messaggi aspettano; un tocco la apre. Quando il server non è raggiungibile per un po’, un avviso sotto quella riga lo dice: **Ora escono solo i testi**, con le vie che li prendono ancora, perché foto, file e messaggi vocali aspettano il server; oppure **Ora non esce niente**. Quando risponde di nuovo, **Tutto esce di nuovo** si vede per qualche secondo. Un tocco sull’avviso apre **Vie**, e **✕** lo nasconde finché non dice altro.

| Riga sotto la chat | Cosa fare |
| --- | --- |
| **Inviato da vicino, crittografato end-to-end.** | Niente: il suo telefono è vicino e l’ha ricevuto. |
| **Inviato tramite il server, crittografato end-to-end.** | Niente: è in viaggio. |
| **Inviato ai telefoni con {=Erevos} vicini, crittografato end-to-end, perché il server non era raggiungibile.** | Arriva solo se uno di loro è il suo: aspetta **✓✓**, o controlla il server. |
| **… Se il suo non è tra loro, lo consegnano al suo server appena raggiungono internet, e così fa anche questo telefono.** | Niente: arriva appena uno di loro, o questo telefono, raggiunge internet. Aspetta **✓✓**. |
| **Inviato via LoRa, crittografato end-to-end, perché il server non era raggiungibile.** | Arriva se il suo {=Erevos} ha una radio sulla stessa mesh, a portata: aspetta **✓✓**, o controlla il server. |
[~] | **Inviato via SMS, crittografato end-to-end, perché nient’altro poteva prenderlo.** | Niente: costa SMS, e l’operatore vede che hai scritto al suo numero. **✓✓** arriva appena server o Nostr sono raggiungibili. |
| **In attesa. Il server non è raggiungibile (o Non c’è nessun server), e il suo telefono non è vicino.** | Niente: parte da solo appena il server o il suo telefono vicino può prenderlo, e allora mostra **✓**. Senza un server, inserisci il suo indirizzo, come in [Chat tramite un server](#relay), o avvicinati al suo telefono. |
| **In attesa. È troppo lungo per LoRa.** | Niente: parte appena il server o il suo telefono vicino può prenderlo. Oppure invialo in parti più brevi. |
[~] | **In attesa. È troppo lungo per un SMS.** | Niente: parte appena il server o il suo telefono vicino possono prenderlo. Oppure mandalo in parti più brevi. |
| **Non inviato. Il server non ha più la coda di questo contatto.** | Chiedigli di scriverti, o il suo nuovo link di contatto. |
| **Questa versione non può crittografare, quindi le chat tramite il server sono disattivate.** | Ricompila l’app: questa versione è più vecchia della sua crittografia. |

**La tua rete,** in fondo a **Vie**, conta ciò che è partito e arrivato per ogni via da quando lo spazio è stato aperto: il server, Tor, Nostr, i telefoni vicini e LoRa. Resta
solo in memoria e non dice nulla di per chi fosse.

## Erevos sui tuoi server {#own-servers}

Erevos non ha bisogno dei server di chi lo fa. Quelli di LPHL sono solo ciò che propone per primi: per ognuna delle cose qui sotto puoi usare il tuo, dall’app, senza installare altro sul telefono.

- **Messaggi, foto e file:** aspettano, cifrati end-to-end, su un piccolo server. Per usare il tuo, o quello del tuo gruppo: in **Aggiungi un contatto**, **Non ho un invito**, poi **Ho un server mio**, e scrivi il suo indirizzo e il codice che ti hanno dato. Più tardi, quei due sono l’indirizzo del server e il token sotto **Per utenti esperti**.
- **Chiamate:** niente altro da impostare. Il server delle chiamate arriva con il tuo server: con un server tuo una chiamata passa anche dal tuo server, dove non va diretta da telefono a telefono (vedi [Quanto sei visibile?](#direct)).
- **Backup:** in **Backup**, **Anche su un server** manda ogni backup, cifrato, in una cartella su un server che scegli tu, come il tuo Nextcloud. Vedi [Backup](#backup).
- [~] **La Raccolta:** nelle sue impostazioni, **Anche su un server WebDAV** tiene i suoi file cifrati su un server che scegli tu. Vedi [Raccolta](#collection).
- **Modelli vocali e di traduzione:** dove Erevos chiede di scaricarli, **Scarica da un altro server…** prende una tua cartella web con gli stessi file. Erevos controlla ogni file e rifiuta quello che è stato modificato.
- **Nessun server:** **Inizia senza server**, nella stessa schermata. I testi passano allora da server Nostr pubblici, o direttamente tra telefoni vicini. Vedi [Senza nessun server](#nostr).

**Che cosa arriva ancora a LPHL:** solo un telefono il cui server è quello di LPHL chiede al server web di LPHL, una volta al giorno, se è uscita una nuova versione (vedi [Avvisato quando esce una nuova versione](#updates)); **Cerca aggiornamenti** chiede a GitHub. {~Un link di contatto per un sito web e un invito via SMS aprono|Un link di contatto per un sito web apre} una pagina sul server web di LPHL, che non riceve nulla di ciò che dice il link: quella parte non lascia mai il telefono. Le stesse pagine su un altro server vengono lette anch’esse, quando le incolli o le scansioni.

**Per installare un server da te:** vedi [Gestire un server tuo](#own-relay), subito dopo.

## Gestire un server tuo {#own-relay}

Un server che gestisci tu stesso è il più sicuro, perché chi gestisce un server vede chi vi si collega. Il codice
sorgente ha tutto in \`deploy/relay\`.

- **Sulla tua rete:** fai girare il server su un computer, apri la porta 7879 nel suo firewall, e scrivi
  \`ws://<il suo indirizzo>:7879\` su ogni telefono. Richiudi la porta quando hai finito.
- **Su internet:** un server (VPS) con Debian 12 o Ubuntu 22.04 o successivi, un nome di dominio (o un nome gratuito
  \`sslip.io\`) e le porte 80 e 443 aperte. Un solo comando installa il server dietro Caddy, con un certificato di
  Let's Encrypt e un token casuale. Ogni telefono usa poi \`wss://<il tuo dominio>\` e quel token. Lo stesso comando
  configura il server per le chiamate, che richiede aperte anche la porta 3478 e le porte UDP da 50000 a 50999.

Le code e i messaggi in attesa sono conservati sul disco del server, e così i pezzi crittografati di foto e file
finché non vengono presi (al massimo 1024 MB in tutto), quindi un riavvio non fa perdere nulla, e nessuna richiesta
viene registrata.
Anche i messaggi inviati per dopo sono conservati lì fino alla loro ora, al massimo 10.000 o 256 MB: il server vede
quando deve partire ognuno, non che cosa dice.

**Perché:** quello che il server conserva ha dei limiti, così i telefoni che lo usano non possono riempire il suo disco
o la sua memoria.

**La sua chiave:** il file della chiave del server (\`EREVOS_RELAY_KEY\`, che il comando unico configura) è ciò che
dimostra a ogni connessione, così i telefoni lo riconoscono da quella chiave e non dal suo certificato (vedi [La chiave
del server](#relay)). Conserva quel file, anche nei suoi backup: con uno nuovo, ogni telefono che conosceva la vecchia
chiave rifiuta il server finché qualcuno non tocca **Ha una chiave nuova** su di esso.

**Inviti:** il server può dare a ogni telefono un token tutto suo, in un file di token, e poi lasciare che quei telefoni
ne invitino altri, ogni invito per un telefono (vedi [Inviti al server](#relay)). Attivalo con
\`EREVOS_RELAY_INVITES=on\` accanto a \`EREVOS_RELAY_TOKENS\`; il server scrive allora da solo in quel file le righe dei
telefoni invitati, con chi li ha invitati e quando, e togliere una riga esclude quel telefono, solo quello: i telefoni
che ha invitato tengono le loro, quindi per escludere anche loro cancella ciascuna delle loro righe (ognuna dice chi
l’ha invitato). Fa entrare al massimo 100 telefoni su invito (\`EREVOS_RELAY_MAX_INVITED\`). \`erevos-server free-line
NAME\`, eseguito con il server fermo, fa di una riga una delle tue: il telefono che l’ha invitata non può più ritirarla,
e non conta più tra i 100. Un telefono che arriva con il token del server (\`EREVOS_RELAY_TOKEN\`) chiede una volta una
riga tutta sua, che il server aggiunge come una delle tue, indicando che è arrivato con il token del server e quando, al
massimo 50 al giorno: così puoi distribuire quel token, eliminare la riga di un singolo telefono, e poi cambiare il
token senza escludere gli altri. \`deploy/relay/README.md\` spiega come.

**Accesso:** con un file di token, il server può anche far accedere i telefoni con un fornitore OpenID Connect, come
Authentik, per un token tutto loro, e controlla ogni account ogni ora, togliendo i suoi telefoni dopo 3 giorni senza
risposta e altri due controlli di ogni telefono falliti a un’ora di distanza (vedi [Accedere al server](#relay)). Un
browser può avviare 10 accessi al minuto. Con \`EREVOS_RELAY_OIDC_GROUP\`, possono farlo solo gli account di quel
gruppo.
Servono un client presso il fornitore, alcune impostazioni, e \`/signin/\` passato al server come HTTP semplice:
\`deploy/relay/README.md\` spiega come.

> Non pubblicare mai il token dove altri possono leggerlo. Chi gestisce il server vede gli indirizzi IP che si
> collegano, gli id delle code, e quando e quanto arriva. Non può leggere i messaggi, che sono crittografati
> end-to-end.

## Server di casa {#home-relay}

In **Impostazioni** → **Server e reti** → **Server di casa**, uno spazio può avere un secondo server con una sua coda:
uno a casa, su un Raspberry Pi o un vecchio computer, o qualsiasi altro server di cui ti fidi. È facoltativo.

- **Che cosa fa:** il tuo link di contatto e ogni messaggio indicano quella coda accanto al tuo server. Mentre il tuo
  server non è raggiungibile, i contatti scrivono lì, ed Erevos prende quello che vi arriva a ogni controllo. Quello che
  invii passa da lì quando il tuo server è fuori uso.
- **Come configurarlo:** fai girare un server come in [Gestire un server tuo](#own-relay), scrivi il suo indirizzo (e il
  token, se ne ha uno) e scegli **Salva**. I contatti lo conoscono dal tuo prossimo messaggio, o dal tuo nuovo link di
  contatto.
- **Che cosa vede:** quello che vede il tuo server, l’indirizzo di questo telefono quando prende i messaggi (ma non
  quando è raggiunto solo tramite Tor), e quando e quanto arriva. Le chat nascoste non lo usano.
- **Solo tramite Tor:** un interruttore per ogni server di casa. Quel server non vede mai l’indirizzo di questo telefono,
  qualunque cosa sia impostata per Tor per il resto. Senza token scritto, dà un token in cambio di un coupon: il tuo
  server, quello dello spazio stesso, firma il coupon alla cieca, così nessuno dei due server può capire di chi è il
  token. Il coupon viene preso fino a un’ora dopo che è stato firmato, in un momento a caso, così gli orari visti dai due server non
  coincidono, e il token arriva dal server di casa entro un’ora. Il token dura 90 giorni, ed Erevos prende da solo un
  nuovo coupon in un giorno a caso tra il giorno 30 e il giorno 60. Un limite: con pochi telefoni su un server, chi gestisce entrambi potrebbe ancora
  indovinare dai soli orari. Così due spazi (vedi [Seconda password](#second)) possono usare ciascuno il server
  dell’altro come server di casa, e nessun server li lega tra loro. Entrambi i server devono avere i coupon attivati, e
  serve una versione con Tor, su Android (vedi [Tramite Tor](#tor)).
- **Automaticamente dal tuo server:** un interruttore, acceso se non lo spegni, su ogni dispositivo. Quando il tuo
  server nomina un server abbinato a lui (lo imposta chi lo gestisce), uno spazio senza server di casa prende quello
  da solo, con il suo token da un coupon: niente da scrivere, e niente da fare quando il tuo server ne nomina un
  altro. Viene raggiunto come lo spazio raggiunge il tuo server: direttamente in **SPEED** e **ANONYMOUS**, e solo
  tramite Tor in **INVISIBLE** (vedi [Quanto sei visibile](#direct)). Direttamente, anche quel server vede l’indirizzo
  di questo dispositivo, e il coupon viene firmato e preso subito, così chi gestisce entrambi i server potrebbe capire
  che è lo stesso dispositivo. Per evitarlo, accendi **Solo tramite Tor** (Android) per quel server: Erevos lascia
  allora il suo posto lì, con quello che vi aspetta ancora, e ne prende uno nuovo tramite Tor, cosa che può richiedere
  fino a un giorno. Se scegli INVISIBLE più tardi, l’indirizzo è nascosto da quel momento, ma il posto resta lo
  stesso. La versione 3.0.2 (Lite 3.2.2) ha acceso l’interruttore una volta in ogni spazio, anche dove era spento; chi
  lo usava già tramite Tor resta così. Spegnerlo lascia il server di casa che ha preso, e togliere a mano il server di
  casa lo disattiva per quello spazio; un server di casa scritto da te resta com’è. I posti nascosti non ne prendono
  mai così. Se le tue chat nascoste usano quello stesso server, spegnilo o scegline un altro per loro: un server che
  vedesse entrambe le code potrebbe collegarle tra loro.
- **Per le chat nascoste:** ogni posto nascosto può avere un suo server di casa, in **Per utenti esperti** nella sua
  schermata senza nessuna chat scelta, mentre è aperto. È conservato solo con quel posto, sigillato con il suo PIN,
  così lo spazio non ne sa nulla, e viene controllato mentre il posto è aperto. Usa un server diverso da quello dello
  spazio: un server che vedesse entrambe le code potrebbe collegarle tra loro.

**Più di uno:** **Aggiungi un altro server di casa** ne dà fino a due in più, ognuno con la sua coda, per esempio uno a
casa e uno da un amico. I contatti li provano nell’ordine mostrato, ed Erevos prende ciò che arriva su ciascuno. Il tuo
link di contatto nomina gli altri solo finché resta abbastanza corto per un codice QR; il resto arriva ai contatti con
il tuo prossimo messaggio. Un contatto con un {=Erevos} più vecchio usa solo il primo.

## VPN dell’app {#vpn}

In **Impostazioni** → **Server e reti** → **VPN dell’app**, Erevos manda ciò che invia attraverso il tuo
fornitore di VPN, mentre il resto del telefono continua come prima: non serve una VPN per tutto il telefono, e quella
che magari hai già lì non viene sostituita. I server vedono allora l’indirizzo della VPN, non il tuo. Un’unica
impostazione per tutta l’app: ogni spazio, e le sue chat nascoste, fanno la stessa strada. È spenta finché non la
imposti.

1. Tocca **Scegli un file .conf** o **Scansiona un codice QR**: il tuo fornitore di VPN dà una configurazione WireGuard
   come piccolo file o come codice QR (Proton VPN, Mullvad e altri; anche il tuo server).
2. Oppure, in **Proxy**, scrivi l’indirizzo e la porta di un proxy SOCKS5 o HTTPS, con nome e password se li
   chiede, e tocca **Prova e salva**: un proxy che non risponde non viene lasciato acceso. **Scansiona un codice QR** lì lo compila da un link socks5://, https:// o ss://. Su Android può essere anche un server **Shadowsocks** 2022, come il proxy di un server Erevos: indirizzo, porta, cifratura e chiave. La sua strada è cifrata con la chiave, e l’orologio del telefono deve essere giusto entro 30 secondi.
3. Accendi l’interruttore in alto. Dice **Connessa** appena la VPN risponde.
4. Tocca **Controlla ora** per vedere quale indirizzo vede il server delle chiamate: lo dice solo dopo averlo chiesto. In uno spazio dove Tor è acceso non lo chiede: lì il server non vede nessuno dei due indirizzi.

- **Mai senza la VPN** è acceso finché non lo spegni (finché non aggiungi una VPN appare spento e non si può cambiare): quando la VPN cade non esce nulla, ciò che invii aspetta
  sul telefono, cifrato, e un avviso lo dice, con **Riconnetti**. Spento, Erevos va diretto finché la VPN è
  caduta, e i server vedono il tuo indirizzo internet. Una cosa non la trattiene: con un file WireGuard che manda nella VPN solo alcuni indirizzi, gli altri vanno diretti, come chiede il file.
- **Proxy di riserva:** sotto WireGuard puoi aggiungere, accanto al file, un proxy SOCKS5, HTTPS o Shadowsocks 2022,
  scritto o dal suo codice QR (**Scansiona un codice QR** in quella scheda), come lo è il proxy di un server Erevos.
  Quando il server
  WireGuard non risponde, Erevos passa da quel proxy, e torna da solo a WireGuard appena risponde; intanto lo
  schermo lo dice. Con **Mai senza la VPN** acceso, niente esce diretto anche se cadono entrambi.
  Spento, se un proxy Shadowsocks viene raggiunto ma non risponde, come con una chiave sbagliata, non esce comunque nulla. Non viene
  provato prima che serva. Solo sul telefono.
- **Più di uno:** un file WireGuard, un proxy e una strada DNS restano salvati insieme sul telefono: aggiungerne uno non
  cancella gli altri. In **Quale usa Erevos** tocca quello che vuoi; gli altri aspettano, e non ci passa nulla.
  **Rimuovi questa VPN** cancella solo quello della scheda aperta.
- **Strada DNS,** sul telefono, per una rete che non fa uscire nulla tranne le ricerche di nomi: in **Strada DNS**
  scrivi la zona e la chiave che ti dà chi gestisce un server Soar, e tocca **Prova e salva**. Ciò che Erevos invia
  passa allora dentro domande e risposte DNS, attraverso i name server della rete in cui sei e quelli pubblici, fino
  a quel server, che lo apre da lì. I name server vedono solo che si chiede un nome della sua zona; la strada è
  cifrata fino al server, riconosciuto dalla sua chiave, e ciò che Erevos invia resta cifrato end-to-end al suo
  interno. È lenta, per messaggi più che per file, e le chiamate potrebbero non passare. Con **Mai senza la VPN**
  acceso, niente esce diretto finché la strada non raggiunge il suo server. La zona e la chiave del server Soar di
  Erevos stesso ci sono già. **Strada DNS quando non esce niente**, una volta che l’hai permesso, apre quella strada da sola quando per due minuti né il tuo server né Nostr sono raggiungibili e la tua VPN non è attiva; un
  avviso nella home lo dice finché è aperta, e si chiude da sola appena il modo consueto è di nuovo aperto. Mai mentre
  è attivo Tor, per lo spazio, una chat o un account, né con **Mai senza la VPN** acceso. Non si apre mai da sola prima che tu l’abbia permesso: la prima volta lo chiede la schermata iniziale e dice che cosa costa: una rete che osserva capisce da quelle domande DNS che questo telefono ha Erevos. La tua risposta viene tenuta, e l’interruttore la cambia.
- **Cosa ci passa:** messaggi, foto e file, mappe, backup su un server e aggiornamenti. Le notifiche a Erevos
  chiuso, dove le porta un’app UnifiedPush, sono affare di quell’app: si collega al suo server da sola, fuori da
  questa VPN.
- **Anche le chiamate ci passano,** su un telefono: solo attraverso il server delle chiamate, raggiunto attraverso
  la VPN, e mai dirette tra i due telefoni, quindi l’altra parte e il server delle chiamate vedono l’indirizzo
  della VPN. Una chiamata può metterci un momento in più a collegarsi. Se il server delle chiamate non si
  raggiunge così, la chiamata non parte, e una che arriva viene segnata come persa, con il motivo. Su un computer
  non ci sono chiamate finché la VPN è accesa. {+Nelle chat Matrix la chiamata più vecchia ci passa. Element Call no: finché la VPN è accesa, chiede prima, ogni
  volta, se chiamare o rispondere senza la VPN, perché allora l’altra persona e il server della chiamata vedono il tuo
  vero indirizzo; i messaggi restano nella VPN. In INVISIBLE, o con **Mai senza la VPN** acceso, non c’è
  nessuna chiamata così.}
- **Anche Tor ci passa,** su un telefono: in uno spazio dove [Tor](#tor) è acceso, Tor raggiunge la propria rete e i propri ponti attraverso la VPN, così il server della VPN vede solo che usi Tor. I ponti Snowflake raggiungono i loro via UDP, che questa VPN non trasporta, quindi non vengono usati mentre è accesa, e i ponti automatici provano le altre vie. Con **Mai senza la VPN** acceso, anche Tor aspetta finché la VPN è caduta. I telefoni vicini, i tuoi dispositivi sulla stessa rete Wi-Fi e LoRa non usano affatto
  internet.
- **Dispositivi di casa fuori dalla VPN**, spento finché non lo accendi, raggiunge direttamente gli indirizzi della tua
  rete di casa: un server o un disco a casa, che una VPN di solito non riesce a raggiungere.
- **Post-quantistico:** le chiavi proprie di WireGuard non lo sono: chi registra il tunnel ora potrebbe aprirlo con un
  computer quantistico costruito in futuro, fino a ciò che Erevos invia dentro, cifrato a parte, in modo
  post-quantistico nelle chat e nei gruppi piccoli. Un file con una **PresharedKey** mescola anche quella chiave. Con
  un file di **Mullvad** {=Erevos} concorda da sé una chiave post-quantistica con il suo server, prima che passi
  qualsiasi altra cosa; se il server non risponde entro pochi secondi, il tunnel funziona senza. La schermata della
  VPN dice quale hai, con ogni fornitore, e la home dice una volta per ogni file quando la VPN si è connessa senza
  chiave post-quantistica.
- **Su un computer** l’app accetta un proxy SOCKS5 o HTTPS, non ancora un file WireGuard, e lì nulla aggira mai un
  proxy che non risponde. **In un browser** Erevos non può impostare una VPN per sé: usa l’estensione per browser
  del tuo fornitore di VPN, che fa lo stesso solo per il browser.

**Perché:** una VPN per tutto il telefono ci fa passare ogni app, e Android ne permette una sola alla volta. Questa è
solo per Erevos, quindi funziona accanto a qualsiasi altra, o senza nessuna. Il file contiene la tua chiave: Erevos
lo tiene cifrato, solo su questo dispositivo, e nessun backup lo porta con sé.

## Tramite Tor {#tor}

In **Impostazioni** → **Server e reti** → **Tor**, **Cosa passa da Tor** sceglie quali richieste di questo spazio ai
suoi server passano dalla rete Tor. Ogni spazio ha la sua scelta:

| Scelta | Cosa passa da Tor |
| --- | --- |
| **Niente** | A meno che tu non la cambi. Il server e i server Nostr vedono l’indirizzo IP del tuo telefono per tutto. |
| **Messaggi** | Quello che scrivi, e quello che dice qualcosa ai tuoi contatti, come il fatto che un messaggio è stato letto. Immagini, file e messaggi vocali vanno direttamente, il che è più veloce: per loro il server vede l’indirizzo IP del tuo telefono. |
| **Tutto** | Anche i file. Niente va a un server senza Tor. |

**Perché:** un nuovo spazio parte con **Niente**, perché Tor rallenta i messaggi; uno spazio fatto prima mantiene la sua
scelta. Con **Messaggi**, quello che scrivi è nascosto da Tor e non lo aspetta mai, mentre immagini, file e messaggi
vocali, che sono grandi, vanno direttamente e quindi più veloci.

- **Attivare Tor:** da **Niente** a **Messaggi** o **Tutto**, Erevos chiede prima **Attivare Tor?** e dice che i
  messaggi saranno più lenti; **Annulla** mantiene **Niente**.

- **Una sola chat tramite Tor:** in una chat di Erevos, **Dettagli** → **Tramite Tor** invia i messaggi e i file di
  quella chat solo tramite Tor, su circuiti Tor propri, qualunque sia la scelta di questo spazio; è disattivato finché
  non lo attivi. Il server allora non vede l’indirizzo IP del tuo telefono per quella chat, e nessuna uscita Tor la
  porta insieme a un’altra chat. È più lento, e quello che parte aspetta mentre Tor si avvia. Le chiamate non passano
  tramite Tor. Anche le chat nascoste lo hanno, ciascuna nei propri **Dettagli**.
  È uguale sui tuoi dispositivi collegati: attivato o disattivato su uno, lo è su tutti. Su un dispositivo senza Tor,
  come l’app web, quella chat non invia nulla finché è attivo.
  Vale anche per i testi Nostr di quella chat e per le sue foto e i suoi file sui server di file Nostr, anche quando
  la scelta di questo spazio è **Niente**: Tor viene avviato per loro e niente parte in diretta. Finché il tuo
  contatto non scrive per la prima volta nella coda propria della chat, i suoi primi messaggi arrivano nella coda
  dello spazio, che si legge come dice lo spazio. Vedi [Chi vede il tuo indirizzo internet](#ip).

- **Che cosa nasconde:** il server non vede più l’indirizzo IP del tuo telefono, solo un’uscita Tor (o niente, per un
  server con un indirizzo \`.onion\`). Il tuo operatore telefonico o la rete Wi-Fi vedono solo che usi Tor, non quale
  server.
- **Che cosa costa:** quello che passa da Tor va e viene più lentamente, e il primo avvio di Tor richiede un po’ di
  tempo. La schermata mostra a che punto è Tor. Per risparmiare la batteria, Erevos invia il riempimento ridotto che
  Tor ha creato per i telefoni: il traffico di riempimento che Tor invia per nascondere quando parli parte ogni 9–14
  secondi, non ogni pochi, e al telefono non ne arriva.
- **Che cosa non copre:** le chiamate, il cui suono e la cui immagine vanno direttamente tra i telefoni o tramite il
  server delle chiamate; i telefoni vicini{~ e gli SMS}, che non usano internet.
- **Solo su Android:** {=Erevos} su un computer e la web app non hanno ancora Tor, quindi lì tutto va direttamente.

> Con **Messaggi**, un messaggio non aspetta mai Tor: uno che Tor non è riuscito a portare al server va subito
> direttamente, e così i messaggi mentre Tor si avvia, o per un minuto dopo che non è riuscito a raggiungere il server;
> poi si riprova Tor. Con **Tutto**, niente va a un server senza Tor:
> quando Tor non riesce a raggiungere il server, il messaggio aspetta e si riprova; Erevos non ripiega mai da solo sulla
> tua connessione.

### Bridge

Dove Tor stesso è bloccato, **Bridge** nella stessa schermata permette a Tor di raggiungere la sua rete tramite dei
bridge. È su **Nessun bridge** finché non scegli, ogni spazio ha il suo, e conta solo mentre qualcosa passa da Tor.

| Scelta | Che cos’è |
| --- | --- |
| **Automatico** | Erevos prova i modi uno alla volta finché Tor si connette: diretto, i bridge obfs4, Snowflake, poi le tue righe, se ne hai. Ricorda per 30 giorni quello che ha funzionato su Wi-Fi e su dati mobili, e lo prova per primo; su un’altra rete cerca di nuovo. Con **La mia rete è sorvegliata** attivo, non prova mai diretto, e la rete vede solo un bridge. |
| **obfs4** | I bridge obfs4 inclusi in Tor Browser. A chi osserva la rete, Tor sembra fatto di byte casuali. Un censore che li conosce può bloccarli. |
| **Fiocco di neve** | Tramite i browser di volontari, via WebRTC, come passa una videochiamata. Per trovarne uno, Erevos chiede al broker di Snowflake tramite una CDN, dietro il nome di un altro sito, e dei server STUN dicono al telefono il suo indirizzo: vedono quell’indirizzo, mai i tuoi messaggi. Più lento, e difficile da bloccare. |
| **I miei** | Righe di bridge da bridges.torproject.org, da bridges@torproject.org via email, o da @GetBridgesBot su Telegram, incollate una per riga; poi tocca **Usa questi bridge**. Funzionano i bridge obfs4, Snowflake, WebTunnel, meek e semplici. |

- **Solo tramite loro:** con i bridge, Tor non va mai direttamente ai suoi relay. Quando nessun bridge risponde, con
  **Tutto** i messaggi aspettano, come quando Tor non riesce a raggiungere il server; con **Messaggi** vanno al server
  senza Tor finché uno non risponde. Le righe che non sono bridge non vengono accettate, e Tor resta spento.
- **Controlla la mia connessione**, sotto, dice se Tor si connette, e in che modo, mai l’indirizzo del telefono. Con
  **Automatico**, cerca di nuovo dall’inizio.
- **Cambiarli** mentre Tor è in funzione chiude le sue connessioni e le ricrea nel nuovo modo.
- **Solo su Android:** l’app include lyrebird, il programma di Tor per obfs4, Snowflake, WebTunnel e meek. Un
  computer e la web app non hanno ancora Tor, quindi nemmeno i bridge.

## Tramite Nostr {#nostr}

In **Impostazioni** → **Server e reti** → **Nostr**, **I testi tramite Nostr** è **Attivato** a meno che tu non lo cambi.
Allora quello che scrivi a un contatto il cui {=Erevos} legge anche su Nostr passa prima dai tuoi server: il tuo server, poi
i server di casa del contatto, poi il tuo server di casa; e da server Nostr pubblici solo quando nessuno l’ha preso. Ogni
spazio ha la sua scelta, e i suoi server Nostr.

- **Come è sigillato:** crittografato end-to-end come sempre, poi sigillato un’altra volta per una chiave che il tuo
  contatto ha dato solo a questa chat, e firmato da una chiave creata per quel solo testo (un gift wrap NIP-59). I server
  Nostr vedono che qualcuno ha scritto a una chiave che non nomina nessuno, quando, e quanto è grande; non chi l’ha
  scritto, né a chi. Il tuo server non vede ciò che è andato per quella strada.
- **Che cosa possono capire i server Nostr:** il tuo telefono chiede a ciascuno di loro tutte le sue chiavi insieme:
  un server può capire che quelle chiavi vengono lette insieme. Tramite Tor, mai da dove: ogni server viene raggiunto su
  circuiti Tor tutti suoi, così nessuna uscita Tor trasporta quello che va a due di loro, e nessuna può capire che è di
  un unico telefono. Con **Niente** va direttamente, quindi vedono l’indirizzo IP del tuo telefono, ma ancora non chi ha
  scritto a chi. Alcuni server rifiutano alcune uscite Tor, e alcune uscite non riescono a raggiungere un server: dopo
  un fallimento del genere, il tentativo successivo passa da un’altra uscita.
- **Come va:** con **Niente**, i testi vanno direttamente ai server Nostr. Con **Messaggi**, tramite Tor quando Tor è
  pronto, e dal tuo server mentre Tor si avvia. Con **Tutto**, solo tramite Tor. Quando la via cambia, le connessioni
  Nostr si chiudono e si riaprono sulla via nuova.
- **Nostr tramite Tor:** nella schermata **Nostr**, **Nostr tramite Tor** è **Disattivato** a meno che tu non lo
  attivi. **Attivato**, Erevos raggiunge i server Nostr e i server di file Nostr solo tramite Tor e avvia Tor per
  questo, anche quando il Tor dello spazio è **Niente**; un testo che va lì aspetta mentre Tor si avvia. Aggiunge solo
  Tor: con Tor attivato per lo spazio, Nostr passa da Tor qualunque cosa dica questo, e una chat impostata su
  **Tramite Tor** passa da Tor qualunque cosa dica questo. Vedi [Chi vede il tuo indirizzo internet](#ip).
- **I server:** relay.damus.io, nos.lol e relay.primal.net a meno che tu non li cambi; puoi aggiungere i tuoi, al
  massimo cinque. Ai tuoi contatti vengono comunicati i server su cui leggi, e ti scrivono lì; basta che uno prenda un
  testo.
- **Che cosa resta sul tuo server:** chiamate, reazioni, e i segni che un messaggio è arrivato o è stato letto; e quello che scrivi ai contatti il cui {=Erevos} non legge su Nostr. Immagini, file e messaggi vocali passano dal tuo server quando ce n’è uno tra voi; senza server tra voi passano anche da Nostr (vedi Senza alcun server), e così anche ciò che avvia una chiamata, con **SPEED**.
- **Da che parte è passato:** tieni premuto un messaggio: il suo menu dice **Inviato tramite Nostr** o **Arrivato
  tramite Nostr** quando l’ha preso un server Nostr. D’ora in poi dice anche **Inviato tramite il server**, **Arrivato
  tramite il server**, **Inviato al suo telefono vicino**, **Arrivato da un telefono vicino** o **Inviato tramite LoRa**;
  un messaggio precedente non dice nulla. Anche la nota sotto i messaggi dice **Inviato tramite Nostr**. Due telefoni
  uno accanto all’altro si danno i testi prima da vicino, poi tramite i server; Nostr porta un testo solo quando i server
  non l’hanno preso.
- **Cosa hanno fatto i server per ultimo:** la schermata **Nostr** mostra, per ogni server, se ha preso l’ultimo testo che
  gli è stato dato e quanti secondi dopo, o perché no, e se il tuo telefono legge su di esso. È conservato solo su
  questo telefono, finché Erevos non si chiude. Un testo non aspetta mai i server Nostr finché i tuoi server lo prendono.
- **Su un computer, nella web app e su Sailfish OS:** lì non c’è Tor, quindi Erevos raggiunge direttamente i server
  Nostr, come raggiunge il tuo server, e loro vedono l’indirizzo internet di quel dispositivo; lì legge finché Erevos è
  aperto. Con **Tutto** per lo spazio, o con **Nostr tramite Tor** attivo, come può portarlo il backup di un telefono,
  lì non ne raggiunge nessuno, e la schermata **Nostr** lo dice.

**Perché:** i server Nostr sono pubblici, quindi, quando Tor è attivo per lo spazio, Erevos li raggiunge tramite Tor, e
non sanno mai dove si trova il tuo telefono; con **Niente** li raggiunge direttamente. Lì vanno solo i testi, come
riserva dei tuoi server: un testo che è andato lì passa di nuovo dal tuo server, se non dovesse arrivare, mentre i segni
che un messaggio è arrivato o è stato letto non ne avrebbero nessuna, e un messaggio inviato per dopo ha bisogno del tuo
server che lo conservi fino alla sua ora. Senza server tra voi, vanno lì anche immagini, file e messaggi vocali (vedi
Senza alcun server).

> Un testo passato da Nostr passa di nuovo dal tuo server se il telefono del tuo contatto non dice entro cinque minuti
> che è arrivato, e lo vede una volta sola. Quando né i tuoi server né un server Nostr lo prendono, aspetta e riparte,
> come ogni messaggio.

- **Chat nascoste:** leggono anche su Nostr, mentre sono aperte, e anche da chiuse finché **Ricevere da chiuse** è
  attivo per loro e lo spazio è aperto (vedi [Chat nascoste](#hidden)). Da chiuse, mostrano comunque «New message»:
  con ogni testo tramite Nostr, il tuo contatto manda anche al tuo server un campanello, un messaggio che non dice nulla,
  che il tuo server conta come uno, come prima. Senza server, il loro link di contatto e il codice QR dicono dove leggono
  su Nostr, con una chiave solo di quel posto, e testi, reazioni e i segni che un messaggio è arrivato vanno lì, come
  da un telefono senza server.

### Senza nessun server {#nostr-only}

Un telefono senza server, senza invito e senza account LPHL può comunque iniziare: il suo link di contatto e il suo
codice QR dicono dove legge su Nostr, e basta questo per parlare.

- **Per iniziare:** in **Aggiungi un contatto**, in **Per utenti esperti**, tocca **Inizia senza server**, poi **Mostra il mio
  codice QR** o **Condividi il mio link di contatto**, e dallo a qualcuno che usa {=Erevos}. Chi lo aggiunge ti scrive
  tramite Nostr, e appare come richiesta di messaggio, che accetti. Puoi anche aggiungere il suo link o codice QR,
  allo stesso modo.
- **Che cosa passa:** testi, sticker, reazioni, modifiche, e i segni che un messaggio è arrivato o è stato letto, tutto tramite Nostr; e foto, file e messaggi vocali. Un messaggio vocale passa in wrap come un testo. Una foto fino a 3 MB passa in pezzi da 32 KB, un wrap ciascuno, inviati prima del messaggio che la offre; l’altro telefono li tiene, cifrati con il resto dello spazio o delle chat nascoste per cui sono arrivati, finché non sono arrivati tutti, quattro giorni al massimo. Una foto più grande, un video o qualsiasi altro file, fino a 20 MB, passa come un unico blob, cifrato sul telefono, verso un server di file Blossom (blossom.primal.net, blossom.band o nostr.download), tramite Tor come dice la scelta Tor dello spazio (direttamente con **Niente**): il server tiene solo ciò che non può leggere. I gruppi hanno bisogno di un server, o dell’altro telefono vicino. Le chiamate si avviano tramite Nostr e vanno dirette da telefono a telefono con **SPEED** (vedi [Quanto sei visibile?](#direct)); con **ANONYMOUS** hanno bisogno di un server o dell’altro telefono vicino, e con **INVISIBLE** non ce ne sono. Anche le chat nascoste funzionano così, solo tramite Nostr, ma una chiamata lì ha bisogno di un server o dell’altro telefono vicino (vedi [Chat nascoste](#hidden)).
- **Quando non arriva:** i server Nostr conservano un testo per due giorni. Finché il telefono del tuo contatto non dice
  che è arrivato, Erevos glielo ridà una volta al giorno, per due settimane.
- **Un server da solo:** quando il tuo contatto ha un server che gli permette di invitare, il suo {=Erevos} manda da solo al
  tuo un invito per quel server, una volta, nella chat, che vi siate conosciuti prima tramite Nostr o da vicino, via
  Bluetooth, Wi-Fi o un codice QR. Il tuo telefono lo prende da solo (con **ANONYMOUS** o **INVISIBLE** chiede
  prima, perché il suo server vede allora il tuo indirizzo internet), e da allora funzionano anche i gruppi, e le
  chiamate si collegano da qualsiasi rete, con tutti. Conta come uno dei suoi inviti, e una volta che sei dentro, la sua
  chat con te lo dice, con **Ritira** sotto quella riga. Qualcuno di cui non hai accettato la richiesta di messaggio non
  sceglie nessun server per te: il suo invito aspetta finché non lo accetti, al massimo una settimana.
- **Un {=Erevos} più vecchio** non legge la parte Nostr di un link: ti raggiunge solo da vicino, finché non hai un server.

**Perché:** Nostr è solo la porta d’ingresso. Nessuno ha bisogno di un invito per iniziare, e appena uno di voi ha un
server, questo trasporta quello che è troppo grande per Nostr.

## Quanto sei visibile? {#direct}

**Quanto sei visibile?** sta in alto nelle **Impostazioni**, sotto la ricerca: tre scelte per chi vede l’indirizzo
internet (indirizzo IP) del tuo telefono, che mostra più o meno dove si trova il telefono, e su quale rete. Ogni spazio
ha la sua, e uno spazio è in **SPEED** finché non ne scegli un’altra, a meno che in esso Tor sia attivo. **Cosa
cambia**, sotto, apre la loro schermata, che dice ciò che dice questa sezione. I messaggi sono crittografati end-to-end
con tutte e tre.

- **SPEED:** i server e i tuoi contatti vedono il tuo indirizzo. Erevos non chiede prima di ciò che segue: lo fa subito.
  Le chiamate e le videochiamate con un contatto vanno dirette da telefono a telefono dove possono, nel modo più veloce,
  e tramite un server per le chiamate dove non possono; se non c’è nessun server tra voi due, la chiamata si avvia
  tramite Nostr. Le chiamate di gruppo non vanno dirette su internet: passano dal server per le chiamate, o tra telefoni
  sulla stessa rete Wi-Fi.
- **ANONYMOUS:** lo vede solo il server, e il tuo [server di casa](#home-relay) se lo spazio ne ha uno, mai i tuoi
  contatti. Prima di ciascuno dei casi che seguono, Erevos dice una volta chi vedrebbe l’indirizzo, e scegli se andare
  avanti (vedi [Chi vede il tuo indirizzo internet](#ip)). Le chiamate passano solo da un server delle chiamate, che
  nasconde l’indirizzo di ogni telefono all’altro, o tra due telefoni sulla stessa rete Wi-Fi. Una chiamata da un
  contatto senza server tra voi due non squilla: la chat la mostra come persa, e dice che **SPEED** lascia passare
  queste chiamate. Tor solo per i messaggi, o Nostr tramite Tor, scelti nelle loro schermate, tengono uno spazio in
  ANONYMOUS.
- **INVISIBLE:** nessuno lo vede. Tutto dello spazio passa da Tor, anche i file e Nostr: i server vedono un indirizzo di
  Tor, mai il tuo, e i tuoi contatti non ne vedono nessuno. I messaggi e i file vanno e vengono più lentamente, e il
  primo avvio di Tor richiede un po’ di tempo. Non ci sono chiamate vocali né videochiamate, perché le chiamate non
  passano da Tor: se ne provi una, Erevos dice perché, la chiamata di un contatto non squilla (la chat la mostra come
  persa, in INVISIBLE), e una chiamata in corso termina quando si sceglie INVISIBLE. **Tutto**, nella schermata di Tor
  (**Impostazioni** → **Server e reti** → **Tor**), è anch’esso INVISIBLE.

**Chi vede il tuo indirizzo internet con SPEED:**

- I server che portano ciò che invii e le tue chiamate: il tuo, quello del tuo contatto, e uno a cui un contatto ti
  invita.
- Il telefono del tuo contatto, in una chiamata o quando un messaggio o un file va diretto, e i server di supporto, che dicono a ogni telefono il proprio
  indirizzo.
- Un server scelto dal tuo contatto per un file.
- I server Nostr pubblici, quando due telefoni si abbinano con un codice di 8 cifre.
- [~] Una stazione radio o un canale TV della Raccolta, mentre va in onda.
- [~] Il sito da cui viene l’elenco dei numeri di spam, in **Telefono**.

Nessuno di essi vede ciò che scrivi o dici: resta crittografato end-to-end.

**Cosa non cambia nessuna delle tre:**

- Le chat impostate su **Tramite Tor** non si collegano mai direttamente e continuano a chiedere. Le chat nascoste
  chiamano e dicono **sta scrivendo…** direttamente anche loro, come queste; gli altri avvisi continuano a chiedere.
- Erevos continua a chiedere prima di aprire un link web o di mostrare l’anteprima di un link, e prima di portare i
  messaggi di un telefono accanto a questo da un server che questo telefono non usa.
- Tor spento nella sua schermata lascia lo spazio in **ANONYMOUS**: niente si collega direttamente finché non scegli di
  nuovo **SPEED**, che spegne Tor, e Nostr tramite Tor, in quello spazio.

**Da sapere:**

- **Anche i messaggi vanno diretti** (Android): mentre la chat è sullo schermo e avete entrambi {=Erevos} aperto e
  siete in **SPEED**, ciò che scrivi, i messaggi vocali, le reazioni, le modifiche, le eliminazioni e le ✓✓ vanno
  direttamente dal tuo telefono a quello del tuo contatto, anche nelle chat nascoste. Il server allora non ne vede
  nulla, tranne copie crittografate per i dispositivi collegati che uno di voi ha, e il telefono del tuo contatto vede
  il tuo indirizzo. Il suo telefono dice quando ha conservato ciascuno; se non dice nulla per 3 secondi, lo stesso
  messaggio passa da solo dal server, e si vede una volta. Tieni premuto un messaggio per vedere da dove è passato.
  Passano dal server, come sempre, quando lì {=Erevos} è chiuso o in background, quando uno di voi ha **Ultimo
  accesso** disattivato, nei gruppi, nelle chat **Tramite Tor**, dai computer, con **ANONYMOUS** o **INVISIBLE**, e
  con la VPN dell’app accesa.
- **Anche le foto e i file vanno diretti** (Android): vanno direttamente dal tuo telefono a quello
  del tuo contatto, mentre avete entrambi {=Erevos} aperto e siete in **SPEED**. Ciò che non arriva a 1 MB va
  come i messaggi, mentre la chat è sullo schermo. È la via più veloce, soprattutto sullo
  stesso Wi-Fi. Il file non passa allora da nessun server, tranne una copia crittografata per i dispositivi collegati
  che uno di voi ha, e il telefono del tuo contatto vede il tuo indirizzo. Dove non si può, o se si interrompe, passa
  dal server, e l’altro telefono prende solo ciò che manca. Per un file di oltre 32 MB gli viene chiesto prima. I
  gruppi, le foto da vedere una volta, le chat impostate su **Tramite Tor**, i computer e ciò che invii con
  **ANONYMOUS** o **INVISIBLE** passano sempre dal server.{+ Questo vale solo per le chat proprie di Erevos: un
  file in una chat di un’altra rete passa dai server di quella rete.}
- **Una chiamata non sempre può andare diretta:** alcune reti, soprattutto quelle mobili, non lasciano entrare nulla da
  fuori. Passa allora da un server per le chiamate, tramite il quale una chiamata si collega da qualsiasi rete. Quando
  nessuno dei due ha un server per le chiamate, la schermata della chiamata dice **Impossibile collegare direttamente la
  chiamata**, e la chat conserva quella riga.
- **Un {=Erevos} più vecchio** squilla per una chiamata così, e poi non riesce a collegarsi.
- **Senza server,** Erevos sente una chiamata così solo finché legge su Nostr: su Android, se lo lasci dormire per
  risparmiare batteria, può perderne una; su un computer, nella web app e su Sailfish OS, lì legge solo finché è aperto.
- **Server di supporto, per utenti esperti:** per una chiamata diretta da telefono a telefono, ogni telefono chiede a un
  server di supporto qual è il proprio indirizzo internet. Il server di supporto vede quell’indirizzo, una volta per
  chiamata, e nulla della chiamata stessa. A meno che tu non scelga altrimenti, Erevos interroga prima quello accanto al
  tuo server e quello accanto al server di LPHL, e due pubblici, quello di Cloudflare e quello di Nextcloud, solo quando
  nessuno di quelli risponde. Nella loro schermata, con **SPEED**, **I miei server** ne accetta fino a tre tuoi, e
  **Nessuno** non ne interroga nessuno: una chiamata diretta si collega allora solo dove i due telefoni si trovano da
  soli, come sulla stessa rete Wi-Fi. **Controlla ora** li interroga come fa una chiamata, quindi anche loro vedono
  allora il tuo indirizzo.

## Chi vede il tuo indirizzo internet {#ip}

L’indirizzo internet del tuo telefono, il suo indirizzo IP, mostra più o meno dove sei e quale operatore usi. Non
mostra quello che scrivi. Chi si collega al tuo telefono lo vede, a meno che la connessione passi da Tor.

- **Il tuo server e i server dei tuoi contatti:** lo vedono. Per nasconderlo, scegli **INVISIBLE** in alto nelle
  **Impostazioni**, attiva Tor per i messaggi dello spazio (**Impostazioni** → **Server e reti** → **Tor**) oppure
  **Tramite Tor** nei **Dettagli** di una chat. Vedi [Quanto sei visibile?](#direct) e [Tramite Tor](#tor).

- **I server Nostr pubblici e i server di file Nostr:** lo vedono, a meno che la connessione passi da Tor. Attiva
  **Nostr tramite Tor** in **Impostazioni** → **Server e reti** → **Nostr**, oppure **Tramite Tor** per una chat. Su un
  computer, nella web app e su Sailfish OS non c’è Tor: lì solo l’impostazione **I testi tramite Nostr** su
  **Disattivato** glielo nasconde. Vedi [Tramite Nostr](#nostr).
- **Un codice di 8 cifre**, in **È accanto a me**, **È lontano** e **Ho il suo codice**: i due telefoni si incontrano su quegli stessi
  server Nostr pubblici, quindi senza Nostr tramite Tor vedono l’indirizzo, ma non il codice né i link di contatto.
  Erevos lo dice prima della prima volta.

- **Le chiamate:** non passano mai da Tor, quindi **INVISIBLE** non ne ha. Il server delle chiamate, il tuo o quello del
  tuo contatto, vede l’indirizzo, ma non quello che si dice. Una chiamata tra telefoni vicini sulla stessa rete resta su
  quella rete. Con **SPEED** scelto, la chiamata va diretta da telefono a telefono dove può, e tramite il server delle
  chiamate dove non può: il telefono del tuo contatto vede l’indirizzo in entrambi i casi, e così pure i server di
  supporto che dicono a ogni telefono il proprio.

- **Un file su un server scelto dal tuo contatto:** il server vede l’indirizzo quando il tuo telefono scarica il file.
  Tor lo nasconde.

- **I link web che apri:** il sito lo vede, come ogni pagina web. Per nasconderlo, apri i link in Tor Browser. Anche
  l’anteprima di un link viene scaricata dal suo sito, e il sito vede l’indirizzo allo stesso modo.
  Con **Tramite Tor** attivo per le anteprime dei link, non lo vede.

- **Il server di un contatto:** finché il tuo spazio non ha un server suo, o solo un posto prestato su uno, un contatto
  può darti un posto sul suo, e arriva con il suo messaggio. Il suo server vede allora l’indirizzo, perciò Erevos chiede
  prima di prenderlo, a meno che lo spazio non sia in **SPEED**, o in **INVISIBLE**, che manda tutto tramite Tor. Se non
  lo prendi, l’invito viene lasciato cadere.

- **I gruppi:** un messaggio in un gruppo Erevos passa da un server, che vede l’indirizzo. Tor per lo spazio lo
  nasconde; un gruppo non ha un interruttore suo.

- **Backup, {~il server della Raccolta, liste radio e TV, |}anteprime dei link e aggiornamenti:** ognuno ha il proprio
  interruttore **Tramite Tor**, nella propria schermata, disattivato finché non lo attivi. Vedi [Backup](#backup),
  {~[Raccolta](#collection), |}[Chat tramite un server](#relay) e [Aggiornamenti](#updates).

- [~] **Stazioni radio e canali TV:** ognuno vede l’indirizzo mentre va in onda. **Riproduci tramite Tor**, nelle
  impostazioni della Raccolta su Android, disattivato finché non lo attivi, li riproduce solo tramite Tor. Vedi
  [Raccolta](#collection).

Con **ANONYMOUS** o **INVISIBLE**, Erevos avvisa una volta prima di ciascuno di questi casi, con il titolo **Il
tuo indirizzo internet può essere visto**, un pulsante **Guida** che apre questa sezione e, dove può, un pulsante che lo
risolve, come **Tramite Tor per questa chat**. **Vai avanti** prosegue. Per ciò che invii, viene detto una volta per
tutta la rete, non in ogni chat: dopo, una chat o un gruppo che va senza Tor mostra solo una riga discreta sopra dove
scrivi, **Senza Tor: i server vedono il tuo indirizzo internet.**, con **Tramite Tor per questa chat** e **Guida**
accanto.

Dopo la guida torna la stessa domanda, e quello che stavi inviando, come un messaggio vocale o un file, la aspetta.
Una chiamata che squilla qui lo dice sotto la chiamata, e rispondere va avanti. Le chat nascoste tengono ciò che è
stato detto con sé, separato dallo spazio.

Con **SPEED**, l’impostazione predefinita, non chiede prima di questi casi: vanno subito, e non
compare nessuna riga discreta. Continua a chiedere prima di aprire un link web o di mostrare l’anteprima di un link{+,
prima di ciò che va a Matrix, XMPP o ad altre app Nostr}, e prima di portare i messaggi di un telefono accanto a questo
da un server che questo telefono non usa; e le chat nascoste, e le chat impostate su **Tramite Tor**, continuano a
chiedere. Vedi [Quanto sei visibile?](#direct).

I telefoni vicini{~, LoRa e gli SMS| e LoRa} non usano internet, quindi non mostrano nessun indirizzo internet.

## Matrix {#matrix}

In **Impostazioni** → **Server e reti** → **Matrix**, uno spazio può accedere a un account Matrix, per chattare con
persone che usano Element o un’altra app Matrix. Erevos parla da sé con il server Matrix, come Element: nessun ponte
sta nel mezzo.

- **Accesso:** il tuo ID Matrix, come @nome:matrix.org, e la sua password. Erevos diventa un nuovo dispositivo
  dell’account, chiamato Erevos. L’accesso e le chiavi del dispositivo restano cifrati in questo spazio, e sono nei
  backup: dopo un ripristino, lo spazio accede di nuovo, come nuovo dispositivo. Le sue chat nascoste possono avere un
  account Matrix proprio, vedi [Chat nascoste](#hidden).
- **Accesso unico:** su Android, quando il tuo server Matrix fa accedere le persone altrove (come chiede matrix.org
  per i nuovi account), **Accedi con accesso unico (SSO)** apre il browser su quella pagina, e torna a Erevos quando
  hai fatto l’accesso lì; un server con più fornitori ti lascia sceglierne uno. Il browser non passa da Tor, quindi
  quella pagina vede il tuo indirizzo. Non essendoci una password da dare, Erevos crea le chiavi di firma incrociata
  dell’account solo quando il server le accetta senza richiederla; altrimenti verifica questo dispositivo con le emoji
  o un codice QR da un altro dei tuoi, o inserisci la chiave di sicurezza.
- **Chat:** **Nuova chat** avvia una chat cifrata con un ID Matrix. Gli inviti compaiono per primi, con **Partecipa** e
  **Rifiuta**. Scrivi un nome invece di un ID Matrix per cercare persone nella rubrica utenti del tuo server Matrix, che
  viene a sapere chi hai cercato; **Avvia** inizia la chat con chi tocchi.
- **Gruppi:** **Nuovo gruppo**, nella schermata di Matrix, crea un gruppo cifrato da un nome e dagli ID Matrix che
  scrivi, ognuno invitato a entrare, come lo crea Element; tutti vedono chi sono gli altri. **Entra in un gruppo** entra
  in uno con il suo indirizzo, come #name:matrix.org. Un gruppo pubblico potrebbe non essere cifrato, e allora la sua
  schermata lo dice. In un gruppo, **Invita** invita qualcun altro, se il gruppo te lo permette.
  Scrivendo **@** in un gruppo compaiono i suoi membri; un messaggio nomina quelli scritti per intero, e le loro app
  li avvisano.
- **Membri:** in un gruppo, **Membri** elenca le sue persone e mostra chi è **proprietario**, **admin** o
  **moderatore**, come dicono i loro livelli di potere. Dove il tuo livello lo permette, rinomini il gruppo, ne imposti
  l’**Oggetto**, **Rendi admin** o **Rimuovi come admin**, **Rimuovi** qualcuno (i messaggi del gruppo non gli arrivano
  più) o **Escludi** (non può rientrare finché un admin non lo lascia).
- **Cifratura:** i messaggi sono cifrati end-to-end con la cifratura di Matrix stesso (Olm e Megolm, tramite
  vodozemac). Una chat non cifrata lo dice. In una stanza cifrata, un messaggio arrivato senza cifratura è segnato **Non cifrato**, e una modifica arrivata senza cifratura non riscrive nulla di ciò che è arrivato cifrato.
- **Non anonimo:** il server Matrix vede il tuo account, chi parla con chi e quando, e, senza Tor, da dove. In una
  chat con persone su altri server, lo vedono anche quei server.
- **Tramite Tor:** su Android, Matrix segue la scelta di questo spazio in **Impostazioni** → **Server e reti** →
  **Tor**. Con **Messaggi**, tutto, anche le foto, passa da Tor appena Tor è pronto, e direttamente mentre Tor parte o
  quando fallisce; con **Tutto**, solo da Tor; con **Niente**, direttamente. La schermata di Matrix dice da dove passa
  ora.
- **Messaggi di prima:** un messaggio inviato prima che Erevos accedesse, o uno la cui chiave non è ancora arrivata,
  appare bloccato. Appare tranquillo, con un bordo tratteggiato, come **Questo messaggio non si è aperto qui**, e si apre da solo appena arriva la chiave; **Perché?** dice di più. **Richiedilo** chiede la chiave ai tuoi altri dispositivi e a quelli del mittente; si accetta solo la risposta del dispositivo del mittente o di un tuo dispositivo verificato.
- **Foto e file:** **Foto** e **File** li inviano, fino a 50 MB, cifrati sul telefono prima di andare al server
  Matrix, che così tiene solo ciò che non può leggere. Una foto ricevuta si scarica solo toccando **Mostra foto**;
  **Salva** tiene qualsiasi file sul telefono.
  Tocca una foto mostrata per vederla a tutto schermo, come nella chat di un contatto: due dita o un doppio tocco la
  ingrandiscono, ruota con il telefono, e **Salva** la tiene (vedi Foto e file, in [Chat tramite un server](#relay)).
- **Sticker:** uno sticker inviato da Element, FluffyChat o Element X si vede nella chat; **Mostra sticker** lo recupera
  tramite il tuo server Matrix. **Sticker** invia i tuoi sticker fatti da foto (**Miei**) come immagini, crittografate
  dove lo è la chat. Ci sono anche le serie integrate: ogni sticker parte come la sua immagine, fatta sul tuo
  dispositivo, con le sue parole per le app che mostrano solo quelle.
- **Reazioni, risposte, modifiche ed eliminazione:** tieni premuto un messaggio per aprire il suo menu: scegli una
  reazione in alto, **Rispondi** per rispondergli, **Copia** per le sue parole, e su un tuo messaggio **Modifica** o
  **Elimina**. Una risposta mostra il messaggio a cui risponde sopra le sue parole, e un tocco su quello porta al
  messaggio. Le reazioni si vedono sotto un messaggio; toccane una per reagire allo stesso modo, o tocca la tua per
  ritirarla. Non sono cifrate, come le invia Element, nemmeno in una chat cifrata: il server Matrix vede quale messaggio
  ha ricevuto quale reazione, e da chi. Solo tu puoi cambiare i tuoi messaggi, e uno cambiato dice **Modificato**.
  **Elimina** ritira un tuo messaggio per tutti nella chat, dopo che confermi; non si può annullare, e la chat tiene una
  riga che dice che è stato eliminato.
- **Più messaggi:** **Seleziona**, nel menu di un messaggio, lo sceglie, e un tocco ne aggiunge altri; poi **Copia**,
  **Inoltra** o **Elimina**. **Elimina** li ritira per tutti nella chat, dopo la tua conferma: i tuoi e, dove il tuo
  livello lo permette, quelli di altri. Non si può annullare.
- **Questo telefono o tutti:** **Elimina**, per un messaggio o più, chiede prima: **Questo telefono** li elimina solo
  qui, e restano nascosti se arrivano di nuovo; **Per tutti** li ritira come detto sopra, offerto solo quando ognuno
  può essere ritirato.
- **Sta scrivendo:** chi sta scrivendo ora nella chat, come dice il server Matrix, compare sotto con **sta
  scrivendo…**. Erevos lo dice di te solo se attivi **Dire quando scrivo** nella schermata Matrix; all’inizio è
  spento, perché passa dal server Matrix senza cifratura, quindi il server sa ogni volta che scrivi.
- **Online:** in una chat con una persona, sotto il suo nome compare **Online**, **Assente** o **Non disturbare**, con
  le parole che ha messo, o quando era online l’ultima volta, come dice il suo server Matrix, e la sua foto
  nell’elenco delle chat ha un punto verde finché è online. Alcuni server non lo dicono. Erevos lo dice di te solo se
  attivi **Dire quando sono online** nella schermata Matrix; all’inizio è spento, perché passa dal server Matrix senza
  cifratura.
- **Segni:** i tuoi messaggi mostrano **✓** quando il server Matrix li ha presi e **✓✓✓** quando tutti gli altri
  membri della chat li hanno letti, come l’app Matrix di ognuno lo dice al suo server (conferme di lettura). Matrix
  non ha un segno per un messaggio arrivato a un telefono, quindi non c’è **✓✓**. Tieni premuto un tuo messaggio e
  scegli **Chi l’ha letto** per vedere chi l’ha letto e quando, e chi no (i primi 100). Un’app Matrix può essere
  impostata per non inviare conferme di lettura: il suo membro risulta allora tra chi non ha letto.
- **Foto del profilo:** una stanza Matrix, o la persona in una chat con una persona, mostra la sua foto nell’elenco
  delle chat, e così un contatto XMPP. **Scegli una foto**, nella schermata Matrix, imposta la tua per i tuoi
  contatti; **Rimuovi** la toglie. Le foto non sono cifrate in nessuna app Matrix o XMPP: il server le vede, e i tuoi
  contatti vedono la tua.
- **Messaggi precedenti:** una chat con più cronologia sul server Matrix mostra in alto **Carica i messaggi
  precedenti**; ogni tocco ne porta altri, e la chat resta dove stavi leggendo. Un messaggio la cui chiave non è ancora
  arrivata appare bloccato.
- **Messaggi vocali:** tieni premuto il microfono sotto il campo del messaggio per registrare, e lascia per inviare;
  scorri a sinistra prima di lasciare per scartare la registrazione. Un minuto è il massimo, e una pressione di meno di
  un secondo non invia nulla. Con TalkBack, toccalo una volta per iniziare e di nuovo per inviare. In una chat cifrata è
  cifrato come una foto, e Element e le altre app Matrix lo riproducono come messaggio vocale. Uno che arriva si ascolta
  con **Riproduci**, e viene scaricato solo quando lo riproduci. La sua forma d’onda va con lui, come la disegna
  Element, e uno che arriva con la forma d’onda la mostra sotto **Riproduci**, colorata mentre suona.
- **Verifica con le emoji:** in una chat con una persona, **Verifica con le emoji** mostra a entrambi sette immagini;
  se sono uguali, nello stesso ordine, toccate **Coincidono** su entrambi i telefoni. Così nessuno può stare in
  mezzo senza essere visto, e la chat dice **Verificato con le emoji**. **Verifica questo dispositivo con un altro
  tuo**, nella schermata di Matrix, fa lo stesso con il tuo Element, perché si fidi del dispositivo di Erevos. Anche
  Element può avviare l’una o l’altra.
- **Verifica con codice QR:** quando entrambi hanno accettato una verifica, e le due app lo sanno fare, la scheda
  mostra un codice e **Fotografa il loro codice**. Lascia che l’altra app fotografi il codice mostrato qui (in
  Element: **Scansiona**), poi rispondi **Sì, lo dice** quando dice che la verifica è andata bene; oppure fotografa il
  codice che mostra la loro app. **Confronta le emoji invece** va per l’altra strada. Il codice contiene le chiavi dei
  due account (o dispositivi) e un segreto monouso, così un codice di qualcuno in mezzo non torna. Nulla è considerato
  fidato finché entrambi non hanno detto di aver finito.
- **Chiave di sicurezza:** in **Chiave di sicurezza**, nella schermata di Matrix, inserisci la chiave (o frase) di
  sicurezza creata da Element: i messaggi precedenti si aprono dal backup delle chiavi dell’account, le nuove chiavi
  vi entrano, e gli altri tuoi dispositivi si fidano di questo. Un account senza può **Crea una chiave di sicurezza**
  qui; scrivila, perché Erevos non la conserva.
- **Chiamate:** i due riquadri in alto nella chat chiamano a voce o in video, con Element Call, l’app di chiamata di
  Element ed Element X, che Erevos porta dentro di sé e mostra sopra l’app, in una finestra sua: su Android, nella web
  app e su un computer (Windows, macOS e Linux). La sua freccia indietro, o il tasto Esc, rimpicciolisce la finestra in
  un angolo sopra Erevos, così puoi continuare a usare Erevos durante la chiamata; un tocco sulla finestra piccola la
  riporta alla dimensione piena. Finché la chiamata non è iniziata, un pulsante **Chiudi** sotto di essa la termina,
  nel caso non inizi mai. Le chiamate per te squillano qui come quelle di Erevos, finché questo spazio è aperto:
  **Rispondi** apre Element Call nella chiamata, **Rifiuta** lo dice a chi chiama. Suono e immagine sono cifrati
  end-to-end, con chiavi che hanno solo le persone nella chiamata, e passano per il server multimediale (LiveKit)
  indicato dal tuo server Matrix, che vede l’indirizzo di questo dispositivo; un server Matrix senza uno non può
  chiamare. Ciò che Element Call dice al server Matrix passa per Erevos, e per Tor come il resto di Matrix, ma la
  chiamata in sé non passa mai per Tor. Element Call non raggiunge alcun tracker. Le chiamate Matrix più vecchie a due, come le fa FluffyChat, squillano anche qui (vedi **Chiamata più vecchia**). Mentre una chiamata Matrix è in corso o squilla, un’altra chiamata, di
  Erevos o su XMPP, non squilla e compare come persa, e viceversa. Su Android, Indietro o uscire da Erevos
  rimpicciolisce la finestra della chiamata sopra le altre app (picture in picture). Su Sailfish OS non ci sono
  chiamate Matrix.
- **Nella web app e su un computer:** il browser o il computer chiede una volta sola la fotocamera e il microfono; su un
  computer, solo la finestra della chiamata può usare la fotocamera. Dove va il suono e quale microfono si usa lo decide
  il computer o il browser. Nella web app, Element Call arriva da un secondo indirizzo tutto suo,
  erevos-call.lphl.nekten.eu, e su un computer da una parte separata dell’app, così non può leggere nulla di Erevos: né
  le sue chiavi né le sue chat. La web app controlla i file di Element Call con la stessa versione firmata dell’app
  stessa prima di eseguirlo, perciò la prima chiamata nella web app richiede un momento in più, mentre scarica e
  controlla Element Call.
  **Perché:** il codice di Element Call non lo scrive Erevos, quindi gira separato da Erevos, dove non può mai
  avvicinarsi alle sue chiavi e alle sue chat.
- **Notifiche:** un messaggio che arriva mostra un avviso e conta nel numero sull’icona di Erevos, come nelle chat di
  Erevos stesso, finché questo spazio è aperto; su un computer, finché Erevos è in funzione. Su Android, **Notifiche**,
  in fondo a una chat, la silenzia o le dà un suono suo; una chat silenziata non conta. **Aspetto della chat**, accanto,
  dà alla chat un aspetto suo.
- **Opzioni della chat:** il pulsante a cursori accanto a dove scrivi, o **⋯** in alto, le apre tutte in un elenco
  ordinato, a portata per quanto lunga sia la chat: **Notifiche**, **Aspetto della chat**, il PIN, gli screenshot e i
  messaggi che scompaiono in **Questa chat**, poi ricerca, media, un giorno ed esportazione in **Trova**.
- **Mentre questo spazio è chiuso:** su Android, **Avvisa dei nuovi messaggi**, in **Mentre questo spazio è chiuso**
  nella schermata di Matrix, lascia che questo spazio dica «New message» quando arriva qualcosa su Matrix mentre è
  aperto un altro spazio, come fanno le sue chat con **Anche mentre è aperto un altro spazio** in **Impostazioni** →
  **Notifiche** → **In background**, che serve anch’esso. Non dice mai cosa, da chi o in quale chat, e una chiamata
  allora non squilla: solo la chiave dello spazio apre ciò che è arrivato. Per questo il server Matrix avvisa il server proprio
  di questo spazio di ogni messaggio, senza nessuna sua parola, così il server Matrix conosce l’indirizzo di quel server, e
  quel server quando arrivano messaggi. Spento finché non lo accendi; serve un server aggiornato per questo, che il server
  Matrix possa raggiungere.
- **Thread:** tieni premuto un messaggio e scegli **Rispondi nel thread** per rispondere in un thread. Un thread si
  apre in una schermata propria, e un messaggio con risposte dice quante sono; toccalo per aprire il thread. Le app
  senza thread mostrano le risposte come semplici risposte.
- **Sondaggi:** **Sondaggio**, sotto **+**, fa una domanda con più opzioni. Tocca un’opzione nel fumetto per
  sceglierla, e toccala ancora per ritirarla; tutti vedono chi ha scelto cosa. Chi ha fatto un sondaggio può tenerlo
  premuto e scegliere **Termina il sondaggio**: dopo non conta più nessun voto.
- **Posizioni:** **Posizione** invia dove sei, una volta, come fa Element; va cifrata come la chat e si mostra con
  **Apri nelle mappe** su Android.
- **Anteprime dei link:** con le **Anteprime dei link** attive, come per le chat con i tuoi contatti, il primo link di
  un messaggio parte con un’anteprima fatta dal tuo telefono, cifrata anch’essa in una chat cifrata. Tramite Tor solo con **Tramite Tor** attivo nelle **Anteprime dei link**, e mai in un luogo nascosto.
- **Fissare e inoltrare:** **Fissa**, nel menu di un messaggio, lo fissa in cima alla stanza per tutti, se la stanza
  te lo permette; una barra sopra la chat mostra l’ultimo messaggio fissato, e un tocco ci va e poi mostra il
  successivo. **Non fissare più** lo toglie. **Inoltra** invia una copia a un’altra chat di questo account; la copia
  non condivide nulla con l’originale. Una chat non cifrata lo dice accanto al nome, perché il suo server legge una
  copia inviata lì.
- **Trovare gruppi:** **Trova un gruppo**, nella schermata Matrix, cerca tra le stanze pubbliche del tuo server
  Matrix, o di un altro che scrivi, che allora viene a sapere cosa cerchi. **Spazi** elenca le stanze degli spazi in
  cui sei, per partecipare. **Cerca messaggi** cerca solo tra i messaggi tenuti su questo telefono, e non chiede a
  nessuno.
- **Preferiti:** tieni premuta una chat nell’elenco per **Rendi preferito** (va per prima), **Bassa priorità** (va per
  ultima) e **Esci e dimentica**, che fa dimenticare la chat anche al server Matrix, così le tue altre app Matrix non
  la mostrano più. Sono tenuti nel tuo account, quindi le tue altre app Matrix ordinano allo stesso modo.
- **Un nuovo account:** nella schermata di accesso, **Crea un nuovo account** ne crea uno su un server Matrix che lo
  permette, da un server, un nome e una password. Se il server lo chiede, Erevos ti chiede di accettare le sue
  condizioni, di dare un token di registrazione o di fare un passaggio sulla pagina del server, come un captcha, che
  si apre nel browser, non tramite Tor. Un server che chiede un indirizzo e-mail crea account solo sul suo sito;
  creane uno lì, poi accedi qui.
- **Dispositivi:** **Dispositivi**, nella schermata Matrix, elenca i dispositivi dell’account con l’ultima volta che
  ciascuno è stato visto. **Rinomina** dà un nuovo nome a uno. **Disconnetti gli altri dispositivi** li toglie
  dall’account: perdono le loro chiavi e non possono più leggere ciò che arriva. Il server Matrix chiede prima la tua
  password.
- **Chiamate più vecchie:** in una chat con una persona, i riquadri di chiamata chiedono **Element Call** o **Chiamata
  più vecchia**. La chiamata più vecchia funziona con FluffyChat, Nheko ed Element sul computer, e squilla qui quando
  chiamano. I suoi segnali vanno come la chat, cifrati in una chat cifrata, tramite il tuo server se lo spazio ne ha
  uno, altrimenti tramite il server delle chiamate del tuo server Matrix; la chiamata in sé è cifrata (DTLS-SRTP).

**Perché:** le chat di Erevos nascondono chi parla con chi; un server Matrix non può. Così le chat Matrix restano a
parte e segnate, per le persone che altrimenti raggiungeresti solo su Matrix.

- **Cosa porta un messaggio:** i segni per l’aspetto delle parole, come il grassetto e le parole nascoste, si vedono
  come in una chat di Erevos (vedi [Chat tramite un server](#relay)) e partono con il messaggio, così anche Element li
  mostra. Di ciò che invia un’altra app si vedono solo grassetto, corsivo, barrato, codice e parole nascoste: niente
  al suo interno viene eseguito, nessuna immagine viene presa, e un link mostra dove porta davvero. Gli indirizzi web
  si possono toccare, ed Erevos chiede prima di aprirne uno. Accanto a **Foto** e **File** ci sono **Fotocamera**,
  **Video**, **Scheda contatto** e **Qualità della foto**: una scheda contatto parte come file .vcf che ogni app apre,
  e una che arriva si vede come scheda appena tocchi **Mostra**, con **Aggiungi ai contatti**; un video parte senza le
  parti che dicono dove è stato girato o con quale telefono. Un messaggio che inoltri è segnato **Inoltrato** solo sul
  tuo telefono, così gli altri non sanno mai da dove viene.
- **Fissate, in fondo e con un nome:** fissare una stanza la rende la tua preferita su Matrix, così anche le tue altre
  app Matrix la mostrano fissata, e le stanze a bassa priorità vengono per ultime. Nell’elenco della schermata
  principale il tuo ultimo messaggio mostra ✓✓✓ appena tutti nella stanza l’hanno letto. **Dagli un nome qui** (una
  persona) o **Dalle un nome qui** (un gruppo), in fondo alla chat, dà a una stanza un nome tuo, solo su questo
  telefono; nessuno viene avvisato.
- **Bozze:** ciò che scrivi e non invii resta come bozza della chat, cifrata solo su questo telefono. Torna quando
  riapri la chat, anche dopo che Erevos è stato chiuso, e l’elenco della schermata principale la mostra nella riga
  della chat come **Bozza**. Un thread di Matrix non tiene una bozza sua.
- **Invia più tardi:** tieni premuto **Invia**, oppure, con il messaggio scritto, tocca **+** e poi **Invia più
  tardi**, e scegli un’ora (**Tra 1 ora**, **Stasera 20:00**, **Domani 09:00** o qualsiasi giorno e ora) e tocca
  **Invia più tardi**. Il messaggio aspetta su questo telefono, cifrato, tratteggiato dopo i messaggi della chat con
  la sua ora, e parte da questo telefono a quell’ora mentre Erevos è sbloccato, su Android anche in background;
  altrimenti appena viene sbloccato di nuovo. Solo testo. Toccalo per inviarlo subito o eliminarlo. Nelle chat
  nascoste parte solo mentre sono aperte, a meno che ricevano anche chiuse. Uno che un backup ripristinato ha
  riportato, la cui ora era prima del ripristino, non parte da solo: il telefono da cui viene il backup potrebbe
  averlo già inviato.
- **Invia di nuovo:** un tuo messaggio che mostra **Non inviato** ha **Invia di nuovo** ed **Elimina** nel suo menu.
- **Ricordamelo:** il menu di un messaggio ha **Ricordamelo**. Scegli un’ora: il messaggio, con il nome della sua
  chat, va in **Chat con me stesso** e te lo ricorda allora. Serve **Erevos** attivo in [Moduli](#modules).
- **Messaggi effimeri:** **Messaggi effimeri**, in **Opzioni della chat**, fissa un tempo per i nuovi messaggi,
  inviati o ricevuti: 5 minuti, 1 ora, 1 giorno o 1 settimana dopo l’invio di ciascuno. Allora se ne vanno da questo
  telefono, e i tuoi vengono ritirati anche per tutti nella chat (le loro app li mostrano come eliminati), o appena
  Erevos torna attivo. Ciò che hanno inviato gli altri resta a loro. **Messaggio effimero**, sotto **+**, lo fa solo
  per il prossimo messaggio. I messaggi già nella chat restano.
- **Bloccare:** **Blocca**, in una chat con una persona, la aggiunge alla lista degli ignorati del tuo account: niente
  di suo raggiunge il tuo account Matrix, in nessuna delle sue app, e non viene avvisata. **Contatti bloccati**, nella
  schermata Matrix, li elenca, con **Sblocca**.

## XMPP {#xmpp}

In **Impostazioni** → **Server e reti** → **XMPP**, uno spazio può accedere a un account XMPP, per chattare con persone
che usano Conversations, Monal, Gajim, Dino o un’altra app XMPP. Erevos parla da sé con il server XMPP, come quelle
app: nessun ponte sta nel mezzo.

- **Accesso:** il tuo indirizzo XMPP, come name@example.org, e la sua password. Erevos trova il server dall’indirizzo;
  **Server** serve solo se non lo trova (un nome, nome:porta o un indirizzo wss://). Erevos diventa un nuovo dispositivo
  dell’account. L’accesso e le chiavi del dispositivo restano cifrati in questo spazio, e sono nei backup: dopo un
  ripristino, l’account prosegue come nuovo dispositivo. Le sue chat nascoste possono avere un account XMPP proprio,
  vedi [Chat nascoste](#hidden).
- **Nessuno in mezzo:** su Android, dove il server può farlo, l’accesso è legato alla stessa connessione su cui passa.
  Così chi si è messo in mezzo, anche con un certificato che sembra giusto, non può farlo passare per suo: Erevos lo
  dice e non accede. Quando un account ha fatto l’accesso così una volta, Erevos non accetta di meno dal suo server.
  **Accedi comunque**, nella schermata XMPP, chiede prima ed è per un server che sai non poterlo fare; **Controlla di
  nuovo** lo annulla. Non cambia ciò che vede il server stesso. La prima volta è meno sicura: su un tipo di connessione
  più vecchio (TLS 1.2), chi è in mezzo può far sembrare che non si possa legare, ed Erevos non può sapere perché non è
  legato. Finché è connesso, la schermata XMPP dice se la connessione è legata. Perciò fai il primo accesso su una rete
  di cui ti fidi.
- **Chat:** **Nuova chat** aggiunge l’indirizzo ai tuoi contatti, chiede alla persona di farti vedere quando è online,
  come fanno le altre app XMPP, e apre la chat. Chi chiede di aggiungerti compare in cima all’elenco e nella schermata
  XMPP, con **Accetta** e **Rifiuta**. I contatti che l’account ha già sono in **Contatti**.
- **Cifratura:** i messaggi sono cifrati con OMEMO, per ciascuno dei loro dispositivi e per gli altri dispositivi del
  tuo account, che leggono insieme: con OMEMO 2 per un dispositivo la cui app lo ha, come Kaidan, e con la versione 0.3,
  quella che parlano Conversations, Monal, Gajim e Dino, per gli altri. È codice proprio di Erevos, non verificato da
  terzi, controllato con altre librerie OMEMO. Se le loro app non hanno OMEMO, Erevos lo dice e scrive solo quando
  scegli **Scrivi senza cifratura** per quella chat; **Cifra di nuovo** torna indietro.
- **Le loro chiavi:** in fondo alla chat ci sono le impronte dei loro dispositivi. Confrontale con ciò che mostra la
  loro app, in un altro modo rispetto alla chat. Una chiave cambiata da quando è stata vista la prima volta lo dice. La
  chiave di questo dispositivo è nella schermata XMPP, due volte: come la mostrano le app con OMEMO 0.3 e come la mostra
  Kaidan. Un dispositivo ha una sola chiave in entrambe, scritta in due modi.
- **Segni:** un segno all’invio, due quando la loro app lo ha, tre quando lo leggono, come nelle chat di Erevos, per le
  app che inviano questi segni.
- **Rispondi, modifica, reagisci, elimina:** tieni premuto un messaggio per il suo menu: **Rispondi** gli risponde,
  **Modifica** cambia le parole di uno tuo, **Elimina** ritira uno tuo per tutti nella chat, e le emoji vi reagiscono;
  toccare una reazione sotto un messaggio reagisce allo stesso modo, o ritira la tua. Funzionano con le app che fanno
  lo stesso, come Conversations, Dino, Gajim, Monal e Kaidan; le altre app mostrano una risposta con una citazione di
  ciò a cui risponde, e una modifica come un nuovo messaggio. Le parole di una risposta e di una modifica sono cifrate
  come la chat, ma a quale messaggio si riferisce una risposta, modifica, reazione o eliminazione, e l’emoji di una
  reazione, vanno come le inviano quelle app, non cifrate, quindi i server XMPP le vedono. In un gruppo, un messaggio
  può ricevere risposta, reazione o essere eliminato una volta che il gruppo lo ha rimandato indietro. Toccare la
  citazione di una risposta va al messaggio a cui risponde. **Inoltra** invia uno o più messaggi a un’altra chat XMPP.
  **Fissa solo per me** tiene un messaggio in cima alla chat, solo su questo telefono. **Seleziona** sceglie più
  messaggi da copiare, inoltrare o eliminare; **Elimina** lì ritira solo i tuoi.
- **Questo telefono o tutti:** **Elimina**, per un messaggio o più, chiede prima: **Questo telefono** li elimina solo
  qui, e restano nascosti se arrivano di nuovo; **Per tutti** li ritira come detto sopra, offerto solo quando ognuno
  può essere ritirato.
- **Scrittura:** quando l’app dell’altra persona dice che sta scrivendo, **sta scrivendo…** compare sotto la chat.
  Erevos lo dice di te solo se attivi **Dire quando scrivo** nella schermata XMPP, e solo a un contatto che vede la
  tua presenza, mai in un gruppo; all’inizio è spento, perché passa dal server XMPP senza cifratura, quindi il server
  sa ogni volta che scrivi.
- **Online:** sotto il nome di un contatto compare **Online**, **Assente** o **Non disturbare**, con le parole che ha
  messo, o quando era online l’ultima volta, come dicono le sue app, e la sua foto nell’elenco delle chat ha un punto
  verde finché è online; solo per un contatto che ti lascia vedere la sua presenza. Come in ogni app XMPP, i contatti
  che vedono la tua presenza vedono quando Erevos è connesso; passa dai server XMPP senza cifratura.
- **Foto del profilo:** una stanza Matrix, o la persona in una chat con una persona, mostra la sua foto nell’elenco
  delle chat, e così un contatto XMPP. **Scegli una foto**, nella schermata XMPP, imposta la tua per i tuoi contatti;
  **Rimuovi** la toglie. Le foto non sono cifrate in nessuna app Matrix o XMPP: il server le vede, e i tuoi contatti
  vedono la tua.
- **Bloccare:** **Blocca**, in fondo a una chat, impedisce a messaggi, chiamate e richieste di quella persona di
  raggiungere il tuo account XMPP, in tutte le sue app, come fa il server XMPP (XEP-0191); non viene avvisata.
  **Sblocca** la fa passare di nuovo. Chi è stato bloccato in un’altra app dell’account è bloccato anche qui.
- **Messaggi di prima:** ciò che è arrivato mentre Erevos era chiuso si scarica dall’archivio del server alla
  connessione, se il server ne tiene uno. Un messaggio inviato prima che questo dispositivo accedesse, o non destinato a
  lui, appare bloccato.
- **Quando cade la connessione:** se il server tiene la sessione per un po’, come fanno quasi tutti, Erevos la continua
  appena c’è di nuovo una connessione, senza scaricare tutto da capo. Un messaggio ha il suo segno solo quando il server
  dice di averlo; quello che non ha ricevuto riparte da solo, e arriva una volta.
- **Foto e file:** **Foto** e **File**, sotto **+**, inviano un file fino a 50 MB, o meno se il tuo server XMPP ne
  accetta meno, tramite il caricamento di file del server. In una chat cifrata viene prima cifrato su questo telefono,
  con una chiave fatta solo per lui, e la chiave va nel messaggio, cifrata con OMEMO, così il server tiene solo ciò
  che non può leggere; Conversations, Monal, Gajim e Dino lo aprono. In una chat scritta senza cifratura il file va
  così com’è. Una foto, un suono o un file che arriva si scarica solo toccando **Mostra foto**, **Riproduci** o
  **Salva**. Su Android, i file passano per Tor come la chat. Tocca una foto mostrata per vederla a tutto schermo,
  come nella chat di un contatto: due dita o un doppio tocco la ingrandiscono, ruota con il telefono, e **Salva** la
  tiene (vedi Foto e file, in [Chat tramite un server](#relay)).
- **Sticker:** **Sticker** invia i tuoi sticker fatti da foto (**Miei**) come foto, crittografate come la chat; le altre
  app XMPP li mostrano come foto. Ci sono anche le serie integrate: ogni sticker parte come la sua immagine, fatta sul
  tuo dispositivo. Un pacchetto di sticker inviato da un’altra app (XEP-0449) non viene scaricato: mostra le sue parole.
- **Messaggi vocali:** tieni premuto il microfono sotto il campo del messaggio per registrare, e rilascia per inviare,
  come in una chat Matrix. Parte come file audio, cifrato come la chat, come lo invia Conversations. Anche un messaggio
  vocale di Conversations o di un’altra app XMPP (un file .m4a o .ogg) si vede come messaggio vocale, con **Riproduci**
  e la sua durata.
- **Gruppi:** un **gruppo privato** è solo per i suoi membri, e ognuno vede chi sono gli altri. Ogni messaggio al suo
  interno è cifrato con OMEMO per i dispositivi di ogni membro, come fanno i gruppi privati di Conversations, così i
  server XMPP non possono leggerlo; ciò che è stato scritto prima che entrassi appare bloccato. Un **canale** è ogni
  altro gruppo: non è cifrato, quindi tutti quelli che ci sono, e i server, possono leggerlo, e la sua schermata lo dice.
  Nella schermata XMPP, **Nuovo gruppo** crea un gruppo privato sul tuo server XMPP da un nome e dai contatti che scegli,
  e **Entra in un gruppo** entra in uno con il suo indirizzo, come nome@conference.example.org, con la sua password se la
  chiede. Sotto un gruppo privato, **Membri** elenca le sue persone con le loro chiavi, da confrontare come in una chat,
  e segnala chi non ha chiavi OMEMO e non può leggere ciò che è cifrato; il suo amministratore può usare **Aggiungi
  persone**. Un contatto che ti invita in un gruppo compare sotto **Inviti a gruppi**, con **Partecipa** e **Rifiuta**;
  l’invito di chiunque altro non viene mostrato. I tuoi gruppi seguono le altre app XMPP del tuo account tramite i suoi
  segnalibri: un gruppo in cui entri là lo trovi anche qui, e **Lascia il gruppo** lo lascia anche là. Un canale
  avvisa solo dei messaggi che ti nominano. In un gruppo, **proprietario** e **admin** compaiono accanto ai membri che
  lo sono, e la **Descrizione** del gruppo compare sotto il suo oggetto. Dove il server del gruppo dà a ogni persona un
  segno che resta suo, Erevos distingue le persone da quello e non dal nome: **Non è chi aveva questo nome prima**
  compare quando un nome l’ha preso qualcun altro, e **Prima si chiamava Anna** quando una persona ha cambiato il suo.
- **Gestire un gruppo:** gli admin di un gruppo vedono **Gestisci il gruppo** nella sua schermata. Impostano
  l’**Oggetto**; il proprietario può anche **rinominarlo**. In un gruppo privato, ogni membro ha **Rimuovi** (i
  messaggi del gruppo non gli arrivano più, e un admin può riaggiungerlo) ed **Escludi** (non può rientrare finché un
  admin non lo consente); il proprietario può **rendere admin** un membro o **rimuoverlo come admin**. In un canale,
  **Gestisci il gruppo** elenca chi c’è dentro, ciascuno con **Rimuovi**. Gli admin non possono rimuovere altri admin;
  solo il proprietario. Il proprietario imposta anche la **Descrizione** del gruppo; alcuni server non la consentono, e
  Erevos lo dice.
- **Chiamate:** i due riquadri in alto nella chat chiamano la persona, a voce o in video, sulla stessa schermata di
  chiamata delle chiamate di Erevos, e le sue chiamate squillano qui allo stesso modo, finché questo spazio è aperto;
  una chiamata da qualcuno che non è nei tuoi contatti appare solo come persa. Funziona con le app che chiamano come
  Conversations (Jingle, con lo squillo di XEP-0353). La chiamata in sé è cifrata (DTLS-SRTP), ma l’impronta della sua
  chiave passa per i server XMPP così com’è, senza cifratura end-to-end, quindi quei server potrebbero mettersi in
  mezzo. Passa per il server delle chiamate di questo spazio quando c’è, altrimenti per il server TURN del server XMPP,
  e solo da lì, così l’altra persona non conosce il tuo indirizzo; senza nessuno dei due, va diretta, e lo conosce. Una
  chiamata non passa mai per Tor: il server delle chiamate o il server TURN vede l’indirizzo di questo telefono.
  In una chiamata vocale, ognuno di voi può attivare il video: **Aggiungi video**, sulla schermata della chiamata,
  accende la tua fotocamera e chiede prima all’altra persona, che sceglie **Non ora** o **Attiva il video**. Il video
  parte solo se dice di sì, e un no lascia la chiamata com’era. Funziona con le app che aggiungono il video a una
  chiamata come Conversations.
- **Chiamate di gruppo:** in un gruppo privato in cui sei, i due riquadri in alto avviano una chiamata vocale o una
  videochiamata nel gruppo, e una chiamata avviata in uno dei tuoi gruppi squilla qui, finché questo spazio è aperto.
  Mentre in un gruppo è in corso una chiamata, un riquadro in alto e una riga sotto il suo nome lo dicono, e toccare uno
  dei due ti unisce alla chiamata, finché non ne esce l’ultima persona. Funziona con Dino, che chiama nei gruppi allo
  stesso modo (MUJI): ogni chiamata ha una stanza tutta sua sul servizio dei gruppi, a cui possono unirsi solo i membri
  del gruppo, e ogni telefono della chiamata si collega direttamente a ciascuno degli altri, come nelle chiamate di
  gruppo di Erevos, tramite il server delle chiamate di questo spazio o il server TURN del server XMPP, otto persone al
  massimo. Come in una chiamata con una persona, la chiamata è cifrata (DTLS-SRTP), ma le impronte delle sue chiavi, e
  gli inviti, passano per i server XMPP così come sono, e il servizio dei gruppi vede chi è nella chiamata e quando.
  L’account XMPP proprio delle chat nascoste chiama nei suoi gruppi allo stesso modo, finché le chat nascoste sono
  aperte; da chiuse, con **Ricevere da chiuse** attivo, una chiamata che arriva in uno dei suoi gruppi appare come
  persa.
- **Non anonimo:** il server XMPP vede il tuo account, i tuoi contatti, chi parla con chi e quando, e, senza Tor, da
  dove. Il server dell’altra persona vede lo stesso delle sue chat con te.
- **Tramite Tor:** su Android, XMPP segue la scelta di questo spazio in **Impostazioni** → **Server e reti** → **Tor**:
  con **Messaggi** passa da Tor appena Tor è pronto, e direttamente mentre Tor parte o quando fallisce; con **Tutto**,
  solo da Tor; con **Niente**, direttamente. La schermata XMPP dice da dove passa ora. Dove Erevos non può aprire una
  connessione propria (l’app web, un computer), usa il WebSocket del server, direttamente, e un server senza non è
  raggiungibile.
- **Notifiche:** un messaggio che arriva mostra un avviso e conta nel numero sull’icona di Erevos, come nelle chat di
  Erevos stesso, finché questo spazio è aperto; su un computer, finché Erevos è in funzione. Su Android, **Notifiche**,
  in fondo a una chat, la silenzia o le dà un suono suo; una chat silenziata non conta. **Aspetto della chat**, accanto,
  dà alla chat un aspetto suo.
- **Opzioni della chat:** il pulsante a cursori accanto a dove scrivi, o **⋯** in alto, le apre tutte in un elenco
  ordinato, a portata per quanto lunga sia la chat: **Notifiche**, **Aspetto della chat**, il PIN, gli screenshot e i
  messaggi che scompaiono in **Questa chat**, poi ricerca, media, un giorno ed esportazione in **Trova**.
- **Mentre questo spazio è chiuso:** su Android, **Avvisa dei nuovi messaggi**, in **Mentre questo spazio è chiuso**
  nella schermata di XMPP, lascia che questo spazio dica «New message» quando arriva qualcosa su XMPP mentre è aperto un
  altro spazio, come fanno le sue chat con **Anche mentre è aperto un altro spazio** in **Impostazioni** →
  **Notifiche** → **In background**, che serve anch’esso. Non dice mai cosa, da chi o in quale chat, e una chiamata
  allora non squilla: solo la chiave dello spazio apre ciò che è arrivato. Per questo il server XMPP avvisa il server proprio di
  questo spazio di ogni messaggio finché nessuna app dell’account è attiva, così il server XMPP conosce il nome di quel
  server, e quel server quando arrivano messaggi. Spento finché non lo accendi; serve un server aggiornato per questo, che i
  server XMPP possano raggiungere (chi lo gestisce apre una porta per loro), e un server XMPP che mandi avvisi alle app
  inattive, come fa la maggior parte.
- **Un nuovo account:** nella schermata di accesso, **Crea un nuovo account** ne crea uno su un server XMPP che lo
  permette (XEP-0077), da un indirizzo e una password. Un server che chiede un captcha, o crea account solo sul suo
  sito, lo dice e dà la sua pagina se ce l’ha; crea l’account lì, poi accedi qui.
- **Password ed eliminazione:** **Account**, nella schermata XMPP, ha **Cambia la password** ed **Elimina l’account**,
  che elimina l’account dal server per sempre, dopo due domande, la seconda chiede l’indirizzo. Erevos dimentica le
  sue chiavi; l’indirizzo potrebbe non poter essere creato di nuovo.
- **Trovare gruppi:** **Trova un gruppo** ha **Gruppi sul tuo server**, quelli che il server lascia trovare a tutti, e
  **Cerca gruppi pubblici**, che interroga search.jabber.network: viene a sapere le parole che cerchi e vede il nome
  del tuo server, e il tuo server no. Un gruppo pubblico è un canale, non cifrato.
- **Posizioni:** **Posizione** invia dove sei come link geo:, come fa Conversations, cifrato come la chat; una che
  arriva così si mostra come posizione, con **Apri nelle mappe** su Android.
- **Anteprime dei link:** in una chat scritta senza cifratura, con le **Anteprime dei link** attive, il primo link
  parte con la sua anteprima (XEP-0511), e una che arriva così si mostra sotto le parole. Una chat cifrata non ne
  invia, perché direbbe ai server cos’è il link.

**Perché:** le chat di Erevos nascondono chi parla con chi; un server XMPP non può. Così le chat XMPP restano a parte e
segnate, per le persone che altrimenti raggiungeresti solo su XMPP.

- **Cosa porta un messaggio:** i segni per l’aspetto delle parole e indirizzi web da toccare, come in una chat Matrix,
  con **Fotocamera**, **Video**, **Scheda contatto** e **Qualità della foto** (vedi [Matrix](#matrix)). In un gruppo,
  scrivere @ mostra i suoi membri, e un tocco scrive il nome di quel membro nel gruppo, come fa Conversations.
- **Un nome tuo:** **Dagli un nome qui**, in fondo alla chat di un contatto, tiene un nome tuo per lui nei tuoi
  contatti sul tuo server XMPP, così anche le tue altre app XMPP lo mostrano. Non viene avvisato. Lascialo vuoto per
  mostrare di nuovo il suo indirizzo.
- **Bozze:** ciò che scrivi e non invii resta come bozza della chat, cifrata solo su questo telefono. Torna quando
  riapri la chat, anche dopo che Erevos è stato chiuso, e l’elenco della schermata principale la mostra nella riga
  della chat come **Bozza**.
- **Invia più tardi:** tieni premuto **Invia**, oppure, con il messaggio scritto, tocca **+** e poi **Invia più
  tardi**, e scegli un’ora (**Tra 1 ora**, **Stasera 20:00**, **Domani 09:00** o qualsiasi giorno e ora) e tocca
  **Invia più tardi**. Il messaggio aspetta su questo telefono, cifrato, tratteggiato dopo i messaggi della chat con
  la sua ora, e parte da questo telefono a quell’ora mentre Erevos è sbloccato, su Android anche in background;
  altrimenti appena viene sbloccato di nuovo. Solo testo. Toccalo per inviarlo subito o eliminarlo. Nelle chat
  nascoste parte solo mentre sono aperte, a meno che ricevano anche chiuse. Uno che un backup ripristinato ha
  riportato, la cui ora era prima del ripristino, non parte da solo: il telefono da cui viene il backup potrebbe
  averlo già inviato.
- **Invia di nuovo:** un tuo messaggio che mostra **Non inviato** ha **Invia di nuovo** ed **Elimina** nel suo menu.
- **Ricordamelo:** il menu di un messaggio ha **Ricordamelo**. Scegli un’ora: il messaggio, con il nome della sua
  chat, va in **Chat con me stesso** e te lo ricorda allora. Serve **Erevos** attivo in [Moduli](#modules).
- **Messaggi effimeri:** **Messaggi effimeri**, in **Opzioni della chat**, elimina da questo telefono i nuovi messaggi
  quel tempo dopo l’invio, e **Messaggio effimero**, sotto **+**, lo fa solo per il prossimo messaggio. L’altra parte
  li tiene: XMPP non ha modo di eliminarli lì. I messaggi già qui restano.
- **Mostrati offline:** in fondo a una chat con una persona, **Mostrati offline** ti mostra offline a lei, qualunque
  cosa il tuo account mostri agli altri, e non le dice nulla di ciò che leggi o scrivi, né che i suoi messaggi sono
  arrivati. Un gruppo che condividete ti mostra ancora. Vale solo per la connessione di questo telefono.
- **Verifica di persona:** sotto **Le loro chiavi**, **Verifica di persona** mostra un codice del tuo indirizzo e
  delle tue chiavi, come fa Conversations. Fotografa lì il loro: ogni loro dispositivo la cui chiave corrisponde viene
  segnato come verificato. Una chiave diversa non segna nulla e lo dice: qualcuno potrebbe stare in mezzo, o hanno
  cambiato app. Non si invia nulla.
- **Contatti bloccati:** la schermata XMPP elenca chi l’account blocca, con **Sblocca**.

## Chat con altre app Nostr {#nostr-chats}

In **Impostazioni** → **Server e reti** → **Chat Nostr**, uno spazio può avere una chiave Nostr tutta sua, per chattare a
tu per tu o in gruppo con persone che usano Damus, Amethyst, Primal, 0xchat o un’altra app Nostr che invia i messaggi
privati come chiede NIP-17. Non è [Tramite Nostr](#nostr), che porta le chat proprie di Erevos.

- **La chiave:** **Crea una chiave Nostr** ne crea una per questo spazio; **Oppure porta una chiave da un’altra app
  Nostr** prende il nsec di una chiave che hai già, e legge ciò che i suoi server tengono ancora. La chiave e le sue chat
  sono tenute cifrate in questo spazio, e sono nei backup: dopo un ripristino tornano com’erano. Le sue chat nascoste
  possono avere una chiave Nostr propria, vedi [Chat nascoste](#hidden). **Mostra la chiave segreta (nsec)** la mostra,
  per annotarla o portarla in un’altra app: chi ce l’ha legge queste chat e scrive al posto tuo.
- **La tua chiave Nostr:** dai il suo npub alle persone che devono scriverti, con **Copia** o **Mostra il codice QR**.
  **Il tuo nome**, se ne dai uno, è pubblico: le altre app Nostr lo mostrano al posto del tuo npub. Lì cambia solo il nome: una
  foto o delle parole che un’altra app della tua chiave ha messo nel tuo profilo restano.
- **Chat:** **Nuova chat** prende il suo npub (o nprofile), dal suo profilo nella sua app, o un nome come
  nome@example.org (NIP-05). **Mostra le persone che segui**, qui sotto, elenca le persone che la tua chiave Nostr
  segue (la sua lista pubblica dei seguiti, cercata anche su server che raccolgono tali liste e sui server dove scrive la
  tua chiave), con i loro nomi: tocca una persona per scriverle. Quando non trova nessuno, dice perché, di chi ha
  cercato la lista e come ha risposto ogni server. Non viene caricato nulla finché non lo tocchi, e nessuna foto del
  profilo. Le chat sono anche nella lista della home, ognuna segnata **Nostr**; il pulsante **Nostr** mostra solo loro, e lì **Aggiungi un contatto** apre questa schermata. **Dagli un nome qui** dà a una chat un nome che vedi
  solo tu.
- **Gruppi:** **Nuovo gruppo** ne crea uno con due o più delle persone con cui chatti, al massimo venti, con un nome se
  vuoi. I gruppi Nostr non hanno amministratori: un gruppo sono le persone che i suoi messaggi nominano, ogni messaggio
  va a ciascuna, cifrato per ciascuna, e nessuno può essere aggiunto o tolto in seguito; un gruppo con altre persone è
  un gruppo nuovo. **Dai un nome al gruppo** lo rinomina per tutti, con il tuo prossimo messaggio. Un messaggio che
  un’altra app manda a te e ad altri appare anch’esso come gruppo, ogni messaggio con chi l’ha scritto.
- **Foto e file:** **Foto** e **File**, sotto **+**, ne inviano uno fino a 20 MB. È cifrato su questo telefono con una
  chiave fatta solo per lui (AES-GCM, come chiede NIP-17) e messo su un server di file Blossom, che tiene solo ciò che
  non può leggere; la sua chiave va nel messaggio, cifrata come i messaggi, e il caricamento è firmato da una chiave
  fatta solo per esso, così il server non sa di chi è. Su Android i file passano tramite Tor come queste chat.
  **Server di file** dice dove vanno, al primo che ne accetta uno: blossom.primal.net, blossom.band e nostr.download,
  se non li cambi. Una foto o un file che arriva viene scaricato solo quando tocchi **Mostra foto** o **Salva**, e si
  apre solo se è quello che è stato inviato. Tocca una foto mostrata per vederla a tutto schermo, come nella chat di
  un contatto: due dita o un doppio tocco la ingrandiscono, ruota con il telefono, e **Salva** la tiene (vedi Foto e
  file, in [Chat tramite un server](#relay)).
- **Reazioni:** tieni premuto un messaggio per aprire il suo menu e reagire con 👍, ❤️, 😂, 😮, 😢 o 🙏, o con una delle
  altre dietro **+**; sotto compaiono le reazioni, l’ultima di ogni persona, come le mandano le altre app Nostr
  (NIP-25). Tocca una reazione sotto un messaggio per aggiungere la stessa, o tocca la tua per ritirarla; alle app degli
  altri viene chiesto di toglierla.
- **Risposte:** **Rispondi**, nel menu di un messaggio tenuto premuto, gli risponde. Il messaggio compare sopra il campo
  del messaggio, con una ✕ per lasciarlo, e poi sopra la tua risposta nella chat, dove un tocco porta a lui. Anche le
  altre app Nostr la mostrano come risposta (NIP-17 la segna come risposta). Anche una foto, un file o un messaggio
  vocale inviato mentre compare gli risponde. **Copia**, nello stesso menu, prende le parole di un messaggio.
- **Messaggi vocali:** tieni premuto il microfono sotto il campo del messaggio per registrare, e lascia per inviare;
  scorri a sinistra prima di lasciare per scartare la registrazione. Un minuto è il massimo, e una pressione di meno di
  un secondo non invia nulla. Va come un file: cifrato su questo telefono e messo su un server di file, con la sua
  durata nel messaggio; se un’altra app lo riproduce come messaggio vocale o come file audio lo decide quell’app. Uno
  che arriva con la sua durata si ascolta con **Riproduci**, e viene scaricato solo quando lo riproduci.
- **Fissa solo per me:** tiene un messaggio in cima alla chat, solo su questo telefono; nessun altro lo vede.
- **Seleziona:** sceglie più messaggi da copiare con **Copia**, da inoltrare con **Inoltra** a un’altra chat Nostr (foto
  e file vengono inviati di nuovo) o da eliminare con **Elimina**. Elimina li toglie da questo telefono e chiede alle
  app degli altri di eliminare anche i tuoi: le loro app possono farlo oppure no.
- **Questo telefono o tutti:** **Elimina** chiede prima: **Questo telefono** li elimina solo qui, e restano nascosti
  se arrivano di nuovo; **Per tutti** chiede anche alle app degli altri di eliminare i tuoi (NIP-09), cosa che possono
  fare o no.
- **Sticker:** **Sticker** invia i tuoi sticker fatti da foto (**Miei**) come foto, crittografate: le altre app Nostr li
  mostrano come foto. Ci sono anche le serie integrate: ogni sticker parte come la sua immagine, fatta sul tuo
  dispositivo.
- **Cifratura:** ogni messaggio è cifrato per l’altra persona e firmato da te, poi avvolto di nuovo da una chiave creata
  solo per quel messaggio, con l’ora spostata indietro fino a due giorni (NIP-17, con NIP-44 e NIP-59). I server vedono a
  chi è destinato, non chi l’ha scritto, quando né cosa dice. Una copia va ai tuoi server, così le tue altre app Nostr
  con questa chiave leggono anche loro. È codice proprio di Erevos, non verificato da terzi, controllato con l’esempio
  dello stesso NIP-17 e con nostr-tools.
- **Dove arrivano i tuoi messaggi:** i server a cui le altre app mandano i tuoi messaggi: relay.damus.io, nos.lol e
  relay.primal.net se non li cambi, al massimo tre. Erevos li fa sapere alle altre app (una lista kind 10050) quando
  cambiano e una volta alla settimana. Invia ai server che indica l’app dell’altra persona; un’app che non ne indica
  nessuno non può ancora ricevere un messaggio, ed Erevos lo dice. Una chiave portata da un’altra app legge dove
  quell’app ha detto che arrivano i tuoi messaggi (la sua lista kind 10050), a meno che tu non li abbia cambiati qui, e
  fa sapere di nuovo quella lista, così le due app ricevono gli stessi messaggi; legge quei server dal loro inizio, e
  recupera una volta ciò che i server indicati nelle liste precedenti della chiave conservano ancora.
- **Vecchi messaggi privati:** molte app mandano e tengono ancora i messaggi privati alla vecchia maniera (NIP-04, kind
  4); Damus e Primal li hanno mostrati per anni. Erevos li legge anche, passati e nuovi, e li mostra nelle stesse chat:
  sui server dove arrivano i tuoi messaggi e su altri quattro al massimo, quelli che legge l’altra app della tua chiave
  (la sua lista kind 10002, per una chiave portata da un’altra app) e relay.damus.io, nos.lol e relay.primal.net. Anche
  questi messaggi sono cifrati, ma i server vedono chi ha scritto a chi e quando. Erevos stesso manda solo alla maniera
  di NIP-17.
- **Post pubblici:** in una chat con una persona, **Post pubblici** mostra quello che pubblica per tutti (kind 1) e i
  post di altri che ha condiviso di nuovo, dal più recente, trenta alla volta, con **Post meno recenti** per averne
  altri. È in sola lettura: da qui non si può rispondere, reagire né pubblicare nulla. Viene cercato quando si apre, sui
  server usati per le ricerche e su quelli dove, secondo la sua lista di server (NIP-65), scrive, come dice la scelta Tor
  di questo spazio, e nulla viene conservato. Non vengono aperte immagini né link: appaiono come indirizzi, che si
  possono copiare. Un post con un avviso di contenuto mostra le sue parole dopo un tocco su **Mostra**. Un account che
  pubblica solo per tutti, come quello di un progetto, non manda messaggi privati: la sua chat resta vuota, e i suoi
  post sono qui.
- **Il feed pubblico:** nella schermata principale, il pulsante **Pubblico** mostra un solo feed con ciò che le persone
  che la tua chiave Nostr segue pubblicano per tutti, e ciò che hanno condiviso di nuovo, e con i messaggi delle stanze
  Matrix pubbliche in cui sei (stanze a cui può unirsi chiunque), dai più recenti, come in Amethyst: il volto di chi ha
  scritto, con una piccola **N** o **M**, il nome, quando, le parole, le foto dentro il post (una a tutta larghezza, da
  due a quattro in una griglia) e, per il primo link, una scheda con immagine, sito, titolo e una riga. Per Matrix, la
  riga sotto il nome dice la stanza e il suo server: toccala per aprire la stanza. Ne arrivano altri arrivando in fondo,
  o con **Post meno recenti**; tira la lista verso il basso per i più recenti (in un browser, **Cerca di nuovo**).
  Seguire le persone si fa ancora in un’altra app Nostr con la stessa chiave. La tua lista di seguiti, dove scrivono (le
  loro liste NIP-65) e i loro post si cercano solo finché il feed si vede, sui server delle ricerche, su quelli che
  raccolgono liste e su quelli su cui scrivono, come dice la scelta Tor dello spazio; i nomi solo per i post che si
  vedono. Non si conserva nulla.
  **Foto**, sopra il feed, è la scelta che conta per la privacy. Una foto o una scheda di link arriva dal server dove l’ha
  messa chi ha scritto il post, e quel server vede l’indirizzo da cui è stata presa, tramite Tor quello di un’uscita Tor,
  e che qualcuno l’ha aperta. **Sempre** le mostra subito, tramite Tor quando Tor è attivo in questo spazio; **Solo
  tramite Tor** le mostra solo quando Tor è attivo, altrimenti con un tocco; **Con un tocco** non ne prende nessuna prima
  che la tocchi. **Anteprime dei link** attiva o disattiva le schede. Non si prende nulla finché il feed non si vede, una
  foto è tenuta solo finché si vede il suo post, e nessuna è salvata; quella che non arriva mostra **Mostra la foto** per
  riprovare. Si prendono solo indirizzi su internet, mai uno di questo telefono o della tua rete di casa.
  Sotto un post Nostr: **Rispondi** scrive una risposta, **Condividi di nuovo** lo mostra ai tuoi follower (chiede
  prima), il cuore gli mette Mi piace, e la freccia condivide un link ad esso. I suoi tre puntini: **Copia il testo**, i
  **Post pubblici** di chi l’ha scritto, **Invia un messaggio**, e **Ritira** per un tuo post. Tocca un post per aprirlo
  con quanti hanno messo Mi piace e l’hanno condiviso di nuovo, e le sue risposte. **Nuovo post**, la penna, scrive un
  post pubblico, con fino a quattro foto. Le risposte, le condivisioni, i Mi piace e i post sono pubblici e firmati con
  la chiave Nostr dello spazio: chiunque può leggerli, e si vede che sono tuoi; una foto che aggiungi viene messa non
  cifrata sul server dei file dello spazio, come deve essere per un post pubblico. Sotto un messaggio Matrix:
  **Rispondi**, **Reagisci** (a scelta tra sei) e condividi (un link matrix.to), e nei suoi tre puntini **Copia il testo**
  e **Apri la stanza**. È sempre la chiave e l’account di questo spazio, mai quelli propri delle chat nascoste.
- **Sondaggi:** nel feed pubblico un sondaggio si vede con le sue risposte, per votare con **Vota** e, finché è aperto,
  con **Risultati**. **Nuovo post** e poi **Sondaggio** ne crea uno: fino a 10 risposte, una o più da scegliere, aperto
  per 1, 3 o 7 giorni. I voti sono pubblici: chiunque può vedere cosa hai scelto. Una tua reazione sotto un post si
  ritira toccandola di nuovo.
- **Emoji personalizzate:** nel feed pubblico, le emoji create da altre app si caricano come le foto dei post, come
  dicono sopra **Foto** e Tor. Nelle chat private compaiono come :nome: e non vengono mai caricate.
- **Segni:** un ✓ appena uno dei suoi server ha accettato il messaggio. NIP-17 non rimanda niente: né quando la sua app
  lo ha, né quando lo legge. Leggere una chat qui non lo dice a nessuno.
- **Non anonimo:** la tua chiave è la stessa per tutti quelli a cui scrivi, e chiunque abbia un npub può scrivergli. I
  server dove arrivano i tuoi messaggi vedono la tua chiave leggerli e, senza Tor, da dove. Solo la connessione che legge
  i tuoi server dice loro chi legge, quando un server lo chiede (NIP-42); l’invio e la ricerca di persone, mai.
- **Tramite Tor:** su Android, le chat Nostr seguono la scelta di questo spazio in **Impostazioni** → **Server e reti** →
  **Tor**: con **Messaggi** passano da Tor appena Tor è pronto, e direttamente mentre Tor parte o quando fallisce; con
  **Tutto**, solo da Tor; con **Niente**, direttamente. La schermata dice da dove passano ora. Nell’app web e su un
  computer passano direttamente.
- **Notifiche:** un messaggio che arriva mostra un avviso e conta nel numero sull’icona di Erevos, come nelle chat di
  Erevos stesso, finché questo spazio è aperto; su un computer, finché Erevos è in funzione. Su Android, **Notifiche**,
  in fondo a una chat, la silenzia o le dà un suono suo; una chat silenziata non conta. **Aspetto della chat**, accanto,
  dà alla chat un aspetto suo.
- **Opzioni della chat:** il pulsante a cursori accanto a dove scrivi, o **⋯** in alto, le apre tutte in un elenco
  ordinato, a portata per quanto lunga sia la chat: **Notifiche**, **Aspetto della chat**, il PIN, gli screenshot e i
  messaggi che scompaiono in **Questa chat**, poi ricerca, media, un giorno ed esportazione in **Trova**.
- **Non ancora:** file che un’altra app cifra in un altro modo (appaiono come un file che Erevos non apre).

**Perché:** tante persone sono su Nostr e ci resteranno. Così scrivi loro da Erevos, a parte e segnato, perché una
chiave Nostr è la stessa per tutti quelli a cui scrivi, mentre le chat proprie di Erevos nascondono chi parla con chi.

- **Cosa porta un messaggio:** come in una chat Matrix (vedi [Matrix](#matrix)), e **Posizione**, che invia dove sei
  come indirizzo geo: e link a una mappa che ogni app Nostr può mostrare; un luogo inviato così si vede come luogo. In
  un gruppo, scrivere @ mostra i suoi membri, nominati in modo che ogni app Nostr sappia chi si intende. Un messaggio
  che inoltri è segnato **Inoltrato** solo sul tuo telefono.
- **Bozze:** ciò che scrivi e non invii resta come bozza della chat, cifrata solo su questo telefono. Torna quando
  riapri la chat, anche dopo che Erevos è stato chiuso, e l’elenco della schermata principale la mostra nella riga
  della chat come **Bozza**.
- **Invia più tardi:** tieni premuto **Invia**, oppure, con il messaggio scritto, tocca **+** e poi **Invia più
  tardi**, e scegli un’ora (**Tra 1 ora**, **Stasera 20:00**, **Domani 09:00** o qualsiasi giorno e ora) e tocca
  **Invia più tardi**. Il messaggio aspetta su questo telefono, cifrato, tratteggiato dopo i messaggi della chat con
  la sua ora, e parte da questo telefono a quell’ora mentre Erevos è sbloccato, su Android anche in background;
  altrimenti appena viene sbloccato di nuovo. Solo testo. Toccalo per inviarlo subito o eliminarlo. Nelle chat
  nascoste parte solo mentre sono aperte, a meno che ricevano anche chiuse. Uno che un backup ripristinato ha
  riportato, la cui ora era prima del ripristino, non parte da solo: il telefono da cui viene il backup potrebbe
  averlo già inviato.
- **Ricordamelo:** il menu di un messaggio ha **Ricordamelo**. Scegli un’ora: il messaggio, con il nome della sua
  chat, va in **Chat con me stesso** e te lo ricorda allora. Serve **Erevos** attivo in [Moduli](#modules).
- **Messaggi effimeri:** **Messaggi effimeri**, in **Opzioni della chat**, elimina da questo telefono i nuovi
  messaggi, inviati o ricevuti, quel tempo dopo l’invio. I tuoi portano quel tempo (NIP-40), così la loro app e i
  server che lo rispettano li eliminano allora; gli altri li tengono. **Messaggio effimero**, sotto **+**, lo fa solo
  per il prossimo messaggio. Un messaggio che arriva con un suo tempo se ne va a quell’ora.
- **Bloccare:** **Blocca**, in fondo a una chat, scarta su questo telefono ciò che invia quella chiave, non letto; non
  torna se la sblocchi. Non viene avvisata: Nostr non può impedire a nessuno di scriverti. **Contatti bloccati**,
  nella schermata delle chat Nostr, li elenca, con **Sblocca**.
- **Verifica di persona:** in una chat con una persona, **Verifica di persona** mostra il codice della tua chiave.
  Fotografa il codice che mostra la loro app (nostr:npub…): la chat viene segnata come verificata quando è la chiave
  di questa chat. Non si invia nulla.

## SMS {#sms}

Su Android, Erevos può essere l’app per gli SMS del telefono: in **Impostazioni** → **Telefono e SMS** → **SMS** →
**Erevos come app per gli SMS**, tocca **Rendi Erevos l’app per gli SMS**. La schermata principale mostra allora SMS e
chat Erevos in un unico elenco.

> **Gli SMS e gli MMS non sono crittografati da Erevos.** Viaggiano come ogni SMS, e restano nell’archivio SMS di
> Android, dove qualsiasi app autorizzata a leggere gli SMS li vede e i backup di Android li contengono. Solo le chat
> Erevos sono crittografate end-to-end.

- **Gli SMS di prima:** niente da importare. Erevos mostra gli SMS e gli MMS già sul telefono, dall’archivio di Android
  stesso, dove restano per qualsiasi altra app per gli SMS. Li conserva Android, non sigillati da Erevos, come con ogni
  app per gli SMS.
- **Se Erevos non diventa l’app per gli SMS:** Android 15 e successivi possono impedirlo a un’app installata da un
  browser. In **Impostazioni** → **Telefono e SMS** → **SMS** → **Erevos come app per gli SMS**, tocca **Apri App
  predefinite** → **App per SMS** → Erevos. Se Android lo chiama un’impostazione con restrizioni, apri **Informazioni
  app** di Erevos, tocca **⋮** in alto a destra → **Consenti impostazioni con restrizioni**, e scegli di nuovo Erevos.
- **Quando arriva un SMS:** una notifica dice «New message», senza chi l’ha inviato né cosa dice. Se non arriva
  nessuna notifica, **Erevos come app per gli SMS** mostra **Consenti notifiche** finché Android le blocca.
- **Codici monouso:** un SMS che dice di contenere un codice (di una banca, di un accesso), in una qualsiasi delle
  lingue dell’app, riceve **Copia codice** sotto di sé nella chat, e anche nella sua notifica, senza che lì si veda il
  codice; su Android 12 e successivi il pulsante della notifica chiede prima di sbloccare il telefono. Vengono copiate
  solo le sue 4–8 cifre, mai un numero di telefono, un importo, una data o un’ora, e Android non ne mostra
  un’anteprima. Qualsiasi app che legge gli appunti può leggerle, quindi incolla presto il codice.
- **Rispondere dalla notifica:** **Impostazioni** → **Telefono e SMS** → **SMS** → **Cosa dice un SMS, nella sua
  notifica**, disattivato all’inizio, mostra nella notifica di un SMS chi ha scritto e cosa finché questo spazio è
  aperto, con **Rispondi**, che invia un SMS semplice dalla SIM su cui è arrivato, e **Segna come letto**. Chi vede
  lo schermo li vede; bloccato, o con un altro spazio aperto, la notifica dice di nuovo solo «Nuovo messaggio», e
  una con codice monouso sempre.
- **Se non appare nessun SMS:** Android 15 e successivi negano il permesso per gli SMS a un’app installata da un
  browser. In **Impostazioni** → **Telefono e SMS** → **SMS** → **Erevos come app per gli SMS**, tocca **Consenti
  SMS**. Se Android lo chiama un’impostazione con restrizioni, apri **Informazioni app** di Erevos, tocca **⋮** in
  alto a destra → **Consenti impostazioni con restrizioni**, e consenti gli SMS in **Autorizzazioni**. Le chat inviate
  come RCS («chat» in Google Messaggi) restano in quell’app e non appaiono.
  **Erevos come app per gli SMS** dice quante conversazioni SMS legge Erevos, o perché non ha potuto leggerle.
- **Scrivere a qualcuno con {=Erevos}:** passa da Erevos, crittografato end-to-end, appena il suo numero è collegato al
  suo contatto. Collegalo a mano nella conversazione SMS, o lascia che lo trovi un invito nascosto. Da allora la sua
  conversazione SMS apre la sua chat.
- **I suoi SMS nella chat:** gli SMS e gli MMS con il suo numero, quelli di prima e quelli che arrivano, appaiono tra i
  messaggi della chat in ordine di tempo, ognuno bordato e segnato **SMS (non crittografato)**, con il suo ✓ e le sue
  foto. Tienine premuto uno per copiarlo, inoltrarlo o eliminarlo, come nella conversazione SMS. Restano negli SMS del
  telefono, mai nella cronologia sigillata della chat; appare solo la conversazione con quell’unico numero, non un MMS
  di gruppo, e solo mentre Erevos è l’app per gli SMS o può leggere gli SMS, mai nelle chat nascoste. Appaiono prima
  gli ultimi: **Mostra gli SMS precedenti**, sopra di loro, ne porta altri, e anche la ricerca della chat li trova.
  Aprire la chat li segna tutti come letti, anche quelli precedenti, così nella schermata principale non ne resta
  nessuno contato. Un numero sulla sua scheda contatto fa lo stesso, senza collegarlo.
- **Un SMS normale a lui:** quando non c’è internet, per esempio. **SMS normale** nei **Dettagli** della chat apre la
  sua conversazione SMS per scriverlo lì, e **+** → **Invia come SMS**, o **Come SMS** quando tieni premuta la freccia
  di invio, invia come SMS quello che hai scritto, dopo averlo chiesto. Nella chat appare come SMS. L’operatore
  telefonico può leggerlo. Un SMS non può scomparire né rispondere a un messaggio: con il cronometro attivo, o con un
  messaggio a cui stai rispondendo, Erevos lo dice quando chiede.
- **Inviti nascosti:** con il primo SMS a un numero che non è un contatto, Erevos invia anche un breve invito
  nascosto. Non ne va nessuno al numero di un contatto Erevos, collegato o sulla sua scheda contatto. Un telefono
  senza {=Erevos} non mostra nulla; un telefono con {=Erevos} risponde tramite il server e i due diventano contatti. Risponde
  da solo soltanto a un numero che conosce, tra i tuoi contatti o uno a cui hai scritto via SMS; per ogni altro chiede
  prima, **Un invito via SMS**, perché il mittente di un SMS può essere inventato. Ogni numero viene interpellato al
  massimo una volta al mese, e **Disattiva gli inviti**, in **Impostazioni** → **Telefono e SMS** → **SMS** → **Scopri
  Erevos dietro un numero**, li ferma.

**Perché:** così due telefoni con {=Erevos} si trovano solo da un numero di telefono, senza un server che conosca i
numeri. L’invito è un SMS di dati, che le app di messaggistica non mostrano, quindi un telefono senza {=Erevos} non mostra
nulla.

- **Tutti gli altri:** un SMS normale, segnato SMS. L’operatore telefonico può leggerlo, come legge ogni SMS.
- **✓ e ✓✓✓:** un tuo SMS mostra ✓ appena è partito, e ✓✓✓ appena il rapporto di consegna della rete dice che ha
  raggiunto il suo telefono, oppure «non consegnato». Alcuni operatori telefonici non inviano rapporti di consegna;
  allora resta ✓. Un SMS non può dire se è stato letto.
- **Foto, messaggi vocali e schede contatto (MMS):** **+** → **Foto** aggiunge una foto, rimpicciolita per stare in un
  MMS (circa 280 KB), senza nulla dentro oltre all’immagine. Tieni premuto il microfono, senza niente digitato, per
  registrare un messaggio vocale fino a un minuto, inviato come MMS in AMR, il formato che le app di messaggi dei
  telefoni riproducono. **+** → **Scheda contatto** invia un contatto tra quelli del telefono come vCard, senza le tue
  note su di esso né i suoi gruppi, e con la sua immagine solo se ci sta ancora. **+** → **Sticker** invia uno degli
  sticker integrati come la sua immagine, da solo in un MMS. Le foto, i messaggi vocali e le schede contatto che
  arrivano si vedono nella conversazione, da riprodurre o salvare (**Salva** apre un nuovo contatto con i dati della
  scheda). Un MMS è in chiaro come un SMS: l’operatore può vederlo.
- **Video (MMS):** **+** → **Registra un video** chiede all’app fotocamera del telefono un video in qualità MMS,
  fino a 30 secondi di immagine piccola, che la maggior parte delle fotocamere rispetta; **Video dal telefono** ne
  prende uno solo se è già abbastanza piccolo, circa 280 KB, perché Erevos non rimpicciolisce i video. Un video
  ricevuto mostra ▶ nella conversazione, e un tocco lo riproduce nell’app video del telefono.
- **MMS all’estero:** un MMS aspetta presso l’operatore finché il telefono non lo scarica con i dati mobili, che
  all’estero possono costare. **Impostazioni** → **Telefono e SMS** → **SMS** → **MMS** li scarica subito ma, se non
  lo attivi, non in roaming: allora uno appare nella sua conversazione come **MMS** con la sua dimensione e
  **Scarica (può costare)**, e anche sotto **MMS**, per un numero senza ancora una conversazione. Disattivato del
  tutto, ogni MMS aspetta un tocco.
- **Dove sei:** **+** → **Posizione** invia dove sei come SMS con un indirizzo geo: e un link OpenStreetMap, che ogni
  telefono apre. Un indirizzo geo:, o un link di OpenStreetMap, Google Maps, Apple Maps o Waze, in un SMS che arriva si
  vede come un luogo, da aprire nell’app delle mappe; un link breve resta un link, perché andrebbe scaricato per
  conoscere il luogo.
- **Reazioni da un iPhone o da Google Messages:** quando qualcuno senza {=Erevos} reagisce a un tuo SMS, il suo
  telefono la invia come parole, Liked “Ci vediamo alle 8” o Reacted 😂 to “Ci vediamo alle 8”: la conversazione la
  mostra come 👍 o 😂 sotto il messaggio nominato, l’ultimo con quelle parole, e non come un messaggio a parte; una
  ritirata (Removed a like from …) scompare. Per ora si leggono solo quelle scritte in inglese; una il cui messaggio
  non si trova resta com’è arrivata.
- **Fissati per te:** tieni premuto un messaggio e scegli **Fissa solo per me** per fissarlo sopra la conversazione. Gli
  SMS non hanno messaggi fissati: resta solo su questo telefono, crittografato con i dati SMS dello spazio, e l’altra
  persona non lo sa mai.
- **Più messaggi:** tieni premuto un messaggio e scegli **Seleziona**, poi tocca gli altri: **Copia** li mette in un
  solo testo, **Inoltra** li invia come uno nella bozza di un’altra conversazione, ed **Elimina** li elimina dal
  telefono, con **Annulla** per qualche secondo.
- **Nuovo SMS:** nella parte **SMS** dell’elenco delle chat, il pulsante in basso è **Nuovo SMS** e apre solo
  quello, anche con le chat di Erevos attive.
- **Scegliere il destinatario:** sotto **Nuovo SMS**, tocca **Contatti** per scegliere tra i tuoi contatti, con una
  ricerca, oppure scrivi e basta: i contatti il cui nome o numero corrisponde a quello che scrivi compaiono sotto il
  campo, e un tocco lo compila. Un contatto con più numeri mostra una riga per ciascuno. Per un gruppo, ogni contatto
  scelto si aggiunge ai numeri già presenti. Sono i contatti del telefono e, con Erevos sbloccato, quelli tenuti solo in
  Erevos e i tuoi contatti Erevos con un numero, mai i nomi delle chat nascoste. Con solo gli SMS aperti compaiono solo
  i contatti del telefono. Android chiede prima se Erevos può leggerli.
- **MMS di gruppo:** in **Impostazioni** → **Telefono e SMS** → **SMS** → **Nuovo SMS**, scrivi più numeri separati da
  virgole e tocca **Scrivi**. Ogni messaggio va a tutti come un unico MMS, anche il solo testo, e le loro risposte
  arrivano nella stessa conversazione, ognuna con chi l’ha scritta. Tutti vedono il numero di tutti, e l’operatore
  telefonico vede tutto.
- **Due SIM:** la SIM con cui inviare appare sopra il campo del messaggio; tocca **Scegli la SIM** una volta per
  lasciare che Erevos le veda. La tua scelta viene conservata per quel numero; fino ad allora, Erevos risponde con la
  SIM su cui è arrivato l’ultimo messaggio. Ogni messaggio mostra la sua SIM.
- **SMS più tardi:** tieni premuto il pulsante rotondo **Invia** dopo il campo, oppure, con l’SMS scritto, tocca **+**
  e poi **Invia più tardi**, e scegli un’ora, come in una chat. L’SMS appare alla fine della conversazione segnato
  **Programmato**; toccalo per annullarlo. Parte a quell’ora, anche con Erevos chiuso e bloccato; se allora il
  telefono è spento, appena è di nuovo acceso e sbloccato. Fino ad allora non è negli SMS del telefono, dove altre app
  lo vedrebbero, e l’operatore telefonico non lo ha. Aspetta bloccato con una chiave del telefono stesso (Android
  Keystore), non con la password del tuo spazio, perché Android deve inviarlo mentre Erevos è bloccato: la protezione
  che ogni SMS ha una volta inviato, perché gli SMS inviati restano negli SMS del telefono. Solo testo, a un numero.
- **Link:** un indirizzo web in un SMS è sottolineato, e si apre come in una chat, dopo che l’hai visto intero.
- **Nomi dai tuoi contatti:** all’inizio disattivato, quindi i numeri degli SMS appaiono come numeri. **Nomi**, sopra
  l’elenco nella parte **SMS**, li sblocca (come fa **Mostra i nomi dai miei contatti** in **Impostazioni** → **Telefono e SMS** → **SMS**
  → **Nomi dai tuoi contatti**): i nomi che i contatti del tuo telefono danno ai numeri degli SMS, e le immagini che
  hanno per loro, oppure quelli dei tuoi contatti salvati solo in Erevos, nell’elenco e nella conversazione. Tocca di
  nuovo **Nomi** per vedere solo i numeri. Erevos li legge solo per mostrarli, e non ne conserva una copia.
- **Mittenti con un nome:** un SMS da un nome invece che da un numero, come quello di una banca, si apre per leggerlo,
  ma non si può rispondere.
- **Ricordamelo:** tieni premuto un messaggio per **Ricordamelo**: va in **Chat con me stesso** con il nome della
  conversazione, e te lo ricorda all’ora che scegli.
- **Messaggi effimeri:** con Erevos come app SMS, **Messaggi effimeri**, nelle **Opzioni della chat** di una
  conversazione, elimina da questo telefono i suoi nuovi SMS quel tempo dopo l’invio, o appena Erevos torna attivo.
  L’altro telefono li tiene: un SMS non può essere eliminato lì. I messaggi già qui restano.

### SMS crittografati quando nient’altro funziona

Quando server, Nostr, i telefoni vicini e LoRa falliscono tutti, un testo a un contatto {=Erevos} con numero collegato può
andare via SMS, crittografato end-to-end come ogni messaggio {=Erevos}. È disattivato finché non lo attivi: per tutti
questi contatti in **Impostazioni** → **Telefono e SMS** → **SMS** → **SMS quando nient’altro funziona** (**Attiva per
tutti i contatti**), o per uno solo nei **Dettagli** della sua chat → **SMS quando nient’altro funziona**.

- **Quanto costa:** ogni SMS costa quanto dice il tuo piano. Un testo breve richiede 3 SMS, uno più lungo fino a 10;
  all’estero un SMS può costare molto di più.
- **Cosa vede l’operatore:** quale numero ha scritto a quale, quando e quanti SMS, come per ogni SMS; mai cosa è stato
  scritto, che va come lo stesso messaggio crittografato che avrebbe portato il server.
- **Cosa va:** solo testi ed eliminazioni. Non foto, file, messaggi vocali, chiamate, reazioni né i segni che un
  messaggio è arrivato o è stato letto, né testi oltre circa 800 lettere latine (400 greche), né il primo messaggio a un
  nuovo contatto, che porta le chiavi. Quelli aspettano, segnati **In attesa**, come in
  [Come Erevos sceglie la strada](#paths). Le chat nascoste non vanno mai via SMS.
- **Entrambi i telefoni** hanno bisogno di {=Erevos} come app per gli SMS, e del numero del contatto collegato alla sua
  chat. Gli SMS sono SMS dati nascosti per Erevos, che nessuna app per gli SMS mostra, e niente di loro resta negli SMS
  del telefono.
- **Da dove è passato:** tieni premuto il messaggio: il suo menu dice **Inviato via SMS** o **Arrivato via SMS**. **✓✓**
  arriva appena server o Nostr sono di nuovo raggiungibili: nessun SMS torna indietro da solo.
- **Il tuo numero per i tuoi contatti Erevos:** in **Impostazioni** → **Telefono e SMS** → **SMS** → **SMS quando
  nient’altro funziona**, scrivi il tuo numero con il prefisso del paese (come +39 312 345 6789) e tocca **Dai il mio
  numero ai miei contatti Erevos**. Solo con quel tuo sì, Erevos dà il tuo numero, cifrato, a ognuno dei tuoi contatti
  Erevos, e a quelli che aggiungi o accetti più avanti, e dice se Erevos è la tua app SMS. Mai a una richiesta di
  messaggi, né dalle chat nascoste. Ognuno lo vede nella vostra chat, in una riga con **Collega** e **No**: solo il
  suo tocco lo collega, perché un numero collegato porta i suoi SMS in quella chat ed è lì che va l’SMS quando
  nient’altro funziona, al costo del suo piano. **Smetti di dare il mio numero** fa sì che i loro telefoni lo
  scolleghino, ma chi l’ha visto può averlo tenuto. Ognuno di loro dà il suo solo con il proprio sì.

**Perché:** gli SMS raggiungono un telefono senza alcun internet, ovunque ci sia una rete mobile. Ma costano e dicono
all’operatore chi parla con chi, cosa che altrimenti Erevos nasconde; per questo l’SMS è l’ultima strada, e solo quando
la scegli tu.

> Attivalo solo per chi devi raggiungere così. L’operatore, e chiunque possa vedere i suoi registri, capisce da questi
> SMS che i vostri due numeri si parlano, e quando.

### Tenere in ordine gli SMS

- **Tieni premuto:** nell’elenco, tieni premuta una conversazione SMS per quello che puoi fare: **Fissa in alto**,
  **Archivia**, **Segna come spam**, **Blocca** ed **Elimina**, e **Aggiungi ai contatti** per un numero che non è tra
  i tuoi contatti. In una conversazione, **⋮** in alto mostra le stesse cose, e per primi **Cerca in questa chat**,
  **Media, link e file**, **Vai a un giorno** ed **Esporta chat** (vedi [Per iniziare](#start)), e un numero del
  genere ha **Aggiungi ai contatti** anche sotto il suo nome: un nuovo contatto con dentro quel numero.
- **Fissate:** fino a 10 conversazioni SMS restano in cima all’elenco, con una puntina. **Non fissare più** ne
  rimanda una al suo posto.
- **Conversazioni archiviate:** fuori dall’elenco, sotto **Archiviate** in cima alla schermata principale. Una torna
  da sola nell’elenco quando arriva un nuovo SMS da quel numero, o con **Annulla archiviazione**.
- **Nomi degli MMS di gruppo:** tieni premuto un MMS di gruppo e scegli **Dalle un nome qui** per dargli un nome tuo,
  solo su questo telefono.
- **Il proprio di una conversazione:** nelle sue **Opzioni della chat**, una conversazione ha **Aspetto della chat**,
  come una chat, e, con un solo numero, **Notifiche**: silenziala per un po’ o sempre, o dalle un suono suo, o
  nessuno. Valgono mentre lo spazio è aperto; chiuso, ogni SMS avvisa come dicono le impostazioni.
- **Opzioni della chat:** il pulsante a cursori accanto a dove scrivi, o **⋯** in alto, le apre tutte in un elenco
  ordinato, a portata per quanto lunga sia la chat: **Notifiche**, **Aspetto della chat**, il PIN, gli screenshot e i
  messaggi che scompaiono in **Questa chat**, poi ricerca, media, un giorno ed esportazione in **Trova**.
- **Cestino:** una conversazione eliminata aspetta nel **Cestino** 30 giorni, poi Erevos la elimina dagli SMS del
  telefono. Fino ad allora **Recupera** la rimette nell’elenco; **Elimina ora** e **Svuota il cestino** eliminano
  subito, per sempre. Un SMS che arriva dopo che è finita nel Cestino la fa riapparire nell’elenco. Solo l’app per gli
  SMS può eliminare gli SMS.
- **Spam:** un filtro che funziona solo sul telefono, con delle regole, e non invia nulla da nessuna parte. Un SMS da
  un numero che non è un contatto e a cui non hai mai risposto va in **Spam** quando ha un link con parole che cercano
  di ingannare, come un pacco in giacenza o un premio, o una delle parole che aggiungi in **Impostazioni** →
  **Telefono e SMS** → **SMS** → **Filtro antispam**. **Segna come spam** e **Non è spam** decidono per sempre per un
  numero. Un SMS che le parole proprie del filtro colgono (un link con parole che cercano di ingannare, da un numero di telefono che non è in nessun contatto del telefono e a cui non hai mai risposto) arriva senza notifica e senza suono, perché il telefono conosce anche quelle parole; ogni altro spam, per le tue parole, le tue regole o dall’estero, mostra ancora «New message», perché quella notifica arriva prima che Erevos venga aperto e il resto del filtro resta cifrato nello spazio. Un numero che hai segnato come **Non è spam** o che lasci passare arriva anch’esso in silenzio quando manda parole così, a meno che non sia nei contatti del telefono. Con il **Filtro antispam** spento, ogni SMS ha la sua notifica: il telefono tiene solo se il filtro è acceso, come dice l’ultimo spazio aperto.
  Ogni conversazione in **Spam**, nella cartella e in cima alla conversazione, dice perché è lì: il numero è
  bloccato, l’hai segnato tu, una tua regola nomina il mittente, un numero dall’estero, una tua parola, o un link e
  quali parole.
- **Lettere che si somigliano:** un SMS truffa che cambia una lettera con una di un altro alfabeto che sembra uguale, come una а cirillica in una parola latina, o nasconde in una parola un segno che non si vede, non supera il filtro: legge le parole come appaiono. Chi invia non si confronta mai così, perché un mittente che somiglia a uno consentito non è quel mittente.
- **Regole su chi invia:** in **Filtro antispam**, **Mittenti** accetta il nome di un mittente, come quelli che usano
  negozi e banche (lettere, senza accenti né maiuscole), o un numero, dove \`*\` sta per qualsiasi cosa: \`+4470*\` è
  ogni numero che inizia così, \`1234*\` ogni numero breve che inizia così, e con il prefisso del tuo paese noto,
  \`69*\` è anche ogni numero \`+3069...\`. **In «Spam»** manda lì i loro; **Lascia passare** tiene le regole del
  filtro lontane da loro, come per la tua banca o la tua famiglia, anche se un numero che hai segnato come spam, o
  bloccato, va comunque lì. **Manda in «Spam» i numeri dall’estero** manda lì ogni numero scritto con un prefisso
  diverso da **Il prefisso del tuo paese**, che Erevos prende dai numeri a cui rispondi e che puoi cambiare. Un numero
  scritto senza prefisso è di qui. Tocca una regola per rimuoverla.
- **Blocca:** **Blocca** nel menu di una conversazione, o **Impostazioni** → **Telefono e SMS** → **SMS** → **Numeri
  bloccati**, mette un numero nell’elenco dei numeri bloccati di Android stesso: Android rifiuta i suoi SMS, MMS e
  chiamate, e ogni spazio e l’app Telefono vedono lo stesso elenco. Solo l’app per gli SMS o l’app Telefono possono
  vederlo e cambiarlo.
- **Bozze:** quello che scrivi e non invii resta con quella conversazione, e l’elenco lo mostra come **Bozza**. Anche
  un SMS che non è potuto partire resta lì come bozza.
- **Testi rapidi:** tieni premuto il **+** accanto al campo, o scegli **Testi rapidi** da lì, per parole brevi che
  scrivi spesso (Sto arrivando, Ti chiamo dopo): un tocco ne mette uno nel campo, da inviare così o con altro.
  **Aggiungi** ne tiene uno tuo, e tenerne premuto uno lo toglie; da allora la lista è tua, tenuta cifrata con gli
  SMS dello spazio, ogni spazio la sua.
- **Annullare l’invio di un SMS:** un SMS che invii prima aspetta 5 secondi alla fine della conversazione: toccalo in
  quel momento per riportarlo nel campo del messaggio. **Impostazioni** → **Telefono e SMS** → **SMS** → **Annullare
  l’invio di un SMS** imposta **Disattivato**, 5 o 10 secondi. Quando lasci Erevos, parte subito.
- **Quanto costa inviare:** un SMS più lungo mostra sopra il campo una riga con quanti caratteri ha e in quanti SMS
  parte: 160 caratteri in un SMS, o 153 in ogni parte di uno più lungo, ma 70, o 67, appena ha una minuscola greca,
  un accento o un emoji. **Impostazioni** → **Telefono e SMS** → **SMS** → **Senza accenti (più economico)** invia
  un SMS semplice senza accenti e il greco in maiuscolo, come lo scrivevano i vecchi telefoni (ΚΑΛΗΜΕΡΑ), e contiene
  di nuovo 160; non uno con un emoji, né un MMS.
- **Invia di nuovo:** uno dei tuoi che non è partito, o non è stato consegnato, lo dice: toccalo per inviarlo di nuovo.
  Tieni premuto qualsiasi messaggio per **Inoltra**, **Invia di nuovo** ed **Elimina**, con le sue parole da
  selezionare e copiare; un messaggio eliminato ha anche **Annulla**.
- **Inoltra:** tieni premuto un messaggio → **Inoltra**, poi scrivi un numero e tocca **Scrivi**, o scegli un contatto
  sotto **In una chat Erevos**. Si apre in quella conversazione, da leggere e inviare lì. A un numero va anche la sua
  immagine, come MMS; in una chat solo le sue parole.
- **Ogni spazio ha i suoi:** messaggi fissati, conversazioni archiviate, il Cestino, i segni di spam e le bozze
  appartengono allo spazio, sigillati con la sua password. Gli SMS stessi restano negli SMS del telefono: un altro
  spazio li vede così come sono, e uno nel Cestino qui appare lì finché non viene eliminato dal telefono.

### Sui tuoi dispositivi collegati

Gli SMS del telefono possono apparire anche sui [dispositivi collegati](#devices) di questo spazio: un computer, un
browser, un tablet. Lì li leggi e rispondi, e il telefono invia la risposta come SMS. È disattivato finché non lo
attivi, sul telefono: **Impostazioni** → **Telefono e SMS** → **SMS** → **Anche sui miei dispositivi collegati** →
**Invia i miei SMS anche ai miei dispositivi**.

- **Cosa va:** le ultime 50 conversazioni dell’elenco e di **Archiviate**, ciascuna con i suoi ultimi 50 messaggi, con
  crittografia end-to-end come tutto ciò che i dispositivi condividono. Quelli più vecchi, quelli nel **Cestino** e in
  **Spam**, e le foto restano sul telefono: un messaggio con una foto dice **📷 Una foto, sul telefono**. I nomi vanno
  solo finché il telefono li mostra (**Nomi dai tuoi contatti**).
- **Rispondere:** quello che scrivi su un dispositivo appare come in invio finché il telefono non l’ha inviato, con la
  SIM che usa per quel numero, e poi è tra quelli del telefono. Uno che il telefono non ha potuto inviare lo dice:
  toccalo per inviarlo di nuovo. Il telefono invia ciascuno una sola volta, e al massimo 60 all’ora dai dispositivi,
  così un dispositivo perso non può mandare una valanga di SMS; uno che ha aspettato più di un giorno non parte.
- **Letto:** una conversazione letta su un dispositivo è segnata come letta anche sul telefono.
- **Avvisi:** un nuovo SMS dà un avviso anche sul dispositivo, come dicono le sue impostazioni delle notifiche.
- **Tramite il telefono:** gli SMS vanno e vengono solo mentre questo spazio è aperto sul telefono, come tutto ciò che
  passa dal telefono. Su un dispositivo le schermate sono quelle del telefono, senza ciò che fa solo il telefono:
  eliminare, bloccare, inviare più tardi, foto e inviti.
- **Ogni spazio ha il suo:** l’interruttore appartiene allo spazio. Un posto di chat nascoste non invia mai gli SMS ai
  dispositivi.
- **Disattivare:** **Ferma gli SMS sui miei dispositivi**, sul telefono, li toglie da ogni dispositivo.

**Perché:** solo il telefono ha una SIM, quindi solo il telefono invia e riceve gli SMS. I dispositivi li vedono
tramite il telefono, con crittografia end-to-end come il resto, e l’operatore telefonico non vede nulla di più di prima.

## Telefono {#phone}

**Come appare:** **Chiamate** ha il titolo nei colori dell’edizione, **Recenti**, **Tastierino** e **Preferiti**
affiancati in un vetro, due riquadri sopra le chiamate (**Perse oggi**: un tocco mostra solo le perse; i volti dei
tuoi preferiti: un tocco chiama) e le chiamate di ogni giorno in un vetro. L’ingranaggio in alto apre le
**Impostazioni** del telefono; **Contatti** è nella barra in basso. In **Contatti**, i contatti di ogni lettera sono
un vetro sotto la lettera, le lettere sul lato ti portano a loro e i tuoi preferiti appaiono in alto come volti.

Su Android, Erevos può essere l’app Telefono del telefono: in **Telefono** nel menu, tocca **Impostazioni** → **Rendi
Erevos l’app Telefono**. Ogni chiamata appare allora sulla schermata di chiamata di Erevos, e i link tel: e il
pulsante di chiamata del telefono aprono il tastierino di Erevos. **Telefono** si apre anche dalla cornetta in cima
alla schermata principale, e ha una sua icona tra le app del telefono, **Telefono**, verde con una cornetta sul
simbolo di Erevos, che apre il tastierino. Ognuno di questi, come un link tel:,
lo apre appena Erevos è sbloccato: con una password, dopo che l’hai inserita, a meno che il Telefono non si apra senza
(vedi La password di Erevos, più sotto). Fino ad allora una scheda in alto dice **Erevos non è l’app Telefono**; su un
telefono piccolo mostra solo quel titolo, e toccarlo apre le **Impostazioni** del Telefono.

- **Chiamate di emergenza:** un numero di emergenza (112, o quello del tuo paese) si chiama subito, senza chiedere
  la SIM: la sceglie Android. Con Erevos bloccato e il Telefono dietro la password, **Chiamata di emergenza** nella
  schermata della password apre il tastierino di emergenza di Android, senza password.
- **Cerca nei contatti:** in cima al Telefono, scrivi un nome, un numero o una parte di uno dei due: i contatti con un
  numero appaiono al posto delle schede, ogni numero su una riga a sé. Toccane uno per chiamarlo, o tienilo premuto per
  metterlo sul tastierino. Cerca nei contatti del telefono e, con Erevos sbloccato, in quelli salvati solo in Erevos e
  nei tuoi contatti Erevos con un numero; mai nelle chat nascoste.
- **Contatti mentre componi:** mentre digiti sul **Tastierino**, i contatti che trova compaiono in un elenco sopra il
  numero: uno il cui numero contiene le cifre digitate, o il cui nome inizia con esse sulle lettere dei tasti, come 2 per
  ABC (e ΑΒΓ). Ogni tasto mostra le sue lettere nella lingua dell’app. Tocca un contatto per chiamarlo, o tienilo premuto
  per mettere il suo numero sul tastierino. Su uno schermo piccolo, dove sopra il numero non c’è spazio, il primo compare
  sopra i tasti e **altri**, accanto, elenca gli altri.
- **La schermata di chiamata:** chi chiama, o chi chiami, con il nome e la foto che gli danno i contatti del tuo
  telefono; mentre Erevos è sbloccato, un numero collegato a uno dei tuoi contatti Erevos mostra il nome che gli hai
  dato, e così il numero di un contatto salvato solo in Erevos; quello di un contatto delle chat nascoste aperte, solo
  mentre sono aperte. Appare sulla
  schermata di blocco e non richiede password, perché a una chiamata si deve poter rispondere con Erevos bloccato. Una
  chiamata in arrivo mostra **Answer**, **Decline** e **Message**, e Android squilla con la suoneria propria del
  contatto; i tasti del volume la silenziano. Durante una chiamata: **Mute**, **Keypad** per i toni che chiede un menu,
  **Speaker**, **Hold**, **Add call** ed **End**. Quando lo avvicini all’orecchio lo schermo si spegne. Somiglia a
  Erevos: dietro la Seta nel tuo colore d’accento, la foto con onde che partono da lei, e i pulsanti su un pannello di
  vetro in basso, con un **End** largo; chiara o scura come Erevos. Con gli **Effetti di movimento** spenti, nulla si
  muove. Le chiamate di Erevos stesso con una persona appaiono uguali.
- **Dove va il suono:** con un dispositivo Bluetooth o delle cuffie, il pulsante accanto a **Keypad** dice dove va il
  suono, e un tocco ti lascia scegliere: il telefono, l’altoparlante, le cuffie o il dispositivo Bluetooth.
- **Una seconda chiamata:** una che arriva durante una chiamata mostra **Hold and answer**, **End and answer** e
  **Decline**. Con una chiamata in attesa, la riga sotto il nome lo dice: toccala, o tocca **Swap**, per parlare con
  l’altra. **Merge** mette le due in un’unica chiamata, quando il tuo operatore telefonico lo permette.
- **Una conferenza:** unite le chiamate, la schermata di chiamata elenca le persone presenti al posto della foto.
  Accanto a ognuna, **Separa** ti fa parlare solo con lei mentre le altre restano in attesa, e **Chiudi** toglie
  solo lei; ciascuno compare solo dove il tuo operatore lo permette.
- **Videochiamate tramite il tuo operatore:** dove SIM e rete le supportano (ViLTE, in 4G o 5G), una videochiamata
  in arrivo mostra **Rispondi con video** e **Solo audio**; durante la chiamata, l’altra parte appare a tutto
  schermo e la tua fotocamera in un angolo, con **Spegni fotocamera** e **Cambia fotocamera**. Una chiamata senza
  video mostra **Video** quando entrambe le parti possono, e quando l’altra lo chiede, Erevos ti chiede: **Attiva
  video** o **Resta solo audio**. Per iniziarne una, digita il numero e tocca **⋯** → **Videochiamata**. Android
  chiede una volta la fotocamera. Come ogni chiamata telefonica, la trasporta l’operatore e può vederla; niente di
  tutto questo compare dove la rete non ha videochiamate.
- **Rifiutare con un messaggio:** **Message**, su una chiamata che squilla, la rifiuta con una risposta rapida, o una
  che scrivi, che il tuo telefono invia a chi chiama come SMS; appare tra i tuoi SMS. In **Telefono** →
  **Impostazioni**, **Risposte rapide** le cambia: **Aggiungi una risposta**, **Rimuovi**, **Salva**, e **Usa le
  risposte predefinite**. Sono conservate sul telefono, non sigillate, perché la schermata di chiamata le mostra con
  Erevos bloccato.
- **Registrare una chiamata:** disattivato finché non lo attivi in **Telefono** → **Impostazioni** → **Registrazione
  delle chiamate**. Servono Android 12 o successivo e **Shizuku**, un'app gratuita e open source, perché Android non
  dà l'audio di una chiamata a nessuna app. Il pulsante lì apre la sua pagina: scarica il .apk più recente,
  installalo, aprilo e segui i suoi passi (debug wireless), poi tocca **Consenti** in Erevos. Shizuku si ferma a
  ogni riavvio del telefono: aprilo e avvialo di nuovo, o lascialo avviare da solo nelle sue impostazioni. In una
  chiamata, **Registra** chiede prima se l'altra persona è d'accordo: chiediglielo, come vuole la legge in Grecia e
  in molti altri paesi. Poi una voce dice sulla linea che la chiamata viene registrata; se il telefono non la
  accetta, lo schermo ti dice di dirlo tu. Una riga rossa mostra da quanto va avanti. **Ferma registrazione** la
  termina, e così la fine della chiamata o un'altra chiamata a cui rispondi. Le chiamate di emergenza e quelle con
  più persone non si registrano. Funziona con Erevos bloccato: la registrazione è cifrata mentre si fa, per lo
  spazio che hai aperto per ultimo, ed entra quando quello spazio si apre. Allora è in **Registrazioni**, nel
  Telefono: **▶** la riproduce, e un tocco sulla riga offre **Richiama**, **Invia un SMS**, **Salva una copia fuori
  da Erevos** (lì non cifrata) ed **Elimina questa registrazione**. Una chiamata lunga è in parti di mezz'ora. Entra
  cifrata nei tuoi backup. Alcuni telefoni danno un solo lato, e allora l'elenco lo dice. Shizuku tiene aperta una
  porta per sviluppatori: tienilo solo se vuoi registrare, e non consentire lì nessuna app che non conosci.
- **Il tastierino:** in **Telefono**, scrivi un numero e tocca **Chiama**; tieni premuto **0** per +. Tenuto premuto,
  il campo del numero ne incolla uno. **Add call**, durante una chiamata, lo apre appena Erevos è sbloccato.
- **Segreteria:** a tastierino vuoto, tieni premuto **1** (segnato oo) per chiamare la segreteria, dalla SIM scelta
  sopra **Chiama**. Se la SIM non ha un numero di segreteria, il Telefono lo dice: te lo dà l’operatore. Dove il tuo
  operatore invia i messaggi come registrazioni (segreteria visiva), **Segreteria** compare accanto a **Preferiti**:
  ogni messaggio con chi l’ha lasciato, quando, quanto dura e le sue parole quando sono arrivate. **▶** lo
  riproduce, **■** lo ferma; un tocco sulla riga offre **Richiama**, **Invia un SMS** ed **Elimina questo
  messaggio**. **Chiama la segreteria** in alto la chiama. Erevos li riproduce dall’archivio di Android e non tiene
  copie; con Erevos bloccato la scheda non compare.
- **Chiamata rapida:** a tastierino vuoto, tieni premuto un tasto da 2 a 9 per chiamarne il numero. Un tasto senza
  numero ti fa sceglierne uno: scrivi un nome o un numero e tocca il contatto, oppure **Usa** il numero scritto. In
  **Telefono** → **Impostazioni**, **Chiamata rapida** mostra gli otto tasti; toccane uno per cambiarlo o svuotarlo.
  La chiamata rapida è conservata cifrata nello spazio e funziona con Erevos sbloccato. Finché il Telefono si apre
  senza password, **Chiamata rapida anche con Erevos bloccato** (spento all’inizio) la fa funzionare anche lì: una
  copia dei numeri, senza i nomi, resta allora sul telefono fuori dallo spazio, e chi tiene il telefono sbloccato può
  chiamarli. Uno spazio alla volta. Può mostrare che lo spazio esiste: chi vede un altro tuo spazio trova che i tasti
  chiamano numeri che non sono di quello spazio. La copia viene cancellata quando il Telefono torna dietro la
  password, quando si disattiva il blocco e quando una seconda password viene rimossa o impostata di nuovo con un altro
  spazio aperto; riattivala allora. Un backup tiene solo di quale spazio è, mai i numeri: dopo un ripristino, quello
  spazio riscrive la copia appena si apre. Tenere premuto un tasto senza numero mostra dove attivarla.
- **Impostazioni chiamate:** in **Telefono** → **Impostazioni**, **Impostazioni chiamate** apre le schermate di
  Android stesso per ciò che il tuo operatore tiene delle chiamate di ogni SIM: **Inoltro, avviso e il tuo numero**
  e **Numero di segreteria**; con due SIM, tocca prima la SIM. In **Chiedi al tuo operatore**, ogni pulsante compone
  il codice della rete (**Verifica** l’inoltro \`*#21#\`, **Disattiva tutto** \`##002#\`; avviso di chiamata
  \`*#43#\`, **Attivato** \`*43#\`, **Disattivato** \`#43#\`; mostrare il tuo numero \`*#31#\`), e la risposta
  compare in un messaggio di Android. Per nascondere il tuo numero in una sola chiamata, digita \`#31#\` prima del
  numero.
- **Due SIM:** sopra **Chiama**, tocca la SIM con cui chiamare; la prima volta, **Scegli la SIM** chiede ad Android di
  lasciare che Erevos le veda. Un numero che chiami senza scegliere chiede **Chiama con** quale. Erevos conserva la SIM
  che hai usato per ogni numero, sigillata nello spazio, e la volta dopo lo chiama con la stessa. La schermata di
  chiamata indica la SIM di ogni chiamata.
- **Le chiamate:** in **Telefono**, **Recenti** elenca la cronologia delle chiamate di Android, dalla più recente,
  sotto ogni giorno: chi, che tipo di chiamata era, con quale SIM, e come. **Tutto**, **Perse**, **In arrivo**, **In
  uscita** e, dopo che una chiamata è stata bloccata, **Bloccate** la filtrano; con due SIM, **SIM 1** o **SIM 2**
  tiene le chiamate di quella SIM. Chiamate una dopo l’altra con lo stesso numero appaiono una volta, con quante sono.
  **☏** richiama; un tocco sulla riga mostra le sue chiamate, quanto è durata ognuna, e **Chiama** (con due SIM, una
  per ciascuna), **Invia un SMS**, **Aggiungi ai contatti** per un numero che non è tra i tuoi contatti, e **Modifica il
  numero prima di chiamare**. Viste lì, le chiamate perse lasciano la notifica di Android, e quella notifica apre
  **Recenti**.
- **Eliminare le chiamate:** nelle chiamate della riga, **Elimina questa chiamata** (o **Elimina queste 3 chiamate**,
  per una riga di più chiamate) le elimina dalla cronologia delle chiamate di Android, **Elimina** accanto a una di più
  chiamate elimina solo quella, ed **Elimina tutte le chiamate con questo numero**, quando ce ne sono altre, le elimina
  tutte, anche quelle più vecchie. Prima appare **Annulla** per qualche secondo; fino ad allora vengono solo nascoste.
- **Preferiti:** i contatti con la stella nei contatti del tuo telefono, con le loro foto. Un tocco chiama il numero
  predefinito del contatto, o chiede quale quando ce ne sono più di uno e nessuno è predefinito; tenuto premuto, li
  mostra tutti.
- **Altro per un numero:** appena un numero è digitato sulla tastiera, **⋯** accanto offre **Aggiungi ai contatti**, **Aggiungi a un contatto esistente** (si aprono i tuoi contatti: tocca quello a cui aggiungere il numero, o creane uno nuovo), **Invia un SMS** e **Copia il numero**. In **Recenti**, le chiamate della riga offrono lo stesso, e **Apri il contatto** per un numero che è uno dei tuoi contatti. In **Preferiti**, tieni premuto un contatto per vedere i suoi numeri, ciascuno con **Invia un SMS** e **Copia il numero**, e **Apri il contatto**. Tutti hanno anche **Parla in {=Erevos}**: apre la chat di chi ha il numero, o offre di invitarlo. Con Erevos bloccato, il Telefono si limita a chiamare e a copiare un numero: niente SMS, nessuna modifica ai tuoi contatti. Ogni tasto, **Chiama** e l’Invio della tastiera danno una breve vibrazione; in **Impostazioni** → **Aspetto** → **Vibrazione al tocco** la spegni. Vedi [Aspetto](#appearance).
- **Chiamate Wi-Fi e voce HD:** la schermata di chiamata lo dice sotto il nome quando una chiamata passa via Wi-Fi o
  con la voce HD, e **Recenti** lo dice per ogni chiamata.
- **Blocco chiamate:** in **Telefono** → **Impostazioni**, **Blocca il telemarketing** blocca le chiamate dai numeri
  che alcuni paesi riservano al telemarketing: Francia (01 62, 01 63, 02 70, 02 71, 03 77, 03 78, 04 24, 04 25, 05 68,
  05 69, 09 48, 09 49 e da 09 475 a 09 479, secondo la decisione 2022-1583 dell’ARCEP), Spagna (400, dal 17 ottobre
  2026), Cile (809), India (140) e Brasile (0303, che lì chi chiama può omettere da agosto 2025). Gli altri paesi non
  riservano numeri del genere, o Erevos non ne è sicuro, quindi per loro non si blocca nulla. In **Numeri che iniziano
  con**, scrivi l’inizio di altri numeri da bloccare, con il prefisso del paese (+33 162) o come lo componi qui (0162),
  e tocca **Blocca**; **Rimuovi** ne toglie uno. Questi non bloccano mai un numero tra i contatti del tuo telefono. Una
  chiamata bloccata non squilla e non lascia notifiche; appare in **Recenti**, sotto **Bloccate**. Android chiede una
  volta se Erevos può filtrare le chiamate
  (**Lascia che Erevos filtri le chiamate**): senza, una chiamata bloccata squilla un attimo prima che Erevos la chiuda.
  Quello che è bloccato è lo stesso in ogni spazio, quindi non dice nulla di un altro, ed è conservato sul telefono
  senza nomi.
- **Numeri bloccati:** in **Telefono** → **Impostazioni**, **Numeri bloccati** è l’elenco di Android stesso, lo stesso
  di **Impostazioni** → **Telefono e SMS** → **SMS** → **Numeri bloccati**: scrivi un numero e tocca **Blocca**, o
  toccane uno per sbloccarlo. In **Recenti**, le chiamate di una riga mostrano **Blocca questo numero** o **Sblocca
  questo numero**, con **Annulla**. Android rifiuta le loro chiamate prima che squillino, e i loro SMS e MMS. Ogni
  spazio vede lo stesso elenco.
- **Numeri sconosciuti e spam:** per un numero che non è tra i tuoi contatti, la schermata di chiamata dice sotto il
  numero da dove viene (il paese e la bandiera, e la città di un fisso quando il numero la indica) e se è un
  cellulare, un fisso, gratuito o a tariffa maggiorata: letto dal solo numero, sul telefono. In **Telefono** →
  **Impostazioni**, **Lista spam** scarica intera una lista di numeri noti per lo spam dall’indirizzo https:// che
  scrivi: un numero per riga con il prefisso del paese, o l’inizio di numeri seguito da \`*\`, poi che tipo di
  chiamate sono. Erevos non ne ha una sua; scegli una lista di cui ti fidi. Senza Tor, il server della lista vede
  l’indirizzo internet del telefono, ed Erevos lo dice prima. La schermata di chiamata di un numero della lista
  mostra **Possibile spam**; **Chiamate spam in silenzio** le fa squillare senza suono (Android 10 e successivi),
  mai quelle di un contatto. In **Recenti**, **Segnala come spam** su un numero che non è tra i tuoi contatti lo
  aggiunge solo su questo telefono, e **Non è spam** lo toglie; **Dimentica le mie segnalazioni** le cancella.
  Nessun numero viene mai cercato da nessuna parte. **Scaricala di nuovo ogni settimana** la riporta dallo stesso
  indirizzo quando ha una settimana, con Erevos sbloccato, tramite Tor quando la via Tor dello spazio è attiva; è
  disattivato finché non lo attivi.
- **Un gruppo di contatti per un po’:** in **Telefono** → **Impostazioni**, **Blocca un gruppo di contatti** elenca i
  gruppi (le etichette) dei contatti del tuo telefono. **Blocca** accanto a uno blocca le chiamate dei suoi contatti
  **Per un’ora**,
  **Fino a domani mattina** (7:00) o **Finché non lo sblocco**; la riga sotto il gruppo dice fino a quando, e
  **Sblocca** lo termina prima. Una chiamata del genere viene bloccata come le altre: non squilla, e appare in
  **Recenti**, sotto **Bloccate**. Erevos legge solo i gruppi, e conserva l’id del gruppo e l’ora, non il suo nome.
  Mentre un gruppo è bloccato, la schermata **Telefono** lo dice in alto, fino a quando, con **Sblocca**.

**Perché:** una chiamata viene filtrata anche con Erevos bloccato, quindi quello che è bloccato non può essere
sigillato dentro uno spazio; e conservato uguale per ogni spazio, non mostra nulla di nessuno di essi.

- **La password di Erevos:** la schermata **Telefono**, con il tastierino, le chiamate e i preferiti, è dietro di essa
  come il resto di Erevos. Solo la schermata di chiamata non lo è, a meno che tu non lasci aprire il Telefono senza: in
  **Telefono** → **Impostazioni**, **Apri il Telefono senza password** (all’inizio disattivato, e mostrato solo mentre
  Erevos ha una password). Con Erevos bloccato, l’icona del Telefono, un link tel: e la notifica di una chiamata persa
  aprono allora il tastierino, **Recenti** e **Preferiti**, che Android conserva per ogni app Telefono, con i soli nomi
  dei contatti del telefono: mai quelli salvati solo in Erevos o delle chat nascoste, e nessuna SIM conservata per un
  numero. Lì puoi chiamare, niente di più: niente eliminazioni, blocchi, SMS o aggiunte ai contatti. **Apri Erevos** in
  alto mostra la schermata della password, come fa l’icona di Erevos stesso dopo che Erevos è stato in background per
  più di 30 secondi, a meno che una chiamata fatta da lì non l’abbia portato via. **Rimetti il Telefono dietro la
  password** lo disattiva.
- **Se Erevos non diventa l’app Telefono:** come per gli SMS, Android 15 e successivi possono impedirlo a un’app
  installata da un browser. In **Impostazioni**, tocca **Apri App predefinite** → **App Telefono** → Erevos. Se
  Android lo chiama un’impostazione con restrizioni, apri **Informazioni app** di Erevos, tocca **⋮** in alto a
  destra → **Consenti impostazioni con restrizioni**, e scegli di nuovo Erevos. **Consenti chiamate e contatti**
  appare finché Android blocca ancora le chiamate, la cronologia delle chiamate o i contatti.
- **Dopo il riavvio del telefono:** finché non sblocchi il telefono per la prima volta, risponde la schermata di
  chiamata di Android stesso.
- **Che cos’è una chiamata telefonica:** una normale chiamata telefonica, come con ogni app Telefono: la trasporta
  l’operatore telefonico, che può ascoltarla. Le chiamate ai tuoi contatti Erevos da una chat sono un’altra cosa:
  crittografate end-to-end, via internet.

## Contatti {#contacts}

Su Android, **Contatti** nel menu mostra i contatti del telefono: quelli nei contatti di Android stesso, che usano
anche le tue altre app, quindi non c’è niente da importare. Android chiede una volta se Erevos può leggerli e
modificarli (**Consenti i contatti**). Si aprono anche dalla persona in cima alla schermata principale, e hanno una
loro icona tra le app del telefono, **Contatti**, viola con una persona sul simbolo di Erevos, che li apre dietro il
blocco di Erevos: con una password, appena l’hai inserita.

- **Trovare qualcuno:** **Cerca nei contatti** cerca in ogni campo: nomi, numeri (comunque siano scritti, con o senza
  prefisso del paese), email, indirizzi, l’azienda, il compleanno e la nota. **Preferiti** mostra solo i contatti con
  una stella.
- **Un contatto:** toccane uno per vederlo tutto. Tocca un numero per chiamarlo{~, o **SMS** accanto per scrivergli in
  Erevos}; tocca un’email o un indirizzo per aprirlo. **Aggiungi ai preferiti** in alto gli dà una stella, nei contatti
  di Android, così anche l’app Telefono lo elenca tra i preferiti.
- [~] **In cima a un contatto:** se hai controllato di persona che sono loro, e in quanti modi parlate: Erevos, le chat
  unite a loro su altre reti e gli SMS. **Messaggio** scrive dal più sicuro, cifrato dove ce n’è uno; **Chiama** e
  **Video** passano da Erevos quando ci sono. Quando il più sicuro è la loro chat in {=Erevos}, **Messaggio** diventa **Parla in {=Erevos}**.
- **Le parti di un contatto:** accanto alla stella, **✎ Modifica**; sotto **Dove parlate** vengono i suoi
  **Dettagli** (numeri, email, indirizzi, compleanno, nota, gruppi), **Notifiche e aspetto** (la sua suoneria),
  **Conservare e spostare** (il suo codice QR, un file .vcf, dove è tenuto) e **Pericoloso** (**Elimina**). **Impostazioni della chat Erevos**, nella sua parte Erevos, apre le impostazioni di quella chat: messaggi che scompaiono, come arrivano, cosa vedono, il suo numero di sicurezza. La sua foto può anche essere **La foto della sua chat Erevos**, quella che hai dato a quella chat.
- [~] **Dove parlate:** su un contatto, prima la sua chat Erevos e gli SMS del suo numero, poi le chat unite a lui,
  ognuna con **Messaggio**, e ognuna dice in una parola come protegge i tuoi messaggi: **Crittografato**, **Non
  cifrato**, o che il servizio stesso li legge. **Silenzia** in alto fa tacere la sua chat Erevos.
- [+] **Su altre reti:** su un contatto, o su qualsiasi chat tenuta premuta nella home, in **La stessa persona
  altrove**, **Unisci una sua chat** mostra le tue altre chat, quelle di Erevos e quelle su SMS, XMPP, Nostr, Matrix,
  Telegram, Signal, Session e Messenger; tocca **È questa persona** sulla sua, e compare in **Su altre reti**, con
  **Messaggio** per scrivere lì. Qualsiasi chat si unisce a qualsiasi altra, e unita a una delle chat di una persona,
  è unita a tutte. Solo tu le unisci: Erevos non lo fa mai perché un nome, una foto o un numero sembrano uguali. Ogni
  chat tiene la sua rete e le sue chiavi, quindi controllale in quella chat; nulla è inviato su una rete per
  un’altra. **Non è** lo annulla.
  Una chat già unita a qualcun altro mostra, prima di scegliere, cosa arriva con lei; **Non è** restituisce le due
  persone com’erano. Senza un’altra rete attiva, attivane una in **Moduli**.
  Una conversazione SMS con uno dei numeri della scheda di contatto stessa, proprio quello, è la chat della scheda: si
  unisce da sola alla scheda, come gli SMS di un contatto Erevos sono nella sua chat, e **Non è** la tiene separata. Un numero presente su più di una scheda non si unisce da solo a nessuna.
- [+] **Prima di unire:** **È questa persona** mostra prima cosa fa l’unione, una scheda e quanti modi, e **Unisci in una scheda** li unisce; **Annulla** li lascia separati.
- [+] **Una chat per persona:** le chat unite a una persona appaiono nella home come una sola riga, quella che si è
  mossa per ultima, con il segno della sua rete sull’immagine; fissare, archiviare, silenziare e segnare valgono per
  ogni sua chat. Toccala, e ogni suo messaggio, di ogni rete, appare in un unico posto, ciascuno con la sua rete
  sopra, e le sue chat risultano lette. **Passa da** dice da quale rete passa ciò che scrivi: quella del suo ultimo
  messaggio, e un tocco la cambia. **Invia** invia il testo lì, come fa quella chat; file, messaggi vocali, risposte e
  un messaggio che sparisce da solo li invii in ogni chat, che si apre con un tocco su un messaggio. Se non parte, le
  tue parole restano qui. Una chat bloccata con un PIN proprio resta una riga a sé e fuori dalla vista unica, e le
  chat di un posto nascosto non vengono mai unite.
  Sembra una chat qualsiasi, con le sue nuvolette e i suoi giorni, e si apre sul messaggio più recente. Si unisce
  anche una conversazione SMS con un solo numero, così le sue chat si uniscono in qualsiasi combinazione; un testo che
  passa da SMS apre la sua chat SMS con le tue parole, per inviarlo lì.
- **Nuovo contatto** e **Modifica:** nome e cognome, azienda e qualifica, tutti i numeri, le email e gli indirizzi che
  ti servono, ognuno con il suo tipo (**Cellulare**, **Casa**, **Lavoro**, **Altro**), un compleanno (giorno/mese/anno,
  o giorno/mese) e una nota. Un nuovo contatto viene salvato **Solo su questo telefono**, o in un account con cui il
  telefono sincronizza i contatti (Google), come scegli. Quello che Erevos non mostra di un contatto, come i dettagli
  propri di un’altra app, resta com’era.
- **Foto:** tocca l’immagine in cima a un contatto per **Scegli una foto** dalle foto del telefono, **Scatta foto** con
  la fotocamera, o **Rimuovi la foto**. La ritagli quadrata, ed Erevos la ridisegna, così non resta niente di quello che
  la foto diceva oltre all’immagine (un luogo, un telefono). Viene conservata con il contatto nei contatti di Android,
  dove il telefono la mostra quando chiama.
- **Suoneria:** su un contatto, **Scegli la suoneria** apre il selettore di Android stesso, con i suoni del telefono e
  quelli che hai aggiunto; il telefono squilla con quella quando chiama quel contatto. **Suoneria predefinita** lì
  ridà quella del telefono.
- **File .vcf:** **Importa da un file .vcf** nel menu di Contatti legge un file vCard salvato da un altro telefono o da
  un’altra app (qualsiasi sua versione, anche quella dei vecchi telefoni greci) e tiene quelli non ancora tra i tuoi
  contatti, con le loro foto: **Solo in Erevos**, scelto all’inizio, sigillati in questo spazio (più sotto), oppure,
  come scegli in **Salvato in**, nei contatti di Android, **Solo su questo telefono** o in un account, anche con i loro
  gruppi, dove li vede ogni app che può leggere i contatti. **Salva come file .vcf** lì salva i contatti mostrati
  (tutti, i preferiti, un gruppo, o quello che ha trovato la ricerca) come un unico file, in una cartella che scegli; su
  un contatto, salva quello. Il file è fuori da Erevos e non è sigillato: chiunque lo abbia può leggere i contatti.
- **Codici QR:** **Codice QR** su un contatto mostra la sua vCard come codice QR, che la fotocamera di un altro
  telefono legge come contatto da aggiungere: il suo nome, i numeri, le email, gli indirizzi e la nota, senza la foto
  (una nota lunga o molti indirizzi vengono esclusi per farlo stare). Chiunque lo veda può leggerlo. **Leggi il codice
  QR di un contatto** nel menu ne legge uno da una foto che scatti o scegli, qui sul telefono, e inizia con esso un
  nuovo contatto, salvato solo quando lo salvi. Il codice QR {=Erevos} di qualcuno ne inizia uno con il suo ID {=Erevos}.
- **Duplicati:** **Trova duplicati** nel menu elenca i contatti che sembrano la stessa persona salvata due volte: lo
  stesso nome (le sue parole in qualsiasi ordine), numero o email. **Unisci** tiene il più completo, con ogni numero,
  email e indirizzo degli altri, le loro note, e la loro foto, suoneria, stella e gruppi quando non li ha, ed elimina
  gli altri; **Unisci tutti** lo fa per ogni gruppo di duplicati. **Non sono uguali** nasconde un gruppo di duplicati
  finché non riapri l’elenco.
- **Compleanni:** l’etichetta **Compleanni** sotto la ricerca elenca i contatti con un compleanno, dal prossimo, con
  quanti giorni mancano e gli anni che compiono. **Promemoria dei compleanni** nel menu (all’inizio disattivato) mette
  una notifica la mattina di ognuno, dalle 9:00, anche con Erevos chiuso; sulla schermata di blocco dice solo che c’è
  un compleanno. Sono solo i compleanni dei contatti del telefono, mai quelli dei contatti salvati solo in Erevos.
- **Contatti della SIM** nel menu legge i contatti sulle schede SIM del telefono e copia quelli non ancora sul telefono
  (all’inizio tutti scelti) nei contatti di Android, solo su questo telefono o in un account. La SIM tiene i suoi.
- **Solo in Erevos:** in **Salvato in**, un nuovo contatto può invece essere salvato **Solo in Erevos**: sigillato in
  questo spazio come le sue chat, mai nei contatti di Android, così nessun’altra app o account lo vede, e le altre app
  mostrano solo il suo numero; la schermata di chiamata di Erevos mostra il suo nome mentre Erevos è sbloccato. Ha un
  lucchetto nell’elenco, e l’etichetta **Solo in
  Erevos** mostra solo questi.
  **Salva solo in Erevos** su un contatto del telefono lo sposta dentro, con la sua foto e la sua stella, e lo elimina
  dai contatti del telefono; **Sposta nei contatti del telefono** lo riporta fuori. La sua foto è sigillata con lui.
  Gruppi, suonerie e promemoria dei compleanni sono di Android, quindi non ne ha. Una chiamata{~ o un SMS} a lui passa
  comunque dal telefono, e appare nel registro chiamate{~ e negli SMS|} del telefono come qualsiasi altro. Un backup di
  Erevos contiene questi contatti, sigillati.
- **Nelle chat nascoste:** **Contatti** in cima alle chat nascoste aperte elenca i loro contatti, salvati solo lì e
  sigillati con loro: non appaiono da nessun’altra parte, nemmeno nei contatti dello spazio, e la schermata non mostra
  nulla appena le chat nascoste si chiudono. Un nuovo contatto lì è sempre uno dei loro. Gli si può dare una foto,
  perché le chat nascoste restano aperte mentre la scegli o la scatti. Il loro menu ha solo quello che è loro:
  **Importa da un file .vcf** tiene i contatti di un file con loro, sigillati, mai nei contatti del telefono; **Salva
  come file .vcf** salva quelli mostrati, o uno sulla sua scheda, in una cartella che scegli (fuori da Erevos e non
  crittografato); **Leggi il codice QR di un contatto** inizia uno dei loro contatti. Un ID {=Erevos} scritto o letto lì
  lo aggiunge alle chat nascoste, mai a quelle dello spazio. Chiamarne uno tramite l’app Telefono chiude le chat
  nascoste appena Erevos resta lontano per più di 30 secondi, e appare nel suo registro chiamate.
- **ID {=Erevos}:** l’ID {=Erevos} di un contatto è il link di contatto che mostra il suo {=Erevos}, sotto **Copia il mio link
  di contatto** o come suo codice QR. Sulla scheda di un contatto, o sotto **ID {=Erevos}** quando ne scrivi uno,
  incollalo, o leggilo con **Fotografa il codice QR** o **Scegli una foto del codice QR**: **Aggiungi a Erevos** (o
  **Salva**) lo aggiunge alle tue chat Erevos, che si aprono con lui, e collega il contatto a lui, e la chat prende il
  nome del contatto se non ne ha uno suo. Un contatto che è un contatto Erevos mostra l’inizio della sua chiave come
  **ID {=Erevos}**.
- **Contatti Erevos:** un contatto che è la stessa persona di uno dei contatti Erevos delle tue chat appare come
  un’unica scheda con esso: da un numero collegato a lui in Erevos, dal suo ID {=Erevos}, o con **Scegli dalle mie chat
  {=Erevos}** sulla sua scheda, un collegamento sigillato nello spazio, mai nei contatti di Android (**Non è questo
  contatto Erevos** lo annulla). La scheda ha allora **Parla in {=Erevos}**, **Chiama** e **Video**, crittografati end-to-end
  tramite Erevos invece che tramite l’operatore telefonico. Un contatto delle chat che non è nessun contatto
  ha una sua scheda, dove **Aggiungi ai contatti** ne crea uno e **Collega a uno dei miei contatti** lo
  collega a uno che hai, la cui scheda allora lo mostra; l’etichetta **Contatti Erevos** li elenca tutti. Nell’elenco, uno scudo verde accanto a un contatto vuol dire che l’hai verificato di persona con il [codice di sicurezza](#safety), quindi è sicuramente quella persona; un contatto con solo una chat Erevos mostra invece un piccolo segno di chat, e la sua scheda dice come verificarlo. Un contatto
  Erevos senza un nome suo prende il nome del contatto collegato a lui, quando vengono collegati o
  quando si apre la scheda di quel contatto; un nome che gli hai dato in Erevos resta, e uno che hai svuotato torna dal
  contatto in quel momento. Nelle chat nascoste, questi sono i contatti delle chat nascoste stesse, e la loro chat si
  apre lì.
- **Cronologia:** la scheda di un contatto elenca {~le sue ultime chiamate nel registro chiamate del telefono, i suoi SMS
  e |}i suoi messaggi in Erevos, dai più recenti; toccane uno per {~richiamare, scrivere un SMS o |}aprire la chat.{~ Le
  chiamate appaiono appena lasci che Erevos legga il registro chiamate (**Mostra le chiamate**). Erevos le legge solo
  per mostrarle, e non ne conserva una copia.}
- **Altre app:** il pulsante **Aggiungi ai contatti** di un’altra app (un numero nell’app Telefono, un’email nella
  posta) può aprirsi in Erevos: un nuovo contatto con quello che ha dato quell’app, o l’elenco per toccare il contatto
  a cui aggiungerlo. Anche un’app che mostra o modifica un contatto può aprirlo in Erevos, dietro il blocco di Erevos.
  Android chiede quale app usare; scegli Erevos. Un’app che ti chiede di scegliere un contatto, o un numero, un’email o
  un indirizzo, riceve solo quello che tocchi, dai contatti del telefono: quelli salvati solo in Erevos non appaiono
  mai lì.
- **Elimina** toglie il contatto dal telefono, da ogni account in cui è salvato; uno salvato solo in Erevos, da Erevos.
- **Gruppi:** **Gruppi** nel menu di Contatti (i tre puntini) elenca i gruppi di Android stesso, come Famiglia o
  Lavoro, con quanti contatti ci sono in ognuno, e ne crea di nuovi. Aprine uno per **Aggiungi contatti**, toglierne
  uno con **×**, **Rinomina** o **Elimina gruppo** (i suoi contatti restano). Su un contatto, **Scegli i gruppi** lo
  mette nei gruppi o lo toglie. Le etichette sotto la ricerca mostrano i contatti di un gruppo. Un gruppo è salvato in
  un account, come i suoi contatti: un contatto ci entra solo se è salvato anche lui in quell’account.

## Blocco con password {#lock}

In **Impostazioni** → **Privacy e sicurezza** → **Blocco e seconda password**, **Blocca all’apertura di Erevos** ha
due scelte: **Nessun blocco** e **Password**.

1. Tocca **Password**, scrivila due volte (almeno 4 caratteri) e tocca **Salva**.
2. Da quel momento Erevos la chiede a ogni apertura, e di nuovo dopo 30 secondi in background. Su Android, appena Erevos va in background, il telefono copre le sue schermate con una copertura semplice del colore del loro sfondo: se torni entro i 30 secondi, la copertura sparisce prima che si veda qualcosa; se torni più tardi, resta finché non compare la schermata della password, così nulla dello spazio si vede prima della password. I 30 secondi si contano su un orologio che cambiare l’ora del telefono non sposta. Puoi cambiare i 30 secondi nello stesso punto, alla voce «Blocca di nuovo dopo»: subito, 30 secondi, 1 minuto o 5 minuti, per tutto il telefono; la copertura{~, la Raccolta} e i nomi dei contatti seguono il tempo scelto lì. Il PIN proprio di una chat e le chat nascoste mantengono i loro 30 secondi. Con **Subito**, scegliere una foto o un file da Erevos ti lascia ancora i 30 secondi, e una finestra sopra Erevos, come quando Android chiede un permesso, non blocca nulla.
3. **Cambia password** la cambia, e **Blocca ora** blocca subito Erevos: su Android il suo schermo viene coperto all’istante.

- **Una frase, non un PIN corto:** ciò che controlla la password è custodito nell’archivio delle chiavi del telefono,
  quindi una copia della sua memoria non basta per provare password. Ma chi viola la sicurezza del telefono stesso,
  come fanno strumenti forensi su alcuni telefoni, potrebbe provare su computer propri, e un PIN di 6 cifre, un
  milione di combinazioni, cade in pochi giorni. Una frase di 4 o 5 parole no. Sotto una nuova password corta, o un
  PIN di chat nascoste, Erevos lo dice, e la accetta solo dopo **Usalo comunque**. Chi ha un backup e la sua password
  può fare gli stessi tentativi sul backup: lì un PIN corto è più debole.
- **Bloccato, ma riceve:** quando Erevos si blocca, la schermata della password si mette davanti allo spazio aperto,
  che continua dietro di essa: messaggi e chiamate arrivano comunque, con le loro notifiche, e una chiamata appare sopra
  la schermata della password. Le sue schermate si chiudono, anche le chat nascoste, e la schermata di chiamata non
  mostra più i nomi dei suoi contatti. La sua password lo riapre; la password di un altro spazio prima lo chiude, senza
  che ne resti nulla in memoria.
- [~] **Solo gli SMS:** con Erevos bloccato, l’icona SMS, il pulsante **SMS** del widget e la notifica di un nuovo SMS
  chiedono comunque la password, ma poi aprono solo gli SMS: l’elenco delle conversazioni SMS del telefono, ciascuna in
  una riga propria, le conversazioni stesse, **Archiviate**, **Spam** e **Cestino**, e **Nuovo SMS**. Nient’altro dello
  spazio si vede. Qualsiasi altra cosa, un contatto, una chat, **Impostazioni**, l’icona stessa di Erevos o il lucchetto
  arancione **Sblocca tutto** in alto, chiede di nuovo la password e poi apre tutto lo spazio. Così un codice arrivato
  per SMS si può leggere con qualcuno accanto, e il resto di Erevos resta chiuso.
- **Solo i Contatti:** allo stesso modo, l’icona Contatti, il pulsante **Contatti** del widget e la notifica di un
  compleanno chiedono la password, e poi aprono solo i contatti: il loro elenco, la scheda di un contatto (senza le tue
  chat e le chiamate con lui), **Modifica**, i gruppi, i duplicati, la SIM e l’importazione. **Chiama** apre ancora il
  tastierino del telefono. Una chat{~, un SMS|}, **Impostazioni** o il lucchetto arancione **Sblocca tutto** in alto chiede
  di nuovo la password e poi apre tutto lo spazio. Un’altra icona, il widget o una notifica, quando sono aperti {~solo gli
  SMS o |}solo i Contatti, chiede la password come quando Erevos è bloccato e poi apre ciò che indica: l’icona Contatti
  solo i contatti, {~l’icona SMS solo gli SMS, |}l’icona stessa di Erevos tutto lo spazio.

- **Vedere ciò che scrivi:** ogni campo per una password, un PIN o un token, qui e ovunque in Erevos, ha un occhio in
  fondo: toccalo per vedere ciò che scrivi, e di nuovo per nasconderlo. Torna nascosto ogni volta che il campo si
  mostra di nuovo, e su Android alla tastiera viene chiesto di non impararlo.
- **Password sbagliate:** dopo 5 tentativi sbagliati, ognuno dei successivi ti fa aspettare, all’inizio 30 secondi e
  ogni volta il doppio, fino a un’ora. Il conteggio sopravvive a un riavvio. L’attesa segue l’orologio proprio del
  telefono da quando è stato acceso, che nessuno può impostare, quindi spostare avanti la data e l’ora non la termina;
  se il telefono viene spento e riacceso durante un’attesa, la aspetta di nuovo dall’inizio, perché il tempo già
  atteso non si può conoscere. Nella web app e su un computer funziona allo stesso modo finché Erevos resta aperto, e
  ricomincia dall’inizio quando Erevos si apre di nuovo. Una password giusta termina l’attesa, ma non cancella i tentativi sbagliati precedenti: vengono dimenticati uno alla volta, uno per ogni ora senza un altro tentativo sbagliato. Dopo che il telefono è stato spento e riacceso, per questo conta solo il tempo da cui è acceso; nella web app e su un computer, la data e l’ora tra due aperture.
- **Sequenza:** accanto a **Password** sulla schermata di blocco. Attivala qui, sotto **Sequenza**, con la tua
  password, e disegnane una due volte: apre questo spazio, anche quando Erevos si è bloccato da solo. Un’altra,
  impostata nelle chat nascoste, apre solo quelle (vedi [Chat nascoste](#hidden)): ognuna apre il suo, nello stesso
  campo, e senza nessuna impostata non si apre nulla. Dopo che Erevos o il telefono è ripartito, prima serve una volta
  la password o l’impronta. Chi ti guarda mentre la disegni, o legge i segni sul vetro, può aprire Erevos: dove è
  troppo, lasciala disattivata. Togliendo il blocco va via anche lei, e i backup la lasciano fuori.
- **Che cosa è sigillato:** i contatti di ogni spazio, le chiavi delle sue conversazioni, i suoi messaggi, le sue
  impostazioni del server e il suo aspetto sono conservati sul telefono sigillati con una chiave che solo la sua password
  apre. Se il telefono non dà più a Erevos le chiavi che teneva nel keystore del telefono, come può succedere dopo un aggiornamento di sistema, Erevos non riparte da solo come nuovo: dice **Erevos non riesce a leggere le sue chiavi**, non scrive nulla, e **Vai avanti** porta alla configurazione, dove si può ripristinare un backup.
- **L’elenco subito:** la schermata principale conserva una copia sigillata delle sue prime righe, così l’elenco appare
  appena lo spazio si apre e poi si aggiorna. Ha sempre la stessa dimensione, quindi non dice a nessuno quante chat ci
  sono o quali spazi sono usati, e non contiene mai quello che diceva un messaggio effimero.

**Perché:** ogni password provata costa di proposito tempo e molta memoria (PBKDF2, poi Argon2id), così chi copia
quello che il telefono conserva non può provare password velocemente; e chi ha in mano il telefono aspetta di più dopo
ogni tentativo sbagliato. Il conteggio è unico per tutto il telefono, mantenuto tra un riavvio e l’altro, perché la
schermata della password viene prima che si apra qualsiasi spazio, e l’attesa è misurata dove spostare l’orologio non
può accorciarla.

> Non c’è modo di recuperare una password dimenticata: non è conservato niente che possa aprire i dati senza di essa.
> Solo un’impronta o un volto, finché è attivo, apre ancora il primo spazio (vedi più sotto).

### Tracciamento nei link

In **Impostazioni** → **Privacy e sicurezza** → **Tracciamento nei link** i link perdono, prima di aprirsi e prima che
parta un messaggio che li contiene, ciò che registra solo dove sono stati toccati o condivisi: utm_…, fbclid, gclid e
simili, e alcuni che tracciano solo su certi siti (il si di YouTube, per esempio). La pagina è la stessa senza di
essi, e nient’altro di un link cambia. È attivo finché non lo disattivi, per tutto il telefono; disattivo, i link si
aprono e partono come sono scritti.

### Come mi vede chi gestisce il server

In **Impostazioni** → **Privacy e sicurezza** → **Come mi vede chi gestisce il server** puoi dare a questo telefono qualche parola, come *Il mio Pixel*, per chi gestisce un server che usi, così distingue il tuo telefono dagli altri. È vuoto finché non lo scrivi; **Inserisci il modello del telefono** compila il modello, che puoi ancora cambiare. Vanno solo queste parole, solo quando il telefono prende il prossimo posto su un server (con un invito, un accesso o un posto aperto), e il server ne tiene solo lettere, cifre, spazi e , . -, accanto a quel posto. Niente va da solo: né il tuo nome, né il modello del telefono. Ogni spazio ha le sue: un altro spazio non le manda mai con i suoi posti. Dai a ogni spazio parole diverse: lo stesso modello in due spazi fa capire a un server che sono un solo telefono.

### Screenshot

In **Impostazioni** → **Privacy e sicurezza** → **Screenshot** (Android) scegli quando Erevos resta fuori da
screenshot, registrazioni dello schermo e app recenti, dove la sua ultima schermata appare allora vuota:

- **Disattivato:** gli screenshot funzionano ovunque.
- **Con blocco a password** (come prima): in uno spazio con il blocco a password attivo, e nelle chat nascoste di ogni spazio.
- **Sempre:** ogni schermata di Erevos, in ogni spazio, dalla schermata della password in poi, anche le chiamate.

Qualunque cosa scegli, una chat con **Blocca gli screenshot** e una foto da vedere una volta restano fuori. Anche la schermata di chiamata del telefono stesso segue l’impostazione{+, come quella di una chiamata via Matrix}.
L’impostazione è del telefono, uguale in ogni spazio. Su un computer e nella web app non esiste.

**Perché:** senza, l’ultima schermata di Erevos resta come immagine nelle app recenti finché Erevos non si riapre, e chi
tiene un attimo il telefono sbloccato ci vede le tue chat. L’impostazione è uguale in ogni spazio perché non dica nulla
di quale spazio si è aperto.

**App che leggono lo schermo** (Android), sotto **Privacy e sicurezza**: un’app con l’autorizzazione Accessibilità di Android
può leggere ciò che è aperto sullo schermo, in ogni app, e nessuna cifratura la ferma. Erevos mostra quelle che hanno l’autorizzazione, ti dice di una nuova
e con **Tieni Erevos lontano da loro** si lascia leggere solo da quelle che dicono di aiutare persone con disabilità.

**Su Windows** la stessa pagina può nascondere la finestra di Erevos a screenshot, registrazioni e a uno schermo condiviso. Un programma già sul computer può
ancora leggerla in altri modi.

### Impronta o volto

Su Android 11 e successivi, con un’impronta o un volto configurati nelle impostazioni del telefono, Erevos può aprirsi
anche così. È disattivato finché non lo attivi.

1. Con il blocco con password attivo, in **Impronta o volto**, tocca **Attiva**.
2. Scrivi la password dello spazio in cui ti trovi, tocca **Attiva**, e tocca il sensore (o guarda il telefono).
3. Da quel momento la schermata della password ha un pulsante **Impronta o volto**. Anche la password funziona sempre,
   e **Disattiva** lo disattiva. Il pulsante c’è appena compare la schermata della password.

- **Solo lo spazio della prima password:** un’impronta non apre mai lo spazio di una seconda password, né le chat
  nascoste. Attivata nello spazio che apre una seconda password, non apre nulla: la prima volta che viene provata si
  disattiva da sola, e la password apre Erevos. L’impostazione appare uguale in ogni spazio.
- **Sotto costrizione:** qualcuno che ti trattiene può premere il tuo dito sul telefono, o metterlo davanti al tuo
  viso. Se può succedere, tienila disattivata: così serve una password, e puoi dargli la seconda.
- **Come è conservata:** la chiave del primo spazio è sigillata da una chiave nell’hardware sicuro del telefono
  (l’Android Keystore) che funziona solo subito dopo un controllo forte dell’impronta o del volto, una volta per ogni
  uso. Quella chiave è conservata nell’area sicura del telefono, non nel suo chip di sicurezza separato, se ce l’ha,
  così Android chiede subito il dito o il volto: il chip avvia ogni uso con un attimo di ritardo, e il dito o il volto
  viene controllato comunque nell’area sicura. Una chiave creata da un Erevos più vecchio può essere ancora nel chip:
  disattiva e riattiva una volta questo sblocco, per una chiave nuova. Aggiungere o rimuovere un’impronta o un volto
  fa scartare ad Android quella chiave: allora è disattivata, e la riattivi. Anche una chiave che smette di funzionare
  in altro modo porta alla disattivazione, dopo tre tentativi di fila in cui non si è potuta usare. Se solo il telefono non ha risposto quella volta, resta attivo e questa volta viene chiesta la password. Perché si è disattivato è scritto nel **Registro per i test**. Niente lascia il
  telefono.
- **Quando l’opzione manca:** se il telefono non offre a Erevos impronta o volto, la schermata della password (se l’avevi
  attivato) e **Impronta o volto** nel blocco dicono perché: non ne è configurato nessuno, manca un aggiornamento di
  sicurezza, o il telefono ora non lascia usarlo alle app. Se le sue impostazioni lo permettono già, disattivalo lì e
  riattivalo. Erevos non disattiva nulla per questo, e il pulsante torna appena il telefono lo offre. Se nel frattempo
  hai aggiunto o tolto un’impronta o un volto, attivalo di nuovo.
- **Quando il telefono rifiuta la chiave:** la chiave non chiede più anche che il telefono sia
  sbloccato: su alcuni telefoni il Keystore credeva il telefono bloccato mentre era aperto, e rifiutava subito perfino
  una chiave nuova. Se Erevos continua a dire che il telefono non gli ha lasciato usare la chiave, apri con la tua
  password e spegni e riaccendi una volta lo sblocco con impronta o volto: la nuova chiave nasce senza quella regola. Fino ad allora, riavviare il telefono lo risolve per un po’. Quando il telefono rifiuta una chiave fatta prima, come dopo Smart Lock, Erevos propone **Rinnova la chiave** dopo la tua password: un tocco, il telefono chiede una o due volte l’impronta o il volto, e la nuova chiave funziona ogni volta; ciò che apre resta uguale.
- **Quale volto:** un volto conta solo dove Android considera forte il suo sblocco con il volto, come sul Pixel 8 e
  successivi; altrove vale l’impronta.
- **Le password sbagliate** vengono contate come prima: un’impronta non cambia il conteggio.
- **Non su computer o sul web:** è offerta solo su Android. Disattivare il blocco disattiva anche questa.

**Perché:** un dito è più facile da forzare di una password, e chiunque abbia un dito o un volto che il telefono
conosce potrebbe usarlo, quindi non apre mai lo spazio di una seconda password o le chat nascoste. Attivata in un altro
spazio, conserva una chiave che non apre nulla, della stessa forma, così quello che è salvato non mostra in quale
spazio è stata attivata.

## Seconda password {#second}

Se qualcuno ti costringe ad aprire Erevos, inserisci la seconda password invece della tua. Apre un Erevos separato e
vuoto, con contatti, server e aspetto propri. Le tue vere chat restano nascoste, e niente nell’app mostra che
esistono.

1. Con il blocco con password attivo, tocca **Imposta la seconda password**.
2. Scrivila due volte e tocca **Salva**. Deve essere diversa dalla tua password.

- **L’aspetto:** il secondo spazio parte con l’aspetto dello spazio in cui è stato impostato, così non si nota.
- **Una alla volta:** impostare di nuovo una seconda password sostituisce quella precedente. **Rimuovi la seconda
  password** la rimuove.
- **Dalla ricerca:** in uno spazio aperto, scrivi la password di un altro spazio in **Cerca nelle chat** e premi
  Invio: lo spazio aperto si chiude, senza che ne resti nulla, e si apre l’altro, come con **Blocca ora** e la sua
  password. Ci mette lo stesso tempo qualunque cosa scrivi, quindi il tempo non mostra se c’è un altro spazio. Una
  password sbagliata, o quella dello spazio aperto, è solo una ricerca; la password di panico funziona solo nella
  schermata della password.
- **Spostarci una chat:** nei **Dettagli** di una chat, tocca **Sposta in un altro spazio**, scrivi la password
  dell’altro spazio e tocca **Sposta**. La chat ci va con i suoi messaggi, nome, immagine e aspetto, e le chat importate
  in essa, cifrata con la chiave di quello spazio, e quello spazio resta chiuso. Il codice di sicurezza resta lo stesso,
  e al suo telefono viene detto subito di scrivere lì d’ora in poi. La voce si vede in ogni spazio, e la password viene
  provata come nella ricerca: una sbagliata, o quella dello spazio aperto, non sposta nulla. Una chat con qualcuno con
  cui l’altro spazio ha già una chat sua resta dov’è. Chi legge l’altro spazio con uno strumento forense potrebbe capire
  che la chat viene da altrove: il suo contatto la conosce ancora con la chiave di questo spazio.
  Se quello spazio non ha ancora un server, Erevos offre quello di questo spazio: **Sposta con il server di questo
  spazio** sposta la chat e dà a quello spazio questo server da tenere, e il server può allora capire che entrambi gli
  spazi sono su un solo telefono.
- **Discrezione:** per privacy, l’app non mostra mai se è impostata una seconda password. Nella web app con le
  notifiche ad app chiusa attive, il numero sull’icona di Erevos resta finché Erevos è chiuso: se non corrisponde allo
  spazio che apri, può lasciarne intuire un altro (**Numero sull’icona** lo disattiva).{~ Su Android, anche ciò che la
  fotocamera ha scattato con Erevos bloccato può lasciar intuire un altro spazio finché aspetta il suo: vedi
  **Fotocamera prima della password** in [Raccolta](#collection).}

## Riempi il secondo spazio {#second-fill}

Uno spazio che si apre con la seconda password e non contiene nulla può sembrare fatto solo per essere mostrato. Pochi
minuti lo fanno sembrare usato:

1. **Persone:** aggiungi qualche contatto reale con cui non ti dispiace essere visto, e scrivigli ogni tanto: una chat
   senza messaggi, o con tutti di un solo giorno, salta all’occhio.
2. **L’aspetto:** cambialo un po’, come fa chiunque: lo sfondo, i colori, il tuo nome.
3. **Un server:** dagliene uno suo, come al primo spazio{~, e metti qualche foto nella sua Raccolta}.
4. **Usalo:** aprilo ogni tanto, così i suoi messaggi più recenti non sono tutti vecchi.

- **Niente che porti all’altro:** non gli stessi contatti, nessuna chat che parli di un altro spazio, nessuna password
  scritta dentro.
- **Spostarci una chat** (vedi [Seconda password](#second)) lo riempie subito, con ciò che questo dice a uno strumento
  forense.

**Perché:** chi ti costringe ad aprire Erevos e lo trova vuoto può non crederci; a uno che sembra vissuto, sì.

## Chat nascoste {#hidden}

Ogni spazio ha 4 posti per chat nascoste, ognuno aperto solo con il suo PIN, e non appaiono mai tra le tue altre
chat. Non c’è nessun pulsante per loro da nessuna parte. Ogni posto può contenere una chat o più, quindi 2 spazi hanno
8 posti.

**Perché:** ogni posto ha già un suo PIN, quindi una chat da sola in un posto ha una sua chiave, e un posto può anche
contenere più chat sotto un unico PIN. Il numero di posti è fisso per due motivi:

- **Perché non si veda niente.** Tutti e 4 i posti esistono dal primo avvio, riempiti di dati casuali finché non sono
  usati. Chi ti costringe ad aprire il telefono, o copia quello che conserva, non può capire se hai chat nascoste, né
  quante. Con una chiave per ogni chat, i file sigillati crescerebbero a ogni nuova chat nascosta, e rivelerebbero
  quante sono.
- **Perché resti veloce.** Un PIN scritto nella ricerca viene provato su ogni posto, e ogni tentativo è lento di
  proposito (Argon2id, che richiede molta memoria e tempo, così i PIN non si possono indovinare velocemente). Con 4
  posti l’apertura resta breve e richiede sempre lo stesso tempo, così nemmeno il tempo dice quanti sono usati.

Il numero si può aumentare in seguito senza perdere nulla, al prezzo di un’apertura un po’ più lenta; diminuirlo
cancellerebbe quello che contengono i posti tolti.

1. Inizia un posto in uno dei due modi: in **Impostazioni** → **Privacy e sicurezza** → **Chat nascoste**, scegli da
   **Posto 1** a **Posto 4**, tocca **Imposta il PIN delle chat nascoste**, scrivilo due volte e tocca **Salva**;
   oppure apri i **Dettagli** di una chat, tocca **Sposta nelle chat nascoste**, scrivi un PIN di 6 o più caratteri (un PIN nuovo ne richiede sei; uno impostato prima apre ancora),
   tocca **Nuove chat nascoste**, scegli un posto, poi **Crea e sposta**. Ricorda quali posti usi: per privacy, Erevos
   non può dire quali sono liberi.
2. Per aprirle, scrivi il PIN in **Cerca nelle chat** nella schermata principale e premi Invio (il tasto di ricerca
   della tastiera). Oppure tieni premuto **Aggiungi un contatto** per un attimo: si apre un campo per il PIN, con una breve vibrazione su Android, uguale in ogni
   spazio; scrivilo e tocca **Apri**. Apre solo il posto con quel PIN. Un PIN sbagliato è solo una ricerca, o chiude
   solo il campo: non succede nulla.
3. Si aprono con il titolo **Chat nascoste**, con **Contatti** e **Cambia PIN** in alto, ed elencano le loro chat e i
   loro gruppi come la schermata principale elenca i tuoi: dai più recenti, ognuno con l’ultima cosa detta, quando, e
   quanti messaggi non sono letti. Toccane una per aprirla. La freccia indietro le chiude.
4. Per spostare un’altra chat in un posto, apri i suoi **Dettagli**, tocca **Sposta nelle chat nascoste**, scrivi il
   PIN di quel posto e tocca **Sposta**. La
   chat lascia il tuo elenco con i suoi messaggi, nome, immagine e aspetto, e le chat importate in essa, e il suo codice
   di sicurezza resta lo stesso. Al suo telefono
   viene detto subito di scrivere alle chat nascoste d’ora in poi; un messaggio che invia proprio in quel momento
   potrebbe non arrivare.
5. Per riportare una chat tra le chat dello spazio, aprila nelle chat nascoste, poi i suoi **Dettagli**, tocca
   **Riporta nelle mie chat** e **Sposta**. Va con i suoi messaggi, nome, immagine, aspetto e chat importate, e al suo
   telefono viene detto dove scrivere.

- **Una chat, ovunque sia:** una chat spostata nelle chat nascoste resta l’unica chat che hai con loro, con la stessa chiave. Se li aggiungi di nuovo alle tue chat, scrivono solo lì, e la chat nascosta non riceve più nulla da loro; se la riporti indietro mentre hai già una chat con loro lì, le due diventano una, ed Erevos chiede prima. Per una chat nascosta separata dall’altra, aggiungili dall’interno delle chat nascoste: ha una chiave propria. Nei gruppi in cui siete allora insieme appaiono con il nome che usano nel gruppo e non vengono suggeriti come contatto: la loro riga sembra quella di un membro sotto cui hai toccato **Non serve**.
- **Server, Nostr e telefoni vicini:** le chat nascoste hanno una loro coda sul server e le loro chiavi. Mentre sono
  aperte, o ricevono da chiuse, raggiungono anche il telefono di un contatto vicino, come le tue altre chat (vedi [Chat
  con un telefono vicino](#nearby)), ma altri telefoni non le portano mai, e non passano mai via LoRa{~ né via SMS}. Senza server, il loro link di contatto dice dove leggono su Nostr, con una chiave solo di quel
  posto, e i testi vanno lì, come da un telefono senza server; foto, messaggi vocali, chiamate e gruppi hanno bisogno di
  un server. Mentre sono chiuse, i loro messaggi aspettano sul server, o su Nostr per due giorni, a meno che **Ricevere
  da chiuse** non sia attivo.
- **Ricevere da chiuse:** un interruttore in cima a ogni posto. Se è attivo, le sue chat nascoste ricevono come le tue
  altre chat mentre lo spazio è aperto, qualunque schermata sia visibile e con Erevos in background: i loro contatti
  vedono subito che un messaggio è arrivato, una notifica dice solo «New message», su Android una chiamata squilla con
  «Incoming call» e senza nome (sulla schermata della chiamata, **Rispondi** la prende senza PIN, su una schermata senza nome né volto, e le chat nascoste restano chiuse{+ (una chiamata Matrix chiede prima il PIN, perché la sua schermata mostra i nomi)}; il piccolo segno, il PIN e **Connetti** le aprono e rispondono lì), e un promemoria della loro Chat con me stesso mostra una notifica che dice solo
  **Reminder**. Allora viene letto anche quello che arriva loro tramite Nostr{+, e i loro account Matrix, XMPP e Nostr
  restano collegati (vedi sotto)}. Una chiamata che è finita prima che le aprissi, o ha squillato troppo a lungo, appare
  come persa. Niente di loro appare da nessuna parte finché il PIN non le apre. Un nuovo posto parte con questo attivo;
  i posti impostati prima restano com’erano finché non lo attivi. Per questo, la chiave del posto è conservata
  crittografata con lo spazio, tra una chiave casuale per ogni altro posto, così aprire lo spazio non mostra quali posti
  ricevono, o sono impostati. Ma chi apre lo spazio e copia quello che il telefono conserva potrebbe aprire anche quel
  posto, senza PIN: il PIN allora le tiene nascoste a chi ha in mano il telefono, non a uno strumento forense. Se è
  disattivato, la loro chiave è solo dietro il PIN, e i loro messaggi aspettano sul server finché non le apri. I backup
  conservano l’interruttore.
- **Punto per i non letti:** con **Ricevere da chiuse** attivo, un interruttore sotto (spento a meno che non lo
  accendi). Acceso, finché una delle chat o dei gruppi del posto ha un messaggio non letto{+, o una delle sue chat
  Matrix, XMPP o Nostr ne ha avuto uno dall’ultima volta che lo hai aperto}, un piccolo punto compare sulla lente di
  **Cerca nelle chat** nella schermata principale: mai quanti, né dove. Se ne va appena li leggi. Chi vede le chat
  dello spazio lo vede anche lui, e può intuire che ci sono chat nascoste. I posti che hanno solo **Avvisa quando
  arriva un messaggio** non hanno il punto: l’interruttore dovrebbe stare dove lo spazio può leggerlo.
- **Luce o punto sulla schermata di blocco:** con **Ricevere da chiuse** e il blocco a password attivi, altri due
  interruttori, ognuno spento a meno che non lo accendi, dicono sulla schermata di blocco che una delle chat o dei
  gruppi del posto ha un messaggio non letto. **Luce sulla schermata di blocco** cambia colore alla luce dietro il
  logo e la fa venire da destra: un estraneo non vede nulla di strano, ma chi conosce bene Erevos può intuirlo.
  **Punto sulla schermata di blocco** mostra un piccolo punto accanto a **Sequenza**, ben visibile a chi guarda il
  telefono bloccato. Nessuno dei due dice quanti, né dove, ed entrambi se ne vanno appena li leggi. Uno screen reader
  dice il punto, non la luce. Dopo che Erevos o il telefono è ripartito, non mostrano nulla finché non apri Erevos una
  volta con la sua password.
- **Si chiudono da sole** appena Erevos è stato in background per più di 30 secondi, come si riblocca il PIN di una
  chat, ma non durante una chiamata, né mentre scegli una foto o un file per loro o scatti una foto.
- **Mentre sono aperte,** un messaggio che arriva fa sentire il suono dei nuovi messaggi, come nelle tue altre chat.
  Con Erevos in background prima che si chiudano, una notifica dice «New message» solo se **Ricevere da chiuse** o
  **Avvisa quando arriva un messaggio** è attivo per quel posto.
- **Come le tue altre chat:** quello che non può partire ora aspetta, segnato **In attesa**, solo tramite il loro
  server, o Nostr senza server (vedi **In attesa** in [Chat tramite un server](#relay)), **Invia più tardi** funziona come
  lì, e una chat esportata da un’altra app si può importare nei dettagli di una chat nascosta (vedi [Chat
  importate](#import)). Anche lì si può aggiungere un contatto da una foto del suo codice QR, scattata o scelta mentre
  restano aperte. Ogni posto ha la sua **Chat con me stesso**, prima nel suo elenco (vedi **Chat con me stesso e
  promemoria** in [Per iniziare](#start)).
- **Gruppi:** **Nuovo gruppo**, sotto il loro elenco, crea un gruppo con i loro contatti, come nella schermata
  principale (vedi [Chat di gruppo](#groups)), e appare nel loro elenco tra le loro chat. I suoi membri sono solo
  contatti di quel posto, e uno che aggiungi come contatto da lì diventa un contatto di quel posto. Quello che vi si
  scrive passa solo dal server del posto, a una sua coda lì, mai a un telefono vicino; mentre il posto è chiuso viene
  letto solo con **Ricevere da chiuse** attivo, e **Avvisa quando arriva un messaggio** non lo conta. Le sue chiamate
  squillano solo mentre le chat nascoste sono aperte: una avviata mentre sono chiuse appare come persa. Un gruppo lì
  non ha un PIN suo, e nessuno è pubblico.
- [+] **Matrix, XMPP e Nostr:** sotto il loro elenco, **Matrix**, **XMPP** e **Nostr** aprono le schermate di quelle
  reti (vedi [Matrix](#matrix), [XMPP](#xmpp) e [Chat con altre app Nostr](#nostr-chats)) per account propri delle chat
  nascoste, a parte quelli dello spazio: un account Matrix e uno XMPP a cui accedere, e una chiave Nostr. Gli accessi e
  la chiave sono tenuti cifrati con la chiave delle chat nascoste, e niente di essi si vede fuori dalle chat nascoste:
  le loro chat stanno solo nell’elenco delle chat nascoste, e non aggiungono nulla al numero sull’icona di Erevos né
  all’elenco della schermata principale. Gli account si collegano mentre le chat nascoste sono aperte, e anche da chiuse
  se **Ricevere da chiuse** è attivo, come ricevono le chat nascoste stesse: allora un messaggio lì mostra una notifica
  che dice solo «New message», e su Android una chiamata Matrix o XMPP squilla con «Incoming call» e senza nome, e si
  risponde con il PIN come per le loro altre chiamate; una a cui non si risponde in tempo appare come persa, e così
  anche una chiamata di gruppo XMPP che arriva mentre sono chiuse. Se è disattivato, gli account si collegano solo
  mentre le chat nascoste sono aperte, e da chiuse non arriva niente. Le loro chat chiamano come quelle dello spazio,
  dall’account proprio delle chat nascoste; una chiamata a esso, mentre le chat nascoste sono aperte, squilla con la
  suoneria del telefono, o con quella propria della chat, e restano aperte finché non finisce. Un loro account Matrix
  non ha **Avvisa dei nuovi messaggi**.
- **Dispositivi collegati:** sotto il loro elenco, **Dispositivi collegati** collega queste chat nascoste per conto
  loro allo stesso posto su un computer o in un browser, dall’interno, a parte dallo spazio e dai suoi dispositivi
  collegati: le loro chat, i messaggi e i loro account vanno lì, e niente di questo si vede nello spazio (vedi **Le
  chat nascoste e le seconde password** in [Dispositivi collegati](#devices)). Non collegate, sono solo su questo
  telefono.
- **Le anteprime dei link** hanno un loro interruttore nei dettagli di una chat nascosta, per tutte le chat di quel
  posto, disattivato finché non lo attivi (vedi **Anteprime dei link** in [Chat tramite un server](#relay)).
- **Avvisa quando arriva un messaggio** (Android): in cima a un posto mentre **Ricevere da chiuse** è disattivato. Se
  lo attivi, mentre il posto è chiuso una notifica dice solo «New message», o quanti ne sono arrivati, come per le
  altre chat, con Erevos in background o visibile, ogni messaggio
  una volta, anche quando Erevos è stato chiuso e riavviato; quello che è arrivato mentre il posto era aperto non ne fa
  nessuna dopo che si chiude. Che un tuo messaggio gli sia arrivato o sia stato letto, la scrittura in corso e le nuove
  chiavi non ne fanno, né una chiamata che ha squillato (vedi **Fai squillare le chiamate quando sono
  chiuse**); una che non ha squillato conta come messaggio. Un messaggio o un’eliminazione che altri telefoni {=Erevos}
  hanno portato al server (vedi **Trasportati da altri telefoni** in [Chat con un telefono vicino](#nearby)) non può dire
  che cosa porta, perché i telefoni che lo portano non devono saperlo: conta come messaggio, quindi anche
  un’eliminazione mostra «New message», e il primo messaggio di una chat può contare per due; e uno inviato senza suono
  suona come al solito (vedi **Invia senza suono**). Richiede **Ricevi e squilla** e **Avvisa dei nuovi messaggi** in
  **In background**, cosa che l’interruttore dice quando non sono attivi, e un server che aspetta (dal 18 ottobre 2026
  in poi); uno di prima del 23 ottobre
  2026 può solo dire che qualcosa aspetta, quindi allora appare «New message» anche per questo, una volta finché non
  apri quel posto. Per questo, lo spazio tiene una coda sul server per ciascuno dei suoi 4 posti, quelle non in uso
  create per niente sullo stesso server, così aprire lo spazio non mostra né se ci sono chat nascoste impostate né
  quali, purché usino il server dello spazio; al server si chiede solo quanti messaggi sono arrivati, perché li conta dal
  byte che ognuno porta (vedi che cosa vede il server, sopra), mai i messaggi stessi. Chi vede la notifica e non trova
  niente di nuovo nelle tue chat può immaginare che ce ne siano altre. Dopo che hai eliminato o bloccato qualcuno nel
  posto, il primo messaggio di qualcuno di nuovo, dal link di contatto o dal codice QR del posto, non ne fa nessuna:
  si vede quando apri il posto. I backup lo conservano.
- **Fai squillare le chiamate quando sono chiuse** (Android): sotto **Avvisa quando arriva un messaggio**, mentre
  **Ricevere da chiuse** è disattivato. Se lo attivi, mentre il posto è chiuso, con Erevos in background o su qualsiasi
  schermata, una chiamata da uno dei suoi contatti fa squillare il telefono e
  mostrare «Incoming call» senza nome, come una chiamata dalle tue altre chat. Sulla schermata dello squillo, tocca
  **Rispondi** o il piccolo segno, scrivi il PIN e tocca **Connetti** per rispondere; **Rifiuta** ferma lo squillo. Chi
  tocca **Rispondi** senza il PIN non va oltre il campo del PIN. Lo squillo dura circa 45 secondi. Richiede **Ricevi e
  squilla** in **In background**, cosa che l’interruttore dice quando non è attivo, e un server che aspetta, e usa una
  sua coda sul server per ciascuno dei 4 posti, quelle che non squillano create per niente sullo stesso server, come per
  la notifica dei messaggi qui sopra, così aprire lo spazio non rivela nulla. Chi chiama fa solo squillare una coda lì;
  la chiamata stessa aspetta sulla coda della chat finché il PIN non la apre. Un contatto che hai eliminato può ancora
  farlo squillare, ma la chiamata non può mai collegarsi. Una chiamata fatta da un computer collegato squilla solo
  mentre le chat nascoste sono aperte. I backup lo conservano.
- **Dalla schermata di blocco, con una sequenza:** con il blocco a password attivo, apri le chat nascoste e tocca in
  alto **Sequenza per la schermata di blocco**. Disegna due volte una sequenza di almeno 8 dei 16 punti: la linea si
  vede solo la prima volta, e una facile da indovinare viene rifiutata. Da allora, sulla schermata di blocco tocca
  **Sequenza** e disegnala: quelle chat nascoste si aprono subito, mentre il resto di Erevos resta bloccato, e
  chiudendole torna la schermata di blocco. Il loro PIN resta e funziona come prima.
- **Che cosa mostra la sequenza:** la scheda **Sequenza** è sulla schermata di blocco di ogni Erevos, impostata o no,
  e non dice nulla di chat nascoste. Nessuna linea segue il dito, e una sequenza errata riceve la stessa risposta di
  una disegnata dove non ne è impostata nessuna. Dopo cinque errate, la successiva aspetta 30 secondi, poi ogni volta
  di più, fino a un’ora; la password intanto funziona.
- **Due rischi di una sequenza:** chi ti guarda mentre la disegni può disegnarla anche lui, e il dito lascia sul vetro
  segni che possono tradirla: pulisci lo schermo dopo. Apre queste chat nascoste senza la tua password, quindi non
  metterla dove è troppo. **Togli la sequenza**, nello stesso posto, la toglie.
- **Quando la sequenza non funziona:** dopo che Erevos o il telefono è ripartito, prima serve una volta la password o
  l’impronta. Finché sono aperte solo le chat nascoste, per cambiare il loro PIN o la loro sequenza e per spostare
  chat dentro o fuori bisogna prima aprire Erevos con la sua password. I backup lasciano fuori la sequenza: disegnala
  di nuovo su un telefono nuovo. Con uno screen reader, lo stesso posto imposta un PIN di almeno 6 caratteri per la
  schermata di blocco, da scrivere sotto **Sequenza**. In un browser o su un computer fanno lo stesso i pulsanti **PIN
  per la schermata di blocco** lì e **PIN** sotto i punti.
- **Un nuovo PIN per un posto** (da **Chat nascoste** in **Impostazioni**, o da **Nuove chat nascoste**) lo fa
  ripartire vuoto e sostituisce quello che conteneva. Per tenere le chat e cambiare solo il PIN, aprile e usa **Cambia
  PIN** lì. Ogni PIN deve essere diverso dagli altri e dalla password che apre Erevos.
- **I PIN sbagliati nella ricerca** vengono contati a parte rispetto a quelli della schermata di blocco: dopo cinque,
  le ricerche smettono di provare per un po’, in silenzio, e la schermata di blocco non aspetta mai per causa loro.
- **Un PIN tiene fuori chi prende in mano il telefono,** non chi copia quello che conserva: con uno strumento forense
  su un telefono sbloccato o con root, i PIN si possono provare senza attesa. Ogni tentativo costa Argon2id (molta
  memoria e tempo), ma un PIN di 4 cifre è solo 10.000 tentativi. Se è questo che temi, usa un PIN più lungo, o qualche
  parola.
- **Discrezione:** ogni spazio ha tutti e 4 i posti dall’inizio, quelli non usati riempiti di dati casuali che
  sembrano usati, e la ricerca prova ogni volta ogni posto. Così niente mostra se ci sono chat nascoste impostate, né
  quante.

### Una chat bloccata con un PIN {#chat-pin}

Una chat o un gruppo può avere un suo PIN, a parte le chat nascoste: resta tra le tue chat, ma si apre solo con il suo
PIN.

1. Apri la chat, tocca **⋮** in alto per i suoi **Dettagli**, poi **Blocca con un PIN** (in un gruppo: il nome del
   gruppo in alto, poi **Blocca con un PIN**).
2. Scrivi due volte un PIN di almeno 4 caratteri, poi **Blocco**.

- **Aprirla:** chiede il PIN. Si riblocca appena la lasci, apri un’altra chat, o Erevos resta lontano per più di
  mezzo minuto (come il blocco con password).
- **Dietro il PIN** non si vede niente della chat: nessuno dei suoi messaggi viene disegnato finché il PIN non viene
  scritto, e con il vetro, uno sfondo o la scena propria di uno stile, la schermata del PIN poggia su una brina densa
  che non lascia passare nulla.
- **Nell’elenco** mostra il suo nome con un lucchetto e **Bloccata con un PIN**, niente dei suoi messaggi, nemmeno
  nella ricerca, in **Messaggi importanti** o in **Chat importate**. La notifica dice solo **New message**, come per
  ogni chat.
- **I PIN sbagliati** vengono contati sul telefono, per tutte le chat insieme e a parte rispetto a quelli della
  schermata di blocco: dopo cinque, il tentativo successivo aspetta, ogni volta di più.
- **PIN dimenticato?** Sotto il PIN, dove lo spazio ha una password, **PIN dimenticato?** lo toglie con la password
  che apre lo spazio. Senza una password, niente può riaprirla: eliminare il contatto è allora l’unico modo.
- **Nelle chat nascoste:** una chat che sposti nelle chat nascoste porta con sé il suo PIN, che lì non chiede nulla,
  perché le protegge il PIN delle chat nascoste stesse. Riportata tra le chat, lo stesso PIN chiede di nuovo.
- **Per toglierlo:** **Dettagli** → di nuovo **Blocca con un PIN**, e scrivi il suo PIN.
- **Lo conosce solo questo telefono,** e ogni dispositivo collegato ha il suo. I backup lo conservano.
- [~] **Anche {+su Matrix, XMPP, Nostr e SMS}{-negli SMS}:** {+una chat su Matrix, XMPP o Nostr ha **Blocca con un PIN** in fondo, e }una
  conversazione SMS {-ha **Blocca con un PIN** }sotto la riga **SMS normale**, e funziona allo stesso modo: nell’elenco il suo nome con un
  lucchetto, nessuno dei suoi messaggi nella ricerca, e la password dello spazio toglie un PIN dimenticato. **Blocca
  gli screenshot** è accanto, solo su questo telefono (Android): gli altri non vengono avvisati. Le chat di un luogo
  nascosto non offrono né l’uno né l’altro, perché le protegge il loro PIN e restano fuori dagli screenshot
  finché **Screenshot** è attivo.

**Perché:** alcune chat dovrebbero restare dove sono, ma non aprirsi per chi ha in mano il telefono per un momento. Il
PIN è conservato solo come suo Argon2id, quindi non si può leggere dal telefono, e i tentativi sono lenti. È un blocco
sullo schermo, non una chiave a sé: i messaggi della chat restano crittografati con il resto dello spazio, e chi copia
quello che il telefono conserva mentre lo spazio è aperto potrebbe comunque leggerli. Per una chat che non deve
nemmeno essere vista, usa le chat nascoste.

## Raccolta {#collection}

La Raccolta è un posto cifrato per le tue foto, i tuoi file e le tue cartelle, in ogni spazio e in ogni luogo nascosto, ciascuno con la sua: quella dello spazio si apre solo nello spazio, quella di un luogo nascosto solo in quel luogo nascosto, e nulla sul telefono dice che un luogo ne ha una. La sua icona, due immagini con un minuscolo lucchetto, è nella schermata iniziale a sinistra del lucchetto e in cima alle chat di un luogo nascosto. È un modulo, su Android, nell’app per computer, nell’app web e su Sailfish OS: **Impostazioni** → **Generali** → **Moduli**.

- **Dentro:** schede in alto: le **Foto** in una griglia per mesi, i **Video**, la **Musica**, le **Tessere** (quelle che crei tu e le carte .pkpass) e gli altri **File** in elenchi, ciascuna con sopra le cartelle che ne contengono (**File** anche quelle vuote). **+** scatta una foto con la fotocamera, che va direttamente qui, e nella galleria o su Immich solo se lo attivi (più sotto), porta un file dai file del telefono, fino a 16 GB, cifrato mentre viene letto, senza copia prima, o crea una nuova cartella. Tieni premuto per sceglierne più d’uno, per spostarli, inviarli o eliminarli; tieni premuta una cartella per rinominarla o eliminarla, e i suoi file restano.
- **Cifrata:** ogni file è cifrato con una chiave propria, in pezzi con nomi casuali tra i pezzi delle chat, così nulla sul telefono distingue un file della Raccolta da una foto di una chat. Solo il catalogo proprio della Raccolta, sigillato come le chat, dice qual è quale. La Raccolta resta fuori dagli screenshot e si chiude quando lo spazio si blocca.
- **Chiede di nuovo:** dove lo spazio ha una password, la Raccolta la chiede ogni volta che si apre, e di nuovo quando Erevos è rimasto lasciato per più di 30 secondi, prima di mostrare qualcosa; vanno anche impronta o volto dove sbloccano Erevos. Le password sbagliate contano come nella schermata di blocco. La Raccolta di un luogo nascosto non chiede altro, perché le chat nascoste si chiudono appena lasci Erevos.
- **Da una chat o da un’altra app:** tieni premuta una foto o un file in una chat, poi **Salva nella Raccolta**: viene copiato nella Raccolta del luogo di quella chat. Dalla Condivisione di un’altra app, **Invia a** ha per prima la **Raccolta** e chiede in quale cartella; entra così come è arrivato, già cifrato, quindi non resta mai non cifrato sul telefono. Può arrivare a 16 GB; uno più grande di 200 MB può andare solo nella Raccolta, perché una chat accetta al massimo 200 MB.
- **Fuori dalla Raccolta:** una foto si apre a schermo intero, per scorrere e ingrandire, con **Invia a una chat**, **Salva sul telefono**, **Informazioni** ed **Elimina**. Salvare sul telefono o aprire un file con un’altra app lo porta fuori non cifrato, e Erevos lo dice prima. Inviare a una chat lascia la copia della Raccolta dov’è. Dalla Raccolta di un luogo nascosto i file vanno solo alle chat e ai gruppi di quel luogo nascosto, mai a quelli dello spazio, e la Raccolta dello spazio mai a un luogo nascosto. Scorri, o usa le frecce, per la foto successiva o la precedente; **Presentazione** in alto le mostra una dopo l’altra, ogni 4 secondi, fino a un tocco.
- **Da una chat:** **+** sotto il campo del messaggio, poi **Raccolta**, apre la Raccolta del luogo di quella chat: tocca le foto o i file da inviare, poi **Invia**, e vanno in quella chat.
- **Backup:** un backup contiene la Raccolta insieme al resto del telefono. **Impostazioni** → **Dati e dispositivi** → **Raccolta**, o i tre puntini nella Raccolta, possono lasciare quella Raccolta fuori dai backup fatti mentre è aperta: ogni Raccolta ha la sua scelta.
- **Su un server WebDAV:** nelle impostazioni della Raccolta, **Anche su un server WebDAV** copia i file di questa Raccolta così come sono, sempre cifrati, in una cartella su un server che scegli tu, Nextcloud, ownCloud o qualsiasi server che parli WebDAV: indica l’indirizzo della cartella, un nome utente e, meglio, una password per app, poi tocca **Connetti**; **Prova la connessione** li verifica prima. Ogni spazio e ogni luogo nascosto ha la sua scelta e il suo server; per primo viene proposto il server dei backup. Va solo ciò che non c’è ancora, un pezzo alla volta, mentre il luogo è aperto, e dopo un calo della rete riprende da dove si era fermata; un file eliminato qui viene eliminato anche lì, con la copia successiva. Nient’altro nella cartella viene toccato, nemmeno i pezzi di file che questo telefono non conosce, come quelli di un altro telefono la cui Raccolta, ripristinata da un backup di questo, si copia nella stessa cartella. Ma un file eliminato su un telefono così va via anche dal server, e da ogni telefono che lo ha solo lì: dopo un passaggio, non eliminare nulla nella Raccolta del telefono vecchio. Il server vede solo pezzi con nomi casuali, in una sottocartella dal nome casuale, e non può aprirli. Un telefono a cui manca un file, come dopo un backup ripristinato su un telefono nuovo, lo prende da lì quando lo apre, e tiene solo i pezzi che si aprono con la chiave del file; se il server non lo ha intero, Erevos lo dice subito e tiene ciò che è arrivato. Erevos mostra quanto ne è già arrivato, con **Annulla**: ciò che è arrivato resta, e la volta successiva arriva solo il resto; musica, video, PDF e **Apri con un’altra app** lo recuperano anche loro prima. Finché tutto è copiato, i backup fatti con il luogo aperto possono lasciarne fuori i pezzi, anche dopo un riavvio di Erevos, finché non si aggiunge o elimina un file. Prima di lasciarli fuori, ogni backup chiede al server, e li include se gliene manca qualcuno. Ha un proprio interruttore **Tramite Tor**, disattivato finché non lo attivi: attivo, la copia va solo tramite Tor, qualunque sia l’impostazione Tor dello spazio, quindi il server non vede il tuo indirizzo IP; è più lento e aspetta mentre Tor si avvia. Dove non c’è Tor, nell’app per computer e nell’app web, un server con l’interruttore attivo non riceve nulla. Sotto il server, una riga dice quanto dei file propri di questa Raccolta, cifrati, è lì, e quando l’ultima copia è iniziata e finita; le foto delle chat e i backup non ne fanno parte. Dopo ogni copia Erevos rilegge l’elenco della cartella, e una parte che lì non è intera riparte con la copia successiva. Un file che non è intero né su questo telefono né sul server viene detto per nome dopo la copia: solo un telefono che lo ha ancora può rimandarlo lì, e fino ad allora i backup includono i file di questa Raccolta; se non ce l’ha nessuno, eliminalo dalla Raccolta. **Verifica** guarda senza cambiare nulla: ogni parte è lì, della sua dimensione, e 4 di esse, scelte a caso, vengono scaricate e si aprono con la loro chiave, così si nota una parte che il server ha cambiato o scambiato. **Riporta i file che non sono su questo telefono** scarica subito ogni file che qui non è intero, come dopo un backup ripristinato su un telefono nuovo, con **Annulla**: ciò che è arrivato resta, ed Erevos dice quanti sono tornati e quanti nemmeno il server ha interi.
- **Con Nextcloud, come quello di LPHL:** in quel modulo, e in **Aggiungi un server** dei backup, scrivi l’indirizzo del tuo Nextcloud in **Il tuo Nextcloud** e tocca **Accedi con Nextcloud**: accedi nel browser, come per Fasouli, con Authentik o come vi si accede, e scegli **Concedi accesso**. Erevos riceve una password per app tutta sua e riempie il modulo con la sua cartella nei tuoi file, **Erevos/Collection** o **Erevos/Backups**, creata se manca, accanto a quella di Fasouli, che non legge mai; poi tocca **Connetti**. Quella password si revoca in Nextcloud → Impostazioni → Sicurezza. L’accesso segue l’interruttore **Tramite Tor** del server per cui si fa: attivo, Erevos interroga il tuo Nextcloud solo tramite Tor, ma la pagina nel browser va come sempre.
- **Sui tuoi dispositivi collegati:** nelle impostazioni della Raccolta, **Anche sui miei dispositivi collegati** manda quella Raccolta ai [dispositivi collegati](#devices) del suo spazio o luogo nascosto, e l’interruttore vale per tutti. Un file aggiunto, rinominato, spostato o eliminato su uno lo è su tutti. Le miniature arrivano subito; il file stesso arriva subito sulla stessa Wi-Fi, altrimenti quando lo apri, dal server WebDAV se la Raccolta ne ha uno, o tramite il server fino a 100 MB. Ogni pezzo viene tenuto solo quando si apre con la chiave del file, e un trasferimento interrotto riprende dal pezzo che mancava. Un file viene eliminato altrove solo quando viene eliminato su uno dei tuoi dispositivi, mai perché lì manca. La Raccolta di un luogo nascosto va solo ai dispositivi collegati di quel luogo.
- **Musica, video e PDF:** un PDF si legge pagina per pagina dentro Erevos (Android 11 e successivi), decifrato solo in memoria. Musica e video si riproducono direttamente dai loro pezzi cifrati, mai da una copia: un video a schermo intero (su Android lo schermo resta acceso durante la riproduzione), la musica con le successive della cartella, che continua a schermo spento, con riproduci, pausa, successivo e precedente nella notifica e sulla schermata di blocco del telefono, e lì solo questi. L’elenco continua dopo che lo spazio si è bloccato, a meno che **Ferma la riproduzione quando lo spazio si blocca** sia attivo nelle impostazioni della Raccolta; **Ferma** e il pulsante antipanico lo terminano. La notifica dice solo **In riproduzione**, a meno che **Mostra il titolo nella notifica** sia attivo. **Apri con un’altra app** passa il file mentre viene decifrato, senza copie sul telefono, finché non esci dalla Raccolta; l’altra app può tenerne una sua.
- **Carte:** una carta d’imbarco, un biglietto o una carta fedeltà in un file .pkpass, come le inviano compagnie aeree, locali e negozi per Apple Wallet, si apre in **Tessere** come una carta nei suoi colori, con il suo codice a barre grande su bianco da scansionare e i suoi **Dettagli** sotto; una scaduta, o annullata da chi l’ha emessa, lo dice. Un file .pkpasses mostra le carte che contiene, e **Tieni ciascuna come carta a sé** tiene ciascuna come file a sé. **Aggiorna la carta** chiede a chi ha emesso la carta la sua versione più recente, come un nuovo gate o posto, solo tramite Tor, quindi l’emittente vede che la carta chiede, non il tuo indirizzo IP; la versione nuova prende il posto di quella vecchia, con lo stesso nome. Se Tor non ci arriva, o il server dell’emittente rifiuta Tor, **Diretto** chiede senza Tor, e il server dell’emittente vede allora il tuo indirizzo IP, come fa qualsiasi sito web; finché lo spazio invia tutto tramite Tor, **Diretto** non c’è. Erevos mostra una carta come la descrive il suo file, senza controllare chi l’ha firmata, e la tiene cifrata nella Raccolta. Un codice QR si vede ovunque; gli altri codici a barre (Aztec, PDF417, Code 128) su Android, altrove come testo. Su Android lo schermo resta acceso e alla massima luminosità finché si vede il codice a barre di una carta, perché un lettore lo legga; appena la carta si chiude, lo schermo torna come lo imposta il telefono.
- **Tessere:** la scheda **Tessere** tiene le tessere che crei tu, come una carta fedeltà, una tessera della biblioteca o una carta d’identità, e le carte .pkpass qui sopra. Il **+** di **Tessere**, o **Nuova tessera** nel **+** della Raccolta, ne crea una: dalle un nome, poi **Fotografa il codice a barre** o **Da una foto** legge il codice a barre sul telefono, oppure scrivi il suo numero. Il tipo di codice a barre si trova da solo (**Automatico**: un EAN-13, EAN-8 o UPC-A quando le cifre e la cifra di controllo lo dicono, altrimenti Code 128) o lo scegli tu; **Nessun codice a barre** crea una tessera con solo un numero. Su Android ogni tipo che le carte stampano viene letto e disegnato: EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, Codabar, ITF, QR, Aztec, Data Matrix e PDF417; un’anteprima mostra il codice a barre come sarà. Per tenere i due lati come una sola tessera, come per una carta d’identità, una patente o una tessera sanitaria, aggiungi le foto del suo **Fronte** e del suo **Retro**, con la fotocamera di Erevos, che nessun’altra app vede, o dalle tue foto; anche un codice a barre sulla foto di un lato viene letto, se non è stato ancora dato un numero. Una **Nota** è facoltativa. Non viene tenuto nulla finché non tocchi **Salva**; le foto vengono tenute più piccole, dritte, senza dove e quando sono state scattate. Una tessera aperta mostra il suo nome, il suo codice a barre grande su bianco con il numero sotto, poi le sue foto; su Android lo schermo resta acceso e luminoso al massimo finché si vede, come per una carta .pkpass. **Modifica la tessera** la cambia. In **Tessere** vengono prima le preferite (**Preferito** nel menu, i tre puntini, di una tessera o di una carta .pkpass), poi quelle aperte di più su questo dispositivo, poi le più nuove. Ogni tessera ha un colore ed è una **Tessera da socio**, un **Biglietto** o un **Documento d’identità**, come scegli creandola, con in alto la tessera come apparirà; la riga sopra le tessere ne mostra un solo tipo. La lista è una pila, la prima tessera aperta e le altre sotto, e un codice a barre appare solo quando tocchi la sua tessera; con **Tessere grandi con il codice a barre** nelle impostazioni della Raccolta ognuna appare grande con il suo codice, e chi vede lo schermo vede anche i codici. Un documento d’identità mostra solo la fine del numero: **Mostra il numero** e un tocco su ogni foto mostrano il resto, ogni volta che lo apri. Una tessera è un file della Raccolta (.erevoscard), cifrato come ogni file lì, e va nei backup e sui dispositivi collegati come qualsiasi file. Su un computer e in un browser da una foto si legge solo un codice QR e si disegnano solo codici QR; gli altri codici a barre mostrano lì il loro numero come testo, e il loro numero si può scrivere.
- **Originali nella galleria:** con **Elimina l’originale dalla galleria dopo l’importazione** attivo, una foto o un video scelto dai file del telefono viene eliminato dalla galleria appena è nella Raccolta, dopo che Android ti chiede di confermare. Serve Android 11 o successivo. Se Android non dice quale foto della galleria sia (come da **Recenti** nel selettore di file), l’originale resta ed Erevos lo dice: sceglila da **Immagini** o dalla memoria del telefono.
- **Foto e video:** in **+**, **Fotocamera** è quella di Erevos: foto e video uno dopo l’altro, con flash e fotocamera frontale, direttamente nella Raccolta, e nessun’altra app li vede, a meno che tu non mandi copie fuori (più sotto); una foto non viene mai scritta da nessuna parte, nemmeno per un attimo, e non contiene altro che la sua immagine. Dove il produttore del telefono li offre, come su un Pixel, **Notte** e **Ritratto** stanno accanto a **Foto**: sono del telefono stesso, fatti sul telefono, e niente esce. Un tocco mette a fuoco e regola la luce lì; due dita fanno lo zoom, e i pulsanti sopra lo scatto passano al grandangolo (**0.5×**), a **1×**, **2×** e **5×** dove il telefono li ha. **Chiudi**, o Indietro, subito dopo una foto o un video aspetta che sia salvato e solo allora chiude la fotocamera: niente di ciò che si sta ancora scattando va perso, e se non può essere salvato, la fotocamera resta aperta e dice perché. Dopo 15 secondi la fotocamera si chiude comunque, e ciò che si sta ancora salvando continua a essere salvato. L’immagine riempie tutto lo schermo (la foto o il video tiene esattamente ciò che si vede, nella forma dello schermo), e sopra ci sono pulsanti rotondi di vetro: in alto **Chiudi**, il flash e **Altro**, che dicono il loro nome con una pressione lunga; tra loro, **Tutto cifrato** dice con un tocco che cosa succede a ciò che scatti. **Altro** ha riquadri per la griglia, l’HDR (**Video HDR** per i video, dove il telefono lo riprende), un timer di 3 o 10 secondi, il **Suono dello scatto** (silenzioso dove la legge lo consente) e, per i video, HD, Full HD o 4K, e sotto un cursore **Luminosità**; la regola anche il sole accanto al quadrato della messa a fuoco, trascinato su o giù. Uno scorrimento lungo l’immagine passa alla modalità successiva. Mentre un video registra, in alto si vede un orologio e la luce può restare accesa. In basso a sinistra, **nella Raccolta** conta ciò che hai appena scattato: mai un’anteprima, così con Erevos bloccato non si vede nulla prima della password. **Dalla galleria** porta dentro molte foto e video insieme; con **Elimina l’originale dalla galleria dopo l’importazione** attivo, Android chiede una sola volta per tutti. Le foto HEIC e AVIF compaiono tra le **Foto** (Android mostra HEIC da 9 e AVIF da 12); una che il dispositivo non può mostrare offre **Apri con un’altra app**. Sotto una foto, **Modifica** la ruota di un quarto alla volta e la ritaglia con una cornice che trascini dagli angoli: viene tenuta come nuova foto, e quella originale resta com’era. **Informazioni** dice se una foto o un video dice dove è stato ripreso. Una foto JPEG, PNG, WebP o GIF salvata fuori o aperta con un’altra app esce senza dove e quando è stata scattata né il telefono, a meno che **Le foto escono con luogo e ora** sia attivo nelle impostazioni della Raccolta; un video o una foto HEIC esce così com’è, ed Erevos avvisa prima se nomina un luogo. La fotocamera, la galleria e **Modifica** sono su Android; nell’app desktop e in un browser si vedono anche le foto AVIF.
- **Macro, istogramma e foto di altre fotocamere:** dove il telefono ha una fotocamera posteriore a sé che mette a fuoco più vicino della principale, un tulipano all’inizio dei pulsanti dello zoom è **Macro**: quella fotocamera, quanto più vicino può (non con **Notte** o **Ritratto**); dove non c’è, la fotocamera principale o il suo grandangolo (sotto 1×) mette a fuoco da vicino da sola. **Altro** → **Istogramma** mostra in alto quanto è luminosa l’immagine, scura a sinistra e chiara a destra, così un cielo troppo bianco o ombre troppo nere si vedono prima dello scatto. Su Android, finché la Raccolta è attiva, un’altra app fotocamera (quella del telefono, Open Camera…) può mostrare con Erevos ciò che ha appena scattato: scegli Erevos quando chiede quale app lo mostra. Erevos mostra allora solo quella foto o quel video, anche con il telefono bloccato, e nient’altro del telefono o di Erevos. **Tieni in Erevos, cifrato** chiede di sbloccare il telefono, toglie dove è stato scattato e il telefono (una foto viene ridisegnata e mantiene il suo Ultra HDR da Android 14 in poi; immagine e suono di un video vengono copiati così come sono), lo cifra e propone la Raccolta, dopo la password di Erevos se Erevos è bloccato. Una volta dentro, Android chiede se eliminare l’originale dalla galleria; se dici di no, resta lì. Alcune fotocamere, come quella di Google, mostrano gli scatti solo con la propria galleria. Solo le foto JPEG e i video arrivano così in Erevos: le foto RAW e HEIC restano nella galleria della fotocamera.
- **Ultra HDR, RAW e Pro:** in **Foto**, **Altro** → **Ultra HDR** (attivo se non lo spegni, dove la fotocamera lo produce) conserva in ogni foto quanto erano davvero luminose le sue parti chiare, per gli schermi che mostrano l’HDR; ogni altro schermo la mostra come sempre. **RAW** (dove la fotocamera lo fornisce) conserva ogni foto anche come l’ha vista il sensore, un file DNG accanto alla foto, cifrato allo stesso modo, per un programma di fotoritocco. La fotocamera lo fornisce solo come file, quindi il DNG e la sua foto passano per un attimo non cifrati dalla cache di Erevos; Erevos toglie dal DNG il nome del telefono, l’ora e il luogo. **Pro** (foto e video, dove la fotocamera lo consente) imposta a mano **Sensibilità (ISO)**, **Tempo di scatto** e **Messa a fuoco** con − e +; un tocco su un valore lo rimette in automatico, e ciò che è impostato si vede in alto mentre **Altro** è chiuso. RAW e Pro non si usano mai con **Notte**, **Ritratto** o **HDR**, e Pro si spegne ogni volta che la fotocamera si chiude. Dove il produttore non offre **Notte**, Erevos ha una sua **Notte**: ogni foto è fatta di sei scatti uno dopo l’altro, uniti in uno, con meno rumore e le parti scure un po’ più chiare. Tieni fermo il telefono per i pochi secondi che servono; ciò che si è mosso nel frattempo appare com’era nella più nitida delle sei. Si fa sul telefono, in memoria, senza flash, e niente esce. Dove la fotocamera scatta più di 16 megapixel, una foto **Notte** ha metà larghezza e altezza.
- **Su una TV:** su Android, una foto, un video o una canzone aperti nella Raccolta hanno **Su una TV** in basso. **Cerca TV** trova le TV della stessa rete Wi-Fi che riproducono dalla rete (DLNA, come la maggior parte delle smart TV), senza Google, e quella che tocchi lo riproduce, con **Pausa**, **Riproduci** e **Ferma**. La TV riceve il file decifrato, tramite la rete Wi-Fi, e lo schermo lo dice prima: chi usa la TV, o può vedere quella rete, può vederlo. Erevos lo dà solo a quella TV, con un link che nessuno può indovinare, e dà alla TV Erevos come titolo, mai il nome del file. Si ferma con **Ferma**, quando lo chiudi e quando Erevos si blocca. Anche Ora in riproduzione, per una stazione radio o una canzone, e un video o un canale TV in riproduzione hanno **Su una TV**, in alto o in basso a destra. Una stazione o un canale lo prende questo telefono direttamente da internet e lo passa alla TV come un unico flusso semplice, che le TV riproducono anche senza HLS né https; la stazione vede l’indirizzo IP del Wi-Fi, la TV non riceve mai il suo link, e uno che passa da Tor non viene dato. Un video che la TV forse non riproduce (HEVC o HDR, come girano i telefoni, o non MP4) diventa prima un MP4 normale sul telefono, il che richiede un po’: lo schermo dice a che punto è, con **Annulla**; mentre viene fatta (minuti, per un video lungo) l’intero video è non cifrato nella cache di Erevos, che nessun’altra app può leggere, e se Android chiude Erevos nel frattempo resta lì finché Erevos non si riavvia; una volta pronta, la copia viene cifrata subito e cancellata quando si ferma. Bloccare Erevos o chiudere la schermata lo annulla. Tutto passa direttamente dal Wi-Fi, non da Tor né dalla VPN di Erevos, e Android può fermarlo mentre Erevos è in background.
- **Fotocamera prima della password:** con Erevos bloccato, l’icona della fotocamera e **Fotocamera** sull’icona di Erevos aprono subito la fotocamera, senza password. Ciò che scatta, foto e video, è cifrato mentre lo scatta, per lo spazio aperto per ultimo, e si vede solo dopo la password di quello spazio, nella sua Raccolta; la fotocamera dice quanti scatti ha fatto. Nient’altro si apre da lì, nemmeno ciò che ha appena scattato: la fotocamera bloccata non tiene nessuna chiave che apra qualcosa, così chi ha in mano il telefono può aggiungere a ciò che aspetta, senza vederne nulla. Ciò che è stato scattato per uno spazio non si vede mai in un altro, e ciò che aspetta non è in nessun backup: ripristinare un backup lo cancella. **Apri la fotocamera senza la password**, nelle impostazioni della Raccolta, è attivo finché non lo spegni, ed è di questo telefono, uguale in ogni spazio; spento, l’icona della fotocamera aspetta la password. Attivo, può mostrare che uno spazio esiste: finché qualcosa aspetta uno spazio, sta sul telefono come file che un altro spazio, una volta aperto, lascia lì, e chi vede quell’altro spazio e legge il telefono con uno strumento forense li trova. Dove una seconda password deve restare inosservata, spegnilo. Ciò che aspetta ancora gli altri spazi viene cancellato quando lo spazio della prima password rimuove la sua seconda password o disattiva il suo blocco. Funziona una volta che sul telefono è stato aperto uno spazio con password. Solo su Android.
- **Copie fuori da Erevos:** su Android le impostazioni della Raccolta hanno altri interruttori per ciò che scatta la fotocamera di Erevos, ciascuno spento finché non lo attivi. **Le foto e i video della fotocamera vanno anche nella galleria** mette una copia di ogni foto e video nella galleria del telefono, in una cartella Erevos (Android 10 e successivi); una copia non ancora scritta, come quando Erevos è stato chiuso nel frattempo, viene scritta quando lo spazio o luogo nascosto si riapre. **Le foto e i video della fotocamera vanno anche su Immich** manda ciascuno, così com’è, al tuo server Immich (immich.app): indica il suo indirizzo e una chiave API creata in Immich solo per Erevos, poi tocca **Connetti**. **Anche le foto e i video importati vanno su Immich** fa lo stesso per ogni foto e video che entra nella Raccolta dalla galleria, dai file del telefono o da un’altra app. Vanno uno alla volta finché lo spazio o luogo nascosto è aperto, e di nuovo più tardi quando il server non risponde; il riquadro dice quanti aspettano. Una riga in cima alla Raccolta dice quando uno non è andato, e perché, o che aspettano il Wi-Fi; toccala per queste impostazioni. Aspettano il Wi-Fi, perché un video può consumare buona parte di un piano dati, a meno che tu non attivi **Anche con i dati mobili**; **Invia ora** li invia subito. Con il suo **Tramite Tor** attivo, o con lo spazio in **INVISIBLE**, tutto ciò che va a Immich passa solo per Tor, tranne la pagina di accesso nel browser per **Bloccate** (sotto), e un file oltre 64 MB non va. **Mostra Immich nella Raccolta** aggiunge una scheda **Immich** con le foto e i video di quel server, i più recenti prima: vengono scaricati mentre appaiono e tenuti solo in memoria, e un video si riproduce dal server. Sopra, **Tutto**, **Album** e **Cartelle** scelgono cosa si vede: i tuoi album sul server, compresi quelli condivisi con te, o le cartelle in cui stanno i suoi file, come nelle **Cartelle** di Immich stesso; **Indietro** esce di nuovo. La chiave API ha bisogno per questo di **album.read** e **folder.read**, o di tutti i permessi. **Bloccate**, su Android, mostra le foto e i video che hai bloccato in Immich: accedi con l’email e la password di Immich (**Accedi con email e password**), o con **Accedi nel browser** nella pagina di Immich (con Authentik, o come ti fa accedere il tuo server), poi scrivi il tuo PIN di Immich. Accedi una volta: l’accesso resta per lo spazio, cifrato con la sua chiave, e da allora viene chiesto solo il PIN. L’email, la password e il PIN vanno solo al tuo server, tramite Tor dove tutto ciò che riguarda Immich passa da Tor; il browser non passa mai da Tor, quindi lì Erevos chiede prima. Per il browser, il tuo servizio di accesso deve consentire l’indirizzo app.erevos:/immich-callback (app.erevos.plus:/immich-callback in Erevos+). Il PIN non viene tenuto; uscendo da **Bloccate**, o quando lo spazio si blocca, vengono bloccate di nuovo subito, e Immich lo fa anche dopo 15 minuti. **Esci da Immich** chiude l’accesso, qui e sul server, come il pulsante antipanico; compare tra i dispositivi nelle impostazioni dell’account di Immich, dove puoi anche rimuoverlo. Non nella Raccolta di un luogo nascosto. Ciò che la fotocamera ha scattato prima della password va appena entra nella Raccolta. Queste copie non sono cifrate: nella galleria le vede ogni app che può vedere le tue foto, e anche ovunque la galleria le copi, come Google Foto; su Immich le vedono il server e chi lo gestisce. Nella Raccolta restano cifrate, ed eliminarne una lascia l’altra. In un luogo nascosto, le copie fuori da Erevos possono mostrare che esiste.
- **Nell’app per computer:** su Linux, macOS e Windows la Raccolta funziona anche lì, con i suoi file cifrati nella cartella di Erevos sul computer. **+** porta un file dal computer, cifrato un pezzo alla volta; non c’è la fotocamera. Foto, testi, PDF (nel visualizzatore PDF integrato), musica e video si aprono solo nella memoria di Erevos, mai come copia in chiaro sul disco, fino a 1 GB ciascuno, e musica e video di qualsiasi dimensione, letti un pezzo alla volta dai loro pezzi cifrati mentre suonano; il file si chiude, e la musica o un video si ferma, quando lo spazio si blocca o con il pulsante antipanico. **Salva sul computer** chiede prima, come sul telefono; **Apri con un’altra app** non c’è.
- **In un browser e su Sailfish OS:** l’app web, anche nella schermata iniziale di un iPhone, ed {=Erevos} su Sailfish OS hanno anch’essi la Raccolta. **+** porta un file con il selettore del browser, letto e cifrato un pezzo alla volta, così uno grande non è mai tenuto intero; i suoi pezzi stanno nello spazio di archiviazione del browser, o su Sailfish OS nella cartella di Erevos. Un browser dà a un sito uno spazio limitato: quando finisce, del file non resta nulla, ed Erevos lo dice. Foto, testi, musica e video si aprono solo in memoria, fino a 256 MB ciascuno, e si chiudono quando lo spazio si blocca; un PDF lì non viene mostrato: salvalo per leggerlo con un’altra app. **Salva su questo dispositivo** (su Sailfish OS **Salva sul telefono**) chiede prima; in un browser prende fino a 256 MB, mentre Sailfish OS scrive in Downloads un file di qualsiasi dimensione un pezzo alla volta. In un browser il server WebDAV deve lasciar entrare l’app web, come per i backup; Sailfish OS non ha la copia su WebDAV.
- **Formati:** su Android si riproducono MP3, AAC e M4A, FLAC, Ogg e Opus, WAV, AMR, MP4, MKV, WebM e 3GP, anche un file arrivato senza tipo, riconosciuto dalla fine del suo nome, come spesso arrivano i file da altre app. Nell’app per computer e in un browser, ciò che il browser ne riproduce: né 3GP né AMR.
- **La schermata del lettore:** tocca la barra della musica in riproduzione in basso nella Raccolta, o **Ora in riproduzione** sotto un file di musica, per copertina, titolo, artista e album come li dice il file (altrimenti il suo nome), una barra da toccare o trascinare in un altro punto, precedente, riproduci o pausa e successivo, **Casuale**, **Ripeti** (l’elenco, o il singolo file) e la velocità, da 0.5× a 2×, e l’elenco, con quello in riproduzione segnato: toccane un altro per riprodurlo. Un video, o musica di 10 minuti o più, riparte da dove l’hai lasciato: il punto è conservato nel catalogo della Raccolta, cifrato con esso, da nessun’altra parte del telefono, e solo per questo dispositivo. La notifica e la schermata di blocco mostrano titolo, artista e copertina solo con **Mostra il titolo nella notifica** attivo; altrimenti solo **In riproduzione**.
- **Sottotitoli:** un file .srt o .vtt nella stessa cartella di un video, con il suo nome (film.mkv e film.srt, o film.en.srt), si mostra come i suoi sottotitoli, letto dai suoi pezzi cifrati come il video; **Sottotitoli sì** in alto li toglie, e li rimette.
- **Playlist:** in alto in **Musica**, **Nuova playlist** ne crea una; le canzoni ci entrano dal loro menu (**Aggiungi a una playlist**) o scelte insieme (tienine premuta una, poi **Playlist**). Aprila per riprodurla in ordine o in ordine casuale, spostare una canzone su o giù, o toglierla: resta nella Raccolta. Le playlist sono tenute cifrate con la Raccolta, mai in chiaro.
- **Radio:** la scheda **Radio** contiene stazioni radio via internet, ciascuna dal suo link; **+** lì ne aggiunge una. Solo link https: Erevos non apre http in chiaro, quindi una stazione che ha solo un link http non si può aggiungere. Un link di playlist (.m3u, .pls) viene letto una volta, quando si aggiunge, per il link del flusso stesso; un flusso HLS (.m3u8) suona sul telefono. Una stazione suona come la musica, con la stessa notifica, lo stesso **Ferma la riproduzione quando lo spazio si blocca** e il pulsante antipanico; il titolo che invia si vede nella schermata di riproduzione, e nella notifica solo quando **Mostra il titolo nella notifica** è attivo. Salvo che **Riproduci tramite Tor** sia attivo, più sotto, la stazione, e chi gestisce il suo server, vede l’indirizzo IP del tuo dispositivo mentre suona, come ogni sito, ed Erevos lo dice prima che suoni la prima. Erevos non invia nient’altro a una stazione, e solo «Erevos» come nome. Le stazioni sono tenute cifrate con la Raccolta.
- **Trovare una stazione:** **Aggiungi una stazione** cerca anche in Radio Browser (radio-browser.info), un elenco libero di stazioni a cui chiunque può aggiungere: gli vengono inviate solo le parole che scrivi, quando premi **Cerca**, e vede l’indirizzo IP del tuo dispositivo, come la stazione. Si vedono solo stazioni per cui ha un link https; un tocco ne aggiunge una. Con **Tramite Tor** attivo in **Liste radio e TV**, più sotto, la ricerca passa tramite Tor e Radio Browser non vede il tuo indirizzo IP.
- **Una lista pronta di un paese:** **Aggiungi una stazione** aggiunge anche, con **Aggiungi le stazioni di questo paese**, le stazioni più ascoltate di Radio Browser nel paese che scegli, fino a 100, ognuna con un link https. Radio Browser viene interpellato una volta, quando lo premi, e vede l’indirizzo IP del tuo dispositivo, a meno che **Tramite Tor** sia attivo in **Liste radio e TV**.
- **Una playlist di molte stazioni:** un link di playlist (.m3u, .pls) che nomina molte stazioni le aggiunge tutte, e **Importa un file di playlist** aggiunge le stazioni di un file .m3u o .pls del tuo dispositivo, letto lì e non inviato da nessuna parte. Vengono aggiunte solo stazioni con link https (al massimo 500 da una lista), ed Erevos dice quante ne sono rimaste fuori.
- **Quando un flusso cade:** se il server di una stazione, o un proxy lungo la strada, chiude il flusso, o la rete se ne va per un momento, Erevos richiede la stazione da solo dopo 1, 2, 4… secondi (al massimo 30), finché vuoi ascoltarla, su Android, sul computer e nel browser. Dopo 12 tentativi di fila si ferma e lo dice.
- **TV:** la scheda **TV** tiene canali TV, ognuno con il suo link https, nei gruppi che dà loro la loro lista, con una riga per mostrare un gruppo e una ricerca per nome. Un tocco riproduce un canale a tutto schermo, come un video (su Android lo schermo resta acceso durante la riproduzione), con lo stesso **Ferma la riproduzione quando lo spazio si blocca** e il pulsante antipanico; non c’è una guida ai programmi. Si riproduce su Android, nell’app desktop e in un browser; lì un flusso HLS si riproduce con hls.js, e solo se il suo server lascia che l’app web lo legga.
- **Aggiungere canali:** **+** in **TV** aggiunge una lista dal suo link (.m3u), letta una volta quando viene aggiunta, un file di lista del tuo dispositivo (**Importa un file di lista (.m3u)**), letto lì e non inviato da nessuna parte, oppure un canale dal suo link. Vengono aggiunti solo canali con un link https, ogni link una volta, fino a 15.000 in ogni Raccolta, ed Erevos dice quanti sono rimasti fuori. Tieni premuto un canale per rinominarlo, eliminare lui o tutto il suo gruppo, o mandarlo con **Invia a una chat**, più sotto; anche il menu di una stazione radio ha **Invia a una chat**.
- **Una stazione o un canale in una chat:** **Invia a una chat** lo invia come scheda, a un contatto o a un gruppo, appena si apre la chat. Un tocco sulla scheda lo riproduce lì: la stazione continua nella chat, con **Pausa** e **Ferma** sulla scheda, e il canale riempie lo schermo. Niente parte da solo, e prima del tocco non si chiede nulla al suo server. Quel server l’ha scelto chi l’ha inviato, e vede l’indirizzo IP del tuo dispositivo durante la riproduzione, perciò con **ANONYMOUS** o **INVISIBLE** Erevos lo dice una volta per ogni chat. Con **Riproduci tramite Tor** attivo, più sotto, o in una chat che va solo tramite Tor, si riproduce solo tramite Tor. Quello delle chat nascoste si ferma appena si chiudono. Erevos Lite, un Erevos precedente, un SMS e le chat di altre reti ricevono nome e link come testo.
- **iptv-org:** **Aggiungi canali** offre iptv-org (github.com/iptv-org/iptv), una lista pubblica di canali gratuiti: **iptv-org per paese**, prima la regione del tuo dispositivo, oppure **iptv-org: tutti i canali**, più di 10.000. Il suo server vede l’indirizzo IP del tuo dispositivo quando la lista viene scaricata, e ogni canale quando va in onda, salvo che **Riproduci tramite Tor** sia attivo. Con **Tramite Tor** attivo in **Liste radio e TV**, più sotto, la lista viene scaricata tramite Tor, quindi il suo server non vede il tuo indirizzo IP; ogni canale lo vede comunque quando va in onda, salvo che sia attivo anche **Riproduci tramite Tor**.
- **Cosa vede un canale:** salvo che **Riproduci tramite Tor** sia attivo, più sotto, il canale, e chi gestisce il suo server, vede l’indirizzo IP del tuo dispositivo mentre va in onda, come qualsiasi sito, ed Erevos lo dice prima che vada in onda il primo. I loghi appaiono solo con **Mostra i loghi dei canali** attivo nelle impostazioni della Raccolta, perché anche il server di ogni logo vede il tuo indirizzo IP; altrimenti un’icona della TV. I canali sono tenuti cifrati con la Raccolta.
- **Liste radio e TV tramite Tor:** nelle impostazioni della Raccolta, la scheda **Liste radio e TV** ha **Tramite Tor**, disattivato finché non lo attivi. Attivo, Erevos chiede solo tramite Tor, qualunque sia l’impostazione Tor dello spazio, la ricerca in Radio Browser, una playlist o una lista TV scaricata dal suo link, la lista di iptv-org e i loghi dei canali, quindi i loro server non vedono l’indirizzo IP del tuo dispositivo. È più lento e aspetta mentre Tor si avvia. La riproduzione delle stazioni e dei canali stessi ha un interruttore suo, subito dopo.
- **Riproduci tramite Tor:** su Android le impostazioni della Raccolta hanno anche **Riproduci tramite Tor**, disattivato finché non lo attivi. Attivo, le stazioni e i canali si riproducono solo tramite Tor, quindi né loro né chi gestisce i loro server vedono l’indirizzo IP del tuo dispositivo; se Tor non si avvia, al suo posto non si riproduce niente in modo diretto. È più lento e aspetta mentre Tor si avvia, e un canale TV può tardare a partire o bloccarsi per un momento. Finché lo spazio invia tutto tramite Tor, si riproducono tramite Tor anche se è disattivato. Disattivato, si riproducono in modo diretto: prima che parta il primo, Erevos dice che il suo server vede il tuo indirizzo IP, con un pulsante **Riproduci tramite Tor** che lo attiva e riproduce tramite Tor, e **Vai avanti**, che riproduce in modo diretto. Solo Android li riproduce tramite Tor: altrove, se è attivo, non si riproducono, ed Erevos dice perché; su un computer nemmeno finché lo spazio invia tutto tramite Tor.

**Perché:** certe foto e certi file, un passaporto, un contratto, un’immagine, non devono stare nella galleria per essere letti da qualunque app né viaggiare in una chat. La Raccolta li tiene con la stessa cifratura delle chat, a parte. Quando un file è salvato sul telefono o aperto con un’altra app, è fuori da Erevos, non cifrato.

## Backup {#backup}

Un backup contiene tutto quello che Erevos conserva su questo telefono: ogni spazio, con i suoi contatti, le chiavi
delle sue conversazioni, i suoi messaggi, foto, file, messaggi vocali, chat importate e chat nascoste, {+i suoi account
Matrix, XMPP e Nostr, }la sua Chat con me stesso, il blocco e la password di panico, e le impostazioni che ti seguono su
un altro telefono. Al suo interno ogni spazio resta sigillato con la sua password, e il backup è sigillato di nuovo con
una sua password. Le sue foto, i file e i messaggi vocali vanno in file a parte accanto a lui, di 4 MB al massimo
ciascuno, il cui nome comincia come il suo; un backup automatico usa anche i file di quelli prima: tieni insieme tutta
la cartella. Si trova in **Impostazioni** → **Dati e dispositivi** →
**Backup**.

**Perché:** un telefono si perde, si rompe o si cambia, e nessun server conserva qualcosa di Erevos per riportarlo
indietro: senza un backup, le chat, le foto e le chiavi che contiene se ne vanno con lui. Un backup viene cifrato con
una password tutta sua prima di lasciare Erevos, così il posto che lo conserva non ne legge nulla.

**Un promemoria dopo due settimane:** senza backup da 14 giorni, a mano o automatico, la schermata iniziale dice **Crea
un backup**, con quanti giorni; un tocco apre Backup, **Non ora** lo ripete tra tre giorni. Non su un dispositivo
collegato.

**Un ripristino interrotto:** se Erevos si chiude mentre ripristina un backup (chiuso a forza o con il telefono spento),
il telefono può essere in parte backup, in parte di prima. All’avvio successivo la schermata iniziale dice **Il
ripristino non è finito**: ripristina di nuovo lo stesso backup (un tocco apre Backup). **Non ora** lo ripete
all’avvio successivo. Anche un backup fatto a mano lo chiude.

1. **Crea un backup:** sotto **Crea un backup**, tocca **In una cartella**, scegli una cartella (sul telefono, su una
   scheda di memoria, o in un’app cloud che vi mostra le sue cartelle; su un computer, qualsiasi cartella), scrivi due
   volte una password per il backup (almeno 12 caratteri, o quattro parole) e tocca **Salva**. In un browser il
   pulsante è **Crea un backup**, e il backup e i suoi file vanno al menu di condivisione o nei download: il primo
   subito, ognuno dei successivi dopo un tocco su **Salva**. Mentre si fa, la sua scheda dice cosa fa e a che punto è.
   Poi dice quanto è grande in tutto, con i file accanto, quando è iniziato e quando è finito (l’ora nel suo nome è
   quella dell’inizio), e cosa non contiene: Erevos stesso e ciò che tiene solo per un po’{~, né i file della Raccolta
   che sono interi sul suo server WebDAV, che un ripristino va a prendere da lì, né una Raccolta che tieni fuori dai
   backup}. Su Android e nell’app per computer, Erevos poi lo rilegge dalla cartella, come dopo ogni backup automatico
   (vedi **Controlla i backup** più sotto), e dice cosa ha trovato. Quando ha finito, lo dice una notifica.
   Nel frattempo, su Android, una notifica silenziosa mostra anche a che punto è, con una barra, come per ogni backup che dura più di qualche secondo, automatico o inviato a un server; sparisce quando il backup finisce. Accanto alla percentuale, in Backup e nella notifica, dice più o meno quanto manca al passo in corso. Un backup automatico, o chiesto con **Fai il backup e controlla ora**, mostra la sua barra anche in Backup, anche se lasci la schermata e ci torni.
2. **Backup automatici:** scegli **Ogni 6 ore**, **Ogni giorno** o **Ogni settimana**, poi una cartella e una
   password. Erevos ne fa uno mentre è aperto, appena l’ultimo è più vecchio di così: quando si apre uno spazio, ogni
   15 minuti, e quando passa in secondo piano, prima di bloccarsi; mai senza uno spazio aperto. Ognuno scrive solo le
   foto, i file e i messaggi vocali che sono nuovi rispetto al precedente, e nomina di nuovo i file di quelli prima
   per il resto, così uno ogni 6 ore costa poco. La cartella conserva i 3 più recenti, con ogni file di cui hanno
   bisogno, ed elimina i file di cui nessuno ha bisogno. Uno che è fallito viene ritentato quando si apre uno spazio,
   o un’ora dopo. Sotto ci sono **Fai il
   backup ora**, **Cambia cartella** e **Cambia password**; **Disattivato** li ferma, e quelli fatti restano nella
   cartella. Possono anche andare solo a un server, senza cartella qui: **WebDAV**, al primo avvio, li imposta così,
   ogni giorno, e la loro scheda dice allora **Solo a** e il nome del server, con **Scegli una cartella** per un’altra
   copia a portata di mano. **Smetti di inviare**, per quel server, li ferma anch’esso.
3. **Anche su un server:** un backup può andare anche in una cartella su un server che scegli tu e che parla WebDAV,
   come il tuo Nextcloud. **Aggiungi un server** sotto **Anche su un server**, o **Su un server (WebDAV)** sotto **Crea
   un backup**, chiede l’indirizzo della cartella, un nome utente e, meglio, una password per app solo per Erevos:
   tocca **Connetti**, e il primo backup va lì. Con i backup automatici attivi, su Android e nell’app per computer,
   ognuno va anche lì: il server tiene i 3 più recenti, con ogni file di cui hanno bisogno, e ognuno invia solo ciò che
   è nuovo. Prima di riusare una foto o un file che un backup precedente ha già inviato, ognuno lo rilegge dal server
   per essere sicuro che sia ancora come è stato inviato, quindi scarica anche quelli: con molte foto sono molti dati,
   anche su rete mobile o tramite Tor. Senza di essi, e nella web app, che non fa backup da sé, uno va lì quando lo
   invii, con una password che scrivi ogni volta: **Invia un backup ora**, sotto **Anche su un server**. Sotto **Crea
   un backup**, il pulsante dice allora **A** e il nome del server, e ne invia uno subito; con i backup automatici
   attivi, invia uno di essi, con la loro password, e nessuno nella cartella. Poi Erevos lo controlla sul server (vedi
   **Controlla i backup** più sotto) e dice quanto è grande in tutto e quando è iniziato e finito. Uno inviato con una
   password sua parte intero ogni volta, con ogni foto e file, e il server tiene interi i 3 più recenti: Erevos lo dice
   quando chiede la password, e su Android anche quanto è all’incirca. Spegnere i backup automatici lascia il server,
   per i backup che invii; **Smetti di inviare** lo dimentica, e quelli che ci sono restano. Ogni server ha un
   interruttore **Tramite Tor**, nella sua scheda e nel modulo che ne aggiunge uno, disattivato finché non lo attivi
   (vedi **Su un server** più sotto). Su Android il modulo ha anche **SSH (SFTP)**, per qualsiasi server a cui accedi
   con SSH, senza installarvi altro: scrivi **Server**, **Porta** se non è la 22, **Nome utente** e **Cartella**, che
   deve già esserci, e una **Password**, oppure lasciala vuota e aggiungi la riga sotto **La chiave di questo
   telefono** al \`.ssh/authorized_keys\` di quell’utente sul server. Prima di accedere la prima volta, Erevos mostra
   l’impronta della chiave del server e chiede **È questo il tuo server?**; conserva quella chiave e non invia mai
   nulla, né password né backup, a un server che ne mostra un’altra. Lì va ciò che va via WebDAV: backup cifrati sul
   telefono, con nomi casuali. Per confrontare l’impronta, esegui sul server \`ssh-keygen -lf
   /etc/ssh/ssh_host_ed25519_key.pub\`; la chiave che Erevos vede può anche essere quella ecdsa o rsa, nei file
   accanto. Se accedi con la sola chiave del telefono, ricorda che un telefono nuovo ha una chiave nuova: i pezzi del
   backup dati agli amici restituiscono il server e la sua impronta, ma nulla che acceda, quindi Erevos mostra allora
   la riga del telefono nuovo, da aggiungere prima sul server.
4. **Anche su Google Drive:** su Android, i backup automatici possono andare anche sul tuo Google Drive, in una cartella
   chiamata {=Erevos} che Erevos crea lì, o solo lì. **Accedi con Google**, sotto **Anche su Google Drive**, dice prima che
   cosa Google sa allora, come il **Google Drive** del primo avvio: i backup partono con crittografia e Google non può
   leggerli, ma sa chi sei, vede quando ne arriva uno e quanto è grande, e può consegnarlo se glielo chiedono; in
   INVISIBLE dice anche che l’accesso avviene nel tuo browser, fuori da Erevos, non tramite Tor. La pagina di Google ti
   chiede poi, nel browser, di permettere a Erevos di tenere file nel tuo Google Drive: Erevos accede solo ai file che
   ha creato lì, a nient’altro nel tuo Google Drive. Ogni backup automatico va allora anche lì, inviato e controllato
   come su un server, e la cartella tiene i 3 più recenti. Senza cartella sul telefono e senza server, la loro scheda
   dice **Solo su Google Drive**. **Smetti di inviare** revoca presso Google l’accesso di Erevos, e i backup che ci sono
   restano. Le richieste a Google vanno come dice la scelta Tor dello spazio, come i backup su un server. Non c’è
   nell’Erevos di F-Droid: installato sopra un Erevos che vi inviava backup, non ne invia, lo dice sotto **Anche su
   Google Drive**, e il suo **Smetti di inviare** toglie ancora presso Google l’accesso di Erevos.
5. **Ripristina:** tocca **Ripristina un backup**, scegli il file e scrivi la sua password. Erevos chiede ancora una
   volta, trova i file del backup accanto a lui, o ti chiede di sceglierli, o la loro cartella (per un backup
   automatico, scegli ogni file della cartella, perché alcuni dei suoi file possono cominciare come il nome di un
   backup precedente), poi mette il backup al
   posto di tutto quello che c’è sul telefono, e si apre com’era quando il backup è stato fatto, con le password di
   allora. Se uno dei suoi file manca, è danneggiato o è di un altro backup, Erevos dice quale, e non cambia niente, a meno che tu non scelga di ripristinare il resto senza di esso: allora le foto, i file e i messaggi vocali del telefono restano come sono, e quelli che contiene non tornano. **Ripristina da un
   server** guarda nella cartella in cui vanno i backup automatici, o in una che indichi con nome utente e password, e
   mostra i backup che ci sono, i più recenti per primi: scegline uno, scrivi la sua password, e viene ripristinato
   allo stesso modo, con i suoi file da lì. **Ripristina da Google Drive** fa lo stesso con i backup nella sua cartella
   {=Erevos}, dopo un accesso con Google quando i backup automatici non vanno lì.
   Durante il ripristino, una barra sotto **Ripristina un backup** mostra a che punto è, e su Android anche una notifica silenziosa con una barra, come quando si fa un backup; entrambe spariscono quando Erevos si riapre come lo ha il backup.

- **Conserva la password del backup:** niente apre un backup senza di essa, e nessuno può recuperarla. Senza un blocco
  con password, la password del backup è tutto ciò che lo protegge. Chi ha il file può provarci sopra password alla
  velocità del suo computer, senza un telefono che lo rallenti, quindi una password corta non regge: Erevos non ne
  accetta sotto i 12 caratteri.
- **I backup automatici conservano la loro password sul telefono,** così non serve una password ogni volta. Chi apre la
  loro cartella ha comunque bisogno delle password degli spazi per leggere le chat.
- **Cosa occupa spazio:** su Android, **Misura** in **Cosa occupa spazio** mostra quanto spazio occupa Erevos sul telefono, per tipo: {~la Raccolta con |}le foto e i file delle chat, i messaggi vocali, la cronologia delle chat, Tor e i resti di scritture non concluse. Ogni backup automatico contiene tutto questo, così si vede perché è grande. Si guardano solo i nomi e le dimensioni dei file, sul telefono, e non si invia nulla.
- **Avanzi:** foto e file che nessuna chat{~, Raccolta|} o importazione nomina più, come quelli di un'importazione interrotta a metà, restano sul telefono e in ogni backup. In **Avanzi**, scrivi uno alla volta, o più insieme separati da virgole o spazi, il PIN di ciascuna delle tue chat nascoste e la password di ogni altro spazio, poi tocca **Cerca avanzi**: Erevos legge quali file nomina ciascuno di essi e questo spazio, e mostra quanto non ne nomina nessuno. **Eliminali** li elimina, dopo un'altra conferma. Un luogo che non hai aperto lì perde le sue foto e i suoi file: aprili tutti prima. Un file scritto nell'ultimo giorno non viene mai preso{~, e nemmeno ciò che la fotocamera ha scattato con Erevos bloccato finché aspetta il suo spazio}, e i backup già fatti conservano tutto. Prima di contare qualcosa chiede se hai scritto ogni PIN e password: non può sapere se hai chat nascoste o un altro spazio, quindi lo chiede ogni volta, e non conta nulla finché non lo dici.
- **L’ultimo backup confermato:** dove si possono fare backup automatici, la scheda in cima a **Backup** dice quando è stato fatto il più recente che si sa essere lì e dove, che cosa contiene un backup, se è più vecchio di quanto dovrebbe e perché l’ultimo non è riuscito, se è così. **Prova di ripristino** chiede la password dei backup automatici, come farebbe un ripristino, controlla che sia quella giusta, poi rilegge il backup più recente da ogni posto e lo apre, come **Controlla ora**. Niente di ciò che Erevos conserva cambia: ti dice che ricordi ancora la password e che il backup si apre, prima del giorno in cui ti servirà. La scheda dice anche se quel backup è stato riletto da quando è stato fatto: uno che c’è non è ancora uno che si sa che si apre. **Fai il backup e controlla ora** ne fa uno e lo rilegge; ciò che ha trovato l’ultima **Prova di ripristino** resta scritto. Gli altri luoghi dei backup e lo spazio occupato sono in **Più scelte**.
- **Un server che non dice nulla:** Erevos aspetta circa tre minuti un segno di vita, di più per un file in viaggio e tramite Tor, poi lo lascia, lo dice nella scheda e riprova più tardi. Un ripristino non aspetta un backup automatico in viaggio verso un server: si ferma lì, e viene rifatto un’altra volta.
- **Controlla i backup:** dopo ogni backup in una cartella, automatico o fatto a mano, su Android e nell’app per computer, Erevos lo rilegge dalla cartella: si apre con la sua password, ogni parte che nomina c’è, della sua dimensione, e due parti scelte a caso vengono lette per intero. Nella cartella di un’app cloud, forse quell’app sta ancora inviando il backup al suo server mentre Erevos lo legge: allora un controllo che non lo trova intero guarda di nuovo alcune volte nell’arco di circa quattro minuti. Dopo un backup fatto a mano, **Controlla di nuovo** sotto ciò che ha trovato il suo controllo guarda ancora una volta, finché il suo spazio resta aperto. Di un server guarda allora solo l’elenco: il backup e ogni parte che nomina ci sono, ognuno della dimensione con cui è stato inviato, quindi non si scarica nulla. **Controlla ora** scarica anche il backup più recente del server e dieci sue parti. Una parte mancante o danneggiata appare in rosso: fai un backup ora, poi controlla di nuovo. **Controllo completo della cartella** legge per intero ogni parte lì e la confronta con lo SHA-256 che il backup ha annotato per essa: qualche minuto con molti GB, e nulla lascia il telefono. Quando un file di Erevos sul telefono c’è e non si può leggere, la schermata iniziale dice **Una parte di ciò che Erevos conserva non si può leggere**: niente viene salvato sopra e nessun backup automatico parte finché non ripristini un backup o tocchi **Ricomincia da vuoto**, che mette da parte il file danneggiato e non elimina nulla. Una pagina di messaggi danneggiata viene segnalata solo dentro lo spazio, o le chat nascoste, a cui appartiene.
- **Su un server:** il backup che va lì è sigillato con la sua password come gli altri, e quella password non lascia
  mai il telefono, quindi il server non può aprirlo. Il suo nome è casuale e il file sembra fatto di byte casuali, di
  una tra poche dimensioni, quindi né l’uno né l’altro dice che è di Erevos né quanto contiene esattamente. Le sue
  foto, i file e i messaggi vocali vanno come caricamenti a parte, tutti della stessa dimensione, ognuno anche con un
  nome casuale e sigillato con la password del backup, legato a quel backup e al suo posto in esso, così nessuno può
  essere scambiato, tolto o preso da un altro backup senza che si veda; il server tiene ognuno finché ne ha bisogno
  uno dei backup che conserva, e poi lo elimina. I loro nomi sono lunghi quanto quello del backup, ma la loro dimensione li distingue da esso, quindi il server può contarli, e sapere così più o meno quanto contiene il backup. Quello che un backup interrotto ha lasciato lì viene eliminato prima che parta il successivo, così un server rimasto senza spazio ne ha di nuovo. Un file che il server tiene bloccato, come può fare Nextcloud fino a un’ora dopo aver interrotto un caricamento durato più di quanto consente, va subito con un altro nome; solo una cartella che tiene bloccati tutti i nomi ferma il backup, ed Erevos lo dice. Il server vede comunque il tuo account, quando ne arriva uno e più o meno quanto è grande. Su Android, i backup ci vanno come
  dice la scelta dello spazio in **Impostazioni** → **Server e reti** → **Tor**{+, come Matrix}: con **Tutto** solo
  tramite Tor, così il server non vede l’indirizzo del telefono; con **Messaggi** tramite Tor appena Tor è pronto, e
  direttamente mentre Tor parte o quando fallisce; con **Niente** direttamente, e il server vede l’indirizzo del
  telefono. Un backup aspetta prima fino a due minuti che Tor parta, e **Anche su un server** dice da dove passa ora.
  Nell’app per computer li invia l’app stessa, non la sua pagina, perché una pagina non può raggiungere un server
  così; nella web app li invia il browser, che raggiunge solo un server impostato per far entrare la web app (CORS),
  cosa che Nextcloud di suo non fa. Nessuna delle due ha Tor per questo: finché uno spazio invia **Tutto** tramite
  Tor, da lì non ne parte nessuno. Nella web app la password del server è conservata nel browser, sigillata con una
  chiave che il browser non dà fuori. **Ripristina da un server** scarica quello che scegli allo stesso modo, tramite
  Tor come dice lo spazio, e lì non scrive nulla; una password scritta per questo serve solo a quel ripristino e non
  viene conservata. Tramite Tor nessun file di un backup di più di 64 MB arriva, e direttamente nessuno di più di 100 MB, il
  massimo che Erevos accetta in un download: allora scarica il backup e i suoi file dal server e tocca **Ripristina
  un backup**. Un Erevos precedente a questa versione non apre un backup così. Google Drive non è uno di questi server: ha
  un posto suo, **Anche su Google Drive** più su, perché Google lega i backup al tuo account.
  L’interruttore **Tramite Tor** di ogni server, disattivato finché non lo attivi, ha la precedenza sulla scelta dello
  spazio per quel server: attivo, i suoi backup vanno solo tramite Tor, qualunque sia l’impostazione Tor dello spazio,
  e aspettano che Tor si avvii, quindi il server non vede l’indirizzo del telefono. **Ripristina da un server** e il
  modulo che aggiunge un server hanno lo stesso interruttore, e l’accesso con Nextcloud segue l’interruttore del
  server per cui si fa: la pagina nel browser va come sempre. L’app per computer e l’app web non hanno Tor: un server
  con l’interruttore attivo non riceve nulla da lì. I pezzi del backup che dai agli amici ([Pezzi del backup presso
  amici](#backup-pieces)) non portano l’interruttore.
- **Cosa contiene un backup:** una volta che la sua password apre un backup, e prima di **Sostituisci tutto**, Erevos
  dice cosa c’è dentro: quando è stato fatto, quanto è grande con le sue foto, i file e i messaggi vocali{~, e quanti
  SMS e chiamate del telefono contiene|}. Uno fatto su questo telefono lo dice, a meno che Erevos non vi sia stato
  reinstallato nel frattempo, come dopo una formattazione del telefono. Dice anche che quello che è stato scritto dopo
  non c’è, così un backup più vecchio delle tue chat non viene rimesso a tua insaputa. Degli spazi al suo interno non si
  dice nulla: ognuno è ancora cifrato con la propria password, e nulla dice quanti siano. Un backup tiene, cifrato con
  il resto, quando è stato fatto; uno di prima di questa versione lo dice solo se lo dice il nome del suo file
  (erevos-backup-2026-11-30-0501…), e un Erevos più vecchio non ne tiene conto.
  Prima di **Sostituisci tutto** dice anche, in tre brevi elenchi, che cosa torna, che cosa ricomincia o si ricollega
  e che cosa non torna, per ogni parte di Erevos e per ciò che contiene questo backup.
- **Le chat proseguite dopo il backup:** il ripristino rimette le chiavi di ogni conversazione com’erano allora. I
  messaggi arrivati dopo il backup e già letti non ci sono. Una conversazione proseguita dopo il backup smetterebbe di
  aprire i nuovi messaggi, quindi ogni chat ripristinata, quella dello spazio e quella di ogni posto nascosto quando si
  apre, avvia da sola e in silenzio una nuova conversazione con ogni contatto, dalle chiavi più recenti che le ha dato,
  e il suo {=Erevos} prosegue in essa. I tuoi messaggi che hanno ancora un solo segno (✓) ripartono da soli: i due telefoni
  inviano di nuovo, una volta, i propri messaggi delle ultime due settimane che hanno ancora un ✓, e l’altro telefono
  mostra ciascuno una volta sola, anche se lo aveva già. Non vengono inviati di nuovo i messaggi programmati per dopo, i
  messaggi di sicurezza e le foto da vedere una volta. Lo stesso accade ogni volta che i messaggi di un contatto
  smettono di aprirsi su questo telefono, per esempio perché ha rimesso un backup più vecchio: Erevos avvia da solo e in
  silenzio una nuova conversazione cifrata con lui, al massimo una volta all’ora, e i messaggi già nella chat restano
  come sono. Nelle chat nascoste, quando il server non è raggiungibile, il primo messaggio della nuova conversazione
  passa anche dai server Nostr del contatto. Una chat spostata dallo spazio nelle sue chat nascoste avvia la sua nuova
  conversazione con la chiave dello spazio, così il suo codice di sicurezza resta lo stesso.
  Dove le chiavi che ogni telefono tiene dell’altro sono troppo vecchie per iniziare con quelle, come dopo un backup più
  vecchio delle chiavi più nuove di un telefono, o in una chat spostata nelle chat nascoste molto tempo fa, ogni
  telefono dà inoltre da solo all’altro le sue chiavi più nuove, fuori dalla conversazione, appena un messaggio
  dell’altro non si apre, e la nuova conversazione inizia da quelle, una volta che entrambi i telefoni hanno un Erevos
  che lo fa. Le chat nascoste fanno tutto questo solo mentre sono aperte, a meno che **Ricevere da chiuse** non sia
  attivo.
  Mentre una chat lo fa, i suoi **Dettagli** dicono in una riga a che punto è su questo telefono: che cosa deve ancora
  accadere, o a che ora ha avviato l’ultima volta una conversazione o ha dato le sue chiavi, per un giorno dopo.
  Con un contatto il cui
  {=Erevos} è più vecchio, chiedigli di nuovo il suo link
  di contatto. Prima che una chat ripristinata scriva di nuovo, le sue conversazioni saltano oltre le chiavi che
  potrebbero aver usato dopo il backup, così nessuna chiave sigilla mai due messaggi: una usata due volte permetterebbe
  a chi ha conservato entrambi i pacchetti di leggerli insieme. In un gruppo, un membro ripristinato chiede all’{=Erevos}
  dell’amministratore di rimetterlo dentro, cosa che funziona finché il gruppo è andato avanti solo di poco; altrimenti
  chiedi di essere aggiunto di nuovo.
- [+] **Matrix, XMPP e Nostr:** gli account di ogni spazio e delle sue chat nascoste sono nel backup. Una chiave **Nostr**
  torna con le sue chat, com’erano. Un account **XMPP** torna con il suo accesso, i contatti, le chat e le chiavi che
  conosce degli altri, e prosegue come nuovo dispositivo dell’account: tiene la sua chiave d’identità, così le app dei
  tuoi contatti ne riconoscono ancora la chiave, ma prende un nuovo ID dispositivo, una nuova risorsa e nuove chiavi,
  ogni conversazione ricomincia, e il vecchio dispositivo esce dagli elenchi dei dispositivi dell’account appena si
  connette. Non può leggere i messaggi cifrati per il vecchio dispositivo dopo il backup. Un account **Matrix** viene
  lasciato andare su questo telefono, senza essere disconnesso sul server, cosa che farebbe finire il dispositivo sul
  telefono da cui viene il backup; lo spazio accede di nuovo, come nuovo dispositivo, e la sua chiave di sicurezza apre
  i messaggi di prima. Rimesse com’erano, le conversazioni di un dispositivo così riuserebbero chiavi di messaggio che
  gli altri rifiutano, e il telefono da cui viene il backup potrebbe usare ancora il dispositivo.
- **Chat chiuse:** un backup tiene anche ciò che serve a **Fai squillare le chiamate quando sono chiuse** e **Avvisa
  quando arriva un messaggio** delle chat nascoste, e ad **Anche mentre è aperto un altro spazio**. Così, dopo un
  ripristino, anche su un altro telefono, continuano come prima. Un backup di prima di questa versione non ne ha
  nulla: ripristinarlo li lascia come li ha il telefono.
- **Impostazioni:** un backup tiene le impostazioni che sono tue e non del telefono: la lingua,{~ i moduli,} la
  vibrazione, le notifiche in background e il numero sull’icona, il risparmio batteria, la privacy dello schermo, la
  qualità delle foto, se il Telefono si apre senza la password, e come Erevos raggiunge i telefoni vicini (portando i
  loro messaggi, sullo stesso Wi-Fi, con Wi-Fi Direct, Wi-Fi Aware e una radio LoRa, che si riaccende solo dove questo
  telefono la conosce). Su Android tiene anche le risposte rapide del Telefono e le chiamate che rifiuta, quelle di un
  gruppo di contatti solo dove questo telefono ha un gruppo con quel nome nello stesso account. I backup automatici e il
  loro server tornano con la loro password, ma non con la loro cartella, in cui Android lascia scrivere solo il
  telefono su cui è stata scelta: su un altro telefono, **Backup** dice di sceglierne una, e fino ad allora vanno solo
  al server.
- **Un telefono alla volta:** un backup ripristinato su un secondo telefono legge le stesse code sul server del primo, e
  ognuno prende messaggi che l’altro poi non riceve mai. Usalo per passare a un nuovo telefono, non per tenerne due.
- **Il vecchio telefono è perso:** un telefono perso o rubato che è ancora acceso continua a leggere le code sul server
  che conosceva, quindi i messaggi mandati lì possono arrivare a lui e mai al telefono nuovo. Dopo aver ripristinato
  il backup sul telefono nuovo, tocca **Il vecchio telefono è perso** sotto **Backup** (dopo il ripristino di un
  backup di un altro telefono, Erevos lo indica) e dì **Cambia le code**. Ogni spazio e le sue chat nascoste passano
  allora a nuove code sul server, ognuno la prossima volta che si apre qui, e i tuoi contatti e gruppi vengono avvisati
  in silenzio. Le vecchie code vengono lette qui finché ogni contatto non scrive in quelle nuove, 14 giorni al
  massimo, e i link di contatto e i codici QR che hai dato prima valgono 14 giorni, poi più. Quello che passa da
  Nostr{+, XMPP o Matrix} arriva ancora al vecchio telefono. Dopo un altro ripristino, toccalo di nuovo.
- **Discrezione:** ogni spazio mostra la stessa schermata Backup, e un backup contiene ogni spazio, quindi né l’una né
  l’altro dicono quanti spazi ci sono o se ci sono chat nascoste impostate. I nomi dei file dicono che sono un backup di
  Erevos, e il loro numero e la loro dimensione mostrano più o meno quanto viene conservato.
- [~] **Gli SMS del telefono:** su Android, **Includi gli SMS nei backup** aggiunge da quel momento a ogni backup gli SMS e
  gli MMS del telefono, con al massimo 32 MB delle loro immagini, mentre Erevos è l’app per gli SMS. Sono sigillati con
  la password del backup come il resto. Il ripristino del backup rimette negli SMS del telefono ogni messaggio che non
  ha ancora, e non ne elimina nessuno; anche allora Erevos deve essere l’app per gli SMS, altrimenti il resto viene
  ripristinato senza di loro. Gli SMS sono del telefono, gli stessi in ogni spazio. Un Erevos più vecchio non apre un
  backup che contiene SMS.
- [~] **Le chiamate del telefono:** su Android, **Includi le chiamate nei backup**, sotto **Le chiamate del telefono**,
  aggiunge da quel momento a ogni backup la cronologia delle chiamate del telefono (le sue 10.000 chiamate più
  recenti, senza la segreteria) e la lista di numeri bloccati di Android stessa, mentre Android lascia a Erevos
  leggere la cronologia delle chiamate; i numeri bloccati solo mentre Erevos è l’app Telefono o SMS. È disattivato
  finché non lo attivi, e la scelta va nei backup. Sono sigillati con la password del backup come il resto. Il
  ripristino del backup aggiunge al telefono ogni chiamata e ogni numero bloccato che non ha ancora, e non ne elimina
  nessuno; anche allora Erevos deve essere l’app Telefono (**Impostazioni** → **Telefono e SMS** → **Telefono**),
  altrimenti il resto viene ripristinato senza di loro. Android tiene più o meno le 500 chiamate più recenti di ogni
  SIM, quindi quelle più vecchie ripristinate possono sparire man mano che arrivano nuove chiamate. Un Erevos più
  vecchio non apre un backup che contiene chiamate.
- [~] **Gli SMS in ordine:** i messaggi fissati, le conversazioni archiviate, il Cestino, le bozze, il filtro antispam e i
  segni di ogni spazio, quanto aspetta un SMS per poter essere annullato, gli SMS da inviare più tardi (**SMS più
  tardi**), gli inviti, i nomi dai tuoi contatti, se i messaggi ai contatti Erevos possono andare via SMS, e la SIM
  scelta per ogni numero sono in ogni backup, sigillati con la password dello spazio come il resto. La SIM scelta torna solo sullo stesso telefono, perché ogni telefono dà alle sue SIM identificativi propri: su un altro, gli SMS e le chiamate passano dalla sua SIM predefinita finché non ne scegli una lì. Un SMS per più
  tardi la cui ora è arrivata prima del ripristino non parte da solo, perché il telefono da cui viene il backup potrebbe
  averlo già inviato: appare come non inviato, e un tocco lo invia o lo elimina. Uno la cui ora deve ancora venire
  parte alla sua ora. Un Erevos più vecchio non apre un backup che li contiene; uno fatto da un {=Erevos} più vecchio si
  ripristina come sempre, senza di loro.
- **Quello che non torna mai:** quello che appartiene al telefono stesso non arriva con nessun backup, quindi un
  ripristino su un altro telefono non può portarlo: l’impronta o il volto, la cui chiave Android tiene nel chip di quel
  telefono; le cartelle in cui Erevos può scrivere, come quella dei backup automatici, in cui Android lo lascia entrare
  solo sul telefono su cui sono state scelte; quello che Android consente a Erevos{~ e quali app fanno le chiamate e
  mandano gli SMS}, che solo tu puoi consentire su ogni telefono, per questo dopo un ripristino su Android si apre
  **Autorizzazioni**{~ per i moduli attivi}; {~la cronologia delle chiamate e la lista di numeri bloccati di Android
  stesso, a meno che **Includi le chiamate nei backup** fosse attivo, come sopra; |}e il conteggio delle password sbagliate. {+Un account XMPP torna come un nuovo
  dispositivo di sé stesso e Matrix accede di nuovo, come sopra, e i}{-I} dispositivi collegati si collegano di nuovo, come
  sotto.
- **Dispositivi collegati:** un collegamento resta con il telefono e il computer su cui è stato fatto, e nessun backup
  lo tiene, ma un backup tiene ciò che permette al telefono su cui viene ripristinato di chiedere a ognuno di loro di
  collegarsi di nuovo. Dopo aver ripristinato un backup su un altro telefono, apri lì **Impostazioni** → **Dati e
  dispositivi** → **Dispositivi collegati**: sotto **Dal backup**, tocca **Chiedi di collegarsi di nuovo** per ogni
  dispositivo che è ancora tuo, o **Dimentica** per uno che non lo è. Il dispositivo, che deve essere acceso, mostra
  la richiesta: tocca lì **Collega di nuovo** solo se hai ripristinato tu il backup, altrimenti **Non ora**. Si
  collega allora al telefono nuovo senza codice da scansionare, tiene le sue chat e riceve ciò che è arrivato da
  allora; i messaggi arrivati al vecchio telefono dopo il backup restano solo su di esso. Una volta collegato di
  nuovo, né il vecchio telefono né chiunque abbia lo stesso backup lo raggiunge. Una richiesta vale 14 giorni, e i
  dispositivi di un posto nascosto si chiedono da dentro quel posto. Un dispositivo con un {=Erevos} più vecchio non
  mostra nessuna richiesta: tocca su di esso **Scollega questo dispositivo**, poi collegalo come la prima volta, vedi
  [Dispositivi collegati](#devices). I contatti con questa versione smettono di scrivere ai tuoi computer finché non
  si collegano di nuovo: il telefono dà loro un
  nuovo elenco dei suoi dispositivi che non ne nomina nessuno. Se l’orologio di questo telefono è indietro rispetto a
  quello perso, quell’elenco parte appena gli scrivono, e i dettagli della loro chat potrebbero dire che è cambiato il
  giorno dopo il ripristino. Il backup di un computer collegato contiene le chat del telefono com’erano, ma
  non il collegamento per scriverci: ripristinate, si possono leggere lì ma non ci si può scrivere, ed Erevos lo dice
  una volta. Per scriverci, collega di nuovo quel computer al telefono: le chat che il telefono ha ancora restano, con
  quello che è arrivato nel frattempo, e le altre se ne vanno. Sul telefono, scollega il dispositivo che era prima. Fai
  i backup sul telefono.
- **Versioni:** un backup si apre solo in un Erevos recente quanto quello che l’ha fatto, o più. Uno fatto da un {=Erevos}
  più recente viene rifiutato, senza cambiare nulla: aggiorna prima Erevos all’ultima versione. Un Erevos precedente
  alla 6.0.0 dice di un backup dalla 6.0.0 in poi che non è un backup di Erevos: aggiorna anche quello.

## Pezzi del backup presso amici {#backup-pieces}

La password dei tuoi backup può andare agli amici in pezzi, in **Impostazioni** → **Dati e dispositivi** → **Pezzi
del backup**: scegli **2 su 3**, **2 su 4**, **3 su 4** o **3 su 5**, poi altrettanti contatti, e tocca **Dai i
pezzi**. Con i backup automatici attivi, Erevos verifica che la password che scrivi sia la loro. Con un server in
**Anche su un server**, i pezzi possono contenere anche indirizzo, nome utente e password del server, così con essi si
possono trovare e aprire i backup che sono lì. Ogni contatto riceve un messaggio che dice di cosa si tratta, e il suo
{=Erevos} conserva il pezzo a parte dalla chat, in **Pezzi che tieni per gli amici**.

1. **Per riaverla:** chiedi i loro pezzi a un numero sufficiente di amici. Ognuno tocca **Mostra il codice** accanto
   al tuo, e tu tocchi **Scansiona un codice** in **Rimetti insieme i tuoi pezzi**; oppure toccano **Copia** e ti
   mandano il testo in un altro modo, e tu lo incolli e tocchi **Aggiungi**; oppure, finché il tuo telefono ha ancora
   l’account, toccano **Restituiscilo nella vostra chat**. Poi tocca **Rimetti insieme**: Erevos mostra la password e,
   con un server nei pezzi, **Ripristina da quel server** elenca i backup che sono lì.
2. **Una nuova password:** appena i tuoi backup hanno una nuova password, i pezzi dati prima non servono più: danne
   di nuovi.

- **Cosa mostra un pezzo:** nulla. Meno pezzi di quelli necessari non dicono nulla della password, per quanta
  potenza di calcolo ci si metta: con essi, ogni password è probabile quanto un’altra. Ogni pezzo ha la stessa
  dimensione, qualunque sia la password, e niente al suo interno nomina te o gli altri amici.
- **Sul tuo telefono:** il messaggio resta nella chat, ma il suo pezzo no: una volta partito, niente sul tuo telefono
  conserva i pezzi, solo a chi sono andati. Chi apre uno dei tuoi spazi scopre a chi hai dato i pezzi, non la
  password. I pezzi vanno solo ai contatti dello spazio, non alle chat nascoste.
- **Cosa non può impedire:** abbastanza amici insieme possono aprire i tuoi backup se ottengono anche il file:
  scegli persone che non si conoscano tutte tra loro. Qualcuno può fingersi te, da un numero o un account nuovo, per
  avere i pezzi: un amico dovrebbe restituirne uno solo a te di persona, o nella chat che ha già con te. Un amico con
  un {=Erevos} più vecchio di questa versione vede il messaggio ma non conserva alcun pezzo.

**Perché:** un backup è sicuro quanto la sua password, e una password forte si perde facilmente. Divisa così (la
condivisione di segreti di Shamir), nessun amico da solo, e nessun server, tiene qualcosa che la apra.

## Passare a un nuovo telefono {#new-phone}

Tutto ciò che Erevos conserva passa a un nuovo telefono in un solo backup: ogni spazio con le sue chat nascoste, i
contatti, i messaggi, le foto{~, i file e la Raccolta| e i file}, i suoi account e server, il blocco, la password di panico e le tue
impostazioni. Nessun server ne tiene una copia per te, quindi niente arriva da solo: lo porta il backup, sigillato con
la sua password.

1. **Sul telefono nuovo, installa {=Erevos}:** la stessa versione del telefono vecchio, o una più recente, perché un
   {=Erevos} più vecchio rifiuta un backup fatto da uno più nuovo. Senza internet, il telefono vecchio può dartelo, vedi
   [Erevos a un telefono vicino](#give-app).
2. [~] **Sul telefono vecchio, preparalo:** perché passino anche gli SMS del telefono, attiva **Includi gli SMS nei
   backup** sotto **Backup**, e per la sua cronologia delle chiamate **Includi le chiamate nei backup**. Una Raccolta lasciata fuori dai backup resta indietro: rimettila dentro, o dalle un
   server WebDAV, vedi [Raccolta](#collection).{+ Tieni a portata di mano la tua Chiave di sicurezza di Matrix, perché
   Matrix accede di nuovo sul telefono nuovo.}
3. **Sul telefono vecchio, fai il backup:** sotto **Impostazioni** → **Dati e dispositivi** → **Backup**, tocca **Crea
   un backup**, o **Fai il backup ora** con i backup automatici. Fallo per ultimo, subito prima del passaggio, e da
   quel momento non aprire più Erevos sul telefono vecchio: ciò che arriva dopo aspetta sul server per quello nuovo.
4. **Portalo di là:** copia il backup e ogni file il cui nome comincia come il suo, tutti in una cartella, sul telefono
   nuovo, con un cavo, una scheda di memoria o un’app cloud. Un backup sul tuo server non va copiato.
5. **Sul telefono nuovo, ripristina:** al primo avvio tocca **Ho già {=Erevos} su un altro telefono** (oppure fai il primo
   avvio).{~ Su Android, per gli SMS, fai che Erevos sia anche lì l’app SMS.} Poi sotto **Impostazioni** → **Dati e
   dispositivi** → **Backup** tocca **Ripristina un backup** e scegli il file, oppure **Ripristina da un server** e dai
   l’indirizzo, il nome utente e la password del server; scrivi la password del backup e di’ di sì. Erevos si apre
   com’era il telefono vecchio, con le stesse password. Nella web app la riga dice **Vengo da un altro browser o telefono**, vedi [In un altro browser](#another-browser).
6. **Sul telefono nuovo, reimposta ciò che è del telefono:** **Autorizzazioni** si apre per ciò che Android deve
   consentire. Poi attiva di nuovo l’impronta o il volto (vedi [Blocco con password](#lock)), scegli di nuovo la
   cartella dei backup automatici sotto **Backup**, e la SIM per ogni numero{+, e accedi a Matrix con la sua Chiave di
   sicurezza}.
7. **Sul telefono vecchio, cancella Erevos:** quando il telefono nuovo mostra le tue chat e i nuovi messaggi arrivano
   lì, tocca **Cancella tutto ora** sotto **Impostazioni** → **Privacy e sicurezza** → **Pulsante di panico**. Non
   **Cancellami da ovunque**: cancella le code del server che legge il telefono nuovo.

- **Un telefono alla volta:** i due telefoni leggono le stesse code del server, e un messaggio va a quello che lo
  prende per primo, così l’altro non lo riceve mai. Tieni chiuso quello vecchio dal backup in poi, e cancellalo alla
  fine.{~ Fino ad allora, non eliminare nessun file della sua Raccolta: andrebbe via anche dal server della Raccolta, e il telefono nuovo potrebbe averlo solo lì.}
- **I tuoi contatti:** ogni spazio conserva il suo server, il suo token e il suo server di casa, quindi non c’è niente da
  scrivere di nuovo né inviti da chiedere. I tuoi contatti ti scrivono come prima.
- **Chat nascoste:** ogni posto nascosto arriva con il backup, ciascuno con il suo PIN, e niente sul telefono nuovo dice
  che ce ne sono, vedi [Chat nascoste](#hidden).
- [+] **Matrix, XMPP e Nostr:** una chiave Nostr continua com’era, un account XMPP come un nuovo dispositivo di sé stesso, e
  Matrix accede di nuovo come nuovo dispositivo, con la sua Chiave di sicurezza che apre i messaggi di prima, vedi
  [Backup](#backup).
- **Dispositivi collegati:** sul telefono nuovo, sotto **Impostazioni** → **Dati e dispositivi** → **Dispositivi
  collegati**, tocca **Chiedi di collegarsi di nuovo** per ogni computer o browser che è ancora tuo, poi **Collega di
  nuovo** su di esso: tiene le sue chat, senza codice da scansionare. I dispositivi di un posto nascosto, da dentro
  quel posto. Un dispositivo con un {=Erevos} più vecchio: tocca su di esso **Scollega questo dispositivo**, poi
  collegalo al telefono nuovo come la prima volta. Vedi [Backup](#backup).
- [~] **La Raccolta:** arriva nei file del backup. Una lasciata fuori dai backup arriva solo dal suo server WebDAV, ogni
  file quando lo apri; una senza né l’uno né l’altro resta sul telefono vecchio, e la cancellazione la elimina.
- **{~Moduli e impostazioni:** i moduli attivi, la|Impostazioni:** la} lingua e le altre impostazioni arrivano con il backup. Ciò che
  Android tiene per ogni telefono resta lì, come ciò che permette a Erevos{~; la cronologia delle chiamate e i suoi
  numeri bloccati arrivano anch’essi con **Includi le chiamate nei backup** attivo}.
- **Un file mancante:** se un file del backup manca o è danneggiato, Erevos dice quale e non cambia niente, a meno che
  tu non scelga di ripristinare il resto senza di esso: allora le chat mostrano le foto che conteneva come non presenti su questo telefono.
- **Se il telefono vecchio è perso:** ripristina il tuo backup più recente sul telefono nuovo appena puoi, anche dal
  tuo server, poi tocca **Il vecchio telefono è perso** sotto **Backup**, così non legge più niente di tuo sui server.
  Se hai perso la password del backup, gli amici che ne hanno i pezzi possono restituirtela, vedi
  [Pezzi del backup presso amici](#backup-pieces).

**Perché:** Erevos non tiene niente di tuo su un server che potrebbe restituirlo, quindi nessun account porta le tue
chat su un nuovo telefono. Un solo backup, sigillato con la sua password, porta tutto, e solo tu puoi aprirlo.

## In un altro browser {#another-browser}

La web app tiene il tuo Erevos nel solo browser in cui è stata aperta. Un altro browser, o lo stesso su un altro
dispositivo, parte vuoto, e niente arriva da solo. Come arriva dipende da dove si trova il tuo Erevos.

**Il browser è collegato al tuo telefono.** Il tuo Erevos è sul telefono, e il browser è uno dei suoi dispositivi
collegati:

1. Nel nuovo browser apri l’indirizzo e tocca **Collega al mio telefono**, accanto a **Ho già Erevos sul mio
   telefono**. Scansiona il codice con il telefono e, per tutta la cronologia, scegli **Tutti** e **Anche foto e
   file**.
2. Sul telefono, sotto **Impostazioni** → **Dati e dispositivi** → **Dispositivi collegati**, tocca **Scollega** sotto
   il vecchio browser.

**La web app è il tuo Erevos stesso**, come su un iPhone senza un telefono accanto. Lo porta un backup:

1. Nel vecchio browser, sotto **Impostazioni** → **Dati e dispositivi** → **Backup**, tocca **Crea un backup**.
   Conserva il backup e ogni file il cui nome inizia come il suo. Un backup sul tuo server non va copiato, se quel
   server lascia che la web app lo raggiunga. Da quel momento non aprire Erevos nel vecchio browser.
2. Nel nuovo browser apri l’indirizzo. Al primo avvio tocca **Portalo qui**, accanto a **Vengo da un altro browser o
   telefono**, poi **Apri Backup** e **Ripristina un backup**: scegli il backup e poi tutti i suoi file, oppure tocca
   **Ripristina da un server**. Scrivi la password del backup e di’ di sì. Erevos si apre com’era, con le stesse
   password.
3. Nel vecchio browser, appena il nuovo mostra le tue chat e i nuovi messaggi arrivano lì, tocca **Cancella tutto
   ora** sotto **Impostazioni** → **Privacy e sicurezza** → **Pulsante di panico**. Non **Cancellami da ovunque**:
   quello cancella le code del server che il nuovo browser legge.

- **Prima l’impronta:** per confrontare l’impronta della chiave di rilascio prima di scrivere la password del backup,
  tocca invece **Inizia**, controllala sotto **Impostazioni** → **Privacy e sicurezza** → **Questa web app** (vedi
  [Su iPhone, dal browser](#iphone)), poi ripristina da **Backup**.
- **Un posto alla volta:** il vecchio browser e il nuovo leggono le stesse code del server, come due telefoni, vedi
  [Passare a un nuovo telefono](#new-phone).
- **Da un telefono:** un backup fatto su un telefono si ripristina nel browser allo stesso modo.

**Perché:** ciò che un browser conserva è solo di quel browser, ed Erevos non tiene niente di tuo su un server che
potrebbe ridartelo. Quindi o lo dà il telefono al nuovo browser, o lo porta un backup.

## SOS {#sos}

Quando hai bisogno di aiuto, Erevos può avvisare i contatti scelti prima, in **Impostazioni** → **Privacy e
sicurezza** → **SOS**; la stessa schermata si apre anche da **SOS** nel menu **⋯** della schermata iniziale, subito
sotto il pulsante di panico.

1. **Chi lo riceve:** tocca i contatti, fino a 10. Appaiono solo i contatti di questo spazio, mai quelli di una chat
   nascosta.
2. **Cosa dice:** le tue parole, o **SOS: ho bisogno di aiuto.** se lo lasci vuoto; e **Con dove sono**, su Android,
   invia anche dove si trova il telefono. Sceglierlo fa chiedere una volta ad Android se Erevos può vedere dov’è il
   telefono.
3. **Conto alla rovescia prima dell’invio:** 5, 10 o 15 secondi.
4. **SOS:** tocca il pulsante rosso. Parte il conto alla rovescia, con **Annulla**, mentre il telefono cerca dove sei;
   alla fine le tue parole vanno a ciascuno come un messaggio della sua chat, cifrato end-to-end, con il luogo su una
   mappa e anche in parole, per un Erevos precedente o LoRa{~ o SMS}. Se il luogo non si trova in pochi secondi ancora,
   parte senza, e lo dice.

- **Dove non c’è una via:** aspetta in quella chat, come ogni messaggio, e parte da solo appena il server, un telefono
  vicino o LoRa{~ o SMS} possono prenderlo. La schermata dice a quanti è partito e per quanti aspetta ancora.
- **Mai da solo:** solo il tuo tocco lo invia, e non va a nessun altro. In pericolo, chiama prima il 112 se puoi.
- **Solo Annulla lo ferma:** una volta toccato, uscire dalla schermata non ferma il conto; se Erevos va in secondo piano
  o si blocca durante il conto, l’SOS parte subito, con dove sei se il telefono l’ha trovato fino ad allora. Il blocco
  aspetta fino a 15 secondi che parta prima, anche tramite il server; ciò che non è partito entro allora parte al
  prossimo sblocco.
- **Quando ti arriva un SOS:** su Android suona come una sveglia, anche con la suoneria silenziata, e appare sopra le
  altre app; bloccato, lo schermo dice solo che qualcuno ha bisogno di te. Per sentirlo anche con Non disturbare,
  lascialo passare una volta: **Impostazioni** di Android → **App** → **Erevos** → **Notifiche** → **Erevos: qualcuno
  ha bisogno di te** → **Ignora Non disturbare**. Quello del contatto di una chat nascosta non fa suonare la sveglia.
  Il tuo SOS suona così sul loro telefono solo se il loro {=Erevos} è abbastanza recente, e al massimo una volta al
  minuto per lo stesso contatto.
- **Dalla password di panico:** una [password di panico](#panic) impostata con questo spazio aperto invia anche questo
  SOS, in silenzio, prima che Erevos si cancelli.

**Perché:** in un’emergenza non c’è tempo di aprire ogni chat e scrivere. I contatti si scelgono con calma prima, e un
tocco fa il resto.

## Interruttore di persona in pericolo {#dead-switch}

Parole tue partono da sole verso i contatti che scegli se non apri Erevos per il tempo che scegli. **Impostazioni** →
**Privacy e sicurezza** → **Interruttore di persona in pericolo**.

1. **Chi lo riceve:** tocca i contatti, fino a 10. Compaiono solo i contatti di questo spazio, mai quelli di una chat
   nascosta.
2. **Cosa dice:** le tue parole, o quelle solite che dicono che non hai potuto aprire Erevos; **Con dove sono ora**
   aggiunge dov’è il telefono quando lo imposti.
3. **Se non apro Erevos per:** 6 o 12 ore, 1, 2 o 3 giorni, o una settimana. Poi **Imposta**.

- **Come parte:** ognuno riceve un messaggio di sicurezza nella sua chat (vedi Invia più tardi), cifrato end-to-end e
  tenuto dal server, che lo invia da solo alla sua ora, anche con questo telefono perso, rotto o spento. Ogni volta
  che apri Erevos oltre la sua password, viene rinviato di altrettanto. Finché il server non lo tiene, non può partire
  senza questo telefono: la schermata lo dice.
- **Fermarlo:** cancellalo in una chat, o tocca **Ferma tutto** in questa schermata.
- **Cancella anche questo telefono:** spento, a meno che tu non scelga 24, 48 o 72 ore o una settimana, dopo un
  avviso. Allora, se Erevos non viene aperto oltre la password per tanto tempo, in qualunque spazio, si cancella da
  solo su questo telefono al prossimo avvio, prima della password: ogni spazio, ogni chat{~, la Raccolta} e le chiavi.
  Solo un backup riporta qualcosa, e anche un telefono spento, un viaggio senza aprire Erevos o una password
  dimenticata lo cancellano. Non è nei backup né su un telefono a cui passi. Chi legge la memoria di questo telefono
  potrebbe capire che un tale tempo è impostato, non da quale spazio.
- **Cosa conta come aprirlo:** Erevos aperto dopo la password e il suo schermo toccato, anche senza internet, in
  qualsiasi spazio. Si controlla anche quando ricompare la schermata della password. Un telefono con l’orologio
  sbagliato, avanti, può cancellarsi prima.
- **Ferma tutto** ferma ogni messaggio di sicurezza in attesa in questo spazio, anche quelli impostati in una chat.

**Perché:** se ti succede qualcosa, o ti prendono il telefono, le persone che hai scelto lo sanno senza che nessuno
debba fare niente.

## Pulsante di panico {#panic}

Quando sei in pericolo, Erevos può cancellarsi all’istante, in **Impostazioni** → **Privacy e sicurezza** → **Pulsante
di panico**: tocca **Cancella tutto ora** e conferma con **Cancella**. Su Android, nell’app web, su un computer e su
Sailfish OS.

Per trovarlo in fretta in un’emergenza, è anche il primo, in rosso, nel menu **⋯** della schermata principale, e tenere
premuto il lucchetto in alto nella schermata principale lo apre subito. Un tocco sul lucchetto blocca ancora; solo
tenerlo premuto apre il pulsante di panico, e lì **Cancella tutto ora** chiede ancora una conferma.

- **Cosa va via:** ogni spazio con le sue chat nascoste, con i loro contatti, messaggi, foto, file e chiavi; il blocco
  e le sue password; {+gli account Matrix, XMPP e Nostr e }i token del server; le impostazioni e la password dei backup
  automatici, e del loro server. Su Android, Erevos poi si chiude e la volta dopo si apre come appena installato. Con
  **Anche i backup automatici in** scelto, prima vanno via i file di backup lì.
- **Cosa resta:** ciò che Erevos non può raggiungere: i backup copiati altrove o inviati a un server (la loro password
  li protegge ancora), ciò che il server tiene per te finché scade, e ciò che hanno i tuoi contatti.
- **Anche sui loro telefoni:** scegli lì le chat i cui messaggi vengono eliminati anche dall’altra parte. Quando
  **Cancella tutto ora** cancella, Erevos chiede prima ai telefoni di quei contatti di eliminare i messaggi della loro
  chat con te, come fa **Elimina messaggi** → **Entrambi i telefoni**, e lo aspetta al massimo qualche secondo. Un
  telefono spento li elimina la prossima volta che il suo {=Erevos} controlla il server. Senza via verso il server in
  quel momento, la richiesta non parte e non viene ritentata. Lo chiede anche la password di panico, con ciò che le è
  stato preparato (vedi Password di panico più sotto); un’app di panico no. Le chat nascoste non si possono scegliere.

1. **Da un’app di panico:** su Android, un’app di panico come Ripple cancella le app che scegli con un solo gesto.
   Installane una e scegli Erevos al suo interno: Erevos apre questa schermata, dopo la sua password, e chiede. Tocca
   **Di’ di sì**.
2. **Solo quell’app:** solo l’app a cui hai detto di sì può cancellare Erevos, e solo finché **Un’app di panico può
   cancellare Erevos** è attivo. Erevos controlla il nome dell’app e la sua firma: un’altra app, o lo stesso nome
   reinstallato da qualcun altro, non può. Un aggiornamento dell’app che passa a una nuova chiave nel modo che Android
   permette (rotazione della chiave) resta fidato. **Non fidarti più** lo termina.
4. **Quando Erevos ha rifiutato:** se l’app fidata ha chiesto di cancellare con l’interruttore spento, o firmata con
   un’altra chiave, questa schermata lo dice in rosso, con il giorno e l’ora. Quando l’app è firmata con un’altra
   chiave, **Fidati di … così com'è ora** la rende di nuovo fidata: di’ di sì solo se l’hai aggiornata tu.
3. **Dopo la cancellazione:** anche l’app di panico viene dimenticata: dille di nuovo di sì quando riconfiguri Erevos.

- **Su un computer e su Sailfish OS:** non c’è un’app di panico, solo **Cancella tutto ora**, con **Anche i backup
  automatici in** la loro cartella se lo scegli. Su un computer Erevos poi riparte come appena installato; su Sailfish
  OS si chiude. La voce del portachiavi per Erevos resta su un computer, ma ciò che sigillava non c’è più, quindi non
  apre niente.
- **Cosa non può nascondere:** sul telefono, senza la password, si vede ancora che Erevos è installato e che un’app di
  panico può cancellarlo, ma non cosa conteneva.
- **Avvisare altre app (Android):** in **Avvisa altre app** scegli le app che Erevos avvisa quando cancella, come
  un’app di panico, dal pulsante, dalla password di panico o da un’app di panico. Ognuna ti chiede prima se Erevos può.
  Fasouli allora si blocca: si chiude, e chiede di nuovo il suo blocco quando si apre.

**Perché:** a una frontiera o in un arresto può non esserci il tempo di aprire ogni chat. Un tocco, o il gesto di
un’app di panico, non lascia niente da aprire.

### Password di panico

Con il blocco con password attivo, la stessa schermata offre una **Password di panico**: una password tutta sua che,
scritta sulla schermata di blocco, cancella Erevos come fa **Cancella tutto ora**. Su Android, nella web app, su un
computer e su Sailfish OS.

1. Tocca **Imposta la password di panico**, scrivila due volte (almeno 4 caratteri) e tocca **Salva**. Deve essere
   diversa da ogni password dei tuoi spazi: Erevos ne rifiuta una che apre uno spazio, e la password di nessuno spazio
   potrà diventarlo più tardi.
2. Scritta sulla schermata di blocco, mostra **Password errata**, come qualsiasi password errata, ed Erevos cancella
   tutto subito. Su Android Erevos poi si chiude e la volta dopo si apre come appena installato, e vanno via anche i
   backup automatici nella loro cartella quando è attivo **Anche i backup automatici in** sotto **Da un’app di
   panico**; altrove restano.
3. **Disattiva la password di panico** la rende di nuovo solo una password errata. Impostarla di nuovo sostituisce
   quella di prima. Disattivare il blocco con password la disattiva anche.

- **Niente la mostra:** Erevos tiene un posto per una password di panico fin dal suo primo avvio, casuale finché non
  ne viene impostata una e della stessa forma dopo, e lo controlla con ogni password scritta sulla schermata di
  blocco, allo stesso modo e per lo stesso tempo. Così né ciò che il telefono conserva né il tempo di un controllo
  mostrano se ce n’è una impostata, e nemmeno questa schermata può dirtelo: se non sei sicuro, impostala di nuovo.
- **Solo sulla schermata di blocco:** scritta in qualsiasi altro posto dove Erevos chiede una password, è solo una
  password errata. I backup la conservano com’era quando sono stati fatti. Finché i tentativi sbagliati
  fanno aspettare la schermata di blocco (vedi [Blocco con password](#lock)), aspetta anche lei.
- **Cosa invia prima:** prima di cancellare, invia in silenzio, al massimo qualche secondo, ciò che lo spazio aperto
  quando l’hai impostata le ha preparato mentre lo usavi: il tuo [SOS](#sos), con dove Erevos ti ha trovato l’ultima
  volta nelle ultime 6 ore, se l’ha fatto, e le richieste di eliminare le chat scelte in **Anche sui loro telefoni**.
  Uno spazio bloccato non può inviare nulla, quindi li cifra prima, ogni 12 ore mentre lo usi e di nuovo quando li
  cambi, spendendo ogni volta una chiave di messaggio di ciascuna di quelle chat. Ogni spazio fa lo stesso, che la
  password di panico sia sua o no, quindi neanche questo mostra nulla. Con Erevos bloccato Tor non è attivo, quindi in
  uno spazio che passa da Tor, e per le chat con **Tramite Tor**, non invia nulla. L’SOS dice quando il telefono era
  dove dice.

**Perché:** qualcuno può costringerti ad aprire Erevos. Con una password di panico puoi sembrare dargli la tua, e ciò
che vedrebbe è sparito prima che la schermata cambi.

## Cancellami da ovunque {#forget}

Quando vuoi che sparisca ciò che i server conservano di te, in **Impostazioni** → **Privacy e sicurezza** → **Cancellami da
ovunque**: tocca **Cancellami da ovunque** e di' sì due volte. Il tuo telefono conserva tutto ciò che ha; questo non è il
[Pulsante di panico](#panic), che cancella il telefono.

- **Cosa sparisce:** ogni coda che questo spazio ha sui server, con i messaggi che vi aspettano: la tua, quella che nomina il tuo
  link di contatto, quelle dei tuoi gruppi, dei tuoi contatti, del tuo server di casa, {+quelle per le notifiche di Matrix e XMPP, }le
  porte dei tuoi gruppi pubblici e quelle dei tuoi dispositivi collegati. Anche i messaggi che un server tiene per inviarli dopo, i
  file arrivati che vi aspettano, e gli inviti che hai fatto e nessuno ha usato. Le chat nascoste che ricevono anche da chiuse se
  ne vanno con lo spazio; le altre quando le apri mentre lo spazio è fermo. Le liste della schermata lasciano fuori le chat
  nascoste, così non mostrano mai che ce ne sono. Erevos chiede anche a ogni server Nostr di dimenticare le chiavi su cui
  leggono le tue chat (una richiesta di sparire, NIP-62): via Tor quando Tor è attivo, direttamente quando è spento. Con
  Tor attivo ma non ancora pronto, Nostr non viene interpellato; aspetta che lo sia e cancella ancora.
- [+] **Matrix, XMPP, Nostr:** con **Esci anche da Matrix e XMPP e cancella l'account Nostr creato qui**, quegli account escono da
  qui. Gli account restano sui loro server, che sono loro, non di Erevos. Un account Nostr portato da un'altra app resta com'è.
- **Lo spazio si ferma:** non riceve né invia nulla, così nessuna coda viene rifatta subito (Erevos rifà da solo una coda
  persa). **Riavvia** lo termina: vengono create code nuove, come quando un server le ha perse, e i tuoi contatti vengono avvisati
  in silenzio. Dai loro anche un nuovo link di contatto, perché i vecchi nominano code che non esistono più.
- **Cosa non raggiunge:** i telefoni dei tuoi contatti, i server Nostr che non fanno ciò che si chiede,{- e} i file inviati tramite un
  file server{+ e i server Matrix e XMPP}. La schermata elenca cosa è stato cancellato, cosa era già sparito e cosa non è stato
  raggiunto; **Cancella ancora** prova il resto.

**Perché:** un server, anche di fiducia, è un posto che conserva qualcosa di te. Questo è l'unico tocco che riprende tutto senza
cancellare il telefono, per quando lasci un server o chiudi un capitolo della tua vita.

## Chat importate {#import}

Le tue vecchie chat da Telegram e WhatsApp possono entrare in Erevos, da leggere, con le loro foto, video, messaggi
vocali e file, e quelle da Viber con le loro parole. Restano su questo telefono, sigillate nello spazio in cui le porti,
e non vanno a nessuno, a meno che tu non ne condivida una con la persona con cui era (sotto).

Prima esporta la chat dall’altra app:

- **WhatsApp:** apri la chat, poi **Altro**, **Esporta chat**, **Includi media**, e salva lo .zip sul telefono.
  **Senza media** porta solo le parole.
- **Telegram Desktop:** **Export chat history**, formato **JSON**, con le foto, i video, i messaggi vocali e i file
  che vuoi. Poi fai uno .zip della cartella che ha creato (su Windows: clic destro, **Invia a**, **Cartella
  compressa**) e copia lo .zip sul telefono. **result.json** da solo porta solo le parole.
- **Viber:** Viber stesso non esporta chat. Su Android, l’app **Backup Text for Viber** ne salva una come file .html:
  copialo sul telefono. Entrano solo le parole, con le emoticon di Viber come emoji. I tuoi messaggi lì non hanno
  nessun nome, quindi entrano come **Io**, già scelto come te. I messaggi di un giorno precedente all’esistenza di
  Viber, come il 1970, vengono da un telefono con l’orologio sbagliato: entrano senza ora.

Poi:

1. In Erevos, apri **Impostazioni** → **Dati e dispositivi** → **Chat importate** e tocca **Importa un file**, poi
   scegli il file.
2. Erevos dice che cosa ha trovato, con quante foto e file e quanto sono grandi insieme. Tocca il tuo nome, così i
   tuoi messaggi appaiono a destra, e tocca **Salva**. I file entrano uno dopo l’altro, e dice quanti e quale parte
   ne è entrata. **Annulla** lo ferma in quel momento, e non ne tiene nessuno.
3. Elimina tu stesso il file esportato dal telefono: Erevos conserva una sua copia sigillata, ma il file che hai
   salvato non è sigillato.

Per continuare la conversazione in Erevos, anche l’altra persona ha bisogno di {=Erevos}:

1. Con **Aggiungi un contatto**, aggiungila come contatto tramite il server, come in [Chat tramite un server](#relay).
2. Apri la chat importata, tocca **Continua in Erevos** e sceglila.
3. La sua chat mostra ora i vecchi messaggi prima di quelli nuovi, come se fossero sempre stati in Erevos: in
   nuvolette, per giorno, con le loro ore, e **Continua in Erevos** tra loro e quelli nuovi. **Apri la chat** ti porta
   lì, e un contatto a cui non hai dato un nome prende il nome della chat importata.

**Dall’interno della chat:** la chat di un contatto ha **Chat importate** nei suoi **Dettagli**, sopra **Privacy**.
**Importa una chat qui** porta un file direttamente in quella chat, senza passare da **Impostazioni**: quando il file
contiene più chat, come un’esportazione di Telegram di tutte le chat, chiede quale continua qui, e propone la più
lunga. Ogni chat importata che continua lì è elencata con tre pulsanti:

- **Solo nella chat** la toglie da **Impostazioni** → **Dati e dispositivi** → **Chat importate**: appare solo in
  quella chat, come se ci fosse sempre stata. Una chat portata dai dettagli della chat è conservata così fin
  dall’inizio. **Mostra anche in Chat importate** la rimette nell’elenco, e lo fa anche l’elenco stesso, quando quel
  contatto non c’è più.
- **Scollega** smette di mostrarla nella chat; resta in **Chat importate**, da leggere o da continuare con qualcun
  altro.
- **Elimina** la elimina dal telefono, con le sue foto e i suoi file, dopo averlo chiesto.

**Perché:** una vecchia chat appartiene alla persona con cui era, quindi viene portata, conservata ed eliminata dove le
parli, e l’elenco in **Impostazioni** tiene solo quello che non ha nessun altro posto dove andare. Niente lascia il
telefono, a meno che tu non la condivida.

- **Foto, video, messaggi vocali e file** entrano da uno .zip, ognuno sigillato in questo spazio come un file in una
  chat. Le foto appaiono nella chat man mano che ci arrivi scorrendo, e gli sticker come sticker; tocca una foto o un
  file per vederlo da solo e **Salva** per salvarlo. Messaggi vocali e canzoni si riproducono direttamente nella chat
  con un tocco; un video si riproduce nell’app del telefono dopo averlo salvato. Tieni premuto un messaggio importato
  per **Copia** o **Apri** il suo file. **Cerca in questa chat** trova anche i messaggi importati. I file più grandi di
  4 GB, e quelli che l’esportazione non contiene, restano fuori, e la chat dice dove ce n’era uno.
- **Spazio sul telefono:** mentre entra uno .zip, al telefono serve libero circa il doppio della sua dimensione, perché
  Erevos ne legge una copia e conserva i file sigillati. Anche i file importati sono nei backup, come
  gli altri file.
- **Solo da leggere:** i messaggi importati non vengono inviati come messaggi, quindi l’altro telefono li ha solo se
  condividi la chat con lui. Erevos non può mostrare chi li ha scritti davvero.
- **Notifiche e chiamate** dell’altra app vengono escluse, e la chat dice quante sono.
- **Anche nelle chat nascoste:** nei **Dettagli** di una chat nascosta, **Importa una chat qui** tiene la chat con
  quel posto, crittografata con la sua chiave, e la mostra solo in quella chat, mai in **Impostazioni** → **Dati e
  dispositivi** → **Chat importate**; lì si può solo eliminare. Una chat spostata nelle chat nascoste porta con sé le
  chat importate in essa, tenute solo lì, e le riporta indietro se torna indietro.
- **Elimina messaggi** in una chat lascia quelli importati: eliminali nei **Dettagli** della chat, sotto **Chat
  importate**, o in **Impostazioni** → **Dati e dispositivi** → **Chat importate**.

**Condividila con quella persona:** la persona con cui continua una chat importata può averla anche lei. Nei
**Dettagli** della sua chat, sotto **Chat importate**, tocca **Condividi con** e il suo nome; in **Impostazioni** →
**Dati e dispositivi** → **Chat importate** una chat che continua con qualcuno ha lo stesso pulsante, che apre la sua
chat. Erevos dice quanti messaggi e quanti MB partono, e chiede prima. Poi tutte le chat importate con quella persona
partono insieme, di qualunque dimensione, ogni messaggio con ogni foto, video, messaggio vocale e file conservato, solo
a lei, crittografati end-to-end tramite il tuo server, e la chat dice che l’hai condivisa.

- **Dalla sua parte** non c’è niente da fare: il suo {=Erevos} tiene subito i messaggi, dice nella chat chi li ha
  condivisi, da dove e quanti, e li mostra prima dei nuovi, solo da leggere, come una chat importata. Le foto e i file
  si aggiungono man mano che arrivano, e sotto quella riga dice quanti ne sono arrivati, **File: 3 di 10**. I lati sono
  scambiati: quello che hai scritto tu appare come tuo, alla sua sinistra, e in una chat a due quello che ha scritto
  quella persona appare come suo, a destra; in un gruppo, ognuno tiene il suo nome. Resta solo nella vostra chat lì, e
  può eliminarla nei suoi **Dettagli**. I suoi dispositivi collegati tengono solo i messaggi.
- **Condivisa di nuovo**, prende il posto della copia che aveva, quindi non c’è mai due volte. Una chat che qualcuno ha
  condiviso con te non si condivide oltre.
- **Solo con lei:** solo con un contatto Erevos con cui la chat continua, mai con un gruppo, e non si può inoltrare.
  Nelle chat nascoste funziona allo stesso modo, e dalla sua parte resta nel posto in cui è la vostra chat, anche tra
  quelle nascoste.
- **A turni:** le foto e i file partono dopo i messaggi, qualche decina di MB alla volta: ogni turno aspetta sul tuo
  server finché il suo telefono non lo prende e lo elimina lì, e allora parte il successivo. Così parte una chat di
  qualunque dimensione, ogni file fino a 4 GB, e serve poco dello spazio del server, che altri file condividono; quando
  il server è pieno, Erevos aspetta e richiede, un po’ più tardi ogni volta. Va avanti ogni volta che Erevos è attivo su
  entrambi i telefoni, anche dopo che uno è stato spento o offline per un po’; un turno non preso in 12 giorni torna sul
  server prima che scada. Un file eliminato da questo telefono nel frattempo è nominato come rimasto indietro.
- **A che punto è** si vede sotto la tua riga nella chat, **Condivisione, 40%**. Toccala per **Interrompi la
  condivisione**: quello che aspetta sul server viene tolto, e il suo {=Erevos} elimina quello che è arrivato. Se quella
  persona elimina le chat, si ferma allo stesso modo.
- **Da un server da cui il loro {=Erevos} non prende da solo**, le chat aspettano dalla loro parte un tocco sulla loro riga;
  poi dice a che punto sono, **In arrivo, 40%**, e la tua riga dice **Condivisione · il suo telefono lo sta ricevendo**. Se non è stato possibile prenderle, lo dicono entrambi i telefoni e il loro vibra due volte: lo toccano
  per riprovare. Prenderle da lì senza Tor mostra a quel server il loro indirizzo internet, ed {=Erevos} lo dice prima.
- **Un Erevos precedente** riceve invece un file, **Chat da Telegram.json**, con dentro i messaggi come testo, e nessuna
  delle foto e dei file.

> Il file delle chat importate cresce con quello che porti dentro, quindi la sua dimensione dice più o meno quanto è
> stato importato, ma non in quale spazio.

## Aspetto {#appearance}

**Aspetto** segue Fasouli e il sito LPHL. Si trova in **Impostazioni** → **Aspetto**, in parti che si aprono
ognuna da sola: **Stile e colori** (la finitura, il vetro, lo stile, il tema, i colori e il testo sulle aree colorate
qui sotto, con l’**Anteprima**), **Sfondo**, **Messaggi**, e su Android **Icone del launcher** e **Widget**.

| Impostazione | Scelte |
| --- | --- |
| **Finitura** | **Piatto**, o **Vetro** come su lphl.nekten.eu. Il vetro è di due tipi: **Lastre** (ogni scheda una lastra di vetro sopra lo sfondo) e **Una lastra** (ogni schermata su un’unica lastra smerigliata). |
| **Stile** | **Classic** (lo scuro e oro di Erevos), **Modernist** (Inter Tight), **Nocturne** (sempre scuro, con i suoi colori), **Neon** (LED ciano e magenta che brillano, sopra una griglia che corre verso un sole al tramonto), **Matrix** (verde su nero in monospazio, con codice che piove dietro), **Paper** (blu stilografica su crema, con le grazie, sopra righe con un margine rosso), **Aurora** (viola su un quasi bianco, morbido e arrotondato, sopra pozze di luce menta, lilla e pesca), **Material You** (i colori del telefono, su Android 12 e successivi) e **Personalizzato** (il tuo fondo e il tuo colore d’accento). |
| **Tema** | **Sistema**, **Chiaro** o **Scuro**. Nocturne, Neon e Matrix sono sempre scuri, Paper e Aurora sempre chiari, e Personalizzato è chiaro o scuro a seconda del suo fondo. Material You lo segue. |
| **Colori** | Quelli dello stile, una delle dodici tavolozze di LPHL, o **Il mio colore**. Scegliere una tavolozza con uno stile che ha i suoi colori torna allo stile scelto prima. |
| **Personalizzato** | Con **Personalizzato** scelto: il suo **fondo** (otto chiari, otto scuri) e il suo **accento**. Il testo e le superfici derivano dal fondo, e ogni colore viene controllato perché si legga bene sopra. **Pronti** mostra ogni stile e ogni aspetto pronto come una scheda, con i suoi colori e una riga che lo descrive, e se segue il Tema. Oltre agli stili: **Offset** (carta calda piatta con arancione; si chiamava Carta calda), **Riso**, **Kraft** e **Carta di giornale**, piatti come la stampa, ciascuno con la sua carta scura di notte; **Cianografia**; e quattro in un solo colore, come terminali: **Amber**, **Frost**, **E-ink** e **Camera rossa**. Un tocco imposta Personalizzato con fondo e accento, le lettere, i fumetti e lo sfondo; tutto si può cambiare dopo. **Volti delle persone** e **Volti dei gruppi** prendono ciascuno una forma: Cerchio, Quadrato arrotondato, Quadrato o Foglia (all’inizio persone rotonde e gruppi quadrati arrotondati). Una chat su un’altra rete (Matrix, XMPP, Nostr{~, SMS}) ha la stessa faccia, con gli stessi colori e la stessa forma, e un piccolo segno della rete nell’angolo. Nella lista delle chat gli orari e i titoli delle sezioni sono in piccole lettere da macchina da scrivere, una chat non letta ha una sottile barra dell’accento a sinistra, e il lucchetto della schermata iniziale prende il colore dell’accento. |
| **Testo sulle aree colorate** | **Bianco**, **Come la tavolozza**, o **Il mio colore**. |
| **Carattere** | Le lettere di ogni testo: **Quello dello stile**, **Quello del telefono**, **Con grazie** (piccoli tratti alle estremità delle lettere, come nei libri) o **A spaziatura fissa** (ogni lettera larga uguale, come in una macchina da scrivere). **Strette** mette ogni testo in lettere strette e **Rotonde** in lettere rotonde. Sotto, **Peso dei nomi**, **Peso dei titoli** e **Peso del testo** scelgono ciascuno quanto è pesante quel tipo di testo, o lo lasciano come lo ha lo stile. |
| **Vista di facile lettura** | La prima in Aspetto, per quando lo schermo si vede a fatica: lettere più grandi, colori forti in cui ogni testo ha un contrasto di 7:1 o più e ogni bordo si vede, niente vetro, sfondo, sfocatura o movimento. Finché è attiva vale sopra le scelte qui sotto, che restano per quando la spegni. Al suo interno: lettere proprie facili da leggere, tre dimensioni (il pulsante scelto ha un ✓), «Contrasto più forte» per lettere in nero o bianco puro, e «Senza effetti di movimento né sfocatura», attivo dall’inizio. Se il tuo telefono mostra lettere grandi, la schermata iniziale la propone una volta. Con essa la barra in basso ha {~quattro pulsanti (Messaggi, Chiamate, Contatti, Altro; in «Altro» la Raccolta, i Dispositivi, le Impostazioni e la guida)|tre pulsanti (Messaggi, Contatti, Altro; in «Altro» i Dispositivi, le Impostazioni e la guida)}, ogni pulsante è di almeno 56 dp e nessun pulsante è solo un simbolo: la sua parola è sotto. Come il resto dell’aspetto, va ai tuoi dispositivi collegati quando condividono le impostazioni. La schermata iniziale mostra allora in alto una targa «Messaggi» con le novità e da chi, i pulsanti «Scrivi» e «Cerca», sotto le tue chat fissate come «Persone preferite» con volti grandi; una chat con qualcosa di nuovo è in una cornice con l’ultimo messaggio intero, e quelle lette seguono senza cornice. In una chat tutti i messaggi partono da sinistra: quelli degli altri in un riquadro, i tuoi con una linea alla loro sinistra, e sopra ognuno chi l’ha scritto e quando, «Anna, 15:10», e per i tuoi dove si trova, a parole: «Aspetta qui», «Inviato», «Arrivato», «Letto». Un messaggio vocale mostra «▶ Ascolta» e quanto dura. In alto la chat dice «Indietro» e «Chiama» a parole; le videochiamate sono nei dettagli della chat. «Chiedi prima di chiamare», attivo fin dall’inizio, chiede «Chiamare Anna?» prima che una chiamata squilli. Quando niente porta i messaggi, una riga sopra il campo lo dice: scrivi come sempre, e partono appena c’è una connessione. {~In Chiamate, le perse di oggi stanno a parte in alto, ognuna con un grande «Richiama Anna»; ogni chiamata dice il suo tipo con una parola accanto alla sua freccia, «Chiamata in arrivo», «Chiamata in uscita», «Chiamata persa», con un pulsante «Chiama» a parole.} Una chiamata che squilla mostra «Rispondi» pieno e grande, e molto più sotto «Rifiuta», solo con il bordo; un tocco ciascuno. Nella home il lucchetto è dentro la targa, accanto al nome: «Blocco». {~Sotto la targa una riga contiene «Servizi» e, quando c’è qualcosa, «Cestino». }«Promemoria», «Invita qualcuno», il pulsante di panico e ciò che contiene il ⋯ della home sono sotto «Altro». Le Vie e la riga sulla ricezione non si vedono finché tutto va bene; quando qualcosa non va, una scheda dice cosa, con «Correggi». Ciò che è letto sta sotto «Oggi», «Questa settimana» e «Più vecchi». Una chat con un contatto si legge come un filo: l’ora in una colonna a sinistra, una linea verso il basso con un punto per ogni messaggio, pieno per i tuoi e vuoto per quelli dell’altro, e sopra ognuno chi l’ha scritto; un messaggio che scompare mostra una barra che si svuota e «Scompare tra 58 secondi»; sotto il nome di un contatto verificato di persona c’è scritto «Contatto verificato». In cima a una chat il nome e come è protetta la chat hanno tutta la larghezza, e le chiamate e **Dettagli** sono su una riga loro sotto; in fondo il campo ha tutta la larghezza, e **Allega**, **Sticker**, **Effimero** e il microfono sono sotto. Una parola sotto un pulsante non viene mai spezzata a metà: si rimpicciolisce finché ci sta. Finché è attiva, Aspetto offre solo ciò che cambia ancora (il tema, i volti, la dimensione del testo dei messaggi, la barra, le icone, il widget e la vibrazione) e dice che il resto aspetta; una chat non ha allora un aspetto proprio. |
| **Home e chat** | In **Schermata iniziale**, **Elenco** o **Mappa delle persone**; in **Chat**, **Bolle** o **Filo**, ognuno una scheda con una piccola immagine. La mappa delle persone mette chi hai sentito di recente più vicino a «Tu», al centro, su tre anelli, **Oggi**, **Questa settimana** e **Più vecchie**: fino a 15 volti, i più recenti, ognuno nella forma scelta, con il nome sotto, e un anello del colore d’accento con un numero quando c’è qualcosa di nuovo; il resto è a un tocco in «+N altri». Ogni volto tiene il suo posto e non salta quando arriva un messaggio: cambia solo il suo anello col tempo. Un tocco su un volto mostra una scheda con l’ultimo messaggio, «Apri la chat» e, per un contatto Erevos, «Chiama»; un secondo tocco apre la chat. **Elenco / Mappa** sotto il saluto cambia subito, e resta. Con una ricerca o l’archivio aperto si vede l’elenco. Un attimo dopo che la home appare, come mappa o come elenco, le righe in alto (il riepilogo, Non letti e Vie, i volti fissati) salgono da sole fuori vista, così entra più mappa o più chat; trascina verso il basso per riaverle. Un lettore di schermo legge la mappa come un elenco, anello per anello. Il filo mette i messaggi su una linea del tempo: l’ora in una colonna a sinistra, una linea con un punto per messaggio, pieno per i tuoi e vuoto per quelli dell’altro, sopra «Tu» o il nome, e sotto dove si trova il tuo, a parole. Un vocale ha un ▶ rotondo; un messaggio che scompare mostra una barra che si svuota e «Scompare tra 58 secondi». La vista di facile lettura tiene il suo elenco e il suo filo. L’aspetto di una chat ha **Questa chat**: **Come tutta l’app**, **Bolle** o **Filo**, solo per quella chat, così una chat può leggersi come Filo mentre le altre restano a bolle. Nel filo, tenere premuti l’ora o il nome di un messaggio apre il suo menu, come le sue parole. |
| **Schermata iniziale a schede** | In **Schermata iniziale**, **Pila di schede** fa della schermata iniziale schede una sopra l’altra, chiuse tranne la parte in alto: il nome, quanti messaggi aspettano e qualche parola. Un tocco ne apre una al suo posto: le chat non lette, gli ultimi messaggi di una chat con un campo per rispondere, la settimana dell’Agenda{~, le tue foto}. Le scegli in **Schede della schermata iniziale**, anche sotto ⋯: i non letti in una scheda o in una per rete, una chat o un gruppo, una cartella, i messaggi importanti, l’Agenda, la bacheca o un suo canale, le tue note, quella fissata o una a scelta, e i promemoria{~, ogni parte della Raccolta, una tessera o un biglietto e, su Android, le chiamate perse e i preferiti}. Tieni premuta una scheda per spostarla, darle un colore, lasciarla aperta, nasconderne il testo o toglierla. **Tutte le chat** apre tutto l’elenco, e Indietro torna alle schede. Le chat nascoste non compaiono mai lì. Una chat o una nota con un PIN proprio mostra solo il nome{~, e dove la Raccolta chiede una password le sue schede mostrano solo il loro, finché non attivi **Mostra cosa c’è nella Raccolta**. Finché una scheda della Raccolta mostra cosa c’è dentro, Android lascia la schermata iniziale fuori dagli screenshot e dalle app recenti}. |
| **Sfondo** | Quello che c’è dietro ogni schermata: **Come lo stile** (la scena o il bagliore propri dello stile), **Tinta unita**, o un motivo disegnato tenue nel colore d’accento: **Puntini**, **Griglia**, **Righe**, **Stelle**, **Luci** (morbidi cerchi di luce) o **Sfumatura**; oppure **Foto**, una tua foto, rimpicciolita, ridisegnata e sigillata, sotto un velo perché il testo si legga (**Cambia foto** ne sceglie un’altra). La schermata della password mostra invece quello dello stile. Con una foto, **Sfocatura della foto** è una barra da nitida a del tutto sfocata: sfocata, riquadri e cornici risaltano meglio. |
| **Messaggi** | Come una chat disegna i messaggi: nuvolette **Arrotondato**, nuvolette **Squadrato**, o **Linea**, nessuna nuvoletta ma una linea accanto al testo, come un registro. Nelle nuvolette, i messaggi dell'altra parte sono riquadri come i tuoi, in un colore loro che si legge su qualsiasi sfondo. **Colore dei tuoi messaggi** e **Colore dei messaggi ricevuti**: **Automatico**, come li fa l’aspetto, o un colore a tua scelta; viene schiarito o scurito solo quanto serve perché le parole si leggano sopra. |
| **Dimensione del testo** | Quanto è grande il testo dei messaggi: **Piccolo**, **Normale**, **Grande** o **Più grande**. Il resto della schermata resta com’è. |

Erevos appena installato parte con **Glass** (**Lastre**), **Modernist**, **Sistema**, **Il mio colore** in azzurro, testo **Come la tavolozza**, carattere **Quello del telefono** e messaggi **Squadrato**. Un aspetto scelto prima resta com’era.

Neon, Matrix, Paper e Aurora disegnano una loro scena dietro ogni schermata, Personalizzato tiene il fondo che hai
scelto e Material You i colori del telefono. Il **Vetro** funziona con tutti: una scena resta dietro il vetro, a lastre, e per Personalizzato, un aspetto già pronto e Material You, **Dietro il vetro** sotto **Finitura** sceglie **Il suo sfondo** o **Lo sfondo del vetro**. **Stile e colori** si apre con gli aspetti già pronti; ogni altra scelta della tabella è sotto **Personalizza**. La schermata della password mostra l’aspetto del primo spazio, qualunque fosse aperto per ultimo. La pioggia resta
ferma quando il telefono è impostato per ridurre le animazioni.

L’**Anteprima** mostra alcuni messaggi e pulsanti con l’aspetto che hai scelto. Ogni combinazione viene controllata
perché il testo si legga sempre bene, anche sul vetro.

- **Ogni spazio ha il suo aspetto.**
- **La schermata della password** mostra l’ultimo aspetto usato. Per farlo è conservato fuori dai dati sigillati: non
  dice nulla delle tue chat, ma chi apre il telefono vede quale aspetto usi.
- **Material You** prende i colori che Android ricava dal tuo sfondo (Android 12 e successivi), chiari o scuri come
  dice **Tema**, con pulsanti arrotondati e schede morbidamente arrotondate, nel carattere del telefono. Un nuovo sfondo
  li cambia anche in Erevos, appena torna visibile. Vengono letti sul telefono e non vanno da nessuna parte. Sulle
  versioni di Android più vecchie e su un computer non viene offerto.
- **Icone del launcher** (Android): il colore di ciascuna delle icone di Erevos tra le app del telefono, **Erevos**
  (rossa, apre le chat Erevos, o la chat che hai lasciato aperta){~, **Telefono** (verde, apre il tastierino), **SMS**
  (blu, apre l’elenco degli SMS)} e **Contatti** (viola): rosso, arancione, verde, blu, viola o scuro. Ogni tocco apre
  quello che la sua icona nomina, anche quando Erevos mostrava un’altra di esse. Il colore è del telefono, non di ogni
  spazio, perché le icone appaiono prima che Erevos sia sbloccato. Dopo una modifica alcuni launcher tolgono l’icona
  dalla schermata Home: aggiungila di nuovo dall’elenco delle app.
- **Forma** (Android, sotto **Icone del launcher**): {~l’icona del **Telefono**, quella degli **SMS**, quella della
  **Fotocamera** e }quella dei **Contatti** hanno undici forme ciascuna: **Oggi** (la L di Erevos con una piccola
  bolla scura), **A · Senza nero** (il simbolo bianco e più grande accanto alla L), **B · Simbolo davanti** (un grande
  simbolo bianco e una L piccola), **C · Bolla chiara** (una bolla bianca con il simbolo nel colore dell’icona) e **D
  · L’app con la L dentro** (la forma stessa dell’app, bianca, con la L di Erevos dentro). Altre sei dipingono un
  fondo proprio: **E · Linea sottile** (sottili linee chiare su un tono profondo del colore), **F · Vetro** (un disco
  di vetro sulla grafite, illuminato dal colore), **G · Tenue** (un tono chiaro tenue, le linee in uno profondo), **H
  · Grafite** (il simbolo in metallo argentato sulla grafite, con un tocco di colore), **I · Segnale** (una sottile
  linea bianca sul nero, con un punto di colore) e **J · Trasparente** (il simbolo in vetro smerigliato su una sfera
  di luce del colore; scelta, arriva nel colore in cui l’icona è stata disegnata: {~Telefono verde, SMS blu,
  Fotocamera viola, }Contatti arancione). Ogni icona ha la sua forma e il suo colore: un colore nuovo mantiene la
  forma, una forma nuova mantiene il colore. Dopo un aggiornamento ogni icona resta com’era.
- **Colore dal tema** (Android, sotto **Icone del launcher**): l’icona di Erevos{~, quella del **Telefono**, quella
  degli **SMS**, quella della **Fotocamera**} e quella dei **Contatti** prendono il colore più vicino a quello del
  tema, come la schermata di avvio, e cambiano con esso: con la tavolozza, lo stile, **Il mio colore** e, con Material
  You, lo sfondo del telefono. Android mostra solo i colori con cui l’app è stata fatta, quindi un’icona prende il più
  vicino fra 37 (dodici tinte, ciascuna profonda, viva o tenue, e lo scuro). L’interruttore lo accende per tutte le
  icone; **Dal tema**, il primo fra i colori di un’icona, solo per quella, e un colore suo lo toglie di nuovo. Su **H
  · Grafite** e **I · Segnale** cambia solo il tocco di colore. Sotto **Colori**, **Le icone seguono** le mostra come
  saranno.
- [~] **Fotocamera** (Android, sotto **Icone del launcher**): la fotocamera di Erevos con un tocco. **Metti la Fotocamera
  tra le app del telefono** aggiunge un’icona tutta sua (arancione all’inizio, nel colore che vuoi), e tenendo premuta
  l’icona di Erevos compare anche **Fotocamera**, che si può trascinare nella schermata Home. Entrambe aprono la
  fotocamera della Raccolta, e ciò che scatta va dritto nella Raccolta: con Erevos bloccato, subito, e ciò che ha
  scattato si vede solo dopo la password (**Apri la fotocamera senza la password**, nelle impostazioni della
  Raccolta); con questo spento, dietro la password di Erevos e quella della Raccolta. Nessuna delle due si vede finché
  la Raccolta è spenta in **Moduli** o la calcolatrice sta al posto di Erevos.
- **Punti e numeri sulle icone** (Android): Android dà il punto o il numero di una notifica all’app, non a una delle
  sue icone, quindi nella maggior parte dei launcher, come quelli dei Pixel e di GrapheneOS, quello di Samsung, quello
  di Xiaomi e Kvaesitso, ogni notifica di Erevos (un messaggio, {~un SMS, |}una chiamata, un compleanno) appare uguale
  sulle icone Erevos{~, Telefono, SMS e| e} Contatti; lì Erevos non può cambiarlo. Per lasciare il punto solo ad alcune
  notifiche, disattivalo per le altre nelle impostazioni di Android per le notifiche di Erevos, dove ogni tipo di
  notifica ha un suo interruttore. I launcher di Huawei e Honor accettano un numero per ogni icona: lì, con
  **Impostazioni** → **Notifiche** → **Numero sull’icona** → **Mostra il numero**, l’icona di Erevos stessa mostra i
  messaggi che conta la sua notifica{~, quella degli SMS gli SMS non letti, quella del Telefono le chiamate perse|} e
  quella dei Contatti un compleanno di oggi, ogni numero solo sulla sua icona.
- **Calcolatrice al posto di Erevos** (Android, sotto **Icone del launcher**): una calcolatrice che funziona compare
  tra le app del telefono al posto dell’icona di Erevos. Tocca **Metti la calcolatrice al suo posto**, scrivi due
  volte un codice da 4 a 12 cifre e tocca **Salva**. Da lì in poi apri la calcolatrice, scrivi il codice, poi **=**:
  Erevos si apre, chiedendo la sua password come sempre. Qualsiasi altro calcolo è solo un calcolo. **Cambia il
  codice** lo cambia; **Mostra di nuovo l’icona di Erevos** riporta l’icona, nel suo colore, e dimentica il codice. È
  nascosta solo l’icona: l’elenco delle app di Android, le notifiche, le app recenti e {~le icone Telefono, SMS e
  Contatti|l’icona Contatti} mostrano ancora Erevos. Il telefono conserva solo un hash del codice: è una porta, non la serratura. Una
  volta cancellato Erevos, con la password di panico o con **Cancella spazio di archiviazione** di Android, nessun
  codice lo apre più: la calcolatrice allora apre Erevos, come nuovo, e l’icona di Erevos torna al suo posto.

  **Perché:** chi dà un’occhiata al telefono vede una calcolatrice, non un messenger; la password protegge comunque
  ciò che c’è dentro.
- **Barra in basso**: come appare la barra ai piedi delle schermate principali, disegnata come apparirà. **Set di icone**: **Contorno**, come prima, **Pieni**, **Tessere Erevos** (una tessera colorata con un segno bianco, come il Lucchetto della schermata iniziale), **Cerchi**, **Anelli**, **Vetro** o **Neon**. **Colori delle icone**: **Nel colore dell'aspetto**, **Erevos** (i colori delle tessere) o una tavolozza che dà a ogni scheda il suo colore. **Forma della barra**: **Capsula con cornice luminosa**, come prima, **Pulsanti sospesi**, **Fissa in basso** o **Capsula piccola**. **Parole sotto le icone**: **Sotto ogni icona**, **Solo sotto quella scelta** o **Nessuna parola**. **Aspetto iniziale** la riporta com'era. La barra cambia solo quando lo scegli qui, la Vista di facile lettura mantiene la propria barra, e anche il widget ha il set **Tessere Erevos** e i colori **Erevos**.
- **Widget** (Android): l’aspetto del widget, disegnato come apparirà. **Set di icone**: la forma delle icone
  (**Pieni**, come prima, **Cerchi**, **Riquadri**, **Quadrati arrotondati**, **Bolle**, **Anelli**, **Vetro**,
  **Neon**, **Bicolore** o **Contorno**). **Colori delle icone**: una tavolozza che dà a ogni pulsante il suo colore
  (**Arcobaleno**, **Pastello**, **Neon**, **Tramonto**, **Mare**, **Foresta**, **Autunno**, **Caramella**,
  **Lavanda**, **Fuoco**, **Ghiaccio** o **Retrò anni '80**), oppure **Nel colore del widget**. **Colore**: lo sfondo
  del widget, **Come l’app** (il suo chiaro o scuro e il tuo colore), oppure scuro, chiaro, vetro, senza sfondo, uno
  di dieci colori o una di quattro sfumature. **Disposizione**: **Barra**, **Grande** (il nome dell’app e quanti sono
  nuovi, mai chi o cosa), **Griglia**, **Solo icone**, **Fluttuanti** (senza sfondo) o **Capsula**; per **Grande** e
  **Griglia**, rendi il widget alto due righe nella schermata Home. **Aspetto iniziale** lo rimette com’era. In
  **Ordine dei pulsanti**, l’ordine dei suoi {~cinque|due} pulsanti, da sinistra a destra: tocca ↑ o ↓ per spostare un
  pulsante; **Ordine iniziale** li rimette a posto. È del telefono, uguale in ogni spazio.
- **Vibrazione al tocco** (Android): una breve vibrazione quando tocchi un tasto della tastiera, Invia, Invio o un interruttore, e quando si apre un menu; mai mentre scorri. Attiva, a meno che tu non la spenga qui. È del telefono, uguale in ogni spazio.

- **Ricerca in basso:** mette la ricerca accanto ad **Aggiungi un contatto**, e il suo campo proprio sopra la tastiera, per un telefono
  grande tenuto con una mano. All’inizio disattivato.

## Su un computer {#desktop}

Erevos funziona anche su un computer, Linux, macOS o Windows, come app a sé. Chatta tramite un server, crittografato
end-to-end come sul telefono, e conserva i suoi contatti, messaggi e impostazioni sigillati allo stesso modo.

Con la tastiera, **Tab** passa da pulsante a pulsante e da campo a campo, qui e nel browser, e un bordo nel colore del tuo aspetto mostra dove sei; **Invio** o la barra spaziatrice preme.

1. Installalo. Su Linux: il pacchetto per i sistemi basati su Arch (\`erevos-linux-x86_64.pacman\`, con
   \`sudo pacman -U\`) o l’AppImage. Su un Mac: apri l’immagine disco e trascina Erevos in Applicazioni. Non ha una
   firma Apple a pagamento, quindi la prima volta consentilo in
   **Impostazioni di Sistema → Privacy e sicurezza → Apri comunque**. Su Windows 10 o 11: esegui
   \`erevos-windows-x64-setup.exe\`, che installa Erevos solo per te, senza amministratore, e lo mette nel menu
   Start; oppure, per portarlo su una chiavetta USB, estrai \`erevos-portable-x64.zip\` ed esegui \`Erevos.exe\` nella sua cartella Erevos, senza installare nulla (vedi l’app portatile più sotto). Nessuno dei
   due ha una firma a pagamento, quindi la prima volta Windows dice di aver protetto il tuo PC: tocca
   **Ulteriori informazioni**, poi **Esegui comunque**.
2. Imposta il server e aggiungi i contatti come sul telefono, vedi [Chat tramite un server](#relay). **Copia il mio link
   di contatto** copia il tuo link, da incollare dove deve andare.

- **Quello che fa solo il telefono:** Bluetooth, Wi-Fi Aware e LoRa, e i loro test. I contatti sulla stessa rete Wi-Fi
  li raggiunge come fa un telefono, vedi [Chat con un telefono vicino](#nearby). Il resto è uguale: spazi e seconda
  password, chat nascoste, messaggi vocali, chat importate e backup.
- **Dove conserva le cose:** in una sua cartella (su Linux \`~/.config/Erevos\`, su un Mac
  \`~/Library/Application Support/Erevos\`, su Windows \`%APPDATA%\\Erevos\`), sigillate come sul telefono. Il suo
  archivio di chiavi è sigillato con il portachiavi del sistema (su un Mac il Portachiavi, su Windows la chiave del tuo
  account Windows). Su un sistema Linux senza portachiavi (KWallet o GNOME Keyring), o con uno che Erevos non trova,
  Erevos si apre con un avviso e non conserva nulla: avvia il portachiavi, o dai a Erevos
  \`--password-store=gnome-libsecret\`. Avviato con \`--plain-secrets\`, conserva lì il suo archivio di chiavi così
  com’è, leggibile dal tuo utente: allora imposta un blocco con password. Appena Erevos trova un portachiavi, l’avvio
  successivo sigilla con esso ciò che era stato conservato così.
- **L’app portatile, per Windows e Linux** conserva tutto nella cartella \`data\` accanto a sé, e nulla sul computer: porta l’intera cartella Erevos su una chiavetta USB. Dentro, \`Erevos.exe\` è per Windows e \`Erevos.AppImage\` per Linux, sulla stessa cartella \`data\`: su entrambi i sistemi è lo stesso Erevos, con le stesse chat e lo stesso dispositivo collegato. Non cifra il suo portachiavi con la chiave del tuo account sul computer, che si apre su un solo computer, ma con una frase d’accesso che scegli la prima volta e digiti a ogni apertura. Nessuno può reimpostarla, nemmeno chi ha creato Erevos: senza di essa, solo un backup riporta le tue chat. Per portare le chat da un Erevos installato, fai lì un backup e ripristinalo in quella portatile. Lascia il file \`PORTABLE.txt\` nella cartella: senza di esso (e, su Windows, senza la cartella \`data\`), funziona come l’app installata. Un Erevos più vecchio non apre una cartella \`data\` aperta da uno più nuovo, per non rovinarla: lo dice e non cambia nulla. Per Linux la chiavetta deve essere formattata in exFAT o NTFS, che legge anche Windows: in FAT32, il formato di quasi tutte le chiavette, Linux non avvia nessun programma dalla chiavetta. La formattazione cancella la chiavetta, quindi copia prima altrove la cartella Erevos e rimettila dopo. Linux ha bisogno anche di FUSE 2 per un AppImage (il pacchetto \`libfuse2\`, su alcuni sistemi \`fuse2\` o \`libfuse2t64\`); senza, avviala in un terminale con \`./Erevos.AppImage --appimage-extract-and-run\`, che estrae il programma, non i tuoi dati, nella cartella temporanea del computer mentre è in esecuzione. Il sistema stesso può comunque annotare che un programma è stato eseguito, come per ogni programma, e Windows conserva la regola del firewall se ne hai consentita una; nulla delle tue chat o delle tue chiavi.

**Perché:** senza un portachiavi, l’archivio di chiavi starebbe sul disco così com’è, leggibile dal tuo utente, quindi
Erevos non conserva nulla lì a meno che tu non lo scelga con \`--plain-secrets\`: nessuno spazio per password resta lì
non sigillato a tua insaputa.

- **Il firewall di Windows** chiede, la prima volta che Erevos si apre, se può usare la rete. Consentilo sulle reti
  private, altrimenti telefoni e computer sulla stessa rete Wi-Fi non possono raggiungerlo; i server funzionano in
  entrambi i casi.
- **I messaggi vocali** registrati su un computer sono Opus, su un telefono AAC. Entrambi si riproducono su entrambi.
- **Le foto** arrivano dai file del computer; non c’è la fotocamera. **Salva** chiede dove mettere una foto o un file.
- **Un computer e un telefono possono condividere un account:** collega il computer al telefono, ed entrambi hanno le
  stesse chat e gli stessi contatti, vedi [Dispositivi collegati](#devices). Oppure un backup sposta tutto dall’uno
  all’altro, vedi [Backup](#backup), e da quel momento usa solo uno dei due.
- **In background:** chiudendo la sua finestra, Erevos continua a funzionare nell’area di notifica (su un Mac, nel
  Dock), a meno che tu non lo disattivi: **Impostazioni** → **Notifiche** → **In background** → **Esci alla chiusura**.
  Continua ad attendere sul server: una chiamata squilla, con una suoneria sua, e riporta la finestra, e una notifica
  dice quanti messaggi non sono letti, mai chi né cosa, finché Erevos non si vede di nuovo. Lo apri dalla sua icona
  nell’area di notifica, o avviando di nuovo Erevos, e ne esci dal menu di quell’icona (su un Mac, dal suo menu). Dove
  il desktop non mostra l’area di notifica, come GNOME senza un’estensione apposita, avviare di nuovo Erevos riporta la
  finestra. Una volta uscito non riceve nulla: i messaggi aspettano sul server, e una chiamata appare come chiamata
  persa quando si apre.
- **Le chiamate** squillano mentre Erevos si vede, con una suoneria sua: due squilli brevi ogni 3 secondi, finché la
  chiamata non riceve risposta o finisce.
- **Provato finora** su Linux. Le versioni per Mac e Windows sono compilate e aperte sui computer di GitHub, non ancora
  da una persona.
- **Dalla tastiera:** Ctrl+K cerca nelle chat, Alt+↓ e Alt+↑ vanno alla successiva e alla precedente, ↑ in un campo
  vuoto cambia il tuo ultimo messaggio, Maiusc+Invio fa una nuova riga e Ctrl+/ mostra l’elenco. Su un Mac, ⌘ fa come Ctrl.

## Dispositivi collegati {#devices}

Lo stesso account sul telefono e su un computer, o in un browser: le stesse chat, gli stessi contatti e messaggi su
entrambi. Il telefono resta l’account: solo lui aggiunge contatti, e collega e scollega dispositivi. Ogni dispositivo
collegato ha chiavi sue, che il telefono firma in un elenco dei dispositivi dell’account e dà ai suoi contatti. I
contatti con questa versione scrivono allora anche a ogni dispositivo, crittografato end-to-end, così riceve i loro
messaggi anche a telefono spento; per quelli con versioni più vecchie il telefono passa al computer quello che arriva,
e sigilla per loro quello che scrive il computer. I contatti vedono lo stesso account e lo stesso codice di sicurezza,
qualunque versione di {=Erevos} abbiano.

**Perché:** ogni dispositivo ha chiavi sue, mai una copia di quelle dell’account: Erevos non ha un server che possa
escludere un dispositivo perso, quindi un dispositivo non è mai più di una voce in un elenco che il telefono firma, e
scollegarlo basta. L’elenco ha sempre quattro posti, e quelli che nessun dispositivo occupa contengono chiavi create per
niente, così i contatti non possono capire quanti dispositivi hai. E con il telefono come account, i contatti con
qualsiasi {=Erevos} più vecchio ti raggiungono come prima.

Per collegare un computer:

1. Sul computer, in uno spazio senza chat sue (una nuova installazione, uno spazio aperto da una nuova password, o le
   chat di un computer collegato ripristinate dal suo backup), apri **Impostazioni** → **Dati e dispositivi** →
   **Dispositivi collegati**. Lì **Collega al mio telefono** viene per primo e mostra subito un piccolo codice QR: non
   c’è nulla da scrivere.
2. Sul telefono, scansiona il codice con la fotocamera: Erevos chiede **Collegare … a questo telefono?** Scegli
   quanta cronologia passa (**Tutti**, **L’ultimo mese**, **L’ultima settimana** o **Nessuno**), se **Anche foto e
   file**, poi tocca **Collega**. Tutto qui: il telefono dà al computer ciò che gli serve tramite Nostr, cifrato
   end-to-end, il computer mostra al telefono il suo codice e i codici di sicurezza si confrontano da soli, quindi non
   scrivi né confronti nulla.
   Per più sicurezza, attiva **Verifica con un codice di sicurezza** prima di **Collega**: entrambi gli schermi mostrano
   allora un codice di quattro gruppi di cinque cifre, e il computer viene collegato solo quando tocchi **Coincidono** su
   di esso; **Sono diversi** crea un nuovo codice. Un computer con un Erevos precedente resta in attesa: collegalo
   nell’altro modo, sotto.
3. Se Nostr non è raggiungibile, o il computer non può usare il server, lo dice. Lì tocca **Collega in un altro modo**:
   se chiede un server, quello di LPHL è già inserito, quindi tocca **Accedi con LPHL** per un token tutto del computer,
   o scrivi un altro server e il suo token. Dai un nome al dispositivo e tocca **Collega al mio telefono**: mostra allora
   un codice QR più grande. Scansionalo con il telefono, oppure copia il codice, incollalo sul telefono sotto **Codice
   dal computer** e tocca **Avanti**. Il telefono mostra il nome del computer e un codice di quattro gruppi di cinque
   cifre; scegli come sopra e tocca **Collega**.
4. Solo così il computer mostra anche un codice: se è quello del telefono, tocca **Coincidono**. Se no, tocca **Sono
   diversi**: qualcun altro potrebbe aver letto il suo codice QR, e non gli è arrivato nulla. Le chat nascoste si
   collegano solo così, da dentro, con il codice completo.

Un tablet Android, o un altro telefono con Android o Sailfish OS, si collega anche toccandoli, con l’NFC su entrambi. Sul tablet, tocca **Collega un nuovo dispositivo**, poi **Collega in un altro modo** e **Collega al mio telefono**; sul telefono, tocca **Collega un nuovo dispositivo** e poi **Tocca i telefoni** sotto **Tablet o altro telefono: toccali**, e tieni i due schiena contro schiena. Il telefono prende il codice del tablet come se l’avesse scansionato, e il resto va come in 3 e 4: confrontate su entrambi il codice di quattro gruppi di cinque cifre. Un computer o un browser tiene il codice QR.

Le chat arrivano allora sul computer, e dopo di esse i messaggi scelti.

**I miei dispositivi:** **Dispositivi collegati** si apre su **I miei dispositivi**: prima questo telefono, poi ogni dispositivo collegato su una scheda sua, aperto ora o chiuso da quando, con una parola su ciò che lì è uguale. Tocca una scheda per la sua pagina: una riga per ogni cosa che gli va (chat e gruppi, contatti, foto e file, impostazioni{~, SMS, la Raccolta}{+, account delle reti}), gli interruttori per ciò che va, e **Sicurezza e avanzate** per riportare i messaggi{+, inviare gli account} e scollegarlo. Una riga dice **Uguali · 14:05** solo dopo che il dispositivo stesso ha detto di avere tutto ciò che il telefono gli ha inviato, senza nulla inviato da allora; fino ad allora dice **Inviato, non ancora confermato**, e un dispositivo chiuso lo dice appena viene aperto. Un Erevos più vecchio di questo non lo dice mai, quindi mostra solo ciò che è andato. Su un dispositivo collegato, **I miei dispositivi** mostra lo stesso di sé, e il telefono che tiene l’account.

Mentre **Dispositivi collegati** o le impostazioni di privacy e sicurezza vengono letti, una piccola rotella lo indica; se non si riesce a
leggerli, lo dice, con **Riprova**, e mai le parole dell’errore stesso, che potrebbero nominare un file o
un’impostazione.

- **I messaggi** dei contatti arrivano a entrambi, e ognuno li conserva una volta: uno che arriva di nuovo entro 30
  giorni (fino a 2000 da un contatto) non viene conservato di nuovo, anche dopo che è scomparso o è stato eliminato lì.
  Per questo ognuno conserva, per 30 giorni, quali messaggi sono arrivati e in che giorno, non che cosa dicevano, anche
  dopo che sono scomparsi o sono stati eliminati, e in un backup fatto nel frattempo; il telefono lo conserva anche per
  un contatto che ha collegato un dispositivo. Quello che scrivi sul computer va a un contatto con questa versione
  direttamente da lì, una volta che ha scritto al computer, e altrimenti tramite il telefono: il telefono lo mostra
  come tuo, e il contatto lo riceve dall’account. Quello che scrivi sul telefono appare anche sul computer. Segni di
  lettura, reazioni, messaggi fissati, voti, eliminazioni da entrambi i telefoni, nomi, timer, aspetti delle chat e
  immagini, l’apparire offline e l’accettazione delle richieste vanno in entrambe le direzioni. Un messaggio segnato
  come importante, o un’eliminazione su **Questo telefono**, fatti sul telefono vanno anche al computer; fatti sul
  computer, restano lì.
- **A telefono spento**, i contatti con questa versione raggiungono comunque il computer, e il computer loro: quello
  che scrivono, leggono e a cui reagiscono arriva, e quello che scrivi tu parte. Se il telefono resta spento così a
  lungo che la sua coda sul server si riempie (1000 messaggi), quello che scrivono e leggono raggiunge comunque il
  computer, un lungo messaggio vocale per intero; quello a cui reagiscono, che fissano, votano o eliminano, e le loro
  chiamate, non passano finché il telefono non è di nuovo acceso. Per i contatti con versioni più vecchie (anche aggiungerli) e i gruppi, **il telefono deve essere acceso** e
  raggiungere il server: quello che il computer scrive nel frattempo aspetta sul server, e parte appena il telefono
  torna. Qualcuno di nuovo il cui link di contatto è di questa versione il computer lo aggiunge anche a telefono spento:
  inizia lui stesso la chat, quella persona vede il tuo account come una richiesta, e il telefono la aggiunge anche lui
  appena è acceso. Due o più dispositivi collegati si raggiungono anche direttamente: a telefono spento, ognuno mostra comunque
  quello che gli altri scrivono, leggono e a cui reagiscono, e le modifiche che fanno ai contatti; uno che ha perso il
  primo messaggio di un altro ne riceve uno nuovo un giorno o più dopo. Un computer rimasto spento più a lungo di
  quanto il server conservi i messaggi (14 giorni), o che ha perso il primo messaggio di un contatto, riceve comunque
  quello che scrive dopo: il suo {=Erevos} ricomincia con esso un giorno o più dopo, poi sempre meno spesso, finché non
  risponde. Dopo che un contatto ti elimina e ti aggiunge di nuovo, il computer ricomincia anche con i suoi
  dispositivi.
- **Le foto e i file** che arrivano restano sul server finché sia il telefono sia il computer non li hanno presi; poi il
  telefono li elimina da lì. Uno che il computer non prende mai se ne va quando viene scollegato, o dopo 14 giorni,
  come ogni file non preso.
- **Chat con me stesso** è uguale su ogni dispositivo: una nota, una foto, un file o un messaggio vocale scritti su
  uno vanno agli altri, e così un promemoria impostato, cambiato o visto e una nota eliminata; di due modifiche alla
  stessa nota, resta la più recente. Quello che è stato scritto prima del collegamento va una volta, nei due sensi,
  appena entrambi hanno questa versione. Un promemoria si mostra su ogni dispositivo alla sua ora, e visto su uno se
  ne va dagli altri. La foto o il file di una nota va come copia sul server, eliminata da lì una volta presa, o, per
  due dispositivi o più, lasciata lì finché scade (14 giorni). Le note delle chat nascoste vanno solo nel loro
  collegamento, più sotto.
- **Impostazioni:** la lingua, l’aspetto (lo stile, i colori, la dimensione del testo) e **Ultimo accesso** sono gli
  stessi su ogni dispositivo dello spazio: cambiati su uno, cambiano anche sugli altri. Una foto dietro le schermate
  resta sul dispositivo dove è stata scelta, come tutto ciò che riguarda un solo dispositivo: password, PIN e codice
  di panico, il tempo del blocco, la vibrazione, il server e Tor,{~ i moduli,} il nome del dispositivo. Un dispositivo che
  deve tenere le sue: **Impostazioni** → **Dati e dispositivi** → **Dispositivi collegati** → **Stesse impostazioni su
  tutti i dispositivi** disattivato. Riattivato, prende subito quelle degli altri. Le chat nascoste tengono le loro.
- **Tramite Tor per una chat:** l’interruttore **Tramite Tor** nei **Dettagli** di una chat di Erevos è lo stesso su
  ogni dispositivo: attivato o disattivato su uno, lo è su tutti. Su un dispositivo senza Tor, come l’app web, quella
  chat non invia nulla finché è attivo. Un dispositivo con una versione più vecchia non lo disattiva mai per gli
  altri. Vedi [Tramite Tor](#tor).
- **Sullo stesso Wi-Fi:** il telefono e un computer sullo stesso Wi-Fi o hotspot (con **Trova Erevos sulla stessa rete Wi-Fi**
  attivo) si passano ciò che cambia direttamente lì, anche senza internet; il server riceve comunque la sua copia, che
  allora non cambia più nulla. Solo quelli dello spazio: i collegamenti delle chat nascoste passano dal server.
- **Le chiamate** squillano sul telefono e sul computer. Rispondi su uno dei due: l’altro smette di squillare, e
  dice che si è risposto su un altro dispositivo. Rifiutare una chiamata su uno la rifiuta su entrambi. Con un
  contatto con questa versione, il computer chiama e riceve le chiamate da solo, anche a telefono spento; con uno con
  una versione più vecchia chiama tramite il telefono, che deve restare acceso solo per avviare la chiamata. In
  entrambi i casi la chiamata stessa va direttamente tra il computer e il contatto, crittografata tra loro.
- **Invia più tardi** funziona anche sul computer. A un contatto con questa versione il computer lo consegna da sé
  al server, con una copia per ognuno dei suoi dispositivi, così parte alla sua ora a telefono spento e arriva ai suoi
  dispositivi anche con il suo telefono spento; a uno con una versione più vecchia passa dal telefono. Ogni tuo
  dispositivo lo mostra come programmato, ed eliminarlo su uno qualsiasi prima della sua ora lo annulla ovunque.
- **I gruppi** sono anche sul computer, con i loro messaggi, foto, file e messaggi vocali. Scrivici, rispondi,
  reagisci, vota, fissa, elimina i tuoi per tutti, aggiungi e rimuovi membri, rinominane uno o lascialo, lì come sul
  telefono: il telefono lo fa per il computer, come se fosse suo. Una foto o un file che il telefono conserva va al
  computer come copia sul server, eliminata lì appena il computer l’ha presa. Quello che i membri fanno dopo a un
  messaggio (reagire, votare, fissarlo, eliminarlo per tutti) appare anche sul computer, come un messaggio segnato come
  importante o un’eliminazione su **Questo telefono** fatti sul telefono. Un
  messaggio che il telefono non ha potuto inviare al gruppo (uno chiuso nel frattempo, per esempio) appare sul computer
  come **Non inviato dal telefono**. Creare un gruppo, i gruppi pubblici e le chiamate di gruppo restano per ora sul
  telefono.
- **I gruppi restano su** un dispositivo a tua scelta: sul telefono, in **Impostazioni** → **Dati e dispositivi** →
  **Dispositivi collegati** → **I gruppi restano su**, scegli **Questo telefono** o un computer collegato. Le chiavi dei
  gruppi vanno allora lì, mai copiate, così i gruppi funzionano lì a telefono spento, e lì se ne possono creare di nuovi;
  il telefono e gli altri dispositivi ci scrivono attraverso di esso, quindi deve essere acceso. I membri non vedono
  niente di nuovo: te, come sempre, solo che i tuoi messaggi di gruppo arrivano in un’altra coda. Per spostarli servono
  tutti e due accesi e il server, e i gruppi pubblici restano sul telefono (esci prima da quelli). Per scollegare quel
  computer, riporta prima i gruppi sul telefono. Se è perso, scollegalo comunque: i gruppi allora risultano
  abbandonati sul telefono. Un computer con un {=Erevos} più vecchio non può tenerli.
- **Le chat nascoste e le seconde password** non vanno mai con il collegamento dello spazio: ognuno si collega per conto
  suo, dall’interno. Per un posto di chat nascoste: sul computer, apri quel posto con il suo PIN, nuovo e vuoto come lo
  lascia un nuovo PIN; riceve da solo una sua coda sul server, sullo stesso server delle tue chat; poi tocca **Dispositivi collegati**
  sotto il suo elenco, e **Collega al mio telefono**. Sul telefono, apri lo stesso posto con il suo PIN, tocca
  **Dispositivi collegati** sotto il suo elenco e scansiona il codice del computer con la fotocamera mentre il posto
  resta aperto, oppure incollalo lì; poi come sopra. Un codice mostrato in un posto collega solo un posto, e quello di
  uno spazio solo uno spazio: letto dall’altro, semplicemente decade, e **Collega al mio telefono** ricomincia sul computer. Il posto ha
  allora un collegamento suo, con chiavi sue e un suo elenco di dispositivi, firmato dal suo account, così i suoi
  contatti con questa versione scrivono direttamente al posto del computer. I suoi messaggi, contatti, gruppi, chiamate,
  foto e file e la sua Chat con me stesso vanno tra i due posti come quelli dello spazio tra dispositivi collegati{+, e
  così i suoi account Matrix, XMPP e Nostr, sempre, e di nuovo quando cambiano}. Niente
  di tutto questo si vede nello spazio, nelle sue schermate o sui suoi dispositivi collegati, e il collegamento dello
  spazio non porta mai niente di un posto: quello che un posto tiene del suo collegamento è crittografato con la sua
  chiave, tra valori fatti per niente per gli altri posti, in un file della stessa dimensione che un posto sia collegato
  o nessuno. Il collegamento funziona mentre il posto è aperto, e anche da chiuso se **Ricevere da chiuse** è attivo;
  chiuso senza, niente di esso si sincronizza, e quello che arriva aspetta sul server (14 giorni) finché si apre, da
  entrambe le parti. Sul computer, i nuovi gruppi e le chiamate di gruppo restano sul telefono, una chat non si può
  spostare nel posto né fuori (spostala sul telefono), e una chiamata risposta lì ferma lo squillo del telefono solo
  mentre il posto è aperto sul telefono. Le chat nascoste scrivono ai dispositivi di un contatto con questa versione
  come fanno le tue altre chat, così quelli le ricevono a telefono del contatto spento, e al contatto sembrano le chat
  di un telefono che non ha mai collegato un dispositivo. Una chat spostata nelle chat nascoste sul telefono lascia il
  computer. Spostata nelle chat nascoste, o da lì nelle tue chat, una chat scrive solo al telefono del contatto, come fa
  un {=Erevos} più vecchio, finché non torna dove è stata creata: al suo {=Erevos} viene detto prima, così i suoi dispositivi
  smettono di scrivere ai tuoi, e da questo può capire che la chat ha smesso di conoscere i dispositivi collegati: se
  gli aveva dato l’elenco dei tuoi dispositivi, che è passata nelle chat nascoste. Uno spazio aperto da una seconda
  password si collega solo dal suo interno, a dispositivi suoi.
- **Trasferisci di nuovo i messaggi**, sul telefono, invia di nuovo un periodo della cronologia, con le sue reazioni,
  i messaggi fissati, i voti e quelli segnati come importanti; quello che il computer ha già non viene conservato due
  volte. Se una parte della cronologia si è persa per strada, il computer dice **Alcuni messaggi più vecchi non sono
  arrivati**, e come riprenderli.
- [+] **Matrix, XMPP e Nostr**: ogni dispositivo collegato li riceve, e seguono i cambiamenti sul telefono: un account da cui si esce lì, o sostituito da un altro, se ne va anche dai dispositivi. Il computer accede agli
  account Matrix e XMPP di questo spazio e prende la chiave delle sue chat Nostr, ciascuno come nuovo dispositivo a
  sé: il telefono tiene il suo. Per un computer già collegato, tocca **Invia gli account** sotto di esso sul telefono.
  XMPP e Nostr arrivano da soli. Un server Matrix di rado lascia che il telefono faccia accedere un nuovo dispositivo:
  allora lo dice **Dispositivi collegati** sul computer, e **Accedi a Matrix** lì apre Matrix con l’ID già inserito,
  per la sua password, una volta sola. Le chiavi dell’account arrivano dal telefono, quindi non servono né la chiave
  di sicurezza né la verifica con le emoji, e i messaggi di prima si aprono dal suo backup delle chiavi. Un computer
  che ha già un account suo su uno di essi lo tiene, e quello che non è potuto arrivare ancora (perché era offline,
  per esempio) viene ritentato ogni volta che si apre. Una volta scollegato, il computer esce dagli account che ha
  trasferito. Un posto di chat nascoste collegato per conto suo dà i suoi account allo stesso modo, dai suoi
  **Dispositivi collegati**, allo stesso posto sul computer: mai quelli dello spazio, e quelli dello spazio non vanno
  mai a lui. Ogni dispositivo accede come se stesso, mai con una copia delle chiavi del telefono, che verrebbe usata
  due volte e romperebbe la crittografia; così ciascuno può uscire da solo, dai dispositivi dell’account.
- [~] **Su un computer per un po’** (Android): poche chat di questo telefono nel browser di un computer che non è tuo,
  o dove non deve restare niente. Non si collega niente. In **Dispositivi collegati** tocca **Su un computer per un
  po’**, apri nel browser del computer l’indirizzo mostrato lì, e tocca **Scansiona il codice** per leggere il codice
  di quella pagina. Poi spunta le chat da mostrare, attiva **Sola lettura** se da lì nessuno deve scrivere, e tocca
  **Mostra 1 chat**. La pagina mostra quelle chat come sono sul telefono, e ciò che scrivi lì lo invia il telefono. Il
  telefono deve restare acceso; può essere bloccato. Sullo stesso Wi-Fi i due si parlano direttamente; altrimenti si
  incontrano al server delle chiamate accanto al tuo server, con crittografia tra i due, e il telefono chiede prima il
  numero di due cifre che mostra la pagina: continua quindi solo se quel computer è davanti a te. La pagina ha allora
  l’accesso del telefono a quel server delle chiamate, che finisce da solo entro 12 ore. Le chat nascoste, le chat con
  un PIN proprio o con gli screenshot bloccati, le richieste di messaggi e ciò che si vede o si ascolta una volta sola
  lì non si vedono mai, e i messaggi vocali e i file si aprono solo sul telefono. Si chiude dopo 10 minuti in cui lì
  non si fa niente, al massimo dopo un’ora, appena cambi spazio o usi il codice di panico, dalla pagina, con
  **Chiudilo ora** sul telefono, o dalla sua notifica. Erevos non lascia messaggi né chiavi sul computer, ma uno
  infetto può tenersi ciò che ha mostrato: scegli solo ciò che ti serve.
- [~] **SMS**: gli SMS del telefono possono apparire anche sui dispositivi, e ricevere risposta da lì tramite il telefono,
  una volta attivato in **Impostazioni** → **Telefono e SMS** → **SMS** → **Anche sui miei dispositivi collegati**, vedi
  [SMS](#sms).
- **Scollega**, sul telefono, esclude subito un dispositivo: non gli arriva più nulla, e niente di quello che invia
  viene preso. Ai contatti con questa versione viene detto la prossima volta che il telefono raggiunge il server:
  smettono di scrivergli, e non prendono più nulla da lui. È così che si esclude un computer perso. Se è acceso, gli
  viene detto, e le chat dell’account lo lasciano. Sul computer, **Scollega questo dispositivo** fa lo stesso da lì.
- **Fino a quattro** dispositivi si collegano a un telefono. Un backup non porta i collegamenti, ma dopo averne
  ripristinato uno su un altro telefono, quel telefono chiede a ogni dispositivo che è ancora tuo di collegarsi di
  nuovo, con un tocco su ognuno, vedi [Backup](#backup). Dove Erevos ha il blocco con password, il collegamento chiede prima la password dello spazio, anche nella via rapida; dice che cosa il collegamento consegna, e non porta alcun messaggio a meno che tu non scelga di più.
- **Una parola per ogni dispositivo:** in **Dispositivi collegati** sul telefono, ogni dispositivo mostra **Tiene
  l’account** (questo telefono), **Fidato** (collegato), **In attesa** (Coincidono non ancora toccato lì) o
  **Scollegato**, con il giorno. **Ho perso un dispositivo** dice, prima che tocchi **Scollega ora**, cosa succede subito
  e cosa no: ciò che aveva un computer perso resta lì, dietro il suo PIN, finché non va online, ed Erevos non può
  riprendersi chiavi che un dispositivo ha già. Su un computer, **Ho perso il mio telefono** dice cosa funziona ancora
  senza il telefono e cosa fare: ripristina il backup su un nuovo telefono, e chiedi di ricollegare solo i dispositivi
  che hai in mano.
- **Cosa arriva a loro:** sotto i dispositivi, il telefono mostra cosa ricevono quelli collegati: chat, gruppi,
  contatti, file e segni di lettura{~, e la **Raccolta** e gli **SMS** quando li tocchi}. Le chat nascoste si
  collegano a parte, e il PIN, l’impronta, i permessi e LoRa restano su ogni dispositivo. Mentre arrivano i messaggi, **Dispositivi collegati** sul computer dice **Sto portando i tuoi messaggi…** con quanti sono arrivati finora, e puoi usarlo nel frattempo; lì **Uguale su entrambi** dice che cosa va nei due sensi, e se il telefono non si sente da 45 minuti, una scheda dice che cosa funziona ancora senza.

## Su iPhone, dal browser {#iphone}

Erevos non ha un’app nell’App Store. Su un iPhone funziona come web app, aggiunta alla schermata Home da Safari, senza
account Apple. Chatta tramite un server, crittografato end-to-end come sul telefono, e conserva i suoi contatti,
messaggi e impostazioni sigillati allo stesso modo, nello spazio di Safari per l’app.

1. Apri in **Safari** l’indirizzo del server Erevos che ti è stato dato. Erevos mostra come aggiungerlo: tocca
   **Condividi** (su iOS 26, sotto **•••**), poi **Aggiungi alla schermata Home**, poi apri Erevos dalla schermata
   Home. Richiede iOS 17 o successivi.
2. In Erevos, apri **Impostazioni** → **Privacy e sicurezza** → **Questa web app** e confronta l’impronta della
   chiave di rilascio con quella che ti è stata data con l’indirizzo, carattere per carattere. Se è diversa, elimina
   l’app e dillo a chi ti ha dato l’indirizzo.
3. Imposta un blocco con password (in Erevos, **Impostazioni** → **Privacy e sicurezza** → **Blocco e seconda
   password**). Sul web conta più che mai: vedi più sotto.
4. Imposta il server e aggiungi i contatti come sul telefono, vedi [Chat tramite un server](#relay).

> **Non eliminare mai Erevos dalla schermata Home, né i suoi dati nel browser, per aggiornarlo: i suoi contatti,
> messaggi e impostazioni se ne vanno con lui, e solo un backup li riporta indietro.** Si aggiorna da solo, vedi
> [Aggiornamenti](#updates).

**Come si controlla da sé.** Una web app è codice che invia il server, quindi un server violato, o a cui viene
ordinato, potrebbe inviare codice modificato. Erevos non prende quel codice sulla fiducia:

- La prima volta che si apre, scarica il suo codice con un elenco di ogni file e della sua impronta, firmato con la
  chiave di rilascio, che ha solo la persona che fa le versioni; il server non ce l’ha. Controlla la firma e ogni file,
  li conserva sull’iPhone, e da quel momento esegue solo quelli. Il server non può cambiarli.
- Un aggiornamento viene preso solo se è firmato con la stessa chiave ed è più recente di quello in uso; parte la
  prossima volta che Erevos si apre. Uno non firmato o più vecchio viene rifiutato, ed Erevos lo dice.
- Chi vuole può controllare il server: \`node pwa/release.mjs verify https://<indirizzo>\` controlla la firma e ogni
  file che il server distribuisce, e \`scripts/reproduce-web.sh <versione> https://<indirizzo>\` ricompila quella
  versione dal suo codice sorgente e controlla che ogni file venga uguale.

**Che cosa resta.** Questi sono limiti reali; conoscili:

- **La prima volta** che lo apri, ti fidi del server: è lui che invia la parte che controlla. Il passo 2 è il modo per
  accorgerti di uno sbagliato.
- **La parte che controlla stessa** (il service worker) viene scaricata di nuovo da Safari almeno una volta al giorno,
  e Safari può sostituirla senza chiedere a Erevos. Erevos controlla allora quella nuova rispetto alla versione firmata
  e ti avvisa (**Erevos è stato manomesso**), ma un server che sa come fare potrebbe superare quel controllo. Se vedi
  l’avviso, non aprire più Erevos da quel server finché non viene spiegato. Con un blocco con password le tue chat
  restano sigillate.
- **Niente Bluetooth né collegamento da vicino**{~ e niente SMS}: Safari non li permette.
- **Solo mentre è aperto:** iOS ferma le web app in background, quindi i messaggi arrivano quando apri Erevos; fino ad
  allora aspettano sul server.
- **Le chiamate** squillano mentre Erevos è aperto, con una suoneria sua: due squilli brevi ogni 3 secondi. Safari la
  lascia suonare solo dopo che hai toccato Erevos da quando si è aperto, e non con l’iPhone in silenzioso. Con Erevos
  chiuso una chiamata non squilla: compare solo la notifica «Chiamata», se le notifiche sono attive. Apple non permette
  niente di più a una web app; per squillare come un telefono servirebbe un’app dell’App Store.
- **Le notifiche** mentre Erevos è chiuso sono disattivate finché non le attivi: in Erevos, **Impostazioni** →
  **Notifiche** → **Notifiche ad app chiusa** → **Attiva** (iOS 16.4 o successivi, dalla schermata Home). Quando
  arrivano messaggi, o squilla una chiamata, il tuo server invia un push tramite Apple, ed Erevos mostra quanti messaggi
  sono arrivati dall’ultima volta che l’hai aperto (**3 nuovi messaggi**), o **Chiamata** quando ha squillato solo una
  chiamata, nella lingua dell’app, niente di più. Il conteggio è crittografato per il tuo iPhone: Apple vede quando
  arriva qualcosa per il tuo iPhone, e che usa {=Erevos}, mai che cosa o da chi. Con un server o l’{=Erevos} di un mittente
  precedente alla 2.0.0, o un messaggio che altri telefoni hanno portato al server, non c’è nessun numero: Erevos mostra
  **Nuovo messaggio**, o **Nuovi messaggi** se ne sono arrivati altri, finché non lo apri. Sono per ogni spazio, mai per
  le chat nascoste, e il tuo server deve essere configurato per inviarle. Arrivano anche per la coda di ogni contatto: il
  tuo server ha allora un unico indirizzo push per tutte le code dei tuoi contatti, e Apple riceve un push per ogni
  contatto che ha scritto, a 15 secondi di distanza, quindi da una serie del genere può immaginare quanti hanno scritto
  insieme, mai chi. L’icona di Erevos nella schermata Home mostra allora anche un numero: i messaggi non letti nello
  spazio che avevi aperto, che restano una volta chiuso Erevos, e quelli arrivati dopo (ciò che è arrivato senza numero
  conta per uno), mai quelli di una chat nascosta. **Impostazioni** → **Notifiche** → **Numero sull’icona** lo
  disattiva. Le notifiche funzionano tramite il servizio push di Apple, quello di Google (Chrome, ed Edge su Android,
  Brave e Opera), quello di Mozilla (Firefox) e quello di Microsoft (Edge su Windows): un browser che ne usa un altro
  non può attivarle, a meno che chi gestisce il tuo server non consenta il servizio push di quel browser. Ogni spazio che
  le attiva ha un proprio indirizzo push, quindi nessun server riceve mai quello di un altro spazio, e l’indirizzo non
  lega i tuoi spazi tra loro. Per questo ognuno di quegli spazi ha un proprio service worker nel browser: chi può vedere
  le impostazioni del browser può contarli, e quindi quanti spazi hanno le notifiche attive. Una richiesta di messaggio
  da qualcuno di nuovo, tramite il tuo link di contatto, potrebbe comparire solo quando Erevos si apre. Il numero
  sull’icona compare anche su un Mac con «Aggiungi al Dock» di Safari, e nella web app installata da Chrome o Edge su
  Windows, macOS o ChromeOS. Nessun banner **Nuovo messaggio** compare sopra Erevos mentre è aperto sullo schermo. La
  schermata **Notifiche ad app chiusa** dice quando il browser o il telefono non le consentono e, dopo che le hai
  disattivate, quando il tuo server non ha ancora potuto essere avvisato e potrebbe ancora inviarne una: Erevos glielo
  dice appena riesce a raggiungerlo. Quando il browser cambia il suo indirizzo push, o il servizio push lo lascia
  cadere, Erevos dà da solo al tuo server il nuovo quando torna sullo schermo.
- **Controlla le notifiche**, accanto a **Disattiva** quando sono attive, ridà al tuo server l’indirizzo push per lo
  spazio, i suoi contatti e i suoi gruppi, e dice se questo dispositivo consente le notifiche e ha un indirizzo push,
  e per quanti di essi il tuo server l’ha preso, con l’ora del controllo; mai l’indirizzo stesso. Quando una notifica
  non è arrivata, mostra se manca qualcosa all’iPhone o al server, e ripara ciò che può.
- **Autorizzazioni:** in Erevos, **Impostazioni** → **Generali** → **Autorizzazioni** mostra che cosa il browser
  permette a Erevos di fare: se funziona dalla schermata Home, le notifiche ad app chiusa (necessarie una volta che
  questo spazio le ha attivate), il microfono per le chiamate, la fotocamera per le videochiamate, e se il browser
  conserva per sempre i dati di Erevos. Senza questo, Safari potrebbe cancellare i dati quando l’iPhone ha poco spazio,
  quindi un backup è la rete di sicurezza. Ognuna ha il suo perché, e un pulsante con la domanda del browser stesso;
  dove il browser non chiede più, dice dov’è l’impostazione (**Impostazioni
  → Notifiche → Erevos**, o **Impostazioni → App → Safari → Microfono**). Legge solo quello che dice il browser. Un
  browser non lascia leggere a Erevos il risparmio energetico o la modalità Risparmio energetico, quindi non ci sono.
  Dopo ogni nuova versione firmata si apre da sola quando manca qualcosa di cui hanno bisogno i messaggi, le chiamate o
  i dati. In un altro browser (Chrome, Firefox) è lo stesso, con le impostazioni di quel browser.
- **I backup** si fanno a mano: **Crea un backup** salva il backup e i suoi file tramite il menu di condivisione (File, iCloud Drive o
  un’altra app). Un browser consegna un file solo dopo un tocco, quindi non ci sono backup automatici.
- **I messaggi vocali** registrati su un iPhone sono AAC; si riproducono ovunque.
- **Apple** fa Safari e potrebbe cambiarlo, come con qualsiasi app su un iPhone.

## Su Sailfish OS {#sailfish}

Su un telefono Sailfish OS Erevos è un’app a sé: la stessa app del browser, mostrata dal motore del browser di Sailfish
dentro una finestra Sailfish, con il suo codice installato con l’app e non scaricato da un server. Chatta tramite un
server, crittografato end-to-end come sul telefono, e conserva i suoi contatti, messaggi e impostazioni sigillati allo
stesso modo.

1. Consenti le app esterne al Jolla Store: **Impostazioni → Software non attendibile → Consenti software non
   attendibile**.
2. Copia \`erevos-sailfish-aarch64.rpm\` sul telefono (Downloads) e toccalo in **File**, poi **Installa**. Da un
   terminale (modalità sviluppatore) è \`pkcon install-local erevos-sailfish-aarch64.rpm\`. Richiede Sailfish OS 5
   nella sua versione a 64 bit (aarch64).
3. Imposta un blocco con password (in Erevos, **Impostazioni** → **Privacy e sicurezza** → **Blocco e seconda
   password**). Vedi più sotto perché qui conta.
4. Imposta il server e aggiungi i contatti come sul telefono, vedi [Chat tramite un server](#relay).

- **Quello che fa solo Android:** Bluetooth, Wi-Fi Aware, Wi-Fi Direct{~, LoRa e gli SMS| e LoRa}. La stessa rete Wi-Fi funziona
  anche qui, come su un computer: vedi [Chat con un telefono vicino](#nearby). Il firewall di Sailfish OS lascia già
  entrare la sua porta, la 47905: solo un firewall che hai reso più severo tu ha bisogno di una regola per essa. Il
  resto è uguale: spazi e seconda password, chat nascoste, messaggi vocali, chat importate e backup.
- **Dove conserva le cose:** in \`~/.local/share/erevos\` sul telefono, sigillate come sul telefono. Sailfish non ha un
  portachiavi per le app, quindi l’archivio di chiavi è conservato lì così com’è, leggibile dal tuo utente, e quindi
  da qualsiasi app che gira come te: è il blocco con password che lo sigilla.
- **I backup** vanno in \`Documents/Erevos\` sul telefono, a mano o ogni giorno; copiali da lì su una scheda di
  memoria o su un altro dispositivo. **Salva** mette una foto o un file in Downloads.
- **Le chiamate** squillano mentre Erevos si vede, con una suoneria sua: due squilli brevi ogni 3 secondi, e il
  telefono vibra dove può, finché la chiamata non riceve risposta o finisce. Una chiamata che arriva prima che tu abbia
  toccato Erevos da quando si è aperto può comparire senza suono.
- **Mentre è chiuso:** con uno spazio aperto, un piccolo aiutante di Erevos aspetta sul server mentre Erevos non si
  vede o è chiuso, e non prende nulla. Una notifica dice solo quanti messaggi sono arrivati, mai da chi né cosa, e una
  chiamata suona con la suoneria del telefono, come la imposta il suo profilo, per 45 secondi al massimo; un tocco su
  una delle due apre Erevos. Le chat nascoste allora non dicono nulla. Bloccare lo spazio lo ferma, e dopo un riavvio
  del telefono torna ad aspettare solo quando Erevos apre lo spazio. Come il resto di Erevos qui, va diretto, senza
  Tor. Ogni attesa sveglia il telefono circa una volta al minuto, come su Android.
- **Provato finora** sul motore del browser di Sailfish (Gecko 91) su un computer, chattando con un browser tramite un
  server. La stessa rete Wi-Fi è stata provata contro quella del computer, su un computer. Non ancora su un telefono
  Sailfish.

## Aggiornamenti {#updates}

Erevos chiede gli aggiornamenti a GitHub solo quando tocchi il pulsante, come in Fasouli: un controllo regolare
direbbe a GitHub, ogni giorno, che questo telefono o computer ha {=Erevos}. Su Android ti dice anche quando esce una nuova
versione, senza chiedere a GitHub, come spiega **Avvisato quando esce una nuova versione** più sotto. Per aggiornare:

1. Apri **Impostazioni** → **Generali** → **Aggiornamenti** (o **Cerca aggiornamenti** in fondo alla prima schermata
   di questa guida).
   Mostra la versione che hai, come **Erevos 2.0.0**.
2. Tocca **Cerca aggiornamenti**. GitHub vede allora l’indirizzo internet di questo dispositivo, nient’altro; su
   Android lo vede anche il server della web app, che contiene la firma dell’aggiornamento fatta dal computer delle
   versioni. Mentre tutto nello
   spazio passa da Tor (**Tutto** in Tor), Erevos non controlla, perché aggirerebbe Tor.
   Con **Tramite Tor** attivo, in questa schermata (disattivato finché non lo attivi), interroga solo il server
   dell’app web, tramite Tor, e non GitHub: GitHub non viene interrogato e nulla vede l’indirizzo. È più lento e
   aspetta mentre Tor si avvia; e funziona anche mentre tutto nello spazio passa da Tor.
3. Quando c’è una nuova versione: su Android tocca **Installa**. Si scarica, viene controllata rispetto alla versione
   pubblicata (la sua dimensione e lo SHA-256), e si apre il programma di installazione di Android: tocca lì
   **Installa**. Da Android 14 in poi Android chiede solo se installarla, Erevos si chiude, e una notifica dice quando
   c’è la nuova versione; le chiamate sulla schermata di blocco restano come le hai impostate. Con la calcolatrice al
   posto di Erevos, o con le notifiche di Erevos disattivate, non ne arriva nessuna: riapri Erevos poco dopo. Se lasci
   Erevos prima che Android chieda, lo chiede quando torni. Erevos la offre solo dopo che il computer delle versioni, che tiene la sua chiave offline, ha firmato
   quella build e il suo SHA-256: chi prendesse il controllo del solo account GitHub non potrebbe far installare un
   suo APK. Fino ad allora dice che la versione è uscita ma non è ancora firmata. Quando il server della web app non è
   raggiungibile lo dice, con il motivo, e quando la firma lì non corrisponde dice questo: in entrambi i casi non si
   installa nulla. Un download la cui connessione non porta nulla per un po’ riparte da solo dall’inizio, tre volte in
   tutto; poi Erevos lo dice e non si installa nulla. La prima volta, Android chiede di consentire l’installazione di
   app da Erevos. Su un computer e su Sailfish OS, **Apri la pagina di download** apre la pagina delle versioni:
   prendi il file che Erevos indica, quello del pacchetto che hai, e aggiorna come nella tabella qui sotto.
   Tramite Tor una nuova versione viene segnalata, ma non si scarica qui, perché il suo pacchetto è più grande di
   quanto accetti il Tor di Erevos: disattiva **Tramite Tor** per un momento per installarla, oppure scaricala dalla
   pagina delle versioni in Tor Browser.

[~] **La web app** (su un iPhone, o in un browser) si aggiorna da sola: una nuova versione firmata parte la prossima
volta che Erevos si apre, e **Impostazioni** → **Privacy e sicurezza** → **Questa web app** → **Cerca un
aggiornamento** cerca subito. **Non eliminare mai Erevos dalla schermata Home, né i suoi dati nel browser, per
aggiornarlo: i suoi contatti, messaggi e impostazioni se ne vanno con lui, e solo un backup li riporta indietro.**

Una versione come **4.0.0-rc.1** è una versione di prova prima della 4.0.0 (una release candidate): si installa e si
aggiorna come ogni altra, e la 4.0.0 arriva dopo.

### Erevos, Erevos+ o Erevos Lite, e beta {#update-channel}

Su Android, **Aggiornamenti** dice anche quali versioni sono proposte a questo telefono:

- **Prossimo aggiornamento**: **Erevos Lite** (le chat e chiamate proprie di Erevos, nient'altro; versioni 3.2.x),
  **Erevos** (le sue chat, il Telefono, gli SMS e la Collezione; versioni 3.0.x) o **Erevos+** (tutto questo, con
  Telegram, Messenger, Signal, Session, Matrix, XMPP e Nostr; versioni 3.1.x). All'inizio è scelta quella che hai.
  Ognuna è un'app a sé, con i suoi dati, quindi sceglierne un'altra è un passaggio, non un aggiornamento: **Cerca
  aggiornamenti** la trova e chiede **Passa a …**. Questo Erevos fa allora una copia di tutto, cifrata, qui sul
  telefono (ogni spazio, con i suoi contatti, messaggi e impostazioni{~, e i file della Raccolta, anche se tenuta fuori dai backup, a meno che il suo server WebDAV non li abbia tutti interi}), e Android installa l'altra app accanto a
  questa, se non c'è già. Aprila entro un giorno: chiede se portare le tue chat e le prende; niente lascia il
  telefono. Gli spazi si aprono poi con le loro password, come dopo ogni ripristino. Gli SMS e le chiamate del
  telefono restano nel telefono: rendi la nuova app l'app per SMS e telefono, se li usi. Da quando il passaggio è
  fatto, la vecchia app non riceve né invia nulla e mostra solo il passaggio, così nessun messaggio resta lì senza che
  la nuova lo abbia; **Annulla il passaggio** la riapre come prima. Se la domanda di Android non è comparsa o hai detto di no, **Installa** lì chiede di nuovo.
  Quando la nuova lo prende, la vecchia offre
  **Cancella tutto qui** e **Disinstalla**; un passaggio non preso entro un giorno viene cancellato, e la vecchia app
  si apre come prima. Anche una nuova app già configurata chiede, e ciò che porta prende il posto di tutto ciò che ha.
  Il passaggio richiede spazio libero sul telefono per una copia di tutto: Erevos lo dice prima se non basta. La
  versione F-Droid non ha **Cerca aggiornamenti**, quindi non può avviare un passaggio: usa invece i
  [Backup](#backup).
- **Versioni beta**: disattivato, sono proposte solo le versioni normali. Attivato, anche le beta (come
  **7.0.1-beta.1**): escono prima, per provare, e possono avere problemi. Una beta lo ha attivato all’inizio.
  Disattivalo per uscire dalle beta: la prossima versione normale con un numero di build più alto della beta che hai si
  installa sopra e tiene tutto, senza disinstallare.

Erevos+ richiede Android 8.0 o successivo: su un telefono più vecchio non si può scegliere, e il telefono resta su
Erevos.

L’avviso di una nuova versione segue la stessa scelta. Il computer delle versioni firma ogni edizione e le sue beta a
parte, così una non si installa mai come un’altra.

### Novità {#whats-new}

**Impostazioni** → **Generali** → **Novità** (anche **Novità** in **Aggiornamenti**) dice in breve che cosa ha
cambiato ogni versione, dalla più recente, con il solo numero; la versione che hai dice **Questa versione**. Ogni
versione aggiunge la sua. Il CHANGELOG del codice sorgente racconta ogni modifica per intero.
Ogni versione, lì come qui, dice prima cosa cambia **Per te**, ciò che vedi e usi, poi cosa è cambiato **Sotto il
cofano**: correzioni, velocità, batteria e sicurezza all’interno.

Dopo un aggiornamento, la prima volta che Erevos si apre, una riga di Erevos sopra le chat lo dice: un tocco apre
**Novità**, **✕** la chiude. **Dopo un aggiornamento** → **Non dire niente** in **Novità** la spegne. Una nuova
installazione non dice niente.

### Avvisato quando esce una nuova versione {#release-notice}

Su Android, una volta al giorno, Erevos chiede al server di LPHL se è uscita una nuova
versione. Quando è uscita,
**Erevos** appare in cima alle chat, fissato, con la sua icona: **È uscito Erevos 3.3.0. Tocca per vedere le novità e
aggiornare.**, segnato finché non lo apri, e anche una notifica dice **Erevos 3.3.0 is out**. Tocca l’uno o l’altra
per **Aggiornamenti**, poi **Cerca aggiornamenti**. Se ne va appena hai quella versione.

- **Solo se firmata:** conta solo dopo che il computer delle versioni ha firmato sia la build sia il suo nome, la
  stessa firma che permette ad **Aggiornamenti** di installarla. Così arriva appena quella versione si può installare,
  e il server da solo non può inventarne una.
- **Solo sul server di LPHL:** uno spazio chiede solo mentre usa il server di LPHL e non manda tutto tramite Tor
  (**Tutto** in Tor): il server allora non vede nulla che non veda già. Uno spazio su un altro server, o senza server,
  non chiede nulla; lì te lo dice **Cerca aggiornamenti**.
  L’interruttore **Tramite Tor** in **Aggiornamenti**, uno per questa notifica e per **Cerca aggiornamenti**, solo su
  questo telefono, la fa chiedere tramite Tor: il server allora non vede l’indirizzo del telefono, e anche uno spazio
  che manda tutto tramite Tor chiede. Una nuova versione viene segnalata, ma si installa solo con l’interruttore
  disattivato.
- **Per disattivarlo:** **Impostazioni** → **Generali** → **Aggiornamenti** → **Avvisami quando esce una nuova
  versione**.
- Funziona dalla versione che ce l’ha: quella precedente non dice nulla. Non nella build di F-Droid, che aggiorna
  F-Droid.

**Perché:** così nessuno deve cercare su GitHub, una per una, ogni nuova versione, e GitHub non sa mai quali telefoni
hanno Erevos: il server interpellato è quello con cui il telefono parla già, e quello che dice conta solo con la firma
del computer delle versioni, tenuta offline.

Il resto di questa sezione riguarda l’aggiornamento a mano.

**Dove sono le nuove versioni:** nella pagina delle versioni di Erevos,
\`https://github.com/azzinder/erevos-releases/releases\`. La più recente è in cima, come **Erevos 2.0.0**, con un
file per ogni sistema. Lì restano le cinque più recenti.

**Controlla il file** se puoi, su un computer: ogni versione ha \`SHA256SUMS\`, e nella cartella con i file scaricati
\`sha256sum -c --ignore-missing SHA256SUMS\` deve dire **OK** per ognuno.

**Fai prima un backup** (**Impostazioni** → **Dati e dispositivi** → **Backup** → **Crea un backup**), vedi
[Backup](#backup). Un aggiornamento conserva tutto, ma un backup costa un minuto e copre ogni sorpresa.

| Su | Come aggiornare |
| --- | --- |
| **Android** | **Impostazioni** → **Generali** → **Aggiornamenti** → **Cerca aggiornamenti** → **Installa**, o a mano: apri la pagina delle versioni sul telefono, tocca \`erevos-android.apk\`, poi **Installa**. Si installa sopra quello che hai e conserva tutto. Consenti una volta l’installazione dal browser, quando Android lo chiede. |
| **Linux, basato su Arch** | \`sudo pacman -U erevos-linux-x86_64.pacman\` |
| **Linux, AppImage** | Sostituisci il vecchio \`erevos-linux-x86_64.AppImage\` con quello nuovo e rendilo eseguibile. |
| **macOS** | Apri \`erevos-macos.dmg\` e trascina Erevos in Applicazioni, **Sostituisci**. Poi consentilo di nuovo in **Impostazioni di Sistema → Privacy e sicurezza → Apri comunque**. |
| **Windows, installato** | Chiudi Erevos ed esegui il nuovo \`erevos-windows-x64-setup.exe\`: si installa sopra quello che hai. Windows potrebbe avvisare di nuovo: **Ulteriori informazioni**, poi **Esegui comunque**. |
| **Portatile, Windows e Linux** | In Erevos: **Impostazioni** → **Generali** → **Aggiornamenti** → **Cerca aggiornamenti** → **Aggiorna la chiavetta**. Scarica la nuova versione sulla chiavetta, per Windows e Linux insieme, la prende solo se l’ha firmata la chiave delle versioni, e si riapre come nuova versione; la cartella \`data\` resta com’è. Oppure a mano: chiudi Erevos, estrai il nuovo \`erevos-portable-x64.zip\` e sposta la cartella \`data\` dalla vecchia cartella Erevos alla nuova. Il \`.exe\` portatile delle versioni precedenti teneva i suoi dati sul computer, in \`%APPDATA%\\Erevos\`: esegui invece \`erevos-windows-x64-setup.exe\`, che li trova lì, oppure fai un backup e ripristinalo nella nuova portatile. |
| **Sailfish OS** | Tocca \`erevos-sailfish-aarch64.rpm\` in **File**, poi **Installa**, o \`pkcon install-local erevos-sailfish-aarch64.rpm\`. |
| **iPhone, browser** | Niente da fare: la web app prende da sola una nuova versione firmata quando si apre, vedi [Su iPhone](#iphone). |

- **Contatti, chat e impostazioni restano** su ogni sistema: vivono nella cartella di Erevos, non nell’app.
- **Android, la prima volta dalla pagina delle versioni:** un Erevos compilato su un computer per i test è firmato con
  un’altra chiave, e Android rifiuta di installarci sopra (**App non installata**). Fai un backup, disinstalla {=Erevos},
  installa quello della pagina delle versioni e ripristina il backup. Dopo di che, ogni aggiornamento si installa
  sopra.
- **{=Erevos} da F-Droid**, quando ci sarà, viene aggiornato da F-Droid: i suoi **Aggiornamenti** mostrano la versione e
  lo dicono, senza **Cerca aggiornamenti**. È firmato con la stessa chiave dell’Erevos della pagina delle versioni:
  F-Droid ricompila ogni versione dal suo codice e distribuisce il file firmato della pagina delle versioni solo
  quando la sua compilazione risulta uguale. Così ognuno si installa sopra l’altro e tutto resta: per passare dall’uno
  all’altro, installa l’altro, della stessa versione o di una più recente. Quello di F-Droid non ha **Cerca
  aggiornamenti**, né **Da un telefono vicino**, né backup su Google Drive: passando a lui, questi si fermano, e
  tornano con l’altro.
- **Mai più vecchio:** non installare una versione più vecchia sopra una più recente. I suoi dati potrebbero essere in
  una forma che quella più vecchia non sa leggere. Ripristina invece un backup fatto con quella versione più vecchia.
- **Una versione a cui manca il tuo sistema** lo dice nelle sue note: quella build non è riuscita, quindi prendi la
  versione precedente.

## Erevos a un telefono vicino {#give-app}

Senza internet, un telefono Android con {=Erevos} può darlo a un telefono accanto, in **Impostazioni** → **Generali** →
**Dai Erevos a un telefono vicino** (anche in **Aggiornamenti**). I due telefoni devono essere sulla stessa Wi-Fi, o
l’altro sull’hotspot di questo: attiva prima l’hotspot nelle impostazioni di Android.

1. **Sul telefono che lo dà:** tocca **Avvia**. Compare un codice QR, con la dimensione del pacchetto, e sotto gli
   indirizzi da scrivere invece in un browser.
2. **Su un telefono senza {=Erevos}:** inquadra il codice con la sua fotocamera. Il suo browser apre una pagina, servita
   dal telefono che lo dà, con **Scarica Erevos**: scaricalo e apri il file, e Android lo installa. La prima volta,
   Android chiede di consentire l’installazione di app da quel browser. La pagina mostra lo SHA-256 del pacchetto e
   quello del suo certificato: devono essere quelli che il telefono che lo dà mostra in **Da confrontare**.
3. **Su un telefono con un {=Erevos} più vecchio:** apri invece **Impostazioni** → **Generali** → **Aggiornamenti** →
   **Da un telefono vicino** e fotografa il codice. Erevos scarica il pacchetto e apre il programma di installazione
   di Android solo se il suo SHA-256 è quello del codice, se è Erevos, firmato con lo stesso certificato dell’Erevos
   lì, e più recente.

- **Per quanto:** il telefono che lo dà lo serve finché si vede la sua schermata, dieci minuti al massimo, e si ferma
  prima con **Ferma**. Risponde solo a un indirizzo casuale che nessuno indovina, solo ai telefoni della sua rete, e
  con nient’altro che il pacchetto e la sua pagina: nessuna chat, contatto o impostazione va con esso.
- **Cosa non può controllare per te:** il browser scarica soltanto. Un telefono con un Erevos modificato mostrerebbe
  il proprio certificato, quindi appena hai internet confronta il certificato con quello del sito o della pagina delle
  versioni di Erevos. Erevos stesso, in **Aggiornamenti**, rifiuta un pacchetto firmato diversamente.
- **Non da uno store:** un {=Erevos} installato in parti, come fanno alcuni store, non può essere dato per intero e lo
  dice. L’{=Erevos} di F-Droid, firmato con la stessa chiave, si dà come qualsiasi altro, ma lo dice sul suo schermo e
  sulla pagina: anche sull’altro telefono poi lo aggiornerà solo F-Droid, e un Erevos lì che non viene da F-Droid
  chiede prima di installarlo. L’Erevos di F-Droid non prende nulla in **Aggiornamenti**: lo aggiorna F-Droid.
- Solo su Android. Chiunque sulla stessa rete veda il codice può scaricare anche lui Erevos; non c’è altro da prendere.

**Perché:** dove internet è tagliato, o sorvegliato, o un telefono non raggiunge nemmeno il sito, Erevos può comunque
passare di mano in mano, e il telefono che lo riceve può controllare che sia quello vero.

## Le schermate di test {#tests}

Tre schermate in **Impostazioni** → **Per i test** servono a provare i collegamenti, passo per passo.

- **Test radio (Android):** **Autorizzazioni** chiede ad Android quello che serve alla radio, **Avvia** e **Ferma**
  accendono e spengono Bluetooth e Wi-Fi Aware, **Invia ciao** invia un semplice messaggio di prova al Test radio del
  telefono vicino (una chat non lo mostra), e il **Registro** mostra cosa è successo.
- **Test del server (Wi-Fi):** **Crea coda** crea una coda su un server e mostra due id. Dai l’**ID mittente** al
  telefono che ti scrive, e tieni privato l’**ID destinatario**. **Invia** e **Ricevi** spostano i messaggi a mano.

> Con un solo telefono puoi comunque provare una chat tramite il server: le tue chat e le tue **Chat nascoste** hanno
> ognuna la sua coda sul server e le sue chiavi. Crea entrambe le code sullo stesso server, tocca **Condividi il mio link
> di contatto** in una e copialo, poi aggiungilo nell’altra, e scrivi in entrambe le direzioni. Il link della chat
> stessa viene rifiutato come contatto.

**Registro per i test** annota, quando lo attivi, cosa fa Erevos e gli errori che incontra, per poter trovare un guasto:
mai cosa dice un messaggio o un file, né nomi, numeri, indirizzi o chiavi. Resta solo su questo telefono, cifrato nello
spazio dove l’hai attivato, per 24 ore, e annota solo mentre quello spazio è aperto, niente mentre sono aperte chat
nascoste; disattivato, viene eliminato tutto. **Condividi** lo invia, come testo, all’app che scegli, per esempio in una
chat con chi cerca il guasto. Annota anche ogni volta che Erevos, in primo piano, resta bloccato per mezzo secondo o più, e dopo che cosa, così si trova una schermata lenta. Dice che cosa l’ha trattenuto, e per quanto: la crittografia, la memoria del telefono, leggere e scrivere ciò che conserva, disegnare lo schermo o altro, e niente di questo mentre sono aperte chat nascoste. E quando una foto o un file comincia a partire o ad arrivare, e com’è finita: la rete, più o meno la dimensione e quanto ci ha messo, mai il nome né di chi è. E quanto sono fluide le chat: quanto ha impiegato una chat a mostrare i suoi messaggi e, per ogni scorrimento col dito, i fotogrammi al secondo, il fotogramma più lento e quanti erano lenti, con quanti messaggi ha la chat, mai quale chat. E quanto va veloce il tutto: una volta al minuto, per ciò che ha girato in quel minuto, quante volte e quanto ci ha messo (un messaggio inviato, la sua strada fino a questo telefono, l'avviso che il tuo è arrivato, una foto inviata o presa, la risposta del server, l'apertura di una chat), mai per chi.

## Che cosa è protetto oggi {#privacy}

Erevos dice chiaramente che cosa protegge e che cosa non protegge, ancora.

| Che cosa | Oggi | In arrivo |
| --- | --- | --- |
| **Account, numero di telefono, email** | Non servono. I contatti sono coppie di code a senso unico sul server. | |
| **Contatti e i loro nomi, chiavi, impostazioni del server, aspetto** | Sigillati sul telefono con la chiave di ogni spazio. | |
| **Messaggi tramite un server** | Crittografati end-to-end: PQXDH con ML-KEM-768 all’inizio, poi il double ratchet. Il server non può leggerli, e appena entrambi i telefoni hanno ricevuto un messaggio l’uno dall’altro non può nemmeno distinguerli per conversazione: ognuno è sigillato un’altra volta per il telefono a cui va. Vede quali sono messaggi che qualcuno legge, quali sono comunicazioni tra telefoni, e quali sono chiamate che squillano, come dice ognuno. Non ancora sottoposti ad audit. | Un audit esterno. |
| **Messaggi a un telefono vicino** | Crittografati end-to-end, come tramite il server. Chi ascolta da vicino può capire che dei telefoni con {=Erevos} sono vicini tra loro, e quando e quanto inviano; sulla stessa rete Wi-Fi, può farlo chiunque vi sia collegato, e via Wi-Fi Direct chiunque entri nella rete Wi-Fi creata dai telefoni. Finché il telefono del tuo contatto non è noto, gli altri telefoni con {=Erevos} collegati da vicino ricevono i tuoi messaggi brevi, sigillati. | |
| **Messaggi trasportati da altri telefoni** | Sigillati due volte: end-to-end per il tuo contatto, e per il suo server. Un telefono che ne trasporta uno vede a quale server va, quando, e quanto è grande; non da chi viene o per chi è. Il suo server vede a quale server va, e quel server vede il server di chi lo trasporta, non il suo telefono. Conservati sigillati sul telefono, al massimo tre giorni: quelli per altri in un file del telefono, la cui dimensione mostra più o meno quanti sono; i tuoi nel tuo spazio, sigillati con la sua chiave. Le chat nascoste non vengono mai trasportate. | |
| **Messaggi via LoRa** | Crittografati end-to-end, come tramite il server. Chiunque abbia una radio, a chilometri di distanza, può capire che la tua trasmette, quando e quanto, e il suo segnale può essere seguito fino a dove si trova. Erevos impedisce alla tua radio di annunciare il suo nome e dove si trova (ruolo Client hidden, GPS spento, nessuna posizione fissa) a meno che tu non lo permetta; risponde comunque a una radio che chiede il suo nome. Ogni Erevos sulla mesh riceve i tuoi messaggi LoRa, sigillati. | Impostare il nome della radio da Erevos. |
[~] | **Messaggi via SMS, quando nient’altro funziona** | Crittografati end-to-end, come tramite il server, in SMS dati nascosti. Disattivato finché non lo attivi. L’operatore vede quale numero ha scritto a quale, quando e quanti SMS; mai cosa è stato scritto. Ognuno costa quanto un SMS. | |
| **Chi parla con chi** | Il server vede gli indirizzi IP, gli id delle code, e quando e quanto. Con un secondo server, il tuo server non vede mai il tuo indirizzo. Da un posto prestato sul server di un contatto, ogni server a cui invii lo vede. [Tramite Tor](#tor), una volta che lo attivi, con **Messaggi** nessun server lo vede per quello che scrivi, e con **Tutto** anche per immagini e file; con i bridge, per dove Tor è bloccato, la rete vede solo un bridge. Il broker di Snowflake e i server STUN vedono il tuo indirizzo. | Tor su computer. |
| **La connessione al server** | TLS e, al suo interno, una volta nota la chiave del server, un canale verso quella chiave: il server dimostra di averla a ogni connessione, e il token e ogni richiesta viaggiano crittografati per essa, così qualcuno nel mezzo con un certificato per il nome del server non può spacciarsi per lui. Un server che ha dimostrato la sua chiave una volta non viene mai più raggiunto senza di essa. Un server più vecchio di questa app funziona come prima, e **Come ti colleghi ora** lo dice. La prima chiave arriva dal server la prima volta che gli viene chiesta, o da un link di contatto: chi è nel mezzo proprio quella prima volta potrebbe darne una sua. Con un server nuovo quanto questa app è anche post-quantistico: una nuova chiave ML-KEM a ogni connessione. [La chiave del server](#relay). Non sottoposta ad audit. | La chiave del nostro server integrata nell’app, e negli inviti. |
| **Testi tramite Nostr** | Crittografati end-to-end come tramite un server, poi avvolti un’altra volta per una chiave che il tuo contatto ha dato solo a quella chat, firmati da una chiave creata solo per quel testo. I server Nostr vedono quando e quanto è grande, e che una chiave che non nomina nessuno riceve un testo; il tuo telefono legge tutte le sue chiavi su un’unica connessione, tramite Tor quando Tor è attivo, quindi un server può capire che vengono lette insieme, e da dove solo con Tor spento. Il tuo server li vede solo come riserva, e un campanello per le chat nascoste. [Tramite Nostr](#nostr). | |
[~] | **SMS** | Un SMS normale viene letto dall’operatore telefonico, come ogni SMS. A un numero collegato a un contatto Erevos passa invece da Erevos. Un invito nascosto è un SMS breve in più che l’operatore telefonico vede. | |
| **I contatti del telefono** | Nei contatti di Android stesso, non sigillati da Erevos, come con ogni app per i contatti: ogni app autorizzata a leggerli li vede, e un account (Google) può sincronizzarli. Erevos non li invia da nessuna parte. Un file .vcf salvato da questi è fuori da Erevos, non sigillato.{~ Le chiamate e gli SMS di un contatto vengono letti dal registro chiamate e dagli SMS del telefono solo per mostrare la sua cronologia, e non vengono conservati da nessuna parte.} | |
| **Contatti salvati solo in Erevos** | Sigillati con la chiave dello spazio, o con quella delle chat nascoste per i loro, in un unico file per tutti gli spazi la cui dimensione mostra più o meno quanti sono in tutto, non di chi sono; le loro foto ognuna in un file a sé. Mai nei contatti di Android. Un file .vcf salvato da questi, anche quelli delle chat nascoste, è fuori da Erevos, non crittografato. Le chiamate{~ e gli SMS} verso di loro passano dal telefono, e appaiono nel suo registro chiamate{~ e nei suoi SMS}. | |
[~] | **Chiamate telefoniche** | Normali chiamate telefoniche: le trasporta l’operatore telefonico, che può ascoltarle, come con ogni app Telefono. Android conserva la cronologia delle chiamate, non sigillata da Erevos, come per ogni app Telefono; Erevos la legge, insieme ai preferiti, per mostrarli, ne elimina solo le chiamate che elimini tu, e non ne conserva una copia. La SIM scelta per ogni numero è sigillata nello spazio; le risposte rapide, e quello che è bloccato (solo prefissi, id dei gruppi e orari, uguali per ogni spazio), sono conservati sul telefono, non sigillati. | |
| **Chat importate** | Sigillate nello spazio in cui sono state portate, anche le loro foto e i loro file, ognuno nei suoi pezzi come il file di una chat. La dimensione del file, e quanti pezzi ci sono, dicono più o meno quanto è stato importato, non dove. | Foto e file di Viber, e file oltre 4 GB. |
| **Cronologia dei messaggi** | Conservata sul telefono, sigillata nel suo spazio, senza limiti, in pagine della stessa dimensione mescolate per tutti gli spazi. Si vede solo quanto occupa tutto insieme, non a quale spazio appartiene. L’eliminazione su entrambi i telefoni, e i messaggi effimeri, dipendono dall’{=Erevos} dell’altro telefono. | |
| **Messaggi da vicino** | Si aprono solo nello spazio che ha il contatto. Uno per un altro spazio aspetta in memoria, al massimo sei ore, finché quello spazio non si apre. Uno per le chat nascoste si apre solo mentre sono aperte, o ricevono da chiuse, e lo spazio non sa mai che uno dei loro contatti è vicino. | |
| **Messaggi vocali** | Crittografati end-to-end tramite il server o da vicino, in pezzi: il server, o chi ascolta da vicino, può capire più o meno quanto dura ognuno. Ogni suono è sigillato in un file a sé; quanti file ci sono, e le loro dimensioni, mostrano più o meno quanti ne sono conservati, non in quale spazio. Dissigillati nella cache solo durante la riproduzione. | File audio tutti della stessa dimensione. |
| **Foto e file** | Crittografati end-to-end, tramite l’archivio di file del server, in pezzi della stessa dimensione: il server vede quanti e quando, quindi più o meno quanto sono grandi. Il tuo server vede il tuo indirizzo, come per i messaggi; il contatto li prende tramite il suo server. Le foto perdono luogo, telefono e ora, a meno che non vengano inviate come file; un file conserva quello che dice al suo interno. Sigillati sul telefono nei loro pezzi, mostrati dalla memoria. Le copie salvate sono fuori da Erevos. I backup li contengono, sigillati con la password del backup, in file a parte. Con **SPEED**, possono andare direttamente al telefono del contatto, che vede allora il tuo indirizzo; nessun server ha allora il file, tranne una copia che attende sul tuo per i tuoi dispositivi collegati, o sul suo per i suoi. | |
| **Su un computer** | Sigillato come sul telefono, nella cartella dell’app. Il suo archivio di chiavi è sigillato con il portachiavi del sistema (su Windows, la chiave del tuo account); su un sistema Linux senza portachiavi, Erevos non conserva nulla a meno che non venga avviato con \`--plain-secrets\`, e allora lo conserva così com’è. | |
| **Backup** | Sigillati con una loro password, contengono ogni spazio così come è sigillato sul telefono, con le sue foto, i file e i messaggi vocali in file a parte accanto al backup. I loro nomi dicono che sono un backup di Erevos, e il loro numero e la loro dimensione mostrano più o meno quanto viene conservato. I backup automatici conservano la loro password sul telefono. Inviati a un server solo se ne aggiungi uno: byte casuali con nomi casuali, di dimensioni arrotondate; il server vede il tuo account e quando, e il tuo indirizzo a meno che non passino per Tor. | |
| **Segni ✓✓ e ✓✓✓** | Il telefono del contatto sa quando il tuo ha ricevuto e letto i suoi messaggi, in modo crittografato. In un gruppo non pubblico, lo sa anche il telefono di chi ha mandato il messaggio. Il server, o chi ascolta da vicino, vede un piccolo messaggio in più. | Un interruttore per non dire più quando leggi. |
| **Impronta o volto (Android)** | Disattivato finché non lo attivi. Apre solo lo spazio della prima password: la sua chiave è sigillata nell’Android Keystore, utilizzabile solo subito dopo un controllo forte dell’impronta o del volto, e scartata quando questi cambiano. Qualcuno che ti trattiene può usare il tuo dito. | |
| **Notifiche (Android)** | In background: «Erevos – Ready for calls and messages» (non sulla schermata di blocco), «Incoming call» o «Incoming video call» – «Open Erevos to answer», e «New message» o quanti ne sono arrivati; quando Android o la password lo fermano, «Closed by Android» o «Locked» – «Open it to receive calls and messages again»; un promemoria, «Reminder» o quanti; una nuova versione, «Erevos X is out», o che c’è, «Erevos è stato aggiornato alla X». Mai chi o cosa. A telefono bloccato quella dei messaggi dice solo «Erevos». Le chat nascoste a cui è permesso dirlo mostrano la stessa notifica, contata con il resto: chi la vede e non trova niente di nuovo può immaginare che ce ne siano altre. Come app Telefono, la notifica di una chiamata telefonica dice chi chiama, anche sulla schermata di blocco, come fa quella di ogni app Telefono, ma mai con un nome che conoscono solo le chat nascoste: una chiamata da uno dei loro contatti mostra il numero. | |
| **Widget{~ e Telefono} (Android)** | Il widget, una volta aggiunto, mostra quant{~e chiamate perse, SMS non letti e |i }nuovi messaggi ci sono, mai chi o cosa.{~ Il Telefono si apre senza password solo se lo permetti: allora chiunque abbia in mano il telefono sbloccato vede le chiamate e i preferiti che Android conserva, con i soli nomi dei contatti del telefono.} | |
| **Chiamate** | Crittografate end-to-end (DTLS-SRTP, con la chiave inviata nella chat crittografata). Tra due {=Erevos} abbastanza recenti, i suoi fotogrammi sono inoltre crittografati di nuovo con una chiave concordata nella chat: post-quantistica. Con **ANONYMOUS**, tramite il server delle chiamate: il telefono del tuo contatto non vede il tuo indirizzo IP; il server che lo fa funzionare vede quello di entrambi i telefoni, quando e per quanto tempo, e quanto passa. Con **SPEED**, diretta da telefono a telefono dove può, altrimenti tramite il server delle chiamate: il telefono del tuo contatto vede il tuo indirizzo in entrambi i casi, e così anche i server di supporto. Sulla stessa rete Wi-Fi, ogni telefono vede l’indirizzo dell’altro. Con **INVISIBLE** non ci sono chiamate. I server vedono quando una chiamata inizia a squillare. | Squillo nella web app da chiusa. Chiamate via Bluetooth (lì funziona il walkie-talkie). |
| **Chat di gruppo** | Crittografate end-to-end con MLS (RFC 9420); i membri rimossi non leggono più nulla dopo. La copia di ogni membro è sigillata a parte, quindi i server non possono capire chi fa parte di un gruppo; ogni server vede comunque un messaggio arrivare a una coda. I membri vedono le chiavi e gli indirizzi dei server gli uni degli altri. Foto, file e messaggi vocali passano dall’archivio di file del server di chi invia, come verso un contatto, e restano lì 14 giorni. Non sottoposte ad audit. | |
| **Chiamate di gruppo** | Voce e video, crittografati end-to-end tra ogni coppia di telefoni nella chiamata (DTLS-SRTP, con le chiavi inviate nella crittografia del gruppo). In un gruppo post-quantistico, tra {=Erevos} abbastanza recenti, anche post-quantistiche. Tramite il server delle chiamate, nessun telefono vede l’indirizzo IP di un altro; il server che lo fa funzionare vede quello di ogni telefono, quando e per quanto tempo, e quanto passa. Ogni membro, nella chiamata o no, sa chi ne fa parte. I server vedono quando ne inizia una. | Video con più di quattro persone, tramite un server; più di otto persone. |
| **Gruppi pubblici** | Come le chat di gruppo, e chiunque abbia il link può chiedere di entrare e leggere da quando viene fatto entrare. Le richieste arrivano al server del proprietario sigillate per il telefono del proprietario: il server vede quante e quando, non da chi. I membri vedono gli uni degli altri i nomi scelti, le chiavi create solo per quel gruppo, gli indirizzi dei server e gli ID mittente delle code. Non sottoposti ad audit. | |
| **Anteprime dei link** | Disattivate finché non le attivi. Allora, mentre invii un link, il tuo telefono scarica la sua pagina direttamente dal sito, che vede il tuo indirizzo IP e quando, non per chi è il messaggio. L’anteprima va dentro il messaggio crittografato; il telefono che la riceve non scarica nulla. Con **Tramite Tor** attivo, la pagina viene scaricata solo tramite Tor e il sito non vede il tuo indirizzo IP. Nessuna mentre lo spazio manda tutto tramite Tor, a meno che **Tramite Tor** sia attivo; nelle chat nascoste solo con l’interruttore del loro posto. | |

## Trasparenza {#transparency}

Che cosa conserva il server dietro Erevos (lphl.nekten.eu), e che cosa gli è stato chiesto. Questa pagina esce
dentro ogni versione, quindi è firmata con la versione, come l’app.

**Richieste delle autorità.** Alla data di questa versione: nessuna. Nessuna autorità, tribunale o azienda ha chiesto
dati su chi usa {=Erevos}, e a nessuno è stato chiesto di tacere su una richiesta del genere. Se un giorno questo
paragrafo sparisce, o non dice più «nessuna», prendilo come un segnale. **Perché:** una richiesta che arriva con
l’ordine di tacere non si può raccontare, ma una frase che smette di essere scritta si può notare. Funziona solo finché
viene rinnovata: ogni versione la ripete.

Che cosa conserva il server, e per quanto tempo:

| Che cosa | Per quanto tempo |
| --- | --- |
| **Messaggi in attesa**, crittografati end-to-end | Finché non vengono presi, al massimo 14 giorni. |
| **Foto e file**, crittografati, in pezzi | Come i messaggi: finché non vengono presi, al massimo 14 giorni. |
| **Messaggi inviati per dopo**, crittografati | Finché non arriva la loro ora. |
| **Code**, id casuali senza nome | Finché il loro telefono non le ha usate per 180 giorni. |
| **Righe di accesso**: per ogni telefono, lo SHA-256 del suo token e un nome: lettere e cifre a caso per uno invitato da Erevos 6.0.0 in poi (prima, quello scritto da chi l’ha invitato), o il nome utente LPHL per chi ha fatto l’accesso con LPHL | Finché la riga non viene tolta. |
| **Indirizzi push della web app**, per le notifiche mentre la web app è chiusa | Finché non vengono disattivati nella web app. |

Che cosa non conserva:

- **Nessun elenco delle connessioni.** Il server non scrive nessun log di chi si è collegato o quando, e il server web
  davanti ad esso e alla web app non tiene nessun log degli accessi dal 24 ottobre 2026. Gli errori vengono
  registrati, e un errore può nominare un indirizzo.
- **Nessun contatto, nome o numero di telefono.** Non ne ha nessuno da conservare.

Che cosa vede comunque mentre è in funzione: gli indirizzi IP che si collegano, quando i messaggi arrivano e partono, e
quanto sono grandi, come dice [Che cosa è protetto oggi](#privacy). Durante una chiamata tramite il server per le
chiamate, gli indirizzi IP dei telefoni che vi partecipano.

**Copie.** La cartella del server viene copiata in un backup ogni giorno, con i messaggi in attesa ancora crittografati
end-to-end. Le copie contengono quello che elenca la tabella qui sopra, per tutto il tempo in cui vengono conservate.

**Altri che vedono qualcosa:** la società di hosting (netcup), che gestisce la macchina e la sua rete, e Hetzner, che ospita
l’altra macchina di LPHL, dove le copie giornaliere restano cifrate; l’accesso di
LPHL (Authentik), che vede ogni accesso con LPHL; e per la web app con le notifiche ad app chiusa, il servizio push
del browser (Apple, Google o Mozilla), che vede che è arrivata una notifica, mai che cosa.

**Ogni promessa e la sua verifica:** la pagina [Che cosa promette Erevos](https://github.com/azzinder/Erevos/blob/main/docs/promises.md) (in inglese) elenca che cosa promette Erevos sui tuoi messaggi, con
il codice che mantiene ogni promessa e la verifica che fallisce se non viene più mantenuta. Non è un audit.

## Licenza {#licence}

**Erevos, by azzinder.** Copyright © 2026 azzinder.

Erevos è software libero, con la GNU Affero General Public License, versione 3 o qualsiasi versione successiva
(AGPL-3.0-or-later): chiunque può usarlo, studiarlo, condividerlo e modificarlo. Chi condivide Erevos, modificato o no,
o fa funzionare per altri, attraverso una rete, un Erevos modificato, deve rispettare quella licenza e condividere il
codice sorgente della propria versione con chi la riceve.

### Condizioni aggiuntive

Ai sensi della sezione 7 della licenza, per Erevos valgono anche queste condizioni:

- **Il nome dell’autore.** Le copie e le versioni modificate mantengono l’avviso «Erevos, by azzinder» nella parte
  Informazioni su Erevos dell’app, [Che cos’è Erevos](#about).
- **Una versione modificata lo dice.** Dice chiaramente di essere modificata, e non si presenta come l’Erevos originale.
- **Il nome e il logo.** La licenza non dà alcun diritto al nome «Erevos» né al suo logo: una versione modificata che
  viene data ad altri prende un altro nome.

### Nessuna garanzia

Erevos è offerto nella speranza che sia utile, ma **senza alcuna garanzia**: nemmeno quella che si possa vendere o che
vada bene per uno scopo particolare. La licenza dice di più.

### Chi l’ha fatto

Erevos è fatto con **ingegneria agentica diretta dall’uomo (human-directed agentic engineering)**: azzinder stabilisce
il progetto, i vincoli, che cosa deve fare ogni modifica e quando è finita; gli strumenti di IA scrivono, eseguono i
controlli e correggono.

Erevos è progettato, diretto e mantenuto da azzinder, che ha scelto le sue funzioni e come funzionano, il suo modello di
sicurezza e la sua struttura, lo prova su dispositivi reali e decide che cosa entra in ogni versione. Strumenti di IA
sono stati usati ampiamente per scrivere il codice e i testi, sempre su istruzioni e secondo il progetto di azzinder.

Le parti fatte da altri mantengono i propri autori e le proprie licenze, vedi
[Fatto con l’open source degli altri](#about). I testi completi arrivano con il codice sorgente di {=Erevos}:
\`AUTHORS.md\`, \`CREDITS.md\` e la cartella \`LICENSES\`. Ogni copia di Erevos contiene anche il file \`NOTICES.txt\`, con la licenza di Erevos, \`AUTHORS.md\` e ogni pacchetto con cui è fatto Erevos, ciascuno con il testo della sua licenza: dentro l’app Android, nella cartella delle app per computer e Sailfish, e nell’app web in \`/NOTICES.txt\`. La licenza stessa è su
[gnu.org](https://www.gnu.org/licenses/agpl-3.0.html).

**Perché:** una licenza libera ti protegge solo se puoi leggerla. Dice che cosa puoi fare con Erevos, e che cosa ti deve
chi lo modifica.

Questa parte si apre anche da **Impostazioni** → **Generali** → **Licenza**.

## Cosa arriverà {#coming}

La crittografia end-to-end c’è già, tramite il server e tramite il collegamento da vicino, e la maggior parte di quello
che segue si basa su di essa.

- **Più modi per restare in contatto:** i bridge di Tor per dove Tor è bloccato ci sono già, vedi [Tramite
  Tor](#tor). Prossimo passo: Tor su computer.
  - **Radio LoRa (Meshtastic):** ci sono già, vedi [Con una radio LoRa](#lora). Prossimo passo: impostare il nome
    della radio da Erevos.
  - [~] **SMS:** Erevos come app per gli SMS c’è già, con le foto MMS, gli MMS di gruppo e due SIM, vedi [SMS](#sms).
  - [~] **Telefono:** Erevos come app Telefono c’è già, con la sua schermata di chiamata, vedi [Telefono](#phone).
  - **Email, codici QR, USB, NFC:** per quando nient’altro riesce a passare.
- **Chiamate:** le chiamate vocali e le videochiamate ci sono già, e su Android squillano in background, vedi [Chat
  tramite un server](#relay), e c’è anche un walkie-talkie che funziona perfino via Bluetooth.
- **Gruppi:** le chat di gruppo, con foto, file e messaggi vocali, e le chiamate vocali e video di gruppo ci sono già,
  vedi [Chat di gruppo](#groups). Prossimo passo: video con più di quattro persone, tramite un server su cui la
  chiamata si sposta da sola, sempre crittografata end-to-end.
- **Portare le tue chat:** Telegram e WhatsApp entrano già, con le loro foto e i loro file, e Viber con le sue parole,
  vedi [Chat importate](#import). Prossimo passo: le foto e i file di Viber.
- **Più sistemi:** gruppi pubblici e chiamate di gruppo anche sui dispositivi collegati; l’account, le sue chiamate e
  i suoi gruppi sono già su computer, vedi [Dispositivi collegati](#devices). Linux, macOS e Windows ci sono già, vedi
  [Su un computer](#desktop), l’iPhone dal browser, vedi [Su iPhone](#iphone), e Sailfish OS, vedi
  [Su Sailfish OS](#sailfish); e ci sono anche i backup, vedi [Backup](#backup).

## Domande {#faq}

### Ho dimenticato la mia password.

Non c’è modo di recuperarla. Erevos non conserva niente che possa aprire i tuoi dati senza di essa. Solo se lo sblocco
con [impronta o volto](#lock) è attivo apre ancora il primo spazio: imposta lì una nuova password con
**Cambia password**.

### Un contatto vicino non appare mai come «Vicino».

- Scrivigli: i telefoni capiscono chi è chi dal primo messaggio che
  arriva da vicino. Vengono trovati solo i contatti, quindi prima aggiungetevi a vicenda.
- Tieni uno spazio aperto su entrambi i telefoni: Erevos sullo schermo, o in background con **In background** su
  **Ricevi e squilla**.
- Controlla che il Bluetooth sia acceso (e, su Android 12 e precedenti, la posizione), e che Erevos possa trovare i
  dispositivi vicini (impostazioni di Android → App → Erevos → Autorizzazioni).
- Avvicina i telefoni. Se uno dei due non ha Wi-Fi Aware, si incontrano via Bluetooth, che è più lento ad avviarsi.
- Oppure collega entrambi a una stessa rete Wi-Fi, o all’hotspot di un telefono, con **Trova Erevos sulla stessa rete
  Wi-Fi** attivo. Alcune reti Wi-Fi pubbliche tengono separati i dispositivi collegati: lì non può funzionare. Senza
  una rete Wi-Fi in comune, **Crea una rete Wi-Fi con i telefoni vicini** permette loro di crearne una (Android 10 e
  successivi); dagli fino a un minuto o due.

### Via LoRa non arriva niente.

- Entrambe le radio hanno bisogno della stessa regione e dello stesso primo canale (il suo nome e la sua chiave)
  nell’app Meshtastic, e di essere a portata l’una dell’altra, o di radio che stanno in mezzo.
- **Radio LoRa**, in **Impostazioni** → **Server e reti**, deve dire **Collegato**. Se non lo dice, chiudi l’app
  Meshtastic: una radio si collega a un’app alla volta.
- Partono solo i testi, e solo quando il server non è raggiungibile e nessun telefono è vicino.
- Nell’UE una radio può trasmettere solo un certo tanto ogni ora: dopo molti messaggi, aspetta.

### Un codice di contatto non è stato aggiunto.

Un contatto su un altro server ha bisogno di un link con la chiave di quel server, che hanno i link di un {=Erevos}
aggiornato: la riga sotto la chat nomina quel server. Un codice di un {=Erevos} più vecchio non ha chiavi e viene
rifiutato: chiedine uno nuovo.

### Il server può leggere i miei messaggi?

No. I messaggi tramite un server sono crittografati end-to-end, e solo i due telefoni hanno le chiavi. Il server vede
comunque quali code vengono usate, e quando e quanto arriva ([Gestire un server tuo](#own-relay)). Confronta il codice
di sicurezza, come in [Chat tramite un server](#relay), per essere sicuro che nessuno sia nel mezzo. Niente è stato
ancora sottoposto ad audit.

### Perché Erevos non chiede il mio numero di telefono?

Perché niente ne ha bisogno. Ogni contatto è una coppia di code a senso unico sul server, quindi nessun server ha un
elenco di chi conosce chi.

### Funziona su iPhone o su un computer?

Su un computer, sì: Linux, macOS e Windows, vedi [Su un computer](#desktop).
Su iPhone, sì, dal browser, come web app, vedi [Su iPhone](#iphone).
`;
