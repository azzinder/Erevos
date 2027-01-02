// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

/** The user guide in French. Its format: lib/guide.ts. The same sections, in the same order and shape, as the English one. */
export const guide = `
## Ce qu’est Erevos {#about}

{~Erevos est un coffre-fort privé et une façon privée de parler, dans une seule app.|Erevos Lite est la façon privée de parler d’Erevos, et rien d’autre.} Ce que tu dis{~ et ce que tu gardes} reste
chiffré sur ton appareil, et personne n’a besoin de ton numéro de téléphone, de ton e-mail ni d’un compte pour te joindre.

- **Parle :** messages, appels vocaux et vidéo et groupes, chiffrés de bout en bout. Par un serveur, par Nostr, ou
  sans internet du tout, par des téléphones à proximité ou une radio LoRa. Tu choisis à quel point tu es visible :
  SPEED, ANONYMOUS ou INVISIBLE, en haut des **Réglages**.
- **Garde :** {~la Collection garde tes photos, vidéos, musique et fichiers, chacun chiffré avec sa propre clé, et
  l’appareil photo d’Erevos y met directement ce qu’il prend, jamais dans la galerie du téléphone. Ses **Cartes** gardent les cartes de fidélité avec leur code-barres, les deux faces d’une carte d’identité, les cartes d’embarquement et les billets. }Un second mot de
  passe ouvre un espace caché, les discussions cachées attendent derrière un code PIN, et un bouton panique efface tout d’un coup.
- **Décide :** une sauvegarde chiffrée de tout, dans un dossier, sur ton propre serveur ou Nextcloud. Le serveur de
  LPHL, l’un des tiens, ou aucun : c’est toi qui choisis, et tu peux changer quand tu veux. {~Ton propre serveur Immich peut aussi s’afficher dans la Collection.}
- **Apparence :** les styles LPHL : Classic, Modernist et Nocturne, douze palettes, et le verre comme sur lphl.nekten.eu.

{-**Erevos+** est la même app, avec plus : des discussions avec des gens sur Telegram, Messenger, Signal, Session,
Matrix, XMPP et Nostr, sur Android 8.0 ou plus récent. On y passe, ou on en revient, dans **Mises à jour** : voir
[Erevos, Erevos+ ou Erevos Lite, et bêtas](#update-channel).}

> Les messages sont **chiffrés de bout en bout**, par un serveur comme à proximité, mais rien n’a encore été audité par
> des experts indépendants. [Ce qui est protégé aujourd’hui](#privacy) dit exactement ce qui l’est et ce qui ne l’est
> pas.

Ce guide s’ouvre depuis **Guide d’utilisation** dans le menu de l’écran d’accueil (les trois points en haut). La
recherche en haut du guide y trouve n’importe quel mot. Le guide est dans toutes les langues de l’app, et s’affiche dans celle
que tu as choisie, voir [Langue](#start).

### Qui le fait, et pourquoi

- **Qui :** Erevos, by azzinder : la même personne qui a fait [Fasouli](https://github.com/azzinder/lphl-chrima-releases/releases/latest), une appli privée pour tes finances.
- **Où :** cela n’a pas d’importance. Ce qui compte, c’est que le serveur et l’app pour le navigateur sont ceux
  de son auteur (lphl.nekten.eu).
- **Pour qui :** pour quiconque veut parler avec ses proches sans donner de numéro de téléphone, d’e-mail ni de compte :
  amis, familles, groupes, et ceux qui vivent là où internet est coupé ou surveillé. Et pour ceux qui, sans rien à
  cacher, veulent garder leur espace personnel privé, à l’abri des regards indiscrets.
- **Pourquoi :** parce que les applis connues demandent un numéro de téléphone, savent qui parle à qui, et s’arrêtent
  quand internet tombe. Parce que les « conditions d’utilisation » de certaines d’entre elles ne nous protègent pas, et
  que nous avons des doutes sur la façon dont elles protègent notre vie privée. Parce que d’autres n’ont pas des
  fonctions dont nous avons besoin. Erevos ne demande rien, et trouve un chemin par ce qui est là : internet, le Wi-Fi,
  le Bluetooth, un téléphone à proximité.
- **Qui paie :** personne : pas de publicité, pas d’investisseurs, pas de collecte de données. Qui le veut peut aider
  pour les frais de fonctionnement, comme le serveur : **Réglages** → **Général** → **Soutenir Erevos** donne les
  moyens, Liberapay, PayPal, Monero et Bitcoin. Donner ou non ne change rien dans l’app. **Pourquoi :** chaque moyen
  s’ouvre hors d’Erevos, dans le navigateur ou un portefeuille, seulement quand tu appuies dessus, si bien qu’Erevos
  lui-même n’envoie rien et ne sait jamais qui a donné. PayPal sait qui donne ; Monero ne montre ni qui a donné ni
  combien ; Bitcoin ne montre aucun nom, mais ce que l’adresse a reçu est public.
- **Contact :** **Réglages** → **Général** → **Contact** ajoute l’auteur d’Erevos comme contact, et tu lui écris dans
  Erevos même, avec chiffrement de bout en bout, sans numéro de téléphone ni e-mail.

### Fait avec l’open source des autres

Erevos lui-même est un logiciel libre, sous la licence AGPL-3.0-or-later, voir [Licence](#licence), et il est construit
sur le travail open source d’autres personnes. Voici les principales parties, chacune avec ses auteurs et sa licence :

- **Element Call** (Element ; AGPL-3.0) : les appels Matrix.
- **Arti, lyrebird, Snowflake et WebTunnel** (The Tor Project ; Arti MIT ou Apache-2.0, lyrebird BSD-2-Clause, Snowflake
  BSD-3-Clause, WebTunnel MIT) : Tor dans l’app, et les ponts Tor sur Android.
- **vodozemac** (Matrix.org Foundation ; Apache-2.0) : le chiffrement de Matrix.
- **OpenMLS** (OpenMLS Authors ; MIT) : les groupes chiffrés.
- **Les bibliothèques de RustCrypto et de dalek-cryptography** (leurs développeurs ; MIT ou Apache-2.0 pour RustCrypto,
  BSD-3-Clause pour dalek-cryptography) : le chiffrement lui-même.
- **React Native, Expo et react-native-webrtc** (Meta, 650 Industries et la communauté React Native WebRTC ; MIT) :
  l’app et ses appels.
- **Electron** (Electron contributors ; MIT) : l’app pour ordinateur.
- **Les polices Inter** (Rasmus Andersson et les Inter Project Authors ; SIL Open Font License 1.1) : les polices de
  l’app.

La liste complète, chaque paquet avec sa licence, est dans le fichier \`CREDITS.md\` qui vient avec le code source
d’{=Erevos}.

**Pourquoi :** parce que leurs auteurs ont donné leur travail librement et ont demandé à être nommés, et parce que tu
dois pouvoir voir de quoi Erevos est fait.

Cette partie s’ouvre aussi depuis **Réglages** → **Général** → **À propos d’Erevos**.

## Premiers pas {#start}

Erevos se télécharge depuis sa page des versions, un fichier pour chaque système : voir [Mises à jour](#updates) pour
savoir où, et comment le mettre à jour. Il fonctionne sur Android, sur un ordinateur (Linux, macOS et Windows), sur
Sailfish OS et, depuis le navigateur, sur un iPhone. Si tu es nouveau, ouvre-le simplement : à son premier démarrage,
comme plus bas, Erevos prend de lui-même une place pour tes messages sur le serveur de LPHL, sans numéro de téléphone,
e-mail ni compte. Une invitation de quelqu’un qui l’utilise, un code QR ou un lien, te fait entrer tout de suite, avec
cette personne comme contact (voir Inviter quelqu’un de nouveau, sous [Discuter par un serveur](#relay)).

Au tout premier démarrage, Erevos se configure en quelques courtes étapes, avec un point pour chacune, toutes avant
l’ouverture de son premier espace : **Bienvenue sur Erevos**, avec ce que tu ne donnes pas (ni numéro de téléphone, ni
e-mail, ni nom d’utilisateur, ni compte : tu ajoutes des gens avec un code QR ou un lien) et un nom pour tes contacts si
tu en veux un, avec la langue en haut ; puis **Choisis un thème** : **Système**, **Clair** ou **Sombre**, l’écran changeant dès que tu touches, et dessous les looks tout prêts de l’[Apparence](#appearance), ou celui d’Erevos{~ ; puis **Que vas-tu utiliser ?**, les modules (voir [Modules](#modules)) : ce
que tu désactives ne tourne pas du tout. Les discussions d’Erevos, le Téléphone, les SMS et la Collection sont d’abord
activés}{+, les autres réseaux, sous **Autres réseaux**, désactivés}. Ensuite :

1. **À quel point es-tu visible ?** : les trois choix de [À quel point es-tu visible ?](#direct), avec SPEED déjà
   choisi. Une fois les étapes terminées, Erevos prend de lui-même une place pour tes messages sur le serveur de LPHL,
   sans invitation ni compte (voir **Une place ouverte** sous [Discuter par un serveur](#relay)), sauf si l’invitation
   avec laquelle Erevos a été ouvert apporte un serveur à elle. **Autre serveur (pour les utilisateurs avancés)**, sous
   les choix, choisit à la place les autres façons d’entrer, un compte sur un serveur ou un serveur à toi, dont la page
   s’ouvre une fois les étapes terminées ; **Utiliser le serveur de LPHL** revient à celui de LPHL.
2. **Ne rate rien** : toutes les autorisations qu’Erevos demande, en cinq groupes selon leur usage (Notifications,
   Appels, Messages, En arrière-plan, Rappels), avec le nombre de celles qui sont accordées. **Tout autoriser** pose
   d’abord les questions qu’Android pose dans Erevos même{~, puis pour Erevos comme app Téléphone et comme app SMS},
   puis ouvre chaque écran des réglages d’Android à la suite, quand tu reviens du précédent ; **Continuer sans** les
   laisse à **Réglages** → **Général** → **Autorisations**. Dans un navigateur, l’étape a ce que demande le navigateur,
   sauf les notifications quand l’app web est fermée, qui passent par le serveur : l’écran d’accueil les propose une
   fois les étapes terminées. L’app de bureau n’a pas cette étape.
3. **Garde-le en sécurité** : un mot de passe pour Erevos, tapé deux fois, avec un indicateur et quatre conseils pour en
   avoir un plus solide, l’empreinte ou le visage, et où vont les sauvegardes automatiques : **Sur cet appareil**, dans
   un dossier que tu choisis, **WebDAV** (Nextcloud, ownCloud et d’autres) ou, sur Android, **Google Drive**, qui dit
   d’abord ce que Google sait alors, chacune réglée sur l’écran des Sauvegardes qu’ouvre **Terminé** (voir
   [Sauvegardes](#backup)).

La flèche retour, à côté du bouton principal à chaque étape après la première, et la touche retour d’Android reviennent
d’une étape, avec tout comme tu l’as laissé, et rien n’en est utilisé avant **Terminé**, sauf les autorisations{~, avec
Erevos comme app Téléphone et comme app SMS}, qu’Android garde dès que tu les accordes. Alors le premier espace s’ouvre
déjà aussi visible que tu l’as choisi, verrouillé par ton mot de passe si tu en as tapé un, qu’il ne redemande pas, et
avec l’empreinte ou le visage activé si tu l’as choisi. L’écran d’accueil dit **Prêt**, avec ton nom, et propose **La
personne est à côté de moi** et **La personne est loin** pour ton premier contact, avec ce qu’une place gratuite sur le
serveur de LPHL peut faire chaque jour et une ligne pour une autorisation qui manque encore. Jusqu’à **Terminé**, Erevos
redémarre à l’étape où tu t’es arrêté, avec ce que tu as choisi, sauf le mot de passe, qui n’est jamais gardé : tu le
tapes à nouveau. Ouvert avec une invitation, Erevos la montre une fois les étapes terminées.

- **Le nom :** ce n’est pas un nom d’utilisateur : personne ne le cherche, et il n’a pas besoin d’être unique. Il part,
  chiffré, seulement vers ceux que tu ajoutes, et **Mon nom**, sous Réglages → Confidentialité et sécurité, le change.
- **Venir d’un autre téléphone :** sur Android, **Le ramener ici**, à côté de **J’ai déjà {=Erevos} sur un autre
  téléphone** sur le premier écran, saute le nom{~ et les modules}, que la sauvegarde apporte. L’espace s’ouvre,
  **Ouvrir les sauvegardes** la restaure (voir [Passer à un nouveau téléphone](#new-phone)), et les étapes continuent
  sans **À quel point es-tu visible ?**, que la sauvegarde apporte aussi : les autorisations, puis l’empreinte et où
  vont les sauvegardes automatiques, qui restent propres à chaque téléphone ; un verrouillage par mot de passe
  qu’apportait la sauvegarde apparaît comme activé. **Je n’ai pas encore de sauvegarde** dit comment en faire une, et
  **Commencer sans sauvegarde** commence comme quelqu’un de nouveau.
- [~] **Sur un ordinateur ou dans un navigateur :** **J’ai déjà Erevos sur mon téléphone** saute les étapes et ouvre **Appareils
  associés**.

L’écran d’accueil est la liste de tes discussions, celle qui a bougé en dernier en haut. Chacune montre l’image du
contact, le dernier message avec ses marques, quand il est arrivé, et combien de ses messages tu n’as pas lus. Une
horloge à côté signifie que ses messages disparaissent. **Rechercher dans les discussions** trouve une discussion par
son nom ou son dernier message, et, sous les discussions, les messages qui contiennent ce que tu tapes, dans toutes les
discussions de l’espace : appuie sur l’un d’eux pour ouvrir sa discussion à cet endroit. Dans une discussion, ses
détails ont **Rechercher dans cette discussion** : ▲ et ▼ vont à ce qu’elle a trouvé plus tôt et plus tard. L’une comme
l’autre ne cherche que sur ce téléphone : dans ce qu’il garde scellé{~, et **Rechercher dans cette discussion** aussi dans
les SMS que montre la discussion d’un contact} ; les discussions masquées ne se cherchent que de l’intérieur. Une longue
discussion s’ouvre sur ses derniers messages et ne dessine que ceux proches de l’écran, pour défiler légèrement quelle que soit sa longueur : les plus anciens, dont ceux importés de Telegram ou WhatsApp,
sont là quand tu remontes ; aller
à un message plus ancien (depuis la recherche, un message avec étoile ou celui auquel un message répond) t’y amène directement.
Chaque discussion s’ouvre sur son dernier message, avec la barre de message en dessous : les discussions avec des
contacts{~, les groupes et les conversations SMS| et les groupes}{+, comme les discussions Matrix, XMPP et Nostr}. Quand tu as un peu remonté,
des flèches rondes apparaissent en bas à droite, dans chacune : celle du haut va au début de la discussion, celle du bas
revient à sa fin. Entre les deux, si des messages étaient nouveaux à l’ouverture, une double coche va au premier d’entre
eux, là où tu en étais, tant que ce message n’est pas à l’écran. Depuis le début, les messages suivants arrivent tout seuls quand tu
fais défiler vers le bas ; écrire un message, ou la flèche du bas, ramène à la fin.

**Pourquoi :** une longue discussion s’ouvre sur ses derniers messages pour s’ouvrir tout de suite : tout afficher d’un
coup serait lent, surtout sur les téléphones anciens. Les discussions masquées sont exclues de la recherche de l’écran
d’accueil pour que l’écran d’accueil ait le même aspect, qu’un espace en ait ou non : leurs messages ne peuvent être lus
que tant que leur code PIN les tient ouvertes.

**En haut et en bas :** l’écran d’accueil te salue selon l’heure, et deux cartes disent ce qui attend : **Non lus**,
combien de messages dans combien de discussions (touche-la pour ne voir que celles-là, et encore pour toutes), et le
prochain **Rappel** (touche-le pour ouvrir la Discussion avec moi-même, ou, s’il n’y en a pas, pour en écrire un).
Dessous, dans Tout, tes discussions épinglées forment une rangée de visages, **Moi** (Discussion avec moi-même)
d’abord ; maintiens un visage appuyé pour les mêmes choix qu’une ligne. Un visage avec du nouveau a l’anneau de la couleur d’accent et, à son coin, combien. En bas, une barre mène à **Messages**{~,
**Appels**}, **Contacts**{~, **Collection**} et **Appareils** ; les Réglages restent dans le menu en haut. **Réglages**
→ **Apparence** → **Style et couleurs** → **Mouvement** coupe les **Effets de mouvement**, qui restent de toute façon
immobiles tant que le téléphone demande moins de mouvement.
Fais glisser la ligne d’une discussion vers la gauche pour **Sourdine** et **Archiver**. Avec les effets de mouvement,
les cartes et les lignes montent l’une après l’autre, les écrans glissent depuis la droite et le fond s’adoucit quand la liste défile dessus. Dans une discussion, les derniers
messages montent, celui que tu envoies arrive depuis la barre, les points de « écrit… » sautillent, les barres d’un
message vocal bougent pendant la lecture, une lumière lente tourne autour du micro et les volets montent d’en bas.
{~Sur un ordinateur, ou dans une fenêtre de navigateur d’au moins 1000 points de large, la barre se tient à gauche avec
**Réglages** en bas, et la discussion d’un contact s’ouvre à côté de la liste au lieu de la recouvrir ; à partir de 1280 points de large, les
**Détails** du contact se tiennent à côté de la discussion. Fais glisser le bord entre la liste et la discussion, ou entre la discussion et les détails, pour élargir ou rétrécir l’un d’eux ; l’ordinateur le garde, et un double clic sur le bord le remet. Le bouton en haut de la barre la réduit aux icônes, puis la masque sauf un mince bord, puis la montre de nouveau entière. Le bouton en haut des détails les masque aussi sauf un mince bord, dont le bouton les ramène ; toucher le nom les ramène aussi.}{~ Toute discussion s’y ouvre, groupes aussi, et SMS}{+, et les discussions Matrix, XMPP et Nostr}{~ ; sa flèche retour la ferme.}

**L’apparence :** le salut est grand et se fond dans la couleur d’accent ; si tu as donné ton nom, il te salue par ton prénom. Dessous, deux tuiles côte à côte : **Non lus** avec un petit anneau lumineux et **Voies**, un point pour chaque chemin vers l’extérieur, allumé tant qu’il marche (touche-la pour les Voies). Tant que tu partages où tu es, une pilule sombre tout en haut le dit ; touche-la pour voir avec qui. Avec le verre, les cartes sont en verre profond, leurs bords éclairés d’en haut à gauche ; tes messages brillent dans l’accent et ceux des autres sont en verre. La photo d’un contact dans ses détails et pendant un appel a un halo de lumière, qui respire lentement pendant l’appel tant que les **Effets de mouvement** sont activés. Sur un téléphone avec Android 12 ou plus récent, le verre est du vrai verre : ce qui est derrière la barre du bas, la barre de message, la barre du haut d’une discussion, les cartes de l’accueil et une feuille devient flou, comme dans un navigateur.

**Lignes, messages et + :** une discussion avec des messages non lus brille doucement dans la liste, son dernier message en gras. Avec les **Effets de mouvement** activés, celle que tu archives d’un balayage s’efface, et un message que tu maintiens appuyé se soulève de la discussion : la discussion derrière s’assombrit (et se floute dans un navigateur), les réactions viennent au-dessus et ce que tu peux faire en dessous, sur du verre. Le panneau sous **+** est en verre lui aussi, et pendant qu’une photo ou un fichier se prépare, la ligne au-dessus de la barre compte la part chiffrée. **+** retourne la barre de message comme une carte, autour de son milieu horizontal, en s’effaçant pendant qu’elle tourne : son autre face a **✕** et, champ vide, le champ lui-même et au-dessus des tuiles colorées, quatre par rangée, chacune avec son nom : **Envoyer plus tard**, l’appareil photo, une photo (ou une vidéo), un fichier, **Message éphémère**, le lieu, un sticker et un rappel, qui arrivent l’une après l’autre. **✕** la retourne ; un appui sur le champ, ou à côté des tuiles, amène aussitôt le clavier. Le reste attend derrière **Plus** sous les tuiles : il ouvre sous la barre le panneau avec ce que la barre n’a pas, et **Moins** le ferme. Avec quelque chose de tapé, **+** ouvre tout le panneau. Les tuiles du panneau sont colorées aussi, chacune de sa couleur comme celles de la barre, et viennent par groupes : d’abord les photos et l’appareil photo, puis les fichiers, le papier et les croquis, puis le lieu, le sondage, le contact, le rappel discret et le rappel.

**Une couleur pour chaque personne :** dans un groupe, chaque membre a sa propre couleur, tirée de sa clé, toujours la même : son nom et un fin bord à gauche de ses messages la prennent, ainsi que l’anneau autour de sa photo dans la liste des membres. **Vue facile à lire** garde la seule couleur claire. Pour voir aussitôt qui a dit quoi, donnez une couleur à toute la bulle de quelqu’un : maintenez un de ses messages et choisissez **Couleur pour** et son nom, ou touchez le point à côté de son nom dans la liste des membres{+ ; aussi dans les groupes Matrix et XMPP, depuis le message}. **Automatique** la retire. Les mots restent faciles à lire. En **Fil**, en lignes ou dans un style lumineux, seuls le nom et le bord prennent la couleur. Elle est gardée pour ce groupe sur cet appareil, chiffrée, et personne d’autre ne la voit. Un message où vous mène une réponse, une recherche ou une mention s’allume dans la couleur de qui l’a écrit (les vôtres dans la couleur d’accent), avec une douce lueur tant que les **Effets de mouvement** sont activés.

**Dossiers :** maintenez une discussion sur l’accueil et touchez **Dossiers…** pour la mettre dans un dossier à vous, ou en créer un nouveau avec elle ; une discussion peut être dans plusieurs. Dès qu’il y a un dossier, des puces sous les services affichent **Toutes** et chaque dossier avec ses non-lus : un toucher n’affiche que ses discussions. Maintenez la puce d’un dossier pour le renommer ou le supprimer ; ses discussions restent telles quelles. Les dossiers restent sur cet appareil seulement, avec les autres données de l’espace{~, et les SMS gardent leurs propres dossiers}.

**Croquis :** sous **+** dans une discussion ou un groupe, **Croquis** ouvre un carré blanc où dessiner avec le doigt, en quelques encres et trois épaisseurs, avec **Annuler** et **Tout effacer** (Annuler ramène ce que Tout effacer a enlevé ; quitter avec un dessin fait demande d’abord). **Envoyer** en fait une image et l’envoie comme une photo, chiffrée.

**Recherche avec filtres :** touche la loupe en haut de l’écran d’accueil : la recherche s’ouvre dans un cadre et des puces apparaissent dessous : **Photos**, **Liens**, **Messages vocaux** et **Fichiers**, **Dans quelle discussion**, **De qui**, et jusqu’à quand (**Aujourd’hui**, **7 derniers jours**, **30 derniers jours**, **Dernière année**). Avec un type choisi, inutile de taper : tous les messages de ce type sont trouvés. Les mots cherchés sont mis en lumière dans chaque message trouvé, les photos trouvées s’affichent en grille, et un toucher ouvre la discussion à ce message. La recherche se fait sur cet appareil seulement : rien n’en part vers un serveur.

**Fils et réponses :** sous un message auquel on a répondu, une pastille dit combien de réponses a son fil, avec les visages de ceux qui les ont écrites ; touche-la pour ouvrir le fil. Dans un fil, **Au message ↑** ramène à son premier message dans toute la discussion, et le champ dit **Répondre dans le fil…**. Dans un message qui répond à un autre, la ↑ près de la citation remonte à celui-ci et l’éclaire un instant. Remonté pendant que des messages arrivent, la flèche vers le bas les compte : **↓ 3 nouveaux messages**. Dans un groupe, deux personnes qui écrivent sont nommées toutes deux, avec leurs visages.

**Quand un message ne part pas :** si un texte ne peut ni partir ni attendre, ses mots reviennent dans le champ, et une bande douce au-dessus de la barre de message dit **Non envoyé : le texte est revenu dans le champ**, avec la raison. **Réessayer** l’envoie encore une fois ; **Modifier le texte** vous place dans le champ pour le corriger ; **✕** masque la bande. Quand le serveur ne répond pas pendant un moment, une bande au-dessus de la barre d’une discussion dit que vous pouvez écrire comme d’habitude : les textes passent par les chemins qui les prennent encore, et les photos, fichiers et messages vocaux attendent ici, chiffrés, et partent d’eux-mêmes dès que le serveur répond ; ou, quand rien ne prend les messages, que ce que vous envoyez attend ici, chiffré. **✕** la masque jusqu’à ce qu’elle dise autre chose. Pas dans les discussions cachées.

**Écrans vides :** une discussion sans message montre ce qu’elle garde dans un halo doux, avec **Dire bonjour 👋** pour envoyer un premier mot d’un toucher ; l’accueil sans discussion a **Ajouter un contact**.

**Les détails d’un contact sur le téléphone :** sous son visage, des boutons ronds : **Appeler**, **Vidéo**, **Sourdine**, **Rechercher** et **Renommer** (touchez le visage pour une image). Dessous, les onglets **Photos**, **Fichiers**, **Messages vocaux** et **Liens**, chacun avec son nombre, ouvrent les médias de la discussion sur ce type.

**Messages vocaux :** un message vocal montre une onde ; touchez le message pour le jouer depuis le début, et pendant qu’il joue, touchez ou glissez sur l’onde pour aller à ce point. Quand il ne joue pas, un appui long ouvre son menu et un glissement de côté répond, comme pour tout message. Pendant qu’il joue, la vitesse à côté passe à **1×**, **1.5×**, **2×** puis revient, aussi pour les suivants tant que la discussion est ouverte. Écrit avec **En mots** (sur le téléphone seulement, jamais envoyé), ses mots s’affichent aussi dessous tant que la discussion reste ouverte.

**Qui a réagi :** dans un groupe, touchez les réactions sous un message pour voir qui a réagi, avec **Tous** et un onglet par emoji avec leur nombre, **Les plus récentes d’abord** ou **Les plus utilisées d’abord**, et quand ce téléphone l’a appris (pas pour les réactions d’avant cette mise à jour). Un appui long ouvre toujours son menu.

**Épinglées et archivées :** garde le doigt sur n’importe quelle discussion de l’écran d’accueil, d’un contact ou d’un
groupe{~, |}{+sur Matrix, XMPP, Nostr ou en SMS}{-{~ou d’une conversation SMS}}, pour **Épingler en haut**, **Archiver** et, sur Android, **Mettre cette
discussion en sourdine**. Au plus 10 discussions restent épinglées. Une discussion archivée quitte la liste jusqu’à ce
qu’un nouveau message en vienne ; touche **Archivées** en haut pour voir ce que tu as archivé,{~ SMS compris,} et
touche-le encore pour revenir. Les discussions masquées ont leurs propres discussions épinglées et archivées.

**Supprimer les messages :** la discussion d’un contact ou d’un groupe, le doigt gardé dessus, a aussi **Supprimer les
messages** : ses messages partent, et le contact ou le groupe reste. Ils partent de ce téléphone seulement, et le
contact ou les membres gardent les leurs : pour supprimer ceux d’un contact sur son téléphone aussi, touche le nom de la
discussion puis **Supprimer les messages**, qui demande **Ce téléphone** ou **Les deux téléphones** ; les discussions
masquées le demandent aussi depuis la liste. Une discussion verrouillée par un PIN ne le montre qu’une fois ouverte.

- **L’image** est dessinée à partir de la clé du contact : la même clé donne toujours les mêmes couleurs et la même lune{+
  (en verts sous Matrix)}, si bien que tu reconnais une discussion d’un coup d’œil sans aucune photo. Ce n’est pas une
  vérification de la clé ; le [numéro de sécurité](#relay) en est une.
- **La ligne du serveur**, sous la barre du haut, dit si un serveur est configuré et si ta file d’attente est prête. Appuie dessus pour en
  configurer un.
- **La loupe** est en haut{~, à côté du bouton des services,|} et reste pendant que la liste défile. Elle ouvre la recherche dans un cadre avec ses filtres ; **✕** ou Retour la ferme et efface ce que tu as tapé. Elle se ferme aussi toute seule : quand une discussion trouvée ou un autre écran s’ouvre par-dessus l’écran d’accueil, quand tu quittes son champ vide, et quand Erevos se verrouille.
- **Discussion avec moi-même**, toujours la première des discussions, avec une épingle, contient tes notes pour
  toi-même : voir Discussion avec moi-même et rappels ci-dessous.
- [+] **Les discussions Matrix**, une fois que tu t’es connecté à Matrix, sont dans la liste avec les autres, les plus
  récentes d’abord, chacune marquée **Matrix**, et une invitation s’affiche en haut. La puce **Matrix** ne montre
  qu’elles, et là **Ajouter un contact** commence une discussion Matrix : voir [Matrix](#matrix).
- [+] **Les discussions XMPP**, une fois que tu t’es connecté à XMPP, sont dans la liste de la même façon, chacune marquée
  **XMPP**, et une personne qui demande à t’ajouter, ou un groupe qui t’invite, s’affiche en haut. La puce **XMPP** ne
  montre qu’elles, et là **Ajouter un contact** commence une discussion XMPP : voir [XMPP](#xmpp).
- [+] **Les discussions Nostr**, une fois que l’espace a une clé Nostr, sont dans la liste de la même façon, chacune
  marquée **Nostr**. Le bouton **Nostr** n’affiche qu’elles, avec le nombre de messages non lus, et là **Ajouter
  un contact** ouvre l’écran des discussions Nostr : voir [Discussions avec d’autres applis Nostr](#nostr-chats).
- **Tout marquer comme lu**, dans le menu ⋮, lit d’un coup toutes les discussions de la partie de la liste où tu es
  (tous les messages{~, SMS| ou}{-{~ ou|} Erevos}{+, Erevos, Matrix, XMPP ou Nostr}), celles en sourdine et celles verrouillées par PIN aussi,
  après avoir demandé. Chacune est lue comme si tu l’ouvrais, donc ceux qui ont écrit en sont informés comme alors ; les
  invitations et les personnes qui demandent à t’ajouter restent jusqu’à ce que tu leur répondes.{+ Les écrans Matrix,
  XMPP et Nostr l’ont sous **Discussions** pour leurs propres discussions.} Les discussions masquées ne sont jamais lues
  par lui.
- [+] **Le fil public**, une fois que l’espace a une clé Nostr ou est dans un salon Matrix public, est un bouton de plus,
  **Public** : un seul fil, comme dans Amethyst, avec les publications publiques des personnes que suit ta clé Nostr et
  les messages des salons Matrix publics où tu es, les plus récents d’abord. Chacune montre qui l’a écrite (un petit N
  ou M dit le réseau), quand, ses mots, ses photos dans la publication et une carte pour son lien. Quand les deux sont
  activés, **Tous**, **Nostr** et **Matrix**, au-dessus du fil, choisissent ce qui s’affiche, et **Photos** choisit
  comment les photos et les cartes sont récupérées. Sous une publication : répondre, partager à nouveau, aimer et
  partager ; sous un message Matrix : répondre, réagir et partager. **Nouvelle publication**, le stylo en bas, écrit une
  publication publique, avec jusqu’à quatre photos. Voir [Discussions avec d’autres applis Nostr](#nostr-chats).
- **Ajouter un contact**, en bas, demande où est l’autre personne, **La personne est à côté de moi**, **La personne est loin** ou **J’ai son code**,
  et l’ajoute ; les lignes en dessous ouvrent ton propre lien, les contacts bloqués et les réglages du serveur. **Me
  rappeler**, le bouton à la cloche à côté, t’écrit un rappel.
- **{~Le combiné vert et la personne violette|La personne violette}** en haut, sur Android, {~ouvrent directement **Téléphone** et **Contacts**,
  aux couleurs de leurs icônes|ouvre directement **Contacts**, à la couleur de son icône} sur l’écran d’accueil du téléphone. {~Ils ne sont pas aussi|Elle n’est pas aussi} dans le menu sous les trois
  points.
- [~] **Le bouton des services**, sous la barre du haut, où il reste quand la liste défile, dès que deux parties avec des messages sont activées dans Modules, dit
  quelle partie de la liste s’affiche (**Tous les services**, ou celle choisie), avec les signes des services, les
  messages non lus de tous et, en rouge, un service qui n’est pas connecté en ce moment. Appuie dessus pour la fenêtre
  **Services** : une carte par partie activée, même sans conversation encore, chacune avec ses messages non lus (99+
  au-delà de 99) et un point, vert tant que son réseau est connecté, rouge avec **Hors ligne** sinon. Une carte
  n’affiche que cette partie : **Tous** toutes les conversations, **SMS** seulement les SMS (avec les conversations
  dont le dernier message était un SMS ; elle indique si Erevos n’est pas encore l’app SMS), **Erevos** seulement les
  conversations Erevos, celles de chaque contact, quoi qu’il soit arrivé en dernier{+, et **Matrix**, **XMPP**,
  **Public** et **Nostr** les leurs}. **Ajouter** ouvre Modules, pour en activer d’autres, et **Tout marquer comme lu**
  lit la partie affichée. Maintiens une carte appuyée pour l’avancer, la reculer ou la masquer avec **Masquer** : un
  service masqué reste activé, mais ne notifie plus et ne compte plus sur l’icône (Telegram, dont les dossiers
  peuvent s’afficher à l’accueil, si), et ses conversations quittent aussi **Tous** (la recherche les
  trouve encore), et il attend au pied de la fenêtre, où un appui le réaffiche. Toute carte maintenue, **Tous** aussi, peut devenir
  **S’ouvre en premier** : Erevos s’ouvre dessus depuis son icône, et sur **Tous** tant qu’aucune n’est choisie. Les conversations et groupes en **En
  sourdine** ne comptent pas, comme pour le nombre sur l’icône d’Erevos, et ce qui est tapé dans la recherche ne
  change pas les nombres. Sous le bouton, sans recherche, viennent d’abord les conversations avec des messages non
  lus, sous **Non lus**, avec **Tout marquer comme lu** à côté, puis les autres sous **Récents**.
- **Le widget**, sur Android : ajoute Erevos depuis les widgets de ton écran d’accueil. {~Ses cinq boutons ouvrent
  **Téléphone**, les **SMS**, les **Messages** d’Erevos, **Contacts** et la **Caméra**, après le mot de passe comme tout lien (le
  Téléphone sans lui, si tu le permets). Au-dessus des trois premiers, il montre combien il y a d’appels manqués, de SMS
  non lus et de nouveaux messages, jamais de qui ni quoi ; avec des appels manqués, **Téléphone** s’ouvre sur
  **Récents** ; la **Caméra** se montre tant que la Collection est activée.|Ses deux boutons ouvrent les **Messages** d’Erevos et
  **Contacts**, après le mot de passe comme tout lien. Au-dessus de **Messages**, il montre combien il y a de nouveaux
  messages, jamais de qui ni quoi.} Un bouton touché de nouveau montre de nouveau son écran, même après que tu as choisi un autre onglet
  là-bas. Ses mots suivent la langue d’Erevos. **Réglages** → **Apparence** → **Widget** définit l’ordre de ses boutons, ainsi que son jeu d’icônes, ses couleurs et sa disposition.
- **Note rapide**, un second widget sur Android : une ligne avec un crayon. Touche-la et, après ton mot de passe, une note vide de la
  **Discussion avec moi-même** s’ouvre, prête à écrire. On n’écrit pas sur l’écran d’accueil lui-même, et il ne montre jamais tes notes
  ni leur nombre. Il prend les icônes et les couleurs du widget d’Erevos.
- **Le cadenas orange** en haut verrouille Erevos aussitôt quand un mot de passe est défini, ou ouvre les réglages du
  verrou sinon.
- **Les trois points** ouvrent le reste :

| Dans le menu | Ce que ça ouvre |
| --- | --- |
| **Nouveau groupe** | Une discussion de groupe avec tes contacts. Voir [Discussions de groupe](#groups). |
| **Nouvelle sortie** | Dehors sans internet : où est chacun, SOS, textes courts. Voir [Sorties](#outing). |
| **Groupes publics** | Un groupe que quiconque a son lien peut demander à rejoindre, avec un propriétaire et des admins. Voir [Groupes publics](#public-groups). |
| **Messages avec étoile** | Les messages auxquels tu as ajouté une étoile, dans toutes tes discussions. Voir Le menu d’un message, sous Discuter par un serveur. |
| **Téléphones à proximité** | Tes contacts par Bluetooth et Wi-Fi Aware, ou sur le même Wi-Fi, sans internet. Voir [Discuter avec un téléphone à proximité](#nearby). |
| **Guide d’utilisation** | Ce guide. |
| **Réglages · Settings** | La dernière ligne, avec un engrenage : tout ce que tu peux régler, par groupes, avec une recherche. Voir Réglages ci-dessous. |

Dans une discussion, son nom et son image sont en haut avec la façon dont elle passe : **Chiffré** (de bout en bout),
**En ligne**, **À proximité** tant que son téléphone est relié au tien par radio, ou **écrit…**, avec un chronomètre
quand les messages de la discussion disparaissent. À côté, la tuile bleue avec une caméra lance un appel vidéo et la
verte avec un combiné un appel vocal. Appuie sur le nom, ou sur **⋯** après eux (**⋮** sur Android), pour les
**Détails** de la discussion : son image (appuie dessus pour la changer), **Appeler**, **Vidéo**, **Renommer** et
**Image**, puis **Messages éphémères**, **Bloquer les captures d’écran**, **Apparaître hors ligne**, **Apparence de la discussion**, le **Numéro de
sécurité**, **Déplacer dans les discussions masquées**, **Déplacer dans un autre espace** et **Supprimer les messages**. **Terminé** les ferme.

**Médias, liens et fichiers**, dans les détails sous **Rechercher dans cette discussion**, liste ce que contient la
discussion, chaque type sous son propre onglet avec leur nombre : **Photos** (en grille), **Vidéos**, **Messages
vocaux**, **Musique**, **Fichiers** et **Liens**, les plus récents en premier sous leurs mois, ceux importés de Telegram
ou WhatsApp aussi. Un appui ouvre une photo ou un fichier pour le regarder ou l’enregistrer, joue un son sur place, ou
ouvre un lien après avoir demandé ; en appui long, chacun propose **Voir dans la discussion**, qui va à son message.
Pour un élément pas encore récupéré du serveur, on va à lui dans la discussion, où un appui le récupère. Le calendrier en
haut va à un jour : les jours qui ont quelque chose de ce type sont marqués. **Aller à un jour**, en dessous dans les
détails, fait de même pour la discussion elle-même : il va au premier message de ce jour-là.

**Pourquoi :** les listes sont faites sur ce téléphone à partir de ce qu’il garde déjà, si bien qu’aucun serveur
n’apprend ce que contient une discussion ; et seules les photos à l’écran sont lues, comme dans la discussion, si bien
qu’une discussion qui en a des milliers s’ouvre aussi vite qu’une qui n’en a aucune.

[~] **Aussi {+sur Matrix, XMPP, Nostr et }en SMS :** {+une discussion Matrix, XMPP ou Nostr a en bas **Rechercher dans cette
discussion**, **Médias, liens et fichiers**, **Aller à un jour** et **Exporter la discussion**, à côté de
**Notifications**, et }une conversation SMS {+les }a{- **Rechercher dans cette discussion**, **Médias, liens et fichiers**, **Aller à un jour** et **Exporter la discussion**} en premier sous son **⋮**. Ils ne regardent que ce que ce téléphone
garde de la discussion : {+les messages qu’une discussion Matrix garde (sous la recherche, **Charger les messages
précédents** en récupère de plus anciens sur son serveur, comme le haut de la discussion), ceux d’une discussion XMPP
ou Nostr, et }chaque SMS et MMS de la conversation sur le téléphone ; aller à un SMS plus ancien charge la conversation
jusqu’à lui. Rien de ce que tu tapes dans la recherche ne quitte le téléphone. Les photos et les fichiers sont listés,
et un appui mène à chacun dans la discussion, où un appui le récupère sur son serveur comme avant, donc aucun serveur
n’apprend lesquels tu as regardés ; les images d’un MMS s’affichent dans la liste même. **Exporter la discussion**
l’écrit comme pour un contact, après la même question ; celle d’un emplacement masqué aussi, une fois que la question a
dit que le fichier montre que la discussion existe.

Une bonne première heure :

1. Ouvre **Réglages** → **Confidentialité et sécurité** → **Verrou et second mot de passe** et définis un mot de passe,
   pour que personne qui prend le téléphone ne puisse ouvrir Erevos.
2. Ouvre **Téléphones à proximité** depuis le menu sur deux téléphones proches l’un de l’autre, et autorise ce
   qu’Android demande.
3. Ajoutez-vous l’un l’autre avec **Ajouter un contact** → **La personne est à côté de moi**, sur les deux téléphones, comme dans
   [Discuter avec un téléphone à proximité](#nearby), et envoie un message : il part à proximité, chiffré de bout en
   bout, sans serveur et sans internet.
4. Pour parler de plus loin, configure un serveur comme dans [Discuter par un serveur](#relay).

### Discussion avec moi-même et rappels

**Discussion avec moi-même** est toujours en haut des discussions, avec une épingle, dans chaque espace. C’est une
discussion où il n’y a personne d’autre : écris-toi des notes, des liens, des photos, des fichiers et des messages
vocaux, comme dans n’importe quelle discussion. Elle ne va à personne d’autre : elle reste chiffrée dans l’espace, et
ne va qu’à tes propres appareils associés, chiffrée de bout en bout, pour que chacun ait les mêmes notes et les mêmes
rappels (voir [Appareils associés](#devices)). Une sauvegarde la prend tout entière, notes, photos,
fichiers et messages vocaux, comme pour les discussions.

- **Un rappel :** appuie sur **Me rappeler** (le bouton à la cloche à côté de **Ajouter un contact**), écris de quoi te
  rappeler, choisis une heure (**Dans 1 heure**, **Ce soir 20:00**, **Demain 09:00**, ou n’importe quel jour, heure et
  minute) et appuie sur **Me rappeler**. Il va dans Discussion avec moi-même, avec une cloche et son heure. Dans la
  discussion, **+** → **Me rappeler**, ou maintenir la flèche d’envoi, donne aussi une heure à la note que tu écris.
- **De l’extérieur :** le menu d’un message a **Me rappeler** dans toute discussion. Un fichier de calendrier (.ics)
  dans une discussion a **Ajouter aux rappels** : il montre ses événements, chacun avec le moment du rappel (sa première
  alarme, ou quand il commence), à ajouter un par un ou avec **Tout ajouter** ; un événement déjà passé n’est pas
  proposé. Des mots ou un fichier de calendrier partagés vers Erevos depuis une autre app ont **Me rappeler** ou
  **Ajouter aux rappels** au-dessus des discussions. Un fichier de calendrier est lu sur le téléphone seulement, jamais
  envoyé ailleurs. Une heure dans un autre fuseau horaire est montrée dans le tien ; si le téléphone ne connaît pas le
  fuseau, l’événement le dit, pour vérifier l’heure, et il ne s’ajoute que par son propre appui. Dans une discussion,
  **+** → **Rappel** envoie au contact un rappel en fichier de calendrier : écris quoi, choisis quand et appuie sur
  **Envoyer** ; il ne rappelle que si le contact l’ajoute, dans {=Erevos} ou dans son calendrier.
- **À son heure**, sur Android, le téléphone montre une notification, **Reminder** (ou **3 reminders**) – « Open Chat
  with myself to read it », jamais ce que dit le rappel, même avec Erevos fermé et verrouillé ; quand tu appuies
  dessus, elle ouvre Discussion avec moi-même, après le mot de passe. Tant que tu n’as pas ouvert la discussion, le
  rappel s’affiche sur sa ligne en haut des discussions, avec un compteur, et dans la discussion avec un bord coloré ;
  vu là, il quitte aussi la notification. Sur un ordinateur, dans l’app web, ou avec les notifications désactivées,
  c’est là que tu le vois. Si **Heures exactes** n’est pas autorisé (**Réglages** → **Général** → **Autorisations**),
  Android peut l’afficher avec quelques minutes de retard.
- **Un appui long sur une note** propose **Copier**, **Ouvrir** (une photo ou un fichier), **Me rappeler**, ou
  **Changer le rappel** et **Sans rappel**, **Déplacer dans un dossier**, et **Mettre à la corbeille**.
- **En cartes ou comme une discussion :** tes notes s’affichent en cartes sur deux colonnes, ou plus sur un écran large : d’abord
  les épinglées, puis les dernières. Touche une carte et sa note s’ouvre sur une page à elle, dans sa couleur, où tu coches ses
  cases, ajoutes un élément ou changes sa couleur, son dossier et ses mots ; un message vocal se lit sur sa carte. Le bouton à
  côté de la loupe change les cartes en discussion, une note sous l’autre, et inversement. Chaque appareil garde son choix.
- **Couleur et épingle :** appuie longuement sur une note, ou ouvre-la, et choisis l’une des sept couleurs. **Épingler** la garde en
  haut. Les deux vont à tes appareils associés.
- **La corbeille :** une note que tu supprimes va à la corbeille, avec **Annuler** pendant quelques secondes, et est supprimée pour de
  bon après 30 jours. **⋯** → **Corbeille** montre ce qui s’y trouve et les jours qui restent à chacune : **Récupérer**,
  **Supprimer maintenant** ou **Vider la corbeille**. Ce que tu y supprimes l’est aussi sur tes appareils associés. Un
  appareil avec un Erevos plus ancien n’a pas de corbeille : elle y disparaît aussitôt. Les événements de l’Agenda n’y vont pas.
- **Sur l’écran d’accueil** (Android) : ce choix du menu d’une note met cette seule note sur l’écran d’accueil du téléphone, en
  widget, où tu coches ses cases sans ouvrir Erevos. Erevos demande d’abord : qui voit ton écran la lit, et ses mots restent sur
  le téléphone sans être chiffrés, pour que le widget les montre. Ce que tu y coches entre dans la note la prochaine fois que
  son espace est ouvert. La note y reste aussi quand un autre espace est ouvert. Verrouillée par un code PIN, supprimée ou retirée depuis son menu, elle en part aussitôt, et tout
  effacer la retire aussi. Les notes avec un code PIN et celles des discussions masquées ne sont jamais proposées.
- **Dossiers :** **⋯** → **Nouveau dossier** en crée un. Des onglets
  s’affichent alors au-dessus des notes : **Toutes**, et un par dossier, qui n’affiche que ce qu’il contient ; ce que
  tu écris, envoies ou enregistres pendant qu’un dossier est choisi y va. Une note est dans un dossier au plus :
  **Déplacer dans un dossier** la met dans un autre, dans un nouveau, ou **Sans dossier**. Un appui long sur l’onglet
  d’un dossier, ou un nouvel appui dessus, propose **Renommer le dossier** et **Supprimer le dossier** ; ses notes
  restent, sans dossier. Une note va sur tes appareils associés avec son dossier, et un dossier renommé ou supprimé
  sur l’un l’est aussi sur les autres ; un dossier vide reste sur l’appareil où il a été créé.
- Chaque espace a sa propre Discussion avec moi-même, et chaque emplacement de discussions masquées aussi, en haut de
  leur liste (voir [Discussions masquées](#hidden)). Les rappels d’un emplacement masqué s’y affichent une fois que
  son code PIN l’ouvre ; le téléphone les signale à leur heure seulement tant que **Recevoir une fois fermées** est
  activé pour cet emplacement, dans la même notification. Un nouveau code PIN pour l’emplacement, qui le recommence
  vide, ou l’emplacement retiré, enlève ses rappels du téléphone. Les notes d’un emplacement masqué ne vont qu’aux
  appareils associés à cet emplacement à part, jamais à ceux de l’espace (voir [Appareils associés](#devices)).
- **Depuis une autre appli :** une appli du téléphone peut demander de garder ici une note, comme Fasouli pour un
  paiement à venir, avec son rappel. Erevos ouvre Discussion avec moi-même après le mot de passe, dans l’espace que tu
  ouvres, et demande d’abord **Garder cette note ?**, avec le texte et l’heure ; seul **Ajouter** la garde. Rien ne
  retourne à l’appli. Pour un paiement planifié, le rappel revient, chaque mois ou selon la répétition du paiement : dès que tu l’as vu, il passe à sa prochaine fois.
- **Modifier une note :** **Modifier** dans le menu d’une note change ses mots, ceux d’une photo ou d’un fichier aussi ;
  elle affiche alors **Modifié** à côté de son heure, et le changement va à tes appareils associés.
- **Listes et titres :** **+** → **Liste** ouvre un champ plus grand pour écrire une note, avec des boutons au-dessus :
  ☐ une case à cocher, • un élément de liste, **H** un titre, **B** gras et *I* italique. **Modifier** ouvre le même
  champ. Une case se coche, ou se décoche, d’un appui dessus, dans la discussion même ; sous une liste, il est dit
  combien sont faites. Une note est gardée comme l’écrit Markdown (\`- [ ]\`, \`- \`, \`# \`), donc elle reste lisible dans
  d’autres applis de notes.
- **Trouver une note :** la loupe en haut trouve les notes par leurs mots, ou par le nom d’une photo ou d’un fichier,
  dans tous les dossiers. La recherche de l’écran d’accueil les trouve aussi, sous **Notes** : touchée, une note ouvre
  Discussion avec moi-même sur elle, éclairée un instant. Les notes d’un lieu de discussions cachées ne se trouvent que
  dans sa propre Discussion avec moi-même, une fois son PIN l’a ouverte.
- **Garder comme note :** des mots, une photo ou un fichier partagés vers Erevos depuis une autre appli ont **Garder
  comme note** au-dessus des discussions : ils vont dans Discussion avec moi-même tels quels, sans rappel, et la
  discussion s’ouvre.
- **Un PIN à elle :** **Verrouiller par un code PIN** dans le menu d’une note verrouille ses mots par un PIN que toi
  seul connais : la note n’affiche alors que **🔒 Note verrouillée**, aucune recherche ne la trouve et aucune
  notification ne la montre ; un appui, ou **Ouvrir**, demande son PIN. **Retirer le code PIN** remet ses mots. Une note
  avec une photo, un fichier ou un message vocal ne se verrouille pas. Les PIN erronés comptent avec ceux des
  discussions verrouillées par PIN, et après quelques-uns le suivant attend. Un PIN oublié ne se retrouve pas, et la
  note ne peut plus être lue. Sur tes appareils associés elle reste verrouillée, avec le même PIN. Un Erevos d’avant montre une note verrouillée comme vide.
- **Versions précédentes :** chaque changement des mots d’une note garde ceux d’avant, sur cet appareil, 30 jours, 20
  au plus par note : **Versions précédentes** dans son menu les montre, et **Remettre cette version** en remet une. Une
  note verrouillée par PIN n’en garde aucune. Les 5 plus récentes partent avec la note vers tes autres
  appareils, chiffrées ; un appareil avec un Erevos plus ancien ne garde que les siennes.
- **Modifiée sur deux appareils :** quand la même note a été modifiée sur deux de tes appareils associés avant qu’ils
  ne s’entendent, les deux changements sont réunis ligne par ligne, sur les deux : une case cochée sur le téléphone et
  une ligne ajoutée sur l’ordinateur, par exemple. Là où les deux ont changé les mêmes lignes, les deux versions
  restent, l’une après l’autre, et la note affiche **Deux versions gardées** jusqu’à ce que tu la modifies. Les mots de
  chacune sont parmi ses versions précédentes. **Comparer les deux versions**, dans son menu, les montre côte à côte, les lignes qui manquent à l’autre marquées, et **Garder celle-ci** garde l’une ou l’autre. Avec trop de changements pour les réunir, ou trop longue une fois réunie, rien n’est coupé : la version de l’autre appareil reste la note, et la tienne devient une note à part juste après. Une note verrouillée sur un appareil reste verrouillée : ce qu’un autre y a changé avant d’apprendre le verrou est perdu.
- **Joplin et Markdown :** **⋯** → **Importer et enregistrer des notes** importe des notes d’un export Joplin (.jex) ou de Markdown : un fichier .md,
  ou un .zip de ceux-ci en dossiers, comme Joplin, Obsidian et d’autres apps de notes les enregistrent. Chacune va dans
  son dossier, selon quand elle a été écrite, avec ses photos et fichiers ; une note trop longue est partagée, jamais
  coupée. Une barre montre où il en est, avec **Annuler** : arrêté, rien de ce fichier ne
  reste. **⋯** → **Importer et enregistrer des notes** enregistre aussi les notes affichées, toutes ou le dossier choisi, en .jex pour Joplin ou en .zip de
  Markdown, avec leurs photos et fichiers, là où tu choisis : là, le fichier est hors d’Erevos, non chiffré. Les notes
  verrouillées par un PIN et les messages vocaux restent dans Erevos, et les notes des discussions cachées ne sont pas
  enregistrées dehors. Compatible avec Joplin, sans que personne de Joplin l’ait fait ; aucun réseau n’est utilisé. Les photos importées sont nettoyées de l’endroit, de l’heure et de l’appareil de la prise, comme toute photo ; un HEIC arrive comme fichier.
- **En page web :** **⋯** → **Importer et enregistrer des notes** → **Enregistrer en page web (.html)** écrit les notes affichées, toutes ou le dossier choisi, dans un
  fichier avec leurs photos et dessins dedans, dans l’ordre de la Chronologie. N’importe quel navigateur l’ouvre, sans internet, et l’imprime.
  Il te prévient d’abord : la page n’est pas chiffrée, et quiconque a le fichier la lit. Les notes verrouillées par un PIN, les messages
  vocaux, les fichiers qui ne sont pas des photos et les événements restent dans Erevos, et des photos de plus de 50 Mo ensemble ne tiennent pas toutes :
  Erevos dit combien sont restées. Pas pour les notes des discussions cachées.
- **Dessin :** **+** → **Dessin** ouvre une page blanche pour dessiner ou écrire du doigt ou au stylet : six encres,
  quatre traits (le plus fin pour écrire à la main), **Gomme** (une touche enlève un trait entier), **Annuler**,
  **Rétablir** et **Tout effacer**. **Garder** le garde comme une note qui reste un dessin : un toucher, ou **Dessiner
  dessus** dans son menu, l’ouvre pour dessiner encore, et **Texte du dessin** lui ajoute des mots, que la recherche
  trouve. Il va à vos appareils liés comme une note, chiffré ; redessiné sur deux avant qu’ils ne se connaissent, le
  plus récent est pris et l’autre reste comme une note à part, à côté. **Enregistrer comme image** l’enregistre en PNG
  où vous choisissez (pas depuis les discussions cachées), et vers Joplin ou Markdown il part comme une image. Rien ne
  lit l’écriture à la main en texte : il faudrait un service extérieur ou un grand modèle. Un dessin ne se verrouille
  pas par PIN. Un Erevos d’avant n’en montre que les mots.

**Pourquoi :** une notification s’affiche sur l’écran verrouillé pour quiconque tient le téléphone, donc ce que dit un
rappel reste chiffré dans son espace et Android n’apprend que son heure : la notification ne peut dire à personne ce que
tu voulais te rappeler, ni dans quel espace il se trouve. Et les notes ne vont à personne d’autre qu’à tes propres
appareils, chiffrées de bout en bout entre eux comme tes discussions : le serveur ne les transporte que chiffrées.

- [~] **Depuis d’autres discussions :** un message d’une {+discussion Matrix, XMPP, Nostr ou }{-conversation }SMS peut aussi venir ici, avec
  un rappel : **Me rappeler** dans son menu.

### La Chronologie {#timeline}

**Chronologie**, en haut de la Discussion avec moi-même, montre une année de tes notes sur une page, mois par mois, dans
l’ordre où tu les as écrites. Chacune a son jour, ses premiers mots et son dossier ; touche-en une pour y aller dans **Notes**.

- **L’année :** les flèches vont aux autres années qui ont des notes. Les barres dessous sont les douze mois, plus hautes là où
  tu as écrit davantage : touche-en une pour y aller. Au retour d’une note, la page est là où tu l’as laissée.
- **Jusqu’à trois notes en haut de l’année :** maintiens une note, ici ou dans **Notes**, et touche **Mettre à part en haut de**
  son année. Elle reçoit une ★, s’affiche aussi au-dessus des mois et reste à sa place dessous ; **Retirer du haut de** l’année l’annule.
  C’est gardé chiffré avec la note : tes autres appareils liés montrent les mêmes, et la page web que tu enregistres aussi.
- **Un dossier :** choisis-en un dans la bande au-dessus et seules ses notes s’affichent, dans les barres aussi.
- **Une note est au jour où elle a été écrite**, même si tu la modifies plus tard ou si elle a un rappel ; ce qui t’attend est dans
  l’[Agenda](#agenda). Une note verrouillée par un PIN montre seulement qu’elle l’est.

La Chronologie est dessinée sur ton appareil à partir des notes que tu as : elle ne garde rien à elle et n’envoie rien.

### L’Agenda {#agenda}

La Discussion avec moi-même a trois onglets en haut : **Notes** et **Chronologie**, comme ci-dessus, et **Agenda**, qui montre jour par jour ce qui t’attend.
Il contient les événements que tu écris, les notes avec un rappel et les rendez-vous convenus dans tes discussions. Tout
reste chiffré dans l’espace, comme tes notes, et ne va qu’à tes propres appareils liés.

- **Un événement :** **Nouvel événement** prend un titre, un jour et une heure, ou **Toute la journée**, un lieu, à quel rythme il revient et
  combien de temps avant le rappel vient. La notification du téléphone dit seulement qu’il y a un rappel, jamais ce qu’il dit.
- **Semaine :** une grille de jours et d’heures. Garde le doigt un instant sur un événement et fais-le glisser vers une autre heure ou un autre jour (avec une souris, fais-le
  simplement glisser) ; **Annuler** le remet. Touche un endroit vide pour un nouvel événement à cet endroit. Un lecteur d’écran le déplace avec ses propres actions.
- **Mois :** chaque jour avec ce qu’il contient : des points sur un téléphone, des noms là où il y a de la place. Touche un jour et ses événements s’affichent sous le
  mois ; **Nouvel événement** commence alors ce jour-là. Les flèches passent au mois d’avant ou d’après, et **Aujourd’hui** ramène.
- **3 jours :** la même grille avec plus de place pour chaque jour. La prochaine fois, l’Agenda s’ouvre comme tu l’as laissé.
- **Un qui revient :** sous **Se répète**, tous les quelques jours, semaines, mois ou ans, les jours de la semaine que tu choisis ou, par
  exemple, le troisième lundi du mois. Il peut se terminer un jour donné ou après quelques fois. Si tu en changes, déplaces ou supprimes un, Erevos demande
  si c’est seulement ce jour-là ou **Toutes les fois**.
- **Copier à un autre jour**, dans un événement, en fait un autre pareil.
- **Pâle, avec un trait pointillé :** une heure proposée dans une discussion et encore sans réponse. Un toucher ouvre la discussion.
- **Les anniversaires** de tes contacts s’affichent aussi, ceux du téléphone dès qu’Erevos peut lire ses contacts ; dans les discussions masquées, seulement ceux des
  contacts gardés dedans. Ils se désactivent dans **Autres calendriers**.
- **Un rendez-vous avec quelqu’un :** dans une discussion ou un groupe, **+** → **Rendez-vous** envoie une heure à convenir. L’autre
  répond **Oui**, **Non** ou **Une autre heure**, et ce n’est qu’avec un oui qu’il est dans les deux Agendas. Si tu en déplaces un déjà convenu, la nouvelle
  heure lui est d’abord envoyée : jusqu’à son oui, l’ancienne tient. Chacun peut l’annuler. Un {=Erevos} plus ancien
  le montre comme un sondage.
- **Autres calendriers** s’affichent aussi ici, chacun dans sa couleur, et sont **seulement lus** : Erevos n’y écrit rien. Sur
  Android, ceux du téléphone (Google, Samsung et d’autres), une fois que tu l’autorises, et sur tout appareil un calendrier par son lien (Proton
  et d’autres), consulté à chaque ouverture de l’Agenda et, si l’écran d’accueil a la carte de l’Agenda, aussi quand cet écran s’affiche, une fois par demi-heure au plus et à nouveau quand Erevos s’ouvre. Quiconque a un tel lien peut lire ce calendrier, et son
  serveur voit ton adresse internet, sauf si Tor la porte. Les liens sont gardés chiffrés, sur cet appareil seulement.
- **Envoyer dans une discussion** envoie un événement d’un autre calendrier comme un rendez-vous : son titre, son heure et son lieu, que tu vois et
  peux changer avant, jamais ses invités, ses notes ou ses liens. Avec **Envoyer aussi ses changements** activé, comme au départ, un changement
  d’heure, de titre ou de lieu va aussi dans la discussion dès que tu ouvres Erevos. Si l’événement y est supprimé, on te demande d’abord s’il faut l’annoncer.
- **Importer des événements une fois** copie les événements de l’année à venir depuis un fichier de calendrier (.ics) ou depuis le téléphone, à déplacer et
  à changer comme tu veux. Importés à nouveau, rien ne vient en double.
- **Les discussions masquées** ont leur propre Agenda, dans leur propre Discussion avec moi-même. Pour un rendez-vous là-bas,
  **Montrer aussi dans mon Agenda ouvert**, désactivé au départ, ne met dans l’Agenda ouvert que **Occupé**, ou un nom que tu écris, et son heure : jamais
  avec qui, ni d’où cela vient. Quiconque ouvre tes discussions voit cela. Quand un événement d’un autre
  calendrier envoyé de là change, Erevos te demande dès que tu ouvres les discussions masquées, et n’envoie le changement que si tu touches
  **Oui, l’envoyer**. Ce qu’il retient pour cela reste à l’intérieur.

**Pourquoi :** un calendrier en dit très long sur une personne, donc ce que tu conviens ici n’est sur aucun service de calendrier : seulement sur tes
appareils et sur ceux des personnes avec qui tu l’as convenu.

### Se déplacer par balayage

- **Retour :** balaie vers la droite n’importe où sur un écran pour revenir en arrière, comme le fait la flèche de
  retour. Une flèche ronde sort à gauche ; lâche une fois qu’elle est entière, ou donne un petit coup rapide, et tu es
  revenu. Lâche plus tôt et tu restes. Dans une discussion, le balayage fait ce que fait sa flèche de retour : retour à
  la liste des discussions, ou sortie des discussions masquées, en les fermant. Dans les **Détails** d’une discussion,
  il les ferme.
- **Onglets :** balaie vers la gauche ou la droite pour aller à l’onglet d’à côté, comme en appuyant sur sa puce :{~
  **Tous**, **SMS**}{+,}{-{~ et}}{~ **Erevos**}{+, **Matrix**, **XMPP** et **Nostr**}{~ sur l’écran d’accueil (ceux activés dans Modules),
  **Clavier**, **Récents** et **Favoris** dans **Téléphone**,} les filtres dans **Contacts**, et les séries de
  stickers.{~ Sur l’écran d’accueil, les parties se choisissent dans la fenêtre **Services**, avec le bouton sous la
  barre du haut.}
- Sur un écran avec des onglets, un balayage ne fait que changer d’onglet, sur les lignes de sa liste aussi, et au-delà
  du premier ou du dernier onglet il ne fait rien : reviens-y avec la flèche de retour.{~ Une conversation SMS s’archive
  ou se supprime par un appui long.}
- **Lu d’un balayage :** sur l’écran d’accueil, balaie vers la droite une discussion avec des messages non lus, loin du
  bord gauche de l’écran, et elle est marquée comme lue une fois **Annuler** parti, comme en l’ouvrant : l’autre côté
  peut apprendre que tu l’as lue, et les messages minutés démarrent. Depuis le bord gauche, le balayage change toujours d’onglet. Une discussion sans rien à lire, avec le même glissement, est marquée **non lue**, avec un point, sur cet appareil seulement : l’autre côté n’en sait rien. L’ouvrir depuis la liste, ou un nouveau message, enlève le point ; un nouveau glissement aussi. Maintenue appuyée, une discussion offre la même chose avec **Marquer comme lu** ou **Marquer comme non lu**.

### Réglages

**Réglages · Settings**, la dernière ligne du menu (les trois points), contient tout ce que tu peux régler dans Erevos,
par groupes, comme le font les réglages du téléphone lui-même. Dans les autres langues, ils portent le nom dans cette
langue et en anglais, comme **Einstellungen · Settings**, pour qu’on les trouve dans une langue qu’on ne sait pas lire.

- **Rechercher dans les réglages,** en haut, trouve un réglage par le début de ses mots, avec ou sans accents, et montre
  où il se trouve, comme {~**Téléphone et SMS › SMS**|**Confidentialité et sécurité › Discussions masquées**}. Appuie dessus pour l’ouvrir.
- **À quel point es-tu visible ?** Sous la recherche, trois choix pour savoir qui voit l’adresse internet de ton
  téléphone : **SPEED**, **ANONYMOUS** et **INVISIBLE**. Sous chacun, un œil ouvert marque qui voit l’adresse ; un œil
  barré, avec le nom barré, qui ne la voit pas. **Ce que ça change** ouvre leur écran. Voir [À quel point es-tu
  visible ?](#direct).
- **Langue · Language,** la ligne en dessous, ouvre la liste des langues, voir Langue ci-dessous.
- **Un groupe** ouvre la liste de ses réglages, et un réglage ouvre son écran. Un réglage avec des parties, comme
  {~**SMS**|**Sauvegardes**}, les liste, et chaque partie s’ouvre seule. Une longue explication sous un réglage montre sa première phrase, avec **Plus** pour la suite et **Moins** pour la replier.
- **Seul ce qui marche ici s’affiche :** sur un ordinateur, sur Sailfish OS et dans l’app web, il n’y a ni {~**Téléphone
  et SMS**, ni |}Tor, ni LoRa, et un groupe sans rien à régler ici ne s’affiche pas.
- [~] **Seuls les modules activés s’affichent :** les réglages d’un module désactivé, comme {+**Matrix** ou
  }**Téléphone et SMS**, ne s’affichent pas non plus : voir [Modules](#modules).

| Groupe | Ce qu’il contient |
| --- | --- |
| **Général** | **Langue**, {~**Modules**, |}**Mises à jour**, **Donner Erevos à un téléphone proche** (Android), **Nouveautés**, **À propos d’Erevos**, **Soutenir Erevos** et **Autorisations** (Android et l’app web). Voir Langue ci-dessous, {~[Modules](#modules), |}[Mises à jour](#updates) et [Erevos vers un téléphone proche](#give-app). |
| **Apparence** | **Style et couleurs** (rendu, verre, style, thème, couleurs et texte sur les zones colorées, avec l’aperçu), **Fond d’écran**, **Messages** (la forme des bulles), **Icônes du lanceur** (Android), **Widget** (Android) et **Vibrer au toucher** (Android). Voir [Apparence](#appearance). |
| **Notifications** | **En arrière-plan** (Android et l’app pour ordinateur) : recevoir et sonner quand Erevos est fermé, et la notification des messages ; sur un ordinateur, si Erevos continue de tourner fenêtre fermée. **Notifications quand l’app est fermée** : Web Push dans l’app web, une app UnifiedPush sur Android. **Nombre sur l’icône** : combien de messages ne sont pas lus, sur l’icône d’Erevos. Voir [Sur un iPhone](#iphone) et [Sur un ordinateur](#desktop). |
| **Confidentialité et sécurité** | **À quel point es-tu visible ?** (SPEED, ANONYMOUS ou INVISIBLE : qui voit ton adresse internet, et comment passent les appels), **Verrou et second mot de passe** (verrouiller à l’ouverture d’Erevos, le mot de passe, la confidentialité de l’écran, l’empreinte digitale ou le visage, le second mot de passe), **Discussions masquées** (les codes PIN des 4 emplacements), **L’aide d’une personne de confiance** (qui peut demander à toucher ce téléphone dans un appel), **Bouton de panique** (avec le mot de passe de panique), **Calculatrice à la place d’Erevos** (Android, dans Apparence), **Captures d’écran** (Android) et **Cette app web** (l’app web seulement). Voir [À quel point es-tu visible ?](#direct), [Verrou par mot de passe](#lock), [Second mot de passe](#second), [Discussions masquées](#hidden) et [Bouton de panique](#panic). Voir aussi [Me supprimer partout](#forget). |
| **Serveur et réseaux** | **Voies**, **Serveur** (il ouvre **Ajouter un contact** avec **Pour les utilisateurs avancés** ouvert), **Serveur d’attache**, **Tor** (Android), **Nostr**{+,}{- et} **Radio LoRa** (Android){+, **Matrix**, **XMPP** et **Discussions Nostr**}. Voir [Discuter par un serveur](#relay), [Serveur d’attache](#home-relay), [Par Tor](#tor), [Par Nostr](#nostr){+,}{- et} [Par une radio LoRa](#lora){+, [Matrix](#matrix), [XMPP](#xmpp) et [Discussions avec d’autres applis Nostr](#nostr-chats)}. |
[~] | **Téléphone et SMS** (Android) | **Téléphone**, les réglages de l’app Téléphone, les mêmes que **Téléphone** → **Réglages**. **SMS**, en parties : **Erevos comme app SMS**, **Trouver Erevos derrière un numéro**, **SMS quand rien d’autre ne marche**, **Noms de tes contacts**, **Archivées, spam et corbeille**, **Filtre anti-spam**, **Numéros bloqués**, **Annuler l’envoi d’un SMS**, **Deux SIM** (seulement avec deux SIM) et **Nouveau SMS**. Voir [Téléphone](#phone) et [SMS](#sms). |
| **Données et appareils** | **Sauvegardes**, **Morceaux de sauvegarde**, **Appareils associés** et **Discussions importées**. Voir [Sauvegardes](#backup), [Morceaux de sauvegarde chez des amis](#backup-pieces), [Appareils associés](#devices) et [Discussions importées](#import). |
| **Pour les tests** | **Test du serveur**, **Test radio** (Android) et **Journal pour les tests**. Voir [Les écrans de test](#tests). |

### Langue

Erevos est en anglais, en grec, en allemand, en français, en espagnol, en italien, en portugais et en serbo-croate. La
première fois qu’il démarre, il suit la langue du téléphone si c’est l’une de celles-ci (un téléphone en serbe, croate,
bosnien ou monténégrin démarre en serbo-croate), et il est en anglais sinon. Pour la changer, ouvre le menu (les trois
points), appuie sur **Réglages · Settings**, sa dernière ligne, puis sur la première ligne là, **Langue · Language**.
Dans les autres langues, les deux portent le nom dans cette langue et en anglais, comme **Einstellungen · Settings** et
**Sprache · Language**. Appuie ensuite sur la langue, chacune nommée dans ses propres mots : **Ελληνικά**, **English**,
**Deutsch**, **Español**, **Français**, **Italiano**, **Português** ou **Srpskohrvatski**. Toute l’app change aussitôt.

- **Ce guide** est lui aussi dans chacune de ces langues, et nomme les boutons comme l’app les affiche dans la tienne.
  Dans les langues autres que l’anglais et le grec, un mot nouveau dans l’app peut s’afficher en anglais pendant un
  temps, jusqu’à ce qu’il soit traduit.
- **Gardé sur le téléphone :** le choix est gardé sur ce téléphone, hors de tout espace, si bien que l’écran du mot de
  passe s’affiche aussi dans cette langue, et que chaque espace s’ouvre dans cette langue. Il n’est pas scellé :
  quiconque tient le téléphone peut voir quelle langue tu as choisie.
- **Les notifications d’Android** (un appel entrant, de nouveaux messages, Erevos qui reçoit en arrière-plan) sont en
  grec quand Erevos l’est, et en anglais dans toutes les autres langues.

## Modules {#modules}

Erevos est fait de parties, ses modules : **Erevos** lui-même (ses propres discussions, groupes et appels, chiffrés de
bout en bout, avec les discussions masquées), le **Téléphone**{- et}{+,} les **SMS**{+, et les discussions avec des apps **Nostr**,
**Matrix** et **XMPP**}. La **Collection** (tes photos et tes fichiers, chiffrés) est aussi un module. Le Téléphone et les SMS n’existent que sur Android, la Collection sur Android, dans l’application de bureau, dans l’app web et sur Sailfish OS. N’importe lesquels peuvent être activés,
Erevos lui-même aussi, un ou plusieurs, au moins un : **Réglages** → **Général** → **Modules** active ou désactive
chacun à tout moment.

Au premier démarrage, **Que vas-tu utiliser ?** les choisit, chacun avec ce qu’il fait (voir [Premiers pas](#start)).
Après une mise à jour, chaque module reste activé, comme avant, jusqu’à ce que tu les changes.

- **Désactivé :** un module désactivé ne démarre pas : rien de lui ne tourne, n’attend sur un serveur ni ne sonne, donc
  Erevos est plus léger, s’ouvre plus vite et consomme moins de batterie. Il n’apparaît nulle part : ni sur l’écran
  d’accueil, ni dans son menu, ni dans les réglages, et les icônes du Téléphone et des SMS quittent les apps du
  téléphone. Un lien, une notification ou le widget qui y mènent encore disent qu’il est désactivé, avec **Ouvrir les
  modules**.
- **Rien n’est supprimé :** ses discussions, contacts, comptes et réglages sont de retour quand il est réactivé. Les
  contacts, le verrouillage par mot de passe, les espaces, les sauvegardes et les réglages sont toujours là, quoi qu’il
  y ait d’activé.
- **De nouveau activé :** un module activé démarre aussitôt, et **Autorisations** montre ce qu’Android doit autoriser
  pour lui, comme au premier démarrage.
- **Nouveau avec une mise à jour :** un module qui arrive avec une mise à jour, comme la Collection avec la 7, est
  activé, même là où tu as choisi les modules avant son arrivée, jusqu’à ce que tu le désactives.
- **Le Téléphone ou les SMS désactivés** alors qu’Erevos est encore l’app Téléphone ou l’app SMS : Android continue de
  donner à Erevos les appels ou les SMS, conservés comme avant. **Ouvrir les applis par défaut** choisit une autre app.
- **Le Téléphone seul :** sans aucun module qui apporte des messages, l’écran d’accueil le dit, avec **Téléphone** et
  **Modules**.
- [~] **Les SMS du téléphone sur un appareil associé :** un ordinateur ou un navigateur n’a pas de SMS à lui, ils n’y
  sont donc pas un interrupteur. Tant que le téléphone les donne, **Modules** les montre comme ceux du téléphone, et
  ils se désactivent sur le téléphone : **Réglages** → **Téléphone et SMS** → **SMS** → **Aussi sur mes appareils
  associés**, voir [SMS](#sms).
- **Gardé sur le téléphone :** le choix vaut pour ce téléphone, le même dans chaque espace, et il est gardé en dehors
  des espaces, comme les icônes, puisque le Téléphone peut s’ouvrir sans le mot de passe.

**Pourquoi :** tout le monde ne veut pas tout. Quelqu’un qui utilise {=Erevos} seulement comme téléphone, ou seulement pour
Nostr, obtient une app qui ne fait que cela, et un téléphone qui n’attend pas en arrière-plan des messages qui ne
viennent jamais.

## Discuter avec un téléphone à proximité {#nearby}

Tant qu’un espace est ouvert, sur n’importe quel écran, Erevos cherche d’autres téléphones {=Erevos} autour de lui, par
Bluetooth et, là où le téléphone l’a, par Wi-Fi Aware, et sur le Wi-Fi où il se trouve, téléphones comme ordinateurs. Ni
internet, ni SIM, ni réseau Wi-Fi ne sont nécessaires. Il porte les messages à tes contacts, chiffrés de bout en bout
comme ceux qui passent par le serveur.

Il ne cherche que lorsque **Chercher les téléphones à proximité** est activé, sous **Pour les utilisateurs
avancés** → **À proximité, sans internet**, dans **Ajouter un contact** : c’est désactivé jusqu’à ce que tu
l’actives, sur les deux téléphones, et d’ici là tout passe par le serveur. Seul **La personne est à côté de moi**, dans Nouvelle
discussion, cherche sans lui, tant que sa page est ouverte, pour ajouter un contact.

1. Ouvre **Téléphones à proximité** depuis le menu sur les deux téléphones. La première fois, Android demande
   l’autorisation de trouver les appareils à proximité (sur Android 12 et plus ancien, aussi pour la position) ;
   autorise-la, sinon les téléphones ne peuvent pas se trouver.
2. Si vous n’êtes pas encore contacts, ajoutez-vous l’un l’autre : sur les deux téléphones, appuie sur **Ajouter
   un contact** puis sur **La personne est à côté de moi**, et appuie sur **Les mêmes · Connecter** dès que les deux montrent les mêmes
   images, comme dans [Discuter par un serveur](#relay). Sans serveur, chaque téléphone ne donne que ses clés, et vous
   ne vous joignez qu’à proximité, jusqu’à ce que tu en aies un.
3. Choisis le contact, tape dans la barre de message en bas et appuie sur la flèche d’envoi. Dès que son téléphone
   répond, le haut de la discussion indique **À proximité**.

- **Tant qu’un espace est ouvert :** les liaisons démarrent quand un espace s’ouvre, quel que soit l’écran affiché, et
  s’arrêtent quand un autre espace s’ouvre : verrouillé, l’espace continue derrière l’écran du mot de passe. Un message
  venu d’à proximité s’affiche sur l’écran d’accueil comme un message passé par le serveur, et un appel y sonne aussi.
  Sur Android, elles restent actives avec Erevos en arrière-plan, tant que **En arrière-plan** est sur **Recevoir et
  sonner**. Pour y ménager la batterie, il cherche les téléphones moins souvent : Wi-Fi Direct toutes les dix minutes,
  Wi-Fi Aware une minute sur cinq, et sur le même Wi-Fi il écoute les autres vingt secondes toutes les deux minutes. Un
  téléphone à proximité peut donc être trouvé quelques minutes plus tard ; les liaisons établies le restent, et dès
  qu’Erevos s’affiche, il cherche aussi souvent qu’avant.
- **Portée :** quelques dizaines de mètres en plein air, moins à travers les murs.
- **Wi-Fi Aware :** plus rapide, mais tous les téléphones ne l’ont pas. Le Bluetooth fonctionne sur tous ; par lui, deux téléphones se relient même quand un seul voit l’autre, une minute ou deux plus tard. Pour
  l’arrêter, désactive **Chercher avec Wi-Fi Aware**, au-dessus de **Trouver Erevos sur le même Wi-Fi**.
- **Le même Wi-Fi ou un point d’accès :** les téléphones sur un même Wi-Fi, ou sur le point d’accès d’un téléphone, se
  trouvent et se parlent directement, même quand ce Wi-Fi n’a pas internet ; l’app pour ordinateur aussi. Si Android
  demande s’il faut rester sur un Wi-Fi sans internet, reste. Toute personne sur ce Wi-Fi peut savoir qu’une app
  Erevos est là, pas à qui elle est. Le pare-feu d’un ordinateur doit laisser entrer le port 47905 (UDP et TCP). Pour
  l’arrêter, désactive **Trouver Erevos sur le même Wi-Fi** sous **Pour les utilisateurs avancés** → **À proximité,
  sans internet**, dans **Ajouter un contact**.
- **Un Wi-Fi à eux (Android 10 et plus récent) :** sans Wi-Fi commun, deux téléphones {=Erevos} proches l’un de l’autre
  créent un petit Wi-Fi à eux (Wi-Fi Direct) et se parlent par lui comme sur le même Wi-Fi : plus rapide que le
  Bluetooth, et un appel passe par lui sans internet. Il ne demande rien ; chaque téléphone reste aussi sur son propre
  Wi-Fi là où il le peut. Toute personne à proximité peut savoir qu’un téléphone {=Erevos} est là, et pourrait rejoindre ce
  petit Wi-Fi, n’y obtenant que des octets scellés. Il faut que **Trouver Erevos sur le même Wi-Fi** soit activé ; pour
  arrêter celui-ci seul, désactive **Créer un Wi-Fi avec les téléphones à proximité** en dessous. C’est désactivé sur tous les téléphones jusqu’à ce que tu actives **Créer un Wi-Fi avec les téléphones à proximité** : avec cela, un inconnu à proximité pourrait obtenir une liaison réseau avec le téléphone.
- **Sur un téléphone Samsung,** **Chercher avec Wi-Fi Aware** et **Créer un Wi-Fi avec les téléphones à proximité** sont
  désactivés tant que tu ne les actives pas : tant qu’une app les utilise, Samsung demande de désactiver son propre
  partage. Le Bluetooth et le même Wi-Fi fonctionnent sans eux.
- **Les autres téléphones à proximité** ne reçoivent que des octets scellés qu’ils ne peuvent pas ouvrir, et seulement
  jusqu’à ce que le téléphone de ton contact soit connu : à partir de là, ce que tu envoies va à lui seul. Les messages
  vocaux ne vont qu’à un contact qu’on sait proche. Les photos et les fichiers ont besoin du serveur.
- **Avec un serveur en plus,** chaque message passe aussi par lui, si bien que rien n’est perdu si la liaison tombe ; la
  copie qui arrive en second n’est pas affichée de nouveau. Si le serveur est injoignable, c’est la copie à proximité qui
  compte.
- **Transportés par d’autres téléphones :** quand le serveur est injoignable et que ton contact n’est pas proche, les
  téléphones {=Erevos} à proximité prennent aussi ton message, scellé pour le serveur de ton contact. Chacun le garde,
  trois jours au plus, le donne à deux autres téléphones au plus qu’il croise, et le remet à ce serveur par son propre
  serveur dès qu’il le peut ; le tien fait de même. Ils ne peuvent pas le lire, ni savoir de qui il vient ni à qui il
  va : ils ne voient que l’adresse du serveur. Il reste quand Erevos se ferme, scellé sur le téléphone. Les tiens
  restent dans ton espace, et ne partent que tant qu’il est ouvert. Transporter pour d’autres est activé tant que tu
  ne désactives pas **Transporter des messages pour d’autres** sous **Pour les utilisateurs avancés** → **À proximité,
  sans internet**, dans **Ajouter un contact**, et seulement pour des serveurs sur internet en TLS (wss://) : un
  inconnu à proximité ne fait jamais joindre à ton téléphone, ni à ton serveur, un serveur sur un réseau local ou sur le
  téléphone lui-même. Tes propres messages sont transportés par les téléphones à proximité qui l’ont activé.
- **Apportés par d’autres téléphones :** dans l’autre sens, quand ton téléphone n’a pas internet, un téléphone {=Erevos}
  à côté qui a internet, et transporte pour les autres, prend ce qui t’attend sur ton serveur et te le donne à
  proximité. Erevos demande une fois pour chaque téléphone de ce genre, même celui d’un contact, car un inconnu peut
  faire passer les messages d’un contact pour sembler être lui, et seulement tant qu’il est au premier plan : **Un
  téléphone près de toi a internet. Doit-il apporter tes messages ?** Ce téléphone apprend quelle file d’attente de
  ton serveur est la tienne et quand tu la lis ; jamais ce que disent tes messages, que seul ton téléphone ouvre.
  Connaissant la file, il pourrait prendre tes messages avant qu’ils t’arrivent, alors dès que ton téléphone a de
  nouveau internet il passe de lui-même à une nouvelle file et le dit discrètement à tes contacts. Pour les
  discussions masquées, il demande à part, et seulement quand elles sont à l’écran, car ce téléphone apprendrait qu’il
  y a une deuxième file, et donc qu’il peut y avoir des discussions masquées. Jamais pour un serveur joint seulement
  par Tor. Ton téléphone fait de même pour les téléphones à côté tant que **Transporter des messages pour d’autres**
  est activé, jamais tant qu’il passe par Tor, et depuis un autre serveur que le sien seulement une fois que tu dis
  oui, averti que ce serveur voit alors l’adresse internet de ton téléphone.

**Pourquoi :** un paquet ne dit pas à qui il est destiné, si bien que personne à proximité ne peut savoir d’après lui à
qui il est. Tant que le téléphone de ton contact n’a pas répondu sur une liaison, ton téléphone ne peut pas non plus
savoir lequel des téléphones à proximité est le sien : les paquets courts vont donc à tous, chacun les essaie, et à
partir du premier qui s’ouvre, cette liaison est celle de ton contact. Un message vocal, en morceaux plus grands, attend
cela.

> Un message venu d’à proximité ne s’ouvre que dans l’espace qui a ce contact. Un message pour un autre espace de ce
> téléphone attend en mémoire, six heures au plus, que cet espace s’ouvre. Un message pour des discussions
> masquées ne s’ouvre que tant qu’elles sont ouvertes, ou reçoivent fermées, et attend de même jusque-là.

**Pourquoi :** les liaisons à proximité appartiennent au téléphone, pas à un espace, et rien sur elles n’en nomme un :
ce qui arrive est essayé dans les discussions de l’espace ouvert, et gardé un moment en mémoire pour les autres, jamais
écrit sur le téléphone. Les discussions masquées les
utilisent aussi, mais ce qu’elles entendent leur est propre : la liaison où un contact masqué a été entendu est gardée à
part de celle de l’espace, en mémoire seulement et seulement tant que ces discussions masquées sont ouvertes ou
reçoivent fermées, si bien que l’espace n’apprend jamais qu’un de leurs contacts est à proximité ; et dans l’air leurs
messages ressemblent à ceux de l’espace. Elles ne portent jamais les messages des autres, ne sont jamais portées, et ne
passent jamais par LoRa{~ ni par SMS}.

**Un Bluetooth qu’on ne peut pas suivre :** ce que votre téléphone émet en Bluetooth pour que d’autres le trouvent dit
seulement qu’un téléphone avec {=Erevos} est proche, avec un nombre aléatoire qui change toutes les neuf à douze minutes,
et sous Android 8 et plus depuis une adresse qui change avec lui. Quelqu’un qui écoute à un endroit puis à un autre ne
peut donc pas savoir que c’est le même téléphone, du moins par Erevos. Les liaisons établies le restent. Les téléphones
avec un {=Erevos} plus ancien trouvent le vôtre, et le vôtre les trouve, comme avant.

**Se reposer un moment :** pendant 15 minutes ou une heure, Erevos ne cherche aucun téléphone proche, ce qui épargne la batterie, puis cherche à nouveau
de lui-même. **Bluetooth longue portée**, désactivé au départ, atteint des téléphones plus éloignés, plus lentement, tant qu’Erevos est à
l’écran ; les deux téléphones doivent l’avoir activé, avec un Bluetooth qui en est capable.

## Par une radio LoRa {#lora}

Avec une radio LoRa Meshtastic connectée au téléphone en Bluetooth ou par un câble USB-C, Erevos joint un autre Erevos qui a une radio sur le
même mesh, à des kilomètres, sans internet : directement, ou par les radios Meshtastic entre les deux. C’est désactivé
tant que tu ne configures pas de radio, et sur Android seulement.

1. Allume la radio près du téléphone, ou branche-la au téléphone avec un câble USB-C, qui l’alimente aussi. Par câble,
   rien n’est appairé : Android demande si Erevos peut utiliser la radio ; coche **Toujours**, sinon il redemande à
   chaque redémarrage de la radio. Si l’app Meshtastic est reliée à la radio, déconnecte-la d’abord : une radio se
   relie à une seule app à la fois.
2. Ouvre **Réglages** → **Serveur et réseaux** → **Radio LoRa**, appuie sur **Trouver ma radio**, lis ce qui est dit, et
   appuie sur ta radio quand elle apparaît. Une radio pas encore appairée demande son code PIN : il s’affiche sur
   l’écran de la radio, ou c’est 123456.
3. Une radio neuve n’a pas de **région**, et sans elle n’émet rien : choisis-la dans **Réglages de la radio**, sur le
   même écran. Erevos propose d’abord celle du fuseau horaire du téléphone : vérifie que c’est le pays où tu es
   (EU_868 dans toute l’Europe). Quand le fuseau horaire et les réglages de langue du téléphone indiquent des régions
   différentes, il demande dans quel pays tu es, et propose d’abord les deux.
   Une radio déjà réglée sur une autre région que celle du fuseau horaire du téléphone est signalée, pour que tu vérifies.
4. Ton contact fait de même avec la sienne, sur le même mesh : la même région et le même premier canal.
5. Écris comme d’habitude. Quand le serveur est injoignable et qu’aucun téléphone n’est proche, un texte part par
   LoRa, et la ligne sous la discussion le dit. Quand le serveur l’a pris, mais que ton contact t’a écrit par LoRa
   dans la dernière heure, il part aussi par LoRa, car il n’a peut-être pas internet.

- **Du texte seulement, et lentement :** un message part en morceaux d’environ 220 octets, chacun une seconde ou deux
  sur les ondes, et la loi limite le temps d’émission d’une radio (dans l’UE, un dixième de chaque heure). LoRa ne prend
  donc que des textes et des suppressions, et seulement quand rien d’autre ne le fait. Les messages vocaux, photos et
  fichiers attendent dans la discussion, marqués **En attente**, et partent tout seuls dès que le serveur ou un téléphone
  à proximité peut les recevoir ; les appels ont aussi besoin de l’un des deux. Le premier message à un contact prend
  plus de temps, car il contient les clés.
- **Marques :** quand ton message lui est arrivé par LoRa, son {=Erevos} le dit aussi par LoRa, donc **✓✓** s’affiche ;
  **Lu** arrive avec son prochain message.
- **Ce qu’il est devenu :** appuie longuement sur un message parti par LoRa : son menu dit ce que ta radio a indiqué :
  il attend sur la radio, il a été envoyé, une autre radio l’a relayé, aucune radio ne l’a relayé après trois essais,
  ou il n’a pas pu partir à temps. Seul **✓✓** dit qu’il est arrivé sur son téléphone.
- **Aussi par LoRa :** dans les détails d’une discussion, tant que ta radio est connectée, tes messages pour ce
  contact passent par LoRa en plus du serveur, pour quelqu’un souvent sans internet. Chacun prend quelques secondes
  d’émission. Si votre radio n’est pas liée quand l’un part, il passe par LoRa dès qu’elle est liée à nouveau.
- **Quand aucune confirmation ne vient :** un texte à toi passé par le serveur, pour lequel aucun **✓✓** n’est venu
  en dix minutes, part tout seul aussi par LoRa tant que ta radio est reliée, et une fois de plus à trente minutes,
  vers n’importe quel contact ; ceux des discussions cachées seulement tant qu’elles sont ouvertes. Au plus dix textes
  par heure, les plus récents d’abord ; son menu dit alors qu’il est passé par le serveur et par LoRa. Le téléphone du
  contact le montre une fois, par le chemin arrivé en premier.
- **Quand la radio redémarre** avec de nouveaux réglages, ce qui attend part tout seul dès qu’elle est reconnectée.
- **Pièces de secours, et textes longs compressés :** un message de deux pièces ou plus part avec des pièces de
  secours après lui, une pour quatre, pour que l’{=Erevos} de ton contact refasse les pièces perdues en route, sans rien
  renvoyer ; elles prennent un peu plus de temps d’antenne. Un texte long part compressé, plus petit et sans rien
  perdre, vers un contact dont l’{=Erevos} lit les messages compressés, il prend ainsi moins de pièces, ou tient tout
  court ; un texte court part tel quel.
- **À toutes les radios à portée :** chaque message est entendu par toutes les radios alentour, et retransmis par les
  radios Meshtastic, comme le fait Meshtastic. Chaque Erevos l’essaie ; seul celui de ton contact l’ouvre. Rien n’est
  transporté pour d’autres par LoRa, sauf lors d’une sortie, voir [Sorties](#outing).
- **Son nom et sa position :** les radios Meshtastic annoncent de temps en temps leur nom à toutes les radios à portée,
  et leur position si elles ont un GPS ou une position fixe, en clair. Erevos empêche la tienne de le faire (**Gardés
  secrets**) : il règle son rôle sur Client hidden, coupe son GPS et supprime une position fixe. Elle répond encore à
  une radio qui demande son nom, alors donne-lui un nom qui ne dit rien de toi, dans l’app Meshtastic. **Annoncés à tous
  à portée** remet son rôle et son GPS, après un avertissement ; une position fixe se redéfinit dans l’app Meshtastic.
  Si la radio ne garde pas les réglages, l’écran LoRa le dit.
- **Elle reste connectée** tant qu’Erevos tourne, et se reconnecte toute seule quand la radio revient à portée. Une radio qui ne s’est pas connectée depuis une heure est ensuite cherchée toutes les dix minutes, en arrière-plan aussi, et tout de suite quand Erevos revient au premier plan ou que son écran LoRa s’ouvre.
  **Désactiver LoRa** rend à la radio son rôle et son GPS, si elle est connectée, puis la déconnecte et l’oublie. Les
  discussions masquées ne passent jamais par LoRa.
- **Réglages de la radio :** en plus de la région, **Relais** (combien de fois un message peut être retransmis par les
  radios, 3 en général), **Puissance** (**Maximale autorisée**, ou **Plus faible**, qui économise la batterie de la
  radio et s’entend moins loin) et **Émission** (désactivée, la radio écoute seulement). Chacun est expliqué en mots
  simples à l’écran. La radio redémarre à chaque changement et se relie toute seule. Ses canaux restent dans l’app
  Meshtastic.
- **Par câble :** se relient ainsi les radios dont l’USB est leur propre port série, comme la Heltec T114, la RAK4631
  et les cartes ESP32-S3 ; les autres se relient en Bluetooth. Par câble, rien de la liaison ne passe par les ondes.
  Quand une radio est branchée, Android propose d’ouvrir Erevos, sur son écran LoRa ; il peut le proposer aussi pour
  d’autres cartes des mêmes fabricants, où **Annuler** suffit.
- **Son GPS :** éteint, et allumé seulement pendant une sortie, pour que la radio garde où tu es si ton téléphone se
  tait. À une radio sans GPS, comme la Heltec T114, c’est le téléphone qui dit où tu es pendant la sortie. Dans les
  deux cas, elle ne le dit que sur le canal chiffré propre à la sortie, à ses membres, jamais sur le canal ouvert.
- **Un relais en hauteur :** pour une radio de rechange laissée sur un sommet ou un toit pendant une sortie : elle
  retransmet ce qu’elle entend, pour que les autres portent plus loin, et ne dit que son nom, une fois par semaine.
  Active-le ici, laisse-la là-bas avec sa batterie, et remets-le sur **Désactivé** après.
- **Le firmware de la radio :** pour une Heltec T114 reliée en Bluetooth, **Son firmware** donne sa version et propose
  **Mettre à jour la radio** quand il y en a une plus récente, testée avec Erevos (sur Android seulement, jamais pendant
  une sortie). Chacune vient avec une nouvelle version d’Erevos, qui connaît son paquet : Erevos le prend sur son
  serveur et le vérifie avant de l’envoyer, si bien qu’aucun serveur ne pourrait donner une autre à la radio. Il lâche
  la radio pendant ce temps, puis s’y relie de nouveau. Garde le téléphone à côté de la radio, les deux chargés. En cas
  d’échec, la radio attend dans son bootloader : **Réessayer** l’envoie de nouveau d’ici, ou envoie le firmware par
  câble depuis un ordinateur. Les autres radios se mettent à jour dans l’app Meshtastic ou sur flasher.meshtastic.org.
  Tant qu’aucun firmware n’est testé avec cette version d’Erevos, il le dit : ce n’est pas une panne.

**Pourquoi :** ce qu’une radio Meshtastic dit d’elle-même part en clair, vers quiconque écoute à des kilomètres : son
nom et sa position pourraient montrer où tu es et relier la radio à toi, donc Erevos la fait taire sauf si tu choisis
autrement. Et comme la loi limite le temps d’émission d’une radio, LoRa est réservé à tes propres textes, quand rien
d’autre ne peut les prendre, jamais à ce que d’autres téléphones voudraient lui faire transporter.

> Une radio LoRa s’entend à des kilomètres, et son signal peut être localisé, qu’elle se taise ou non. Ce qu’Erevos
> envoie reste chiffré de bout en bout, mais quiconque a une radio peut savoir que la tienne émet, quand et combien.
> Avec **Annoncés à tous à portée**, quiconque a une radio peut aussi lire son nom et sa position.

**Mêmes réglages que les autres :** deux radios ne s’entendent qu’avec les mêmes réglages. Sur l’écran LoRa, **Montrer les miens** ou **Copier les miens**
donne les tiens aux autres sous forme d’un code qui commence par EREVOS-LORA, et **Colle les leurs ici** le compare aux tiens et propose de
régler ta radio pareil. Il demande d’abord si la région change. Quand un message ne part pas par LoRa, Erevos
dit pourquoi, comme la radio l’a dit.

## Où tu es, en direct {#live}

Dans une discussion avec un contact, **+** → **Position** propose **Ou partage-la en direct** sous le lieu : pendant
15 minutes, une heure, 8 heures, ou **Jusqu'à ce que je l'arrête**. Erevos envoie alors où tu vas chaque minute,
chiffré de bout en bout, comme partent les messages de la discussion : par le serveur, Nostr ou un téléphone à
proximité. Tant que ta radio LoRa est reliée et que le contact a été entendu par LoRa récemment, cela part aussi par
LoRa, toutes les cinq minutes, dans un petit paquet à part. Sur Android.

- **Pendant ce temps :** une notification s’affiche, avec **Arrêter**. Avec **Jusqu'à ce que je l'arrête**, Erevos
  demande une fois par jour s’il faut continuer.
- **Dans la discussion :** une carte sous les messages épinglés dit où est l’autre : à quelle distance et dans quelle
  direction, combien plus haut ou plus bas, depuis quand, par quel chemin c’est venu, et la charge de la batterie de
  sa radio. **Afficher sur la carte** le montre sur une carte gardée sur le téléphone (voir [Cartes sans
  internet](#maps)) ; sans carte de l’endroit, les lieux seuls, nord en haut.
- **Dans un groupe :** dans un de tes groupes, pas un public, **+** → **Position** → **Ou partage-la en direct** partage
  où tu vas avec chaque membre, chaque minute, dans les messages du groupe, chiffré de bout en bout avec sa clé, jamais
  par LoRa. La carte **Carte du groupe** en haut montre chaque membre qui y partage la sienne, à quelle distance, dans
  quelle direction et depuis quand, et tous sur la carte ; personne n’apparaît sans l’avoir choisi. Quitter le groupe
  l’arrête.
  Si quelqu’un entre pendant que tu partages, on te le dit, avec **Arrêter le partage**. Un groupe de plus de 30 autres
  n’en a pas.
- **Qui voit où je suis :** dans **Réglages** → **Confidentialité et sécurité**, dit avec qui tu partages et jusqu’à
  quand, avec **Tout arrêter**. Le bouton panique arrête chaque partage, sans bruit.
  Il montre aussi les sorties qui voient où tu es : **Tout arrêter** ne les arrête pas, quitte la sortie, ou termine-la si tu la mènes, dans **Sorties**.
- **Les discussions cachées** partagent aussi en direct, seulement par leurs propres discussions tant qu’elles sont
  ouvertes, jamais par LoRa ; chaque partage s’arrête, le contact prévenu, quand elles se ferment.

**Pourquoi :** un lieu envoyé une fois est dépassé au bout d’une minute de marche. Un lieu en direct ne va qu’à qui tu
choisis, que pour le temps que tu dis, chiffré de bout en bout, et la question quotidienne empêche un partage oublié
de durer toujours.

> Celui avec qui tu partages voit où tu vas, chaque minute, jusqu’à l’arrêt. Par LoRa, n’importe qui avec une radio
> peut savoir que la tienne émet, mais pas quoi ni pour qui.

## Sorties {#outing}

Pour une randonnée, une ascension ou une sortie en bateau là où il n’y a pas d’internet : chacun voit où sont les
autres, par des radios LoRa et les téléphones à proximité, chiffré de bout en bout avec la clé propre à la sortie.
SOS, textes courts, et un mot quand quelqu’un se perd ou s’éloigne. Sur Android, au mieux avec une radio LoRa chacun
(voir [Par une radio LoRa](#lora)).

1. Avant de partir, tant qu’il y a internet, ouvre **Réglages** → **Serveur et réseaux** → **Sorties** → **Nouvelle
   sortie** : son nom, sa durée, qui vient (seulement tes contacts), les cartes qu’elle utilise (voir [Cartes sans
   internet](#maps)) et quelle distance est de trop.
   Ou depuis le menu de l’écran d’accueil, **Nouvelle sortie**. Tant que la sortie dure, elle reste épinglée tout en
   haut de tes discussions, en rouge quand un SOS est entendu ou que le tien part ; touche-la pour l’ouvrir.
   Deux au plus y figurent ; les autres tiennent en une ligne qui ouvre Sorties.
2. Chacun reçoit l’invitation aussitôt, avec la clé de la sortie, et touche **J'en suis**. Celui à qui manque une de
   ses cartes est invité à la récupérer.
   **Prêt à partir** ou **Pas encore prêt** coiffe une liste sur chaque téléphone : les cartes de la sortie (jamais prêt tant qu’il en manque une, qu’elle arrive encore ou n’est là qu’en partie), où tu es (trouvé dans les 15 dernières minutes), la radio s’il y en a une (liée, région réglée), qui est dedans et quand on a eu des nouvelles de quelqu’un, **« Je vais bien » avec minuteur**, et un mot pour charger le téléphone et la radio, dont Erevos ne peut lire la batterie.
3. Là-bas, garde ta radio reliée. Où tu es part par LoRa quand tu as bougé d’une centaine de mètres, au plus toutes les
   deux minutes, et toutes les six minutes quand tu restes sur place, pour que les autres sachent que tu es là ; par
   internet chaque minute, là où il y en a. La sortie montre chaque membre, à quelle distance et dans quelle direction,
   et sur la carte.

- **SOS :** maintiens **SOS** trois secondes. Il part avec ta position, toutes les demi-minutes, puis toutes les deux
  minutes, jusqu’à ce qu’un autre touche **Je l'ai vu**, même après la fin de la sortie, un jour au plus ; ton écran dit
  alors **Ton SOS a été vu**. Avant que ton téléphone ait trouvé où tu es, il part sans, et les autres voient le dernier
  endroit qu’ils avaient de toi. **Appeler le 112** est à côté. Les téléphones des autres sonnent une notification comme
  une alarme et vibrent, verrouillés aussi, en disant seulement qu’une sortie a besoin d’eux.
- **SOS à tous :** tant que ton SOS part, **SOS à tous avec une radio Meshtastic** demande d’abord, puis l’envoie non
  chiffré sur le canal ouvert des radios à quiconque a une radio Meshtastic à portée : SOS, ta position et l’heure,
  jamais ton nom, toutes les 5 minutes jusqu’à **Arrêter le SOS à tous**. N’importe qui peut le lire et il ne peut pas
  être repris ; ce n’est pas un service de secours, et peu l’entendront peut-être. Ce qui revient sur ce canal
  entre-temps s’affiche comme venant d’une radio inconnue, non chiffré, peut-être faux.
- **« Je vais bien » avec minuteur :** dans la sortie, sous **« Je vais bien » avec minuteur**, choisis **30
  minutes**, **1 heure** ou **2 heures**, et touche **Je vais bien** avant la fin du temps. Dix
  minutes avant, une notification te le demande. Si tu ne le dis pas, ton téléphone prévient les autres de lui-même,
  avec l’endroit où tu es, par LoRa aussi, et leurs téléphones sonnent comme une alarme ; à côté de toi, ils voient que
  tu ne l’as pas dit, et ton dernier endroit est sur la carte. Toucher **Je vais bien** ensuite leur dit que tu vas
  bien. Seulement sur ton téléphone ; **Désactivé** l’arrête.
- **Le parcours :** tant qu’une sortie dure, ton téléphone garde où il est allé, son propre parcours seulement, chiffré
  dans l’espace et envoyé nulle part. Quand la sortie se termine, ou que tu la quittes, Sorties demande s’il faut le
  garder : **Le garder** le garde, chiffré, dans **Parcours gardés**, où **Afficher** le dessine sur la carte et
  **Supprimer** le supprime ; **Supprimer** dans la question le supprime aussitôt. Sans réponse sous 7 jours, il est
  supprimé. Les parcours gardés vont dans les sauvegardes de l’espace.
- **Cartes de téléphone à téléphone :** là-bas sans internet, un membre qui a les cartes de la sortie touche **Donner
  les cartes** à côté ; les autres sur le même Wi-Fi, ou sur le point d’accès de ce téléphone, prennent d’eux-mêmes
  les cartes qui leur manquent, de téléphone à téléphone, sans serveur, chiffrées de bout en bout avec une clé pour
  les seuls membres de la sortie, et chaque carte est vérifiée avant d’être gardée. Une carte venue ainsi est gardée
  pour la sortie, comme une téléchargée pour elle. **Arrêter de donner** l’arrête ; cela s’arrête aussi à la fin de
  la sortie. Sur Android et dans l’app de bureau.
- **Textes courts :** jusqu’à 160 octets chacun (en grec, environ 80 lettres), avec des rapides : **Je vais bien**,
  **Attendez-moi**, **Je fais demi-tour**, **J'ai besoin d'aide**, **Ici**. Le **Prêts ?** du chef demande à tous, qui
  répondent d’un geste.
- **Perdu ou loin :** celui qu’on n’entend plus depuis plus de 15 minutes est dit **pas entendu depuis plus de 15
  minutes**, celui plus loin que la sortie ne le permet **plus loin que permis**, avec une notification. Quinze minutes
  avant la fin, chacun reçoit aussi une notification. À côté de chaque membre, **t’a entendu il y a … minutes** dit
  quand son téléphone a dit pour la dernière fois avoir entendu le tien.
  Un téléphone qui n’a pas encore trouvé où il est dit quand même toutes les quelques minutes qu’il est là : il apparaît
  **entendu, sans position**, pas perdu.
- **Temps d’antenne :** la sortie dit combien de l’antenne de cette heure ta radio a utilisé. Passé la moitié, les
  positions partent moins souvent ; vers la fin, seuls les positions et le SOS partent, et les textes attendent que
  l’antenne se libère.
- **Demander à sa radio :** quand le téléphone d’un membre se tait, **Demander à sa radio où il est** interroge sa radio
  sur le canal propre à la sortie, une fois que son téléphone a dit quelle radio est la sienne. Elle répond avec ce que
  son téléphone lui a dit en dernier, ou ce que son GPS a trouvé, pris seulement s’il est plus récent que ce qui est
  venu de son téléphone.
- **Ce téléphone est la base :** un téléphone laissé là où il y a internet, avec une radio, porte la sortie entre LoRa
  et internet, pour que ceux restés à la maison voient aussi. Le téléphone d’un membre avec une radio porte aussi par
  LoRa ce qui lui est venu par un téléphone à proximité. Rien d’autre n’est porté. Les téléphones de la base et du chef
  gardent les derniers textes, les SOS pas encore vus, leurs réponses et le temps en plus, pendant une heure, 8 au plus,
  et les renvoient par LoRa à un membre qu’on entend de nouveau après 10 minutes de silence ; jamais d’anciennes
  positions.
- **Pour finir :** le chef a **Plus de temps**, qui atteint aussi par LoRa ceux qui n’ont pas internet, et **Terminer la
  sortie pour tous** ; les autres **Quitter la sortie**, et le chef le sait. Ta position cesse alors de partir, et aussi
  quand son temps est écoulé. **Arrêter le partage** sur la notification de ta position arrête ce qui va aux discussions
  ; la sortie voit toujours où tu es jusqu’à ce que tu la quittes.

**Pourquoi :** loin d’internet, un téléphone seul ne peut pas dire où est son propriétaire. Une radio LoRa porte à des
kilomètres, et la clé propre à la sortie garde ce qu’elle dit pour ses membres.

> N’importe qui avec une radio peut savoir que des radios émettent, quand, combien et à peu près d’où, mais pas qui ni
> quoi. Le téléphone laissé comme base voit tout de la sortie, comme un membre.

## Cartes sans internet {#maps}

Une carte gardée sur le téléphone montre où sont tes contacts quand il n’y a pas d’internet : dans la position en
direct et pendant une sortie. **Réglages** → **Serveur et réseaux** → **Cartes sans internet**, dans l’app sur un
téléphone.

- **À récupérer :** les cartes que propose le serveur d’Erevos, faites à partir d’OpenStreetMap, avec routes, sentiers, rivières, lieux et sommets, les noms dans ta langue là où OpenStreetMap les a. **Obtenir** en télécharge une par morceaux ; si cela s’arrête, **Obtenir à nouveau** reprend là où cela
  s’est arrêté. Ce qui arrive est vérifié avec la liste, et supprimé si ce n’est pas la carte que dit la liste.
- **Nouvelle carte :** **Nouvelle carte** ouvre les continents ; choisis-en un, puis un pays, puis une de ses régions,
  en t’arrêtant où tu veux, ou cherche un pays, une région ou une ville et choisis jusqu’où autour. La recherche se fait
  dans une liste sur le téléphone, donc ce que tu tapes ne le quitte jamais. Le serveur dit la taille de la carte à
  chaque niveau de détail (**Chaque rue et chaque chemin**, **Routes et villages**, **Seulement les grandes routes et les
  villes**), découpe celle que tu choisis dans la carte du monde quand tu la demandes, et la supprime une heure après
  qu’elle est sur ton téléphone, ou un jour après le découpage. Le serveur apprend quel lieu tu choisis, et combien de
  détails, dès que tu le choisis, même si tu ne le récupères pas ; par Tor, pas ton adresse.
- **Seulement une zone :** **Seulement une zone** à côté d’une carte l’affiche depuis le serveur, morceau par morceau
  : déplace-la jusqu’à ce que la croix soit là où tu vas, choisis de **25 km** à **150 km** autour, et **Combien ça
  prend** donne la taille ; **Obtenir** télécharge et garde seulement ce carré, sous le nom que tu lui donnes, pas
  tout le pays. Le serveur voit quelle zone tu télécharges ; via Tor, il ne voit pas qui. Interrompu, il recommence.
- **Sur données mobiles**, Erevos demande d’abord, avec la taille de la carte : **Récupérer maintenant** ou **Attendre
  le Wi-Fi**.
- **Par Tor :** la liste et les cartes arrivent par Tor, ainsi le serveur ne voit pas ton adresse internet (voir [Par
  Tor](#tor)). En ANONYMOUS et INVISIBLE, toujours.
- **Sur le téléphone :** les cartes gardées et la place qu’elles prennent ; chacune peut être supprimée, et récupérée
  plus tard.
- **Gardées chiffrées :** chaque carte et leur liste sont chiffrées sur le téléphone, avec une clé dans le stockage
  sécurisé du téléphone lui-même, pas avec ton mot de passe : qui peut ouvrir Erevos les voit, mais ce qu’il en reste
  sur le téléphone après le bouton panique ne s’ouvre jamais, car il efface d’abord la clé. Les discussions cachées
  voient les mêmes cartes, et n’en récupèrent ni n’en effacent jamais.
- **Aspect de la carte :** **Habituel**, **Pour marcher** (les sentiers rouges et plus larges, et dès plus loin, les sommets avec leur altitude plus tôt) ou **Gris sobre** (seulement des gris, l’eau reste bleue), pour toutes les cartes ; aussi à côté d’une carte qui remplit l’écran. De près, les rues et les routes portent leur nom le long d’elles, et une autoroute sans nom son numéro.
- **Relief :** courbes de niveau et pentes ombrées, dessinées dans la carte. Dans **Nouvelle carte**, sous les tailles, **Combien ça prend** demande sa taille pour le lieu choisi, et **Obtenir** le récupère ; à côté d’une carte gardée, **Relief** le demande pour la zone de cette carte. Il est gardé à part, dans la liste comme **Relief :** et le lieu, et dessiné dans toute carte du lieu : des lignes tous les 100 m, tous les 20 m de près, l’altitude écrite sur une sur cinq. Le serveur le fait à partir des altitudes que Mapterhorn rassemble de sources ouvertes, et apprend le lieu comme pour une nouvelle carte ; par Tor, pas ton adresse.
- **Là où il n’y en a pas :** sous une position en direct, une carte du groupe ou une sortie, **Trouver une carte**
  demande sa liste au serveur, seulement alors, et propose la plus petite carte qui a le lieu, avec sa taille.
- **Pour une sortie :** dès que tu en es, les cartes choisies par celui qui la mène arrivent toutes seules, quelques
  minutes plus tard, en Wi-Fi, jusqu’à 200 Mo en tout ; sinon la sortie dit **Carte : manquante** avec la taille, et
  **Récupérer maintenant**. Elles sont effacées un mois après la fin de la sortie, sauf si tu les as récupérées
  toi-même.
- **Sur la carte :** fais-la glisser pour la déplacer, **+** et **−** pour te rapprocher ou t’éloigner. La mention des
  contributeurs d’OpenStreetMap y figure.

**Pourquoi :** charger une carte depuis internet dit à son serveur où tu regardes. Une carte sur le téléphone marche
sans aucun internet, et les cartes sont les mêmes pour tous, donc en récupérer une dit seulement que ce téléphone l’a
récupérée. Une carte découpée à ta demande dit au serveur quel lieu tu as choisi et combien de détails, et par Tor pas ton adresse.

## Discuter par un serveur {#relay}

Le serveur garde des files d’attente à sens unique : chaque téléphone a sa propre file, et
quiconque a son **lien de contact** peut y déposer des messages. Le serveur ne contient ni comptes, ni noms, ni numéros
de téléphone, et ne peut pas lire les messages : ils sont chiffrés de bout en bout, et seuls les deux téléphones ont les
clés. Chaque téléphone peut utiliser son propre serveur : un message à un contact sur un autre serveur est scellé pour le
sien et remis au tien, qui le transmet, si bien que son serveur ne voit jamais l’adresse de ton téléphone. Un téléphone
sans serveur obtient une place sur celui de son contact, voir **Pas de serveur à toi** ci-dessous.

**Pourquoi :** avec des files d’attente et sans comptes, aucun serveur ne détient une liste de qui connaît qui, et
personne n’a besoin de ton numéro de téléphone ou de ton e-mail pour te joindre : quiconque a ton lien de contact peut
écrire dans ta file, et toi seul la lis.

1. Sur l’écran d’accueil, appuie sur **Ajouter un contact**. Tant qu’il manque quelque chose, **Comment tu te
   connectes maintenant** dit en haut en mots simples comment tes contacts te joignent : par ton serveur, par Nostr
   sans serveur, ou seulement à proximité ; quand tout fonctionne, il n’est pas affiché. Avec un serveur, un champ tout
   en haut trouve un contact par son nom ou ajoute un lien collé dedans. Vient ensuite une question, **Comment veux-tu te connecter à quelqu’un ?**, et chaque réponse ouvre une page à elle : **La personne est à côté de moi**, **La personne est loin** et **J’ai son code**, comme aux
   étapes 4 à 6 ci-dessous. Les deux premières sont les grandes ; **J’ai son code** s’ouvre depuis **Colle-le**, dans la ligne **On t’a donné un code ou un lien ?** en dessous, et le mode de connexion, le chiffrement et les routes se choisissent tout seuls. Trois petits boutons en dessous ouvrent le reste : **Mon lien**, **Contacts bloqués** et
   **Pour les utilisateurs avancés**, où sont les réglages propres du serveur, et un téléphone qui n’a pas encore de
   serveur en a un de plus, **Je n’ai pas d’invitation**, qui ouvre la même page ; **Réglages** → **Serveur et réseaux**
   → **Serveur** ouvre Ajouter un contact avec ceux-ci ouverts.
2. Sous **Pour les utilisateurs avancés**, tape l’**Adresse du serveur** : \`ws://<adresse de l’ordinateur>:7879\` pour
   un serveur sur ton propre réseau, ou \`wss://relay.example.org\` pour un serveur sur internet. Ajoute le **Jeton** si
   le serveur en demande un.
3. Erevos crée ta file dessus tout seul, quelques secondes plus tard, et dit **File d’attente créée sur le serveur** : tout fonctionne, textes, photos, messages vocaux, appels et
   groupes, et **Comment tu te connectes maintenant** disparaît, car il ne manque rien. S’il n’y arrive pas, la note dit pourquoi ; **Créer ma file d’attente sur le serveur**, sous l’adresse, réessaie.
4. **La personne est à côté de moi**, pour quelqu’un qui est près de toi : sur les deux téléphones, appuyez sur **Ajouter
   un contact** puis sur **La personne est à côté de moi**. Les deux téléphones se trouvent tout seuls, par Bluetooth ou par le Wi-Fi
   qu’ils partagent, et chacun montre **Un téléphone a été trouvé** avec six images. Regardez les deux écrans : quand
   les images sont les mêmes, dans le même ordre, chacun appuie sur **Les mêmes · Connecter**, et vous êtes contacts, sans
   serveur, sans internet et sans rien taper. **Pas les mêmes** laisse ce téléphone de côté. Les images viennent d’une
   clé que les deux téléphones créent entre eux, si bien qu’un téléphone placé entre eux en montrerait d’autres à
   chacun ; chaque téléphone ne donne son lien de contact qu’une fois que son propriétaire a dit oui, chiffré avec
   cette clé. La page ne cherche des téléphones que tant qu’elle est ouverte, même avec **Chercher les téléphones à
   proximité** désactivé, qui le reste ; dans les discussions masquées et dans l’app web, rien ne cherche. Sous **S’il
   n’est pas trouvé**, la page a les autres façons pour quelqu’un qui est près de toi : un code QR pour son appareil
   photo, qui est une invitation là où ton serveur laisse ce téléphone inviter, et sinon ton lien de contact ;
   **Montrer un code à 8 chiffres**, que l’autre personne tape comme à l’étape 6 ; **Scanner le sien** et **Taper son
   code**, pour le sien ; et, sur Android, **Pas d’{=Erevos} sur son téléphone ?**, qui lui donne l’application
   elle-même. Le code QR y apparaît en petit ; un appui l’affiche en grand.
   Chaque téléphone montre, à la place de **Un téléphone a été trouvé**, le nom que l’autre personne s’est donné, et
   avec plusieurs téléphones à côté de toi **Qui est à côté de toi ?** les liste d’abord : un téléphone dit son nom,
   chiffré, seulement aux téléphones à côté de lui qui ont cette page ouverte, et un nom ne prouve rien, les images
   si. Un contact ajouté par les images est **Vérifié** dès le début, et **Vous êtes connectés** le dit ; ajouté
   autrement, il dit **Ajouté**, et les détails de la discussion disent **Ajouté · pas encore vérifié** sous **Numéro
   de sécurité** jusqu’à ce que tu le vérifies en personne.
   La discussion avec quelqu’un ajouté ainsi demande une fois, au-dessus des messages, **Est-ce bien … ?** : **Vérifier maintenant** ouvre le numéro de sécurité et le code à photographier, **Pas maintenant** retire la question pour de bon. Si aucun téléphone n’apparaît au bout d’un moment,
   **L’autre téléphone n’a pas été trouvé** dit ce qui cloche probablement, avec **Chercher de nouveau** et
   **Connecter avec un code QR**.
5. **La personne est loin**, pour quelqu’un qui n’est pas avec toi : la page crée une invitation, un lien pour une personne, dans un
   message prêt à envoyer. Appuie sur **Envoyer l’invitation** et choisis l’application par laquelle elle part (dans un
   navigateur et sur un ordinateur, **Copier l’invitation**), ou sur **Le code QR de l’invitation** pour la montrer
   sous forme de code. La personne appuie sur le lien : avec {=Erevos} sur son téléphone, il s’y ouvre, et sans lui le
   lien montre d’abord où l’obtenir. Son téléphone rejoint alors ton serveur avec un accès à lui, sans rien taper, et
   vous êtes contacts. La page dit où on en est, **L’invitation est prête**, **En attente qu’elle l’ouvre**, **Vous
   êtes connectés**, et tu peux la quitter entre-temps : dès que son téléphone a rejoint, la personne apparaît dans
   tes discussions. Plus de détails sur les invitations dans Inviter quelqu’un de nouveau, plus bas. Là où ce
   téléphone ne peut pas créer d’invitation, encore sans serveur, dans les discussions masquées ou sur un ordinateur
   associé, la page donne à la place ton lien de contact à envoyer : la personne l’ouvre dans {=Erevos}, ou le colle sous
   **J’ai son code**. Sur la page, le lien du message s’affiche en court, sans son milieu ; ce qui est envoyé, copié
   ou montré en code QR est toujours le lien entier. Dessous, **Vous êtes en appel en ce moment ?** a **Montrer un
   code à 8 chiffres** : dis les chiffres pendant l’appel, la personne les tape comme au point 6, et vous êtes contacts
   aussitôt, sans envoyer d’invitation. Il vous faut à tous les deux {=Erevos} ouvert et internet, et tu restes sur cette page jusqu’à ce qu’ils
   soient tapés.
6. **J’ai son code**, pour ce que l’autre personne t’a donné. Tape les 8 chiffres que son téléphone montre sous **La
   personne est à côté de moi** ou **La personne est loin** → **Montrer un code à 8 chiffres**, près de toi ou dits au téléphone : chaque téléphone a alors
   l’autre pour contact. Le code lui-même ne quitte jamais les téléphones : ils se prouvent l’un à l’autre qu’ils le
   connaissent, et leurs liens de contact partent chiffrés avec une clé que seul le même code donne. Ils se retrouvent
   sur des serveurs Nostr publics, qui ne voient ni le code ni les liens, et qui devine a 3 essais avant que le code ne
   se ferme. Un code dure 10 minutes. Sous les chiffres, colle son lien de contact ou son invitation dans le champ et
   appuie sur **Ajouter**, ou appuie sur **Scanner son code QR** et photographie le code sur son écran, ou sur
   **Depuis une photo de son code QR** pour une capture d’écran ou une photo du code qu’elle t’a envoyée. Erevos le
   lit et l’ajoute aussitôt. Sur un ordinateur, sur Sailfish OS et dans l’app web, **Scanner son code QR** demande une
   photo de ce code ; sur un iPhone, il propose aussi l’appareil photo. Sur Android, il ouvre le scanner propre à Erevos : garde le code dans le cadre et il est lu dès qu’il est vu, sans qu’aucune photo soit prise ni que l’appareil photo d’une autre app s’ouvre ; le bouton de la lumière aide dans le noir. Le même scanner s’ouvre partout où Erevos te demande de scanner ou de photographier un code QR avec l’appareil photo. Tu peux aussi mettre **Scanner un QR** parmi les réglages rapides du téléphone : il ouvre aussitôt le scanner, et ce qu’il lit ne va que là où tu l’envoies, dans Discussion avec moi-même ou à l’un de tes contacts {=Erevos}, jamais à une autre app ; un lien erevos://scan l’ouvre aussi. Sur Android, le code d’un Wi-Fi propose **Rejoindre ce Wi-Fi**, depuis Android 11 : l’écran d’Android lui-même demande avant de l’ajouter, et Erevos n’en garde rien ; un lieu (geo:) s’affiche sur la carte d’Erevos ; un événement d’agenda propose **Ajouter aux rappels**, comme un fichier d’agenda. Les discussions masquées ont aussi cette page.
7. **Mon lien**, sous les trois, est le code QR et le lien de contact propres à ce téléphone. Laisse l’autre téléphone
   scanner le code avec son appareil photo, puis ouvrir le lien dans {=Erevos}. L’écran **Ajouter un contact** montre ce
   qu’il contient : appuie sur **Ajouter à la discussion** seulement si tu l’as scanné toi-même. **Ajouter et associer
   à un de mes contacts** l’ajoute aussi, relié au contact que tu choisis, dont la discussion prend le nom. Le code
   est court, donc n’importe quel appareil photo le lit. Qui le scanne répond avec son propre lien de contact, puis ce
   téléphone lui écrit en premier. Le code est nouveau à chaque ouverture de la page, et vaut une fois : le premier
   qui le scanne devient un contact aussitôt ; qui le scanne ensuite, ou prend le lien que tu partages, écrit d’abord
   une demande de message. **Grand code QR, sans internet** montre à la place le code entier, qui marche à proximité
   sans internet, et **Petit code QR** revient en arrière. **Partager**, en dessous, envoie un lien court que toute
   application laisse toucher ; sur Android, il ouvre {=Erevos}, qui demande avant de le prendre. Pour ajouter quelqu’un
   avec son code QR de contact, ton téléphone a d’abord besoin d’un serveur. Ce code QR ne marche que si les deux
   téléphones ont un serveur, comme le dit la page : sinon, utilise **La personne est à côté de moi**, ou une invitation depuis
   **La personne est loin**. **Scanner le sien** et **Depuis une photo de son code QR**, en dessous, lisent d’ici le code de l’autre
   téléphone. Il en va de même par contact : tant que le petit code de contact s’affiche et que le NFC est activé sur
   Android, l’autre téléphone le prend si tu poses son dos contre le dos du tien. Cela ne marche que lorsqu’Erevos est
   au premier plan, pas en arrière-plan, et jamais avec le grand code QR. Sur Android, tant qu’un code QR d’Erevos s’affiche pour être scanné, ici ou ailleurs dans Erevos, l’écran reste allumé et aussi lumineux que possible, jusqu’à 3 minutes, pour que l’autre appareil photo le lise tout de suite ; une fois le code fermé, l’écran redevient tel que le téléphone le règle.

**Toucher les téléphones**, sur Android ou Sailfish OS avec NFC, vient en premier dans **Ajouter un contact** quand ce téléphone le peut. Appuie dessus sur les deux téléphones et tiens-les dos à dos, déverrouillés, 2-3 secondes : en un contact chacun donne à l’autre son lien de contact, et chacun ajoute l’autre déjà **Vérifié**, comme avec les images de **La personne est à côté de moi**. Seul un téléphone qui a cette page ouverte répond, seulement tant qu’Erevos est au premier plan avec l’écran déverrouillé, et 10 minutes au plus. NFC éteint, **Activer le NFC** ouvre les réglages du téléphone. Deux téléphones sous Sailfish OS ont tous deux besoin de Sailfish OS 5. **Ou scannez un code QR**, en dessous, est pour un iPhone, un ordinateur, ou quand le NFC ne capte pas. Après les 10 minutes, **Toucher à nouveau** le relance. Un contact prouve seulement qu’un téléphone était à quelques centimètres du tien : ne touche donc que le téléphone que tu vois dans sa main. Les détails de la discussion disent alors **Vérifié par contact** sous **Numéro de sécurité**. Séparés trop tôt, le téléphone qui a reçu le sien sans pouvoir donner le vôtre le dit : touche-les à nouveau.

Quelle que soit la façon choisie, elle finit sur **Vous êtes connectés** : son image, **Son nom dans tes
discussions**, que son téléphone a pu donner et que tu peux changer, et **Écrire un message** ou **Ajouter quelqu’un
d’autre**. La nouvelle discussion apparaît sur l’écran d’accueil nommée **contact** suivi des premiers caractères de
sa clé, jusqu’à ce qu’elle ait un nom : **Renommer** dans ses détails lui en donne un. Juste après que tu l’as ajouté
ici, **Associer à un de mes contacts** sous la note qui dit qu’il a été ajouté te permet de choisir plutôt un de tes
contacts (**Pas maintenant** laisse comme c’est) : la discussion prend le nom de ce contact, si elle n’en a pas à
elle, et la fiche du contact montre la discussion. Les discussions masquées ne proposent que leurs propres contacts,
jamais ceux du téléphone. Il suffit qu’un téléphone ajoute l’autre : ajouter un lien démarre une conversation chiffrée
et dit à l’autre téléphone comment répondre, si bien qu’il affiche la discussion la prochaine fois qu’il regarde sa
file d’attente, ce qu’il fait toutes les quelques secondes.

**Ce que le serveur voit d’une discussion :** tous tes contacts écrivent dans ton unique file d’attente. Dès que chaque
téléphone a reçu un message de l’autre, chaque message entre eux est scellé une fois de plus pour le téléphone auquel il
va, avec une clé que ce téléphone a donnée dans la discussion, si bien que pour le serveur chacun est une suite d’octets
aléatoires de l’une de quelques tailles, et il ne peut pas savoir d’après eux à quelle conversation ils appartiennent.
Le premier message d’une discussion, et tout message envoyé avant que la réponse arrive, le montrent encore. Le serveur
voit toujours quelle adresse dépose chaque message, et quand. Et chacun dit au serveur, dans un octet qu’il lit, ce qu’il
transporte : un message que quelqu’un lit, des échanges entre téléphones (qu’un message est arrivé ou a été lu, la
saisie, la présence en ligne, les réactions, de nouvelles clés), ou un appel qui sonne. Le serveur voit donc lesquels
sont des messages, et quand un appel commence, que les notifications soient activées ou non : c’est ainsi que la
notification d’une app web fermée peut les compter, de même que la notification des discussions masquées fermées.

### Les façons d’entrer sur le serveur

Un serveur qui demande un jeton laisse entrer un téléphone de quatre façons. Chaque façon aboutit à un jeton propre au
téléphone sur ce serveur, si bien que celui qui fait tourner le serveur peut retirer n’importe quel téléphone à lui seul.

- **Une place ouverte :** un serveur qui en donne, comme celui de LPHL, donne de lui-même une place à un téléphone qui
  n’en a pas là-bas, sans invitation ni compte. Au premier démarrage, une fois ses étapes terminées, Erevos en prend une
  sur le serveur de LPHL et y crée ta file d’attente (voir [Premiers pas](#start)) ;
  **Utiliser le serveur de LPHL**, sur l’écran d’accueil d’un espace sans serveur et sans discussions, en prend une
  aussi. Le téléphone fait son jeton lui-même et ne donne au serveur que son SHA-256. Une telle place est pour tes
  propres discussions : elle ne peut ni inviter ni prêter de places. Chaque jour, elle peut créer 20 files d’attente,
  faire passer 300 Mo de fichiers par le serveur, chacun de 100 Mo au plus, prendre 30 fois ce qu’il faut à un appel par le serveur et envoyer 5000
  messages vers d’autres serveurs : au-delà de l’une de ces limites, Erevos le dit, et ça reprend le lendemain. En même
  temps, elle peut avoir 8 Mo de messages en attente et 20 gardés pour plus tard, et toutes les places ouvertes ensemble
  occupent au plus la moitié de ce que le serveur garde de chacun, et de fichiers, pour ne jamais le remplir pour tout
  le monde. Le serveur de LPHL en donne 3000 au plus, 300 par jour et 5 par jour à une même adresse internet (une
  adresse IPv6 compte avec tout son réseau, par ses 48 premiers bits), et retire celle dont le téléphone ne s’est pas
  connecté depuis 100 jours, ou depuis 30 s’il ne s’est jamais reconnecté après le jour où elle a été créée ; un autre
  serveur en donne 1000, 100 et 3, et en retire une après 60 jours, ou 7, sauf si celui qui le gère a choisi autrement.
  S’il retire la tienne, Erevos la redemande de
  lui-même, avec le même jeton, la prochaine fois qu’il
  joint le serveur : ta file, tes liens et tes contacts restent comme ils étaient, car le serveur garde les files des
  mois durant. Il ne compte les adresses que pour la journée, en mémoire, et ne les note jamais. Quand il n’en donne
  aucune, l’écran d’accueil dit pourquoi, au-dessus des deux façons d’ajouter quelqu’un ou au-dessus des discussions,
  avec **Réessayer** et **Autre serveur**, et Erevos réessaie à chaque ouverture.
- **Une invitation :** un code QR ou un lien d’un téléphone déjà sur le serveur (voir Inviter quelqu’un de nouveau
  ci-dessous). Rien à taper, et vous êtes contacts aussitôt.
- **Un compte :** **Se connecter avec LPHL**, quand le serveur le propose (voir Se connecter au serveur ci-dessous).
  N’importe quel compte LPHL le peut, sur 10 téléphones au plus.
- **Le jeton du serveur :** le jeton unique pour tous, donné par celui qui fait tourner le serveur, tapé sous **Jeton**.
  Erevos l’échange aussitôt, tout seul, contre un jeton propre au téléphone, nommé là-bas comme tu te nommes dans les
  invitations (\`phone\` quand tu n’as donné aucun nom), le dit, et n’utilise plus que celui-ci à partir de là. Ce
  téléphone peut donc aussi inviter. Il faut un serveur qui accepte les invitations, postérieur à Erevos 3.1.0 ; avec un
  plus ancien, ou un qui n’accepte pas d’invitations, le téléphone garde le jeton du serveur et ne peut pas inviter.
- **Les limites :** un téléphone peut avoir 5 invitations en attente à la fois et en créer 10 par jour (le jour selon
  UTC) ; chacune est pour un téléphone et dure 7 jours. Le serveur laisse entrer 100 téléphones par invitation en tout,
  les invitations encore en attente comptant aussi, sauf si son opérateur en a décidé autrement. Les téléphones venus
  avec un compte ou avec le jeton du serveur ne comptent pas dans ces 100 : le serveur donne un jeton propre à 50
  téléphones par jour venus avec son jeton, et un compte a 10 téléphones. Le serveur sert 512 connexions à la fois,
  quelles qu’elles soient, sauf si son opérateur en a décidé autrement.
- **Retirer un téléphone :** celui qui fait tourner le serveur supprime sa ligne dans le fichier des jetons du serveur :
  le téléphone ne peut plus utiliser le serveur, tandis que les téléphones qu’il a invités gardent le leur. S’il a jamais
  eu le jeton du serveur, il faut aussi changer ce jeton, pour qu’il ne puisse pas revenir avec. Les téléphones qui ont
  leur propre jeton continuent comme avant : seul un téléphone où l’ancien jeton est encore tapé (pas ouvert depuis, ou
  avec un {=Erevos} plus ancien) a besoin du nouveau.
- **Les discussions masquées** gardent le jeton du serveur tapé pour elles : l’échanger au même moment que celui de
  l’espace montrerait au serveur qu’elles sont celles de ce téléphone. Quand le jeton du serveur change, tape le nouveau
  sous leur **Pour les utilisateurs avancés**.

**Pourquoi :** le serveur donne à chaque connexion son propre fil d’exécution, il n’en sert donc qu’un nombre limité à la
fois ; et il n’ajoute qu’un nombre limité de lignes par jour pour les téléphones venus avec son jeton unique, si bien
qu’un jeton parti là où il ne devait pas ne peut pas remplir son fichier de jetons. Les places ouvertes sont comptées de
la même façon, pour que personne ne puisse les prendre toutes, et une qui ne donne aucun accès ne peut faire entrer
personne d’autre.

### Inviter quelqu’un de nouveau

Un code QR ou un lien fait entrer quelqu’un de nouveau : son téléphone rejoint {=Erevos} sur ton serveur, avec un accès à
lui, sans rien taper, et vous êtes aussitôt contacts l’un de l’autre, sans demande de message.

- **Pour inviter :** sur l’écran d’accueil, appuie sur **Ajouter un contact** en bas, puis
  sur **La personne est loin**. L’invitation est créée tout de suite et s’affiche dans un message prêt à
  envoyer : appuie sur **Envoyer l’invitation** et choisis l’application, ou appuie sur **Le code QR de l’invitation** et
  laisse la personne le scanner avec l’appareil photo de son téléphone. **Pour qui est-elle ?**, en dessous, ouvre
  deux champs, son nom dans tes discussions et **Ton nom, pour cette personne** : remplis-les, ou laisse les deux
  vides. Rouverte tant que personne ne l’a prise et qu’il lui reste au moins un jour, elle montre la même invitation,
  et n’use donc aucune des 5 en attente ni des 10 par jour ; **Inviter quelqu’un d’autre** en crée une nouvelle, et
  **Reprendre cette invitation** ferme son lien tant qu’aucun téléphone ne l’a prise. Elle est pour une personne, pour
  7 jours, ou moins si l’invitation du serveur finit plus tôt. Celui qui la prend en premier l’a, donc donne-la à cette
  personne seulement. Les premiers messages entre vous s’ouvrent avec des clés faites pour cette seule invitation, qu’Erevos efface 3 mois après sa fin : ensuite, même quelqu’un qui met plus tard la main sur l’un des téléphones ne peut plus les ouvrir. Pour quelqu’un qui est près de toi, **La personne est à côté de moi** montre aussi une telle invitation en code
  QR. Sur un téléphone Android dont le NFC est activé, tu peux aussi la lui donner par contact : pose le dos de son
  téléphone contre le dos du tien pendant que le code s’affiche, et son téléphone ouvre le lien tout seul, dans {=Erevos}
  s’il est installé, sinon sur la page web d’{=Erevos}, qui propose {=Erevos}. Si le NFC est désactivé, la page te dit de
  l’activer dans les réglages d’Android.
- **Pour rejoindre :** appuie sur le lien que la personne t’a envoyé, ou scanne l’invitation avec l’appareil photo et
  ouvre le lien dans Erevos : il ouvre **Une invitation sur {=Erevos}**, et tu appuies sur **Accepter et commencer la conversation** seulement s’il vient
  de cette personne. Dans Erevos, **J’ai son code** dans **Ajouter un contact** prend aussi une invitation : appuie
  sur **Scanner son code QR** et photographie l’invitation sur son écran, ou sur **Depuis une photo de son code QR**,
  ou colle le lien dans le champ là et appuie sur **Ajouter**. Erevos prend un accès à lui sur son serveur et une file
  d’attente là-bas, l’ajoute et dit **Bienvenue sur Erevos**. Son premier message prévient le téléphone de la
  personne, qui ajoute aussitôt celui-ci comme contact, nommé comme elle l’a tapé.
- **Les autres façons d’entrer :** dans **Ajouter un contact**, **Pour les utilisateurs avancés** ouvre les autres,
  pour qui les cherche : **Se connecter avec LPHL** connecte ce téléphone au serveur de LPHL avec un compte LPHL, dans
  le navigateur (voir Se connecter au serveur ci-dessous), puis tu ajoutes tes contacts par leurs invitations ou leurs
  liens ; **Commencer sans serveur**, comme dans Sans aucun serveur, sous Par Nostr ; et les réglages du serveur, comme
  aux étapes 1 à 3 ci-dessus. Une invitation est la façon la plus simple d’entrer, et sur le serveur un téléphone
  invité n’a qu’un nom de lettres et de chiffres au hasard.
- **Ton propre serveur :** sur le même écran, sous **Où tes messages attendent**, **J’ai mon propre serveur** prend l’adresse d’un serveur qui est le tien, ou celui de ta famille, de ton groupe ou de ton travail, et le code qu’on t’a donné pour lui (le jeton du serveur ; laisse-le vide si le serveur n’en a pas). **Connecter** l’essaie tout de suite, et rien n’est gardé si le serveur ne répond pas. Tant que ce téléphone n’a pas encore de serveur, **Je n’ai pas d’invitation** dans **Ajouter un contact** ouvre aussi cet écran.
- **Un autre serveur :** sous **Se connecter avec LPHL**, **Mon compte est sur un autre serveur…** prend l’adresse d’un autre
  serveur, telle que son responsable te l’a donnée, par exemple relay.example.org : la carte s’y connecte alors, au nom
  des comptes que ce serveur accepte, ou dit qu’il ne propose pas de connexion, et son responsable peut alors te donner
  une invitation. **Revenir à** ramène celui de LPHL.
- **Ce que ton serveur doit permettre :** l’accès à lui est une invitation à ton serveur (voir Invitations au serveur
  ci-dessous), donc il ne vient que d’un téléphone qui a son propre jeton sur un serveur qui accepte les invitations.
  Il compte parmi tes invitations, sous un nom de lettres et de chiffres au hasard, et reste même quand le tien
  disparaît. Un téléphone qui a le jeton unique du serveur pour tous l’échange d’abord contre un jeton à lui (voir Les
  façons d’entrer sur le serveur ci-dessus) ; là où le serveur ne le fait pas, il ne crée pas d’invitation :
  connecte-toi d’abord au serveur (sous le **Jeton**, dans **Pour les utilisateurs avancés**), ou prends une invitation
  à celui-ci. Quand ton serveur n’accepte pas d’invitations, l’invitation fait quand même de vous des contacts, et son
  téléphone n’utilise ton serveur que dans la mesure où ton lien de contact le permet, comme dans Pas de serveur à toi
  ci-dessous. Une telle invitation ne s’ouvre que sur un téléphone qui a déjà {=Erevos}.
- **Un téléphone qui a déjà un serveur** garde le sien : l’invitation ne fait que t’ajouter, et vous êtes aussitôt
  contacts tout de même.
- **Ce qui est gardé :** ton téléphone garde le secret de chaque invitation et le nom de la personne, scellés dans
  l’espace, jusqu’à ce qu’elle soit utilisée ou que ses 7 jours se terminent, 20 au plus à la fois. Rien de tout cela
  n’est sur le serveur, sauf l’invitation au serveur.
- [~] **Par SMS, à quelqu’un qui n’a pas encore {=Erevos} :** sur Android, la fiche d’un contact qui n’est pas dans Erevos a
  **Inviter par SMS**. Ce bouton écrit un SMS à son premier numéro avec un lien court, dans l’app SMS (celle d’Erevos
  quand c’est l’app SMS du téléphone), que tu envoies ou non. La page du lien sur le serveur web de LPHL propose {=Erevos}
  à la personne (l’app Android, ou l’app web sur un iPhone) puis y ouvre l’invitation ; dans l’app web sur un iPhone,
  elle colle le lien sous **J’ai une invitation**. Elle appuie sur **Accepter et commencer la conversation** : son téléphone rejoint ton serveur
  comme ci-dessus et répond au tien par lui, ce qui l’ajoute, reliée à ce numéro et nommée comme sur la fiche. Son
  premier message, qui part tout seul, fait de toi son contact, nommé comme tu t’es nommé dans ta dernière invitation.
  L’invitation suit le **#** dans le lien, qui n’est envoyé à aucun serveur web, mais l’opérateur téléphonique voit le
  SMS, comme tout SMS : elle est donc pour une personne, pour deux jours, et quand les deux jours se terminent sans
  qu’aucun téléphone l’ait utilisée, ton téléphone reprend son invitation au serveur. Il faut un serveur qui permet à ton
  téléphone d’inviter, comme ci-dessus.
- [~] **Parler dans {=Erevos}, depuis un numéro ou un contact :** sur Android, le menu d’un numéro dans le **Téléphone** (sur
  le clavier, dans **Récents**, **Favoris** et la **Messagerie vocale**), une conversation SMS gardée appuyée dans la liste ou
  son **⋮**, et la fiche d’un contact ont **Parler dans {=Erevos}**. Quand un de tes contacts {=Erevos} a ce numéro, sa
  discussion s’ouvre ; quand plusieurs l’ont, il demande qui. Sinon, il propose **Inviter par SMS**, comme ci-dessus, ou
  **Choisir dans mes discussions {=Erevos}** s’il y est déjà, et le numéro devient alors le sien. Seul ton téléphone cherche
  le numéro, dans tes contacts et tes discussions : aucun serveur n’est interrogé. Il ne cherche jamais dans les discussions cachées. Une invitation écrite pour le même numéro depuis moins d’un jour et pas encore utilisée est redonnée.

### Pas de serveur à toi

Un téléphone sans serveur discute tout de même par internet : en ajoutant le lien d’un contact dont le serveur prête des
places, il prend une place là-bas, sans jeton.

- **Comment :** ajoute son lien comme à l’étape 6, sans rien sous **Serveur**. Erevos dit que tu as maintenant une
  place sur son serveur, prêtée par son lien, et l’utilise désormais comme la tienne : ton propre lien la nomme, si
  bien que d’autres te joignent là aussi.
- **Qui prête :** ton lien porte un ticket pour une place sur ton serveur seulement quand tu actives **Partager une
  place sur mon serveur avec ce lien**, sous **Mon lien** dans **Ajouter un contact**, et seulement pour le lien
  affiché à ce moment-là : la prochaine fois que la discussion s’ouvre, c’est de nouveau désactivé. Le serveur a besoin
  d’une clé pour l’envoi en deux sauts, et ne prête qu’une fois que celui qui le fait tourner active le prêt ; il peut
  aussi reprendre les places d’un ticket. Un ticket dure 30 jours et donne jusqu’à quatre places. Quiconque voit un
  lien avec un ticket peut prendre une place avec, alors ne donne un tel lien qu’à qui tu le destines.
- **Ce qu’une place prêtée ne fait pas :** les messages à des contacts sur d’autres serveurs vont directement à leur
  serveur, qui voit alors l’adresse de ton téléphone. Elle ne garde rien pour plus tard (un message envoyé plus tard
  attend sur le téléphone), ne donne pas de serveur d’appel (les appels passent directement entre les téléphones), et
  crée 4 files d’attente de plus et envoie 50 Mo de fichiers par jour au plus. Ton lien ne prête rien plus loin.
- **Ton propre serveur à la place :** tape son adresse sous **Serveur** : la place prêtée est rendue, et tes contacts
  apprennent la nouvelle par ton prochain message.
- **Un lien sans ticket** (d’un serveur ou d’un Erevos plus ancien) : un serveur qui ne demande pas de jeton est utilisé
  tel quel ; sinon vous ne vous joignez qu’à proximité, jusqu’à ce que tu aies un serveur.

**Pourquoi :** un lien avec un ticket est une clé de ton serveur pour quiconque le voit, donc ton lien n’en porte un que
quand tu le choisis, pour le lien affiché à ce moment-là, et le serveur ne prête qu’une fois que celui qui le fait
tourner le permet. Les fichiers d’une place prêtée sont limités à quelques photos et messages vocaux par jour, si bien
qu’elle ne prend jamais tout le stockage du serveur.

### Invitations au serveur

Un téléphone qui a son propre jeton sur un serveur qui accepte les invitations peut laisser un téléphone de plus utiliser
ce serveur, avec un jeton propre à ce téléphone, si bien qu’aucun jeton n’est tapé ni transmis.

- **Pour inviter :** sous **Pour les utilisateurs avancés** dans **Ajouter un contact**, sous le **Jeton**, appuie sur
  **Inviter sur le serveur**, tape pour qui c’est et appuie sur **Créer l’invitation**. Un code QR s’ouvre : laisse son
  téléphone le scanner avec son appareil photo et ouvrir le lien dans Erevos, ou appuie sur **Partager l’invitation** et
  envoie-la-lui. Elle vaut pour un téléphone pendant 7 jours, et qui la prend en premier l’a, alors ne la montre qu’à
  cette personne.
- **Pour en prendre une :** le lien ouvre **Invitation à un serveur**, avec l’adresse du serveur : appuie sur **Utiliser
  ce serveur** seulement si elle vient de quelqu’un que tu connais. Dans Erevos, **J’ai son code** dans **Ajouter
  un contact** prend aussi une invitation : avec **Scanner son code QR**, **Depuis une photo de son code QR**, ou son
  lien collé dans le champ là. Erevos crée un jeton pour ce téléphone, le garde avec l’adresse du serveur dans cet
  espace seulement et y crée ta file d’attente. Si le téléphone utilise un autre serveur, il demande d’abord, et tes
  contacts apprennent ta nouvelle file d’attente par ton prochain message. Erevos accepte une invitation à un serveur
  wss://, ou à un serveur ws:// sur un réseau domestique seulement (comme \`ws://192.168.1.10:7879\`). Les discussions
  masquées n’acceptent pas d’invitations.
- **Tes invitations :** listées sous le bouton, en attente ou utilisées. **Reprendre** reprend une invitation encore en
  attente, ou coupe aussitôt le téléphone qui l’a prise, lui seul : les téléphones qu’il a invités à son tour gardent le
  leur. Celle que ton téléphone a envoyée tout seul à un contact sans serveur (voir [Sans aucun serveur](#nostr-only)) en
  fait partie : une fois que son téléphone a rejoint le serveur avec elle, la discussion avec ce contact le dit,
  seulement sur ton téléphone, avec **Reprendre** sous cette ligne tant qu’il est là.
- **Le leur reste :** un téléphone que tu as invité garde sa ligne sur le serveur même quand la tienne disparaît, parce
  que le téléphone qui t’a invité l’a reprise, que le compte avec lequel tu t’es connecté ne peut plus utiliser le
  serveur, ou que son opérateur l’a retirée, et de même les téléphones qu’il a invités. Seules tes invitations encore en
  attente ne laissent alors plus entrer personne.
- **Ce que le serveur garde :** pour ce téléphone un nom de lettres et de chiffres au hasard, qui ne dit rien de qui il
  est (le nom que tu as tapé reste sur ton téléphone ; un {=Erevos} d’avant la 6.0.0 donnait ce nom au serveur, en lettres
  latines), le fait que tu l’as invité, et une empreinte de son jeton, pas le jeton. Celui qui fait tourner le serveur
  voit cela, et peut en retirer n’importe quel téléphone. Un téléphone peut avoir 5 invitations en attente à la fois, et
  en créer 10 par jour, et le serveur ne laisse entrer qu’un nombre limité de téléphones par invitation (100, sauf si son
  opérateur en a décidé autrement).
- **Qui peut inviter :** un téléphone qui a son propre jeton, sur un serveur dont l’opérateur a activé les invitations
  (voir [Faire tourner ton propre serveur](#own-relay)). Un téléphone qui a le jeton unique du serveur pour tous l’échange
  d’abord contre un jeton à lui (voir Les façons d’entrer sur le serveur ci-dessus). Avec une place prêtée, il n’y a pas
  d’**Inviter sur le serveur**.

**Pourquoi :** le serveur ne garde qu’une empreinte de chaque jeton, jamais le jeton, si bien que son fichier n’apprend à
personne comment se connecter. Et une invitation nomme un serveur wss://, ou un serveur ws:// à la maison, si bien qu’elle
ne peut jamais faire partir en clair les requêtes de ton téléphone à travers internet.

### Se connecter au serveur

Un serveur peut laisser des téléphones se connecter avec un compte auquel son opérateur fait confiance, comme LPHL, pour
obtenir un jeton à eux, sans rien à taper dans Erevos.

- **Pour te connecter :** tape l’adresse du serveur sous **Serveur**. Quand le serveur le propose, **Se connecter avec
  LPHL** apparaît sous le **Jeton**. Appuie dessus : le navigateur ouvre la page de connexion, où tu tapes ton nom et
  ton mot de passe, qu’Erevos ne voit jamais. La page du serveur montre alors six chiffres. Sur Android, appuie là sur
  **Ouvrir {=Erevos}** et Erevos termine la connexion tout seul ; sinon, tape-les comme décrit ensuite. De retour dans
  Erevos, qui te place directement dans **Code de la page**, tape-les là et appuie sur **Terminer la connexion** : le
  téléphone garde son jeton avec l’adresse du serveur dans cet espace seulement, et y crée ta file d’attente. Ne tape
  le code que dans Erevos sur ton propre téléphone et ne le donne à personne, même si on te le demande : qui le tape
  utilise le serveur en ton nom. Après 5 codes erronés, la connexion est terminée : reconnecte-toi. Erevos n’ouvre
  qu’une page de connexion à l’adresse propre du serveur, en https.
- **Se reconnecter** sur le même téléphone prend la place de sa ligne sur le serveur, quand son jeton est celui qu’il a
  obtenu de ce serveur. Chaque téléphone obtient sa propre ligne, 10 au plus pour un compte.
- **Ce que voient le serveur et LPHL :** le serveur nomme la ligne du téléphone d’après ton nom d’utilisateur
  (\`lphl:nekten\`), et chaque heure il demande à LPHL si le compte peut encore l’utiliser : dès que le compte est fermé
  ou désactivé, ou que LPHL ne peut pas être interrogé pendant 3 jours, la ligne disparaît, et le téléphone ne peut plus
  utiliser le serveur ; les téléphones qu’il a invités gardent le leur. LPHL voit chaque connexion et ces vérifications,
  mais rien de tes espaces, discussions ou contacts. Se connecter depuis un autre espace avec le même compte montre au
  serveur que les deux sont à toi.
- **Les discussions masquées** ne se connectent pas.

**Pourquoi :** la page montre le code et tu le tapes dans Erevos, pas l’inverse, si bien qu’un lien de connexion que
quelqu’un d’autre t’envoie ne lui apporte rien : seul celui qui s’est connecté voit le code, et cinq codes erronés y
mettent fin. Erevos n’ouvre une page de connexion qu’à l’adresse propre du serveur, en https, si bien que rien qui
répond à la place du serveur ne peut t’envoyer vers une page ailleurs. Et un fournisseur qu’on ne peut pas interroger
pendant un moment ne coupe aucun téléphone aussitôt : seuls 3 jours sans bonne réponse le font. Et le bouton **Ouvrir
Erevos** est tout aussi sûr : le lien ne contient que les six chiffres, qui ne revendiquent rien sans le secret que
seul détient le téléphone qui a commencé la connexion, si bien qu’une application qui aurait intercepté le lien
n’obtient rien.

### La clé propre du serveur

Dès qu’Erevos connaît la clé de ton serveur (il la demande au serveur la première fois, ou un lien de contact la donne),
chaque connexion à ce serveur commence par une vérification : le serveur doit prouver qu’il détient cette clé, et le jeton
et tout ce qui suit partent chiffrés pour cette clé, à l’intérieur du chiffrement propre de la connexion (TLS). Sous
**Comment tu te connectes maintenant**, Erevos dit alors que ton serveur a prouvé sa propre clé. À partir de là, cet
espace ne joint jamais ce serveur sans la vérification.

- Un serveur plus ancien que cette app ne prouve rien : il fonctionne comme avant, et **Comment tu te connectes
  maintenant** dit qu’il est plus ancien. Erevos réessaie toutes les heures.
- Un serveur qui ne peut pas prouver la clé qu’Erevos garde pour lui n’obtient rien, et tes messages attendent ;
  **Comment tu te connectes maintenant** le dit en rouge. Seulement si son opérateur t’a dit qu’il a une nouvelle clé,
  appuie sur **Il a une nouvelle clé** : Erevos prend alors la clé que le serveur donne ensuite.

**Pourquoi :** le certificat de la connexion dit seulement que celui qui répond détient un certificat pour le nom du
serveur, ce qu’une entreprise qui délivre des certificats peut aussi donner à quelqu’un d’autre, par erreur ou sous la
contrainte. La clé propre du serveur n’est que sur le serveur lui-même, si bien que personne entre les deux ne peut se faire
passer pour lui, et un certificat renouvelé ne change rien.

**Post-quantique :** avec un serveur aussi récent que cette app, cette vérification prend aussi une nouvelle clé
post-quantique (ML-KEM) à chaque connexion, si bien que même un ordinateur quantique construit plus tard ne peut pas
ouvrir ce qui est passé entre toi et ton serveur, même si quelqu’un a tout gardé. **Comment tu te connectes
maintenant** dit alors **Post-quantique**. Un message à un contact sur un autre serveur, par le tien, est scellé pour
ce serveur de la même façon dès qu’il a donné sa clé post-quantique, qu’il prouve avec sa propre clé. Avec un serveur
plus ancien, tout marche comme avant, et n’est pas encore post-quantique. Non audité.

### Le numéro de sécurité {#safety}

Ouvre la discussion, appuie sur son nom puis sur **Numéro de sécurité**. Les deux téléphones montrent les mêmes 60
chiffres pour vous deux. Compare-les en personne ou lors d’un appel : s’ils correspondent, personne n’est entre vous.
S’ils diffèrent, ne fais pas confiance à cette discussion, et ajoute de nouveau le lien, scanné depuis son propre
téléphone. Dès que ton contact a associé un appareil, il dit aussi quand la liste de ses appareils a changé pour la
dernière fois : tes messages vont aussi à chaque élément de cette liste, donc s’il n’a pas associé ou dissocié
d’appareil à ce moment-là, demande-lui.

Si vous êtes loin l’un de l’autre, appelle le contact depuis la discussion et touche **Vérifier** dans l’appel. Six images s’affichent d’elles-mêmes sur les deux téléphones :
lisez-les à voix haute, dans l’ordre. Si ce sont les mêmes, touchez **Ce sont les mêmes** sur les deux téléphones ; chacun marque
l’autre de son côté et indique que c’était **lors d’un appel**. Sinon, quelqu’un est peut-être entre vous : ne dis rien de privé et réessayez une fois.
Les images sont nouvelles à chaque fois, et personne ne peut les choisir. Dis oui seulement si tu connais la voix, car une voix peut être
imitée. En personne, c’est plus sûr : seul un contact vérifié en personne peut donc t’aider avec Erevos Help. Les deux côtés ont besoin d’un {=Erevos} aussi récent que celui-ci ;
pas sur un appareil associé, ni dans les appels de groupe.

Côte à côte, vous pouvez vérifier avec des codes au lieu de lire les chiffres : sous le numéro, chaque téléphone
montre un code QR. Touchez **Photographier son code** et photographiez le code de son téléphone, puis laissez-le faire
de même avec le vôtre. Quand ça correspond, la ligne indique **Vérifié en personne**. Chaque téléphone marque l’autre
seulement d’après ce qu’il a vu lui-même, et rien n’est envoyé. S’il dit que ça ne correspond pas, quelqu’un est
peut-être entre vous : ne faites pas confiance à cette discussion. **Choisir une photo de son code** vérifie à la
place une photo de son code que vous avez déjà. La marque **Vérifié en personne**, avec le jour, reste jusqu’à ce que
vous touchiez **Retirer la marque**. Elle reste sur ce téléphone, suit la discussion quand elle entre dans les
discussions masquées ou en sort, et n’est pas transmise à vos appareils associés. Un code d’un {=Erevos} plus récent le
dit : mettez Erevos à jour, puis refaites la photo. Le code vérifie aussi les clés de signature post-quantiques
(ML-DSA) des deux comptes, chacune là où les deux téléphones l’ont, si bien qu’une clé glissée par quelqu’un entre les
deux ne correspond pas non plus ; le numéro à 60 chiffres reste le même. Un {=Erevos} d’avant cette vérification lit
le nouveau code comme venant d’un {=Erevos} plus récent : mettez-le à jour là-bas. Si les deux clés ont été comparées, la note sous
la discussion se termine par « et aussi avec les clés post-quantiques ».

Sur Android ou Sailfish OS avec NFC, tu peux toucher au lieu de photographier : sous le numéro, appuie sur **Toucher les téléphones** sur les deux téléphones et tiens-les dos à dos. Chaque téléphone vérifie le code de l’autre avec les clés qu’il détient, comme avec une photo, et affiche **Vérifié en personne** quand il correspond ; sinon il le dit, et quelqu’un est peut-être entre vous. **Ou scannez un code QR** revient aux codes.

**Pourquoi :** le code ne contient qu’un hash de vos deux clés, dans un ordre qui distingue les deux téléphones : une
photo de votre propre écran ne vérifie donc rien, et une photo du code ne dit pas qui vous êtes à quelqu’un qui n’a
pas déjà les deux clés.

**L’étiquette sous le nom :** en haut de chaque discussion, une étiquette dit, en mots et en couleur, comment elle
est protégée. **Chiffré · Vérifié** (vert) : chiffré de bout en bout, et tu as vérifié en personne que c’est bien la
personne. **Chiffré · Non vérifié** (orange) : chiffré de bout en bout, mais le nom seul ne prouve rien tant que tu n’as
pas vérifié. **Chiffré de bout en bout** (vert) : une discussion sur un appareil lié, sans vérification à
montrer ; un groupe le dit sous son nom. **PQ** à côté de l’étiquette veut dire que les messages de la discussion sont aussi
post-quantiques maintenant, et un groupe dit **· PQ** sous son nom ; touchée, l’étiquette dit l’un ou l’autre, et pourquoi pas encore. {+**Chiffré · Clés non comparées** (orange) : une discussion XMPP ou Matrix
dont les clés des appareils ont été prises comme le serveur les a données. **Seulement jusqu’au serveur** (gris) : une discussion Matrix ou XMPP sans chiffrement de bout en bout, que
le serveur peut lire. }{~**Non chiffré** (rouge) : les SMS, que l’opérateur peut lire. }Touche l’étiquette pour voir ce
qui est caché à qui ; quand elle dit Non vérifié, **Vérifier le contact** ouvre le numéro de sécurité. Maintiens un
message appuyé pour voir où il en est : **Attend sur ce téléphone**, **Sur le serveur, chiffré**, **Arrivé sur son
téléphone** ou **Lu**. Un message envoyé par radio dit aussi si la radio l’a envoyé et s’il a été entendu.
Avec **Où est le message, en direct** activé (**Apparence** → **Mouvement**), la ligne sous chacun de tes messages le dit
en mots à mesure qu’il avance : **attend ici**, **arrivé au serveur**, **arrivé sur l’appareil**, **lu** ; dans un
groupe, **arrivé sur tous leurs appareils** et **lu par tous**{~ ; un SMS, **envoyé**}.

**Groupes post-quantiques :** un groupe de 30 membres au plus est post-quantique : même un futur ordinateur quantique n’ouvrira pas ce qui y a été écrit. Un groupe public créé maintenant l’est aussi ; un groupe public plus ancien reste classique, comme un groupe créé avec plus de membres, ce qu’Erevos dit avant de le créer. Un groupe plus ancien devient post-quantique dès que l’app de chaque membre le peut, et le dit dans la discussion ; d’ici là, et tant qu’il a plus de 30 membres, il reste tel quel. Quelqu’un dont l’app est plus ancienne ne peut rejoindre un groupe post-quantique qu’après l’avoir mise à jour. Un groupe post-quantique, créé ainsi ou devenu tel, a 30 membres au plus. Quand d’autres doivent entrer, Erevos demande à qui l’administre : il reste post-quantique, ou il grandit jusqu’à 100 membres et ne l’est plus, dès que le téléphone de chaque membre a répondu. Ce qui a été écrit avant reste protégé. Un groupe qui reste classique le dit une fois dans sa discussion ; touche son nom pour voir pourquoi.

**Signatures post-quantiques :** dès que l'app d'un contact a donné à la vôtre sa clé post-quantique, dans votre discussion, la vôtre la garde pour toujours et n'accepte une nouvelle conversation de sa part, ou d'un de ses appareils liés, que signée par elle. Ainsi, même un ordinateur quantique construit plus tard ne peut pas commencer une discussion en son nom. Le numéro de sécurité ne change pas. Quelqu'un que vous rencontrez seulement après qu'un tel ordinateur existe n'est pas couvert.

**Un nouvel appareil :** quand un contact lie un appareil à son compte, ou en délie un, sa discussion le dit : l’étiquette passe à l’ambre, **Chiffré · Nouvel appareil**, et une ligne au-dessus des messages dit quand, avec **Vérifier à nouveau** et **C’était bien la personne**. Avant le prochain message, la prochaine photo, le prochain message vocal ou appel, on vous demande une fois **Êtes-vous sûr ?** : **Vérifier d’abord** ouvre le numéro de sécurité, **Envoyer quand même** envoie et ne demande plus jusqu’à ce que ses appareils changent de nouveau. La liste d’appareils de chaque compte est complétée pour ne pas dire combien il y en a, mais elle montre qu’un a changé, lié ou délié ; vos contacts voient la même chose des vôtres. Seul son propre compte peut lier un appareil, jamais le serveur : cela compte si quelqu’un d’autre a eu son téléphone.

### Présenter deux contacts

Dans les détails de la discussion d’un contact, **Présenter à un contact** vous laisse choisir un autre de vos contacts
et **Demander aux deux**. Chacun est sollicité dans votre discussion avec lui, par un message qui nomme l’autre comme
vous l’avez nommé ; les deux doivent avoir un nom. Chacun répond **Dire oui** ou **Dire non** dans cette discussion. Ils
ne deviennent contacts que si les deux disent oui : celui depuis la discussion duquel vous avez fait la présentation
écrit en premier, et le téléphone de l’autre l’accepte aussitôt, nommé comme vous l’avez nommé. Si l’un dit non, rien ne
se passe, et l’autre n’en est pas informé. Une présentation attend une semaine.

**Pourquoi :** tout passe dans le chiffrement de vos discussions avec chacun, si bien qu’aucun serveur ne voit qui est
présenté à qui. Vous ne transmettez que le lien de contact que le second a choisi de donner, après avoir dit oui. Comme
celui qui présente pourrait faire passer quelqu’un d’autre, comparez le numéro de sécurité avec le nouveau contact comme
avec tout autre.

### Envoyé, arrivé et lu

Au-dessus du premier message de chaque jour, dans chaque discussion, groupes et Discussion avec moi-même compris, le
jour se voit nettement : **Aujourd’hui**, **Hier**, le jour de la semaine dans la dernière semaine, et avant le jour
avec sa date, comme **Mardi 10 novembre**.

Sous chacun de tes messages à un contact, **✓** dit que le serveur ou un téléphone à proximité l’a pris, **✓✓** qu’il est
arrivé sur son téléphone, et **✓✓✓** qu’il l’a lu. Son téléphone le dit au tien, à l’intérieur du chiffrement, la
prochaine fois que chacun regarde le serveur, ou aussitôt quand vous êtes proches. Un message compte comme lu dès que sa
discussion s’affiche à l’écran. **Tout marquer comme lu** dans le menu ⋮ compte de même : leurs téléphones en sont
informés au prochain coup d’œil au serveur.

Dans un groupe qui n’est pas public, tes messages ont les mêmes marques, pour tous les autres membres à la fois :
**✓** une fois envoyé, **✓✓** quand le message est arrivé sur le téléphone de chaque membre qui était dans le groupe
quand tu l’as envoyé, et **✓✓✓** quand tous l’ont lu. Le téléphone de chaque membre le dit au tien, dans un message de
groupe discret destiné à toi seul, chiffré de bout en bout comme le reste du groupe : que le message est arrivé,
quelques secondes après (avec les autres arrivés entre-temps, en un seul), et qu’il a été lu, dès que le groupe
s’affiche à l’écran. Maintiens un de tes messages et choisis **Qui l’a lu** pour voir qui l’a lu et quand, sur le
téléphone de qui il est arrivé et quand, et qui n’a encore fait ni l’un ni l’autre, sous **Pas encore**. Un membre
dont l’{=Erevos} est plus ancien que ces marques ne dit rien, donc il reste sous **Pas encore** et le message reste à
**✓**. Les groupes publics n’ont pas de marques. Un ordinateur associé à ce téléphone montre les mêmes marques.

- **Envoi… :** au moment où tu appuies sur Envoyer, le téléphone vibre brièvement, le champ se vide et le message
  s’affiche, marqué **Envoi…** jusqu’à ce que le serveur ou son téléphone le prenne. S’il ne peut ni partir ni attendre,
  ses mots retournent dans le champ. Quitter la discussion pendant qu’il affiche **Envoi…** ne le perd pas : il part,
  ou attend, marqué **En attente**.
- **En attente :** un message que rien n’a pu prendre, parce que le serveur est injoignable et que son téléphone n’est
  pas proche, reste dans la discussion marqué **En attente**, et part tout seul, dans l’ordre, dès que le serveur ou son
  téléphone à proximité peut le prendre, tant qu’un espace est ouvert ; il affiche alors **✓**. Un texte attend
  aussitôt. Un message vocal, une photo ou un fichier demande d’abord : **Laisser en attente** ou **Supprimer**. Une photo ou un fichier demande la même chose si la connexion se perd pendant l’envoi. Un
  message en attente n’est supprimé que sur ce téléphone. Dans les discussions masquées, il attend aussi, mais ne passe
  que par leur serveur, jamais vers le téléphone à proximité ni par LoRa : tant qu’elles sont ouvertes, ou, avec
  **Recevoir une fois fermées** activé, tant que l’espace est ouvert. Quand la file d’attente du contact sur le serveur
  est pleine, un texte, un message vocal, une photo ou un fichier va tout de même à ses appareils associés, s’il en a,
  s’affiche comme envoyé, et est retenté pour son téléphone tant que les discussions masquées restent ouvertes : si
  elles sont fermées avant qu’il soit parti, son téléphone ne le reçoit jamais.
- **Pourquoi il attend :** sous un message marqué **En attente**, une ligne dit quand il a été essayé pour la dernière
  fois et ce qui l’a arrêté, comme **Dernier essai 14:27 : le serveur n’a pas répondu à temps**, et, pour une photo ou
  un fichier en morceaux, combien étaient partis. **Pas encore essayé depuis l’ouverture d’Erevos** dit qu’il n’y a
  pas encore eu moyen de l’essayer, et **Un message plus ancien à cette personne part d’abord**, qu’il attend son
  tour. Dès qu’un autre message à cette personne part, ce qui attend pour elle part juste après. La raison n’est gardée que tant qu’Erevos tourne, n’est jamais écrite sur le téléphone et ne nomme aucun
  serveur.
- **Envoyer plus tard :** maintiens la flèche d’envoi et choisis **Plus tard…**, ou appuie sur **+** puis sur **Envoyer
  plus tard**. Choisis une heure d’un appui (**Dans 1 heure**, **Ce soir 20:00**, **Demain 09:00**) ou le jour, l’heure
  et les minutes, jusqu’à un an à l’avance, puis **Envoyer plus tard**. Le message reste dans la discussion marqué
  **Programmé** avec son heure. Il part chiffré vers le serveur, qui le garde et l’envoie à cette heure, même si ce
  téléphone est alors éteint ou verrouillé, et son téléphone l’affiche à partir de cette heure, pas avant. Sans serveur
  joignable maintenant, il attend sur ce téléphone et part vers le serveur dès qu’on peut en joindre un. Sans rien de
  tapé, l’heure que tu choisis vaut pour le prochain message, texte compris, et la barre le dit jusqu’à son départ ; de même si tu touches le champ pendant que tu choisis. Pendant
  que tu choisis, la flèche d’envoi envoie à l’heure affichée, jamais aussitôt. Une photo ou un
  fichier part aussitôt vers ton serveur et y reste jusqu’à ce que la personne le prenne, 14 jours après son heure au
  plus. Les discussions masquées l’ont aussi, de la même façon, par leur serveur. Jusqu’à son heure, supprime-le pour le
  reprendre au serveur, et il ne part jamais. Si sa file d’attente sur le serveur change d’ici là, Erevos le retient de
  nouveau pour la nouvelle la prochaine fois qu’il joint le serveur. Avec un jeton propre à ce téléphone, il ne part que
  si le téléphone a encore sa ligne sur ce serveur à ce moment-là. Un message sans son reste sans son. Un serveur d’avant
  cela ne garde rien pour plus tard : le message attend alors sur ce téléphone et part à son heure tant qu’Erevos
  tourne, en arrière-plan aussi tant que **En arrière-plan** est sur **Recevoir et sonner** (ci-dessous), ou à la
  prochaine ouverture d’Erevos.
- **Message de sécurité :** écris-le, appuie sur **+** puis sur **Message de sécurité**, et choisis combien de temps :
  6 ou 12 heures, 1, 2 ou 3 jours, ou une semaine. Il part aussitôt vers le serveur, comme un message envoyé pour plus
  tard, et le serveur l’envoie tout seul à cette heure. Chaque fois que tu ouvres Erevos, après son mot de passe, il est
  repoussé d’autant, donc il ne part que si tu n’ouvres pas Erevos à temps : si le téléphone est perdu, pris, cassé ou
  coupé d’internet, ou s’il t’est arrivé quelque chose. Erevos qui tourne en arrière-plan ne le repousse pas, ni son
  écran de mot de passe, ni une fenêtre laissée ouverte que personne n’a touchée ni dans laquelle personne n’a écrit
  depuis 10 minutes. Dans les discussions masquées, il est repoussé tant que leur place reçoit, ou quand tu l’ouvres.
  Dans la discussion, il est marqué **Message de sécurité** avec l’heure à laquelle il partirait ; supprime-le pour
  l’arrêter. Écris-le de façon qu’il dise ce qu’il est : chez ton contact, il arrive comme un message ordinaire. Si le
  serveur est injoignable quand tu ouvres Erevos, il garde son heure. Il est chiffré une seule fois et repart vers le
  serveur tel quel à chaque fois qu’il est repoussé, donc il ne coûte rien à ta discussion.
  **Pourquoi :** un message gardé par le serveur n’a besoin de rien de ce téléphone pour partir, donc personne qui
  prend le téléphone ne peut l’arrêter, sauf en ouvrant Erevos avec son mot de passe.
- **Envoyer sans son :** maintiens la flèche d’envoi et choisis **Sans son** : son téléphone affiche la notification
  sans son ni vibration. Un Erevos d’avant cela ne le sait pas et sonne comme d’habitude, tout comme Erevos en app web,
  dont la notification vient du navigateur. De même pour la notification d’un emplacement de discussions masquées fermé,
  avec **Prévenir quand un message arrive** activé, et d’un espace fermé avec **Aussi quand un autre espace est
  ouvert** : celles-ci demandent seulement au serveur combien sont arrivés, et il ne peut pas distinguer un message sans
  son d’un autre, car seul le message chiffré le dit.
- **Liens :** une adresse web dans un message est soulignée, même une adresse nue comme t.me/name ou example.org/page,
  comme Telegram et Signal les montrent ; une adresse e-mail ou le nom d’un fichier (photo.jpg) ne l’est pas. Appuie
  dessus et Erevos la montre en entier, pour l’ouvrir dans le navigateur seulement si c’est là que tu veux aller. Rien
  n’est chargé avant cela.
- **Partager depuis une autre app** (Android) : dans **Partager** d’une autre app, comme celui du navigateur pour une
  page, choisis **Erevos**. Dès qu’un espace est ouvert, **Envoyer à** liste les discussions{~, groupes et conversations
  SMS| et groupes} que l’écran d’accueil a montrés en dernier, puis toutes les autres discussions et tous les autres groupes{+, et les
  discussions de tes comptes Matrix, XMPP et Nostr}, avec une recherche ; jamais les discussions masquées. Les mots et
  les liens s’ouvrent dans le champ de message de celui que tu choisis, à relire et envoyer là ; une photo ou un
  fichier part dès que cette discussion ou ce groupe s’ouvre, une photo à la qualité que tu as choisie pour les photos{~,
  et jamais en SMS}. Un fichier peut faire 200 Mo au plus{+ dans une discussion Erevos, 50 Mo sur Matrix et XMPP et 20 Mo
  sur Nostr}. Il est chiffré dès son arrivée, avec une clé seulement dans la mémoire d’Erevos, et attend ainsi sur le
  téléphone, aussi pendant que tu donnes le mot de passe si Erevos se verrouille d’abord ; il disparaît une fois
  envoyé, ou quand tu quittes **Envoyer à**.
- **Ton contact voit quand tu lis :** ton téléphone le dit au sien, comme le sien le dit au tien, sauf si cette
  discussion apparaît hors ligne (ci-dessous).
- **Quand les messages arrivent :** Erevos regarde le serveur toutes les quelques secondes tant qu’il est ouvert et
  déverrouillé, sur n’importe quel écran, et l’écran d’accueil remonte la discussion en haut tout seul. Sur Android,
  chaque nouveau message sonne, avec une notification qui dit seulement combien sont arrivés, même quand Erevos est
  affiché ; dans la discussion ou le groupe ouvert à l’écran, seul le son joue, et ouvrir une discussion retire du
  compte ce qui y est arrivé. La saisie, et le fait qu’un message est arrivé ou a été lu, n’en déclenchent aucune. Sur
  Android, cela continue aussi en arrière-plan, tant que **En arrière-plan** est sur **Recevoir et sonner**
  (ci-dessous) : là, il attend au serveur que quelque chose arrive, une minute à la fois, au lieu de demander toutes les
  quelques secondes, et ne demande rien de plus quand rien n’est arrivé, si bien que la batterie tient, et une
  notification dit seulement combien de messages sont arrivés. Fermé, verrouillé, ou longtemps en arrière-plan
  autrement, il ne le fait pas : les messages attendent sur le serveur, jusqu’à 14 jours, et arrivent dès qu’Erevos
  s’ouvre de nouveau. Une question au serveur sans réponse à temps (une attente là-bas, sa minute plus une demi-minute ;
  toute autre chose, 45 secondes ; une partie de fichier, 2 minutes) compte comme échouée et est reposée, si bien qu’une
  connexion morte en route, comme quand le réseau du téléphone s’endort ou change, ne retient rien.

### En ligne, vu pour la dernière fois, et apparaître hors ligne

Tant que la discussion d’un contact est ouverte sur ton écran, Erevos demande de temps en temps à son téléphone s’il est
ouvert, et dit que le tien l’est. Si le sien l’est, la discussion indique **En ligne** sous son nom avec un point vert,
et l’écran d’accueil montre le point sur son image. Écrire à quelqu’un te montre aussi en ligne pour cette personne
pendant deux minutes. Tout cela passe à l’intérieur du chiffrement, seulement entre toi et ce contact : le serveur voit
un message de temps en temps, comme pour n’importe quelle discussion.

Quand un contact n’est pas en ligne, sa discussion indique quand il a eu {=Erevos} ouvert pour la dernière fois, à la
minute près : **vu pour la dernière fois aujourd’hui à 14:32**. Ton téléphone dit la tienne à tes contacts de la même
façon, à l’intérieur de ce qui leur part de toute façon (un message, ou l’arrivée d’un message), et une fois quand
l’un d’eux ouvre ta discussion alors qu’Erevos est fermé sur ton téléphone, seulement s’il a été ouvert depuis la
dernière fois qu’on le lui a dit. C’est désactivé dans un nouvel espace jusqu’à ce que tu l’actives, dans **Réglages**
→ **Confidentialité et sécurité** → **Vu pour la dernière fois**, ou dans les détails d’une discussion quelconque ; un
espace créé avant la 7.0.1 le garde comme il était, activé sauf si tu l’avais désactivé. C’est réciproque : désactivé,
personne ne voit la tienne, et tu ne vois celle de personne ; ceux qui la voyaient la perdent avec ton message
suivant. C’est réglé pour tout l’espace et ses appareils associés, chaque espace séparément. Chaque lieu de
discussions masquées a son propre interrupteur, dans les détails d’une discussion de là-bas, et sa propre heure : tant
qu’elles sont ouvertes, elles seules comptent comme ouvertes, pas l’espace.
Ces heures sont exactes : quand tu passes de ton espace à ses discussions masquées, ou d’un espace à un autre, celui que tu quittes montre la minute même où l’autre s’est ouvert, et un contact que tu as dans les deux peut ainsi savoir que les deux sont toi. Si cela compte pour toi, désactive **Vu pour la dernière fois** dans l’un des deux.

Avec **Dire quand j’ouvre et ferme Erevos** activé (sous **Vu pour la dernière fois**, activé sauf si tu l’éteins), ouvrir Erevos le dit
aussitôt à tes contacts, sans attendre un message : seulement ceux avec qui tu as parlé ces 30 derniers jours et qui
montrent aussi leur propre heure, chacun après une attente aléatoire d’au plus une minute, au plus toutes les 15
minutes, jamais une discussion qui apparaît hors ligne ni une demande de message. Quand Erevos se ferme, ou ses
discussions cachées, ceux qui ont été prévenus pendant qu’il était ouvert, et ceux dont l’attente n’était pas finie, apprennent aussitôt quand il s’est fermé, donc
leur **Vu pour la dernière fois** est cette heure-là. Le serveur voit alors quelque chose partir vers eux quand tu ouvres et
fermes Erevos, il peut donc savoir quand tu le fais : éteins-le, et ton heure ne part qu’avec
ce qui leur part de toute façon.

Quand des messages à toi attendent sur le serveur depuis dix minutes sans ✓✓, la discussion le dit au-dessus de l’endroit où tu écris : **Son téléphone ne semble pas encore les avoir pris**, avec le moment de son dernier signe ; ✕ retire la ligne jusqu’à ce qu’un message plus récent de toi attende. Touche la ligne pour voir ce que sait ton téléphone : depuis quand le serveur les garde, quand son téléphone a dit pour la dernière fois qu’un message était arrivé ou a eu {=Erevos} ouvert, et les raisons habituelles : le téléphone est éteint ou sans internet, Android a arrêté {=Erevos} en arrière-plan, ou ce contact apparaît hors ligne, et alors son téléphone prend les messages sans le dire. Les détails de la discussion le disent aussi, sous **Son téléphone** : **Reçoit en arrière-plan** dit **Oui** dès qu’un de tes messages a reçu son ✓✓ alors que son {=Erevos} était fermé, et **Non · dernier signe…** tant que les tiens attendent. Ton téléphone le déduit tout seul, à partir des ✓✓ qui arrivent de toute façon : rien de nouveau ne part vers ton contact ni vers le serveur. Avec **Vu pour la dernière fois** désactivé chez l’un de vous deux, la ligne dit seulement que tes messages attendent, sans aucune heure de son téléphone, et les détails disent que cela ne s’affiche pas. Une discussion qui apparaît hors ligne ne montre rien de tout cela. Seul le téléphone le sait : un appareil associé n’en montre rien.

Sous **Son téléphone** se trouve aussi le **Code de vérification de remise** de la discussion, 8 lettres et chiffres ; touche-le pour le copier. Si tes messages atteignent le serveur mais arrivent en retard, donne-le à la personne qui gère le serveur : son panneau montre alors seulement ce que le serveur sait maintenant de la file de cette seule discussion, combien de messages attendent et depuis quand, quand le téléphone de ton contact a demandé pour la dernière fois et s’il y attend maintenant, et s’il a les notifications quand l’app est fermée. Il ne montre jamais ce que tu as écrit, et ne peut rien lire ni envoyer. Mais la personne qui gère le serveur sait que le code vient de toi, et voit quand le téléphone de ton contact a demandé pour la dernière fois, même s’il cache quand il était en ligne : ne le donne que si c’est nécessaire. Une nouvelle file de ton contact donne un nouveau code.

Pendant que tu écris à un contact qui apparaît en ligne, sa discussion montre **écrit…** sous ton nom pendant quelques
secondes, et la tienne sous le sien quand il écrit. C’est dit toutes les quelques secondes au plus, seulement tant qu’il
apparaît en ligne, jamais à une demande de message. Dans les groupes aussi : le groupe montre **Anna écrit…** sous son
nom, dit à ses membres de la même façon, mais pas dans les groupes publics ni dans un groupe de plus de 30 autres.

En **SPEED**, tant que la discussion d’un contact (ou un groupe où il est) est ouverte et qu’il apparaît en ligne, un
petit lien à part va directement entre les deux téléphones, comme un appel, et **écrit…** passe par lui : le serveur ne
voit donc jamais quand tu écris ; chaque téléphone voit l’adresse internet de l’autre, comme pendant un appel. Tant qu’il
n’est pas ouvert, et en ANONYMOUS et INVISIBLE, cela passe comme avant chiffré de bout en bout par le serveur.
**Dire quand j’écris**, sous **Vu pour la dernière fois** dans les détails d’une discussion, n’arrête que le mot
**écrit…**, pour toutes les discussions et tous les groupes de l’espace. Sur Android, le lien s’ouvre quand même, pour
[tes messages](#direct) : le téléphone de ton contact voit donc toujours ton adresse internet. Aucun lien ne s’ouvre avec
**Vu pour la dernière fois** désactivé, dans une discussion **Par Tor** ou avec **Apparaître hors ligne**, ni en
ANONYMOUS ou INVISIBLE. Les discussions masquées, et leurs groupes, le disent comme celles-ci,
directement aussi en **SPEED**, quoi que dise l’interrupteur.

**Pourquoi :** être en ligne n’est dit qu’entre toi et un contact dont la discussion est ouverte, à l’intérieur du
chiffrement, si bien que le serveur ne voit pas plus qu’un message de temps en temps entre deux personnes qui se
parlent. L’heure à laquelle tu as été vu pour la dernière fois voyage dans ces mêmes messages, chiffrée de bout en
bout : le serveur ne l’apprend jamais. Elle dit en revanche à tes contacts quand tu dors ou travailles, et on peut
supposer que deux contacts vus à la même minute se parlent : désactive-la si cela compte pour toi. Quelqu’un qui n’a
que ton lien, et qui écrit en tant que demande de message, n’apprend rien en retour tant que tu n’acceptes pas : ni
que tu as lu, ni que tu es en ligne ou que tu écris, ni quand tu as été vu pour la dernière fois. Tant que tu n’acceptes
pas, seuls ses mots s’affichent : ses photos et fichiers attendent sans être téléchargés, et ses liens n’ont pas d’aperçu. Si ses premiers messages demandent un code, un PIN, un mot de passe ou de l’argent,
promettent de l’argent facile, ou si son nom ressemble à celui d’un de tes contacts, **Attention** le dit au-dessus.
Erevos le cherche sur ton téléphone seulement, et ne bloque rien.

Pour le cacher à un contact, ouvre sa discussion, appuie sur son nom puis sur **Apparaître hors ligne**. Quand c’est
activé :

- **Il ne te voit pas en ligne**, ni que tu écris, et ton téléphone ne lui envoie rien pendant que tu lis.
- **Ses messages restent à ✓** sur son téléphone, pas ✓✓ ni ✓✓✓, pendant que tu les lis.
- **Quand tu lui écris**, tu apparais en ligne pendant deux minutes, et chacun de ses messages que tu as lus passe
  aussitôt à ✓✓✓.
- **Tu ne le vois pas en ligne non plus**, puisque ton téléphone ne demande pas, ni quand il a été vu pour la dernière
  fois ; et il ne reçoit aucune heure de toi.

C’est réglé pour chaque discussion, sur ce téléphone seulement. Désactive-le de nouveau et il voit ce que tu as lu à ton
prochain passage sur le serveur.

### Noms et suppression

Ouvre une discussion, appuie sur son nom puis sur **Renommer** pour lui donner un nom. Le nom reste sur ce téléphone,
scellé avec la discussion : l’autre téléphone ne le voit pas. Un nom vide ramène le début de sa clé, sauf si l’un de tes
contacts lui est associé : la discussion reprend alors son nom la prochaine fois que sa fiche s’ouvre, tant que
l’association reste (voir [Contacts](#contacts)).

**Mon nom :** dans Réglages → Confidentialité et sécurité → **Mon nom**, vous choisissez le nom que vos contacts voient à la place d’un code. Il est dit chiffré, seulement aux contacts que vous avez acceptés, et vos groupes privés l’apprennent aussi : là, ceux qui ne sont pas vos contacts apparaissent comme « Nom · 1a2b », avec le début de leur clé. Si vous avez donné à un contact un nom bien à vous (**Renommer**), vous continuez à voir le vôtre ; celui qu’il a choisi figure dans ses **Détails** sous « Se fait appeler » et en indice dans le champ de renommage. Chaque espace a son propre nom, et chaque lieu de discussions masquées aussi (dans ses réglages, près de **Recevoir une fois fermées**) : un lieu masqué ne prend jamais le nom de l’espace et commence vide, et le même nom dans deux d’entre eux indique à qui voit les deux qu’ils sont à vous. Un nom compte 40 caractères au plus.

Appuie sur son nom puis sur **Image** pour lui donner une image de ton choix, un signe sur une couleur, au lieu de celle
dessinée à partir de sa clé. Ou appuie sur **Photo** (ou **Prendre une photo**) pour une photo : recadrée en carré,
réduite et redessinée, si bien que rien de ce qu’elle disait en plus de son image (un lieu, un téléphone) n’est gardé,
puis scellée dans un fichier à elle. Elle aussi reste sur ce téléphone, et va dans les sauvegardes ; **Image tirée de sa
clé** ramène celle qui est dessinée.

Chaque discussion peut aussi avoir son propre aspect : appuie sur son nom puis sur **Apparence de la discussion** pour
les mêmes choix que dans **Apparence** (style, thème, couleurs, police, fond d’écran, messages et la taille de leur
texte), pour cette discussion seulement. Un groupe a **Apparence de la discussion** là où son nom s’ouvre (dans un
groupe public, sous **⋯**), la Discussion avec moi-même l’a en haut{+, et une discussion sur Matrix, XMPP ou Nostr tout en
bas, à côté de **Notifications**}. Comme le nom, cet aspect reste sur ce téléphone, scellé avec la discussion. **Comme
l’app** lui redonne l’aspect de l’app.

Pour garder une discussion hors d’Erevos, appuie sur son nom puis sur **Exporter la discussion** : ses messages vont
dans un fichier texte, chaque jour sous sa date et chaque message avec son heure et son auteur, enregistré dans le
dossier que tu choisis (sur un ordinateur, là où tu choisis). Le fichier n’est pas chiffré : quiconque l’a, ou toute app
qui lit ce dossier, peut le lire. Les photos, fichiers et messages vocaux sont seulement nommés, et les messages qui
disparaissent sont exclus. Ce qui a été importé dans la discussion depuis une autre messagerie est écrit avec elle,
chaque message disant d’où il vient, et une discussion importée a aussi **Exporter la discussion** sur son propre écran.
Une discussion masquée s’exporte aussi : la question dit d’abord que le fichier, hors d’Erevos, montre que la discussion
existe, et qu’Erevos ne peut ni le cacher ni le supprimer là-bas.

**Pourquoi :** un message qui disparaît est exclu, de même qu’une citation de celui-ci, car son expéditeur voulait qu’il
disparaisse, pas qu’il reste dans un fichier.

Pour supprimer un message, appuie longuement dessus et appuie sur **Supprimer**. Pour supprimer tous les messages d’une
discussion, appuie sur son nom puis sur **Supprimer les messages**. Dans les deux cas, Erevos demande où :

- **Ce téléphone :** seulement ici. L’autre téléphone garde les siens.
- **Les deux téléphones :** son téléphone les supprime aussi, la prochaine fois qu’il regarde le serveur. Son {=Erevos} le
  fait, mais une app modifiée, une capture d’écran ou une copie peut encore les garder.

### Supprimer et bloquer un contact

Appuie sur le nom d’une discussion puis sur **Supprimer le contact** pour l’oublier : sa discussion disparaît de ce
téléphone, et Erevos te donne aussitôt une nouvelle file d’attente sur le serveur. Tes autres contacts en sont informés
discrètement, dans un message vide, et de nouveau 7, 14 et 21 jours plus tard tant qu’ils n’ont pas écrit dans la
nouvelle ; ce qu’ils ont écrit dans l’ancienne entre-temps s’affiche encore pendant 14 jours. Celui que tu as supprimé
n’est pas informé, et rien de ce qu’il y envoie ne s’affiche. Ton lien de contact reste tel quel, si bien qu’il peut
encore demander à reparler avec, en demande de message, comme quiconque l’a.

**Pourquoi :** tous tes contacts écrivent dans ton unique file d’attente, donc celui que tu supprimes sait encore où
elle est ; une fois qu’elle a bougé, il ne peut plus t’y écrire, pas plus que celui qui a envoyé les indésirables
ci-dessous. Ton lien de contact nomme une file à lui, qu’une suppression ne touche pas, si bien que chaque lien et code
QR que tu as donné continue de fonctionner.

**Une file pour chaque contact :** sur un serveur mis à jour pour cela, chaque contact écrit dans sa propre file, que lui
seul connaît, indiquée à l’intérieur de tes messages chiffrés ; la file de ton lien de contact ne sert alors qu’aux
premiers messages. Le serveur ne peut donc pas savoir, d’après la destination des messages, que deux contacts écrivent au
même téléphone, et supprimer ou bloquer quelqu’un ne supprime que sa file : la tienne ne bouge que s’il la connaissait
aussi, comme c’est le cas des contacts d’avant cela, et de quelqu’un venu par ton lien de contact avant son premier
déplacement. Les contacts d’avant reçoivent à leur tour une file à eux, quelques-uns à la fois, discrètement, et un
{=Erevos} d’avant chez eux la prend aussi. Ces files se lisent sans jeton, si bien que le jeton, qui nomme ton téléphone,
ne les relie pas entre elles ; par Tor, huit à la fois, chaque groupe de huit sur ses propres circuits. Elles sont tout
de même créées et supprimées avec le jeton, si bien qu’un serveur qui garde des journaux peut alors les relier. Les
discussions masquées et les ordinateurs associés gardent une file pour tout le monde, pour l’instant. L’app web n’a pas
Tor, donc tant qu’elle est ouverte, elle attend sur les files de tous tes contacts ensemble, depuis une seule adresse ;
avec les notifications quand l’app est fermée activées, ton serveur a aussi une adresse push pour les files de tous tes
contacts (voir [Sur un iPhone](#iphone)).

- **Bloquer le contact**, en dessous, fait de même, et rejette aussi ce qu’il envoie ensuite, une demande aussi.
  **Bloquer**, à côté de **Refuser**, bloque une demande de message : une demande ne connaît que ton lien de contact,
  donc elle ne déplace ta file que tant que le lien nomme encore celle-ci, comme c’est le cas jusqu’à ton premier
  déplacement. Ceux que tu as bloqués sont sous **Contacts bloqués** dans **Ajouter un contact**, avec **Débloquer**.
  Les ajouter de nouveau depuis leur lien te demande d’abord de les débloquer ; d’ici là, rien ne les ajoute, {~ni leur
  réponse à une invitation par SMS ni leur lien de contact|pas même leur lien de contact} dans un groupe. Chaque personne qui écrit depuis ton lien de
  contact peut faire sonner le téléphone, comme tout message : **Refuser** ou **Bloquer** arrête celle-là,
  **Notifications** → **En sourdine** dans sa discussion la fait taire sans la refuser, et **Nouveau lien de contact**
  arrête quiconque a l’ancien lien une fois ses 14 jours passés.
- **Groupes :** quelqu’un dans l’un de tes groupes peut encore t’y écrire. Erevos dit dans combien de groupes vous êtes
  ensemble : quitte-les, ou demande à leur admin de le retirer.
- **Quand le serveur est injoignable**, la file change dès qu’il répond, et d’ici là rien de ce qu’il envoie ne
  s’affiche.
- **Les messages programmés** que tu avais pour lui sont repris au serveur, aussitôt ou dès qu’il répond, si bien qu’ils
  ne partent jamais.
- **Indésirables :** quand ta file se remplit de ce qui n’est pour personne ici, Erevos t’en donne une nouvelle de la
  même façon et le dit, au plus une fois par jour. Quand des indésirables remplissent la file que nomme ton lien de
  contact, tu obtiens plutôt un nouveau lien. Un déluge de demandes de message inventées compte aussi comme indésirable,
  tandis qu’un lot de vraies demandes arrive quand même.
- **Nouveau lien de contact**, sous **Mon lien** dans **Ajouter un contact**, te donne un nouveau lien : les liens et
  codes QR que tu as donnés avant fonctionnent encore 14 jours, puis plus du tout. Tes contacts ne sont pas touchés.
  Si le serveur perdait la file que nomme ton lien, tu obtiendrais un nouveau lien de la même façon, mais ceux que tu
  as donnés avant cesseraient aussitôt de fonctionner.
- **Lien pour un site web**, à côté, dans les discussions de l’espace, te donne un lien à mettre sur une page web, comme
  ta page de contact, avec le nom que tu choisis. Il ouvre une page qui propose {=Erevos} à qui ne l’a pas encore, sur
  Android, un iPhone ou un ordinateur, puis t’ajoute. Quiconque le voit peut t’écrire, donc ce qu’on envoie arrive comme
  demande de message, que tu acceptes, refuses ou bloques. Il ne donne aucune place sur ton serveur et vaut tant que ton
  lien de contact vaut : **Nouveau lien de contact** l’annule aussi.
- Les **Liens avec un nom**, sous **Mon lien**, dans les discussions de l’espace, servent pour une annonce, un club ou un site.
  Touche **Nouveau lien avec un nom** et dis à quoi il sert : toi seul vois ce nom. Chacun a sa propre identité, si bien que deux
  personnes avec deux d’entre eux ne peuvent pas savoir que tu es la même personne, ni quelqu’un qui a l’un d’eux et ton propre
  lien. Ouvre-en un pour le partager, montrer son code QR ou le supprimer. Qui écrit avec lui arrive comme demande de message, qui dit
  par quel lien. {=Erevos} ne lui donne jamais ton nom ni ton numéro, et depuis cette discussion il n’y a ni groupe ni
  présentation avec cette personne. **Supprimer le lien** y met fin aussitôt pour tous ceux qui l’ont : les discussions venues par lui
  restent, et tes autres liens aussi. Si quelqu’un que tu as déjà écrit avec un autre de tes liens, ce n’est pas pris,
  pour ne pas révéler que c’est toi ; le lien te le dit. Ce qui peut encore te trahir : ce que tu écris, l’adresse de ton serveur,
  que chaque lien contient, si peu de gens l’utilisent, et en SPEED un appel ou une discussion ouverte, qui montre à chacun ton
  adresse internet. Qui gère ton serveur peut savoir que les liens viennent d’un même téléphone. Si tu changes de serveur,
  ils ne marchent plus. Deux de ces discussions déplacées au même emplacement masqué partagent sa file, et on peut dès lors voir
  qu’elles sont d’une même personne.
- **Sur un ordinateur associé**, cela passe par le téléphone, qui le supprime ou le bloque aussi et déplace ses files,
  celle de l’ordinateur aussi. Le téléphone garde qui est bloqué et le dit à l’ordinateur : l’y ajouter depuis son lien
  te demande aussi de le débloquer, et **Débloquer** le débloque aussi sur le téléphone.
- **Dans les discussions masquées**, seules les files de cet emplacement bougent, sa file de sonnerie aussitôt, si bien
  que celui que tu as supprimé ne peut plus faire sonner le téléphone. Rien de l’espace ni des autres emplacements ne
  bouge.

Le **Supprimer** de la fiche du contact (voir [Contacts](#contacts)) n’enlève que la fiche, pas la discussion. Une
sauvegarde faite avant une suppression ou un blocage ramène ce contact : supprime-le ou bloque-le de nouveau après
l’avoir restaurée. Une fois restaurée, ta file dit qu’elle est plus récente que toutes celles que tes contacts
connaissent, et chacun en est de nouveau informé, si bien qu’ils écrivent tous là où tu lis.

### Le menu d’un message

Appuie longuement sur un message pour ouvrir son menu : les réactions en haut, puis ce que tu peux en faire.

- **Réactions :** appuie sur l’une, ou sur **+** pour en avoir plus. Elle s’affiche sous le message sur les deux
  téléphones, la tienne en surbrillance ; appuie de nouveau dessus pour la retirer. Chacun de vous a une réaction sur un
  message. Elle part aussitôt, ou pas du tout : quand ni le serveur ni son téléphone à proximité ne peuvent la prendre,
  rien ne change.
- **Répondre :** ton prochain message y répond, et l’affiche cité au-dessus de tes mots, sur les deux téléphones. Appuie
  sur la citation pour aller au message auquel elle répond ; **✕** la retire. Un Erevos d’avant cela affiche la réponse
  sans la citation.
- **Répondre dans le fil :** y répond dans un fil, comme dans un groupe : le fil s’affiche seul, avec **Fil** en haut, et
  ce que tu y envoies y répond. Sous un message qui a des réponses, **n réponses dans le fil** l’ouvre ; Retour
  affiche de nouveau toute la discussion. Un Erevos plus ancien montre chaque réponse avec sa citation.
- **Transférer :** en envoie une copie dans une autre discussion : choisis un contact, ou un groupe. Ses mots, son
  sticker ou son lieu repartent de zéro, un sondage comme un nouveau sondage sans réponses encore, et le son d’un
  message vocal ou les octets d’une photo ou d’un fichier sont envoyés de nouveau, chiffrés avec une nouvelle clé, si
  bien que rien ne relie la copie au message d’origine. La copie indique **Transféré** en dessous, pas d’où ; un Erevos
  d’avant cela l’affiche sans cette mention. Un message qui disparaît n’est pas transféré, et depuis les discussions
  masquées un message ne va que vers les mêmes discussions masquées.
- **Ajouter une étoile :** lui ajoute une étoile, sur ce téléphone seulement, pour le retrouver : **Messages avec
  étoile** dans le menu de l’écran d’accueil les liste depuis toutes tes discussions, et les détails d’une discussion
  listent les siens. Un appui va au message. Les messages avec étoile des discussions masquées ne s’affichent que dans
  les détails de leurs discussions.{~ }{+Les discussions Matrix, XMPP et Nostr, et les }{-{~Les }}{~conversations SMS}{+,}{~ ont aussi
  **Ajouter une étoile**, gardé chiffré sur ce téléphone seulement : les **Messages avec étoile** d’une discussion
  listent les siens, et ceux de l’écran d’accueil les listent avec tous les autres, chacun ouvrant sa discussion au
  message. Dans ces discussions, garder le doigt sur une photo, une vidéo, un message vocal, un fichier ou l’image
  d’un MMS propose aussi **Enregistrer dans la Collection**, et sur un sticker ou une photo reçus, **Ajouter à mes
  stickers** ; le choix de stickers des SMS propose aussi les tiens, à envoyer en MMS.}
- **Épingler :** l’épingle en haut de la discussion, sur les deux téléphones ; chacun de vous peut le **Désépingler**.
  Avec plus d’un message épinglé, le dernier s’affiche ; appuie dessus pour y aller, et le suivant s’affiche.
- **Copier :** met ses mots dans le presse-papiers, pour les coller dans une autre app. Sur Android, la copie est
  marquée privée, si bien que la notification du téléphone à son sujet ne montre pas les mots, mais toute app qui lit le
  presse-papiers peut les lire. Ce que tu as copié dans Erevos est retiré du presse-papiers après une minute, et quand l’espace se verrouille, si c’est encore ce que le presse-papiers contient.
- **Sélectionner :** choisit ce message, et un appui sur d’autres les ajoute ; une barre propose alors **Copier**, qui
  met tous leurs mots dans un seul texte avec l’heure et l’auteur de chacun, **Transférer**, qui les envoie dans une
  discussion, et **Supprimer**, qui demande une fois avant de les supprimer. **Retour** arrête le choix.
- **Modifier :** pour un message à toi, jusqu’à un jour après l’avoir envoyé. Ses mots vont dans le champ sous
  **Modifier le message** : change-les et envoie, ou **✕** pour le laisser tel qu’il était. Les deux téléphones montrent
  les nouveaux mots, avec **Modifié** à côté de l’heure. Seuls les mots se modifient, pas un sticker, un lieu, un
  sondage, un message vocal, une photo ou un fichier, ni des mots que tu as transférés. Un message qui attend encore de
  partir part avec les nouveaux mots, sans marque ; un message programmé pour plus tard ne se modifie pas. La
  modification part aussitôt, ou pas du tout, comme une réaction, et tes appareils associés la montrent aussi. Un Erevos
  d’avant cela garde les anciens mots. **Pourquoi :** un jour suffit pour corriger une erreur, et personne ne peut
  changer ce qu’il a dit il y a des jours. La marque montre que les mots ne sont pas les premiers.
- **Terminer le sondage :** pour un sondage à toi : plus aucun vote ne compte, et les résultats finaux s’affichent. Un
  Erevos d’avant cela le voit encore ouvert, et un vote envoyé à ce moment peut ne compter que sur certains téléphones.
- **Supprimer :** sur ce téléphone, ou sur les deux, comme ci-dessus.

Les réactions, réponses, épingles et modifications voyagent à l’intérieur du chiffrement, comme les messages.

- **Double appui :** deux appuis rapides sur un message envoient ta réaction rapide, un cœur au départ, et deux autres la retirent. Choisis-en
  une autre, ou aucune, dans **Réglages** → **Apparence**.
- **Lire à voix haute :** une voix du téléphone ou de l’ordinateur lit le message. Seule une voix gardée sur l’appareil sert, jamais une qui interroge un serveur ;
  s’il n’y en a pas, Erevos le dit, et sur Android **Ajouter une voix** ouvre l’écran du téléphone où la télécharger.
- **Les longs messages** s’affichent repliés, avec **Voir plus** dessous.

### Comment les mots s’affichent

Les marques tapées autour des mots changent leur aspect, dans les discussions et les groupes, comme dans WhatsApp et
Signal : \`*gras*\`, \`_italique_\`, \`~barré~\`, un mot entre accents graves comme code (trois accents graves autour de
lignes pour un bloc de code) et \`||mots||\`, cachés derrière une barre grise jusqu’à ce que vous touchiez, sur l’écran,
dans la ligne de l’écran d’accueil et dans une citation (là sous la forme ▒▒▒).

- **Seulement autour de mots :** une marque compte quand elle commence un mot et en termine un, donc \`2*3*4\`,
  \`snake_case\` et les adresses web restent tels quels. Le gras, l’italique et le barré restent sur une ligne.
- **Les autres voient les marques :** un Erevos d’avant et d’autres apps montrent les mots avec leurs marques, tels
  que tapés.
- **Photo cachée :** sous **+**, **Photo cachée** envoie une photo qui apparaît floue dans la discussion, dans les
  discussions avec les contacts et dans les groupes, jusqu’à ce qu’on la touche, et elle s’ouvre alors toute seule.
  Dans **Médias, liens et fichiers**, elle apparaît floue aussi. Un Erevos d’avant la montre comme n’importe quelle
  photo.
- **Photo à voir une fois :** sous **+**, **Photo à voir une fois** envoie une photo qui n’apparaît jamais dans la
  discussion, avec un contact ou dans un groupe. **Appareil photo, à voir une fois** en envoie de la même façon une
  que tu prends sur le moment. Qui la reçoit la touche et la voit une fois, seule, sans captures d’écran là où le
  téléphone le permet ; à la fermeture, {=Erevos} la supprime de son téléphone, et la discussion indique **Photo vue une
  fois**. Elle ne peut être ni transférée{~, ni enregistrée, ni mise dans la Collection| ni enregistrée}, et votre propre téléphone la
  supprime dès qu’elle leur est parvenue. Rien n’empêche un appareil photo pointé sur l’écran, et un Erevos plus
  ancien la montre comme une photo cachée.
- **Message vocal à écouter une fois :** sous **+**, **Vocal à écouter une fois** fait que ton prochain message vocal
  ne pourra être écouté qu’une fois, avec un contact ou dans un groupe ; touche-le à nouveau pour les envoyer comme
  d’habitude. Maintiens le micro comme toujours. Dans la discussion, il n’affiche ni durée ni forme d’onde, seulement
  **Message vocal à écouter une fois**. Qui le reçoit le touche et l’écoute une fois ; quand il se termine ou s’arrête,
  ou que la discussion se ferme, {=Erevos} le supprime de son téléphone, et la discussion indique **Message vocal écouté
  une fois**. Il ne peut être ni transféré{~, ni enregistré, ni mis dans la Collection| ni enregistré}, et votre propre
  téléphone le supprime dès qu’il leur est parvenu. Rien n’empêche un autre téléphone tenu près du haut-parleur, et un
  Erevos plus ancien le montre comme un fichier son.
- **Message sur papier :** sous **+**, **Sur papier** fait de tes mots pour un contact un code QR, chiffré de bout en
  bout comme tout message de la discussion, à imprimer, garder en image ou montrer sur un écran, et à porter à la main
  là où il n’y a pas d’internet. Seul son {=Erevos} l’ouvre, à partir d’une photo, dans **Contacts** → **⋯** → **Lire un
  message papier**, et il apparaît dans sa discussion ; qu’il est arrivé, tu l’apprends dès que son téléphone atteint
  un serveur. Qui trouve le papier ne peut pas le lire. Quelques centaines de lettres au plus ; pas
  depuis les discussions cachées, et il se fait sur le téléphone, pas sur un appareil lié.
  Pour une imprimante bon marché ou un papier qui peut se froisser, **En 2 codes** (jusqu’à 4, selon sa longueur) met
  la même chose dans des codes plus petits qui se lisent plus sûrement, dans n’importe quel ordre : sur une photo de
  tous ou l’un après l’autre.
- **Messages sur une clé USB :** sous **+**, **Sur une clé USB** écrit tout ce qui attend pour un contact, photos,
  messages vocaux et fichiers compris, dans un fichier chiffré de bout en bout, dans un dossier que tu choisis à
  chaque fois : une clé USB, une carte mémoire. Donne-le en main propre là où il n’y a pas d’internet. Seul son
  {=Erevos} l’ouvre, dans **Contacts** → **⋯** → **Ouvrir des messages d’un fichier**. Les messages attendent encore
  dans ta discussion et partent d’eux-mêmes dès qu’il y a un chemin, et s’affichent une fois, quel que soit le premier
  arrivé : une clé perdue ne perd rien. S’il n’y a jamais de chemin, un fichier écrit en retour dit lesquels sont
  arrivés, et ceux-là n’attendent plus. Éjecte la clé avant de la retirer : d’un fichier coupé, rien ne s’ouvre. Qui
  le trouve ne peut pas le lire, mais voit qu’il contient des messages chiffrés, combien et de quelle taille. Si ce
  contact ne t’a pas encore répondu, quelqu’un qui a déjà ton code de contact peut aussi savoir qu’il vient de toi.
  Environ 400 messages au plus dans un fichier, et pas depuis les discussions cachées, les groupes ni un appareil lié.

**Pourquoi :** une marque tapée dans les mots voyage avec eux, à l’intérieur du chiffrement, sans rien à côté qui la
distingue.

### Messages éphémères

Ouvre une discussion, appuie sur son nom puis sur **Messages éphémères** pour choisir combien de temps ses nouveaux
messages durent une fois lus : 5 minutes, 1 heure, 1 jour ou 1 semaine. Pour ne faire disparaître que le prochain
message, appuie sur le chronomètre à côté du champ de message (ou sur **Message éphémère** sous **+**, ou sur
**Éphémère** dans le menu de la flèche d’envoi) : **Disparaît 1 heure après lecture** s’affiche au-dessus du champ.
Appuie sur la durée pour en choisir une autre, ou sur **✕** pour le désactiver. Il part avec le prochain message que tu
envoies : des mots, un message vocal, une photo ou un fichier, un sticker, un lieu ou un sondage, maintenant ou plus
tard.{~ Un SMS ne peut pas disparaître : envoyé en SMS, il reste sur les deux téléphones (Erevos le dit d’abord), et le
chronomètre se désactive.} Son délai commence quand l’autre téléphone l’affiche à l’écran, et celui de ta copie quand son
téléphone le dit (**✓✓✓**). Chaque message dit quand il disparaît. L’autre téléphone apprend le réglage de la discussion
la prochaine fois qu’il regarde le serveur, et l’un ou l’autre téléphone peut le changer : le dernier changement
l’emporte. Les messages déjà dans la discussion restent.

- **Jusqu’à ce qu’il soit lu**, un message éphémère reste sur les deux téléphones, scellé comme le reste. Si son {=Erevos}
  ne dit jamais l’avoir lu, ta copie reste.
- **Tant qu’Erevos est fermé :** un message dont l’heure est venue est supprimé à la prochaine ouverture de la
  discussion. D’ici là, il reste sur le téléphone, scellé comme le reste.
- **Pas une garantie :** son {=Erevos} les supprime, mais une app modifiée, une capture d’écran ou une copie peut encore
  les garder.

### Bloquer les captures d’écran

Ouvre une discussion, touche son nom puis **Bloquer les captures d’écran** : sous Android, aucun des deux téléphones ne peut faire de capture ni d’enregistrement d’écran de la discussion tant qu’elle s’affiche, et les applis récentes la montrent vide. L’autre téléphone l’apprend avec ton prochain message, et l’un ou l’autre de vous peut le désactiver : le changement le plus récent l’emporte. La discussion le dit quand l’autre le change.

**Pourquoi :** ce que tu écris reste entre vous deux, sauf si quelqu’un cherche exprès à le copier.

- **Seulement sous Android :** {=Erevos} sur un iPhone, sur un ordinateur, dans un navigateur ou sous Sailfish ne peut pas bloquer les captures d’écran, et la discussion le dit là.
- **Pas une garantie :** une photo de l’écran prise avec un autre appareil, ou une appli modifiée, la garde quand même.
- **Signaler les captures d’écran,** au même endroit, ne bloque rien : quand l’un de vous fait une capture de la discussion, la discussion vous le dit à tous
  les deux. Seul Android 14 ou plus récent peut le dire, et seulement pour une capture faite avec les boutons du téléphone. L’absence de signalement ne promet donc rien.

### Notifications de cette discussion

Sur Android, ouvre une discussion, touche son nom puis **Notifications** ; dans un groupe, touche son nom (dans un
groupe public, **⋯**) puis **Notifications**. **En sourdine** pendant 8 heures, 1 semaine ou **Toujours** : ses messages
ne sonnent pas et n’affichent aucune notification, donc l’icône d’Erevos ne les compte pas non plus ; la liste les
montre toujours, avec une cloche barrée, et ses appels sonnent toujours. **Son des messages**, **Sonnerie des appels
vocaux** et **Sonnerie des appels vidéo** lui donnent un son à elle pour chacun des trois (les appels vidéo sonnent
comme ses appels vocaux tant que tu n’en choisis pas un autre), pris dans la liste de sons d’Android, ou **Sans son**.
Dans les détails d’une discussion, la ligne dit alors **En sourdine jusqu’à** et l’heure, ou **Sons propres**.

**Comment il te prévient :** **Urgent** descend sur l’écran, sonne aussi pendant les heures calmes et demande à passer
Ne pas déranger, là où le téléphone le permet ; **Important** descend sur l’écran et sonne pendant les heures calmes ;
**Normal** suit les réglages de l’app ; **Discret** affiche la notification sans son ; **Seulement dans la liste** est
en sourdine pour toujours. Les **Heures calmes** sont dans **Réglages** → **Notifications** → **En arrière-plan** : dès 22:00,
23:00 ou minuit, un message ne sonne pas, sauf si sa discussion est Urgent ou Important ; les appels sonnent. Android
demande si Erevos peut afficher des notifications dès que tu as un premier contact, ou quand le premier message ou le premier appel arrive, pas à la première
ouverture.
Urgent et Important sonnent avec leur propre son, pas avec un son choisi pour la discussion.

**Dans Erevos :** avec une discussion ouverte, un message dans une autre discussion de l’espace montre en haut un
bandeau pendant quelques secondes, avec qui a écrit, **Nouveau message** (jamais ses mots) et **Répondre**, qui ouvre
cette discussion. Jamais pour les discussions cachées, ni pour une discussion en sourdine.

**Pourquoi :** une discussion en sourdine compte toujours dans la liste, pour que rien de ce qui est arrivé ne se perde :
seul le téléphone cesse de t’y appeler. Ses sons sont gardés sur ce téléphone seulement, avec la discussion dans les
données chiffrées de l’espace, car chaque téléphone a ses propres sons : un appareil associé garde les siens, et l’autre
téléphone n’en sait rien.

- **Dans les discussions masquées** il n’y a pas de niveaux, et le premier son à elle demande d’abord : quiconque est
  près et l’entend peut savoir de quelle discussion il s’agit, même téléphone verrouillé. La notification ne dit
  toujours aucun nom, et Android la garde comme une notification sans son. Le choix est gardé chiffré, dans les
  discussions masquées.{+ Il en va de même pour les discussions des comptes Matrix, XMPP et Nostr propres à un
  emplacement masqué : en sourdine, elles ne disent rien, pas même « New message ».}
- **Un espace fermé, et les discussions masquées fermées sans « Recevoir une fois fermées »,** ne savent pas dans quelle
  discussion un message est arrivé, et le signalent donc comme le disent les réglages de l’app.
- **Seulement sur Android** pour l’instant : l’app web signale chaque discussion comme le disent ses réglages.

**Répondre depuis la notification** (Android) : la notification ne dit jamais qui a écrit. Donne à une discussion un signe que toi seul connais, 🌻 par exemple, et elle
a une seconde notification, silencieuse, avec ce signe et **Répondre** ; Android demande le verrou du téléphone avant d’accepter ta réponse. Jamais pour
les discussions masquées, ni pour une discussion verrouillée par un PIN.

### Messages vocaux

Dans la discussion d’un contact, sans rien de tapé, maintiens le micro au bout de la barre de message pendant que tu
parles, et relâche pour envoyer ; glisse vers la gauche avant de relâcher pour l’abandonner. Un appui de moins d’une
seconde est pris pour une erreur et n’envoie rien. Au bout d’une minute, il s’envoie tout seul. La première fois,
Android demande si Erevos peut utiliser le micro : il n’enregistre que tant que tu le maintiens. Avec TalkBack, appuie
une fois pour commencer et une autre pour envoyer. Appuie sur un message vocal pour l’écouter, et de nouveau pour
l’arrêter. Les messages vocaux ont les mêmes marques que le reste, et suivent le réglage éphémère de la discussion.

**Verrouiller, et écouter d’abord :** pendant que tu tiens le micro, glisse vers le haut jusqu’au cadenas : il continue
d’enregistrer doigt levé. Ensuite, touche la flèche pour envoyer, **Annuler** pour le jeter, ou **Arrêter** pour
l’écouter d’abord : il attend au-dessus de la barre de message avec **Écouter** et **Envoyer**, et ✕ le supprime. Il
n’est gardé qu’en mémoire tant que cette discussion est ouverte, et un nouvel enregistrement prend sa place. Le
talkie-walkie envoie pendant que tu parles, il n’a donc pas d’Arrêter.
Une minute au plus : l’horloge passe au rouge les dix dernières secondes, et à la minute il s’arrête et attend de même,
jamais envoyé seul. Quitter la discussion pendant l’enregistrement le laisse partir, non envoyé.

**Commandes rapides :** tape **/** dans la barre de message vide et une liste s’ouvre : **/position**, **/rappel**,
**/sondage**, **/sortie** et **/éphémère**. Tape quelques lettres pour la réduire, et touche une commande pour ouvrir ce
qu’elle nomme, comme le panneau **+**. La commande elle-même n’envoie rien. Les mots suivent la langue de l’app, et les
mots anglais marchent aussi.

**Changer ma voix :** dans les détails de la discussion avec un contact, **Changer ma voix** envoie tes messages
vocaux de cette discussion **Plus grave** ou **Plus aiguë**, de la même durée. Ton téléphone change le son avant que
le message parte, ta propre voix ne le quitte donc jamais ; si le changement échoue, le message n’est pas envoyé. Seul
ton téléphone connaît ce réglage. Ta voix devient difficile à reconnaître à l’oreille, mais quelqu’un avec
l’enregistrement et du temps pourrait en défaire une partie. Sur Android 10 et plus récent, et dans les navigateurs
qui font eux-mêmes de l’Opus (WebCodecs) ; le talkie-walkie garde ta voix.

**En mots :** maintiens un message vocal, dans le chat d’un contact ou dans un groupe, et choisis **En mots** : ton
téléphone écrit ce qui a été dit, pour le lire ou le copier. La première fois, il télécharge un modèle vocal de 268
Mo, quand tu le dis, depuis le serveur d’Erevos lui-même, qui voit ton adresse comme pour tout téléchargement ;
ensuite tout se fait sur ton téléphone, et ni le son ni ses mots ne le quittent. Il comprend une centaine de langues,
dont le grec, et reconnaît celle qui est parlée. Quand il la confond avec une autre, choisis-la sous **Langue parlée** :
aucun autre téléchargement n’est nécessaire, les mots sont écrits à nouveau, et cela reste ainsi jusqu’à ce que tu
choisisses de nouveau **Automatique**. Il peut se tromper, et les mots ne sont pas gardés. **Supprimer le modèle
vocal**, en dessous, libère la place. Seulement sur Android, et il faut un téléphone avec environ 2 Go de mémoire libre,
car il en prend environ 1,5 Go pendant qu’il écrit ; si cela échoue, l’essai suivant rouvre le modèle. Là où personne ne
parle, dans le silence ou le bruit, il n’écrit rien, plutôt que des mots que personne n’a dits.

**Parler pour écrire :** touche le micro à côté du champ du message, dans une discussion ou un groupe, et choisis **Parler pour écrire** : dès lors, le micro maintenu écoute au lieu d’enregistrer un message vocal, jusqu’à ce que tu choisisses **Message vocal** dans le même menu. Parle ; touche **Terminé**, et tes mots s’écrivent dans le champ, pour les modifier avant de les envoyer.
Il utilise le même modèle vocal que **En mots**, téléchargé une fois quand tu le dis, et tout se fait sur ton
téléphone : ni ta voix ni ses mots ne le quittent, et le son n’est pas gardé. Il écoute jusqu’à deux minutes et peut
se tromper. Seulement sur Android. Ici, **Langue parlée** est un choix à part, pour ce que tu dis. Chaque espace garde ses propres
choix, et ses discussions masquées aussi.

**Traduire :** reste appuyé sur un message, dans le chat d’un contact ou dans un groupe, et choisis **Traduire** : ton
téléphone le traduit dans ta langue, pour le lire ou le copier, entre le grec, l’anglais, l’allemand, l’espagnol, le
français et l’italien. Il devine la langue du message ; touche-en une autre sous **De** ou **Vers** pour changer l’une
ou l’autre. La première fois pour une langue, il télécharge ses modèles de traduction, de 60 à 95 Mo chacun, quand tu
le dis, depuis le propre serveur d’Erevos, qui voit ton adresse comme pour tout téléchargement ; deux langues dont
aucune n’est l’anglais passent par l’anglais, avec un modèle pour chacune. Ensuite tout se fait sur ton téléphone, et
ni le message ni sa traduction ne le quittent. Les modèles sont OPUS-MT, de l’Université d’Helsinki (CC-BY 4.0). Il
peut se tromper, et la traduction n’est pas conservée. **Supprimer les modèles de traduction**, en dessous, libère la
place. Seulement sur Android.

**Pourquoi :** sur Android 10 et plus récent, dans l’appli web et sur un ordinateur, un message vocal est en Opus à 32
kbit/s, environ 240 Ko par minute, comme l’envoient Telegram, Element et Conversations : aussi clair que la parole peut
l’être. Sur Android 9 et plus ancien, et dans Safari avant iOS 18.4 et macOS 15.4, il est en AAC à 64 kbit/s, environ
480 Ko par minute. Plus ne s’entendrait pas dans une voix, mais serait plus lent à envoyer, surtout par Bluetooth. Tout
Erevos lit les deux : Safari avant 18.4 lit l’Opus une fois qu’Erevos l’a reconditionné pour lui, et là où un navigateur
ne peut pas en lire un, Erevos le dit.

- **Par le serveur, ou à proximité,** chiffrés de bout en bout comme les mots, en plusieurs morceaux. Personne entre les
  deux ne peut les entendre, mais d’après les morceaux, le serveur, ou qui écoute à proximité, peut savoir que quelque
  chose de long a été envoyé, et à peu près de quelle durée. À proximité, ils ne vont qu’au téléphone d’un contact qu’on
  sait proche.
- **Sur le téléphone**, chaque son est gardé dans un fichier à lui, scellé avec sa propre clé, que seul l’historique
  scellé de la discussion contient. Quand le message s’en va, supprimé, disparu ou parce qu’il est le plus ancien, son
  fichier s’en va aussi. Le nombre de ces fichiers, et leurs tailles, montrent à peu près combien de messages vocaux le
  téléphone garde, dans tous ses espaces ensemble, pas dans lequel.
- **Pendant la lecture**, le son est descellé dans le cache d’Erevos, et supprimé dès qu’il s’arrête. Si Erevos est
  fermé pendant qu’il enregistre ou joue, ce qui restait s’en va à la prochaine ouverture d’une discussion.

**Continue de jouer :** quitte la discussion pendant qu’un message vocal joue, et il continue, avec une petite barre pour le mettre en pause, changer sa vitesse
ou l’arrêter. Pendant l’enregistrement, le bouton pause arrête un moment et reprend dans le même message. Un enregistrement coupé parce que tu as quitté
la discussion y attend, en mémoire seulement, d’être écouté ou envoyé. Dans les discussions masquées, les deux s’arrêtent avec la discussion.

### Photos et fichiers

Dans la discussion d’un contact, appuie sur **+** à côté du champ de message, qui s’ouvre là où était le clavier, puis
sur **Photo** pour en choisir une parmi les photos du téléphone, **Appareil photo** pour en prendre une, ou **Fichier**
pour tout le reste, jusqu’à 200 Mo. En dessous, **Qualité de la photo** règle comment partent les photos, et Erevos s’en
souvient :

- **Original** (par défaut) : la photo exactement telle qu’elle était, en pleine taille, sans perte de qualité. Seul ce
  qu’elle dit en plus de son image est retiré : où elle a été prise, le téléphone, l’heure, les miniatures. Son nom est
  simplement « photo ».
  Une photo envoyée avec **Fichier** (JPEG, PNG, GIF ou WebP, jusqu’à 64 Mo) part aussi sans cela, sous son propre nom ;
  pour un fichier HEIC ou AVIF, ou plus grand, Erevos demande d’abord, car il ne peut pas les en retirer.
- **90%** et **75% :** une nouvelle photo, plus petite, plus rapide à envoyer, qui ne dit rien d’autre que son image.

Ce que tu envoies apparaît aussitôt dans la discussion, avec la part déjà envoyée. L’envoi continue même si tu quittes la discussion, et montre où il en est quand tu la rouvres, sauf dans les discussions masquées qui se sont fermées.
Leurs photos et fichiers jusqu’à 32 Mo arrivent tout seuls ; appuie sur un plus gros pour le récupérer.
Il continue d’arriver même si tu quittes la discussion, et montre où il en est quand tu la rouvres. Dans les discussions masquées il s’arrête dès qu’elles se ferment, et l’appui suivant reprend de là.
Tant qu’une photo n’est pas là, sa place la montre petite et floue : cette petite image est venue dans le
message chiffré. Une photo cachée et une photo à voir une fois n’en ont pas, ni celle d’un Erevos plus ancien.
Appuie sur une
photo pour la voir sur tout l’écran, avec sa taille : deux doigts ou un double appui zooment, un doigt la déplace tant
qu’elle est zoomée, et un appui cache ou montre ce qu’il y a autour. Appuie sur un fichier pour l’enregistrer. Erevos
tourne avec le téléphone tant que sa **Rotation automatique** est activée, et une photo montrée seule tourne même
quand elle est désactivée. **Enregistrer** en met une copie dans un dossier que tu choisis la première fois, et
**Enregistrer dans un autre dossier** le change. Les photos et fichiers ont les mêmes marques que le reste, et suivent
le réglage éphémère de la discussion.

- **Ouvrir avec une autre app :** un fichier qui n’est pas une photo a aussi **Ouvrir**, sur Android : l’app du
  téléphone pour son type, un lecteur PDF par exemple, le lit dans la mémoire d’Erevos, sans copie laissée sur le
  téléphone, et le lien est lâché à l’ouverture du fichier suivant ou au verrouillage de l’espace. Erevos demande
  d’abord, car cette app est hors d’Erevos et de son chiffrement, et n’ouvre jamais ainsi les pages web, les dessins ni
  les paquets d’app, qui pourraient aller sur internet hors de Tor : enregistre-les plutôt.
- **Comment ils voyagent :** chaque fichier est chiffré sur le téléphone avec sa propre clé, en morceaux tous de même
  taille, et déposé sur ton serveur. Seuls l’emplacement des morceaux et la clé vont au contact, chiffrés de bout en
  bout. Son téléphone prend les morceaux par son propre serveur, si bien que ton serveur ne voit jamais l’adresse de son
  téléphone, vérifie chaque morceau, puis les supprime du serveur. Les morceaux que personne ne prend sont supprimés au
  bout de 14 jours.
- **Ce que le serveur voit :** combien il y a de morceaux et leur taille, donc à peu près la taille du fichier, et quand.
  Pas ce que c’est ni à qui c’est destiné.
- **Un fichier part tel quel,** avec tout ce qu’il dit à l’intérieur : l’auteur d’un document, ou le lieu et le
  téléphone d’une photo si tu l’envoies avec **Fichier**. Envoie les photos avec **Photo**.
- **Sur le téléphone**, chaque fichier est gardé en morceaux, tels qu’ils ont voyagé, scellé avec sa propre clé, que
  seul l’historique scellé de la discussion contient. Quand le message s’en va, ses morceaux s’en vont aussi. Le nombre
  de morceaux montre à peu près combien le téléphone garde, dans tous ses espaces ensemble, pas dans lequel. Une photo
  est affichée depuis la mémoire, jamais écrite descellée. Le sélecteur de photos du téléphone remet une copie dans le
  cache d’Erevos, supprimée une fois lue, et une photo prise ici n’est pas gardée dans les photos du téléphone.
- **Enregistrés**, les photos et fichiers sont hors d’Erevos, non scellés : quiconque a le téléphone peut les ouvrir.
- **Par le serveur seulement :** les fichiers ont besoin de son stockage de fichiers, même quand le contact est proche.
  Un serveur plus ancien que cette version ne peut pas prendre de fichiers : mets-le à jour.
- **Plusieurs photos ensemble :** choisis-en jusqu’à 20, ou partage-les vers Erevos depuis une autre application, et elles s’affichent d’abord sur une feuille : écris quelque chose avec, retires-en
  une, ajoutes-en une autre, et envoie-les en un bloc, avec les mots dessous. Chacune reste un message à part.
- **Changer une photo avant qu’elle parte :** **Cacher** pose un cadre tout noir sur un visage, un nom ou un numéro, et rien
  de ce qui est dessous ne quitte le téléphone. **Trouver les visages**, sur Android, les cherche sur le téléphone même et peut en manquer un tourné ou petit,
  regarde donc toute la photo. Il y a aussi **Rogner** et **Dessiner**.
- **Une vidéo,** sur Android, peut être coupée à une partie ou réduite avant de partir, sur le téléphone seul.
- **Numériser un papier** (Android), sous **+** : photographie une page, place les quatre coins sur son bord si Erevos ne l’a pas trouvé, et
  envoie une ou plusieurs pages en PDF. Tout est fait sur le téléphone.

### Plus sous +

Sous **+**, il y a plus à envoyer que des photos et des fichiers (le smiley au bout du champ de message ouvre aussi les
stickers) :

- **Sticker :** l’un des 576 stickers intégrés à Erevos, en 24 séries de 24 (parmi elles **Lunes**, **Chiens**,
  **Grèce**, **Mots** et **Gourmandises**), dessinés par chaque téléphone lui-même : seul son nom voyage, si bien que
  rien n’est jamais téléchargé. Un Erevos d’avant cela affiche son emoji à la place. Tous sauf les mots et les
  gourmandises bougent un peu pendant quelques secondes quand ils arrivent et quand on appuie dessus, puis se reposent ;
  avec le réglage de réduction des animations du téléphone activé, ils restent immobiles. Les mots s’affichent dans la
  langue de l’app.
- **Petit coup :** envoie l’autocollant de la cloche comme un petit coup, chiffré de bout en bout comme tout message.
  Dessous, la discussion dit **Tu as donné un petit coup à NOM** ou **NOM t’a donné un petit coup**, et son téléphone
  vibre deux fois à l’arrivée pendant qu’{=Erevos} s’affiche, sauf si la discussion est en sourdine. Un au plus toutes les
  10 secondes. Un Erevos d’avant montre la cloche.
- **En image :** dans une discussion d’un autre réseau qui ne prend que des images, un sticker intégré part à la place
  comme son image : 512 sur 512 sur fond transparent, dessinée sur ton téléphone ou ton ordinateur à partir des mêmes
  formes, au repos, ses mots dans la langue de l’app. Rien n’est téléchargé pour la faire.
- **Les miens**, parmi les stickers, contient ceux que tu fais à partir de photos. **Nouveau sticker à partir d’une
  photo** en découpe un carré, le réduit (512 sur 512, environ 100 Ko au plus) et ne garde que son image, rien de
  l’endroit ni de l’appareil avec lequel elle a été prise. Il est gardé scellé dans l’espace, ou dans les discussions
  masquées où il a été fait, et ne s’affiche que là, jusqu’à 100 ; appuie longuement sur l’un d’eux pour le supprimer.
  Comme le reste, il va dans une sauvegarde, scellé, et jamais vers les autres appareils du compte. Il part comme part
  une photo, chiffré de bout en bout par le serveur, marqué comme sticker, si bien qu’il s’affiche seul sans bulle ; un
  {=Erevos} d’avant cela l’affiche comme une photo. Appuie longuement sur un sticker qu’on t’a envoyé et appuie sur
  **Ajouter à mes stickers** pour le garder.
- **Position** (sur Android) : envoie où tu es, une fois, comme un lieu. La première fois, Android demande si Erevos
  peut utiliser la position. Le téléphone cherche par tous ses moyens à la fois : par satellite, quand tu as autorisé la
  position précise, et par sa position réseau, ce qui sur beaucoup de téléphones interroge Google ou le fabricant du
  téléphone. Une feuille s’ouvre tout de suite et dit qu’il cherche ; à l’intérieur, où les satellites se voient mal, cela
  peut prendre jusqu’à une minute. Si rien n’arrive à temps, il propose le lieu que le téléphone a trouvé dans les dix
  dernières minutes, en disant il y a combien de temps, ou il dit pourquoi aucun n’a été trouvé, avec **Réessayer** et
  l’écran du téléphone qui change cela. Erevos ne regarde que quand tu appuies, te montre le lieu avant qu’il parte, et ne
  te suit pas ensuite. Le message ne contient que les coordonnées, chiffrées de bout en bout. **Afficher sur la carte**,
  sur un téléphone, ouvre dessous la carte d’Erevos lui-même, celle gardée sur le téléphone ; si aucune n’a le lieu, il
  le dit, et rien n’est demandé au serveur avant que tu appuies sur **Trouver une carte** : cela récupère toute la liste
  des cartes du serveur, jamais le lieu, et propose la carte qui l’a, avec sa taille, qui arrive avec **Obtenir**. Touche cette carte et elle remplit l’écran : un doigt la déplace, deux qui se rapprochent ou s’écartent la rapprochent ou l’éloignent, comme **+** et **−**, et **Revenir au lieu** remet le lieu au milieu. **Ouvrir la carte** passe le lieu à ton app de cartes, qui peut charger sa carte depuis internet. Un Erevos
  d’avant cela affiche les coordonnées en mots.
- **Carte de contact :** envoie un contact de ceux de ton téléphone sous forme de carte, avec son nom, ses numéros et
  ses adresses e-mail, chiffrés de bout en bout. L’autre personne voit la carte avec **Ajouter aux contacts** ; un
  Erevos d’avant cela l’affiche en mots. Dans les discussions masquées, tu ne choisis que parmi les contacts gardés dans
  le lieu masqué, jamais ceux du téléphone.
- **Sondage :** une question avec deux options ou plus, jusqu’à 12, et, avec **Plusieurs réponses possibles**, plus
  d’une à choisir. Appuie sur une option pour la choisir, de nouveau pour la retirer ; chaque option montre combien
  l’ont choisie, et qui. Les votes voyagent à l’intérieur du chiffrement, comme les réactions. Un Erevos d’avant cela
  affiche la question et ses options en mots, pour répondre en mots.
- [~] **Demande de paiement** (demandée depuis une autre appli, comme Fasouli) : un montant et pour quoi, en carte. Celui
  qui la reçoit touche **Payé** une fois payé, et ton téléphone le sait ; impossible de revenir en arrière. Puis **Noter
  dans Fasouli**, sur Android, la marque encaissée là-bas. Erevos ne déplace pas d’argent et ne connaît aucune banque :
  la carte dit seulement ce qui a été demandé. Seulement avec un contact, jamais en caché. Un Erevos plus ancien montre le
  montant en texte.

**Pourquoi :** un pack de stickers chargé depuis internet dirait à un serveur que ce téléphone a {=Erevos}, donc les
stickers sont intégrés et seuls leurs noms voyagent. Les tiens sont listés dans une seule valeur scellée de même taille
pour chaque espace et emplacement masqué, utilisé ou non, si bien qu’une liste utilisée ressemble à une liste qui ne
l’est pas : elle en contient 100. Un lieu n’est envoyé que depuis Android : sur un ordinateur ou dans l’app web, le
navigateur demanderait à un service extérieur où il est.

### Aperçus des liens

Un lien dans un message est souligné, et ne s’ouvre qu’une fois que tu appuies dessus et le confirmes. Avec **Aperçus
des liens** activé, dans les détails d’une discussion, un lien que tu envoies part avec son aperçu : au moment où tu
l’envoies, ce téléphone charge la page et en prend le titre, une ligne de description et une petite image, et ils
partent dans le message, chiffrés de bout en bout. Le téléphone qui le reçoit ne charge rien : il affiche ce qui est
arrivé. C’est désactivé tant que tu ne l’actives pas, et alors c’est activé pour toutes les discussions de l’espace ;
chaque emplacement de discussions masquées a son propre interrupteur, dans les détails d’une discussion là-bas.

**Pourquoi :** seul le téléphone de l’expéditeur charge la page, si bien que le téléphone qui reçoit un lien ne joint
aucun site choisi par quelqu’un d’autre, et ne montre rien de lui-même à ce site, pas même son adresse.

- **Le site voit l’adresse internet de ce téléphone**, et quand, comme il le verrait depuis un navigateur, mais pas à
  qui le message est destiné. Avec **Par Tor** activé, dans les **Aperçus des liens**, la page et son image sont
  récupérées uniquement par Tor, quel que soit le réglage Tor de l’espace, donc le site ne voit pas l’adresse. C’est
  plus lent, et cela attend pendant le démarrage de Tor ; une page qui te renvoie ailleurs, ou qui n’accepte pas Tor,
  n’a pas d’aperçu. Tant que tout dans l’espace passe par Tor (**Tout** sous Tor), les aperçus ne sont faits qu’avec
  **Par Tor** activé.
- {=Erevos} sur un ordinateur n’en fait aucun, mais affiche quand même ceux qui arrivent.
- **Par LoRa**, qui ne prend que peu, un message part sans son aperçu plutôt que d’attendre, et n’en garde aucun ici.
- Un aperçu est ce que la page dit d’elle-même, vrai ou non. Un Erevos d’avant cela affiche le lien sans aperçu.

### Appels vocaux et vidéo

Dans la discussion d’un contact, appuie sur le combiné vert en haut pour un appel vocal, ou sur la caméra bleue à côté
pour un appel vidéo. La première fois, Android demande si Erevos peut utiliser le micro, et la caméra pour la vidéo. Son
téléphone sonne tant qu’{=Erevos} y est ouvert, sur n’importe quel écran de l’espace : il appuie sur **Répondre** ou
**Refuser**. Pendant l’appel, tu peux couper le micro, passer au haut-parleur, désactiver ta caméra, basculer entre la
caméra avant et arrière, et **Raccrocher**. Chaque appel laisse une ligne dans la discussion, comme sa durée, ou un
appel manqué.

- **Répondre en vidéo ou en voix seulement :** un appel qui sonne propose **Répondre**, en voix seulement, et **Répondre
  en vidéo**, dans les appels d’Erevos{+ et dans ceux de XMPP et de Matrix} ; dans un appel de groupe, ce sont
  **Rejoindre** et **Rejoindre en vidéo**. Un appel vidéo auquel tu réponds en voix seulement commence avec ta caméra
  éteinte.
- **Où va le son** (Android) : avec un casque Bluetooth ou filaire connecté, **Haut-parleur** devient **Sortie audio** :
  il montre où va le son maintenant, **Téléphone**, **Haut-parleur**, **Casque** ou **Bluetooth**, et un appui les liste
  tous, un casque Bluetooth sous son propre nom, pour choisir. Un casque connecté au début de l’appel, ou pendant, prend
  le son, comme pour un appel téléphonique, et allumer ta caméra le laisse là ; quand il se déconnecte, le son revient au
  téléphone, ou au haut-parleur dans un appel vidéo.
- **Activer la caméra plus tard :** **Activer caméra**, sur l’écran d’appel, marche quand l’appli de l’autre côté peut
  modifier un appel en cours ; un appel de groupe reste comme tu l’as rejoint.
- **Appels post-quantiques :** entre deux {=Erevos} assez récents, le son et l’image d’un appel sont aussi chiffrés une seconde fois, image par image, avec une clé convenue dans votre discussion, qui est post-quantique : qui enregistre l’appel aujourd’hui ne pourra pas l’ouvrir plus tard, même avec un ordinateur quantique. L’écran d’appel affiche **Chiffré de bout en bout, post-quantique** ; avec un {=Erevos} plus ancien de l’autre côté, il affiche **pas post-quantique**, et l’appel se passe comme avant. Un appel dans un groupe post-quantique (jusqu’à 30 membres) est post-quantique lui aussi ; dans tout autre groupe, l’écran affiche **pas post-quantique**. L’image passe alors en VP8.
- **Écran enregistré :** sur Android 15 et suivants, tant que l’écran d’un appel est enregistré, Erevos le dit à l’autre côté, et l’appel l’affiche en rouge sur les deux écrans, dans un groupe aussi. Seul un {=Erevos} aussi récent que celui-ci le sait. Un Android plus ancien, un ordinateur, un navigateur ou une caméra pointée sur l’écran ne disent rien : pas d’avis ne veut pas dire que rien n’enregistre.
- **Ajouter la vidéo à un appel vocal :** dans un appel vocal d’Erevos, **Ajouter la vidéo** allume ta caméra quand
  l’autre personne dit oui ; si elle dit non, l’appel reste vocal.
- **Ta propre image :** dans un appel vidéo, ta caméra remplit l’écran jusqu’à ce que l’image de l’autre arrive ; elle
  passe alors dans une petite fenêtre dans le coin du haut, sur les deux téléphones, pour que chacun voie l’autre et
  soi-même.
  Fais-la glisser du doigt où tu veux au-dessus des boutons : elle y reste jusqu’à la fin de l’appel.
- **La netteté de l’image :** plus nette tant que l’appel passe directement de téléphone à téléphone, en Wi-Fi et en
  données mobiles, où il peut prendre jusqu’à environ 2 Go par heure, envoyés et reçus. Par un serveur d’appel, il
  prend jusqu’à environ 1 Go. Sur un réseau faible, elle devient moins nette d’elle-même, pour ne pas s’arrêter.
- **Qualité :** le bouton de ce nom dans l’appel. **Automatique** va jusqu’à 720p. **Moins de données** rend les deux images
  petites (360p), si leur {=Erevos} le peut aussi. **1080p** agrandit l’image que tu envoies, seulement tant que l’appel
  passe directement ; rien que pour l’envoi, il peut prendre environ 2 Go par heure, et le téléphone chauffe. À l’appel suivant, c’est de nouveau Automatique.
- **Enregistrer un appel :** dans l’appel, **Enregistrer l’appel** demande d’abord à l’autre côté. Rien n’est enregistré
  avant son oui, et tant que cela dure les deux écrans le disent. Chacun de vous peut l’arrêter, et il s’arrête avec
  l’appel. Seul le son est enregistré, jamais l’image ; tant qu’un micro est coupé, rien n’en est enregistré.
  L’enregistrement est dans la discussion, où tu l’écoutes comme un message vocal ; au-delà d’une demi-heure, il vient en
  parties. Il est chiffré, va dans les sauvegardes de qui l’a fait, pas sur ses appareils liés, et part avec les messages éphémères de la discussion. Les deux
  côtés ont besoin d’un {=Erevos} aussi récent que celui-ci, et d’un appel **post-quantique**. Pas dans les appels de
  groupe{+, ni dans les appels des autres réseaux}. Personne ne peut empêcher l’autre côté d’enregistrer avec un autre
  appareil, et dans beaucoup de pays enregistrer sans le oui de l’autre personne est un délit.
- **Montrer ton écran :** dans un appel, **Montrer l’écran** laisse l’autre côté voir en direct ce qu’il y a sur ton
  téléphone (Android), même hors d’Erevos, par exemple pour t’aider avec un réglage. Il regarde seulement et ne peut
  rien toucher, sauf si tu prépares **L’aide d’une personne de confiance**, plus bas. Erevos lui-même ne se voit
  jamais : à sa place, il y a du noir. Tout le reste se voit : photos, autres applications, leurs notifications et ce
  que tu écris. Cela s’arrête avec **Arrêter de montrer**, avec **Arrêter** dans sa notification, quand l’écran
  s’éteint ou se verrouille, et avec l’appel. Ta caméra est éteinte pendant ce temps. Sur un ordinateur, tu choisis un
  écran ou une fenêtre, et Erevos couvre tes discussions tant que tu montres. Un iPhone, le navigateur d’un téléphone
  et Sailfish OS peuvent seulement regarder. Les deux côtés ont besoin d’un {=Erevos} aussi récent que celui-ci. Pas
  dans les appels de groupe{+, ni dans les appels XMPP et Matrix}. Aucune banque et aucun service ne demande à voir
  ton écran : si on te le demande, mets fin à l’appel.
- **Pointer sur son écran :** quand un téléphone Android te montre son écran, touche l’image et une flèche à ton nom
  s’y affiche un instant. Elle n’appuie sur rien. Il lui faut une autorisation sur ce téléphone, **Superposition aux
  autres applications**, qu’{=Erevos} demande avant de montrer l’écran ; si Android ne laisse pas l’activer, ouvre
  d’abord là-bas les **Infos de l’application** d’{=Erevos}, touche ⋮ puis **Autoriser les paramètres restreints**.
  **Plus près** agrandit l’image, et le doigt la déplace.
- **Laisser quelqu’un toucher à ta place :** sur Android, une personne de confiance peut aussi toucher le téléphone
  que tu montres, par exemple pour agrandir les lettres. Il faut une deuxième petite appli, **Erevos Help**, et son
  autorisation d’accessibilité : prépare-la une fois, quand personne n’est au téléphone avec toi, dans **Réglages →
  Confidentialité et sécurité → L’aide d’une personne de confiance**, et choisis là qui peut demander.
  [Télécharger Erevos Help](https://github.com/azzinder/erevos-releases/releases/latest/download/erevos-help-android.apk) : le fichier arrive aussitôt, sans page web, et Android demande s’il faut l’installer. Ne la prends
  nulle part ailleurs.
  Seuls des
  contacts que tu as vérifiés en personne peuvent être choisis, et personne n’est activé d’office. Dans un appel où tu
  montres ton écran, l’autre côté touche **Demander à toucher**, et tu dis oui dans cet appel, pour 5, 10 ou 15
  minutes. Pendant tout ce temps, un cadre rouge et le bouton **Arrêter** restent par-dessus tout, et quand tu touches
  l’écran toi-même, tout attend. Il n’est jamais possible d’ouvrir Erevos, d’installer une appli, de changer les
  autorisations ou le verrouillage, ni de toucher là où le téléphone reconnaît une banque ou un mot de passe. Erevos
  Help reconnaît les banques à leur nom et aux écrans qui refusent d’être photographiés, une peut donc lui échapper :
  garde ta banque fermée. Ce qui a été ouvert est noté dans Erevos Help pendant 30 jours, sur ton téléphone seulement,
  jamais qui a aidé.
  Pas là où la Protection Avancée d’Android est activée.
- **Changer de caméra :** **Retourner** passe à la caméra suivante. Sur un ordinateur, il ne s’affiche que s’il y a plus
  d’une caméra.
- **La discussion sur la vidéo :** dans un appel vidéo avec un contact, **Discussion** pose la discussion sur son
  image, transparente : fais-la glisser par le haut, agrandis-la ou réduis-la par le coin, et écris comme dans la
  discussion. ✕ ou **Discussion** à nouveau la cache. Pas dans les appels de groupe.
- **Comment l'appel est relié :** maintenez un instant l'écran de l'appel pour voir quelle part du son de l'autre a été
  perdue ou a dû être comblée, ce qui s'entend comme des coupures, combien de fois, le temps d'aller-retour, le chemin de
  l'appel et le temps qu'il a fallu pour sonner et se connecter. Un toucher le ferme. C'est mesuré sur votre téléphone
  seulement, et aide à trouver pourquoi un appel sonne mal.

**Un appel vers un téléphone qui tarde à le recevoir :** quand son téléphone reçoit ton appel en retard, par exemple
parce qu'il lit par Tor, **Appel…** reste affiché jusqu'à une minute et quart, et dès qu'il sonne là-bas, il sonne 45
secondes à partir de ce moment, pour qu'un appel arrivé en retard ne sonne pas sur son téléphone pour s'arrêter
aussitôt. Son téléphone lit aussi un appel avant tout ce qu'il a à envoyer, et après un changement de réseau (du Wi-Fi
aux données mobiles) il attend de nouveau les appels tout de suite.

**Un appel ordinaire sur le réseau mobile :** quand un contact a son numéro de téléphone associé, ou est associé à l’un
de tes contacts qui a un numéro (**Associer à un de mes contacts** dans sa discussion, un numéro mobile d’abord), le
clavier orange en haut de sa discussion, avant la caméra, ouvre un clavier avec ce numéro déjà tapé{~, de même que celui
en haut d’une conversation SMS}. C’est {~le **Téléphone** d’Erevos quand Erevos est l’app de téléphone, sinon }celui du
téléphone : appuie là sur la touche d’appel. Un tel appel passe par le réseau de l’opérateur téléphonique et n’est pas
chiffré{~, pas plus qu’un SMS ordinaire}. Les discussions masquées et les ordinateurs ne l’ont pas.

- **Chiffré de bout en bout :** l’appel est établi par des messages via le serveur, ou par Nostr quand aucun serveur
  n’est entre vous, chiffrés comme le reste. Ceux-ci portent la clé qui chiffre l’appel lui-même, si bien que personne
  entre les deux ne peut écouter, pas même le serveur d’appel ci-dessous.
- **Par le serveur d’appel :** un serveur installé avec le kit dans \`deploy/relay\` a un serveur d’appel à côté. Avec
  **ANONYMOUS**, l’appel passe par lui, si bien que le téléphone de ton contact n’apprend pas ton adresse IP. Avec
  **SPEED**, l’appel passe directement de téléphone à téléphone là où c’est possible, le plus vite, et par le serveur
  d’appel là où ça ne l’est pas ; le téléphone de ton contact voit ton adresse dans les deux cas. Par Wi-Fi ou données
  mobiles, n’importe où.
- **Sans serveur d’appel** (un serveur sur ton propre ordinateur, par exemple, ou aucun serveur) : avec **SPEED**,
  l’appel passe directement de téléphone à téléphone par internet, sans question d’abord. Chaque téléphone voit alors
  l’adresse internet de l’autre, et un serveur auxiliaire dit à chacun la sienne. Certains réseaux, surtout mobiles, ne
  laissent rien entrer de l’extérieur : l’écran d’appel dit alors **L’appel n’a pas pu aboutir directement**, et un
  autre réseau, comme un Wi-Fi, aide souvent. Avec **ANONYMOUS**, Erevos demande d’abord, et l’appel ne marche que sur
  le même Wi-Fi. Avec **INVISIBLE**, il n’y a pas d’appels du tout. Voir [À quel point es-tu visible ?](#direct).
- **Sans internet :** sur le même Wi-Fi, le point d’accès d’un téléphone, ou le Wi-Fi que deux téléphones créent (Wi-Fi
  Direct), avec un espace ouvert sur les deux, un appel n’a besoin d’aucun serveur : il est établi par la liaison à
  proximité et passe directement entre les téléphones (ou ordinateurs). Il en va de même pour les messages de groupe et
  les appels de groupe.
- **En arrière-plan (Android) :** tant qu’un espace est ouvert, Erevos continue de tourner quand tu le quittes, avec
  Accueil, avec Retour sur son premier écran ou en le balayant hors des applis récentes, avec une notification discrète,
  « Erevos – Ready for calls and messages », qui ne s’affiche pas sur l’écran de verrouillage. Il attend au serveur et
  sur les liaisons avec les téléphones à proximité, si bien que les messages arrivent : une notification dit seulement
  « New message », ou combien sont arrivés, et sur un téléphone verrouillé seulement « Erevos ». Une demande de message,
  de quelqu’un qui n’a que ton lien de contact, donne la même notification et le même son, et compte sur l’icône, comme
  tout message. Un appel sonne avec la sonnerie du téléphone et une notification, « Incoming call » (ou « Incoming video
  call ») – « Open Erevos to answer », sans nom, par-dessus l’écran de verrouillage et l’économiseur d’écran aussi, et
  l’écran se réveille. Appuie dessus pour répondre. Avec le verrou par mot de passe activé, un appel qui sonne s’affiche
  avant le mot de passe, et Erevos se verrouille dès qu’il se termine. Verrouillé, l’espace continue derrière l’écran du
  mot de passe, si bien que messages et appels arrivent encore, et un appel s’affiche par-dessus l’écran du mot de
  passe. Seuls les discussions et groupes de cet espace arrivent ainsi, et les discussions masquées avec **Recevoir une
  fois fermées** activé ; les autres discussions masquées disent seulement qu’un message est arrivé, ou sonnent sans
  nom, si tu le leur permets (voir Discussions masquées). Règle-le dans **Réglages** → **Notifications** → **En
  arrière-plan** : **Recevoir et sonner** (par défaut) ou **Seulement quand Erevos est affiché**, et **Signaler les
  nouveaux messages** (par défaut) ou **Pas de notification**, qui vaut aussi pendant qu’Erevos est affiché. Là aussi,
  si Android les demande, **Continuer malgré l’économie de batterie** et **Afficher les appels sur l’écran de
  verrouillage**. En dessous, **Seulement le gaspillage** (par défaut), **Et les téléphones proches** et **Et le
  sommeil** règlent combien de batterie il économise en arrière-plan : le deuxième éteint aussi les radios pour
  téléphones proches tant qu’Erevos est en arrière-plan, le troisième laisse aussi dormir le téléphone, si bien
  qu’Erevos regarde le serveur environ une fois par minute et qu’un message ou un appel peut avoir une ou deux minutes de
  retard.
- **Et le sommeil léger :** un quatrième choix à cet endroit, entre **Et les téléphones proches** et **Et le sommeil**. Le téléphone peut dormir, mais Erevos laisse ouverte son attente au serveur, si bien que ce qui arrive réveille le téléphone et qu’un message ou un appel arrive toujours aussitôt là où le réseau et Android le permettent ; Erevos regarde aussi de lui-même toutes les quelques minutes. Il est nouveau et pas encore essayé sur beaucoup de téléphones : si les messages arrivent en retard avec lui, choisis-en un autre.
- **Quand Android le ferme :** Android peut encore fermer Erevos en arrière-plan, par exemple quand le téléphone manque
  de mémoire. Erevos ne garde ses clés que tant qu’un espace est ouvert, il ne peut donc pas redémarrer seul : un petit veilleur à lui, qu’Android laisse tourner bien après avoir fermé l’app, demande alors au serveur de l’espace ouvert si des messages sont arrivés, et dit seulement « Nouveau message », combien, ou « Appel entrant », jamais qui ; les messages eux-mêmes arrivent quand tu ouvres Erevos. Si le téléphone ferme aussi le veilleur, il redémarre tout seul. Il n’attend rien tant que le VPN propre à l’app est activé, pour un espace ou une discussion qui passe par Tor, pour les discussions masquées, ni avec la notification des messages désactivée. Sans lui, une notification discrète dit « Fermé par Android », avec en bref la raison donnée par Android, et rien n’arrive tant que tu ne l’ouvres pas. Sous Android 11 et ultérieur, le même endroit, **Réglages** → **Notifications** → **En
  arrière-plan**, dit aussi quand c’est arrivé la dernière fois et pourquoi, tel qu’Android l’a gardé, pendant un mois.
  Rien de cela ne quitte le téléphone. Si le téléphone manquait de mémoire, fermer d’autres applis aide ; si Erevos a
  planté, dis-nous quand.
- **Notifications quand l’app est fermée (Android) :** pour un téléphone qui ferme Erevos malgré tout, ou un espace
  que tu laisses verrouillé. Avec une app UnifiedPush installée (comme ntfy, qui apporte les push depuis son propre
  serveur), **Réglages** → **Notifications** → **Notifications quand l’app est fermée** → **Activer** lui demande une
  adresse push pour l’espace, et ton serveur y envoie un push quand quelque chose arrive. Tant qu’aucun espace n’est
  ouvert, Erevos montre alors « Nouveau message » ou combien sont arrivés, ou « Appel entrant » avec « Ouvre Erevos pour
  répondre », ou « Appel manqué » : jamais qui, ni dans quel espace. Le push ne contient ni message ni expéditeur, et ce
  qu’il dit est chiffré pour ce téléphone, mais le serveur de l’app UnifiedPush voit quand quelque chose arrive. Tant
  qu’un espace est ouvert, Erevos attend lui-même sur le serveur, comme sans elles. Chaque espace a sa propre adresse,
  et l’app UnifiedPush affiche Erevos autant de fois, quel que soit le nombre d’espaces qui les activent. Ton serveur
  doit être assez récent pour accepter ces adresses. Le bouton panique les supprime toutes.
  Qui voit Erevos dans cette liste peut savoir qu’un espace d’ici les a activées, même un que tu ne montres pas.
  Un espace sur un autre serveur s’inscrit avec la clé de ce serveur, que l’app UnifiedPush voit : laisse-les désactivées
  dans un espace que tu ne montres pas. En ANONYMOUS et INVISIBLE, l’app UnifiedPush se connecte d’elle-même à son serveur,
  hors de Tor, donc ce serveur voit l’adresse internet du téléphone : Erevos le dit avant de les activer.
  **Changer d’app**, là quand le téléphone a deux apps UnifiedPush ou plus (comme ntfy et NextPush), te laisse en
  choisir une autre sans en désinstaller : ce qui était enregistré auprès de l’ancienne s’en va, cet espace s’enregistre
  tout de suite auprès de la nouvelle, et un autre espace où elles sont activées passe à elle à sa prochaine ouverture.
- **Le nombre sur l’icône :** avec **Signaler les nouveaux messages** activé, quand tu quittes Erevos avec des messages
  non lus dans les discussions et groupes de l’espace ouvert, la notification reste, sans son, et dit combien, avec ceux
  qu’elle signale ensuite ; elle part tant qu’Erevos est affiché, et revient quand tu le quittes, jusqu’à ce que tu les
  aies lus. Elle ne compte pas les messages d’une discussion en sourdine (voir Notifications de cette discussion), ni
  ceux d’une discussion masquée au moment où tu quittes. Le launcher d’Android l’affiche sur l’icône d’Erevos, comme un
  nombre ou, sur certains téléphones comme les Pixel, comme un point. **Réglages** → **Notifications** → **Nombre sur
  l’icône** le désactive : la notification ne parle alors que de ce qui est arrivé depuis la dernière fois qu’Erevos
  était ouvert, et le nombre du launcher part avec elle. Un message supprimé pour tout le monde avant que tu l’aies lu,
  ou lu sur un ordinateur associé, ne compte plus.

  **Pourquoi :** sur Android, seule une notification peut mettre un nombre sur l’icône d’une app, donc la notification
  reste tant que des messages attendent ; elle ne dit rien de plus que combien, comme toujours.
- **Un espace fermé :** il ne reçoit rien, car sa clé n’est en mémoire que tant qu’il est ouvert : ses messages
  attendent sur son serveur et arrivent quand tu l’ouvres. Sauf si tu choisis, dans cet espace, **Aussi quand un autre
  espace est ouvert** sous **Réglages** → **Notifications** → **En arrière-plan** (par défaut, c’est **Cet espace
  seulement quand il est ouvert**) : alors, tant qu’un autre espace est ouvert et reçoit, il dit seulement « New
  message », ou combien sont arrivés, avec la même notification que cet espace, jamais quel espace, et ses discussions
  masquées ne disent rien. Ce que d’autres téléphones ont transporté jusqu’à son serveur compte comme un message, les
  suppressions aussi, et un message qui lui est envoyé sans son sonne comme d’habitude (voir **Envoyer sans son**). Pour
  cela, le téléphone garde les adresses de ses files d’attente sur son serveur hors de son mot de passe, dont celle où
  écrit chacun de ses contacts, jusqu’à 64 contacts, jamais ses clés, ni qui sont ses contacts, ni ses messages, et ne
  demande au serveur que combien sont arrivés, jamais les messages eux-mêmes : ils restent là-bas jusqu’à ce que l’espace
  s’ouvre. Un espace qui passe par Tor (**Messages** ou **Tout**, sous **Ce qui passe par Tor**) n’est
  interrogé que par Tor : tant que l’espace ouvert a Tor désactivé, ou que son Tor démarre ou vient d’échouer, l’espace
  fermé ne dit rien, et ce qui est arrivé est signalé dès que Tor y est prêt.

  **Pourquoi :** un espace derrière un second mot de passe ne doit pas montrer qu’il est là, donc c’est désactivé tant
  que tu ne l’actives pas, et alors il n’en dit pas plus que ne le dirait l’espace ouvert. Si on l’interrogeait
  directement depuis le téléphone pendant qu’un autre espace est ouvert, son serveur ou quelqu’un qui observe le réseau
  pourrait relier les deux espaces par l’adresse internet du téléphone. Comme chaque contact écrit dans sa propre file
  d’attente, l’espace doit aussi interroger le serveur sur chacune d’elles, sinon leurs messages ne diraient rien. Le
  prix à payer : son serveur peut savoir que les deux espaces sont sur un même téléphone, et quelqu’un qui examine le
  téléphone avec des outils peut trouver qu’un second espace y garde des adresses, et combien de contacts il a.
- **Un point pour les autres espaces :** dans un espace réglé sur **Aussi quand un autre espace est ouvert**, **Point
  dans les autres espaces**, en dessous (par défaut **Pas de point**), affiche aussi un petit point sur le cadenas
  au-dessus des discussions de l’espace ouvert, dès qu’un message est arrivé à celui-ci pendant qu’il était fermé,
  jusqu’à ce que tu l’ouvres : jamais combien, ni quel espace. Cela marche là où la notification marche : sur Android,
  tant que l’espace ouvert a **Recevoir et sonner** et **Signaler les nouveaux messages** activés. Pour cela le
  téléphone garde, à côté des adresses ci-dessus, seulement si un message est arrivé. Qui voit les discussions de
  l’espace ouvert voit aussi le point, et peut deviner qu’il existe un autre espace.
- **Quand le téléphone s’allume :** là où Erevos reçoit en arrière-plan, il démarre tout seul une fois le téléphone
  allumé, ou Erevos mis à jour : **Démarrer à l’allumage du téléphone**, sous **Réglages** → **Notifications** → **En
  arrière-plan**, est le réglage par défaut, et **Attendre que je l’ouvre** le laisse fermé jusqu’à ce que tu
  l’ouvres. Il démarre sans espace ouvert, car un espace avec mot de passe ne s’ouvre qu’avec lui et Erevos ne garde
  aucune clé sur le téléphone. Tant que tu n’ouvres pas un espace, il ne lit donc aucun message, ne montre rien de ce
  qui est arrivé et ne sonne pour aucun appel. Seuls les espaces réglés sur **Aussi quand un autre espace est ouvert**
  demandent à leur serveur si quelque chose est arrivé, sans le prendre : une notification discrète dit « Verrouillé :
  indique seulement que des messages sont arrivés », et quand quelque chose arrive, « Nouveau message » s’affiche, ou
  combien sont arrivés, jamais quel espace, ni qui ou quoi ; un appel compte comme quelque chose qui est arrivé, et ne
  sonne pas. Les espaces qui passent par Tor ne disent rien tant qu’aucun espace n’est ouvert. S’il n’y a aucun espace
  de ce genre, ou avec **Pas de notification**, seule une notification discrète dit « Verrouillé. Ouvre-le pour
  recevoir de nouveau les appels et les messages. », et un appui dessus ouvre Erevos. Un Erevos sans mot de passe ne
  s’ouvre pas tout seul non plus : lui aussi dit qu’il est verrouillé jusqu’à ce que tu l’ouvres. Dès qu’un espace est
  ouvert, il reçoit et sonne comme toujours. Android seulement.

  **Pourquoi :** après un redémarrage, Erevos ne pouvait pas te dire que des messages attendent avant que tu ne
  l’ouvres par hasard. Sans ton mot de passe, il ne peut toujours pas les lire, donc il n’en dit pas plus qu’un espace
  fermé.
- **Là où ça ne peut pas sonner :** arrêté par Android (ou par l’économie de batterie du téléphone, ou par le réglage
  propre du fabricant), après un redémarrage du téléphone jusqu’à ce que tu ouvres Erevos et l’espace une fois, dans un
  autre espace (il dit seulement qu’un message est arrivé, si tu le permets, comme ci-dessus), ou sur un ordinateur ou
  dans l’app web quand ils sont fermés. Un appel là-bas s’affiche comme appel manqué dès qu’Erevos s’ouvre. Quand
  Android ferme Erevos pendant qu’il reçoit et le relance, comme il le fait d’habitude, une notification discrète le
  dit : ouvre Erevos et l’espace pour recevoir de nouveau. Après **Forcer l’arrêt**, avec une utilisation de la batterie
  réglée sur Restreinte, ou quand le réglage propre du fabricant le ferme, Android ne relance rien, donc aucune
  notification ne le dit : la notification « Erevos » disparaît simplement, et rien ne sonne tant que tu n’as pas ouvert
  Erevos. **Autorisations** (ci-dessous) prévient à l’avance si l’un de ces réglages est en place. Une autre
  notification, « Locked », le dit aussi quand l’espace qui recevait se ferme (après la restauration d’une sauvegarde,
  par exemple) et qu’Erevos quitte l’écran en demandant le mot de passe. Une demande de message ne peut pas t’appeler
  tant que tu ne l’as pas acceptée.
- **Autorisations (Android) :** **Réglages** → **Général** → **Autorisations** montre ce qu’Android permet à Erevos pour
  les appels et les messages en arrière-plan (les notifications, la notification d’appel et son affichage par-dessus
  l’écran, la notification des messages, avec ses notifications « Messages without sound » et « Messages with a chat's
  own sound », qui gardent aussi le nombre sur l’icône, les appels sur l’écran de verrouillage, le fonctionnement sur
  batterie, le fonctionnement en arrière-plan avec une utilisation de la batterie non réglée sur Restreinte, pas de mise
  en pause quand l’app n’est pas utilisée, les données mobiles en arrière-plan, le micro) et pour d’autres choses (le
  son des nouveaux messages, les notifications sur l’écran de verrouillage, les appels malgré Ne pas déranger,
  l’appareil photo, les téléphones à proximité, les contacts, les heures exactes pour {~les SMS envoyés plus tard et }les
  rappels, la notification des rappels une fois qu’un rappel est arrivé), chacun avec sa raison et un bouton qui ouvre
  la question ou le réglage d’Android lui-même. Il dit aussi quand le téléphone est en silencieux ou en vibreur, quand
  l’économiseur de batterie est activé, et quand Ne pas déranger est activé sans laisser passer les appels d’Erevos. Sur
  les téléphones Huawei, Honor, Xiaomi, OPPO, realme, OnePlus, vivo, Samsung et ASUS, il dit aussi où se trouve le
  réglage propre du fabricant, qu’Erevos ne peut pas lire : appuie sur **C’est fait** une fois qu’il est réglé. Après
  chaque nouvelle version, et la première fois, il s’ouvre tout seul quand les appels ou les messages ont besoin de
  quelque chose.
  Sur l’accueil, une ligne au-dessus des discussions dit si le téléphone est prêt à recevoir même Erevos fermé : quand
  il manque une des choses dont les appels et les messages ont besoin, elle dit laquelle, et **Corriger** ouvre
  **Autorisations** ; avec **Seulement quand Erevos est affiché**, elle le dit, et un toucher ouvre ce réglage.
  Dans l’app web, il montre ce que le navigateur permet, voir [Sur un iPhone](#iphone).
- **Un appel à la fois.** Un appel continue pendant que tu passes d’un écran de l’espace à l’autre. Il se termine quand
  l’espace se ferme, et un appel dans les discussions masquées quand elles se ferment, ce qu’elles ne font pas pendant
  un appel. Balayer Erevos hors des applis récentes termine aussi un appel.
- Les appels ne passent ni par un téléphone à proximité ni par Bluetooth. Là, **Talkie** sous **+** transforme la
  discussion en talkie-walkie, et **Talkie activé** s’affiche au-dessus du champ : maintiens le talkie-walkie au bout de
  la barre pendant que tu parles, relâche, et ta voix est lue sur son téléphone dès qu’elle arrive, si la discussion
  avec toi y est ouverte ; sinon, elle attend comme message vocal. C’est un message vocal plus petit (environ 3 Ko par
  seconde), si bien qu’il passe partout où passe un message, Bluetooth compris.

**Pourquoi :** les clés qui ouvrent les messages d’un espace ne sont en mémoire que tant qu’il est ouvert, et scellées
derrière son mot de passe sinon. Donc après un redémarrage du téléphone, rien ne peut être lu et rien ne sonne tant que
tu n’as pas ouvert Erevos et l’espace une fois ; et les discussions masquées, dont la clé n’est en mémoire que tant
qu’elles sont ouvertes, sauf si **Recevoir une fois fermées** la garde avec l’espace, disent sinon seulement qu’un
message est arrivé, ou sonnent sans nom, si tu le leur permets.

> Les réglages du serveur, ta file d’attente, tes contacts et leurs noms, les clés de tes conversations et les messages
> sont gardés dans cet espace, scellés. L’historique n’a pas de limite : il est gardé dans des pages scellées de même
> taille, mêlées aux pages des autres espaces et des discussions masquées, si bien que seule la place qu’elles prennent
> toutes ensemble se voit, pas à qui elles sont. Le reste est gardé à la même taille pour chaque espace et les
> discussions masquées, utilisés ou non ; ce qui est plus grand va dans des pages comme celles de l’historique, parmi
> elles. Les messages supprimés peuvent rester un moment dans le stockage du téléphone, scellés comme le reste, jusqu’à
> ce que quelque chose soit écrit par-dessus. Les messages envoyés ou reçus à proximité sont gardés de la même façon.

**Depuis un casque, une montre ou la voiture** (Android) : active-le dans **Réglages** → **Appels**, et leur bouton répond, raccroche et
coupe le micro d’un appel Erevos. Le téléphone sait alors qu’un appel Erevos est en cours, jamais avec qui. Désactivé au départ, et jamais pour les discussions masquées.

**Dans une petite fenêtre** (Android) : quitte Erevos pendant un appel vidéo, et l’image continue dans un coin. Jamais pour les discussions
masquées. **Flouter autour de moi** (Android), dans un appel vidéo, floute ce qui est derrière toi sur le téléphone même, avant que l’image
le quitte. Dans un appel de groupe, **Lever la main** dit aux autres que tu veux parler. L’écran d’appel dit par où passe l’appel : directement
entre les téléphones, ou par un serveur d’appels, qui ne peut pas l’entendre.

### Pourquoi Erevos demande des autorisations (Android) {#permissions}

**Réglages** → **Général** → **Autorisations** liste chaque chose qu’Android laisse faire à Erevos, avec ce à quoi
elle sert et un bouton qui ouvre la question ou le réglage d’Android lui-même. Ce dont les appels et les messages ont
besoin vient en premier ; le reste peut attendre que tu utilises ce à quoi il sert.

**Pourquoi :** Erevos attend lui-même auprès de son serveur, sans service push de Google ou du fabricant du téléphone
entre les deux pour lui dire que quelque chose est arrivé : personne d’autre n’apprend donc quand on t’écrit. Android
ne laisse une appli faire cela écran éteint que si elle peut tourner en arrière-plan, sur batterie, et afficher ses
notifications ; et un appel a besoin du micro et de s’afficher par-dessus l’écran de verrouillage. Sans elles, les
appels et les messages n’arrivent que tant qu’Erevos est affiché.

## Discussions de groupe {#groups}

Depuis le menu de l’écran d’accueil, **Nouveau groupe** : donne-lui un nom, coche les contacts à inviter, et appuie sur
**Créer le groupe**. Tu en es l’admin. Le téléphone de chaque contact répond tout seul la prochaine fois qu’{=Erevos} y est
ouvert, et rejoint le groupe : celui-ci s’affiche alors sur son écran d’accueil, avec une note disant qui l’a ajouté. Un
téléphone ne rejoint qu’un groupe dont l’admin est le contact qui le lui a demandé, et un admin ne fait entrer un
contact qu’en tant que lui-même, jamais en tant que quelqu’un d’autre. Les groupes passent par le serveur, il doit donc
être configuré.

**Pourquoi :** seul le téléphone de l’admin change le groupe (qui en fait partie, son nom), si bien qu’aucun serveur n’a
à mettre les changements en ordre : chaque téléphone les prend de celui-là. Un membre part donc en le demandant à
l’admin, et seul l’admin ajoute ou retire des membres.

- **Qui peut être invité :** les contacts que tu as acceptés, dans cet espace. Les membres qui ne sont pas contacts
  entre eux se parlent quand même dans le groupe, et apparaissent par le début de leur clé.
- **Ajouter comme contact :** dans la liste des membres (**⋯**), **Ajouter comme contact** sous un membre qui n’est pas
  ton contact lui demande, dans un message que lui seul reçoit, son lien de contact, et lui donne le tien. Sur son
  téléphone, la demande s’affiche une fois, en haut du groupe, et il appuie sur **Envoyer** ou **Ne pas envoyer** ; s’il
  appuie sur **Ne pas envoyer**, tu n’en es pas informé. Une fois qu’il l’a envoyé, vous êtes contacts l’un de l’autre,
  avec votre propre discussion, et **Nom** lui donne un nom, comme sous tout contact qui n’en a pas encore. L’absence de
  réponse peut signifier qu’il n’a pas encore ouvert le groupe, a dit non, a un {=Erevos} plus ancien, ou t’a toujours
  comme contact, ce qui ne lui montre rien ; au bout d’une semaine, tu peux redemander. Une fois que vous êtes contacts
  l’un de l’autre, dans n’importe quel groupe ou par un lien de contact, ce qui a été demandé dans vos autres groupes
  disparaît, et sa demande ne s’affiche plus. Un membre retiré du groupe ne demande plus rien. Si deux membres montrent
  la même clé, l’un d’eux n’est pas qui il prétend être, et aucun lien de contact ne va à l’un ou à l’autre ni n’est
  pris de l’un ou de l’autre. Pas dans les groupes publics. Demander est réservé au téléphone qui détient le compte ;
  **Nom** fonctionne aussi sur un appareil associé. **Pas besoin**, à côté de **Ajouter comme contact**, arrête de suggérer ce membre dans ce groupe, sur ce téléphone seulement ; **Suggérer à nouveau**, en dessous, l’annule.
- **Chiffré de bout en bout pour le groupe :** MLS (RFC 9420). Chaque message est chiffré une fois pour le groupe, puis
  scellé de nouveau pour chaque membre, si bien que ce qui arrive dans la file de chaque membre ne ressemble à rien de
  ce que reçoivent les autres, et aucun serveur ne peut savoir qui est dans un groupe. Il va directement dans la file de
  chaque membre, par ton serveur. Chaque semaine, les clés de chaque téléphone dans le groupe sont renouvelées, celles de
  l’admin par lui-même et celles de chaque membre par l’admin, si bien que des clés prises une fois sur un téléphone
  cessent de lire le groupe.
- **Membres :** appuie sur le nom du groupe en haut, ou sur **⋯** à côté. L’admin ajoute des contacts, retire des
  membres et renomme le groupe. Un membre retiré ne lit plus rien de ce que dit le groupe à partir de là, et le groupe
  reste sur son téléphone, en lecture seule, jusqu’à ce qu’il le supprime.
- **Fils :** appuie longuement sur un message et choisis **Répondre dans le fil** pour lui répondre dans un fil, ou
  appuie sur **n réponses dans le fil** sous un message pour l’ouvrir. Le fil s’affiche seul, et ce que tu y envoies y
  répond.
- **Description :** l’admin du groupe l’écrit dans la liste des membres, sous **Description**, et appuie sur
  **Enregistrer**. Chaque membre la lit, y compris ceux qui rejoignent plus tard. Un changement venu de quelqu’un
  d’autre est ignoré.
- **Partir :** **Quitter le groupe** le demande à l’admin, dont le téléphone te retire la prochaine fois qu’{=Erevos} y est
  ouvert. Le bouton propre de l’admin est **Fermer le groupe** : il retire tous les membres.
- **Un seul admin :** un groupe privé a un admin, celui qui l’a créé. **Pourquoi :** les changements du groupe doivent
  venir dans un seul ordre, et avec MLS aucun serveur ne les met en ordre, si bien que deux admins pourraient changer le
  groupe en même temps et le couper en deux. Un Erevos d’avant cela n’accepte les changements que de celui qui a créé le
  groupe.
- **Les membres d’un coup d’œil :** un membre qui est ton contact, et qui partage quand il était ouvert pour la dernière
  fois, montre un point plein et **En ligne**, ou un point vide et quand il y était pour la dernière fois.
- **Qui envoie des photos et des vidéos :** l’admin choisit **Tous les membres** ou **Seulement l’admin** dans la
  liste des membres. Les téléphones avec un {=Erevos} d’avant ne le suivent pas : les photos et vidéos qu’ils envoient quand
  même ne s’affichent pas chez les autres. **Qui ajoute des membres** est toujours l’admin, pour la raison sous **Un seul
  admin**.
- **Notifications :** **Tout**, **Seulement quand on me mentionne** (un message qui te mentionne avec @) ou **Sourdine**
  (rien, même pas cela). Les appels sonnent toujours. Seulement sur ce téléphone.
- **Appels de groupe :** le combiné vert en haut du groupe y lance un appel vocal, et la caméra bleue à côté un appel
  vidéo (aussi **Appel vidéo** sous **⋯**). Tant qu’un appel est en cours, seul son propre bouton s’affiche, pour le
  rejoindre. Il sonne sur les téléphones des membres où {=Erevos} est ouvert, et qui répond y participe. Un appel en cours
  s’affiche en haut du groupe, pour le rejoindre plus tard. Jusqu’à huit personnes : chaque téléphone se connecte à
  chacun des autres, par le serveur d’appel, si bien qu’aucun téléphone ne voit l’adresse IP d’un autre ; sans serveur
  d’appel, seulement sur le même Wi-Fi. Chiffré de bout en bout entre chaque paire de téléphones, leurs clés étant
  envoyées dans le chiffrement du groupe. Dans un appel vidéo, chaque téléphone envoie son image à chacun des autres, si
  bien que les images s’affichent pour quatre personnes au plus ; au-delà, elles se mettent en pause et le son continue,
  jusqu’à ce qu’un serveur pour les appels vidéo plus grands soit mis en place. Un appel qui sonne propose **Rejoindre**
  et **Rejoindre en vidéo**.
- **Photos, fichiers et messages vocaux :** **+** à côté du champ envoie une photo ou un fichier, comme dans la
  discussion d’un contact, avec la même **Qualité de la photo** ; maintiens le micro pendant que tu parles, et relâche
  pour envoyer. Chacun est chiffré avec sa propre clé et déposé une fois sur ton serveur, et seuls son emplacement et sa
  clé vont au groupe, dans son chiffrement. Le téléphone de chaque membre le prend là par son propre serveur : jusqu’à 32
  Mo tout seul tant que le groupe est ouvert, un plus gros quand on appuie dessus. Appuie sur une photo pour la voir en
  entier, sur un fichier pour l’enregistrer, sur un message vocal pour l’écouter.
  - **Le serveur le garde 14 jours,** chiffré, car il ne peut pas savoir quand chaque membre l’a pris.
  - **Par le serveur seulement,** même quand les membres sont proches.
  - **Un membre qui rejoint plus tard** ne reçoit pas ce qui est venu avant, comme pour les mots. Un membre dont
    l’{=Erevos} est d’avant cette version n’en voit rien.
  - **Sur le téléphone**, chacun est gardé en morceaux, scellé, comme dans la discussion d’un contact. Supprimer le
    groupe ici les supprime.
- **Le menu d’un message,** par appui long, comme dans la discussion d’un contact : les réactions, **Répondre**,
  **Transférer**, **Ajouter une étoile**, **Épingler**, **Copier**, **Modifier** et **Supprimer**. Chaque membre a une
  réaction sur un message, et un sondage montre qui a choisi quoi. Une épingle vaut pour tout le monde, et n’importe
  quel membre peut la **Désépingler**. **Modifier** remplace tes propres mots par de nouveaux pour chaque membre,
  jusqu’à un jour après leur envoi, marqués **Modifié**. **Supprimer** demande **Ce téléphone** ou, pour ton propre
  message, **Pour tout le monde** : les {=Erevos} des membres le suppriment aussi, et une photo, un fichier ou un message
  vocal à toi quitte ton serveur aussitôt au lieu de 14 jours plus tard. **+** a aussi **Sticker**, **Position** et
  **Sondage** ici. Les liens sont soulignés et demandent confirmation avant de s’ouvrir, et les **Aperçus des liens**,
  quand ils sont activés, partent avec les tiens. Dans la feuille des membres, ou l’écran propre d’un groupe public,
  **Rechercher dans cette discussion** parcourt les messages du groupe et **Exporter la discussion** les écrit dans un
  fichier, et **Médias, liens et fichiers** liste les photos, vidéos, messages vocaux, musiques, fichiers et liens du groupe, chaque sorte à part, comme dans la discussion d’un contact (voir plus haut), chacun menant à son message ; **Messages avec étoile** et la recherche de l’écran d’accueil incluent aussi les groupes. Un membre dont
  l’{=Erevos} est d’avant cette version voit les mots, l’emoji d’un sticker, les coordonnées d’un lieu et la question d’un
  sondage, et rien des réactions, épingles, modifications et suppressions. **Sélectionner** choisit plusieurs messages à
  copier, transférer ou supprimer ensemble, un sondage à toi a **Terminer le sondage**, et **+** a aussi **Carte de
  contact**. **Pour tout le monde** n’est proposé à la suppression que si tout ce que tu as choisi est à toi.
- **Nommer un membre :** tapez **@** dans le champ du message, et les membres dont le nom commence par ce qui suit
  s’affichent au-dessus : touchez-en un pour mettre son nom entier. Un membre nommé ainsi est averti du message même
  s’il a mis le groupe en sourdine. Seuls les noms entiers comptent, donc **@Anna** ne nomme pas Anna Maria. Un Erevos
  d’avant montre seulement les mots, et avertit comme le disent les réglages du groupe.
- **Pas encore :** les messages éphémères dans les groupes, et les groupes par un téléphone à
  proximité.

## Groupes publics {#public-groups}

Un groupe public est un groupe que quiconque a son lien, ou son code QR, peut demander à rejoindre : pour un club, une
rue ou une classe, où tout le monde n’est pas ton contact. Depuis le menu de l’écran d’accueil, **Groupes publics** :
donne-lui un nom et le nom sous lequel tu y apparais, choisis qui entre, et appuie sur **Créer le groupe public**. Tu en
es le propriétaire. Ses messages sont chiffrés de bout en bout avec MLS et vont à chaque membre comme dans tout groupe,
et aucun serveur n’apprend qui en fait partie.

- **Le lien :** appuie sur le nom du groupe en haut pour son lien et son code QR, et sur **Partager le lien**. Quiconque
  l’ouvre, ou scanne le code avec l’appareil photo du téléphone, choisit le nom que voit le groupe et appuie sur
  **Demander à rejoindre**. Un lien peut aussi être collé sous **Rejoindre par un lien**. Chaque membre a le lien, et
  peut le transmettre.
- **Description :** le propriétaire ou un admin l’écrit dans l’écran propre du groupe, sous **Description**, et appuie
  sur **Enregistrer** ; tous les membres du groupe la lisent.
- **Rejoindre en ton absence :** la demande attend sur ton serveur, scellée pour que seul ton téléphone l’ouvre, jusqu’à
  ce qu’Erevos soit ouvert sur ton téléphone : il regarde toutes les quelques secondes tant qu’Erevos est affiché, et
  environ chaque minute en arrière-plan. Il fait alors entrer la personne, et le groupe s’affiche sur son téléphone.
- **Qui peut entrer :** **Quiconque a le lien**, ou **Un admin les fait entrer** : alors celui qui demande attend sous
  **Demandes pour rejoindre**, que toi ou un admin appuyiez sur **Faire entrer** ou **Refuser**. Ton téléphone le fait
  quand même entrer, dès qu’il l’apprend.
- **Admins :** sous **Membres**, appuie sur **Modérer** à côté d’un membre, puis sur **Nommer admin**. Les admins
  mettent en sourdine, retirent et bannissent des membres, font entrer qui demande, et suppriment un message pour tout
  le monde ; toi seul modères les admins, et personne ne te modère.
  - **Couper micro :** son téléphone n’envoie rien dans le groupe, et aucun téléphone n’affiche de toute façon ce que le
    sien envoie. **Laisser écrire** l’annule.
  - **Retirer :** il ne lit plus rien de ce que dit le groupe à partir de là, et peut redemander à rejoindre par le
    lien.
  - **Bannir :** retiré, et ce que son téléphone demande ensuite est refusé. **Lever le bannissement**, sous **Bannis**,
    l’annule. Un bannissement arrête le même téléphone, pas quelqu’un qui revient avec une nouvelle file d’attente sur
    un serveur : contre cela, choisis **Un admin les fait entrer**, ou change le lien.
  - **Supprimer pour tout le monde :** les derniers messages sont listés en bas ; **Supprimer** en retire un du
    téléphone de chaque membre. Qui l’a déjà lu peut en avoir gardé une copie.
- **Changer le lien :** le lien et le code QR partagés jusque-là cessent aussitôt de fonctionner, et chaque membre
  reçoit le nouveau. Les demandes encore en attente sur l’ancien sont perdues.
- **Céder le groupe :** sous **Modérer** d’un membre. Son téléphone en est propriétaire à partir de là et fait entrer
  les gens, donc le lien change pour un lien sur son serveur ; tu restes admin. Si ton téléphone est perdu avant que tu
  le cèdes, personne ne peut plus faire entrer qui que ce soit, même si le groupe continue pour ceux qui en font partie.
- **Fermer le groupe** retire tous les membres. **Quitter le groupe** d’un membre demande à ton téléphone de le retirer.
- **Un groupe jetable,** pour une occasion : avant de le créer, sous **Fin**, choisissez **Après un jour**, **Après 3
  jours** ou **Après 7 jours**. Quand son temps est écoulé, l’{=Erevos} de chaque membre le supprime, chacun selon
  l’horloge de son propre téléphone, avec ses messages, photos et fichiers, la prochaine fois qu’il est ouvert, et son
  lien ne fonctionne plus. Sa fin est fixée à la création du groupe et ne change jamais. L’écran du groupe lui-même
  indique quand il prend fin. Un membre sur un {=Erevos} plus ancien le garde, et d’ici là chacun a pu en garder une
  copie ou une capture d’écran.
- **Jusqu’à 30 membres, ou 100 si tu le laisses grandir.** Un groupe créé maintenant est post-quantique et en contient 30.
  Qui demande à entrer dans un groupe plein attend, et l’écran du groupe te demande quoi faire : **Le laisser grandir**
  le porte jusqu’à 100 membres, et ce qui s’écrit ensuite n’est pas post-quantique ; **Rester post-quantique** le garde à
  30, et ceux qui attendent n’entrent pas. Pour grandir, il lui faut une réponse du téléphone de chaque membre : d’ici là,
  l’écran dit **Le groupe va grandir** et qui manque, et tu peux encore changer d’avis. Un groupe public créé avant en
  contient 100.
- **Chaque téléphone d’un groupe public a besoin de cette version d’{=Erevos}.** Les groupes faits à partir de contacts
  fonctionnent comme avant.

**Pourquoi :** seul le téléphone du propriétaire change le groupe et fait entrer les gens, si bien que les changements
ne se font jamais concurrence et qu’aucun serveur n’a à les mettre en ordre. C’est pourquoi le groupe continue sans lui,
mais personne de nouveau n’entre : cède-le avant de changer de téléphone.

### Ce qu’un groupe public révèle

> Quiconque a le lien peut lire le groupe à partir du moment où il est admis, jamais ce qui a été dit avant, et le lien
> peut être transmis : change-le pour arrêter cela.

- **Le lien** montre le nom du groupe et l’adresse de ton serveur à quiconque le voit.
- **Chaque membre voit, de chaque membre,** le nom choisi, une clé faite pour ce groupe seul, l’adresse de son serveur et
  l’identifiant d’expéditeur de sa file. La clé ne dit rien de qui il est dans ses discussions, ni des autres groupes
  dont il fait partie. La file est une file sur laquelle seuls ses groupes publics lisent, pas celle de son lien de
  contact, la même dans chacun de ses groupes publics (un {=Erevos} d’avant 2.0.0 donne celle de son lien de contact).
- **Les noms sont choisis, pas prouvés :** n’importe qui peut s’appeler n’importe comment. Le début de la clé de chaque
  membre s’affiche à côté du nom, et le propriétaire et les admins sont marqués.
- **Tout ce qui est dit peut être copié** par n’importe qui dans le groupe : le chiffrement de bout en bout tient les
  serveurs à l’écart, pas les membres.
- **Les serveurs** ne lisent rien et n’apprennent rien de qui est dans le groupe. Le tien voit des demandes arriver à la
  porte du groupe, combien et quand, pas de qui. Les membres peuvent remplir la file des uns des autres de ce qui ne
  peut pas être lu, jusqu’à ce que le serveur accepte.

## Les canaux et le mur {#channels}

Le **Mur**, à côté de **Discussions** en haut de l’écran d’accueil, montre deux choses et rien d’autre : ce qu’écrivent les
canaux que tu suis, et ce que tes proches écrivent pour toi. Il est à part de tes discussions, compte lui-même ses nouveautés,
et ne sonne pas, sauf si tu le demandes pour un canal. **Tout**, **Canaux** et **Mes proches** choisissent ce que tu vois.

- **Écris à tes proches :** touche **Quoi de neuf ?**, écris, ajoute des photos si tu veux, et choisis **Qui le voit** : tous
  tes contacts, une de tes listes, ou des personnes de ton choix. Chacun le reçoit comme un message chiffré à lui, et ne voit pas
  qui d’autre l’a reçu. Les cœurs et les réponses n’arrivent qu’à toi. Il disparaît de chaque téléphone après 1, 7 ou 30 jours,
  selon ton choix, ou jamais. Une personne pour qui tu parais hors ligne apprend que tu as vu sa publication quand tu lui écris.
- **Mes proches** contient tes listes, par exemple Famille. Elles ne sont que sur ce téléphone, et personne ne sait qu’il est
  dans l’une d’elles. Là aussi, tu peux ne plus voir les publications de quelqu’un, sans que rien ne l’en informe.
- **Suis un canal :** ouvre son lien, ou scanne son code QR. Avant de le suivre, Erevos montre ce que c’est. Dans un canal privé,
  les autres lecteurs ne te voient pas, et son propriétaire voit un lecteur sans nom, sauf si tu en donnes un. **Avec le son**, en
  bas du canal, te prévient de chaque nouvelle publication ; sinon le canal reste silencieux.
- **Crée le tien :** **Canaux** → **Crée ton propre canal**. Toi seul y écris. Choisis qui entre : **Toute personne qui a le
  lien**, **Les personnes que j’accepte**, ou **Tout le monde, en public**. Un nouveau lien annule l’ancien, et tu peux retirer un
  lecteur.
- **Les canaux privés** ont jusqu’à 100 lecteurs, et chaque publication est chiffrée pour chacun séparément, post-quantique
  comme dans tes discussions. Le serveur ne lit rien et personne ne lui dit que c’est un canal, même s’il peut le deviner.
  Ceux qui arrivent plus tard voient les 10 dernières publications, si tu le permets.
- **Les canaux publics** sont dans une liste sur le serveur, où tout le monde les trouve avec **Trouver des canaux**. **Ils ne sont
  pas chiffrés : le serveur et tout le monde peuvent les lire.** Chaque publication est signée : personne, pas même le serveur, ne
  peut écrire au nom du canal ni changer un mot. La recherche se fait sur ton téléphone, et le serveur n’apprend pas ce que tu as
  cherché. Tu vois à peu près combien le lisent, jamais qui. Ils n’ont ni réponses ni cœurs.
- **Le signaler**, dans le menu d’un canal public, prévient la personne qui gère le serveur, sans ton nom. Elle peut retirer un
  canal. Sur ton propre serveur, les canaux publics sont coupés jusqu’à ce que tu les ouvres.

> Une publication supprimée quitte les téléphones qui l’ont reçue dès qu’ils ouvrent {=Erevos}, mais qui l’a lue a pu la copier. Le
> mur est sur le téléphone qui porte l’espace, pas encore sur ses appareils liés, et ne montre jamais rien des discussions cachées.
> Il faut cette version d’{=Erevos} des deux côtés.

## Comment Erevos choisit le chemin {#paths}

Quand tu envoies un message, Erevos choisit le chemin tout seul :

1. **Son téléphone est proche** (le haut de la discussion indique **À proximité**) : il part par la liaison à proximité,
   et aussi par le serveur quand il y en a un.
2. **Sinon, avec un serveur :** il passe par le serveur, et un message court part aussi vers les téléphones {=Erevos} reliés
   à proximité, si bien que le sien peut répondre à proximité s’il est l’un d’eux. Si le serveur est injoignable, c’est
   cette copie qui compte, et ces téléphones la portent aussi au serveur de ton contact, comme dans [Discuter avec un
   téléphone à proximité](#nearby).
3. **Sinon, sans serveur,** il va vers les téléphones {=Erevos} reliés à proximité, comme à l’étape 2.
4. **Et par LoRa,** quand une radio est configurée et que le serveur n’a pas pu prendre un texte, comme dans [Par une
   radio LoRa](#lora). Sans aucun moyen, le message attend, marqué **En attente**, et part tout seul dès qu’il y en a
   un, comme dans [Envoyé, arrivé et lu](#relay) ; une ligne sous la discussion dit pourquoi.
5. [~] **Et par SMS,** en tout dernier, quand tu l’as activé pour ce contact et que rien d’autre n’a pris un texte,
   comme dans [SMS](#sms).

Tous les chemins sont chiffrés de bout en bout : aucun serveur ni aucun téléphone entre les deux ne peut lire ce que tu
envoies.

**Voies**, dans **Réglages** → **Serveur et réseaux**, montre chaque voie d’un coup d’œil. Tout en haut, il dit en un mot si tes messages partent maintenant : **Envoi actif** ; **Connexion…**, tant que le serveur est interrogé pour la première fois ou que Tor démarre ; **En attente**, quand une voie est activée mais n’atteint personne pour l’instant ; ou **Pas de connexion**, quand aucune voie n’est activée. Quand quelque chose les retient, **Que faire d’abord** dit quoi, avec un bouton vers l’endroit où cela se fait : configurer un serveur quand rien ne prend les messages, ou vérifier l’internet du téléphone quand le serveur ne répond pas{~, ou faire d’Erevos l’app SMS quand le SMS est activé mais qu’Erevos n’est pas l’app SMS}. Ensuite, il dit combien de tes messages attendent de partir, avec un point orange pour chacun, et montre une carte pour le serveur, Nostr, les téléphones à proximité, LoRa{~, les SMS} et Tor, chacune avec son état et une ligne dessous, pleine quand la voie fonctionne, pâle quand elle est activée mais n’atteint personne pour l’instant, et en tirets quand elle est désactivée. La carte des téléphones à proximité nomme ceux de tes contacts qui sont proches maintenant{~ ; celle des SMS, ceux pour qui il est prêt et ceux qu’il n’atteint pas, sans numéro associé}. Une carte ouvre les réglages de sa voie. Seul l’espace ouvert s’y affiche, jamais les discussions cachées ni leurs contacts. Sur l’accueil, la ligne sous la barre du haut est aussi **Voies**, dès qu’un serveur est réglé : un point pour chaque voie, le mot, et combien de tes messages attendent ; un toucher l’ouvre. Quand le serveur est injoignable un moment, un bandeau sous cette ligne le dit : **Seuls les textes partent pour l’instant**, avec les voies qui les prennent encore, car les photos, fichiers et messages vocaux attendent le serveur ; ou **Rien ne part pour l’instant**. Quand il répond à nouveau, **Tout repart** s’affiche quelques secondes. Un toucher sur le bandeau ouvre **Voies**, et **✕** le masque jusqu’à ce qu’il dise autre chose.

| Ligne sous la discussion | Que faire |
| --- | --- |
| **Envoyé à proximité, chiffré de bout en bout.** | Rien : son téléphone est proche et l’a reçu. |
| **Envoyé par le serveur, chiffré de bout en bout.** | Rien : il est en route. |
| **Envoyé aux téléphones {=Erevos} à proximité, chiffré de bout en bout, car le serveur était injoignable.** | Il n’arrive que si l’un d’eux est le sien : attends **✓✓**, ou vérifie le serveur. |
| **… Si le sien n’en fait pas partie, ils le remettent à son serveur dès qu’ils ont internet, et ce téléphone aussi.** | Rien : il arrive dès que l’un d’eux, ou ce téléphone, atteint internet. Attends **✓✓**. |
| **Envoyé par LoRa, chiffré de bout en bout, car le serveur était injoignable.** | Il arrive si son {=Erevos} a une radio sur le même mesh, à portée : attends **✓✓**, ou vérifie le serveur. |
[~] | **Envoyé par SMS, chiffré de bout en bout, car rien d’autre ne pouvait le prendre.** | Rien : ça coûte des SMS, et l’opérateur voit que tu as écrit à son numéro. **✓✓** arrive dès que le serveur ou Nostr sont joignables. |
| **En attente. Le serveur est injoignable (ou Il n’y a pas de serveur), et son téléphone n’est pas à proximité.** | Rien : il part tout seul dès que le serveur ou son téléphone à proximité peut le recevoir, puis affiche **✓**. Sans serveur, remplis son adresse, comme dans [Discuter par un serveur](#relay), ou approche-toi de son téléphone. |
| **En attente. Il est trop long pour LoRa.** | Rien : il part dès que le serveur ou son téléphone à proximité peut le recevoir. Ou envoie-le en parties plus courtes. |
[~] | **En attente. Il est trop long pour un SMS.** | Rien : il part dès que le serveur ou son téléphone à proximité peut le prendre. Ou envoie-le en parties plus courtes. |
| **Non envoyé. Le serveur n’a plus la file d’attente de ce contact.** | Demande-lui de t’écrire, ou son nouveau lien de contact. |
| **Cette version ne peut pas chiffrer, donc les discussions par le serveur sont désactivées.** | Recompile l’app : cette version est plus ancienne que son chiffrement. |

**Ton réseau,** en bas de **Voies**, compte ce qui est parti et arrivé par chaque voie depuis l’ouverture de l’espace : le serveur, Tor, Nostr, les téléphones proches et LoRa. C’est
gardé en mémoire seulement et ne dit rien de pour qui c’était.

## Erevos sur tes propres serveurs {#own-servers}

Erevos n’a pas besoin des serveurs de celui qui le fait. Ceux de LPHL sont seulement ce qu’il propose d’abord : pour chaque chose ci-dessous tu peux utiliser le tien, depuis l’app, sans rien installer d’autre sur le téléphone.

- **Messages, photos et fichiers :** ils attendent, chiffrés de bout en bout, sur un petit serveur. Pour utiliser le tien, ou celui de ton groupe : dans **Ajouter un contact**, **Je n’ai pas d’invitation**, puis **J’ai mon propre serveur**, et écris son adresse et le code qu’on t’a donné. Plus tard, ces deux-là sont l’adresse du serveur et le jeton sous **Pour les utilisateurs avancés**.
- **Appels :** rien de plus à régler. Le serveur d’appels vient avec ton serveur : avec ton propre serveur, un appel passe donc aussi par ton serveur, là où il ne passe pas directement de téléphone à téléphone (voir [À quel point es-tu visible ?](#direct)).
- **Sauvegardes :** dans **Sauvegardes**, **Aussi vers un serveur** envoie chaque sauvegarde, chiffrée, dans un dossier sur un serveur de ton choix, comme ton propre Nextcloud. Voir [Sauvegardes](#backup).
- [~] **La Collection :** dans ses réglages, **Aussi sur un serveur WebDAV** garde ses fichiers chiffrés sur un serveur de ton choix. Voir [Collection](#collection).
- **Modèles de voix et de traduction :** là où Erevos demande à les télécharger, **Télécharger depuis un autre serveur…** prend un dossier web à toi qui contient les mêmes fichiers. Erevos vérifie chaque fichier et refuse celui qui a été modifié.
- **Aucun serveur :** **Commencer sans serveur**, sur le même écran. Les textes passent alors par des serveurs Nostr publics, ou directement entre des téléphones proches. Voir [Sans aucun serveur](#nostr).

**Ce qui atteint encore LPHL :** seul un téléphone dont le serveur est celui de LPHL demande au serveur web de LPHL, une fois par jour, si une nouvelle version est sortie (voir [Prévenu quand une nouvelle version sort](#updates)) ; **Rechercher des mises à jour** demande à GitHub. {~Un lien de contact pour un site web et une invitation par SMS ouvrent|Un lien de contact pour un site web ouvre} une page sur le serveur web de LPHL, qui ne reçoit rien de ce que dit le lien : cette partie ne quitte jamais le téléphone. Les mêmes pages sur un autre serveur sont lues aussi, quand tu les colles ou les scannes.

**Pour installer un serveur toi-même :** voir [Faire tourner ton propre serveur](#own-relay), juste après.

## Faire tourner ton propre serveur {#own-relay}

Un serveur que tu fais tourner toi-même est le plus sûr, car celui qui fait tourner un serveur voit qui s’y connecte. Le
code source contient tout dans \`deploy/relay\`.

- **Sur ton propre réseau :** fais tourner le serveur sur un ordinateur, ouvre le port 7879 dans son pare-feu, et tape
  \`ws://<son adresse>:7879\` sur chaque téléphone. Referme le port quand tu as fini.
- **Sur internet :** un serveur (VPS) sous Debian 12 ou Ubuntu 22.04 ou plus récent, un nom de domaine (ou un nom
  \`sslip.io\` gratuit) et les ports 80 et 443 ouverts. Une seule commande installe le serveur derrière Caddy, avec un
  certificat de Let's Encrypt et un jeton aléatoire. Chaque téléphone utilise alors \`wss://<ton domaine>\` et ce jeton.
  La même commande installe le serveur d’appel pour les appels, qui a aussi besoin du port 3478 et des ports UDP 50000 à
  50999 ouverts.

Les files d’attente et les messages en attente sont gardés sur le disque du serveur, de même que les morceaux chiffrés
des photos et des fichiers jusqu’à ce qu’ils soient pris (1024 Mo ensemble au plus), si bien qu’un redémarrage ne perd
rien, et aucune requête n’est journalisée. Les messages envoyés pour plus tard y sont aussi gardés jusqu’à leur heure,
10 000 ou 256 Mo au plus : le serveur voit quand chacun doit partir, pas ce qu’il dit.

**Pourquoi :** ce que le serveur garde a des limites, si bien que les téléphones qui l’utilisent ne peuvent pas remplir
son disque ni sa mémoire.

**Sa propre clé :** le fichier de clé du serveur (\`EREVOS_RELAY_KEY\`, que la commande unique met en place) est ce qu’il
prouve à chaque connexion, si bien que les téléphones le reconnaissent à cette clé plutôt qu’à son certificat (voir [La
clé propre du serveur](#relay)). Garde ce fichier, dans ses sauvegardes aussi : avec un nouveau, chaque téléphone qui
connaissait l’ancienne clé refuse le serveur jusqu’à ce que quelqu’un y appuie sur **Il a une nouvelle clé**.

**Invitations :** le serveur peut laisser chaque téléphone avoir son propre jeton, dans un fichier de jetons, puis
laisser ces téléphones en inviter d’autres, chaque invitation pour un téléphone (voir [Invitations au serveur](#relay)).
Active-le avec \`EREVOS_RELAY_INVITES=on\` à côté de \`EREVOS_RELAY_TOKENS\` ; le serveur écrit alors lui-même les lignes
des téléphones invités dans ce fichier, avec qui les a invités et quand, et retirer une ligne coupe ce téléphone, lui
seul : les téléphones qu’il a invités gardent les leurs, donc pour les couper aussi, supprime chacune de leurs lignes
(chacune dit qui l’a invité). Il laisse entrer 100 téléphones par invitation au plus (\`EREVOS_RELAY_MAX_INVITED\`).
\`erevos-relay free-line NAME\`, lancé avec le serveur arrêté, fait d’une ligne l’une des tiennes : le téléphone qui l’a
invitée ne peut plus la reprendre, et elle ne compte plus parmi les 100. Un téléphone qui vient avec le jeton du serveur
(\`EREVOS_RELAY_TOKEN\`) demande une fois une ligne à lui, que le serveur ajoute comme l’une des tiennes, en notant qu’il
est venu avec le jeton du serveur et quand, 50 par jour au plus : tu peux ainsi distribuer ce jeton, supprimer la ligne
de n’importe quel téléphone, puis changer le jeton sans couper les autres. \`deploy/relay/README.md\` explique comment.

**Connexion :** avec un fichier de jetons, le serveur peut aussi laisser des téléphones se connecter avec un fournisseur
OpenID Connect, comme Authentik, pour obtenir un jeton à eux, et vérifie chaque compte toutes les heures, retirant ses
téléphones après 3 jours sans réponse et deux vérifications de plus de chaque téléphone qui échouent à une heure
d’intervalle (voir [Se connecter au serveur](#relay)). Un navigateur peut lancer 10 connexions par minute. Avec
\`EREVOS_RELAY_OIDC_GROUP\`, seuls les comptes de ce groupe le peuvent. Il faut un client chez le fournisseur, quelques
réglages, et \`/signin/\` transmis au serveur en HTTP simple : \`deploy/relay/README.md\` explique comment.

> Ne publie jamais le jeton là où d’autres peuvent le lire. Celui qui fait tourner le serveur voit les adresses IP qui
> se connectent, les identifiants des files d’attente, et quand et combien arrive. Il ne peut pas lire les messages, qui
> sont chiffrés de bout en bout.

## Serveur d’attache {#home-relay}

Sous **Réglages** → **Serveur et réseaux** → **Serveur d’attache**, un espace peut avoir un second serveur avec sa propre
file d’attente : un serveur à la maison, sur un Raspberry Pi ou un vieil ordinateur, ou tout autre serveur en qui tu as
confiance. C’est facultatif.

- **Ce qu’il fait :** ton lien de contact et chaque message indiquent cette file à côté de ton serveur. Tant que ton
  serveur est injoignable, tes contacts écrivent là, et Erevos prend ce qui y arrive à chaque passage. Ce que tu envoies
  passe par lui quand ton propre serveur est en panne.
- **Comment le configurer :** fais tourner un serveur comme dans [Faire tourner ton propre serveur](#own-relay), tape son
  adresse (et son jeton, s’il en a un) et choisis **Enregistrer**. Tes contacts l’apprennent par ton prochain message,
  ou par ton nouveau lien de contact.
- **Ce qu’il voit :** ce que voit ton serveur, l’adresse de ce téléphone quand il prend des messages (mais pas quand il
  est joint seulement par Tor), et quand et combien arrive. Les discussions masquées ne l’utilisent pas.
- **Seulement par Tor :** un interrupteur pour chaque serveur d’attache. Ce serveur ne voit jamais l’adresse de ce
  téléphone, quel que soit le réglage de Tor pour le reste. Sans jeton tapé, il donne un jeton contre un coupon : ton
  serveur, celui de l’espace, signe le coupon en aveugle, si bien qu’aucun des deux serveurs ne peut savoir à qui est le
  jeton. Le coupon est pris jusqu’à une heure après sa signature, à un moment au hasard, si bien que les heures vues par les deux
  serveurs ne correspondent pas, et le jeton vient du serveur d’attache dans l’heure. Le jeton dure 90 jours, et Erevos
  prend de lui-même un nouveau coupon un jour au hasard entre le jour 30 et le jour 60. Une limite : avec peu de téléphones sur un serveur, qui gère les
  deux pourrait encore deviner par les heures seules. Ainsi, deux espaces (voir [Second mot de passe](#second)) peuvent
  chacun utiliser le serveur de l’autre comme serveur d’attache, et aucun serveur ne les relie. Les deux serveurs doivent
  avoir les coupons activés, et il faut une version avec Tor, sur Android (voir [Par Tor](#tor)).
- **Automatiquement depuis ton serveur :** un interrupteur, allumé sauf si tu l’éteins, sur tous les appareils. Quand
  ton serveur nomme un serveur apparié avec lui (son opérateur le règle), un espace sans serveur d’attache prend
  celui-là de lui-même, avec son jeton venu d’un coupon : rien à taper, et rien à faire quand ton serveur en nomme un
  autre. Il est joint comme l’espace joint ton serveur : directement en **SPEED** et **ANONYMOUS**, et seulement par
  Tor en **INVISIBLE** (voir [À quel point tu es visible](#direct)). Directement, ce serveur voit aussi l’adresse de
  cet appareil, et le coupon est signé et pris aussitôt, si bien que qui gère les deux serveurs pourrait savoir que
  c’est le même appareil. Pour l’éviter, active **Seulement par Tor** (Android) pour ce serveur : Erevos abandonne
  alors sa place là-bas, avec ce qui y attend encore, et en prend une nouvelle par Tor, ce qui peut prendre jusqu’à un
  jour. Si tu choisis INVISIBLE plus tard, l’adresse est cachée à partir de là, mais la place reste la même. La
  version 3.0.2 (Lite 3.2.2) a allumé l’interrupteur une fois dans chaque espace, même là où il était éteint ; un
  espace qui l’utilisait déjà par Tor reste ainsi. L’éteindre lâche le serveur d’attache qu’il a pris, et retirer le
  serveur d’attache à la main le désactive pour cet espace ; un serveur d’attache que tu as tapé toi-même reste tel
  quel. Les emplacements masqués n’en prennent jamais ainsi. Si tes discussions masquées utilisent ce même serveur,
  éteins-le ou choisis-en un autre pour elles : un serveur qui verrait les deux files pourrait les relier.
- **Pour les discussions masquées :** chaque emplacement masqué peut avoir son propre serveur d’attache, sous **Pour les
  utilisateurs avancés** sur son écran sans discussion choisie, tant qu’il est ouvert. Il est gardé avec cet emplacement
  seul, scellé avec son code PIN, si bien que l’espace n’en sait rien, et il est consulté tant que l’emplacement est
  ouvert. Utilise un autre serveur que celui de l’espace : un même serveur qui verrait les deux files les relierait.

**Plus d’un :** **Ajouter un autre serveur d’attache** en donne jusqu’à deux de plus, chacun avec sa propre file, par
exemple un à la maison et un chez un ami. Vos contacts les essaient dans l’ordre affiché, et Erevos prend ce qui arrive
sur chacun. Votre lien de contact ne nomme les autres que tant qu’il reste assez court pour un code QR ; le reste
parvient à vos contacts avec votre prochain message. Un contact avec un {=Erevos} plus ancien n’utilise que le premier.

## VPN de l’application {#vpn}

Dans **Réglages** → **Serveur et réseaux** → **VPN de l’application**, Erevos envoie ce qu’il envoie par ton propre
fournisseur de VPN, pendant que le reste du téléphone continue comme avant : pas besoin de VPN pour tout le
téléphone, et celui que tu as peut-être déjà n’est pas remplacé. Les serveurs voient alors l’adresse du VPN, pas la
tienne. Un seul réglage pour toute l’application : chaque espace, et ses discussions cachées, prennent le même
chemin. Il est désactivé tant que tu ne le règles pas.

1. Touche **Choisir un fichier .conf** ou **Scanner un code QR** : ton fournisseur de VPN donne une configuration
   WireGuard sous forme de petit fichier ou de code QR (Proton VPN, Mullvad et d’autres ; ton propre serveur aussi).
2. Ou, sous **Proxy**, saisis l’adresse et le port d’un proxy SOCKS5 ou HTTPS, avec son nom et son mot de passe
   s’il les demande, et touche **Tester et enregistrer** : un proxy qui ne répond pas n’est pas laissé activé. **Scanner un code QR** y remplit tout depuis un lien socks5://, https:// ou ss://. Sur Android, ce peut aussi être un serveur **Shadowsocks** 2022, comme le proxy d’un serveur Erevos : son adresse, son port, son chiffrement et sa clé. Son chemin est chiffré avec la clé, et l’horloge du téléphone doit être juste à 30 secondes près.
3. Active l’interrupteur en haut. Il indique **Connecté** dès que le VPN répond.
4. Touche **Vérifier maintenant** pour voir quelle adresse voit le serveur d’appel : il ne le dit qu’après l’avoir demandé. Dans un espace où Tor est activé, il ne demande pas : là, le serveur ne voit aucune des deux adresses.

- **Jamais sans le VPN** est activé tant que tu ne le désactives pas (tant qu’aucun VPN n’est ajouté, il s’affiche désactivé et ne peut pas être changé) : quand le VPN tombe, rien ne sort, ce que
  tu envoies attend sur le téléphone, chiffré, et une bannière le dit, avec **Reconnecter**. Désactivé, Erevos
  passe directement tant que le VPN est tombé, et les serveurs voient ton adresse internet. Une chose qu’il ne retient pas : avec un fichier WireGuard qui n’envoie que certaines adresses par le VPN, les autres passent directement, comme le fichier le demande.
- **Proxy de secours :** sous WireGuard, tu peux ajouter, à côté du fichier, un proxy SOCKS5, HTTPS ou Shadowsocks
  2022, tapé ou depuis son code QR (**Scanner un code QR** dans cette carte), comme l’est le proxy d’un serveur
  Erevos. Quand le
  serveur WireGuard ne répond pas, Erevos passe par ce proxy à la place, et revient tout seul à WireGuard dès qu’il
  répond ; l’écran le dit pendant ce temps. Avec **Jamais sans le VPN** activé, rien ne passe directement même si
  les deux tombent.
  Désactivé, si un proxy Shadowsocks est joint mais ne répond rien, comme avec une mauvaise clé, rien ne sort non plus. Il n’est pas essayé avant d’être nécessaire. Sur un téléphone seulement.
- **Plus d’un :** un fichier WireGuard, un proxy et une route DNS restent enregistrés côte à côte sur le téléphone :
  ajouter l’un ne supprime pas les autres. Sous **Ce qu’Erevos utilise**, touche celui que tu veux ; les autres attendent,
  et rien ne passe par eux. **Retirer ce VPN** ne supprime que celui de l’onglet ouvert.
- **Route DNS,** sur un téléphone, pour un réseau qui ne laisse rien sortir sauf les recherches de noms : sous
  **Route DNS**, tape la zone et la clé que te donne qui tient un serveur Soar, puis touche **Tester et
  enregistrer**. Ce qu’envoie Erevos passe alors dans des questions et réponses DNS, par les serveurs de noms du
  réseau où tu es et des serveurs publics, jusqu’à ce serveur, qui l’ouvre de là. Les serveurs de noms voient
  seulement qu’un nom de sa zone est demandé ; la route est chiffrée jusqu’au serveur, reconnu par sa clé, et ce
  qu’envoie Erevos reste chiffré de bout en bout à l’intérieur. Elle est lente, pour des messages plutôt que des
  fichiers, et les appels risquent de ne pas passer. Avec **Jamais sans le VPN** activé, rien ne passe directement
  tant que la route n’atteint pas son serveur. La zone et la clé du serveur Soar d’Erevos lui-même sont déjà là.
  **Route DNS quand rien ne sort**, une fois que tu l’as permis, ouvre cette route de lui-même quand ni ton
  serveur ni Nostr ne sont joignables pendant deux minutes et que ton propre VPN n’est pas actif ; un bandeau sur
  l’accueil le dit tant qu’elle est ouverte, et elle se ferme d’elle-même dès que la voie habituelle est de nouveau
  ouverte. Jamais tant que Tor tourne, pour l’espace, une discussion ou un compte, ni avec **Jamais sans le VPN**
  activé. Elle ne s’ouvre jamais d’elle-même avant que tu l’aies permis : la première fois, l’écran d’accueil le demande et dit ce que cela coûte : un réseau qui surveille peut déduire de ces questions DNS que ce téléphone a Erevos. Ta réponse est gardée, et l’interrupteur la change.
- **Ce qui passe par lui :** les messages, les photos et fichiers, les cartes, les sauvegardes vers un serveur et
  les mises à jour. Les notifications quand Erevos est fermé, là où une application UnifiedPush les apporte, sont
  l’affaire de cette application : elle se connecte seule à son serveur, hors de ce VPN.
- **Les appels passent aussi par lui,** sur un téléphone : uniquement par le serveur d’appels, joint à travers le
  VPN, et jamais directement entre les deux téléphones, donc l’autre côté et le serveur d’appels voient l’adresse
  du VPN. Un appel peut mettre un instant de plus à se connecter. Si le serveur d’appels n’est pas joignable
  ainsi, l’appel ne se fait pas, et un appel qui arrive est noté comme manqué, avec la raison. Sur un ordinateur,
  il n’y a pas d’appels tant que le VPN est activé. {+Dans les discussions Matrix, l’appel plus ancien y passe. Element Call non : tant que le VPN est activé, il demande
  d’abord, à chaque fois, s’il faut appeler ou répondre sans le VPN, car l’autre personne et le serveur d’appel voient
  alors ta vraie adresse ; les messages restent dans le VPN. En INVISIBLE, ou avec **Jamais sans le VPN** activé,
  il n’y a aucun appel de ce genre.}
- **Tor passe aussi par lui,** sur un téléphone : dans un espace où [Tor](#tor) est activé, Tor joint son propre réseau et ses ponts par le VPN, si bien que le serveur du VPN voit seulement que tu utilises Tor. Les ponts Snowflake joignent les leurs en UDP, que ce VPN ne transporte pas, ils ne sont donc pas utilisés tant qu’il est activé, et les ponts automatiques essaient les autres chemins. Avec **Jamais sans le VPN** activé, Tor aussi attend tant que le VPN est tombé. Les téléphones à proximité, tes propres appareils sur le même Wi-Fi et LoRa
  n’utilisent pas du tout internet.
- **Appareils de la maison hors du VPN**, désactivé tant que tu ne l’actives pas, joint directement les adresses de ton
  réseau domestique : un serveur ou un disque à la maison, qu’un VPN ne peut en général pas joindre.
- **Post-quantique :** les clés propres de WireGuard ne le sont pas : qui enregistre le tunnel maintenant pourrait
  l’ouvrir avec un ordinateur quantique construit plus tard, jusqu’à ce qu’Erevos envoie dedans, chiffré à part, de
  façon post-quantique dans les discussions et les petits groupes. Un fichier avec une **PresharedKey** y mêle aussi
  cette clé. Avec un fichier de **Mullvad**, {=Erevos} convient lui-même d’une clé post-quantique avec son serveur avant
  que quoi que ce soit d’autre ne passe ; si le serveur ne répond pas en quelques secondes, le tunnel marche sans elle.
  L’écran du VPN dit ce que tu as, avec tout fournisseur, et l’accueil dit une fois pour chaque fichier quand le VPN
  s’est connecté sans clé post-quantique.
- **Sur un ordinateur**, l’application de bureau prend un proxy SOCKS5 ou HTTPS, pas encore de fichier WireGuard, et
  là rien ne contourne jamais un proxy qui ne répond pas. **Dans un navigateur**, Erevos ne peut pas se donner un
  VPN : utilise l’extension de navigateur de ton fournisseur de VPN, qui fait la même chose pour le navigateur seul.

**Pourquoi :** un VPN pour tout le téléphone y fait passer chaque application, et Android n’en permet qu’un à la
fois. Celui-ci est pour Erevos seul, il fonctionne donc à côté de n’importe quel autre, ou sans aucun. Le fichier
contient ta clé : Erevos le garde chiffré, sur cet appareil seulement, et aucune sauvegarde ne l’emporte.

## Par Tor {#tor}

Sous **Réglages** → **Serveur et réseaux** → **Tor**, **Ce qui passe par Tor** choisit lesquelles des requêtes de cet
espace vers ses serveurs passent par le réseau Tor. Chaque espace a son propre choix :

| Choix | Ce qui passe par Tor |
| --- | --- |
| **Rien** | Tant que tu ne changes rien. Le serveur et les serveurs Nostr voient l’adresse IP de ton téléphone pour tout. |
| **Messages** | Ce que tu écris, et ce qui dit quelque chose à tes contacts, comme le fait qu’un message a été lu. Les images, fichiers et messages vocaux passent en direct, ce qui est plus rapide : pour eux, le serveur voit l’adresse IP de ton téléphone. |
| **Tout** | Les fichiers aussi. Rien ne va à un serveur sans Tor. |

**Pourquoi :** un nouvel espace commence sur **Rien**, car Tor ralentit les messages ; un espace fait avant garde son
choix. Avec **Messages**, ce que tu écris est caché par Tor et ne l’attend jamais, tandis que les images, fichiers et
messages vocaux, qui sont gros, passent en direct et donc plus vite.

- **Activer Tor :** de **Rien** à **Messages** ou **Tout**, Erevos demande d’abord **Activer Tor ?** et dit que les
  messages seront plus lents ; **Annuler** garde **Rien**.

- **Une seule discussion par Tor :** dans une discussion Erevos, **Détails** → **Par Tor** envoie les messages et
  fichiers de cette discussion uniquement par Tor, sur des circuits Tor à elle, quel que soit le choix de cet espace ;
  c’est désactivé tant que tu ne l’actives pas. Le serveur ne voit alors pas l’adresse IP de ton téléphone pour cette
  discussion, et aucune sortie Tor ne la porte avec une autre discussion. C’est plus lent, et ce qui part attend
  pendant le démarrage de Tor. Les appels ne passent pas par Tor. Les discussions cachées l’ont aussi, chacune dans
  ses propres **Détails**.
  C’est pareil sur tes appareils associés : activé ou désactivé sur l’un, c’est activé ou désactivé partout. Sur un
  appareil sans Tor, comme l’application web, cette discussion n’envoie rien tant que c’est activé.
  Cela couvre aussi les textes Nostr de cette discussion et ses photos et fichiers sur des serveurs de fichiers Nostr,
  même quand le choix de cet espace est **Rien** : Tor est démarré pour eux, et rien ne part en direct. Tant que ton
  contact n’a pas écrit une première fois dans la file propre à la discussion, ses premiers messages arrivent dans la
  file de l’espace, qui est lue comme l’espace le dit. Voir [Qui voit ton adresse internet](#ip).

- **Ce qu’il cache :** le serveur ne voit plus l’adresse IP de ton téléphone, seulement une sortie Tor (ou rien, pour un
  serveur avec une adresse \`.onion\`). Ton opérateur téléphonique ou le Wi-Fi voit seulement que tu utilises Tor, pas
  quel serveur.
- **Ce qu’il coûte :** ce qui passe par Tor arrive et part plus lentement, et le premier démarrage de Tor prend un
  moment. L’écran montre où en est Tor. Pour ménager la batterie, Erevos envoie le remplissage réduit que Tor a conçu
  pour les téléphones : le remplissage que Tor envoie pour cacher quand tu parles part toutes les 9 à 14 secondes, pas
  toutes les quelques secondes, et rien n’arrive au téléphone.
- **Ce qu’il ne couvre pas :** les appels, dont le son et l’image passent directement entre les téléphones ou par le
  serveur d’appel ; les téléphones à proximité{~ et les SMS}, qui n’utilisent pas internet.
- **Sur Android seulement :** {=Erevos} sur un ordinateur et l’app web n’ont pas encore Tor, donc là, tout passe en direct.

> Avec **Messages**, un message n’attend jamais Tor : un message que Tor n’a pas pu porter au serveur part aussitôt en
> direct, de même que les messages pendant que Tor démarre, ou pendant une minute après qu’il n’a pas pu joindre le
> serveur ; puis Tor est réessayé. Avec **Tout**, rien ne va à un serveur sans Tor : quand Tor ne peut pas joindre le
> serveur, le message attend et est réessayé ; Erevos ne se rabat jamais tout seul sur ta propre connexion.

### Ponts

Là où Tor lui-même est bloqué, **Ponts** sur le même écran permet à Tor de joindre son réseau par des ponts. C’est
**Aucun pont** tant que tu ne choisis pas, chaque espace a le sien, et cela ne compte que tant que quelque chose passe
par Tor.

| Choix | Ce que c’est |
| --- | --- |
| **Automatique** | Erevos essaie les moyens tour à tour jusqu’à ce que Tor se connecte : en direct, les ponts obfs4, Snowflake, puis tes propres lignes, si tu en as. Il retient pendant 30 jours celui qui a marché en Wi-Fi et en données mobiles, et l’essaie en premier ; sur un autre réseau, il cherche à nouveau. Avec **Mon réseau est surveillé** activé, il n’essaie jamais en direct, et le réseau ne voit qu’un pont. |
| **obfs4** | Les ponts obfs4 fournis avec Tor Browser. Pour qui surveille le réseau, Tor ressemble à des octets aléatoires. Un censeur qui les connaît peut les bloquer. |
| **Snowflake** | Par les navigateurs de bénévoles, via WebRTC, comme un appel vidéo. Pour en trouver un, Erevos interroge le broker de Snowflake à travers un CDN, derrière le nom d’un autre site, et des serveurs STUN indiquent au téléphone sa propre adresse : ils voient cette adresse, jamais tes messages. Plus lent, et difficile à bloquer. |
| **Les miens** | Des lignes de pont de bridges.torproject.org, de bridges@torproject.org par e-mail, ou de @GetBridgesBot sur Telegram, collées une par ligne ; puis appuie sur **Utiliser ces ponts**. Les ponts obfs4, Snowflake, WebTunnel, meek et les ponts simples fonctionnent. |

- **Seulement par eux :** avec des ponts, Tor ne va jamais directement à ses relais. Quand aucun pont ne répond, avec
  **Tout**, les messages attendent, comme quand Tor ne peut pas joindre le serveur ; avec **Messages**, ils vont au
  serveur sans Tor jusqu’à ce qu’un pont réponde. Les lignes qui ne sont pas des ponts ne sont pas prises, et Tor reste
  désactivé.
- **Vérifier ma connexion**, en dessous, dit si Tor se connecte, et par quel moyen, jamais l’adresse du téléphone.
  Avec **Automatique**, il cherche à nouveau depuis le début.
- **Les changer** pendant que Tor tourne ferme ses connexions et les refait de la nouvelle façon.
- **Sur Android seulement :** l’app embarque lyrebird, le programme de Tor lui-même pour obfs4, Snowflake, WebTunnel et
  meek. Un ordinateur et l’app web n’ont pas encore Tor, donc pas de ponts non plus.

## Par Nostr {#nostr}

Sous **Réglages** → **Serveur et réseaux** → **Nostr**, **Les textes par Nostr** est sur **Activé** tant que tu ne le
changes pas. Alors ce que tu écris à un contact dont l’{=Erevos} lit aussi sur Nostr passe d’abord par tes serveurs : ton
serveur, puis les serveurs d’attache de ton contact, puis ton serveur d’attache ; et par des serveurs Nostr publics seulement
quand aucun ne l’a pris. Chaque espace a son propre choix, et ses propres serveur Nostr.

- **Comment c’est scellé :** chiffré de bout en bout comme toujours, puis scellé une fois de plus pour une clé que ton
  contact a donnée à cette discussion seule, et signé par une clé faite pour ce seul texte (un gift wrap NIP-59). Les
  serveurs Nostr voient que quelqu’un a écrit à une clé qui ne nomme personne, quand, et quelle taille ; pas qui l’a
  écrit, ni à qui. Ton serveur ne voit pas ce qui est passé par là.
- **Ce que les serveurs Nostr peuvent savoir :** ton téléphone demande à chacun d’eux toutes ses clés à la fois :
  un serveur peut savoir que ces clés sont lues ensemble. Via Tor, jamais d’où : chaque serveur est joint par ses propres
  circuits Tor, si bien qu’aucune sortie Tor ne porte ce qui va à deux d’entre eux, et aucune ne peut savoir que c’est le
  même téléphone. Avec **Rien**, cela va en direct, donc ils voient l’adresse IP de ton téléphone, mais toujours pas qui
  écrit à qui. Certains serveurs refusent certaines sorties Tor, et certaines sorties ne peuvent pas joindre un serveur :
  après un tel échec, l’essai suivant passe par une autre sortie.
- **Comment cela passe :** avec **Rien**, les textes vont en direct aux serveurs Nostr. Avec **Messages**, via Tor une
  fois Tor prêt, et par ton serveur pendant que Tor démarre. Avec **Tout**, seulement via Tor. Quand la voie change, les
  connexions Nostr se ferment et se rouvrent par la nouvelle voie.
- **Nostr par Tor :** sur l’écran **Nostr**, **Nostr par Tor** est sur **Désactivé** tant que tu ne l’actives pas.
  **Activé**, Erevos joint les serveurs Nostr et les serveurs de fichiers Nostr uniquement par Tor et démarre Tor pour
  cela, même quand le Tor de l’espace est sur **Rien** ; un texte qui part là-bas attend pendant le démarrage de Tor.
  Cela ajoute seulement Tor : avec Tor activé pour l’espace, Nostr passe par Tor quoi que dise ce réglage, et une
  discussion réglée sur **Par Tor** passe par Tor quoi que dise ce réglage. Voir [Qui voit ton adresse internet](#ip).
- **Les serveurs :** relay.damus.io, nos.lol et relay.primal.net tant que tu ne les changes pas ; tu peux ajouter les
  tiens, cinq au plus. Tes contacts apprennent les serveurs sur lesquels tu lis, et t’y écrivent ; un serveur qui prend un
  texte suffit.
- **Ce qui reste sur ton serveur :** les appels, réactions, et les marques qu’un message est arrivé ou a été lu ; et ce que tu écris à des contacts dont l’{=Erevos} ne lit pas sur Nostr. Les images, fichiers et messages vocaux passent par ton serveur quand il y en a un entre vous ; sans serveur entre vous, ils passent aussi par Nostr (voir Sans aucun serveur), et aussi ce qui établit un appel, avec **SPEED**.
- **Par où il est passé :** appuie longuement sur un message : son menu dit **Envoyé par Nostr** ou **Arrivé par Nostr**
  quand un serveur Nostr l’a pris. Désormais il dit aussi **Envoyé par le serveur**, **Arrivé par le serveur**, **Envoyé à
  son téléphone proche**, **Arrivé d’un téléphone proche** ou **Envoyé par LoRa** ; un message plus ancien ne dit rien.
  La note sous les messages dit aussi **Envoyé par Nostr**. Deux téléphones côte à côte se donnent d’abord les textes à
  proximité, puis par les serveurs ; Nostr ne porte un texte que quand les serveurs ne l’ont pas pris.
- **Ce que les serveurs ont fait en dernier :** l’écran **Nostr** montre, pour chaque serveur, s’il a pris le dernier texte
  qu’on lui a donné et combien de secondes après, ou pourquoi pas, et si ton téléphone y lit. C’est gardé sur ce
  téléphone seulement, jusqu’à la fermeture d’Erevos. Un texte n’attend jamais les serveurs Nostr tant que tes serveurs le
  prennent.
- **Sur un ordinateur, dans l’app web et sur Sailfish OS :** il n’y a pas Tor, donc Erevos joint les serveurs Nostr
  directement, comme il joint ton serveur, et ils voient l’adresse internet de cet appareil ; il y lit tant qu’Erevos
  est ouvert. Avec **Tout** pour l’espace, ou **Nostr par Tor** activé, comme la sauvegarde d’un téléphone peut
  l’apporter, il n’en joint aucun là, et l’écran **Nostr** le dit.

**Pourquoi :** les serveurs Nostr sont publics, donc, quand Tor est activé pour l’espace, Erevos les joint via Tor, et ils
n’apprennent jamais où est ton téléphone ; avec **Rien**, il les joint en direct. Seuls les textes y vont, comme
secours de tes serveurs : un texte qui y est allé repasse par ton serveur s’il n’arrivait pas, alors que les marques qu’un
message est arrivé ou a été lu n’en auraient aucun, et un message envoyé pour plus tard a besoin de ton serveur pour le
garder jusqu’à son heure. Sans serveur entre vous, les images, fichiers et messages vocaux y vont aussi (voir Sans aucun
serveur).

> Un texte passé par Nostr repasse par ton serveur si le téléphone de ton contact ne dit pas dans les cinq minutes qu’il
> est arrivé, et ton contact le voit une fois. Quand ni tes serveurs ni aucun serveur Nostr ne le prennent, il attend et
> repart, comme tout message.

- **Discussions masquées :** elles lisent aussi sur Nostr, tant qu’elles sont ouvertes, et fermées aussi tant que
  **Recevoir une fois fermées** est activé pour elles et que l’espace est ouvert (voir [Discussions masquées](#hidden)).
  Fermées, elles affichent quand même « Nouveau message » : avec chaque texte par Nostr, ton contact envoie aussi à ton
  serveur une sonnette, un message qui ne dit rien, que ton serveur compte comme un message, comme avant. Sans serveur,
  leur lien de contact et leur code QR disent où elles lisent sur Nostr, avec une clé de cet emplacement seul, et les
  textes, les réactions et les marques qu’un message est arrivé y vont, comme depuis un téléphone sans serveur.

### Sans aucun serveur {#nostr-only}

Un téléphone sans serveur, sans invitation et sans compte LPHL peut quand même commencer : son lien de contact et son
code QR disent où il lit sur Nostr, et cela suffit pour parler.

- **Pour commencer :** dans **Ajouter un contact**, sous **Pour les utilisateurs avancés**, appuie sur **Commencer sans serveur**, puis sur **Afficher mon code QR** ou **Partager mon lien de contact**, et donne-le à quelqu’un qui
  utilise {=Erevos}. Celui qui l’ajoute t’écrit par Nostr, et apparaît comme une demande de message, que tu acceptes. Tu
  peux aussi ajouter son lien ou son code QR, de la même façon.
- **Ce qui passe :** les textes, stickers, réactions, modifications, et les marques qu’un message est arrivé ou a été lu, tout par Nostr ; et les photos, fichiers et messages vocaux. Un message vocal passe en wraps comme un texte. Une photo jusqu’à 3 Mo passe en morceaux de 32 Ko, un wrap chacun, envoyés avant le message qui la propose ; l’autre téléphone les garde, chiffrés avec le reste de l’espace ou des discussions masquées pour lesquels ils sont venus, jusqu’à ce que tous soient arrivés, quatre jours au plus. Une photo plus grande, une vidéo ou tout autre fichier, jusqu’à 20 Mo, passe en un seul blob, chiffré sur le téléphone, vers un serveur de fichiers Blossom (blossom.primal.net, blossom.band ou nostr.download), via Tor comme le dit le choix Tor de l’espace (en direct avec **Rien**) : le serveur ne garde que ce qu’il ne peut pas lire. Les groupes ont besoin d’un serveur, ou de l’autre téléphone à proximité. Les appels sont établis par Nostr et passent directement de téléphone à téléphone avec **SPEED** (voir [À quel point es-tu visible ?](#direct)) ; avec **ANONYMOUS**, ils ont besoin d’un serveur ou de l’autre téléphone à proximité, et avec **INVISIBLE** il n’y en a pas. Les discussions masquées fonctionnent ainsi aussi, par Nostr seulement, mais un appel y a besoin d’un serveur ou de l’autre téléphone à proximité (voir [Discussions masquées](#hidden)).
- **Quand il n’arrive pas :** les serveurs Nostr gardent un texte deux jours. Tant que le téléphone de ton contact n’a pas
  dit qu’il est arrivé, Erevos le lui redonne une fois par jour, pendant deux semaines.
- **Un serveur tout seul :** quand ton contact a un serveur qui lui permet d’inviter, son {=Erevos} envoie tout seul au tien
  une invitation à celui-ci, une fois, dans la discussion, que vous vous soyez rencontrés par Nostr ou à proximité, par
  Bluetooth, Wi-Fi ou un code QR. Ton téléphone la prend tout seul (avec **ANONYMOUS** ou **INVISIBLE**, il
  demande d’abord, car son serveur voit alors ton adresse internet), et à partir de là les groupes fonctionnent aussi, et
  les appels aboutissent depuis n’importe quel réseau, avec tout le monde. Elle compte comme l’une de ses invitations,
  et dès que tu as rejoint son serveur, sa discussion avec toi le dit, avec **Reprendre** sous cette ligne. Quelqu’un
  dont tu n’as pas accepté la demande de message ne choisit aucun serveur pour toi : son invitation attend que tu
  l’acceptes, une semaine au plus.
- **Un {=Erevos} plus ancien** ne lit pas la partie Nostr d’un lien : il te joint à proximité seulement, jusqu’à ce que tu
  aies un serveur.

**Pourquoi :** Nostr n’est que la porte d’entrée. Personne n’a besoin d’une invitation pour commencer, et dès que l’un
de vous a un serveur, celui-ci porte ce qui est trop gros pour Nostr.

## À quel point es-tu visible ? {#direct}

**À quel point es-tu visible ?** est en haut des **Réglages**, sous la recherche : trois choix pour savoir qui voit
l’adresse internet (adresse IP) de ton téléphone, qui montre à peu près où est le téléphone, et sur quel réseau. Chaque
espace a le sien, et un espace est en **SPEED** jusqu’à ce que tu en choisisses un autre, sauf si Tor y est activé. **Ce
que ça change**, en dessous, ouvre leur écran, qui dit ce que dit cette section. Les messages sont chiffrés de bout en
bout avec les trois.

- **SPEED :** les serveurs et tes contacts voient ton adresse. Erevos ne demande pas avant ce qui suit : il le fait tout
  de suite. Les appels et les appels vidéo avec un contact passent directement de téléphone à téléphone là où c’est
  possible, le plus vite, et par un serveur d’appel là où ça ne l’est pas ; quand aucun serveur n’est entre vous deux,
  l’appel est établi par Nostr. Les appels de groupe ne passent pas directement par internet : ils passent par le
  serveur d’appel, ou entre téléphones sur le même Wi-Fi.
- **ANONYMOUS :** seul le serveur la voit, et ton [serveur d’attache](#home-relay) si l’espace en a un, jamais tes
  contacts. Avant chacun des cas qui suivent, Erevos dit une fois qui verrait l’adresse, et tu choisis de continuer ou
  non (voir [Qui voit ton adresse internet](#ip)). Les appels passent seulement par un serveur d’appel, qui cache
  l’adresse de chaque téléphone à l’autre, ou entre deux téléphones sur le même Wi-Fi. Un appel d’un contact sans
  serveur entre vous deux ne sonne pas : la discussion le montre comme manqué, et dit que **SPEED** laisse passer de
  tels appels. Tor seulement pour les messages, ou Nostr par Tor, choisis sur leurs propres écrans, gardent un espace
  en ANONYMOUS.
- **INVISIBLE :** personne ne la voit. Tout dans l’espace passe par Tor, les fichiers et Nostr aussi : les serveurs
  voient une adresse de Tor, jamais la tienne, et tes contacts n’en voient aucune. Les messages et les fichiers vont et
  viennent plus lentement, et le premier démarrage de Tor prend un moment. Il n’y a pas d’appels vocaux ni vidéo, car
  les appels ne passent pas par Tor : si tu en essaies un, Erevos dit pourquoi, l’appel d’un contact ne sonne pas (la
  discussion le montre comme manqué, en INVISIBLE), et un appel en cours se termine quand INVISIBLE est choisi.
  **Tout**, sur l’écran de Tor (**Réglages** → **Serveur et réseaux** → **Tor**), est aussi INVISIBLE.

**Qui voit ton adresse internet avec SPEED :**

- Les serveurs qui portent ce que tu envoies et tes appels : le tien, celui de ton contact, et celui auquel un contact
  t’invite.
- Le téléphone de ton contact, dans un appel ou quand un message ou un fichier va directement, et les serveurs auxiliaires, qui disent à chaque téléphone sa propre
  adresse.
- Un serveur que ton contact a choisi pour un fichier.
- Les serveurs Nostr publics, quand deux téléphones s’associent par un code de 8 chiffres.
- [~] Une station de radio ou une chaîne de télé de la Collection, pendant la lecture.
- [~] Le site d’où vient la liste des numéros de spam, dans **Téléphone**.

Aucun d’eux ne voit ce que tu écris ou dis : cela reste chiffré de bout en bout.

**Ce qu’aucun des trois ne change :**

- Les discussions réglées sur **Par Tor** ne se connectent jamais directement et demandent toujours. Les discussions
  masquées appellent et disent **écrit…** directement elles aussi, comme celles-ci ; leurs autres avertissements demandent toujours.
- Erevos demande toujours avant d’ouvrir un lien web ou d’afficher l’aperçu d’un lien, et avant de faire venir les
  messages d’un téléphone à côté de celui-ci depuis un serveur que ce téléphone n’utilise pas.
- Tor désactivé sur son propre écran laisse l’espace en **ANONYMOUS** : rien ne se connecte directement jusqu’à ce que
  tu choisisses de nouveau **SPEED**, ce qui désactive Tor, et Nostr par Tor, dans cet espace.

**Bon à savoir :**

- **Les messages vont directement aussi** (Android) : tant que la discussion est à l’écran et que vous avez tous les
  deux {=Erevos} ouvert et êtes en **SPEED**, ce que tu écris, les messages vocaux, les réactions, les modifications,
  les suppressions et les ✓✓ vont directement de ton téléphone à celui de ton contact, dans les discussions masquées
  aussi. Le serveur n’en voit alors rien, sauf des copies chiffrées pour les appareils associés que l’un de vous a, et
  le téléphone de ton contact voit ton adresse. Son téléphone dit quand il a gardé chacun ; s’il ne dit rien pendant 3
  secondes, le même message passe de lui-même par le serveur, et s’affiche une fois. Appuie longuement sur un message
  pour voir par où il est passé. Ils passent par le serveur, comme toujours, quand {=Erevos} est fermé ou en
  arrière-plan là-bas, quand l’un de vous a désactivé **Vu pour la dernière fois**, dans les groupes, dans les
  discussions **Par Tor**, depuis un ordinateur, en **ANONYMOUS** ou **INVISIBLE**, et avec le VPN de l’application
  allumé.
- **Les photos et les fichiers vont directement aussi** (Android) : ils vont directement de ton
  téléphone à celui de ton contact, tant que vous avez tous les deux {=Erevos} ouvert et êtes en **SPEED**. Ce qui fait
  moins de 1 Mo va comme les messages, tant que la discussion est à l’écran. C’est la voie
  la plus rapide, surtout sur le même Wi-Fi. Le fichier ne passe alors par aucun serveur, sauf une copie chiffrée pour
  les appareils associés que l’un de vous a, et le téléphone de ton contact voit ton adresse. Là où c’est impossible,
  ou si c’est coupé, il passe par le serveur, et l’autre téléphone ne prend que ce qui manque. Pour un fichier de plus
  de 32 Mo, on lui demande d’abord. Les groupes, les photos à voir une fois, les discussions réglées sur **Par Tor**,
  les ordinateurs et ce que tu envoies avec **ANONYMOUS** ou **INVISIBLE** passent toujours par le serveur.{+ Cela ne vaut que pour les discussions propres à Erevos : un
  fichier dans une discussion d’un autre réseau passe par les serveurs de ce réseau.}
- **Un appel ne peut pas toujours passer directement :** certains réseaux, surtout mobiles, ne laissent rien entrer de
  l’extérieur. Il passe alors par un serveur d’appel, par lequel un appel aboutit depuis n’importe quel réseau. Quand
  aucun de vous deux n’a de serveur d’appel, l’écran d’appel dit **L’appel n’a pas pu aboutir directement**, et la
  discussion garde cette ligne.
- **Un {=Erevos} plus ancien** sonne pour un tel appel, puis ne peut pas se connecter.
- **Sans serveur,** Erevos entend un tel appel seulement tant qu’il lit sur Nostr : sur Android, laissé en veille pour
  ménager la batterie, il peut en manquer un ; sur un ordinateur, dans l’app web et sur Sailfish OS, il n’y lit que
  tant qu’il est ouvert.
- **Serveurs auxiliaires, pour utilisateurs avancés :** pour appeler directement de téléphone à téléphone, chaque
  téléphone demande à un serveur auxiliaire quelle est sa propre adresse internet. Le serveur auxiliaire voit cette
  adresse, une fois par appel, et rien de l’appel lui-même. Sauf si tu choisis autrement, Erevos interroge d’abord celui
  à côté de ton serveur et celui à côté du serveur de LPHL, et deux publics, celui de Cloudflare et celui de Nextcloud,
  seulement quand aucun de ceux-là ne répond. Sur leur écran, avec **SPEED**, **Mes propres serveurs** en accepte
  jusqu’à trois des tiens, et **Aucun** n’en interroge aucun : un appel direct n’aboutit alors que là où les deux
  téléphones se trouvent d’eux-mêmes, comme sur le même Wi-Fi. **Vérifier maintenant** les interroge comme le fait un
  appel, donc eux aussi voient alors ton adresse.

## Qui voit ton adresse internet {#ip}

L’adresse internet de ton téléphone, son adresse IP, montre à peu près où tu es et quel fournisseur tu utilises. Elle
ne montre pas ce que tu écris. Qui se connecte à ton téléphone la voit, sauf si la connexion passe par Tor.

- **Ton serveur et les serveurs de tes contacts :** ils la voient. Pour la cacher, choisis **INVISIBLE** en haut des
  **Réglages**, active Tor pour les messages de l’espace (**Réglages** → **Serveur et réseaux** → **Tor**) ou **Par
  Tor** dans les **Détails** d’une discussion. Voir [À quel point es-tu visible ?](#direct) et [Par Tor](#tor).

- **Les serveurs Nostr publics et les serveurs de fichiers Nostr :** ils la voient, sauf si la connexion passe par Tor.
  Active **Nostr par Tor** sous **Réglages** → **Serveur et réseaux** → **Nostr**, ou **Par Tor** pour une discussion.
  Sur un ordinateur, dans l’app web et sur Sailfish OS, il n’y a pas Tor : là, seul le réglage **Les textes par Nostr** sur
  **Désactivé** la leur cache. Voir [Par Nostr](#nostr).
- **Un code à 8 chiffres**, sous **La personne est à côté de moi**, **La personne est loin** et **J’ai son code** : les deux téléphones se retrouvent sur ces
  mêmes serveurs Nostr publics, donc sans Nostr via Tor ils voient l’adresse, mais pas le code ni les liens de contact.
  Erevos le dit avant la première fois.

- **Les appels :** ils ne passent jamais par Tor, donc **INVISIBLE** n’en a pas. Le serveur d’appel, le tien ou celui de
  ton contact, voit l’adresse, mais pas ce qui se dit. Un appel entre téléphones proches sur le même réseau reste sur ce
  réseau. Avec **SPEED** choisi, l’appel passe directement de téléphone à téléphone là où c’est possible, et par le
  serveur d’appel là où ça ne l’est pas : le téléphone de ton contact voit l’adresse dans les deux cas, tout comme les
  serveurs auxiliaires qui disent à chaque téléphone la sienne.

- **Un fichier sur un serveur que ton contact a choisi :** le serveur voit l’adresse quand ton téléphone récupère le
  fichier. Tor la cache.

- **Les liens web que tu ouvres :** le site la voit, comme toute page web. Pour la cacher, ouvre les liens dans Tor
  Browser. L’aperçu d’un lien est aussi récupéré sur son site, et le site voit l’adresse de la même façon.
  Avec **Par Tor** activé pour les aperçus des liens, il ne la voit pas.

- **Le serveur d’un contact :** tant que ton espace n’a pas de serveur à lui, ou seulement une place prêtée sur un, un
  contact peut te donner une place sur le sien, et elle arrive avec son message. Son serveur voit alors l’adresse, donc
  Erevos demande avant de la prendre, sauf si l’espace est en **SPEED**, ou en **INVISIBLE**, qui envoie tout par Tor.
  Si elle n’est pas prise, l’invitation est abandonnée.

- **Les groupes :** un message dans un groupe Erevos passe par un serveur, qui voit l’adresse. Tor pour l’espace la
  cache ; un groupe n’a pas de réglage à lui.

- **Sauvegardes, {~serveur de la Collection, listes radio et TV, |}aperçus des liens et mises à jour :** chacun a son
  propre interrupteur **Par Tor**, dans son propre écran, désactivé tant que tu ne l’actives pas. Voir
  [Sauvegardes](#backup), {~[Collection](#collection), |}[Discuter par un serveur](#relay) et [Mises à jour](#updates).

- [~] **Stations de radio et chaînes de télé :** chacune voit l’adresse pendant sa lecture. **Lire par Tor**, dans les
  réglages de la Collection sur Android, désactivé tant que tu ne l’actives pas, les lit uniquement par Tor. Voir
  [Collection](#collection).

Avec **ANONYMOUS** ou **INVISIBLE**, Erevos prévient une fois avant chacun de ces cas, avec le titre **Ton
adresse internet peut être vue**, un bouton **Guide** qui ouvre cette section et, quand c’est possible, un bouton qui y
remédie, comme **Par Tor pour cette discussion**. **Continuer** poursuit. Pour ce que tu envoies, c’est dit une fois
pour tout le réseau, pas dans chaque discussion : ensuite, une discussion ou un groupe qui passe sans Tor montre
seulement une ligne discrète au-dessus de là où tu écris, **Sans Tor : les serveurs voient ton adresse internet.**, avec
**Par Tor pour cette discussion** et **Guide** à côté.

Après le guide, la même question revient, et ce que tu envoyais, comme un message vocal ou un fichier, l’attend. Un
appel qui sonne ici le dit sous l’appel, et répondre continue. Les discussions masquées gardent ce qui a été dit avec
elles, à part de l’espace.

Avec **SPEED**, le réglage par défaut, il ne demande pas avant ces cas : ils se font tout de
suite, et aucune ligne discrète ne s’affiche. Il demande toujours avant d’ouvrir un lien web ou d’afficher l’aperçu d’un
lien{+, avant ce qui va vers Matrix, XMPP ou d’autres applications Nostr}, et avant de faire venir les messages d’un
téléphone à côté de celui-ci depuis un serveur que ce téléphone n’utilise pas ; et les discussions masquées, et les
discussions réglées sur **Par Tor**, demandent toujours. Voir [À quel point es-tu visible ?](#direct).

Les téléphones proches{~, LoRa et les SMS| et LoRa} n’utilisent pas internet, donc ils ne montrent aucune adresse internet.

## Matrix {#matrix}

Dans **Réglages** → **Serveur et réseaux** → **Matrix**, un espace peut se connecter à un compte Matrix, pour discuter
avec des personnes qui utilisent Element ou une autre app Matrix. Erevos parle lui-même au serveur Matrix, comme
Element : aucun pont ne se met entre les deux.

- **Se connecter :** ton identifiant Matrix, comme @nom:matrix.org, et son mot de passe. Erevos devient un nouvel
  appareil du compte, nommé Erevos. La connexion et les clés de l’appareil sont gardées chiffrées dans cet espace, et
  sont dans les sauvegardes : après une restauration, l’espace se reconnecte, comme un nouvel appareil. Ses discussions
  masquées peuvent avoir un compte Matrix à elles, voir [Discussions masquées](#hidden).
- **Authentification unique :** sur Android, quand ton serveur Matrix fait se connecter les gens ailleurs (comme
  matrix.org le demande pour les nouveaux comptes), **Se connecter par authentification unique (SSO)** ouvre le
  navigateur sur cette page, et revient à Erevos une fois connecté là-bas ; un serveur avec plusieurs fournisseurs te
  laisse en choisir un. Le navigateur ne passe pas par Tor, donc cette page voit ton adresse. Comme il n’y a pas de
  mot de passe à donner, Erevos ne crée les clés de signature croisée du compte que si le serveur les prend sans
  redemander ; sinon vérifie cet appareil par emoji ou QR code depuis un autre des tiens, ou entre la clé de sécurité.
- **Discussions :** **Nouvelle discussion** lance une discussion chiffrée avec un identifiant Matrix. Les invitations
  s’affichent en premier, avec **Rejoindre** et **Refuser**. Écris un nom au lieu d’un identifiant Matrix pour chercher
  des gens dans l’annuaire d’utilisateurs de ton serveur Matrix, qui apprend qui tu as cherché ; **Démarrer** commence
  la discussion avec celui sur qui tu appuies.
- **Groupes :** **Nouveau groupe**, sur l’écran Matrix, crée un groupe chiffré à partir d’un nom et des ID Matrix que tu
  écris, chacun invité à le rejoindre, comme Element en crée un ; chacun y voit qui sont les autres. **Rejoindre un
  groupe** en rejoint un par son adresse, comme #name:matrix.org. Un groupe public peut ne pas être chiffré, et son
  écran le dit alors. Dans un groupe, **Inviter** invite quelqu’un d’autre, si le groupe te le permet.
  Taper **@** dans un groupe propose ses membres ; un message nomme ceux écrits en entier, et leurs applis les
  préviennent.
- **Membres :** dans un groupe, **Membres** liste ses gens et montre qui est **propriétaire**, **admin** ou
  **modérateur**, comme le disent leurs niveaux de pouvoir. Là où ton niveau le permet, tu renommes le groupe, fixes son
  **Sujet**, **Nommer admin** ou **Retirer comme admin**, **Retirer** quelqu’un (les messages du groupe ne lui
  parviennent plus) ou le **Bannir** (il ne peut pas rejoindre à nouveau tant qu’un admin ne le laisse pas).
- **Chiffrement :** les messages sont chiffrés de bout en bout avec le chiffrement propre à Matrix (Olm et Megolm, par
  vodozemac). Une discussion non chiffrée le dit. Dans un salon chiffré, un message arrivé sans chiffrement est marqué **Non chiffré**, et une modification arrivée sans chiffrement ne réécrit rien de ce qui est arrivé chiffré.
- **Pas anonyme :** le serveur Matrix voit ton compte, qui parle avec qui et quand, et, sans Tor, d’où. Dans une
  discussion avec des personnes sur d’autres serveurs, ces serveurs le voient aussi.
- **Par Tor :** sur Android, Matrix suit le choix de cet espace sous **Réglages** → **Serveur et réseaux** → **Tor**.
  Avec **Messages**, tout, les photos aussi, passe par Tor dès que Tor est prêt, et en direct tant que Tor démarre ou
  quand il échoue ; avec **Tout**, seulement par Tor ; avec **Rien**, en direct. L’écran Matrix dit par où il passe en
  ce moment.
- **Messages d’avant :** un message envoyé avant qu’Erevos se connecte, ou dont la clé n’est pas encore arrivée,
  s’affiche verrouillé. Il s’affiche calmement, avec un bord en tirets, comme **Ce message ne s’est pas ouvert ici**, et s’ouvre tout seul dès que la clé arrive ; **Pourquoi ?** en dit plus. **Le redemander** demande la clé à vos autres appareils et à ceux de l’expéditeur ; seule la réponse de l’appareil de l’expéditeur, ou d’un de vos appareils vérifiés, est acceptée.
- **Photos et fichiers :** **Photo** et **Fichier** les envoient, jusqu’à 50 Mo, chiffrés sur le téléphone avant
  d’aller au serveur Matrix, qui ne garde ainsi que ce qu’il ne peut pas lire. Une photo reçue n’est téléchargée que si
  vous touchez **Afficher la photo** ; **Enregistrer** garde n’importe quel fichier sur le téléphone.
  Touchez une photo affichée pour la voir sur tout l’écran, comme dans la discussion d’un contact : deux doigts ou un
  double appui zooment, elle tourne avec le téléphone, et **Enregistrer** la garde (voir Photos et fichiers, sous
  [Discuter par un serveur](#relay)).
- **Stickers :** un sticker qu’envoient Element, FluffyChat ou Element X s’affiche dans la discussion ; **Afficher le
  sticker** le récupère par ton serveur Matrix. **Sticker** envoie tes propres stickers faits à partir de photos (**Les
  miens**) comme des images, chiffrées là où la discussion l’est. Les séries intégrées y sont aussi : chaque sticker
  part comme son image, faite sur ton appareil, avec ses mots pour les applis qui n’affichent que ceux-ci.
- **Réactions, réponses, modifications et suppression :** appuie longuement sur un message pour ouvrir son menu :
  choisis une réaction en haut, **Répondre** pour lui répondre, **Copier** pour ses mots, et sur un message de toi
  **Modifier** ou **Supprimer**. Une réponse montre le message auquel elle répond au-dessus de ses mots, et un appui
  dessus mène au message. Les réactions s’affichent sous un message ; appuie sur l’une pour réagir pareil, ou sur la
  tienne pour la retirer. Elles ne sont pas chiffrées, comme Element les envoie, même dans une discussion chiffrée : le
  serveur Matrix voit quel message a reçu quelle réaction, et de qui. Tu es le seul à pouvoir modifier tes propres
  messages, et un message modifié affiche **Modifié**. **Supprimer** retire un message de toi pour tout le monde dans la
  discussion, une fois que tu confirmes ; on ne peut pas l’annuler, et la discussion garde une ligne disant qu’il a été
  supprimé.
- **Plusieurs messages :** **Sélectionner**, dans le menu d’un message, le choisit, et un appui en ajoute d’autres ;
  puis **Copier**, **Transférer** ou **Supprimer**. **Supprimer** les retire pour tous dans la discussion, après
  confirmation : les tiens et, là où ton niveau le permet, ceux des autres. Cela ne peut pas être annulé.
- **Ce téléphone ou tout le monde :** **Supprimer**, pour un message ou plusieurs, demande d’abord : **Ce téléphone**
  les supprime ici seulement, et ils restent cachés s’ils reviennent ; **Pour tout le monde** les retire comme dit
  plus haut, proposé seulement quand chacun peut être retiré.
- **Écrit :** qui écrit en ce moment dans la discussion, comme le dit le serveur Matrix, s’affiche dessous avec
  **écrit…**. Erevos ne le dit de toi que si tu actives **Dire quand j’écris** sur l’écran Matrix ; c’est désactivé au
  départ, car cela passe par le serveur Matrix sans chiffrement, donc le serveur sait chaque fois que tu écris.
- **En ligne :** dans une discussion avec une personne, sous son nom s’affiche **En ligne**, **Absent** ou **Ne pas
  déranger**, avec les mots qu’elle a mis, ou quand elle était en ligne pour la dernière fois, comme le dit son
  serveur Matrix, et sa photo dans la liste des discussions a un point vert tant qu’elle est en ligne. Certains
  serveurs ne le disent pas. Erevos ne le dit de toi que si tu actives **Dire quand je suis en ligne** sur l’écran
  Matrix ; c’est désactivé au départ, car cela passe par le serveur Matrix sans chiffrement.
- **Marques :** tes messages montrent **✓** quand le serveur Matrix les a pris et **✓✓✓** quand tous les autres
  membres de la discussion les ont lus, comme l’appli Matrix de chacun le dit à son serveur (accusés de lecture).
  Matrix n’a pas de marque pour un message arrivé sur un téléphone, donc il n’y a pas de **✓✓**. Maintiens un de tes
  messages et choisis **Qui l’a lu** pour voir qui l’a lu et quand, et qui ne l’a pas lu (les 100 premiers). Une appli
  Matrix peut être réglée pour n’envoyer aucun accusé de lecture : son membre apparaît alors comme n’ayant pas lu.
- **Photos de profil :** un salon Matrix, ou la personne dans une discussion avec une personne, montre sa photo dans
  la liste des discussions, de même qu’un contact XMPP. **Choisir une photo**, sur l’écran Matrix, met la tienne pour
  tes contacts ; **Retirer** l’enlève. Les photos ne sont chiffrées dans aucune appli Matrix ou XMPP : le serveur les
  voit, et tes contacts voient la tienne.
- **Messages précédents :** une discussion qui a plus d’historique sur le serveur Matrix affiche **Charger les messages
  précédents** en haut ; chaque appui en rapporte d’autres, et la discussion reste là où tu lisais. Un message dont la
  clé n’est pas encore arrivée s’affiche verrouillé.
- **Messages vocaux :** maintiens le micro sous le champ du message pour enregistrer, et relâche pour envoyer ; glisse
  vers la gauche avant de relâcher pour abandonner l’enregistrement. Une minute au maximum, et un appui de moins d’une
  seconde n’envoie rien. Avec TalkBack, appuie une fois pour commencer et une autre pour envoyer. Dans une discussion
  chiffrée, il est chiffré comme une photo, et Element et les autres applis Matrix le lisent comme un message vocal. Un
  message vocal qui arrive se lit avec **Lire**, et n’est récupéré que quand tu le lis. Sa forme d’onde part avec lui,
  comme Element la dessine, et un message vocal qui arrive avec une forme d’onde la montre sous **Lire**, colorée
  pendant la lecture.
- **Vérifier par emoji :** dans une discussion avec une personne, **Vérifier par emoji** vous montre à tous les deux
  sept images ; si elles sont identiques, dans le même ordre, touchez **Ils correspondent** sur les deux téléphones.
  Personne ne peut alors être au milieu sans qu’on le voie, et la discussion indique **Vérifié par emoji**.
  **Vérifier cet appareil avec un autre des vôtres**, sur l’écran Matrix, fait de même avec votre propre Element, pour
  qu’il fasse confiance à l’appareil d’Erevos. Element peut aussi lancer l’une ou l’autre.
- **Vérifier par QR code :** une fois qu’une vérification est acceptée des deux côtés, et que les deux applis le
  peuvent, la carte montre un code et **Photographier leur code**. Laisse l’autre appli photographier le code montré
  ici (dans Element : **Scanner**), puis réponds **Oui, elle le dit** quand elle dit que la vérification a réussi ; ou
  photographie le code que leur appli montre. **Comparer des emoji à la place** passe par l’autre chemin. Le code
  contient les clés des deux comptes (ou appareils) et un secret à usage unique, donc un code de quelqu’un au milieu
  ne correspond pas. Rien n’est considéré comme sûr tant que les deux côtés n’ont pas dit terminé.
- **Clé de sécurité :** sous **Clé de sécurité**, sur l’écran Matrix, saisissez la clé (ou phrase) de sécurité créée
  par Element : les messages précédents s’ouvrent depuis la sauvegarde des clés du compte, les nouvelles clés y vont,
  et vos autres appareils font confiance à celui-ci. Un compte sans clé peut **Créer une clé de sécurité** ici ;
  notez-la, car Erevos ne la garde pas.
- **Appels :** les deux tuiles en haut de la discussion appellent en voix ou en vidéo, avec Element Call, l’app d’appel
  d’Element et d’Element X, qu’Erevos porte en lui et montre par-dessus l’app, dans une fenêtre à elle : sur Android,
  dans l’app web et sur un ordinateur (Windows, macOS et Linux). La flèche de retour qui s’y trouve, ou la touche Échap,
  rend la fenêtre petite, dans un coin par-dessus Erevos, pour que tu puisses continuer à utiliser Erevos pendant
  l’appel ; un appui sur la petite fenêtre la ramène à sa pleine taille. Tant que l’appel n’a pas commencé, un bouton
  **Fermer** en dessous y met fin, au cas où il ne commencerait jamais. Les appels pour toi sonnent ici comme ceux
  d’Erevos, tant que cet espace est ouvert : **Répondre** ouvre Element Call dans l’appel, **Refuser** le dit à la
  personne qui appelle. Le son et l’image sont chiffrés de bout en bout, avec des clés que seules les personnes dans
  l’appel ont, et passent par le serveur média (LiveKit) que ton serveur Matrix indique, qui voit l’adresse de cet
  appareil ; un serveur Matrix sans serveur média ne peut pas appeler. Ce qu’Element Call dit au serveur Matrix passe
  par Erevos, et par Tor comme le reste de Matrix, mais l’appel lui-même ne passe jamais par Tor. Element Call
  n’atteint aucun traceur. Les anciens appels Matrix à deux, comme les fait FluffyChat, sonnent aussi ici (voir **Ancien appel**). Tant qu’un
  appel Matrix est en cours ou sonne, un autre appel, d’Erevos ou sur XMPP, ne sonne pas et s’affiche comme manqué, et
  inversement. Sur Android, Retour ou quitter Erevos rend la fenêtre de l’appel petite, par-dessus d’autres apps
  (image dans l’image). Sailfish OS n’a pas d’appels Matrix.
- **Dans l’app web et sur un ordinateur :** le navigateur ou l’ordinateur demande une seule fois la caméra et le
  microphone ; sur un ordinateur, seule la fenêtre de l’appel peut utiliser la caméra. Où va le son, et quel microphone
  sert, c’est l’ordinateur ou le navigateur qui le décide. Dans l’app web, Element Call vient d’une seconde adresse à
  lui, erevos-call.lphl.nekten.eu, et sur un ordinateur d’une partie à part de l’app, si bien qu’il ne peut rien lire
  d’Erevos : ni ses clés, ni ses discussions. L’app web vérifie les fichiers d’Element Call avec la même version signée
  que l’app elle-même avant de le lancer ; le premier appel dans l’app web prend donc un moment de plus, le temps de
  récupérer et de vérifier Element Call.
  **Pourquoi :** le code d’Element Call n’est pas écrit par Erevos, alors il tourne à part d’Erevos, où il ne peut
  jamais approcher ses clés ni ses discussions.
- **Notifications :** un message qui arrive affiche une notification et compte dans le nombre sur l’icône d’Erevos,
  comme dans les discussions d’Erevos lui-même, tant que cet espace est ouvert ; sur un ordinateur, tant qu’Erevos
  tourne. Sur Android, **Notifications**, en bas d’une discussion, la met en sourdine ou lui donne un son à elle ; une
  discussion en sourdine ne compte pas. **Apparence de la discussion**, à côté, donne à la discussion un aspect à elle.
- **Options de la discussion :** le bouton à curseurs à côté de là où tu écris, ou **⋯** en haut, les ouvre toutes
  dans une liste bien rangée, à portée quelle que soit la longueur de la discussion : **Notifications**, **Apparence
  de la discussion**, le PIN, les captures et les messages éphémères sous **Cette discussion**, puis recherche,
  médias, un jour et export sous **Trouver**.
- **Tant que cet espace est fermé :** sur Android, **Signaler les nouveaux messages**, sous **Tant que cet espace est
  fermé** sur l’écran Matrix, laisse cet espace dire « New message » quand quelque chose arrive sur Matrix pendant
  qu’un autre espace est ouvert, comme le font ses propres discussions avec **Aussi quand un autre espace est ouvert**
  dans **Réglages** → **Notifications** → **En arrière-plan**, qu’il faut aussi. Il ne dit jamais quoi, de qui ni dans
  quelle discussion, et un appel ne sonne pas alors : seule la clé de l’espace ouvre ce qui est arrivé. Pour cela, le
  serveur Matrix signale chaque message au propre serveur de cet espace, sans aucun de ses mots : le serveur Matrix apprend
  l’adresse de ce serveur, et ce serveur quand des messages arrivent. Désactivé tant que vous ne l’activez pas ; il faut un
  serveur mis à jour pour cela, que le serveur Matrix puisse joindre.
- **Fils :** maintiens un message et choisis **Répondre dans le fil** pour répondre dans un fil. Un fil s’ouvre sur un
  écran à part, et un message qui a des réponses dit combien ; touche-le pour ouvrir le fil. Les applis sans fils
  montrent les réponses comme de simples réponses.
- **Sondages :** **Sondage**, sous **+**, pose une question avec plusieurs options. Touche une option dans la bulle
  pour la choisir, et touche encore pour la reprendre ; tout le monde voit qui a choisi quoi. Celui qui a fait un
  sondage peut le maintenir et choisir **Terminer le sondage** : plus aucun vote ne compte ensuite.
- **Positions :** **Position** envoie où tu es, une fois, comme le fait Element ; elle part chiffrée comme le chat, et
  s’affiche avec **Ouvrir la carte** sur Android.
- **Aperçus des liens :** avec les **Aperçus des liens** activés, comme pour les chats avec tes contacts, le premier
  lien d’un message part avec un aperçu fait par ton téléphone, chiffré aussi dans un chat chiffré. Par Tor seulement avec **Par Tor** activé dans les **Aperçus des liens**, et jamais dans un lieu caché.
- **Épingler et transférer :** **Épingler**, dans le menu d’un message, l’épingle en haut du salon pour tout le monde,
  si le salon te le permet ; une barre au-dessus du chat montre le dernier message épinglé, et un toucher y va puis
  montre le suivant. **Désépingler** l’enlève. **Transférer** envoie une copie à un autre chat de ce compte ; la copie
  ne partage rien avec l’original. Un chat non chiffré le dit à côté de son nom, car son serveur lit une copie envoyée
  là.
- **Trouver des groupes :** **Trouver un groupe**, sur l’écran Matrix, cherche parmi les salons publics de ton serveur
  Matrix, ou d’un autre que tu écris, qui apprend alors ce que tu cherches. **Espaces** liste les salons des espaces
  où tu es, pour les rejoindre. **Chercher des messages** cherche seulement dans les messages gardés sur ce téléphone,
  et ne demande à personne.
- **Favoris :** maintiens un chat dans la liste pour **Mettre en favori** (il passe en premier), **Basse priorité**
  (il passe en dernier) et **Quitter et oublier**, qui fait aussi oublier le chat au serveur Matrix, de sorte que tes
  autres applis Matrix ne le montrent plus. Ils sont gardés dans ton compte, donc tes autres applis Matrix trient
  pareil.
- **Un nouveau compte :** sur l’écran de connexion, **Créer un nouveau compte** en crée un sur un serveur Matrix qui
  le permet, à partir d’un serveur, d’un nom et d’un mot de passe. Si le serveur le demande, Erevos te demande
  d’accepter ses conditions, de donner un jeton d’inscription ou de faire une étape sur la page propre du serveur,
  comme un captcha, qui s’ouvre dans le navigateur, pas par Tor. Un serveur qui demande une adresse e-mail ne crée de
  comptes que sur son site ; crées-en un là-bas, puis connecte-toi ici.
- **Appareils :** **Appareils**, sur l’écran Matrix, liste les appareils du compte avec la dernière fois que chacun a
  été vu. **Renommer** donne un nouveau nom à l’un. **Déconnecter les autres appareils** les retire du compte : ils
  perdent leurs clés et ne peuvent plus lire ce qui arrive. Le serveur Matrix demande d’abord ton mot de passe.
- **Anciens appels :** dans un chat avec une personne, les tuiles d’appel demandent **Element Call** ou **Ancien
  appel**. L’ancien appel fonctionne avec FluffyChat, Nheko et Element sur ordinateur, et sonne ici quand ils
  appellent. Ses signaux passent comme le chat, chiffrés dans un chat chiffré, par ton serveur quand l’espace en a un,
  sinon par le serveur d’appels de ton serveur Matrix ; l’appel lui-même est chiffré (DTLS-SRTP).

**Pourquoi :** les discussions propres à Erevos cachent qui parle avec qui ; un serveur Matrix ne le peut pas. Les
discussions Matrix restent donc à part et marquées, pour les personnes que tu ne joindrais autrement que sur Matrix.

- **Ce qu’un message porte :** les marques de l’aspect des mots, comme le gras et les mots cachés, s’affichent comme
  dans une discussion Erevos (voir [Discuter par un serveur](#relay)) et partent avec le message, donc Element les
  montre aussi. De ce qu’envoie une autre app, seuls le gras, l’italique, le barré, le code et les mots cachés
  s’affichent : rien dedans ne s’exécute, aucune image n’est récupérée, et un lien montre où il mène vraiment. Les
  adresses web peuvent être touchées, et Erevos demande avant d’en ouvrir une. À côté de **Photo** et **Fichier** se
  trouvent **Appareil photo**, **Vidéo**, **Carte de contact** et **Qualité de la photo** : une carte de contact part
  comme un fichier .vcf que toute app ouvre, et une qui arrive s’affiche comme une carte dès que tu touches
  **Afficher**, avec **Ajouter aux contacts** ; une vidéo part sans les parties qui disent où elle a été filmée ou
  avec quel téléphone. Un message que tu transfères est marqué **Transféré** sur ton téléphone seulement, donc les
  autres n’apprennent jamais d’où il vient.
- **Épinglés, en dernier et nommés :** épingler un salon en fait ton favori sur Matrix, donc tes autres apps Matrix le
  montrent épinglé aussi, et les salons de faible priorité viennent en dernier. Dans la liste de l’écran d’accueil,
  ton dernier message montre ✓✓✓ dès que tout le monde dans le salon l’a lu. **Lui donner un nom ici** (une personne)
  ou **Donner un nom ici** (un groupe), au pied de la discussion, donne à un salon un nom à toi, sur ce téléphone
  seulement ; personne n’est prévenu.
- **Brouillons :** ce que tu tapes et n’envoies pas reste comme brouillon de la discussion, chiffré sur ce téléphone
  seulement. Il revient quand tu rouvres la discussion, même après la fermeture d’Erevos, et la liste de l’écran
  d’accueil le montre sur la ligne de la discussion comme **Brouillon**. Un fil Matrix ne garde pas de brouillon à
  lui.
- **Envoyer plus tard :** garde le doigt sur **Envoyer**, ou, le message écrit, appuie sur **+** puis sur **Envoyer
  plus tard**, et choisis une heure (**Dans 1 heure**, **Ce soir 20:00**, **Demain 09:00**, ou n’importe quel jour et
  heure) et touche **Envoyer plus tard**. Le message attend sur ce téléphone, chiffré, en pointillés après les
  messages de la discussion avec son heure, et part de ce téléphone à cette heure tant qu’Erevos est déverrouillé, sur
  Android en arrière-plan aussi ; sinon dès qu’il est de nouveau déverrouillé. Texte seulement. Touche-le pour
  l’envoyer tout de suite ou le supprimer. Dans les discussions masquées, il part seulement tant qu’elles sont
  ouvertes, sauf si elles reçoivent aussi fermées. Un message qu’une sauvegarde restaurée a ramené, dont l’heure était
  passée avant la restauration, ne part pas tout seul : le téléphone d’où vient la sauvegarde l’a peut-être déjà
  envoyé.
- **Renvoyer :** un message à toi qui affiche **Non envoyé** a **Renvoyer** et **Supprimer** dans son menu.
- **Me rappeler :** le menu d’un message a **Me rappeler**. Choisis une heure : le message, avec le nom de sa
  discussion, va dans **Discussion avec moi-même** et te le rappelle alors. Il faut **Erevos** activé dans
  [Modules](#modules).
- **Messages éphémères :** **Messages éphémères**, dans **Options de la discussion**, fixe un délai pour les nouveaux
  messages, envoyés ou reçus : 5 minutes, 1 heure, 1 jour ou 1 semaine après l’envoi de chacun. Alors ils partent de
  ce téléphone, et les tiens sont aussi retirés pour tout le monde dans la discussion (leurs applis les montrent
  supprimés), ou dès qu’Erevos tourne de nouveau. Ce que les autres ont envoyé reste chez eux. **Message éphémère**,
  sous **+**, le fait pour le prochain message seulement. Les messages déjà dans la discussion restent.
- **Bloquer :** **Bloquer**, dans une discussion avec une personne, l’ajoute à la liste d’ignorés de ton compte : rien
  d’elle n’atteint ton compte Matrix, dans aucune de ses applis, et elle n’est pas prévenue. **Contacts bloqués**, sur
  l’écran Matrix, les liste, avec **Débloquer**.

## XMPP {#xmpp}

Dans **Réglages** → **Serveur et réseaux** → **XMPP**, un espace peut se connecter à un compte XMPP, pour discuter avec
des personnes qui utilisent Conversations, Monal, Gajim, Dino ou une autre app XMPP. Erevos parle lui-même au serveur
XMPP, comme ces apps : aucun pont ne se met entre les deux.

- **Se connecter :** ton adresse XMPP, comme name@example.org, et son mot de passe. Erevos trouve le serveur à partir
  de l’adresse ; **Serveur** ne sert que s’il ne le trouve pas (un nom, nom:port ou une adresse wss://). Erevos devient
  un nouvel appareil du compte. La connexion et les clés de l’appareil sont gardées chiffrées dans cet espace, et sont
  dans les sauvegardes : après une restauration, le compte continue comme un nouvel appareil. Ses discussions masquées
  peuvent avoir un compte XMPP à elles, voir [Discussions masquées](#hidden).
- **Personne entre les deux :** sur Android, quand le serveur le peut, la connexion au compte est liée à la liaison même
  par laquelle elle passe. Ainsi, qui s’est glissé entre les deux, même avec un certificat qui semble bon, ne peut pas
  la faire passer pour la sienne : Erevos le dit et ne se connecte pas. Une fois qu’un compte s’est connecté ainsi,
  Erevos n’accepte rien de moins de son serveur. **Se connecter quand même**, sur l’écran XMPP, demande d’abord et sert
  pour un serveur dont tu sais qu’il ne le peut pas ; **Vérifier à nouveau** l’annule. Cela ne change pas ce que voit le
  serveur lui-même. La première fois est moins sûre : sur un type de liaison plus ancien (TLS 1.2), quelqu’un entre les
  deux peut faire croire qu’elle ne peut pas être liée, et Erevos ne peut pas savoir pourquoi elle ne l’est pas. Tant
  qu’il est connecté, l’écran XMPP dit si la connexion est liée. Connecte-toi donc la première fois sur un
  réseau de confiance.
- **Discussions :** **Nouvelle discussion** ajoute l’adresse à tes contacts, demande à la personne de te laisser voir
  quand elle est en ligne, comme le font les autres apps XMPP, et ouvre la discussion. Qui demande à t’ajouter s’affiche
  en haut de la liste et sur l’écran XMPP, avec **Accepter** et **Refuser**. Les contacts que le compte a déjà sont sous
  **Contacts**.
- **Chiffrement :** les messages sont chiffrés avec OMEMO, pour chacun de ses appareils et pour les autres appareils de
  ton compte, qui lisent en même temps : avec OMEMO 2 pour un appareil dont l’app l’a, comme Kaidan, et avec la version
  0.3, que parlent Conversations, Monal, Gajim et Dino, pour les autres. C’est le code propre d’Erevos, non audité,
  vérifié contre d’autres bibliothèques OMEMO. Si ses apps n’ont pas OMEMO, Erevos le dit et n’écrit que si tu choisis
  **Écrire sans chiffrement** pour cette discussion ; **Chiffrer de nouveau** revient en arrière.
- **Ses clés :** en bas de la discussion sont les empreintes de ses appareils. Compare-les avec ce que montre son app,
  par un autre moyen que la discussion. Une clé qui a changé depuis qu’elle a été vue pour la première fois le dit. La
  clé de cet appareil est sur l’écran XMPP, deux fois : comme les apps avec OMEMO 0.3 la montrent, et comme Kaidan la
  montre. Un appareil a une seule clé dans les deux, écrite de deux façons.
- **Marques :** un trait à l’envoi, deux quand son app l’a, trois quand il est lu, comme dans les discussions propres
  d’Erevos, pour les apps qui envoient ces marques.
- **Répondre, modifier, réagir, supprimer :** un appui long sur un message ouvre son menu : **Répondre** y répond,
  **Modifier** change les mots d’un des tiens, **Supprimer** retire un des tiens pour tout le monde dans la
  discussion, et les emoji y réagissent ; toucher une réaction sous un message réagit de même, ou retire la tienne.
  Cela marche avec les apps qui font pareil, comme Conversations, Dino, Gajim, Monal et Kaidan ; les autres apps
  montrent une réponse avec une citation de ce qu’elle répond, et une modification comme un nouveau message. Les mots
  d’une réponse et d’une modification sont chiffrés comme la discussion, mais le message que concerne une réponse, une
  modification, une réaction ou une suppression, et l’emoji d’une réaction, partent comme ces apps les envoient, non
  chiffrés, si bien que les serveurs XMPP les voient. Dans un groupe, un message peut être répondu, recevoir une
  réaction ou être supprimé une fois que le groupe l’a renvoyé. Appuyer sur la citation d’une réponse va au message
  auquel elle répond. **Transférer** envoie un ou plusieurs messages dans une autre discussion XMPP. **Épingler pour
  moi** garde un message en haut de la discussion, sur ce téléphone seulement. **Sélectionner** choisit plusieurs
  messages à copier, transférer ou supprimer ; **Supprimer** n’y retire que les tiens.
- **Ce téléphone ou tout le monde :** **Supprimer**, pour un message ou plusieurs, demande d’abord : **Ce téléphone**
  les supprime ici seulement, et ils restent cachés s’ils reviennent ; **Pour tout le monde** les retire comme dit
  plus haut, proposé seulement quand chacun peut être retiré.
- **Écriture :** quand l’app de l’autre personne dit qu’elle écrit, **écrit…** s’affiche sous la discussion. Erevos ne
  le dit de toi que si tu actives **Dire quand j’écris** sur l’écran XMPP, et seulement à un contact qui voit ta
  présence, jamais dans un groupe ; c’est désactivé au départ, car cela passe par le serveur XMPP sans chiffrement,
  donc le serveur sait chaque fois que tu écris.
- **En ligne :** sous le nom d’un contact s’affiche **En ligne**, **Absent** ou **Ne pas déranger**, avec les mots
  qu’il a mis, ou quand il était en ligne pour la dernière fois, comme le disent ses apps, et sa photo dans la liste
  des discussions a un point vert tant qu’il est en ligne ; seulement pour un contact qui te laisse voir sa présence.
  Comme dans toute app XMPP, les contacts qui voient ta présence voient quand Erevos est connecté ; cela passe par les
  serveurs XMPP sans chiffrement.
- **Photos de profil :** un salon Matrix, ou la personne dans une discussion avec une personne, montre sa photo dans
  la liste des discussions, de même qu’un contact XMPP. **Choisir une photo**, sur l’écran XMPP, met la tienne pour
  tes contacts ; **Retirer** l’enlève. Les photos ne sont chiffrées dans aucune appli Matrix ou XMPP : le serveur les
  voit, et tes contacts voient la tienne.
- **Bloquer :** **Bloquer**, en bas d’une discussion, empêche les messages, appels et demandes de cette personne
  d’atteindre ton compte XMPP, dans toutes ses applis, comme le fait le serveur XMPP (XEP-0191) ; elle n’est pas
  prévenue. **Débloquer** la laisse passer à nouveau. Quelqu’un bloqué dans une autre appli du compte l’est ici aussi.
- **Messages d’avant :** ce qui est arrivé pendant qu’Erevos était fermé est récupéré dans l’archive du serveur à la
  connexion, si le serveur en tient une. Un message envoyé avant la connexion de cet appareil, ou qui ne lui était pas
  destiné, s’affiche verrouillé.
- **Quand la connexion tombe :** si le serveur garde la session un moment, comme la plupart, Erevos la continue dès
  qu’il y a de nouveau une connexion, sans tout récupérer encore. Un message n’a son trait que lorsque le serveur a dit
  qu’il l’a ; celui qu’il n’a pas reçu repart tout seul, et arrive une fois.
- **Photos et fichiers :** **Photo** et **Fichier**, sous **+**, envoient un fichier jusqu’à 50 Mo, ou moins si ton
  serveur XMPP accepte moins, par l’envoi de fichiers du serveur. Dans une discussion chiffrée, il est d’abord chiffré
  sur ce téléphone, avec une clé faite pour lui seul, et la clé part dans le message, chiffrée avec OMEMO : le serveur
  ne garde ainsi que ce qu’il ne peut pas lire ; Conversations, Monal, Gajim et Dino l’ouvrent. Dans une discussion
  écrite sans chiffrement, le fichier part tel quel. Une photo, un son ou un fichier qui arrive n’est téléchargé que
  si tu touches **Afficher la photo**, **Lire** ou **Enregistrer**. Sur Android, les fichiers passent par Tor comme la
  discussion. Touche une photo affichée pour la voir sur tout l’écran, comme dans la discussion d’un contact : deux
  doigts ou un double appui zooment, elle tourne avec le téléphone, et **Enregistrer** la garde (voir Photos et
  fichiers, sous [Discuter par un serveur](#relay)).
- **Stickers :** **Sticker** envoie tes propres stickers faits à partir de photos (**Les miens**) comme des photos,
  chiffrées comme la discussion ; les autres applis XMPP les affichent comme des photos. Les séries intégrées y sont
  aussi : chaque sticker part comme son image, faite sur ton appareil. Un lot de stickers qu’envoie une autre appli
  (XEP-0449) n’est pas récupéré : il affiche ses mots.
- **Messages vocaux :** appuie longuement sur le micro sous la zone de message pour enregistrer, et relâche pour
  envoyer, comme dans une discussion Matrix. Il part comme fichier son, chiffré comme la discussion, comme Conversations
  l’envoie. Un message vocal de Conversations ou d’une autre appli XMPP (un fichier .m4a ou .ogg) s’affiche aussi comme
  message vocal, avec **Lire** et sa durée.
- **Groupes :** un **groupe privé** est réservé à ses membres, et chacun voit qui sont les autres. Chaque message y est
  chiffré avec OMEMO pour les appareils de chaque membre, comme dans les groupes privés de Conversations, si bien que les
  serveurs XMPP ne peuvent pas le lire ; ce qui a été écrit avant ton arrivée s’affiche verrouillé. Un **canal** est tout
  autre groupe : il n’est pas chiffré, donc tous ceux qui y sont, et les serveurs, peuvent le lire, et son écran le dit.
  Sur l’écran XMPP, **Nouveau groupe** crée un groupe privé sur ton serveur XMPP à partir d’un nom et des contacts que tu
  choisis, et **Rejoindre un groupe** en rejoint un par son adresse, comme nom@conference.example.org, avec son mot de
  passe s’il en demande un. Sous un groupe privé, **Membres** liste ses personnes avec leurs clés, à comparer comme dans
  une discussion, et signale celles qui n’ont aucune clé OMEMO et ne peuvent pas lire ce qui est chiffré ; son
  administrateur peut **Ajouter des personnes**. Un contact qui t’invite dans un groupe s’affiche sous **Invitations à
  des groupes**, avec **Rejoindre** et **Refuser** ; l’invitation de toute autre personne n’est pas montrée. Tes groupes
  suivent les autres apps XMPP de ton compte par ses marque-pages : un groupe rejoint là-bas l’est ici aussi, et
  **Quitter le groupe** le quitte là-bas aussi. Un canal ne signale que les messages qui te nomment. Dans un groupe,
  **propriétaire** et **admin** s’affichent à côté des membres qui le sont, et la **Description** du groupe s’affiche
  sous son sujet. Quand le serveur du groupe donne à chacun une marque qui reste la sienne, Erevos distingue les gens
  par elle et non par leur nom : **Pas la personne qui avait ce nom avant** s’affiche quand quelqu’un d’autre a pris un
  nom, et **S’appelait Anne avant** quand une personne a changé le sien.
- **Gérer un groupe :** les admins d’un groupe voient **Gérer le groupe** sur son écran. Ils mettent le **Sujet** ; le
  propriétaire peut aussi le **renommer**. Dans un groupe privé, chaque membre a **Retirer** (les messages du groupe
  ne lui arrivent plus, et un admin peut le rajouter) et **Bannir** (il ne peut plus revenir tant qu’un admin ne
  l’autorise pas) ; le propriétaire peut **Nommer admin** un membre ou le **Retirer comme admin**. Dans un canal,
  **Gérer le groupe** liste qui s’y trouve, chacun avec **Retirer**. Les admins ne peuvent pas retirer d’autres admins
  ; seul le propriétaire le peut. Le propriétaire fixe aussi la **Description** du groupe ; certains serveurs n’en
  autorisent pas, et Erevos le dit.
- **Appels :** les deux tuiles en haut de la discussion appellent la personne, en voix ou en vidéo, sur le même écran
  d’appel que les appels propres d’Erevos, et ses appels sonnent ici de la même façon, tant que cet espace est ouvert ;
  un appel de quelqu’un qui n’est pas dans tes contacts s’affiche seulement comme manqué. Cela marche avec les apps qui
  appellent comme Conversations (Jingle, avec la sonnerie de XEP-0353). L’appel lui-même est chiffré (DTLS-SRTP), mais
  l’empreinte de sa clé passe par les serveurs XMPP telle quelle, sans chiffrement de bout en bout, donc ces serveurs
  pourraient se mettre entre les deux. Il passe par le serveur d’appel de cet espace s’il y en a un, sinon par le serveur
  TURN du serveur XMPP, et seulement par lui, donc l’autre personne n’apprend pas ton adresse ; sans aucun des deux, il
  passe directement, et elle l’apprend. Un appel ne passe jamais par Tor : le serveur d’appel ou le serveur TURN voit
  l’adresse de ce téléphone.
  Dans un appel vocal, chacun de vous peut activer la vidéo : **Ajouter la vidéo**, sur l’écran de l’appel, allume ta
  caméra et demande d’abord à l’autre personne, qui choisit **Pas maintenant** ou **Activer la vidéo**. La vidéo ne
  démarre que si elle dit oui, et un non laisse l’appel comme il était. Cela marche avec les applis qui ajoutent la
  vidéo à un appel comme Conversations.
- **Appels de groupe :** dans un groupe privé où tu es, les deux tuiles en haut lancent un appel vocal ou un appel vidéo
  dans le groupe, et un appel lancé dans l’un de tes groupes sonne ici, tant que cet espace est ouvert. Tant qu’un appel
  est en cours dans un groupe, une tuile en haut et une ligne sous son nom le disent, et toucher l’une ou l’autre
  rejoint l’appel, jusqu’à ce que sa dernière personne parte. Cela marche avec Dino, qui appelle dans les groupes de la
  même façon (MUJI) : chaque appel a un salon à lui sur le service de groupes, que seuls les membres du groupe peuvent
  rejoindre, et chaque téléphone de l’appel se connecte directement à chacun des autres, comme dans les appels de groupe
  propres d’Erevos, par le serveur d’appel de cet espace ou par le serveur TURN du serveur XMPP, huit personnes au plus.
  Comme dans un appel avec une personne, l’appel est chiffré (DTLS-SRTP), mais les empreintes de ses clés, et les
  invitations, passent par les serveurs XMPP telles quelles, et le service de groupes voit qui est dans l’appel et
  quand. Le compte XMPP propre aux discussions masquées appelle dans ses groupes de la même façon, tant que les
  discussions masquées sont ouvertes ; fermées, avec **Recevoir une fois fermées** activé, un appel qui arrive dans l’un
  de ses groupes s’affiche comme manqué.
- **Pas anonyme :** le serveur XMPP voit ton compte, tes contacts, qui parle avec qui et quand, et, sans Tor, d’où. Le
  serveur de l’autre personne voit la même chose de ses discussions avec toi.
- **Par Tor :** sur Android, XMPP suit le choix de cet espace sous **Réglages** → **Serveur et réseaux** → **Tor** : avec
  **Messages**, il passe par Tor dès que Tor est prêt, et en direct tant que Tor démarre ou quand il échoue ; avec
  **Tout**, seulement par Tor ; avec **Rien**, en direct. L’écran XMPP dit par où il passe en ce moment. Là où Erevos ne
  peut pas ouvrir de connexion propre (l’appli web, un ordinateur), il utilise le WebSocket du serveur, en direct, et un
  serveur sans WebSocket n’est pas joignable.
- **Notifications :** un message qui arrive affiche une notification et compte dans le nombre sur l’icône d’Erevos,
  comme dans les discussions d’Erevos lui-même, tant que cet espace est ouvert ; sur un ordinateur, tant qu’Erevos
  tourne. Sur Android, **Notifications**, en bas d’une discussion, la met en sourdine ou lui donne un son à elle ; une
  discussion en sourdine ne compte pas. **Apparence de la discussion**, à côté, donne à la discussion un aspect à elle.
- **Options de la discussion :** le bouton à curseurs à côté de là où tu écris, ou **⋯** en haut, les ouvre toutes
  dans une liste bien rangée, à portée quelle que soit la longueur de la discussion : **Notifications**, **Apparence
  de la discussion**, le PIN, les captures et les messages éphémères sous **Cette discussion**, puis recherche,
  médias, un jour et export sous **Trouver**.
- **Tant que cet espace est fermé :** sur Android, **Signaler les nouveaux messages**, sous **Tant que cet espace est
  fermé** sur l’écran XMPP, laisse cet espace dire « New message » quand quelque chose arrive sur XMPP pendant qu’un
  autre espace est ouvert, comme le font ses propres discussions avec **Aussi quand un autre espace est ouvert** dans
  **Réglages** → **Notifications** → **En arrière-plan**, qu’il faut aussi. Il ne dit jamais quoi, de qui ni dans quelle
  discussion, et un appel ne sonne pas alors : seule la clé de l’espace ouvre ce qui est arrivé. Pour cela, le serveur
  XMPP signale chaque message au propre serveur de cet espace tant qu’aucune appli du compte n’est active : le serveur XMPP
  apprend le nom de ce serveur, et ce serveur quand des messages arrivent. Désactivé tant que vous ne l’activez pas ; il faut
  un serveur mis à jour pour cela, que les serveurs XMPP puissent joindre (son propriétaire ouvre un port pour eux), et un
  serveur XMPP qui envoie des notifications aux applis inactives, comme la plupart.
- **Un nouveau compte :** sur l’écran de connexion, **Créer un nouveau compte** en crée un sur un serveur XMPP qui le
  permet (XEP-0077), à partir d’une adresse et d’un mot de passe. Un serveur qui demande un captcha, ou ne crée de
  comptes que sur son site, le dit et donne sa page s’il en a une ; crée le compte là-bas, puis connecte-toi ici.
- **Mot de passe et suppression :** **Compte**, sur l’écran XMPP, a **Changer le mot de passe** et **Supprimer le
  compte**, qui supprime le compte du serveur pour de bon, après deux questions, la seconde demandant l’adresse.
  Erevos oublie ses clés ; l’adresse ne pourra peut-être pas être recréée.
- **Trouver des groupes :** **Trouver un groupe** a **Groupes sur ton serveur**, ceux que le serveur laisse trouver à
  tous, et **Chercher des groupes publics**, qui interroge search.jabber.network : il apprend les mots que tu cherches
  et voit le nom de ton serveur, et ton serveur non. Un groupe public est un canal, non chiffré.
- **Positions :** **Position** envoie où tu es comme un lien geo:, comme le fait Conversations, chiffré comme le chat
  ; une position qui arrive ainsi s’affiche comme position, avec **Ouvrir la carte** sur Android.
- **Aperçus des liens :** dans un chat écrit sans chiffrement, avec les **Aperçus des liens** activés, le premier lien
  part avec son aperçu (XEP-0511), et un aperçu qui arrive ainsi s’affiche sous les mots. Un chat chiffré n’en envoie
  aucun, car il dirait aux serveurs ce qu’est le lien.

**Pourquoi :** les discussions propres à Erevos cachent qui parle avec qui ; un serveur XMPP ne le peut pas. Les
discussions XMPP restent donc à part et marquées, pour les personnes que tu ne joindrais autrement que sur XMPP.

- **Ce qu’un message porte :** les marques de l’aspect des mots et des adresses web à toucher, comme dans une
  discussion Matrix, avec **Appareil photo**, **Vidéo**, **Carte de contact** et **Qualité de la photo** (voir
  [Matrix](#matrix)). Dans un groupe, taper @ propose ses membres, et un appui écrit le nom de celui-ci dans le
  groupe, comme le fait Conversations.
- **Un nom à toi :** **Lui donner un nom ici**, au pied de la discussion d’un contact, garde un nom à toi pour lui
  dans tes contacts sur ton serveur XMPP, donc tes autres apps XMPP le montrent aussi. Il n’est pas prévenu. Laisse-le
  vide pour montrer de nouveau son adresse.
- **Brouillons :** ce que tu tapes et n’envoies pas reste comme brouillon de la discussion, chiffré sur ce téléphone
  seulement. Il revient quand tu rouvres la discussion, même après la fermeture d’Erevos, et la liste de l’écran
  d’accueil le montre sur la ligne de la discussion comme **Brouillon**.
- **Envoyer plus tard :** garde le doigt sur **Envoyer**, ou, le message écrit, appuie sur **+** puis sur **Envoyer
  plus tard**, et choisis une heure (**Dans 1 heure**, **Ce soir 20:00**, **Demain 09:00**, ou n’importe quel jour et
  heure) et touche **Envoyer plus tard**. Le message attend sur ce téléphone, chiffré, en pointillés après les
  messages de la discussion avec son heure, et part de ce téléphone à cette heure tant qu’Erevos est déverrouillé, sur
  Android en arrière-plan aussi ; sinon dès qu’il est de nouveau déverrouillé. Texte seulement. Touche-le pour
  l’envoyer tout de suite ou le supprimer. Dans les discussions masquées, il part seulement tant qu’elles sont
  ouvertes, sauf si elles reçoivent aussi fermées. Un message qu’une sauvegarde restaurée a ramené, dont l’heure était
  passée avant la restauration, ne part pas tout seul : le téléphone d’où vient la sauvegarde l’a peut-être déjà
  envoyé.
- **Renvoyer :** un message à toi qui affiche **Non envoyé** a **Renvoyer** et **Supprimer** dans son menu.
- **Me rappeler :** le menu d’un message a **Me rappeler**. Choisis une heure : le message, avec le nom de sa
  discussion, va dans **Discussion avec moi-même** et te le rappelle alors. Il faut **Erevos** activé dans
  [Modules](#modules).
- **Messages éphémères :** **Messages éphémères**, dans **Options de la discussion**, supprime de ce téléphone les
  nouveaux messages ce délai après leur envoi, et **Message éphémère**, sous **+**, le fait pour le prochain message
  seulement. L’autre côté les garde : XMPP n’a aucun moyen de les supprimer là-bas. Les messages déjà ici restent.
- **Apparaître hors ligne :** en bas d’une discussion avec une personne, **Apparaître hors ligne** te montre hors
  ligne pour elle, quoi que ton compte montre aux autres, et ne lui dit rien de ce que tu lis ou tapes, ni que ses
  messages sont arrivés. Un groupe que vous partagez te montre toujours. Cela vaut pour la connexion de ce téléphone
  seulement.
- **Vérifier en personne :** sous **Leurs clés**, **Vérifier en personne** montre un code de ton adresse et de tes
  clés, comme le fait Conversations. Photographie le leur là : chacun de leurs appareils dont la clé correspond est
  marqué vérifié. Une clé qui diffère ne marque rien et le dit : quelqu’un est peut-être entre vous, ou ils ont changé
  d’appli. Rien n’est envoyé.
- **Contacts bloqués :** l’écran XMPP liste qui le compte bloque, avec **Débloquer**.

## Discussions avec d’autres applis Nostr {#nostr-chats}

Dans **Réglages** → **Serveur et réseaux** → **Discussions Nostr**, un espace peut avoir sa propre clé Nostr, pour
discuter en tête-à-tête ou en groupe avec des personnes qui utilisent Damus, Amethyst, Primal, 0xchat ou une autre appli
Nostr qui envoie les messages privés comme le demande NIP-17. Ce n’est pas [Par Nostr](#nostr), qui porte les
discussions propres à Erevos.

- **La clé :** **Créer une clé Nostr** en crée une pour cet espace ; **Ou apporter une clé d’une autre appli Nostr**
  prend le nsec d’une clé que tu as déjà, et lit ce que ses serveurs gardent encore. La clé et ses discussions sont
  gardées chiffrées dans cet espace, et sont dans les sauvegardes : après une restauration, elles reviennent telles
  qu’elles étaient. Ses discussions masquées peuvent avoir une clé Nostr à elles, voir [Discussions masquées](#hidden).
  **Afficher la clé secrète (nsec)** l’affiche, pour la noter ou l’emporter dans une autre appli : qui l’a lit ces
  discussions et écrit en ton nom.
- **Ta clé Nostr :** donne son npub aux personnes qui doivent t’écrire, avec **Copier** ou **Afficher le code QR**.
  **Ton nom**, si tu en donnes un, est public : les autres applis Nostr l’affichent à la place de ton npub. Seul le nom y change :
  une photo ou des mots qu’une autre appli de ta clé a mis dans ton profil restent.
- **Discussions :** **Nouvelle discussion** prend son npub (ou nprofile), depuis son profil dans son appli, ou un nom
  comme nom@example.org (NIP-05). **Afficher les personnes que tu suis**, juste dessous, liste les personnes que suit
  ta clé Nostr (sa liste publique de personnes suivies, cherchée aussi sur des serveurs qui rassemblent de telles listes
  et sur les serveurs où écrit ta clé), avec leurs noms : touches-en une pour lui écrire. Quand il ne trouve personne, il
  dit pourquoi, de qui il a cherché la liste et comment chaque serveur a répondu. Rien n’est chargé avant que tu appuies
  dessus, et aucune photo de profil. Les discussions sont aussi dans la liste de l’accueil, chacune marquée **Nostr** ;
  le bouton **Nostr** n’affiche qu’elles, et là **Ajouter un contact** ouvre cet écran.
  **Lui donner un nom ici** donne à une discussion un nom que toi seul vois.
- **Groupes :** **Nouveau groupe** en crée un avec deux personnes ou plus parmi celles avec qui tu discutes, vingt au
  plus, avec un nom si tu veux. Les groupes Nostr n’ont pas d’administrateurs : un groupe, ce sont les personnes que
  nomment ses messages, chaque message va à chacune, chiffré pour chacune, et personne ne peut y être ajouté ou retiré
  ensuite ; un groupe avec d’autres personnes est un nouveau groupe. **Nommer ce groupe** le renomme pour tous, avec ton
  prochain message. Un message qu’une autre appli t’envoie, à toi et à d’autres, s’affiche aussi comme un groupe, chaque
  message avec qui l’a écrit.
- **Photos et fichiers :** **Photo** et **Fichier**, sous **+**, en envoient un de 20 Mo au plus. Il est chiffré sur
  ce téléphone avec une clé faite pour lui seul (AES-GCM, comme le demande NIP-17) et déposé sur un serveur de
  fichiers Blossom, qui ne garde que ce qu’il ne peut pas lire ; sa clé va dans le message, chiffrée comme les
  messages, et l’envoi est signé par une clé faite pour lui seul, si bien que le serveur n’apprend pas à qui il est.
  Sur Android, les fichiers passent par Tor comme ces discussions. **Serveurs de fichiers** dit où ils vont, au
  premier qui en accepte un : blossom.primal.net, blossom.band et nostr.download, sauf si tu les changes. Une photo ou
  un fichier qui arrive n’est récupéré que quand tu touches **Afficher la photo** ou **Enregistrer**, et ne s’ouvre que
  s’il est celui qui a été envoyé.
  Touche une photo affichée pour la voir sur tout l’écran, comme dans la discussion d’un contact : deux doigts ou un
  double appui zooment, elle tourne avec le téléphone, et **Enregistrer** la garde (voir Photos et fichiers, sous
  [Discuter par un serveur](#relay)).
- **Réactions :** appuie longuement sur un message pour ouvrir son menu et réagir avec 👍, ❤️, 😂, 😮, 😢 ou 🙏, ou avec
  l’une de celles derrière **+** ; dessous s’affichent les réactions, la dernière de chaque personne, comme les autres
  applis Nostr les envoient (NIP-25). Appuie sur une réaction sous un message pour ajouter la même, ou sur la tienne
  pour la retirer ; les applis des autres sont priées de la retirer.
- **Réponses :** **Répondre**, dans le menu d’un message maintenu, lui répond. Le message s’affiche au-dessus du champ
  du message, avec une ✕ pour l’abandonner, puis au-dessus de ta réponse dans la discussion, où un appui mène à lui. Les
  autres applis Nostr l’affichent aussi comme une réponse (NIP-17 la marque comme réponse). Une photo, un fichier ou un
  message vocal envoyé pendant qu’il s’affiche lui répond aussi. **Copier**, dans le même menu, prend les mots d’un
  message.
- **Messages vocaux :** maintiens le micro sous le champ du message pour enregistrer, et relâche pour envoyer ; glisse
  vers la gauche avant de relâcher pour abandonner l’enregistrement. Une minute au maximum, et un appui de moins d’une
  seconde n’envoie rien. Il part comme un fichier : chiffré sur ce téléphone et déposé sur un serveur de fichiers, avec
  sa durée dans le message ; qu’une autre appli le lise comme un message vocal ou comme un fichier son, c’est à elle
  d’en décider. Un message qui arrive avec sa durée se lit avec **Lire**, et n’est récupéré que quand tu le lis.
- **Épingler pour moi :** garde un message en haut de la discussion, sur ce téléphone seulement ; personne d’autre ne le
  voit.
- **Sélectionner :** choisit plusieurs messages à **Copier**, à **Transférer** dans une autre discussion Nostr (les
  photos et les fichiers sont renvoyés) ou à **Supprimer**. Supprimer les retire de ce téléphone et demande aux applis
  des autres de supprimer aussi les tiens : leurs applis peuvent le faire ou non.
- **Ce téléphone ou tout le monde :** **Supprimer** demande d’abord : **Ce téléphone** les supprime ici seulement, et
  ils restent cachés s’ils reviennent ; **Pour tout le monde** demande aussi aux applis des autres de supprimer les
  tiens (NIP-09), ce qu’elles feront ou non.
- **Stickers :** **Sticker** envoie tes propres stickers faits à partir de photos (**Les miens**) comme des photos,
  chiffrées : les autres applis Nostr les affichent comme des photos. Les séries intégrées y sont aussi : chaque sticker
  part comme son image, faite sur ton appareil.
- **Chiffrement :** chaque message est chiffré pour l’autre personne et signé par toi, puis enveloppé de nouveau par une
  clé créée pour ce seul message, son heure reculée jusqu’à deux jours (NIP-17, avec NIP-44 et NIP-59). Les serveurs
  voient à qui il est destiné, pas qui l’a écrit, quand, ni ce qu’il dit. Une copie va à tes propres serveurs, pour que
  tes autres applis Nostr avec cette clé lisent aussi. C’est le code propre d’Erevos, non audité, vérifié avec l’exemple
  de NIP-17 lui-même et face à nostr-tools.
- **Où arrivent tes messages :** les serveurs auxquels les autres applis envoient tes messages : relay.damus.io, nos.lol
  et relay.primal.net si tu ne les changes pas, trois au plus. Erevos les fait connaître aux autres applis (une liste
  kind 10050) quand ils changent et une fois par semaine. Il envoie aux serveurs que nomme l’appli de l’autre personne ;
  une appli qui n’en nomme aucun ne peut pas encore recevoir de message, et Erevos le dit. Une clé venue d’une autre
  appli lit là où cette appli a dit que tes messages arrivent (sa propre liste kind 10050), sauf si tu les as changés
  ici, et redit cette liste, si bien que les deux applis reçoivent les mêmes messages ; elle lit ces serveurs depuis leur
  début, et récupère une fois ce que les serveurs nommés dans d’anciennes listes de la clé gardent encore.
- **Anciens messages privés :** beaucoup d’applis envoient et gardent encore des messages privés à l’ancienne manière
  (NIP-04, kind 4) ; Damus et Primal les ont montrés pendant des années. Erevos les lit aussi, passés et nouveaux, et
  les montre dans les mêmes discussions : sur les serveurs où arrivent tes messages et sur quatre autres au plus, ceux
  que lit l’autre appli de ta clé (sa liste kind 10002, pour une clé venue d’une autre appli) et relay.damus.io,
  nos.lol et relay.primal.net. Ces messages sont chiffrés eux aussi, mais les serveurs voient qui a écrit à qui, et
  quand. Erevos lui-même n’envoie qu’à la manière de NIP-17.
- **Publications publiques :** dans une discussion avec une personne, **Publications publiques** montre ce que la
  personne publie pour tous (kind 1) et les publications d’autres personnes qu’elle a repartagées, les plus récentes
  d’abord, trente à la fois, avec **Publications plus anciennes** pour en voir plus. C’est en lecture seule : d’ici, on
  ne peut ni répondre, ni réagir, ni publier. C’est cherché à l’ouverture, sur les serveurs utilisés pour les recherches
  et sur ceux où, selon sa liste de serveurs (NIP-65), elle écrit, comme le dit le choix de Tor de cet espace, et rien
  n’en est gardé. Aucune image ni aucun lien n’est ouvert : ils s’affichent sous forme d’adresses, qui peuvent être
  copiées. Une publication avec un avertissement de contenu montre ses mots après un appui sur **Afficher**. Un compte
  qui ne publie que pour tous, comme celui d’un projet, n’envoie pas de messages privés : sa discussion reste vide, et
  ses publications sont ici.
- **Le fil public :** sur l’écran d’accueil, le bouton **Public** montre un seul fil avec ce que les personnes que suit
  ta clé Nostr publient pour tout le monde, et ce qu’elles ont partagé à nouveau, et avec les messages des salons Matrix
  publics où tu es (des salons que n’importe qui peut rejoindre), les plus récents d’abord, comme dans Amethyst : le
  visage de qui a écrit, avec un petit **N** ou **M**, son nom, quand, les mots, les photos dans la publication (une en
  pleine largeur, de deux à quatre en grille) et, pour le premier lien, une carte avec son image, son site, son titre et
  une ligne. Pour Matrix, la ligne sous le nom dit le salon et son serveur : touche-la pour ouvrir le salon. D’autres
  viennent quand tu arrives au bout, ou avec **Publications plus anciennes** ; tire la liste vers le bas pour les plus
  récentes (dans un navigateur, **Chercher de nouveau**). Suivre des gens se fait toujours dans une autre appli Nostr
  avec la même clé. Ta liste de suivis, où ils écrivent (leurs listes NIP-65) et leurs publications ne sont cherchés que
  tant que le fil s’affiche, sur les serveurs des recherches, sur ceux qui rassemblent des listes et sur ceux où ils
  écrivent, comme le dit le choix Tor de l’espace ; les noms seulement pour les publications affichées. Rien n’est gardé.
  **Photos**, au-dessus du fil, est le choix qui compte pour la vie privée. Une photo ou une carte de lien vient du
  serveur où la personne qui a écrit la publication l’a mise, et ce serveur voit l’adresse d’où elle a été récupérée, par
  Tor celle d’une sortie de Tor, et que quelqu’un l’a ouverte. **Toujours** les affiche tout de suite, par Tor quand Tor
  est activé dans cet espace ; **Seulement par Tor** les affiche seulement quand Tor est activé, et sinon sur appui ;
  **Sur appui** n’en récupère aucune avant que tu l’appuies. **Aperçus des liens** active ou coupe les cartes. Rien n’est
  récupéré tant que le fil ne s’affiche pas, une photo n’est gardée que tant que sa publication s’affiche, et aucune
  n’est enregistrée ; celle qui ne vient pas montre **Afficher la photo** pour réessayer. Seules sont récupérées des
  adresses sur internet, jamais une de ce téléphone ni de ton réseau domestique.
  Sous une publication Nostr : **Répondre** écrit une réponse, **Partager à nouveau** la montre à tes abonnés (il demande
  d’abord), le cœur l’aime, et la flèche partage un lien vers elle. Ses trois points : **Copier le texte**, les
  **Publications publiques** de qui l’a écrite, **Lui écrire**, et **Reprendre** pour une publication de toi. Touche une
  publication pour l’ouvrir avec le nombre de personnes qui l’ont aimée et partagée, et ses réponses. **Nouvelle
  publication**, le stylo, écrit une publication publique, avec jusqu’à quatre photos. Les réponses, les partages, les
  « J’aime » et les publications sont publics et signés avec la clé Nostr de l’espace : n’importe qui peut les lire, et
  ils montrent qu’ils sont de toi ; une photo que tu ajoutes est mise non chiffrée sur le serveur de fichiers de
  l’espace, comme doit l’être celle d’une publication publique. Sous un message Matrix : **Répondre**, **Réagir** (un
  choix de six) et partager (un lien matrix.to), et dans ses trois points **Copier le texte** et **Ouvrir le salon**.
  C’est toujours la clé et le compte de cet espace, jamais ceux des discussions masquées.
- **Sondages :** dans le fil public, un sondage s’affiche avec ses réponses, pour **Voter** et, tant qu’il est ouvert,
  avec **Résultats**. **Nouvelle publication** puis **Sondage** en crée un : jusqu’à 10 réponses, une ou plusieurs au
  choix, ouvert 1, 3 ou 7 jours. Les votes sont publics : tout le monde peut voir ce que tu as choisi. Une réaction à
  toi sous une publication se retire en appuyant de nouveau dessus.
- **Émojis personnalisés :** dans le fil public, les émojis que font d’autres applis se chargent comme les photos des
  publications, comme le disent plus haut **Photos** et Tor. Dans les discussions privées, ils s’affichent comme :nom:
  et ne sont jamais chargés.
- **Marques :** un ✓ dès qu’un de ses serveurs a accepté le message. NIP-17 ne renvoie rien : ni quand son appli l’a, ni
  quand la personne le lit. Lire une discussion ici ne le dit à personne.
- **Pas anonyme :** ta clé est la même pour tous ceux à qui tu écris, et quiconque a un npub peut lui écrire. Les serveurs
  où arrivent tes messages voient ta clé les lire et, sans Tor, d’où. Seule la connexion qui lit tes serveurs leur dit qui
  lit, quand un serveur le demande (NIP-42) ; l’envoi et la recherche de personnes, jamais.
- **Par Tor :** sur Android, les discussions Nostr suivent le choix de cet espace sous **Réglages** → **Serveur et
  réseaux** → **Tor** : avec **Messages**, elles passent par Tor dès que Tor est prêt, et en direct tant que Tor démarre
  ou quand il échoue ; avec **Tout**, seulement par Tor ; avec **Rien**, en direct. L’écran dit par où elles passent en
  ce moment. Dans l’appli web et sur un ordinateur, elles passent en direct.
- **Notifications :** un message qui arrive affiche une notification et compte dans le nombre sur l’icône d’Erevos,
  comme dans les discussions d’Erevos lui-même, tant que cet espace est ouvert ; sur un ordinateur, tant qu’Erevos
  tourne. Sur Android, **Notifications**, en bas d’une discussion, la met en sourdine ou lui donne un son à elle ; une
  discussion en sourdine ne compte pas. **Apparence de la discussion**, à côté, donne à la discussion un aspect à elle.
- **Options de la discussion :** le bouton à curseurs à côté de là où tu écris, ou **⋯** en haut, les ouvre toutes
  dans une liste bien rangée, à portée quelle que soit la longueur de la discussion : **Notifications**, **Apparence
  de la discussion**, le PIN, les captures et les messages éphémères sous **Cette discussion**, puis recherche,
  médias, un jour et export sous **Trouver**.
- **Pas encore :** les fichiers qu’une autre appli chiffre autrement (ils s’affichent comme un fichier qu’Erevos ne sait
  pas ouvrir).

**Pourquoi :** beaucoup de gens sont sur Nostr et y resteront. Ainsi tu leur écris depuis Erevos, à part et marqué, car
une clé Nostr est la même pour tous ceux à qui tu écris, alors que les discussions propres à Erevos cachent qui parle
avec qui.

- **Ce qu’un message porte :** comme dans une discussion Matrix (voir [Matrix](#matrix)), et **Position**, qui envoie
  où tu es comme une adresse geo: et un lien de carte que toute app Nostr peut afficher ; un lieu envoyé ainsi
  s’affiche comme un lieu. Dans un groupe, taper @ propose ses membres, nommés pour que toute app Nostr sache de qui
  il s’agit. Un message que tu transfères est marqué **Transféré** sur ton téléphone seulement.
- **Brouillons :** ce que tu tapes et n’envoies pas reste comme brouillon de la discussion, chiffré sur ce téléphone
  seulement. Il revient quand tu rouvres la discussion, même après la fermeture d’Erevos, et la liste de l’écran
  d’accueil le montre sur la ligne de la discussion comme **Brouillon**.
- **Envoyer plus tard :** garde le doigt sur **Envoyer**, ou, le message écrit, appuie sur **+** puis sur **Envoyer
  plus tard**, et choisis une heure (**Dans 1 heure**, **Ce soir 20:00**, **Demain 09:00**, ou n’importe quel jour et
  heure) et touche **Envoyer plus tard**. Le message attend sur ce téléphone, chiffré, en pointillés après les
  messages de la discussion avec son heure, et part de ce téléphone à cette heure tant qu’Erevos est déverrouillé, sur
  Android en arrière-plan aussi ; sinon dès qu’il est de nouveau déverrouillé. Texte seulement. Touche-le pour
  l’envoyer tout de suite ou le supprimer. Dans les discussions masquées, il part seulement tant qu’elles sont
  ouvertes, sauf si elles reçoivent aussi fermées. Un message qu’une sauvegarde restaurée a ramené, dont l’heure était
  passée avant la restauration, ne part pas tout seul : le téléphone d’où vient la sauvegarde l’a peut-être déjà
  envoyé.
- **Me rappeler :** le menu d’un message a **Me rappeler**. Choisis une heure : le message, avec le nom de sa
  discussion, va dans **Discussion avec moi-même** et te le rappelle alors. Il faut **Erevos** activé dans
  [Modules](#modules).
- **Messages éphémères :** **Messages éphémères**, dans **Options de la discussion**, supprime de ce téléphone les
  nouveaux messages, envoyés ou reçus, ce délai après leur envoi. Les tiens portent ce délai (NIP-40), donc leur appli
  et les serveurs qui le respectent les suppriment alors ; les autres les gardent. **Message éphémère**, sous **+**, le
  fait pour le prochain message seulement. Un message qui arrive avec son propre délai part à ce moment-là.
- **Bloquer :** **Bloquer**, en bas d’une discussion, jette sur ce téléphone ce qu’envoie cette clé, sans le lire ;
  cela ne revient pas si tu la débloques. Elle n’est pas prévenue : Nostr ne peut empêcher personne de t’écrire.
  **Contacts bloqués**, sur l’écran des discussions Nostr, les liste, avec **Débloquer**.
- **Vérifier en personne :** dans une discussion avec une personne, **Vérifier en personne** montre le code de ta clé.
  Photographie le code que montre leur appli (nostr:npub…) : la discussion est marquée vérifiée quand c’est la clé de
  cette discussion. Rien n’est envoyé.

## SMS {#sms}

Sur Android, Erevos peut être l’app SMS du téléphone : sous **Réglages** → **Téléphone et SMS** → **SMS** → **Erevos
comme app SMS**, appuie sur **Faire d’Erevos l’app SMS**. L’écran d’accueil montre alors les SMS et les discussions
Erevos dans une seule liste.

> **Les SMS et MMS ne sont pas chiffrés par Erevos.** Ils voyagent comme tout SMS, et restent dans le stockage SMS
> d’Android lui-même, où toute app autorisée à lire les SMS les voit et où les sauvegardes d’Android les contiennent.
> Seules les discussions Erevos sont chiffrées de bout en bout.

- **Les SMS d’avant :** rien à importer. Erevos montre les SMS et MMS déjà sur le téléphone, depuis le stockage propre
  d’Android, où ils restent pour toute autre app SMS. Android les garde, non scellés par Erevos, comme avec toute app
  SMS.
- **Si Erevos ne devient pas l’app SMS :** Android 15 et plus récent peut l’empêcher pour une app installée depuis un
  navigateur. Sous **Réglages** → **Téléphone et SMS** → **SMS** → **Erevos comme app SMS**, appuie sur **Ouvrir les
  applis par défaut** → **Appli SMS** → Erevos. Si Android parle d’un paramètre restreint, ouvre les **infos sur l’appli
  Erevos**, appuie sur **⋮** en haut à droite → **Autoriser les paramètres restreints**, et choisis de nouveau Erevos.
- **Quand un SMS arrive :** une notification dit « Nouveau message », sans qui l’a envoyé ni ce qu’il dit. Si aucune
  n’arrive, **Erevos comme app SMS** affiche **Autoriser les notifications** tant qu’Android les bloque.
- **Codes à usage unique :** un SMS qui dit contenir un code (d’une banque, d’une connexion), dans n’importe laquelle
  des langues de l’app, reçoit **Copier le code** en dessous dans la discussion, et sur sa notification aussi, sans que
  le code s’y affiche ; sur Android 12 et plus récent, le bouton de la notification demande d’abord de déverrouiller le
  téléphone. Seuls ses 4 à 8 chiffres sont copiés, jamais un numéro de téléphone, un montant, une date ou une heure, et
  Android n’en montre aucun aperçu. Toute app qui lit le presse-papiers peut les lire, alors colle le code rapidement.
- **Répondre depuis la notification :** **Réglages** → **Téléphone et SMS** → **SMS** → **Ce que dit un SMS, sur sa
  notification**, désactivé au début, montre sur la notification d’un SMS qui a écrit et quoi tant que cet espace
  est ouvert, avec **Répondre**, qui envoie un SMS simple par la SIM d’arrivée, et **Marquer comme lu**. Quiconque
  voit l’écran le voit ; verrouillé, ou avec un autre espace ouvert, la notification redit seulement « Nouveau
  message », et celle avec un code à usage unique toujours.
- **Si aucun SMS ne s’affiche :** Android 15 et plus récent bloque l’autorisation SMS pour une app installée depuis un
  navigateur. Sous **Réglages** → **Téléphone et SMS** → **SMS** → **Erevos comme app SMS**, appuie sur **Autoriser les
  SMS**. Si Android parle d’un paramètre restreint, ouvre les **infos sur l’appli Erevos**, appuie sur **⋮** en haut à
  droite → **Autoriser les paramètres restreints**, et autorise les SMS sous **Autorisations**. Les discussions envoyées
  en RCS (« chat » dans Google Messages) restent dans cette app et ne s’affichent pas. **Erevos comme app SMS** dit
  combien de conversations SMS Erevos lit, ou pourquoi il n’a pas pu les lire.
- **Écrire à quelqu’un qui a {=Erevos} :** cela passe par Erevos, chiffré de bout en bout, dès que son numéro est associé à
  son contact. Associe-le à la main dans la conversation SMS, ou laisse une invitation cachée le trouver. À partir de
  là, sa conversation SMS ouvre sa discussion.
- **Ses SMS dans la discussion :** les SMS et MMS avec son numéro, ceux d’avant et ceux qui arrivent, s’affichent parmi
  les messages de la discussion selon l’heure, chacun bordé et marqué **SMS (non chiffré)**, avec son ✓ et ses photos.
  Appuie longuement sur l’un d’eux pour le copier, le transférer ou le supprimer, comme dans la conversation SMS. Ils
  restent dans les SMS du téléphone, jamais dans l’historique scellé de la discussion ; seule la conversation avec ce
  numéro-là s’affiche, pas un MMS de groupe, et seulement tant qu’Erevos est l’app SMS ou peut lire les SMS, jamais dans
  les discussions masquées. Les plus récents s’affichent d’abord : **Afficher les SMS plus anciens**, au-dessus d’eux,
  en amène d’autres, et la recherche de la discussion les trouve aussi. Ouvrir la discussion les lit tous, les plus
  anciens aussi, si bien qu’aucun ne reste compté sur l’écran d’accueil. Un numéro sur sa fiche de contact fait de même,
  sans l’associer.
- **Un SMS ordinaire à ton contact :** quand il n’y a pas internet, par exemple. **SMS ordinaire** dans les **Détails**
  de la discussion ouvre sa conversation SMS pour l’y écrire, et **+** → **Envoyer par SMS**, ou **Par SMS** quand tu
  maintiens la flèche d’envoi, envoie ce que tu as tapé en SMS, après avoir demandé. Il s’affiche dans la discussion
  comme un SMS. L’opérateur téléphonique peut le lire. Un SMS ne peut ni disparaître ni répondre à un message : avec le
  chronomètre activé, ou un message auquel tu réponds, Erevos le dit quand il demande.
- **Invitations cachées :** avec le premier SMS à un numéro qui n’est pas un contact, Erevos envoie aussi une courte
  invitation cachée. Aucune ne part vers le numéro d’un contact Erevos, associé ou sur sa fiche de contact. Un
  téléphone sans {=Erevos} n’affiche rien ; un téléphone avec {=Erevos} répond par le serveur et les deux deviennent
  contacts. Il ne répond de lui-même qu’à un numéro qu’il connaît, dans tes contacts ou un numéro auquel tu as écrit
  par SMS ; pour tout autre, il demande d’abord, **Une invitation par SMS**, car l’expéditeur d’un SMS peut être
  inventé. Chaque numéro est sollicité une fois par mois au plus, et **Désactiver les invitations**, sous **Réglages**
  → **Téléphone et SMS** → **SMS** → **Trouver Erevos derrière un numéro**, les arrête.

**Pourquoi :** pour que deux téléphones {=Erevos} se trouvent à partir d’un simple numéro de téléphone, sans serveur qui
connaît les numéros. L’invitation est un SMS de données, que les apps de messagerie n’affichent pas, si bien qu’un
téléphone sans {=Erevos} n’affiche rien.

- **Tous les autres :** un SMS ordinaire, marqué SMS. L’opérateur téléphonique peut le lire, comme il lit tout SMS.
- **✓ et ✓✓✓ :** un SMS à toi affiche ✓ dès qu’il est parti, et ✓✓✓ dès que l’accusé de réception du réseau dit qu’il
  est arrivé sur son téléphone, ou « non distribué ». Certains opérateurs n’envoient pas d’accusés de réception ; il
  reste alors à ✓. Un SMS ne peut pas dire s’il a été lu.
- **Photos, messages vocaux et cartes de contact (MMS) :** **+** → **Photo** ajoute une photo, réduite pour tenir dans
  un MMS (environ 280 Ko), sans rien dedans que l’image. Maintiens le micro, sans rien de tapé, pour enregistrer un
  message vocal d’une minute au plus, envoyé en MMS en AMR, le format que lisent les applis de messages des téléphones.
  **+** → **Carte de contact** envoie un contact de ceux du téléphone en vCard, sans tes notes dessus ni ses groupes, et
  avec son image seulement si elle tient encore. **+** → **Sticker** envoie l’un des stickers intégrés comme son image,
  seul dans un MMS. Les photos, messages vocaux et cartes de contact qui arrivent s’affichent dans la conversation, à
  lire ou à enregistrer (**Enregistrer** ouvre un nouveau contact avec les détails de la carte). Un MMS est aussi en
  clair qu’un SMS : l’opérateur peut le voir.
- **Vidéos (MMS) :** **+** → **Filmer une vidéo** demande à l’app appareil photo du téléphone une vidéo en qualité
  MMS, jusqu’à 30 secondes en petite image, ce que la plupart respectent ; **Vidéo du téléphone** n’en prend une que
  si elle est déjà assez petite, environ 280 Ko, car Erevos ne réduit pas les vidéos. Une vidéo reçue montre ▶ dans
  la conversation, et un appui la lit dans l’app vidéo du téléphone.
- **MMS à l’étranger :** un MMS attend chez l’opérateur jusqu’à ce que le téléphone le récupère par les données
  mobiles, qui à l’étranger peuvent coûter. **Réglages** → **Téléphone et SMS** → **SMS** → **MMS** les récupère
  tout de suite mais, sauf si tu l’actives, pas en itinérance : alors un MMS apparaît dans sa conversation comme
  **MMS** avec sa taille et **Récupérer (peut coûter)**, et aussi sous **MMS**, pour un numéro sans conversation
  encore. Désactivé complètement, chaque MMS attend un appui.
- **Où tu es :** **+** → **Position** envoie où tu es en SMS avec une adresse geo: et un lien OpenStreetMap, que
  n’importe quel téléphone ouvre. Une adresse geo:, ou un lien d’OpenStreetMap, de Google Maps, d’Apple Maps ou de Waze,
  dans un SMS qui arrive s’affiche comme un lieu, à ouvrir dans l’appli de cartes ; un lien court reste un lien, car il
  faudrait le récupérer pour connaître le lieu.
- **Réactions d’un iPhone ou de Google Messages :** quand quelqu’un sans {=Erevos} réagit à un de tes SMS, son
  téléphone l’envoie en mots, Liked “À 8 h” ou Reacted 😂 to “À 8 h” : la conversation la montre en 👍 ou 😂 sous le
  message nommé, le dernier avec ces mots, et non comme un message à part ; une retirée (Removed a like from …)
  disparaît. Pour l’instant, seules celles écrites en anglais sont lues ; une dont le message n’est pas trouvé reste
  comme elle est arrivée.
- **Épinglés pour toi :** maintiens un message et choisis **Épingler pour moi** pour l’épingler au-dessus de la
  conversation. Les SMS n’ont pas d’épingles : il n’est gardé que sur ce téléphone, chiffré avec les données SMS de
  l’espace, et l’autre personne ne le sait jamais.
- **Plusieurs messages :** maintiens un message et choisis **Sélectionner**, puis appuie sur d’autres : **Copier** les
  met dans un seul texte, **Transférer** les envoie comme un seul dans le brouillon d’une autre conversation, et
  **Supprimer** les supprime du téléphone, avec **Annuler** pendant quelques secondes.
- **Nouveau SMS :** dans la partie **SMS** de la liste des discussions, le bouton du bas est **Nouveau SMS** et
  n’ouvre que cela, même avec les discussions d’Erevos activées.
- **Choisir le destinataire :** sous **Nouveau SMS**, touche **Contacts** pour choisir parmi tes contacts, avec une
  recherche, ou tape simplement : les contacts dont le nom ou le numéro correspond à ce que tu tapes s'affichent sous le
  champ, et un toucher le remplit. Un contact avec plusieurs numéros montre une ligne pour chacun. Pour un groupe,
  chaque contact choisi s'ajoute aux numéros déjà là. Ce sont les contacts du téléphone et, avec Erevos déverrouillé,
  ceux gardés seulement dans Erevos et tes contacts Erevos avec un numéro, jamais les noms des chats cachés. Avec
  seulement les SMS ouverts, seuls les contacts du téléphone s'affichent. Android demande d'abord si Erevos peut les
  lire.
- **MMS de groupe :** sous **Réglages** → **Téléphone et SMS** → **SMS** → **Nouveau SMS**, tape plusieurs numéros
  séparés par des virgules et appuie sur **Écrire**. Chaque message part à tous en un seul MMS, même un texte seul, et
  leurs réponses arrivent dans la même conversation, chacune avec son auteur. Tout le monde y voit le numéro de chacun,
  et l’opérateur téléphonique voit tout.
- **Deux SIM :** la SIM d’envoi s’affiche au-dessus du champ de message ; appuie une fois sur **Choisir la SIM** pour
  laisser Erevos les voir. Ton choix est gardé pour ce numéro ; d’ici là, Erevos répond sur la SIM où est arrivé le
  dernier message. Chaque message montre sa SIM.
- **SMS plus tard :** maintiens le bouton rond **Envoyer** après le champ, ou, le SMS écrit, appuie sur **+** puis sur
  **Envoyer plus tard**, et choisis une heure, comme dans une discussion. Le SMS s’affiche à la fin de la conversation
  marqué **Programmé** ; appuie dessus pour l’annuler. Il part à cette heure, même avec Erevos fermé et verrouillé ;
  si le téléphone est alors éteint, dès qu’il est rallumé et déverrouillé. D’ici là, il n’est pas dans les SMS du
  téléphone, où d’autres apps le verraient, et l’opérateur téléphonique ne l’a pas. Il attend verrouillé avec une clé
  du téléphone lui-même (Android Keystore), pas avec le mot de passe de ton espace, car Android doit l’envoyer pendant
  qu’Erevos est verrouillé : la protection qu’a tout SMS une fois envoyé, puisque les SMS envoyés restent dans les SMS
  du téléphone. Texte seulement, vers un seul numéro.
- **Liens :** une adresse web dans un SMS est soulignée, et s’ouvre comme dans une discussion, une fois que tu l’as vue
  en entier.
- **Noms de tes contacts :** désactivé au début, si bien que les numéros des SMS s’affichent comme numéros. **Noms**,
  au-dessus de la liste dans la partie **SMS**, les débloque (comme **Afficher les noms de mes contacts** sous **Réglages** → **Téléphone et
  SMS** → **SMS** → **Noms de tes contacts**) : les noms que les contacts de ton téléphone donnent aux numéros des SMS,
  et les photos qu’ils ont pour eux, ou sinon ceux de tes contacts gardés seulement dans Erevos, dans la liste et dans
  la conversation. Appuie de nouveau sur **Noms** pour n’avoir que les numéros. Erevos ne les lit que pour les afficher,
  et n’en garde aucune copie.
- **Expéditeurs avec un nom :** un SMS venant d’un nom au lieu d’un numéro, comme celui d’une banque, s’ouvre pour être
  lu, mais on ne peut pas y répondre.
- **Me rappeler :** garde le doigt sur un message pour **Me rappeler** : il va dans **Discussion avec moi-même** avec
  le nom de la conversation, et te le rappelle à l’heure que tu choisis.
- **Messages éphémères :** avec Erevos comme appli SMS, **Messages éphémères**, dans les **Options de la discussion**
  d’une conversation, supprime de ce téléphone ses nouveaux SMS ce délai après leur envoi, ou dès qu’Erevos tourne de
  nouveau. L’autre téléphone les garde : un SMS ne peut pas y être supprimé. Les messages déjà ici restent.

### SMS chiffrés quand rien d’autre ne marche

Quand le serveur, Nostr, les téléphones à proximité et LoRa échouent tous, un texte à un contact {=Erevos} dont le numéro
est lié peut partir par SMS, chiffré de bout en bout comme tout message {=Erevos}. C’est désactivé sauf si tu l’actives :
pour tous ces contacts dans **Réglages** → **Téléphone et SMS** → **SMS** → **SMS quand rien d’autre ne marche**
(**Activer pour tous les contacts**), ou pour un seul dans les **Détails** de sa discussion → **SMS quand rien d’autre
ne marche**.

- **Ce que ça coûte :** chaque SMS coûte ce que dit ton forfait. Un texte court prend 3 SMS, un plus long jusqu’à 10 ; à
  l’étranger un SMS peut coûter bien plus.
- **Ce que voit l’opérateur :** quel numéro a écrit à quel autre, quand, et combien de SMS, comme pour tout SMS ; jamais
  ce qui a été écrit, qui part comme le même message chiffré que le serveur aurait porté.
- **Ce qui part :** seulement les textes et les suppressions. Pas les photos, fichiers, messages vocaux, appels,
  réactions ni les marques qu’un message est arrivé ou a été lu, ni les textes de plus d’environ 800 lettres latines
  (400 grecques), ni le tout premier message à un nouveau contact, qui porte les clés. Ceux-là attendent, marqués
  **En attente**, comme dans [Comment Erevos choisit le chemin](#paths). Les discussions cachées ne passent jamais
  par SMS.
- **Les deux téléphones** ont besoin d’{=Erevos} comme app SMS, et du numéro du contact lié à sa discussion. Ces SMS sont
  des SMS de données cachés pour Erevos, qu’aucune app SMS n’affiche, et rien n’en reste dans les SMS du téléphone.
- **Par où il est passé :** reste appuyé sur le message : son menu dit **Envoyé par SMS** ou **Arrivé par SMS**.
  **✓✓** arrive dès que le serveur ou Nostr sont de nouveau joignables : aucun SMS ne repart tout seul.
- **Ton numéro pour tes contacts Erevos :** dans **Réglages** → **Téléphone et SMS** → **SMS** → **SMS quand rien
  d’autre ne marche**, tape ton numéro avec son indicatif pays (comme +33 6 12 34 56 78) et touche **Donner mon numéro à
  mes contacts Erevos**. Avec ce seul oui de ta part, Erevos donne ton numéro, chiffré, à chacun de tes contacts Erevos,
  et à ceux que tu ajoutes ou acceptes plus tard, et dit si Erevos est ton app SMS. Jamais à une demande de message, ni
  depuis les discussions cachées. Chacun le voit dans votre discussion, sur une ligne avec **Associer** et **Non** : seul son toucher l’associe, car un numéro associé amène ses SMS dans cette discussion et c’est là que
  va le SMS quand rien d’autre ne marche, au prix de son forfait. **Ne plus donner mon numéro** fait que leurs
  téléphones le dissocient, mais qui l’a vu peut l’avoir gardé. Chacun d’eux ne donne le sien qu’avec son propre oui.

**Pourquoi :** les SMS atteignent un téléphone sans aucun internet, partout où il y a un réseau mobile. Mais ils
coûtent de l’argent et disent à l’opérateur qui parle à qui, ce qu’Erevos cache sinon ; c’est pourquoi le SMS est le
dernier chemin, et seulement quand tu le choisis.

> Active-le seulement pour ceux que tu dois joindre ainsi. L’opérateur, et quiconque peut voir ses registres, sait
> grâce à ces SMS que vos deux numéros se parlent, et quand.

### Garder les SMS en ordre

- **Appui long :** dans la liste, appuie longuement sur une conversation SMS pour ce qu’elle peut faire : **Épingler
  en haut**, **Archiver**, **Marquer comme spam**, **Bloquer** et **Supprimer**, et **Ajouter aux contacts** pour un
  numéro qui n’est aucun de tes contacts. Dans une conversation, **⋮** en haut montre la même chose, et d’abord
  **Rechercher dans cette discussion**, **Médias, liens et fichiers**, **Aller à un jour** et **Exporter la
  discussion** (voir [Premiers pas](#start)), et un tel numéro a aussi **Ajouter aux contacts** sous son nom : un
  nouveau contact avec le numéro dedans.
- **Épinglées :** jusqu’à 10 conversations SMS restent en haut de la liste, avec une épingle. **Désépingler** en laisse
  une retourner à sa place.
- **Conversations archivées :** hors de la liste, sous **Archivées** en haut de l’écran d’accueil. Une conversation
  revient toute seule dans la liste quand un nouveau SMS en arrive, ou avec **Désarchiver**.
- **Noms des MMS de groupe :** garde le doigt sur un MMS de groupe et choisis **Donner un nom ici** pour lui donner un
  nom à toi, sur ce téléphone seulement.
- **Le propre d’une conversation :** dans ses **Options de la discussion**, une conversation a **Apparence de la
  discussion**, comme une discussion, et, avec un seul numéro, **Notifications** : la mettre en sourdine un moment ou
  toujours, ou lui donner un son à elle, ou aucun. Cela vaut tant que l’espace est ouvert ; fermé, chaque SMS notifie
  comme le disent les réglages.
- **Options de la discussion :** le bouton à curseurs à côté de là où tu écris, ou **⋯** en haut, les ouvre toutes
  dans une liste bien rangée, à portée quelle que soit la longueur de la discussion : **Notifications**, **Apparence
  de la discussion**, le PIN, les captures et les messages éphémères sous **Cette discussion**, puis recherche,
  médias, un jour et export sous **Trouver**.
- **Corbeille :** une conversation supprimée attend 30 jours dans la **Corbeille**, puis Erevos la supprime des SMS du
  téléphone. D’ici là, **Récupérer** la remet dans la liste ; **Supprimer maintenant** et **Vider la corbeille**
  suppriment aussitôt, pour de bon. Un SMS qui arrive après qu’elle est partie dans la corbeille s’affiche de nouveau
  dans la liste. Seule l’app SMS peut supprimer des SMS.
- **Spam :** un filtre qui fonctionne sur le téléphone seul, par des règles, et n’envoie rien nulle part. Un SMS d’un
  numéro qui n’est pas un contact et auquel tu n’as jamais répondu va dans **Spam** quand il contient un lien avec des
  mots qui cherchent à tromper, comme un colis retenu ou un prix gagné, ou l’un des mots que tu ajoutes sous
  **Réglages** → **Téléphone et SMS** → **SMS** → **Filtre anti-spam**. **Marquer comme spam** et **Pas du spam**
  décident pour un numéro pour de bon. Un SMS que les mots propres du filtre attrapent (un lien avec des mots qui cherchent à tromper, d’un numéro de téléphone qui n’est dans aucun contact du téléphone et auquel tu n’as jamais répondu) arrive sans notification ni son, car le téléphone connaît aussi ces mots ; tout autre spam, par tes mots, tes règles ou de l’étranger, affiche encore « Nouveau message », car cette notification arrive avant qu’Erevos soit ouvert et le reste du filtre reste chiffré dans l’espace. Un numéro que tu as marqué **Pas du spam** ou que tu laisses passer arrive aussi en silence quand il envoie de tels mots, sauf s’il est dans les contacts du téléphone. Avec le **Filtre anti-spam** désactivé, chaque SMS a sa notification : le téléphone garde seulement si le filtre est activé, comme le dit le dernier espace ouvert.
  Chaque conversation dans **Spam**, dans le dossier et en haut de la
  conversation, dit pourquoi elle est là : le numéro est bloqué, tu l’as marqué, ta règle nomme l’expéditeur, un numéro
  de l’étranger, ton mot, ou un lien et quels mots.
- **Lettres qui se ressemblent :** un SMS d’arnaque qui remplace une lettre par une autre d’un autre alphabet qui lui ressemble, comme un а cyrillique dans un mot latin, ou cache dans un mot une marque qu’on ne voit pas, ne passe pas le filtre : il lit les mots comme ils se voient. L’expéditeur n’est jamais comparé ainsi, car un expéditeur qui ressemble à un expéditeur autorisé n’est pas celui-ci.
- **Règles sur qui envoie :** sous **Filtre anti-spam**, **Expéditeurs** accepte un nom d’expéditeur, comme en envoient
  les magasins et les banques (des lettres, sans accents ni majuscules), ou un numéro, où \`*\` remplace n’importe
  quoi : \`+4470*\` désigne tout numéro qui commence ainsi, \`1234*\` tout numéro court qui commence ainsi, et, une fois
  ton indicatif de pays connu, \`69*\` désigne aussi tout numéro \`+3069...\`. **Dans « Spam »** y envoie les siens ;
  **Laisser passer** les soustrait aux règles du filtre, comme ceux de ta banque ou de ta famille, même si un numéro que
  tu as marqué comme spam, ou bloqué, y va quand même. **Envoyer dans « Spam » les numéros de l’étranger** y envoie tout
  numéro écrit avec un autre indicatif de pays que **Ton indicatif de pays**, qu’Erevos tire des numéros auxquels tu
  réponds et que tu peux changer. Un numéro écrit sans indicatif est d’ici. Appuie sur une règle pour la retirer.
- **Bloquer :** **Bloquer** dans le menu d’une conversation, ou **Réglages** → **Téléphone et SMS** → **SMS** →
  **Numéros bloqués**, met un numéro dans la liste des numéros bloqués d’Android lui-même : Android rejette ses SMS, MMS
  et appels, et chaque espace et l’app de téléphone voient la même liste. Seules l’app SMS ou l’app de téléphone peuvent
  la voir et la changer.
- **Brouillons :** ce que tu tapes sans l’envoyer reste avec cette conversation, et la liste l’affiche comme
  **Brouillon**. Un SMS qui n’a pas pu partir reste là aussi comme brouillon.
- **Textes rapides :** garde le **+** à côté du champ appuyé, ou choisis **Textes rapides** dedans, pour des mots
  courts que tu écris souvent (Je suis en route, Je t’appelle plus tard) : un appui en met un dans le champ, à
  envoyer tel quel ou avec plus. **Ajouter** en garde un à toi, et en garder un appuyé le retire ; dès lors la liste
  est la tienne, gardée chiffrée avec les SMS de l’espace, chaque espace la sienne.
- **Annuler l’envoi d’un SMS :** un SMS que tu envoies attend d’abord 5 secondes à la fin de la conversation : appuie
  alors dessus pour le reprendre dans le champ de message. **Réglages** → **Téléphone et SMS** → **SMS** → **Annuler
  l’envoi d’un SMS** règle **Désactivé**, 5 ou 10 secondes. Quand tu quittes Erevos, il part aussitôt.
- **Ce que coûte l’envoi :** un SMS plus long montre au-dessus du champ une ligne avec son nombre de caractères et
  en combien de SMS il part : 160 caractères dans un SMS, ou 153 dans chaque partie d’un plus long, mais 70, ou 67,
  dès qu’il a une minuscule grecque, un accent ou un emoji. **Réglages** → **Téléphone et SMS** → **SMS** → **Sans
  accents (moins cher)** envoie un SMS simple sans accents et le grec en majuscules, comme l’écrivaient les anciens
  téléphones (ΚΑΛΗΜΕΡΑ), et il contient de nouveau 160 ; pas un avec un emoji, ni un MMS.
- **Renvoyer :** un de tes SMS qui n’est pas parti, ou n’a pas été distribué, le dit : appuie dessus pour le renvoyer.
  Appuie longuement sur n’importe quel message pour **Transférer**, **Renvoyer** et **Supprimer**, avec ses mots à
  sélectionner et copier ; un message supprimé a aussi **Annuler**.
- **Transférer :** appui long sur un message → **Transférer**, puis tape un numéro et appuie sur **Écrire**, ou choisis
  un contact sous **Dans une discussion Erevos**. Il s’ouvre dans cette conversation, pour être relu et envoyé là. Vers
  un numéro, son image part aussi, en MMS ; dans une discussion, seulement ses mots.
- **Chaque espace a les siens :** les épingles, les conversations archivées, la corbeille, les marques de spam et les
  brouillons appartiennent à l’espace, scellés avec son mot de passe. Les SMS eux-mêmes restent dans les SMS du
  téléphone : un autre espace les voit tels qu’ils sont, et une conversation dans la corbeille ici s’affiche là-bas
  jusqu’à ce qu’elle soit supprimée du téléphone.

### Sur tes appareils associés

Les SMS du téléphone peuvent aussi s’afficher sur les [appareils associés](#devices) de cet espace : un ordinateur, un
navigateur, une tablette. Tu les y lis et tu y réponds, et le téléphone envoie la réponse en SMS. C’est désactivé tant
que tu ne l’actives pas, sur le téléphone : **Réglages** → **Téléphone et SMS** → **SMS** → **Aussi sur mes appareils
associés** → **Envoyer aussi mes SMS à mes appareils**.

- **Ce qui part :** les 50 dernières conversations de la liste et d’**Archivées**, chacune avec ses 50 derniers
  messages, chiffrés de bout en bout comme tout ce que les appareils partagent. Les plus anciennes, celles de la
  **Corbeille** et de **Spam**, et les photos restent sur le téléphone : un message avec photo dit **📷 Une photo, sur
  le téléphone**. Les noms ne partent que tant que le téléphone les affiche (**Noms de tes contacts**).
- **Répondre :** ce que tu écris sur un appareil s’affiche comme en cours d’envoi jusqu’à ce que le téléphone l’ait
  envoyé, par la SIM qu’il utilise pour ce numéro, puis il fait partie de ceux du téléphone. Un message que le
  téléphone n’a pas pu envoyer le dit : appuie dessus pour l’envoyer de nouveau. Le téléphone n’envoie chacun qu’une
  fois, et au plus 60 par heure depuis les appareils, pour qu’un appareil perdu ne puisse pas envoyer un déluge de SMS ;
  un message qui a attendu plus d’un jour ne part pas.
- **Lu :** une conversation lue sur un appareil est aussi marquée comme lue sur le téléphone.
- **Notifications :** un nouveau SMS donne aussi une notification sur l’appareil, selon ses réglages de notifications.
- **Par le téléphone :** les SMS vont et viennent seulement tant que cet espace est ouvert sur le téléphone, comme tout
  ce qui passe par le téléphone. Sur un appareil, les écrans sont ceux du téléphone, sans ce que seul le téléphone
  fait : supprimer, bloquer, envoyer plus tard, photos et invitations.
- **Chaque espace a le sien :** l’interrupteur appartient à l’espace. Un emplacement de discussions masquées n’envoie
  jamais les SMS aux appareils.
- **Désactiver :** **Arrêter les SMS sur mes appareils**, sur le téléphone, les retire de tous les appareils.

**Pourquoi :** seul le téléphone a une SIM, donc seul le téléphone envoie et reçoit des SMS. Les appareils les voient
par le téléphone, chiffrés de bout en bout comme le reste, et l’opérateur ne voit rien de plus qu’avant.

## Téléphone {#phone}

**À quoi ça ressemble :** **Appels** a son titre aux couleurs de l’édition, **Récents**, **Clavier** et **Favoris**
côte à côte dans une vitre, deux tuiles au-dessus des appels (**Manqués aujourd’hui** : un appui ne montre que les
appels manqués ; les visages de vos favoris : un appui appelle) et les appels de chaque jour dans une vitre.
L’engrenage en haut ouvre les **Réglages** du téléphone ; **Contacts** est dans la barre du bas. Dans **Contacts**,
les contacts de chaque lettre forment une vitre sous la lettre, les lettres sur le côté y mènent, et vos favoris
s’affichent en haut comme des visages.

Sur Android, Erevos peut être l’app de téléphone du téléphone : sous **Téléphone** dans le menu, appuie sur **Réglages**
→ **Faire d’Erevos l’app Téléphone**. Chaque appel s’affiche alors sur l’écran d’appel propre d’Erevos, et les liens
tel: et le bouton d’appel du téléphone ouvrent le clavier d’Erevos. **Téléphone** s’ouvre aussi depuis le combiné en
haut de l’écran d’accueil, et a sa propre icône dans les apps du téléphone, **Téléphone**, verte avec un combiné sur la
marque d’Erevos, qui ouvre le clavier. Chacun de ceux-ci, comme un lien tel:, l’ouvre une fois Erevos déverrouillé :
avec un mot de passe, après que tu l’as tapé, sauf si le Téléphone s’ouvre sans lui (voir Le mot de passe d’Erevos,
ci-dessous). D’ici là, une carte en haut dit **Erevos n’est pas l’app Téléphone** ; sur un petit téléphone, elle ne
montre que ce titre, et appuyer dessus ouvre les **Réglages** du Téléphone.

- **Appels d’urgence :** un numéro d’urgence (112, ou celui de ton pays) est appelé tout de suite, sans demander la
  SIM : Android la choisit. Avec Erevos verrouillé et le Téléphone derrière le mot de passe, **Appel d’urgence** sur
  l’écran du mot de passe ouvre le clavier d’urgence d’Android, sans mot de passe.
- **Rechercher des contacts :** en haut du Téléphone, tape un nom, un numéro ou une partie de l’un ou de l’autre : les
  contacts avec un numéro s’affichent à la place des onglets, chaque numéro sur sa propre ligne. Appuie sur l’un pour
  l’appeler, ou appuie longuement pour le mettre sur le clavier. La recherche regarde dans les contacts du téléphone et,
  avec Erevos déverrouillé, dans ceux gardés seulement dans Erevos et tes contacts Erevos qui ont un numéro ; jamais
  dans les discussions masquées.
- **Des contacts en composant :** pendant que tu tapes sur le **Clavier**, les contacts qu’il trouve s’affichent en liste
  au-dessus du numéro : un dont le numéro contient les chiffres tapés, ou dont le nom commence par eux sur les lettres des
  touches, comme 2 pour ABC (et ΑΒΓ). Chaque touche montre ses lettres dans la langue de l’app. Touche un contact pour
  l’appeler, ou maintiens-le pour mettre son numéro sur le clavier. Sur un petit écran, où il n’y a pas de place
  au-dessus du numéro, le premier s’affiche au-dessus des touches et **de plus**, à côté, liste les autres.
- **L’écran d’appel :** qui appelle, ou qui tu appelles, avec le nom et la photo que les contacts de ton téléphone lui
  donnent ; tant qu’Erevos est déverrouillé, un numéro associé à l’un de tes contacts Erevos montre le nom que tu lui as
  donné, de même que le numéro d’un contact gardé seulement dans Erevos ; celui d’un contact des discussions masquées
  ouvertes, seulement tant qu’elles sont ouvertes. Il s’affiche par-dessus l’écran de verrouillage et n’a pas besoin du
  mot de passe, car il faut pouvoir répondre à un appel avec Erevos verrouillé. Un appel entrant affiche **Answer**,
  **Decline** et **Message**, et Android sonne avec la sonnerie propre du contact ; les touches de volume la font taire.
  Pendant un appel : **Mute**, **Keypad** pour les tonalités qu’un menu demande, **Speaker**, **Hold**,
  **Add call** et **End**. À ton oreille, l’écran s’éteint. Il ressemble à Erevos : derrière, la Soie dans ta couleur
  d’accent, la photo d’où partent des ondes, et les boutons sur un panneau de verre en bas, avec un large **End** ;
  clair ou sombre comme Erevos. Avec les **Effets de mouvement** coupés, rien n’y bouge. Les appels d’Erevos même avec une
  personne se présentent pareil.
- **Où va le son :** avec un appareil Bluetooth ou un casque, le bouton à côté de **Keypad** nomme où va le son, et un
  appui te laisse choisir : le téléphone, le haut-parleur, le casque ou l’appareil Bluetooth.
- **Un second appel :** un appel qui arrive pendant un appel affiche **Hold and answer**, **End and
  answer** et **Decline**. Avec un appel en attente, la ligne sous le nom le dit : appuie dessus, ou sur **Swap**,
  pour parler avec l’autre. **Merge** réunit les deux en un seul appel, quand ton opérateur téléphonique le permet.
- **Une conférence :** une fois les appels fusionnés, l’écran d’appel liste les personnes présentes à la place de la
  photo. À côté de chacune, **Séparer** te fait lui parler seul pendant que les autres attendent en attente, et
  **Raccrocher** ne retire qu’elle ; chacun ne s’affiche que là où ton opérateur le permet.
- **Appels vidéo par ton opérateur :** là où ta SIM et ton réseau les prennent en charge (ViLTE, en 4G ou 5G), un
  appel vidéo entrant affiche **Répondre en vidéo** et **Audio seul** ; pendant l’appel, l’autre côté s’affiche en
  plein écran et ta caméra dans un coin, avec **Couper la caméra** et **Changer de caméra**. Un appel sans vidéo
  affiche **Vidéo** quand les deux côtés le peuvent, et quand l’autre le demande, Erevos te demande : **Activer la
  vidéo** ou **Rester en audio**. Pour en lancer un, tape le numéro puis **⋯** → **Appel vidéo**. Android demande
  une fois la caméra. Comme tout appel téléphonique, ton opérateur le transporte et peut le voir ; rien de cela ne
  s’affiche là où le réseau n’a pas d’appels vidéo.
- **Refuser avec un message :** **Message**, sur un appel qui sonne, le refuse avec une réponse rapide, ou une que tu
  écris, que ton téléphone envoie à l’appelant en SMS ; elle s’affiche parmi tes SMS. Sous **Téléphone** → **Réglages**,
  **Réponses rapides** les change : **Ajouter une réponse**, **Retirer**, **Enregistrer**, et **Utiliser les réponses
  habituelles**. Elles sont gardées sur le téléphone, non scellées, car l’écran d’appel les montre avec Erevos
  verrouillé.
- **Enregistrer un appel :** désactivé jusqu'à ce que tu l'actives dans **Téléphone** → **Réglages** →
  **Enregistrement des appels**. Il faut Android 12 ou plus récent et **Shizuku**, une application gratuite et open
  source, car Android ne donne le son d'un appel à aucune application. Le bouton y ouvre sa page : télécharge le
  .apk le plus récent, installe-le, ouvre-le et suis ses étapes (débogage sans fil), puis appuie sur **Autoriser**
  dans Erevos. Shizuku s'arrête à chaque redémarrage du téléphone : ouvre-le et démarre-le de nouveau, ou laisse-le
  démarrer tout seul dans ses réglages. Pendant un appel, **Enregistrer** demande d'abord si l'autre personne est
  d'accord : demande-lui, comme la loi le veut en Grèce et dans beaucoup d'autres pays. Ensuite une voix dit sur la
  ligne que l'appel est enregistré ; si le téléphone ne la prend pas, l'écran te dit de le dire toi-même. Une ligne
  rouge montre depuis combien de temps. **Arrêter l'enregistrement** y met fin, comme la fin de l'appel ou un autre
  appel auquel tu réponds. Les appels d'urgence et les appels à plusieurs ne sont pas enregistrés. Cela marche avec
  Erevos verrouillé : l'enregistrement est chiffré à mesure qu'il se fait, pour l'espace que tu as ouvert en
  dernier, et entre quand cet espace s'ouvre. Il est alors sous **Enregistrements** dans le Téléphone : **▶** le
  lit, et un appui sur la ligne propose **Rappeler**, **Envoyer un SMS**, **Enregistrer une copie hors d'Erevos**
  (non chiffrée là-bas) et **Supprimer cet enregistrement**. Un long appel est en parties d'une demi-heure. Il entre
  chiffré dans tes sauvegardes. Certains téléphones ne donnent qu'un côté, et la liste le dit alors. Shizuku garde
  ouverte une porte pour les développeurs : ne l'aie que si tu veux enregistrer, et n'y autorise aucune application
  que tu ne connais pas.
- **Le clavier :** sous **Téléphone**, tape un numéro et appuie sur **Appeler** ; maintiens **0** pour +. En appui long,
  le champ du numéro en colle un. **Add call**, pendant un appel, l’ouvre une fois Erevos déverrouillé.
- **Messagerie vocale :** clavier vide, maintiens **1** (marqué oo) pour appeler ta messagerie vocale, avec la SIM
  choisie au-dessus d’**Appeler**. Si la SIM n’a pas de numéro de messagerie, le Téléphone le dit : ton opérateur le
  donne. Là où ton opérateur envoie les messages en enregistrements (messagerie vocale visuelle), **Messagerie
  vocale** s’affiche à côté de **Favoris** : chaque message avec qui l’a laissé, quand, sa durée, et ses mots quand
  ils sont venus. **▶** le lit, **■** l’arrête ; un appui sur la ligne propose **Rappeler**, **Envoyer un SMS** et
  **Supprimer ce message vocal**. **Appeler la messagerie vocale** en haut l’appelle. Erevos les lit depuis le
  stockage d’Android et n’en garde aucune copie ; Erevos verrouillé, l’onglet ne s’affiche pas.
- **Numérotation rapide :** clavier vide, maintiens une touche de 2 à 9 pour appeler son numéro. Une touche sans
  numéro te laisse en choisir un : tape un nom ou un numéro et appuie sur le contact, ou **Utiliser** le numéro tapé.
  Sous **Téléphone** → **Réglages**, **Numérotation rapide** montre les huit touches ; appuie sur une pour la changer
  ou la vider. La numérotation rapide est gardée chiffrée dans l’espace, et marche avec Erevos déverrouillé. Tant que
  le Téléphone s’ouvre sans mot de passe, **Numérotation rapide aussi avec Erevos verrouillé** (éteint au début) la
  fait marcher là aussi : une copie des numéros, sans leurs noms, est alors gardée sur le téléphone hors de l’espace,
  et qui tient le téléphone déverrouillé peut les appeler. Un espace à la fois. Elle peut montrer que l’espace
  existe : qui voit un autre de tes espaces trouve que les touches appellent des numéros qui ne sont pas de cet
  espace-là. La copie est supprimée quand le Téléphone repasse derrière le mot de passe, quand le verrou est désactivé,
  et quand un second mot de passe est supprimé ou défini de nouveau alors qu’un autre espace est ouvert ; rallume-la
  alors. Une sauvegarde ne garde que l’espace concerné, jamais les numéros : après une restauration, cet espace
  réécrit la copie dès qu’il s’ouvre. Maintenir une touche sans numéro montre où l’activer.
- **Réglages d’appel :** sous **Téléphone** → **Réglages**, **Réglages d’appel** ouvre les écrans d’Android lui-même
  pour ce que ton opérateur garde des appels de chaque SIM : **Renvoi, double appel et ton numéro** et **Numéro de
  messagerie vocale** ; avec deux SIM, appuie d’abord sur la SIM. Sous **Demander à ton opérateur**, chaque bouton
  compose le code du réseau (**Vérifier** le renvoi \`*#21#\`, **Tout désactiver** \`##002#\` ; double appel
  \`*#43#\`, **Activé** \`*43#\`, **Désactivé** \`#43#\` ; affichage de ton numéro \`*#31#\`), et la réponse
  s’affiche dans un message d’Android. Pour masquer ton numéro pour un seul appel, tape \`#31#\` avant le numéro.
- **Deux SIM :** au-dessus d’**Appeler**, appuie sur la SIM avec laquelle appeler ; la première fois, **Choisir la SIM**
  demande à Android de laisser Erevos les voir. Un numéro que tu appelles sans choisir demande **Appeler avec**
  laquelle. Erevos garde la SIM que tu as utilisée pour chaque numéro, scellée dans l’espace, et l’appelle avec la même
  la fois suivante. L’écran d’appel nomme la SIM de chaque appel.
- **Les appels :** sous **Téléphone**, **Récents** liste l’historique des appels d’Android, les plus récents en premier,
  sous chaque jour : qui, quel type d’appel, sur quelle SIM, et comment. **Tous**, **Manqués**, **Entrants**,
  **Sortants** et, dès qu’un appel a été bloqué, **Bloqués** le filtrent ; avec deux SIM, **SIM 1** ou **SIM 2** garde
  les appels de cette SIM. Les appels successifs avec le même numéro s’affichent une fois, avec leur nombre. **☏**
  rappelle ; un appui sur la ligne montre ses appels, la durée de chacun, et **Appeler** (avec deux SIM, un pour
  chacune), **Envoyer un SMS**, **Ajouter aux contacts** pour un numéro qui n’est aucun de tes contacts, et **Modifier
  le numéro avant d’appeler**. Une fois vus là, les appels manqués quittent la notification d’Android, et cette
  notification ouvre **Récents**.
- **Supprimer des appels :** dans les appels de la ligne, **Supprimer cet appel** (ou **Supprimer ces 3 appels**, pour
  une ligne qui en a plusieurs) les supprime de l’historique des appels d’Android, **Supprimer** à côté de l’un de
  plusieurs supprime seulement celui-là, et **Supprimer tous les appels avec ce numéro**, quand il y en a d’autres, les
  supprime tous, les plus anciens aussi. **Annuler** s’affiche d’abord quelques secondes ; d’ici là, ils sont seulement
  masqués.
- **Favoris :** les contacts avec une étoile dans les contacts de ton téléphone, avec leurs photos. Un appui appelle le
  numéro par défaut du contact, ou demande lequel quand il y en a plusieurs et qu’aucun n’est par défaut ; en appui
  long, il les montre tous.
- **Plus pour un numéro :** dès qu’un numéro est tapé sur le clavier, **⋯** à côté propose **Ajouter aux contacts**, **Ajouter à un contact existant** (tes contacts s’ouvrent : touche celui auquel ajouter le numéro, ou crées-en un nouveau), **Envoyer un SMS** et **Copier le numéro**. Dans **Récents**, les appels de la ligne proposent la même chose, et **Ouvrir le contact** pour un numéro qui est l’un de tes contacts. Dans **Favoris**, un appui long sur un contact montre ses numéros, chacun avec **Envoyer un SMS** et **Copier le numéro**, et **Ouvrir le contact**. Tous ont aussi **Parler dans {=Erevos}** : il ouvre la discussion de qui a ce numéro, ou propose de l’inviter. Avec Erevos verrouillé, le Téléphone ne fait qu’appeler et copier un numéro : pas de SMS, pas de changement dans tes contacts. Chaque touche, **Appeler** et la touche Entrée du clavier font vibrer brièvement ; **Réglages** → **Apparence** → **Vibrer au toucher** l’éteint. Voir [Apparence](#appearance).
- **Appels Wi-Fi et voix HD :** l’écran d’appel le dit sous le nom quand un appel passe par le Wi-Fi ou en voix HD, et
  **Récents** le dit pour chaque appel.
- **Blocage :** sous **Téléphone** → **Réglages**, **Bloquer le démarchage** bloque les appels des numéros que certains
  pays réservent au démarchage : la France (01 62, 01 63, 02 70, 02 71, 03 77, 03 78, 04 24, 04 25, 05 68, 05 69, 09 48,
  09 49 et 09 475 à 09 479, selon la décision 2022-1583 de l’ARCEP), l’Espagne (400, depuis le 17 octobre 2026), le
  Chili (809), l’Inde (140) et le Brésil (0303, que les appelants là-bas peuvent omettre depuis août 2025). Les autres
  pays ne réservent pas de tels numéros, ou Erevos n’en est pas sûr, donc rien n’est bloqué pour eux. Sous **Numéros
  commençant par**, tape le début d’autres numéros à bloquer, avec l’indicatif de pays (+33 162) ou comme tu le composes
  ici (0162), et appuie sur **Bloquer** ; **Retirer** en enlève un. Ceux-ci ne bloquent jamais un numéro des contacts de
  ton téléphone. Un appel bloqué ne sonne pas et ne laisse aucune notification ; il s’affiche dans **Récents**, sous
  **Bloqués**. Android demande une fois si Erevos peut filtrer les appels (**Laisser Erevos filtrer les appels**) : sans
  cela, un appel bloqué sonne un instant avant qu’Erevos y mette fin. Ce qui est bloqué est le même dans chaque espace,
  si bien que cela ne dit rien d’un autre, et c’est gardé sur le téléphone sans aucun nom.
- **Numéros bloqués :** sous **Téléphone** → **Réglages**, **Numéros bloqués** est la liste d’Android lui-même, la même
  que **Réglages** → **Téléphone et SMS** → **SMS** → **Numéros bloqués** : tape un numéro et appuie sur **Bloquer**, ou
  appuie sur l’un pour le débloquer. Dans **Récents**, les appels d’une ligne affichent **Bloquer ce numéro** ou
  **Débloquer ce numéro**, avec **Annuler**. Android rejette leurs appels avant qu’ils sonnent, et leurs SMS et MMS.
  Chaque espace voit la même liste.
- **Numéros inconnus et spam :** pour un numéro qui n’est pas dans tes contacts, l’écran d’appel dit sous le numéro
  d’où il vient (son pays et son drapeau, et la ville d’un fixe quand le numéro l’indique) et si c’est un mobile, un
  fixe, un numéro gratuit ou surtaxé : lu à partir du numéro seul, sur le téléphone. Sous **Téléphone** →
  **Réglages**, **Liste de spam** télécharge entière une liste de numéros connus pour le spam depuis l’adresse
  https:// que tu tapes : un numéro par ligne avec son indicatif de pays, ou le début de numéros suivi de \`*\`,
  puis le genre d’appels. Erevos n’en a pas à lui ; choisis une liste de confiance. Sans Tor, le serveur de la liste
  voit l’adresse internet du téléphone, et Erevos le dit d’abord. L’écran d’appel d’un numéro de la liste affiche
  **Spam possible** ; **Appels de spam en silencieux** les fait sonner sans bruit (Android 10 et plus), jamais ceux
  d’un contact. Dans **Récents**, **Signaler comme spam** sur un numéro qui n’est pas dans tes contacts l’ajoute sur
  ce téléphone seulement, et **Pas du spam** l’enlève ; **Oublier mes signalements** les efface. Aucun numéro n’est
  jamais recherché nulle part. **La télécharger à nouveau chaque semaine** la fait revenir de la même adresse quand
  elle a une semaine, avec Erevos déverrouillé, par Tor quand la voie Tor de l’espace est activée ; c’est désactivé
  tant que tu ne l’actives pas.
- **Un groupe de contacts pour un temps :** sous **Téléphone** → **Réglages**, **Bloquer un groupe de contacts** liste
  les groupes (les libellés) des contacts de ton téléphone. **Bloquer** à côté de l’un bloque les appels de ses contacts
  **Pendant une heure**, **Jusqu’à demain matin** (7:00) ou **Jusqu’à ce que je lève le blocage** ; la ligne sous le
  groupe dit jusqu’à quand, et **Lever** y met fin plus tôt. Un tel appel est bloqué comme les autres : il ne sonne pas,
  et s’affiche dans **Récents**, sous **Bloqués**. Erevos ne fait que lire les groupes, et garde l’identifiant du groupe
  et l’heure, pas son nom. Tant qu’un groupe est bloqué, l’écran **Téléphone** le dit en haut, jusqu’à quand, avec
  **Lever**.

**Pourquoi :** un appel est filtré même avec Erevos verrouillé, donc ce qui est bloqué ne peut pas être scellé dans un
espace ; et, gardé de la même façon pour chaque espace, cela ne montre rien d’aucun d’eux.

- **Le mot de passe d’Erevos :** l’écran **Téléphone**, avec le clavier, les appels et les favoris, est derrière lui
  comme le reste d’Erevos. Seul l’écran d’appel ne l’est pas, sauf si tu laisses le Téléphone s’ouvrir sans lui : sous
  **Téléphone** → **Réglages**, **Ouvrir le Téléphone sans le mot de passe** (désactivé au début, et affiché seulement
  tant qu’Erevos a un mot de passe). Avec Erevos verrouillé, l’icône du Téléphone, un lien tel: et la notification d’un
  appel manqué ouvrent alors le clavier, **Récents** et **Favoris**, qu’Android garde pour toute app de téléphone, avec
  les noms des contacts du téléphone seulement : jamais ceux gardés seulement dans Erevos ni ceux des discussions
  masquées, et aucune SIM gardée pour un numéro. Là, tu peux appeler, rien de plus : pas de suppression, de blocage, de
  SMS ni d’ajout aux contacts. **Ouvrir Erevos** en haut affiche l’écran du mot de passe, tout comme l’icône propre
  d’Erevos après qu’Erevos a été en arrière-plan plus de 30 secondes, sauf si c’est un appel passé de là qui l’a mis en
  arrière-plan. **Remettre le Téléphone derrière le mot de passe** le désactive.
- **Si Erevos ne devient pas l’app Téléphone :** comme pour les SMS, Android 15 et plus récent peut l’empêcher pour une
  app installée depuis un navigateur. Sous **Réglages**, appuie sur **Ouvrir les applis par défaut** → **Appli de
  téléphone** → Erevos. Si Android parle d’un paramètre restreint, ouvre les **infos sur l’appli Erevos**, appuie sur
  **⋮** en haut à droite → **Autoriser les paramètres restreints**, et choisis de nouveau Erevos. **Autoriser les appels
  et les contacts** s’affiche tant qu’Android bloque encore les appels, l’historique des appels ou les contacts.
- **Après un redémarrage du téléphone :** tant que tu n’as pas déverrouillé le téléphone pour la première fois, c’est
  l’écran d’appel d’Android lui-même qui répond.
- **Ce qu’est un appel téléphonique :** un appel téléphonique ordinaire, comme avec toute app de téléphone : l’opérateur
  téléphonique le transporte et peut écouter. Les appels à tes contacts Erevos depuis une discussion sont autre chose :
  chiffrés de bout en bout, par internet.

## Contacts {#contacts}

Sur Android, **Contacts** dans le menu montre les contacts du téléphone : ceux des contacts d’Android lui-même, que tes
autres apps utilisent aussi, donc il n’y a rien à importer. Android demande une fois si Erevos peut les lire et les
modifier (**Autoriser les contacts**). Ils s’ouvrent aussi depuis la personne en haut de l’écran d’accueil, et ont leur
propre icône dans les apps du téléphone, **Contacts**, violette avec une personne sur la marque d’Erevos, qui les ouvre
derrière le verrou d’Erevos : avec un mot de passe, une fois que tu l’as tapé.

- **Trouver quelqu’un :** **Rechercher des contacts** cherche dans tous les champs : noms, numéros (quelle que soit leur
  écriture, avec ou sans l’indicatif de pays), e-mails, adresses, l’entreprise, l’anniversaire et la note. **Favoris**
  ne montre que les contacts avec une étoile.
- **Un contact :** appuie sur l’un pour tout voir. Appuie sur un numéro pour l’appeler{~, ou sur **SMS** à côté pour lui
  écrire dans Erevos} ; appuie sur un e-mail ou une adresse pour l’ouvrir. **Ajouter aux favoris** en haut lui donne une
  étoile, dans les contacts d’Android, si bien que l’app de téléphone le liste aussi parmi les favoris.
- [~] **En haut d’un contact :** si tu as vérifié en personne que c’est bien eux, et de combien de façons vous parlez :
  Erevos, les discussions liées à eux sur d’autres réseaux et les SMS. **Message** écrit par la plus sûre, chiffrée là
  où il y en a une ; **Appeler** et **Vidéo** passent par Erevos quand ils y sont. Quand la plus sûre est leur discussion {=Erevos}, **Message** devient **Parler dans {=Erevos}**.
- **Les parties d’un contact :** à côté de l’étoile, **✎ Modifier** ; sous **Où vous parlez** viennent ses
  **Détails** (numéros, e-mails, adresses, anniversaire, note, groupes), **Notifications et apparence** (sa sonnerie),
  **Conserver et déplacer** (son code QR, un fichier .vcf, où il est gardé) et **Dangereux** (**Supprimer**). **Réglages de la discussion Erevos**, dans sa partie Erevos, ouvre les réglages propres de cette discussion : messages éphémères, comment ils arrivent, ce qu’ils voient, son numéro de sécurité. Sa photo peut aussi être **La photo de sa discussion Erevos**, celle que tu as donnée à cette discussion.
- [~] **Où vous parlez :** sur un contact, sa discussion Erevos et les SMS de son numéro d’abord, puis les discussions
  qui lui sont jointes, chacune avec **Message**, et chacune dit en un mot comment elle protège tes messages :
  **Chiffré**, **Non chiffré**, ou que le service lui-même les lit. **Sourdine** en haut fait taire sa discussion
  Erevos.
- [+] **Sur d’autres réseaux :** sur un contact, ou sur toute discussion maintenue appuyée sur l’accueil, sous **La
  même personne ailleurs**, **Joindre une de ses discussions** montre vos autres discussions, celles d’Erevos et
  celles sur SMS, XMPP, Nostr, Matrix, Telegram, Signal, Session et Messenger ; touchez **C’est bien elle** sur la sienne,
  et elle apparaît sous **Sur d’autres réseaux**, avec **Message** pour y écrire. Toute discussion se joint à toute
  autre, et jointe à l’une des discussions d’une personne, elle l’est à toutes. Vous seul les joignez : Erevos ne le
  fait jamais parce qu’un nom, une photo ou un numéro se ressemblent. Chaque discussion garde son réseau et ses
  clés, vérifiez-les donc dans cette discussion ; rien n’est envoyé sur un réseau pour un autre. **Pas elle**
  l’annule.
  Une discussion déjà jointe à quelqu’un d’autre montre, avant le choix, ce qui vient avec ; **Pas elle** rend les
  deux personnes comme elles étaient. Sans autre réseau actif, active-en un dans **Modules**.
  Une conversation SMS avec l’un des numéros de la fiche de contact elle-même, exactement celui-là, est la discussion
  de la fiche : elle se joint seule à la fiche, comme les SMS d’un contact Erevos sont dans sa discussion, et **Pas
  elle** la garde à part. Un numéro présent sur plus d’une fiche ne se joint seul à aucune.
- [+] **Avant de joindre :** **C’est bien elle** montre d’abord ce que fait la jonction, une fiche et combien de moyens, et **Joindre en une fiche** les joint ; **Annuler** les laisse séparés.
- [+] **Une discussion par personne :** les discussions jointes à une personne s’affichent sur l’accueil en une seule
  ligne, celle qui a bougé en dernier, avec le signe de son réseau sur l’image ; épingler, archiver, mettre en
  sourdine et marquer valent pour chacune de ses discussions. Touchez-la, et chaque message de cette personne, de
  chaque réseau, s’affiche au même endroit, chacun avec son réseau au-dessus, et ses discussions sont lues. **Passe
  par** indique le réseau par lequel part ce que vous écrivez : celui de son dernier message, et une touche dessus le
  change. **Envoyer** envoie le texte là, comme cette discussion le fait ; fichiers, messages vocaux, réponses et un
  message qui disparaît tout seul s’envoient dans chaque discussion, qu’une touche sur un message ouvre. Si ce n’est
  pas parti, vos mots restent ici. Une discussion verrouillée par son propre PIN reste sa propre ligne et hors de la
  vue unique, et les discussions d’un lieu caché ne sont jamais jointes.
  Elle ressemble à toute discussion, avec ses bulles et ses jours, et s’ouvre sur le message le plus récent. Une
  conversation SMS avec un seul numéro se joint aussi, donc ses discussions se joignent dans toute combinaison ; un
  texte qui passe par SMS ouvre sa discussion SMS avec vos mots, pour l’y envoyer.
- **Nouveau contact** et **Modifier** : prénom et nom, entreprise et poste, autant de numéros, d’e-mails et d’adresses
  qu’il te faut, chacun avec son type (**Mobile**, **Domicile**, **Travail**, **Autre**), un anniversaire
  (jour/mois/année, ou jour/mois) et une note. Un nouveau contact est gardé **Seulement sur ce téléphone**, ou dans un
  compte avec lequel le téléphone synchronise les contacts (Google), comme tu le choisis. Ce qu’Erevos ne montre pas
  d’un contact, comme les détails propres d’une autre app, reste tel quel.
- **Photo :** appuie sur l’image en haut d’un contact pour **Choisir une photo** parmi les photos du téléphone,
  **Prendre une photo** avec l’appareil photo, ou **Retirer la photo**. Tu la recadres en carré, et Erevos la redessine,
  si bien que rien de ce que disait la photo en plus de son image (un lieu, un téléphone) n’est gardé. Elle est gardée
  avec le contact dans les contacts d’Android, où le téléphone l’affiche quand il appelle.
- **Sonnerie :** sur un contact, **Choisir la sonnerie** ouvre le sélecteur propre d’Android, avec les sons du téléphone
  et ceux que tu as ajoutés ; le téléphone sonne avec elle quand ce contact appelle. **Sonnerie par défaut**, là,
  redonne celle du téléphone.
- **Fichiers .vcf :** **Importer depuis un fichier .vcf** dans le menu de Contacts lit un fichier vCard qu’un autre
  téléphone ou une autre app a enregistré (dans n’importe laquelle de ses versions, même celle des vieux téléphones
  grecs) et garde ceux qui ne sont pas encore parmi tes contacts, avec leurs photos : **Seulement dans Erevos**, choisi
  au début, scellés dans cet espace (plus bas), ou, comme tu le choisis sous **Enregistré dans**, dans les contacts
  d’Android, **Seulement sur ce téléphone** ou dans un compte, avec aussi leurs groupes, où toute app autorisée à lire
  les contacts les voit. **Enregistrer en fichier .vcf**, là, enregistre les contacts affichés (tous, les favoris, un
  groupe, ou ce que la recherche a trouvé) en un seul fichier, dans un dossier que tu choisis ; sur un contact, il
  enregistre celui-là. Le fichier est hors d’Erevos et non scellé : quiconque l’a peut lire les contacts.
- **Codes QR :** **Code QR** sur un contact montre sa vCard sous forme de code QR, que l’appareil photo d’un autre
  téléphone lit comme un contact à ajouter : son nom, ses numéros, e-mails, adresses et sa note, sans sa photo (une
  longue note ou beaucoup d’adresses sont laissées de côté pour tenir). Quiconque le voit peut le lire. **Lire le code
  QR d’un contact** dans le menu en lit un sur une photo que tu prends ou choisis, ici sur le téléphone, et commence
  avec lui un nouveau contact, enregistré seulement quand tu l’enregistres. Le code QR {=Erevos} de quelqu’un en commence
  un avec son ID {=Erevos}.
- **Doublons :** **Trouver les doublons** dans le menu liste les contacts qui semblent être la même personne gardée deux
  fois : le même nom (ses mots dans n’importe quel ordre), numéro ou e-mail. **Fusionner** garde le plus complet d’entre
  eux, avec chaque numéro, e-mail et adresse des autres, leurs notes, et leur photo, sonnerie, étoile et groupes quand
  il n’en a pas, et supprime les autres ; **Tout fusionner** le fait pour chaque série. **Pas la même personne** masque
  une série jusqu’à ce que tu rouvres la liste.
- **Anniversaires :** la puce **Anniversaires** sous la recherche liste les contacts qui ont un anniversaire, le
  prochain en premier, avec le nombre de jours restants et l’âge qu’ils vont avoir. **Rappels d’anniversaire** dans le
  menu (désactivé au début) met une notification le matin de chacun, à partir de 9:00, même avec Erevos fermé ; sur
  l’écran de verrouillage, elle dit seulement qu’il y a un anniversaire. Ce sont seulement les anniversaires des
  contacts du téléphone, jamais ceux des contacts gardés seulement dans Erevos.
- **Contacts de la SIM** dans le menu lit les contacts des cartes SIM du téléphone et copie ceux qui ne sont pas encore
  sur le téléphone (tous choisis au début) dans les contacts d’Android, sur ce téléphone seulement ou dans un compte. La
  SIM garde les siens.
- **Seulement dans Erevos :** sous **Enregistré dans**, un nouveau contact peut plutôt être gardé **Seulement dans
  Erevos** : scellé dans cet espace comme ses discussions, jamais dans les contacts d’Android, si bien qu’aucune autre
  app ni aucun compte ne le voit, et les autres apps ne montrent que son numéro ; l’écran d’appel d’Erevos montre son
  nom tant qu’Erevos est déverrouillé. Il a un cadenas dans la liste, et la puce **Seulement dans Erevos** ne montre que
  ceux-là. **Garder seulement dans Erevos** sur un contact du téléphone l’y déplace, avec sa photo et son étoile, et le
  supprime des contacts du téléphone ; **Déplacer dans les contacts du téléphone** l’en ressort. Sa photo est scellée
  avec lui. Les groupes, sonneries et rappels d’anniversaire sont ceux d’Android, il n’en a donc aucun. Un appel{~ ou un
  SMS} vers lui passe quand même par le téléphone, et s’affiche dans l’historique des appels{~ et les SMS} du téléphone
  comme n’importe quel autre. Une sauvegarde Erevos contient ces contacts, scellés.
- **Dans les discussions masquées :** **Contacts** en haut des discussions masquées ouvertes liste leurs propres
  contacts, gardés seulement là et scellés avec elles : ils ne s’affichent nulle part ailleurs, pas même dans les
  contacts de l’espace, et l’écran ne montre plus rien une fois les discussions masquées fermées. Un nouveau contact là
  est toujours l’un des leurs. On peut donner une photo à l’un d’eux, car les discussions masquées restent ouvertes
  pendant que tu la choisis ou la prends. Leur menu n’a que ce qui est à elles : **Importer depuis un fichier .vcf**
  garde les contacts d’un fichier avec elles, scellés, jamais dans les contacts du téléphone ; **Enregistrer en fichier
  .vcf** enregistre ceux qui sont affichés, ou un seul depuis sa fiche, dans un dossier que tu choisis (hors d’Erevos et
  non chiffré) ; **Lire le code QR d’un contact** commence un de leurs contacts. Un ID {=Erevos} tapé ou lu là ajoute la
  personne aux discussions masquées, jamais à celles de l’espace. En appeler un par l’app de téléphone ferme les
  discussions masquées dès qu’Erevos est absent plus de 30 secondes, et s’affiche dans son historique des appels.
- **ID {=Erevos} :** l’ID {=Erevos} d’un contact est le lien de contact que montre son {=Erevos}, sous **Copier mon lien de
  contact** ou en tant que son code QR. Sur la fiche d’un contact, ou sous **ID {=Erevos}** quand tu en écris un, colle-le,
  ou lis-le avec **Photographier le code QR** ou **Choisir une photo du code QR** : **Ajouter à Erevos** (ou
  **Enregistrer**) ajoute la personne à tes discussions Erevos, qui s’ouvrent avec elle, et y associe le contact, et la
  discussion prend le nom du contact si elle n’en a pas à elle. Un contact qui est un contact Erevos montre le début de
  sa clé comme **ID {=Erevos}**.
- **Contacts Erevos :** un contact qui est la même personne que l’un des contacts Erevos de tes discussions s’affiche
  comme une seule fiche avec lui : par un numéro associé à lui dans Erevos, par son ID {=Erevos}, ou avec **Choisir dans
  mes discussions {=Erevos}** sur sa fiche, une association scellée dans l’espace, jamais dans les contacts d’Android
  (**Pas ce contact Erevos** l’annule). La fiche a alors **Parler dans {=Erevos}**, **Appeler** et **Vidéo**, chiffrés de bout en bout
  par Erevos au lieu de passer par l’opérateur téléphonique. Un contact des discussions qui n’est aucun contact a sa
  propre fiche, où **Ajouter aux contacts** en crée un et **Associer à un de mes contacts** l’associe
  à l’un de ceux que tu as, dont la fiche le montre alors ; la puce **Contacts Erevos** les liste tous. Dans la liste, un bouclier vert à côté d’un contact veut dire que tu l’as vérifié en personne avec le [numéro de sécurité](#safety), c’est donc sûrement cette personne ; un contact avec seulement une discussion Erevos montre à la place un petit signe de discussion, et sa fiche dit comment le vérifier. Un contact
  Erevos sans nom à lui prend le nom du contact qui lui est associé, au moment de l’association ou quand la fiche de ce
  contact s’ouvre ; un nom que tu lui as donné dans Erevos reste, et un nom que tu as vidé revient alors depuis le
  contact. Dans les discussions masquées, ce sont les propres contacts des discussions masquées, et leur discussion
  s’ouvre là.
- **Historique :** la fiche d’un contact liste {~ses derniers appels dans l’historique des appels du téléphone, ses SMS et|}
  ses messages dans Erevos, les plus récents en premier ; appuie sur l’un pour {~rappeler, écrire un SMS ou |}ouvrir la
  discussion.{~ Les appels s’affichent une fois que tu laisses Erevos lire l’historique des appels (**Afficher les
  appels**). Erevos ne les lit que pour les afficher, et n’en garde aucune copie.}
- **Autres apps :** l’**Ajouter aux contacts** d’une autre app (un numéro dans l’app de téléphone, un e-mail dans la
  messagerie) peut s’ouvrir dans Erevos : un nouveau contact avec ce que cette app a donné, ou la liste pour appuyer sur
  le contact auquel l’ajouter. Une app qui montre ou modifie un contact peut aussi l’ouvrir dans Erevos, derrière le
  verrou d’Erevos. Android demande quelle app utiliser ; choisis Erevos. Une app qui te demande de choisir un contact,
  ou un numéro, un e-mail ou une adresse, n’obtient que celui sur lequel tu appuies, parmi les contacts du téléphone :
  ceux gardés seulement dans Erevos n’y apparaissent jamais.
- **Supprimer** retire le contact du téléphone, de chaque compte où il est gardé ; un contact gardé seulement dans
  Erevos, d’Erevos.
- **Groupes :** **Groupes** dans le menu de Contacts (les trois points) liste les groupes d’Android lui-même, comme
  Famille ou Travail, avec combien de contacts dans chacun, et en crée de nouveaux. Ouvres-en un pour **Ajouter des
  contacts**, en retirer un avec **×**, le **Renommer** ou **Supprimer le groupe** (ses contacts restent). Sur un
  contact, **Choisir les groupes** le met dans des groupes ou l’en retire. Les puces sous la recherche montrent les
  contacts d’un groupe. Un groupe est gardé dans un compte, comme ses contacts : un contact ne le rejoint que s’il est
  gardé dans ce compte aussi.

## Verrou par mot de passe {#lock}

Sous **Réglages** → **Confidentialité et sécurité** → **Verrou et second mot de passe**, **Verrouiller à l’ouverture
d’Erevos** a deux choix : **Pas de verrou** et **Mot de passe**.

1. Appuie sur **Mot de passe**, tape-le deux fois (au moins 4 caractères) et appuie sur **Enregistrer**.
2. À partir de là, Erevos le demande à chaque ouverture, et de nouveau après 30 secondes en arrière-plan. Sur Android, dès qu’Erevos passe en arrière-plan, le téléphone couvre ses écrans d’un cache uni de la couleur de leur fond : de retour dans les 30 secondes, le cache disparaît avant que rien ne s’affiche ; de retour plus tard, il reste jusqu’à ce que l’écran du mot de passe s’affiche, si bien que rien de l’espace ne se voit avant le mot de passe. Les 30 secondes sont comptées sur une horloge que changer l’heure du téléphone ne fait pas bouger. Tu peux changer les 30 secondes au même endroit, sous « Verrouiller à nouveau après » : tout de suite, 30 secondes, 1 minute ou 5 minutes, pour tout le téléphone ; le cache{~, la Collection} et les noms des contacts suivent le temps choisi là. Le code PIN propre d’une discussion et les discussions masquées gardent leurs 30 secondes. Avec **Tout de suite**, choisir une photo ou un fichier depuis Erevos te laisse encore les 30 secondes, et une fenêtre par-dessus Erevos, comme quand Android demande une autorisation, ne verrouille rien.
3. **Changer le mot de passe** le change, et **Verrouiller maintenant** verrouille Erevos tout de suite : sur Android, son écran est couvert à l’instant même.

- **Une phrase, pas un code court :** ce qui vérifie le mot de passe est gardé dans le magasin de clés du téléphone,
  une copie de son stockage ne suffit donc pas pour essayer des mots de passe. Mais quelqu’un qui casse la sécurité du
  téléphone lui-même, comme le font des outils d’investigation sur certains téléphones, pourrait essayer sur ses
  propres ordinateurs, et un code de 6 chiffres, un million de combinaisons, tombe en quelques jours. Une phrase de 4
  ou 5 mots, non. Sous un nouveau mot de passe court, ou un code de discussions masquées, Erevos le dit, et ne
  l’accepte qu’après **L’utiliser quand même**. Qui a une sauvegarde et son mot de passe peut faire les mêmes essais
  sur elle : c’est là qu’un code court est le plus faible.
- **Verrouillé, il reçoit encore :** quand Erevos se verrouille, l’écran du mot de passe passe devant l’espace ouvert,
  qui continue derrière lui : messages et appels arrivent encore, avec leurs notifications, et un appel s’affiche
  par-dessus l’écran du mot de passe. Ses écrans se ferment, les discussions masquées aussi, et l’écran d’appel ne
  montre plus les noms de ses contacts. Son mot de passe le rouvre ; le mot de passe d’un autre espace le ferme d’abord,
  sans rien en garder en mémoire.
- [~] **Seulement les SMS :** quand Erevos est verrouillé, l’icône SMS, le bouton **SMS** du widget et la notification d’un
  nouveau SMS demandent encore le mot de passe, mais n’ouvrent ensuite que les SMS : la liste des conversations SMS du
  téléphone, chacune sur sa propre ligne, les conversations elles-mêmes, **Archivées**, **Spam** et **Corbeille**, et
  **Nouveau SMS**. Rien d’autre de l’espace ne s’affiche. Tout le reste, un contact, une discussion, **Réglages**,
  l’icône d’Erevos elle-même ou le cadenas orange **Tout déverrouiller** en haut, redemande le mot de passe, puis ouvre
  tout l’espace. Ainsi un code arrivé par SMS peut se lire avec quelqu’un à côté de toi, et le reste d’Erevos reste
  fermé.
- **Seulement les contacts :** de la même façon, l’icône Contacts, le bouton **Contacts** du widget et la notification
  d’un anniversaire demandent le mot de passe, puis n’ouvrent que les contacts : leur liste, la fiche d’un contact
  (sans tes discussions ni tes appels avec lui), **Modifier**, les groupes, les doublons, la SIM et l’importation.
  **Appeler** ouvre toujours le numéroteur du téléphone. Une discussion{~, un SMS|}, **Réglages** ou le cadenas orange
  **Tout déverrouiller** en haut redemande le mot de passe, puis ouvre tout l’espace. Une autre icône, le widget ou une
  notification, quand {~seuls les SMS ou |}seuls les contacts sont ouverts, demande le mot de passe comme quand Erevos est
  verrouillé, puis ouvre ce qu’elle désigne : l’icône Contacts seulement les contacts, {~l’icône SMS seulement les SMS,
  |}l’icône d’Erevos elle-même tout l’espace.

- **Voir ce que tu tapes :** chaque champ pour un mot de passe, un PIN ou un jeton, ici et partout dans Erevos, a un
  œil au bout : touche-le pour voir ce que tu tapes, et encore pour le masquer. Il est masqué de nouveau chaque fois
  que le champ réapparaît, et sur Android le clavier est prié de ne pas l’apprendre.
- **Mots de passe erronés :** après 5 essais erronés, chaque essai suivant te fait attendre, 30 secondes au début et
  deux fois plus longtemps à chaque fois, jusqu’à une heure. Le compte survit à un redémarrage. L’attente suit
  l’horloge propre du téléphone depuis son allumage, que personne ne peut régler, si bien qu’avancer la date et
  l’heure n’y met pas fin ; si le téléphone est éteint puis rallumé pendant une attente, il la refait depuis son
  début, car le temps déjà attendu ne peut pas être connu. Dans l’app web et sur un ordinateur, c’est pareil tant
  qu’Erevos reste ouvert, et cela repart de son début quand Erevos s’ouvre de nouveau. Un bon mot de passe met fin à l’attente, mais n’efface pas les essais erronés précédents : ils sont oubliés un par un, un pour chaque heure sans nouvel essai erroné. Après un arrêt et un rallumage du téléphone, seul le temps écoulé depuis qu’il est allumé compte pour cela ; dans l’app web et sur un ordinateur, la date et l’heure entre deux ouvertures.
- **Schéma :** à côté de **Mot de passe** sur l’écran de verrouillage. Active-le ici, sous **Schéma**, avec ton mot de
  passe, et dessines-en un deux fois : il ouvre cet espace, aussi quand Erevos s’est verrouillé tout seul. Un autre,
  défini dans les discussions masquées, n’ouvre que celles-ci (voir [Discussions masquées](#hidden)) : chacun ouvre ce
  qui est à lui, dans le même champ, et sans schéma défini rien ne s’ouvre. Après un démarrage d’Erevos ou du
  téléphone, le mot de passe ou l’empreinte vient d’abord, une fois. Qui te regarde le dessiner, ou lit les traces sur
  le verre, peut ouvrir Erevos : là où c’est trop, laisse-le désactivé. Enlever le verrou l’enlève aussi, et les
  sauvegardes le laissent de côté.
- **Ce qui est scellé :** les contacts de chaque espace, les clés de ses conversations, ses messages, ses réglages de
  serveur et son apparence sont gardés sur le téléphone scellés avec une clé que seul son mot de passe ouvre. Si le téléphone ne donne plus à Erevos les clés qu’il gardait dans le magasin de clés du téléphone, comme cela peut arriver après une mise à jour du système, Erevos ne repart pas de lui-même comme neuf : il dit **Erevos ne peut pas lire ses clés**, n’écrit rien, et **Continuer** mène à la configuration, où une sauvegarde peut être restaurée.
- **La liste tout de suite :** l’écran d’accueil garde une copie scellée de ses premières lignes, si bien que la liste
  s’affiche dès que l’espace s’ouvre, puis se met à jour. Elle a toujours la même taille, si bien qu’elle ne dit à
  personne combien il y a de discussions ni quels espaces sont utilisés, et elle ne contient jamais ce qu’a dit un
  message éphémère.

**Pourquoi :** chaque mot de passe essayé coûte exprès du temps et beaucoup de mémoire (PBKDF2, puis Argon2id), pour que
celui qui copie ce que garde le téléphone ne puisse pas essayer des mots de passe rapidement ; et quelqu’un qui tient le
téléphone attend plus longtemps après chaque essai erroné. Le compte est unique pour tout le téléphone, gardé d’un
redémarrage à l’autre, car l’écran du mot de passe vient avant l’ouverture de tout espace, et l’attente est mesurée là
où changer l’horloge ne peut pas la raccourcir.

> Il n’y a aucun moyen de récupérer un mot de passe oublié : rien n’est stocké qui pourrait ouvrir les données sans lui.
> Seule une empreinte digitale ou le visage, tant que c’est activé, ouvre encore le premier espace (voir ci-dessous).

### Pistage dans les liens

Dans **Réglages** → **Confidentialité et sécurité** → **Pistage dans les liens**, les liens perdent, avant de s’ouvrir
et avant qu’un message qui les contient parte, ce qui ne fait que noter où ils ont été cliqués ou partagés : utm_…,
fbclid, gclid et autres, et quelques-uns qui ne pistent que sur certains sites (le si de YouTube, par exemple). La
page est la même sans eux, et rien d’autre ne change dans un lien. C’est activé tant que tu ne le désactives pas, pour
tout le téléphone ; désactivé, les liens s’ouvrent et partent tels qu’ils sont écrits.

### Comment l’opérateur du serveur me voit

Dans **Réglages** → **Confidentialité et sécurité** → **Comment l’opérateur du serveur me voit**, tu peux donner à ce téléphone quelques mots, comme *Mon Pixel*, pour celui qui gère un serveur que tu utilises, afin qu’il distingue ton téléphone des autres. C’est vide tant que tu n’écris rien ; **Mettre le modèle du téléphone** remplit le modèle, que tu peux encore changer. Seuls ces mots partent, seulement quand le téléphone prend sa prochaine place sur un serveur (par une invitation, une connexion ou une place ouverte), et le serveur n’en garde que les lettres, chiffres, espaces et , . -, à côté de cette place. Rien ne part tout seul : ni ton nom, ni le modèle du téléphone. Chaque espace a les siens : un autre espace ne les envoie jamais avec ses places. Donne à chaque espace des mots différents : le même modèle dans deux espaces laisse deviner à un serveur qu’ils sont un seul téléphone.

### Captures d’écran

Dans **Réglages** → **Confidentialité et sécurité** → **Captures d’écran** (Android), tu choisis quand Erevos reste
hors des captures d’écran, des enregistrements d’écran et des applis récentes, où son dernier écran apparaît alors vide :

- **Désactivé :** les captures marchent partout.
- **Avec un verrou par mot de passe** (comme avant) : dans un espace avec le verrou par mot de passe, et dans les discussions cachées de chaque espace.
- **Toujours :** chaque écran d’Erevos, dans chaque espace, dès l’écran du mot de passe, les appels aussi.

Quoi que tu choisisses, une discussion réglée sur **Bloquer les captures d’écran** et une photo à voir une fois restent
hors des captures. L’écran d’appel du téléphone lui-même suit aussi ce réglage{+, comme l’écran d’un appel par Matrix}. Le
réglage est celui du téléphone, le même dans chaque espace. Sur un ordinateur et dans l’appli web, il n’existe pas.

**Pourquoi :** sans lui, le dernier écran d’Erevos reste comme une image dans les applis récentes jusqu’à ce qu’Erevos
s’ouvre à nouveau, et qui tient un instant le téléphone déverrouillé y voit tes discussions. Le réglage est le même
dans chaque espace pour ne rien dire de l’espace qui s’est ouvert.

**Applications qui lisent l’écran** (Android), sous **Confidentialité et sécurité** : une application ayant l’autorisation d’Accessibilité d’Android
peut lire ce qui est ouvert à l’écran, dans toute application, et aucun chiffrement ne l’arrête. Erevos montre celles qui ont l’autorisation, te signale une nouvelle,
et avec **Tenir Erevos à l’écart** ne se laisse lire que par celles qui disent aider les personnes handicapées.

**Sous Windows,** la même page peut cacher la fenêtre d’Erevos aux captures, aux enregistrements et à un écran partagé. Un programme déjà présent sur l’ordinateur peut
encore la lire autrement.

### Empreinte digitale ou visage

Sur Android 11 et plus récent, avec une empreinte digitale ou un visage configuré dans les réglages du téléphone, Erevos
peut aussi s’ouvrir avec. C’est désactivé tant que tu ne l’actives pas.

1. Avec le verrou par mot de passe activé, sous **Empreinte digitale ou visage**, appuie sur **Activer**.
2. Tape le mot de passe de l’espace où tu te trouves, appuie sur **Activer**, et touche le capteur (ou regarde le
   téléphone).
3. À partir de là, l’écran du mot de passe a un bouton **Empreinte digitale ou visage**. Le mot de passe fonctionne
   toujours aussi, et **Désactiver** le désactive. Le bouton est là dès que l’écran du mot de passe s’affiche.

- **Seulement l’espace du premier mot de passe :** une empreinte n’ouvre jamais l’espace d’un second mot de passe, ni
  les discussions masquées. Activée dans l’espace qu’ouvre un second mot de passe, elle n’ouvre rien : la première fois
  qu’on l’essaie, elle se désactive d’elle-même, et le mot de passe ouvre Erevos. Le réglage a le même aspect dans
  chaque espace.
- **Sous la contrainte :** quelqu’un qui te retient peut appuyer ton doigt sur le téléphone, ou le tenir devant ton
  visage. Si cela peut arriver, laisse-la désactivée : il lui faut alors un mot de passe, et tu peux lui donner le
  second.
- **Comment c’est gardé :** la clé du premier espace est scellée par une clé dans le matériel sécurisé du téléphone
  (l’Android Keystore) qui ne fonctionne que juste après une vérification forte de l’empreinte ou du visage, une fois
  pour chaque utilisation. Cette clé est gardée dans la zone sécurisée du téléphone, et non dans sa puce de sécurité
  séparée s’il en a une, pour qu’Android demande le doigt ou le visage aussitôt : la puce démarre chaque utilisation
  avec un instant de retard, et le doigt ou le visage est vérifié dans la zone sécurisée dans les deux cas. Une clé
  faite par un Erevos plus ancien peut encore être dans la puce : désactive-le puis réactive-le une fois pour en avoir
  une nouvelle. Ajouter ou retirer une empreinte ou un visage fait abandonner cette clé par Android : c’est alors
  désactivé, et tu l’actives de nouveau. Une clé qui cesse de fonctionner d’une autre façon le désactive aussi, après
  trois essais de suite où elle n’a pas pu servir. Si seul le téléphone n’a pas répondu cette fois-là, il reste activé et le mot de passe est demandé cette fois. Pourquoi il s’est désactivé figure dans le **Journal pour les tests**. Rien ne quitte le téléphone.
- **Quand l’option manque :** si le téléphone ne propose à Erevos ni empreinte ni visage, l’écran du mot de passe (si tu
  l’avais activé) et **Empreinte digitale ou visage** dans le verrouillage disent pourquoi : rien n’est configuré, une mise
  à jour de sécurité manque, ou le téléphone ne laisse pas les applis s’en servir pour le moment. Si ses réglages le
  permettent déjà, désactive-le là puis réactive-le. Erevos ne désactive rien pour cela, et le bouton revient dès que le
  téléphone le propose. Si entre-temps tu as ajouté ou retiré une empreinte ou un visage, réactive-le.
- **Quand le téléphone refuse la clé :** la clé ne demande plus en plus que le téléphone soit
  déverrouillé : sur certains téléphones, le Keystore croyait le téléphone verrouillé alors qu’il était ouvert, et
  refusait aussitôt même une clé neuve. Si Erevos répète que le téléphone ne l’a pas laissé se servir de la clé, ouvre
  avec ton mot de passe et désactive puis réactive une fois le déverrouillage par empreinte ou visage : la nouvelle clé
  est faite sans cette règle. D’ici là, redémarrer le téléphone règle cela pour un temps. Quand le téléphone refuse une clé faite avant, comme après Smart Lock, Erevos propose **Renouveler la clé** après ton mot de passe : un appui, le téléphone demande ton empreinte ou ton visage une ou deux fois, et la nouvelle clé fonctionne à chaque fois ; ce qu’elle ouvre reste le même.
- **Quel visage :** un visage ne compte que là où Android classe son déverrouillage par le visage comme fort, comme sur
  le Pixel 8 et plus récent ; ailleurs, c’est l’empreinte.
- **Les mots de passe erronés** sont comptés comme avant : une empreinte ne change pas le compte.
- **Pas sur un ordinateur ni sur le web :** ce n’est proposé que sur Android. Désactiver le verrou le désactive aussi.

**Pourquoi :** un doigt est plus facile à forcer qu’un mot de passe, et quiconque dont le téléphone connaît le doigt ou
le visage pourrait l’utiliser, donc cela n’ouvre jamais l’espace d’un second mot de passe ni les discussions masquées.
Activé dans un autre espace, il garde une clé qui n’ouvre rien, de la même forme, si bien que ce qui est stocké ne
montre pas dans quel espace il a été activé.

## Second mot de passe {#second}

Si quelqu’un te force à ouvrir Erevos, tape le second mot de passe au lieu du tien. Il ouvre un Erevos séparé et vide,
avec ses propres contacts, son propre serveur et sa propre apparence. Tes vraies discussions restent cachées, et rien
dans l’app ne montre qu’elles existent.

1. Avec le verrou par mot de passe activé, appuie sur **Définir le second mot de passe**.
2. Tape-le deux fois et appuie sur **Enregistrer**. Il doit être différent de ton propre mot de passe.

- **L’apparence :** le second espace commence avec l’apparence de l’espace où il a été défini, pour ne pas se faire
  remarquer.
- **Un seul à la fois :** définir de nouveau un second mot de passe remplace le précédent. **Supprimer le second mot de
  passe** le supprime.
- **Depuis la recherche :** dans un espace ouvert, tape le mot de passe d’un autre espace dans **Rechercher dans les
  discussions** et appuie sur Entrée : l’espace ouvert se ferme, sans que rien n’en reste, et l’autre s’ouvre, comme
  avec **Verrouiller maintenant** et son mot de passe. Cela prend le même temps quoi que tu tapes, donc ce temps ne
  montre pas s’il existe un autre espace. Un mauvais mot de passe, ou celui de l’espace ouvert, n’est qu’une recherche
  ; le mot de passe de panique ne marche que sur l’écran du mot de passe.
- **Y déplacer une discussion :** dans les **Détails** d’une discussion, appuie sur **Déplacer dans un autre espace**,
  tape le mot de passe de l’autre espace et appuie sur **Déplacer**. La discussion y va avec ses messages, son nom, son
  image et son apparence, et les discussions importées dedans, chiffrée avec la clé de cet espace, et cet espace reste
  fermé. Le numéro de sécurité reste le même, et le téléphone du contact est aussitôt informé qu’il doit désormais y
  écrire. La ligne s’affiche dans chaque espace, et le mot de passe est essayé comme dans la recherche : un mauvais, ou
  celui de l’espace ouvert, ne déplace rien. Une discussion avec quelqu’un avec qui l’autre espace a déjà sa propre
  discussion reste où elle est. Qui lit l’autre espace avec un outil d’analyse forensique pourrait voir que la
  discussion vient d’ailleurs : son contact la connaît toujours par la clé de cet espace.
  Si cet espace n’a pas encore de serveur, Erevos propose celui de cet espace-ci : **Déplacer avec le serveur de cet
  espace** déplace la discussion et donne ce serveur à l’autre espace, qui le garde, et le serveur peut alors savoir que
  les deux espaces sont sur un même téléphone.
- **Discrétion :** pour ta confidentialité, l’app ne montre jamais si un second mot de passe est défini. Dans l’app web
  avec les notifications quand l’app est fermée activées, le nombre sur l’icône d’Erevos reste tant qu’Erevos est
  fermé : s’il ne correspond pas à l’espace que tu ouvres, il peut en trahir un autre (**Nombre sur l’icône** le
  désactive).{~ Sur Android, ce que l’appareil photo a pris quand Erevos était verrouillé peut aussi en trahir un
  autre tant que cela attend le sien : voir **Appareil photo avant le mot de passe** dans [Collection](#collection).}

## Remplir le second espace {#second-fill}

Un espace qui s’ouvre avec le second mot de passe et ne contient rien peut sembler n’exister que pour être montré.
Quelques minutes le font paraître utilisé :

1. **Des gens :** ajoute quelques vrais contacts avec qui tu peux être vu, et écris-leur de temps en temps : une
   discussion sans messages, ou avec tous d’un même jour, se remarque.
2. **L’apparence :** change-la un peu, comme tout le monde : le fond d’écran, les couleurs, ton nom.
3. **Un serveur :** donne-lui le sien, comme au premier espace{~, et mets quelques photos dans sa Collection}.
4. **Sers-t’en :** ouvre-le de temps en temps, pour que ses messages les plus récents ne soient pas tous anciens.

- **Rien qui mène à l’autre :** pas les mêmes contacts, aucune discussion qui parle d’un autre espace, aucun mot de passe
  écrit dedans.
- **Y déplacer une discussion** (voir [Second mot de passe](#second)) le remplit tout de suite, avec ce que cela dit à
  un outil d’analyse forensique.

**Pourquoi :** qui te force à ouvrir Erevos et le trouve vide peut ne pas y croire ; un qui a l’air habité, si.

## Discussions masquées {#hidden}

Chaque espace a 4 emplacements pour des discussions masquées, chacun ouvert seulement avec son propre code PIN, et elles
n’apparaissent jamais parmi tes autres discussions. Il n’y a aucun bouton pour elles nulle part. Chaque emplacement peut
contenir une discussion ou plusieurs, donc 2 espaces ont 8 emplacements.

**Pourquoi :** chaque emplacement a déjà son propre code PIN, donc une discussion seule dans un emplacement a sa propre
clé, et un emplacement peut aussi contenir plusieurs discussions sous un même code PIN. Le nombre d’emplacements est
fixe pour deux raisons :

- **Pour que rien ne se voie.** Les 4 emplacements existent dès le premier démarrage, remplis de données aléatoires tant
  qu’ils ne sont pas utilisés. Celui qui te force à ouvrir le téléphone, ou copie ce qu’il garde, ne peut pas savoir si
  tu as des discussions masquées, ni combien. Avec une clé pour chaque discussion, les fichiers scellés grossiraient à
  chaque nouvelle discussion masquée, et trahiraient leur nombre.
- **Pour que ça reste rapide.** Un code PIN tapé dans la recherche est essayé sur chaque emplacement, et chaque essai
  est lent exprès (Argon2id, qui prend beaucoup de mémoire et de temps, pour que les codes PIN ne puissent pas être
  devinés rapidement). Avec 4 emplacements, l’ouverture reste courte et prend toujours le même temps, si bien que le
  temps ne dit pas non plus combien sont utilisés.

Le nombre pourra être augmenté plus tard sans rien perdre, au prix d’une ouverture un peu plus lente ; le diminuer
supprimerait ce que contiennent les emplacements retirés.

1. Commence un emplacement de l’une de deux façons : sous **Réglages** → **Confidentialité et sécurité** → **Discussions
   masquées**, choisis **Emplacement 1** à **Emplacement 4**, appuie sur **Définir le code PIN des discussions
   masquées**, tape-le deux fois et appuie sur **Enregistrer** ; ou ouvre les **Détails** d’une discussion, appuie sur
   **Déplacer dans les discussions masquées**, tape un code PIN de 6 caractères ou plus (un nouveau code en demande six ; un code défini avant ouvre toujours), appuie sur **Nouvelles
   discussions masquées**, choisis un emplacement, puis **Créer et déplacer**. Retiens les emplacements que tu
   utilises : par discrétion, Erevos ne peut pas dire lesquels sont libres.
2. Pour les ouvrir, tape le code PIN dans **Rechercher dans les discussions** sur l’écran d’accueil et appuie sur Entrée
   (la touche de recherche du clavier). Ou maintiens **Ajouter un contact** un instant : un champ pour le code PIN
   s’ouvre, avec une courte vibration sur Android, le même dans chaque espace ; tape-le et appuie sur **Ouvrir**. Il n’ouvre que l’emplacement qui a ce code
   PIN. Un code PIN erroné n’est qu’une recherche, ou ne fait que fermer le champ : rien ne se passe.
3. Elles s’ouvrent avec le titre **Discussions masquées**, avec **Contacts** et **Changer le code PIN** en haut, et
   listent leurs discussions et groupes comme l’écran d’accueil liste les tiens : les plus récents en premier, chacun
   avec ce qui a été dit en dernier, quand, et combien de messages ne sont pas lus. Appuie sur l’un pour l’ouvrir. La
   flèche de retour les ferme.
4. Pour déplacer une autre discussion dans un emplacement, ouvre ses **Détails**, appuie sur **Déplacer dans les
   discussions masquées**, tape le code PIN de cet emplacement et appuie sur **Déplacer**. La discussion quitte ta liste
   avec ses messages, son nom, son image et son apparence, et les discussions importées dedans, et son numéro de
   sécurité reste le même. Le téléphone du contact est aussitôt informé qu’il doit désormais écrire aux discussions
   masquées ; un message qu’il envoie à ce moment précis peut ne pas arriver.
5. Pour remettre une discussion parmi celles de l’espace, ouvre-la dans les discussions masquées, puis ses **Détails**,
   appuie sur **Remettre dans mes discussions** et **Déplacer**. Elle part avec ses messages, son nom, son image, son
   apparence et ses discussions importées, et son téléphone est informé d’où écrire.

- **Une discussion, où qu’elle soit :** une discussion déplacée dans les discussions cachées reste la seule que tu as avec eux, avec la même clé. Si tu les ajoutes de nouveau à tes discussions, ils n’écrivent plus que là, et la discussion cachée ne reçoit plus rien d’eux ; si tu la remets alors que tu as déjà une discussion avec eux là-bas, les deux n’en font plus qu’une, et Erevos demande d’abord. Pour une discussion cachée à part de l’autre, ajoute-les depuis les discussions cachées : elle a sa propre clé. Dans les groupes où vous êtes alors ensemble, ils apparaissent sous le nom qu’ils ont dans le groupe et ne sont pas suggérés comme contact : leur ligne ressemble à celle d’un membre sous lequel tu as touché **Pas besoin**.
- **Serveur, Nostr et téléphones à proximité :** les discussions masquées ont leur propre file d’attente sur le serveur et
  leurs propres clés. Tant qu’elles sont ouvertes, ou reçoivent fermées, elles atteignent aussi le téléphone d’un contact
  à proximité, comme tes autres discussions (voir [Discuter avec un téléphone à proximité](#nearby)), mais d’autres
  téléphones ne les portent jamais, et elles ne passent jamais par LoRa{~ ni par SMS}. Sans serveur, leur lien de contact dit où elles lisent sur Nostr,
  avec une clé de cet emplacement seul, et les textes y vont, comme depuis un téléphone sans serveur ; les photos,
  messages vocaux, appels et groupes ont besoin d’un serveur. Tant qu’elles sont fermées, leurs messages attendent sur le
  serveur, ou sur Nostr pendant deux jours, sauf si **Recevoir une fois fermées** est activé.
- **Recevoir une fois fermées :** un interrupteur en haut de chaque emplacement. Activé, ses discussions masquées
  reçoivent comme tes autres discussions tant que l’espace est ouvert, quel que soit l’écran affiché et avec Erevos en
  arrière-plan : leurs contacts voient aussitôt qu’un message est arrivé, une notification dit seulement « Nouveau
  message », sur Android un appel sonne avec « Appel entrant » et sans nom (sur l’écran de l’appel, **Répondre** le prend sans code PIN, sur un écran sans nom ni visage, et les discussions masquées restent fermées{+ (un appel Matrix demande d’abord le code PIN, car son écran montre des noms)} ; le petit signe, le code PIN et **Connecter** les ouvrent et y répondent), et un rappel de leur Discussion
  avec moi-même affiche une notification qui dit seulement **Rappel**. Ce qui leur arrive par Nostr est alors lu aussi{+,
  et leurs comptes Matrix, XMPP et Nostr à elles restent connectés (voir plus bas)}. Un appel terminé avant que tu les
  ouvres, ou qui a sonné trop longtemps, s’affiche comme manqué. Rien d’elles ne s’affiche nulle part tant que le code
  PIN ne les ouvre pas. Un nouvel emplacement commence avec cet interrupteur activé ; les emplacements définis avant
  restent comme ils étaient jusqu’à ce que tu l’actives. Pour cela, la clé de l’emplacement est gardée chiffrée avec
  l’espace, parmi une clé aléatoire pour chaque autre emplacement, si bien qu’ouvrir l’espace ne montre pas quels
  emplacements reçoivent, ni lesquels sont définis. Mais celui qui ouvre l’espace et copie ce que garde le téléphone
  pourrait aussi ouvrir cet emplacement, sans code PIN : le code PIN les cache alors aux yeux de qui tient le téléphone,
  pas d’un outil d’analyse forensique. Désactivé, leur clé n’est que derrière le code PIN, et leurs messages attendent
  sur le serveur jusqu’à ce que tu les ouvres. Les sauvegardes gardent l’interrupteur.
- **Point pour les non-lus :** avec **Recevoir une fois fermées** activé, un interrupteur en dessous (éteint sauf si
  tu l’allumes). Allumé, tant qu’une des discussions ou un des groupes du lieu a un message non lu{+, ou qu’une de ses
  propres discussions Matrix, XMPP ou Nostr en a eu un depuis la dernière fois que tu l’as ouvert}, un petit point
  s’affiche sur la loupe de **Rechercher dans les discussions** sur l’écran d’accueil : jamais combien, ni où. Il part
  dès que tu les lis. Qui voit les discussions de l’espace le voit aussi, et peut deviner qu’il y a des discussions
  masquées. Les lieux qui ont seulement **Prévenir quand un message arrive** n’ont pas de point : l’interrupteur
  devrait être gardé là où l’espace peut le lire.
- **Lumière ou point sur l’écran de verrouillage :** avec **Recevoir une fois fermées** et un verrou par mot de passe
  activés, deux interrupteurs de plus, chacun éteint sauf si tu l’allumes, disent sur l’écran de verrouillage qu’une
  des discussions ou un des groupes du lieu a un message non lu. **Lumière sur l’écran de verrouillage** donne une
  autre couleur à la lumière derrière le logo et la fait venir de la droite : un inconnu ne voit rien d’étrange, mais
  qui connaît bien Erevos peut le deviner. **Point sur l’écran de verrouillage** affiche un petit point à côté de
  **Schéma**, bien visible pour qui regarde le téléphone verrouillé. Aucun ne dit combien, ni où, et les deux partent
  dès que tu les lis. Un lecteur d’écran dit le point, pas la lumière. Après un démarrage d’Erevos ou du téléphone,
  ils ne montrent rien tant que tu n’as pas ouvert Erevos une fois avec son mot de passe.
- **Elles se ferment toutes seules** dès qu’Erevos a été en arrière-plan plus de 30 secondes, comme se reverrouille le
  code PIN propre d’une discussion, mais pas pendant un appel, ni pendant que tu choisis une photo ou un fichier pour
  elles ou que tu prends une photo.
- **Tant qu’elles sont ouvertes,** un message qui arrive joue le son des nouveaux messages, comme dans tes autres
  discussions. Avec Erevos en arrière-plan avant qu’elles se ferment, une notification dit « Nouveau message » seulement
  si **Recevoir une fois fermées** ou **Prévenir quand un message arrive** est activé pour cet emplacement.
- **Comme tes autres discussions :** ce qui ne peut pas partir maintenant attend, marqué **En attente**, par leur serveur
  seulement, ou par Nostr sans serveur (voir **En attente** sous [Discuter par un serveur](#relay)), **Envoyer plus tard**
  fonctionne comme là-bas, et une discussion exportée d’une autre app peut être importée dans les détails d’une
  discussion masquée (voir [Discussions importées](#import)). Un contact peut aussi y être ajouté depuis une photo de
  son code QR, prise ou choisie pendant qu’elles restent ouvertes. Chaque emplacement a sa propre **Discussion avec
  moi-même**, la première de sa liste (voir **Discussion avec moi-même et rappels** sous [Premiers pas](#start)).
- **Groupes :** **Nouveau groupe**, sous leur liste, crée un groupe avec leurs contacts, comme sur l’écran d’accueil
  (voir [Discussions de groupe](#groups)), et il s’affiche dans leur liste parmi leurs discussions. Ses membres ne sont
  que des contacts de cet emplacement, et quelqu’un que tu y ajoutes comme contact devient un contact de cet
  emplacement. Ce qui y est écrit passe seulement par le serveur de l’emplacement, vers sa propre file d’attente là-bas,
  jamais vers un téléphone à proximité ; tant que l’emplacement est fermé, il n’est lu qu’avec **Recevoir une fois
  fermées** activé, et **Prévenir quand un message arrive** ne le compte pas. Ses appels ne sonnent que tant que les
  discussions masquées sont ouvertes : un appel lancé pendant qu’elles sont fermées s’affiche comme manqué. Un groupe
  là-bas n’a pas de code PIN à lui, et aucun n’est public.
- [+] **Matrix, XMPP et Nostr :** sous leur liste, **Matrix**, **XMPP** et **Nostr** ouvrent les écrans de ces réseaux (voir
  [Matrix](#matrix), [XMPP](#xmpp) et [Discussions avec d’autres applis Nostr](#nostr-chats)) pour des comptes à elles,
  à part de ceux de l’espace : un compte Matrix et un compte XMPP où se connecter, et une clé Nostr. Les connexions et
  la clé sont gardées chiffrées avec la clé des discussions masquées, et rien d’elles ne se voit en dehors des
  discussions masquées : leurs discussions ne sont que dans la liste des discussions masquées, et n’ajoutent rien au
  numéro sur l’icône d’Erevos ni à la liste de l’accueil. Les comptes se connectent tant que les discussions masquées
  sont ouvertes, et aussi fermées si **Recevoir une fois fermées** est activé, comme les discussions masquées
  elles-mêmes reçoivent : alors un message y affiche une notification qui dit seulement « Nouveau message », et sur
  Android un appel Matrix ou XMPP sonne avec « Appel entrant » et sans nom, et se prend avec le code PIN comme leurs
  autres appels ; un appel non pris à temps s’affiche comme manqué, et de même un appel de groupe XMPP qui arrive
  pendant qu’elles sont fermées. Désactivé, les comptes ne se connectent que tant que les discussions masquées sont
  ouvertes, et fermées, rien n’arrive. Leurs discussions appellent comme celles de l’espace, depuis le compte propre aux
  discussions masquées ; un appel vers lui, tant que les discussions masquées sont ouvertes, sonne avec la sonnerie du
  téléphone, ou avec celle de la discussion, et elles restent ouvertes jusqu’à sa fin. Un compte Matrix à elles n’a pas **Signaler les nouveaux
  messages**.
- **Appareils associés :** sous leur liste, **Appareils associés** associe ces discussions masquées à part au même
  emplacement sur un ordinateur ou dans un navigateur, depuis l’intérieur, à l’écart de l’espace et de ses appareils
  associés : leurs discussions, messages et propres comptes y vont, et rien de cela ne se voit dans l’espace (voir
  **Les discussions masquées et les seconds mots de passe** dans [Appareils associés](#devices)). Non associées, elles
  ne sont que sur ce téléphone.
- **Aperçus des liens** a son propre interrupteur dans les détails d’une discussion masquée, pour toutes les discussions
  de cet emplacement, désactivé tant que tu ne l’actives pas (voir **Aperçus des liens** sous [Discuter par un
  serveur](#relay)).
- **Prévenir quand un message arrive** (Android) : en haut d’un emplacement tant que **Recevoir une fois fermées** est
  désactivé. Activé, tant que l’emplacement est fermé, une notification dit seulement « New message », ou combien sont
  arrivés, comme pour les autres discussions, avec Erevos en arrière-plan ou affiché, une fois pour chaque message, même
  quand Erevos a été fermé puis redémarré ; ce qui est arrivé pendant que l’emplacement était ouvert n’en déclenche
  aucune une fois qu’il se ferme. Qu’un de tes messages leur soit arrivé ou ait été lu, la saisie et les nouvelles clés
  n’en déclenchent aucune, pas plus qu’un appel qui a sonné (voir **Faire sonner les appels quand elles sont
  fermées**) ; un appel qui n’a pas sonné compte comme un message. Un message ou une suppression que d’autres téléphones
  {=Erevos} ont transporté jusqu’au serveur (voir **Transportés par d’autres téléphones** dans [Discuter avec un téléphone à
  proximité](#nearby)) ne peut pas dire ce qu’il transporte, car les téléphones qui le transportent ne doivent pas le
  savoir : il compte comme un message, si bien qu’une suppression affiche aussi « New message », et le premier message
  d’une discussion peut compter pour deux ; et un message envoyé sans son sonne comme d’habitude (voir **Envoyer sans
  son**). Il faut **Recevoir et sonner** et **Signaler les nouveaux messages** sous **En arrière-plan**, ce que
  l’interrupteur dit quand ils ne sont pas activés, et un serveur qui attend (à partir du 18 octobre 2026) ; un serveur
  d’avant le 23 octobre 2026 ne peut que dire que quelque chose attend, donc « New message » s’affiche aussi pour cela,
  une fois jusqu’à ce que tu ouvres cet emplacement. Pour cela, l’espace garde une file d’attente sur le serveur pour
  chacun de ses 4 emplacements, celles qui ne servent pas étant créées pour rien sur le même serveur, si bien qu’ouvrir
  l’espace ne montre ni si des discussions masquées sont définies ni lesquelles, tant qu’elles utilisent le serveur de
  l’espace ; on ne demande au serveur que combien de messages sont arrivés, car il les compte grâce à l’octet que chacun
  porte (voir ce que voit le serveur, plus haut), jamais les messages eux-mêmes. Celui qui voit la notification et ne
  trouve rien de nouveau dans tes discussions peut deviner qu’il y en a d’autres. Après que tu as supprimé ou bloqué
  quelqu’un dans l’emplacement, le premier message d’une nouvelle personne, par le lien de contact ou le code QR de
  l’emplacement, n’en fait aucune : il se voit quand tu ouvres l’emplacement. Les sauvegardes le gardent.
- **Faire sonner les appels quand elles sont fermées** (Android) : sous **Prévenir quand un message arrive**, tant que
  **Recevoir une fois fermées** est désactivé. Activé, tant que l’emplacement est fermé, avec Erevos en arrière-plan ou
  sur n’importe quel écran, un appel d’un de ses contacts fait sonner le téléphone et affiche « Incoming call » sans
  nom, comme un appel de tes autres discussions. Sur l’écran de sonnerie, appuie sur **Répondre** ou sur le petit signe,
  tape le code PIN et appuie sur **Connecter** pour répondre ; **Refuser** arrête la sonnerie. Qui appuie sur
  **Répondre** sans le code PIN ne va pas plus loin que le champ du code PIN. La sonnerie dure environ 45 secondes. Il
  faut **Recevoir et sonner** sous **En arrière-plan**, ce que l’interrupteur dit quand ce n’est pas activé, et un
  serveur qui attend, et cela utilise une file d’attente sur le serveur pour chacun des 4 emplacements, celles qui ne
  sonnent pas étant créées pour rien sur le même serveur, comme pour la notification des messages ci-dessus, si bien
  qu’ouvrir l’espace ne trahit rien. L’appelant ne fait que sonner une file là-bas ; l’appel lui-même attend sur la file
  propre de la discussion jusqu’à ce que le code PIN l’ouvre. Un contact que tu as supprimé peut encore le faire sonner,
  mais l’appel ne peut jamais se connecter. Un appel passé depuis un ordinateur associé ne sonne que tant que les
  discussions masquées sont ouvertes. Les sauvegardes le gardent.
- **Depuis l’écran de verrouillage, avec un schéma :** avec un verrou par mot de passe, ouvre les discussions masquées
  et touche en haut **Schéma pour l’écran de verrouillage**. Dessine deux fois un schéma d’au moins 8 des 16 points :
  la ligne ne se voit que la première fois, et un schéma facile à deviner est refusé. Ensuite, sur l’écran de
  verrouillage, touche **Schéma** et dessine-le : ces discussions masquées s’ouvrent aussitôt, le reste d’Erevos
  restant verrouillé, et les fermer ramène l’écran de verrouillage. Leur code PIN reste et fonctionne comme avant.
- **Ce que montre le schéma :** l’onglet **Schéma** est sur l’écran de verrouillage de chaque Erevos, défini ou non,
  et ne dit rien de discussions masquées. Aucune ligne ne suit le doigt, et un schéma incorrect reçoit la même réponse
  qu’un schéma dessiné là où aucun n’est défini. Après cinq schémas incorrects, le suivant attend 30 secondes, puis
  chaque fois plus longtemps, jusqu’à une heure ; le mot de passe fonctionne pendant ce temps.
- **Deux risques d’un schéma :** qui te regarde le dessiner peut le dessiner aussi, et le doigt laisse sur le verre
  des traces qui peuvent le trahir : essuie l’écran après. Il ouvre ces discussions masquées sans ton mot de passe,
  alors n’en mets pas là où c’est trop. **Retirer le schéma**, au même endroit, l’enlève.
- **Quand le schéma ne fonctionne pas :** après un redémarrage d’Erevos ou du téléphone, le mot de passe ou
  l’empreinte vient d’abord, une fois. Tant que seules les discussions masquées sont ouvertes, il faut d’abord ouvrir
  Erevos avec son mot de passe pour changer leur code PIN ou leur schéma, et pour y déplacer des discussions ou les en
  sortir. Les sauvegardes laissent le schéma de côté : dessine-le à nouveau sur un nouveau téléphone. Avec un lecteur
  d’écran, le même endroit définit un code PIN d’au moins 6 caractères pour l’écran de verrouillage, à saisir sous
  **Schéma**. Dans un navigateur ou sur un ordinateur, les boutons **Code PIN pour l’écran de verrouillage** à cet
  endroit et **PIN** sous les points font de même.
- **Un nouveau code PIN pour un emplacement** (depuis **Discussions masquées** dans **Réglages**, ou **Nouvelles
  discussions masquées**) le recommence vide et remplace ce qui s’y trouvait. Pour garder les discussions et changer
  seulement le code PIN, ouvre-les et utilise **Changer le code PIN** là. Chaque code PIN doit être différent des autres
  et du mot de passe qui ouvre Erevos.
- **Les codes PIN erronés dans la recherche** sont comptés à part de ceux de l’écran de verrouillage : après cinq, les
  recherches cessent d’essayer pendant un moment, en silence, et l’écran de verrouillage n’attend jamais à cause d’eux.
- **Un code PIN tient à l’écart celui qui prend le téléphone,** pas celui qui copie ce qu’il garde : avec un outil
  d’analyse forensique sur un téléphone déverrouillé ou rooté, les codes PIN peuvent être essayés sans attente. Chaque
  essai coûte un Argon2id (beaucoup de mémoire et de temps), mais un code PIN de 4 chiffres ne représente que 10 000
  essais. Si c’est ce que tu crains, utilise un code PIN plus long, ou quelques mots.
- **Discrétion :** chaque espace a ses 4 emplacements dès le départ, ceux qui ne servent pas étant remplis de données
  aléatoires qui ressemblent à des emplacements utilisés, et la recherche essaie chaque emplacement à chaque fois. Ainsi
  rien ne montre si des discussions masquées sont définies, ni combien.

### Une discussion verrouillée par un code PIN {#chat-pin}

Une discussion ou un groupe peut avoir son propre code PIN, à part des discussions masquées : il reste parmi tes
discussions, mais ne s’ouvre qu’avec son code PIN.

1. Ouvre la discussion, appuie sur **⋮** en haut pour ses **Détails**, puis sur **Verrouiller par un code PIN** (dans un
   groupe : le nom du groupe en haut, puis **Verrouiller par un code PIN**).
2. Tape deux fois un code PIN d’au moins 4 caractères, puis **Verrou**.

- **L’ouvrir :** il demande le code PIN. Il se reverrouille dès que tu le quittes, que tu ouvres une autre discussion,
  ou qu’Erevos est absent plus d’une demi-minute (comme le verrou par mot de passe).
- **Derrière le code PIN**, rien de la discussion ne se voit : aucun de ses messages n’est affiché avant que le code PIN
  soit tapé, et avec le verre, un fond d’écran ou un style qui dessine sa propre scène, l’écran du code PIN repose sur
  un givre dense qui ne laisse rien voir.
- **Dans la liste**, elle montre son nom avec un cadenas et **Verrouillée par un code PIN**, rien de ses messages, ni
  dans la recherche, ni dans **Messages avec étoile**, ni dans **Discussions importées**. La notification dit seulement
  **Nouveau message**, comme pour toute discussion.
- **Les codes PIN erronés** sont comptés sur le téléphone, pour toutes les discussions à la fois et à part de ceux de
  l’écran de verrouillage : après cinq, l’essai suivant attend, plus longtemps à chaque fois.
- **Code PIN oublié ?** Sous le code PIN, là où l’espace a un mot de passe, **Code PIN oublié ?** le retire avec le mot
  de passe qui ouvre l’espace. Sans mot de passe, rien ne peut la rouvrir : supprimer le contact est alors le seul
  moyen.
- **Dans les discussions masquées :** une discussion que tu déplaces dans les discussions masquées emporte son code PIN,
  qui ne demande rien là-bas, car le code PIN propre des discussions masquées les protège. Remise parmi les discussions,
  le même code PIN est de nouveau demandé.
- **Pour le retirer :** **Détails** → **Verrouiller par un code PIN** de nouveau, et tape son code PIN.
- **Seul ce téléphone le connaît,** et chaque appareil associé a le sien. Les sauvegardes le gardent.
- [~] **Aussi {+sur Matrix, XMPP, Nostr et }en SMS :** {+une discussion Matrix, XMPP ou Nostr a **Verrouiller par un code PIN**
  en bas, et }une conversation SMS {-a **Verrouiller par un code PIN** }sous sa ligne **SMS ordinaire**, et cela marche de la même façon : dans la liste son
  nom avec un cadenas, aucun de ses messages dans la recherche, et le mot de passe de l’espace retire un code PIN
  oublié. **Bloquer les captures d’écran** est à côté, sur ce téléphone seulement (Android) : les autres ne sont pas
  prévenus. Les discussions d’un lieu caché n’offrent ni l’un ni l’autre, car leur propre code PIN les garde et elles
  restent hors des captures tant que **Captures d’écran** est activé.

**Pourquoi :** certaines discussions doivent rester où elles sont, mais sans s’ouvrir pour quiconque tient un moment le
téléphone. Le code PIN n’est gardé que sous forme d’Argon2id, si bien qu’il ne peut pas être lu sur le téléphone, et les
essais sont lents. C’est un verrou sur l’écran, pas une clé à part : les messages de la discussion restent chiffrés avec
le reste de l’espace, et celui qui copie ce que garde le téléphone pendant que l’espace est ouvert pourrait quand même
les lire. Pour une discussion qui ne doit même pas être vue, utilise les discussions masquées.

## Collection {#collection}

La Collection est un endroit chiffré pour tes photos, tes fichiers et tes dossiers, dans chaque espace et chaque lieu caché, chacun avec la sienne : celle de l’espace ne s’ouvre que dans l’espace, celle d’un lieu caché que dans ce lieu caché, et rien sur le téléphone ne dit qu’un lieu en a une. Son icône, deux images avec un minuscule cadenas, est sur l’écran d’accueil à gauche du cadenas, et en haut des discussions d’un lieu caché. C’est un module, sur Android, dans l’application de bureau, dans l’app web et sur Sailfish OS : **Réglages** → **Général** → **Modules**.

- **Dedans :** des onglets en haut : les **Photos** en grille par mois, les **Vidéos**, la **Musique**, les **Cartes** (celles que tu fais et les cartes .pkpass) et les autres **Fichiers** en listes, chacun avec au-dessus les dossiers qui en contiennent (**Fichiers** aussi les vides). **+** prend une photo avec l’appareil photo, qui va directement ici, et dans la galerie ou sur Immich seulement si tu l’actives (plus bas), apporte un fichier depuis les fichiers du téléphone, jusqu’à 16 Go, chiffré à mesure qu’il est lu, sans copie préalable, ou crée un nouveau dossier. Un appui long permet d’en choisir plusieurs, pour les déplacer, les envoyer ou les supprimer ; un appui long sur un dossier pour le renommer ou le supprimer, ce qui garde ses fichiers.
- **Chiffrée :** chaque fichier est chiffré avec une clé à lui, en morceaux nommés au hasard parmi les morceaux des discussions, si bien que rien sur le téléphone ne distingue un fichier de la Collection d’une photo d’une discussion. Seul le catalogue propre à la Collection, scellé comme les discussions, dit lequel est lequel. La Collection reste hors des captures d’écran et se ferme quand l’espace se verrouille.
- **Redemande :** là où l’espace a un mot de passe, la Collection le demande chaque fois qu’elle s’ouvre, et de nouveau quand Erevos a été quitté plus de 30 secondes, avant de rien montrer ; l’empreinte ou le visage marchent aussi là où ils déverrouillent Erevos. Les mauvais mots de passe comptent comme sur l’écran de verrouillage. La Collection d’un lieu masqué ne demande rien de plus, car les discussions masquées se ferment dès qu’on quitte Erevos.
- **Depuis une discussion ou une autre app :** appuie longuement sur une photo ou un fichier d’une discussion, puis **Enregistrer dans la Collection** : il est copié dans la Collection du lieu de cette discussion. Depuis Partager d’une autre app, **Envoyer à** a la **Collection** en premier et demande dans quel dossier ; il y entre tel qu’il est arrivé, déjà chiffré, et ne se trouve donc jamais non chiffré sur le téléphone. Il peut faire jusqu’à 16 Go ; un fichier de plus de 200 Mo ne peut aller que dans la Collection, car une discussion prend 200 Mo au plus.
- **Hors de la Collection :** une photo s’ouvre en plein écran, pour balayer et zoomer, avec **Envoyer à une discussion**, **Enregistrer sur le téléphone**, **Informations** et **Supprimer**. Enregistrer sur le téléphone ou ouvrir un fichier avec une autre app le sort non chiffré, et Erevos le dit d’abord. Envoyer à une discussion laisse la copie de la Collection où elle est. Depuis la Collection d’un lieu caché, les fichiers vont seulement aux discussions et aux groupes de ce lieu caché, jamais à ceux de l’espace, et la Collection de l’espace jamais à un lieu caché. Glisse, ou utilise les flèches, pour la photo suivante ou la précédente ; **Diaporama** en haut les montre l’une après l’autre, toutes les 4 secondes, jusqu’à un toucher.
- **Depuis une discussion :** **+** sous le champ du message, puis **Collection**, ouvre la Collection du lieu de cette discussion : touche les photos ou fichiers à envoyer, puis **Envoyer**, et ils partent dans cette discussion.
- **Sauvegardes :** une sauvegarde contient la Collection avec le reste du téléphone. **Réglages** → **Données et appareils** → **Collection**, ou les trois points dans la Collection, peuvent laisser cette Collection hors des sauvegardes faites pendant qu’elle est ouverte : chaque Collection a son propre choix.
- **Sur un serveur WebDAV :** dans les réglages de la Collection, **Aussi sur un serveur WebDAV** copie les fichiers de cette Collection tels quels, toujours chiffrés, dans un dossier sur un serveur de ton choix, Nextcloud, ownCloud ou tout serveur qui parle WebDAV : donne l’adresse du dossier, un nom d’utilisateur et, de préférence, un mot de passe d’application, puis touche **Connecter** ; **Tester la connexion** les vérifie d’abord. Chaque espace et chaque lieu caché a son propre choix et son propre serveur ; le serveur des sauvegardes est proposé en premier. Seul ce qui n’y est pas encore part, un morceau à la fois, tant que le lieu est ouvert, et la copie reprend là où elle s’est arrêtée après une coupure du réseau ; un fichier supprimé ici l’est aussi là-bas, à la copie suivante. Rien d’autre dans le dossier n’est touché, pas même les morceaux de fichiers que ce téléphone ne connaît pas, comme ceux d’un autre téléphone dont la Collection, restaurée depuis une sauvegarde de celui-ci, se copie dans le même dossier. Mais un fichier supprimé sur un tel téléphone part aussi du serveur, et de chaque téléphone qui ne l’a que là : après un changement de téléphone, ne supprime rien dans la Collection de l’ancien. Le serveur ne voit que des morceaux aux noms aléatoires, dans un sous-dossier au nom aléatoire, et ne peut pas les ouvrir. Un téléphone à qui il manque un fichier, comme après une sauvegarde restaurée sur un nouveau téléphone, va le chercher là-bas à l’ouverture, et ne garde que les morceaux qui s’ouvrent avec la clé du fichier ; si le serveur ne l’a pas entier, Erevos le dit tout de suite et garde ce qui est arrivé. Erevos montre combien en est déjà arrivé, avec **Annuler** : ce qui est arrivé reste, et la fois suivante seul le reste vient ; la musique, les vidéos, les PDF et **Ouvrir avec une autre application** le récupèrent aussi d’abord. Tant que tout est copié, les sauvegardes faites pendant que le lieu est ouvert peuvent laisser ses morceaux de côté, même après un redémarrage d’Erevos, jusqu’à ce qu’un fichier soit ajouté ou supprimé. Avant de les laisser de côté, chaque sauvegarde interroge le serveur, et les prend si l’un d’eux lui manque. Elle a son propre interrupteur **Par Tor**, désactivé tant que tu ne l’actives pas : activé, la copie passe uniquement par Tor, quel que soit le réglage Tor de l’espace, donc le serveur ne voit pas ton adresse IP ; c’est plus lent, et cela attend pendant le démarrage de Tor. Là où il n’y a pas de Tor, dans l’appli de bureau et dans l’appli web, un serveur dont l’interrupteur est activé ne reçoit rien. Sous le serveur, une ligne dit quelle part des fichiers propres à cette Collection, chiffrés, s’y trouve, et quand la dernière copie a commencé et fini ; les photos des discussions et les sauvegardes n’en font pas partie. Après chaque copie, Erevos relit la liste du dossier, et une partie qui n’y est pas entière repart avec la copie suivante. Un fichier entier ni sur ce téléphone ni sur le serveur est signalé par son nom après la copie : seul un téléphone qui l’a encore peut l’y renvoyer, et d’ici là les sauvegardes prennent les fichiers de cette Collection ; si aucun ne l’a, supprime-le de la Collection. **Vérifier** regarde sans rien changer : chaque partie est là, à sa taille, et 4 d’entre elles, prises au hasard, sont téléchargées et s’ouvrent avec leur clé, si bien qu’une partie modifiée ou échangée par le serveur se voit. **Récupérer les fichiers absents de ce téléphone** va chercher tout de suite chaque fichier qui n’est pas entier ici, comme après une sauvegarde restaurée sur un nouveau téléphone, avec **Annuler** : ce qui est arrivé reste, et Erevos dit combien sont revenus et combien le serveur n’a pas entiers non plus.
- **Avec Nextcloud, comme celui de LPHL :** dans ce formulaire, et dans **Ajouter un serveur** des sauvegardes, tape l’adresse de ton Nextcloud sous **Ton Nextcloud** et touche **Se connecter avec Nextcloud** : connecte-toi dans le navigateur, comme pour Fasouli, par Authentik ou comme il se connecte, et choisis **Accorder l’accès**. Erevos reçoit son propre mot de passe d’application et remplit le formulaire avec son propre dossier dans tes fichiers, **Erevos/Collection** ou **Erevos/Backups**, créé s’il manque, à côté de celui de Fasouli, qu’il ne lit jamais ; puis touche **Connecter**. Ce mot de passe se retire dans Nextcloud → Paramètres → Sécurité. La connexion suit l’interrupteur **Par Tor** du serveur pour lequel elle se fait : activé, Erevos interroge ton Nextcloud uniquement par Tor, mais la page du navigateur elle-même passe comme d’habitude.
- **Sur tes appareils associés :** dans les réglages de la Collection, **Aussi sur mes appareils associés** envoie cette Collection aux [appareils associés](#devices) de son espace ou lieu caché, et l’interrupteur vaut pour tous. Un fichier ajouté, renommé, déplacé ou supprimé sur l’un l’est sur tous. Les miniatures arrivent tout de suite ; le fichier lui-même arrive tout de suite sur le même Wi-Fi, sinon quand tu l’ouvres, depuis le serveur WebDAV si la Collection en a un, ou par le serveur jusqu’à 100 Mo. Chaque morceau n’est gardé qu’une fois ouvert avec la clé du fichier, et un transfert coupé reprend au morceau qui manquait. Un fichier n’est supprimé ailleurs que s’il est supprimé sur l’un de tes appareils, jamais parce qu’il y manque. La Collection d’un lieu caché ne va qu’aux appareils associés de ce lieu.
- **Musique, vidéos et PDF :** un PDF se lit page par page dans Erevos (Android 11 et plus récent), déchiffré en mémoire seulement. La musique et les vidéos se lisent directement depuis leurs morceaux chiffrés, jamais depuis une copie : une vidéo en plein écran (sur Android, l’écran reste allumé pendant la lecture), la musique avec les suivantes du dossier, qui continue écran éteint, avec lecture, pause, suivant et précédent dans la notification et sur l’écran de verrouillage du téléphone, et seulement cela là. La liste continue une fois l’espace verrouillé, sauf si **Arrêter la lecture quand l’espace se verrouille** est activé dans les réglages de la Collection ; **Arrêter** et le bouton de panique y mettent fin. La notification indique seulement **Lecture en cours**, sauf si **Afficher le titre dans la notification** est activé. **Ouvrir avec une autre application** transmet le fichier à mesure qu’il est déchiffré, sans copie sur le téléphone, jusqu’à ce que tu quittes la Collection ; l’autre application peut en garder une à elle.
- **Cartes d’embarquement et billets :** une carte d’embarquement, un billet ou une carte de fidélité en fichier .pkpass, comme les compagnies aériennes, les salles et les magasins les envoient pour Apple Wallet, s’ouvre dans **Cartes** comme une carte à ses propres couleurs, son code-barres en grand sur blanc pour être scanné, et ses **Détails** en dessous ; une carte expirée, ou annulée par son émetteur, le dit. Un fichier .pkpasses montre les cartes qu’il contient, et **Garder chacune comme carte à part** garde chacune comme un fichier à part. **Mettre à jour la carte** demande à l’émetteur de la carte sa version la plus récente, comme une nouvelle porte ou place, seulement par Tor, donc l’émetteur voit que la carte demande, pas ton adresse IP ; la nouvelle version prend la place de l’ancienne, sous le même nom. Si Tor n’y arrive pas, ou si le serveur de l’émetteur refuse Tor, **Direct** demande sans Tor, et le serveur de l’émetteur voit alors ton adresse IP, comme tout site web ; tant que l’espace envoie tout par Tor, il n’y a pas de **Direct**. Erevos montre une carte comme son fichier la décrit, sans vérifier qui l’a signée, et la garde chiffrée dans la Collection. Un code QR s’affiche partout ; les autres codes-barres (Aztec, PDF417, Code 128) sur Android, ailleurs sous forme de texte. Sur Android, l’écran reste allumé et à pleine luminosité tant que le code-barres d’une carte s’affiche, pour qu’un lecteur le lise ; dès que la carte se ferme, l’écran redevient tel que le téléphone le règle.
- **Cartes :** l’onglet **Cartes** garde les cartes que tu fais, comme une carte de fidélité, une carte de bibliothèque ou une carte d’identité, et les cartes .pkpass ci-dessus. Le **+** de **Cartes**, ou **Nouvelle carte** dans le **+** de la Collection, en fait une : donne-lui un nom, puis **Photographier le code-barres** ou **À partir d’une photo** lit le code-barres sur le téléphone, ou tape son numéro. Le type de code-barres est trouvé tout seul (**Automatique** : un EAN-13, EAN-8 ou UPC-A quand les chiffres et le chiffre de contrôle le disent, sinon Code 128) ou tu le choisis ; **Sans code-barres** fait une carte avec un simple numéro. Sur Android, chaque type que les cartes impriment est lu et dessiné : EAN-13, EAN-8, UPC-A, UPC-E, Code 128, Code 39, Code 93, Codabar, ITF, QR, Aztec, Data Matrix et PDF417 ; un aperçu montre le code-barres tel qu’il sera. Pour garder les deux faces en une seule carte, comme pour une carte d’identité, un permis de conduire ou une carte de santé, ajoute des photos de son **Recto** et de son **Verso**, avec l’appareil photo propre à Erevos, qu’aucune autre application ne voit, ou depuis tes photos ; un code-barres sur la photo d’une face est lu aussi, si aucun numéro n’a encore été donné. Une **Note** est facultative. Rien n’est gardé avant **Enregistrer** ; les photos sont gardées plus petites, à l’endroit, sans où ni quand elles ont été prises. Une carte ouverte montre son nom, son code-barres en grand sur blanc avec son numéro dessous, puis ses photos ; sur Android, l’écran reste allumé et aussi lumineux que possible tant qu’elle s’affiche, comme pour une carte .pkpass. **Modifier la carte** la modifie. Dans **Cartes**, les favorites passent d’abord (**Favori** dans le menu, les trois points, d’une carte), puis celles ouvertes le plus sur cet appareil, puis les plus récentes. Chaque carte a une couleur et est une **Carte de membre**, un **Billet** ou une **Pièce d’identité**, selon ton choix en la faisant, avec en haut la carte telle qu’elle sera ; la ligne au-dessus des cartes n’en montre qu’une sorte. La liste est une pile, la première carte ouverte et les autres dessous, et un code-barres n’apparaît que lorsque tu touches sa carte ; avec **Grandes cartes avec leur code-barres** dans les réglages de la Collection, chaque carte s’affiche en grand avec son code, et qui voit l’écran voit aussi les codes. Une pièce d’identité ne montre que la fin de son numéro : **Afficher le numéro** et un appui sur chaque photo montrent le reste, à chaque ouverture. Une carte est un fichier de la Collection (.erevoscard), chiffré comme tout fichier de là, et elle va dans les sauvegardes et vers les appareils associés comme n’importe quel fichier. Sur un ordinateur et dans un navigateur, seul un code QR est lu depuis une photo et seuls des codes QR sont dessinés ; les autres codes-barres y montrent leur numéro en texte, et leur numéro peut être tapé.
- **Originaux de la galerie :** avec **Supprimer l’original de la galerie après l’importation** activé, une photo ou une vidéo choisie dans les fichiers du téléphone est supprimée de la galerie dès qu’elle est dans la Collection, après qu’Android t’a demandé de confirmer. Il faut Android 11 ou plus récent. Si Android ne dit pas quelle photo de la galerie c’est (comme depuis **Récents** dans le sélecteur de fichiers), l’original reste et Erevos le dit : choisis-la dans **Images** ou dans le stockage du téléphone.
- **Photos et vidéos :** dans **+**, **Appareil photo** est celui d’Erevos : photos et vidéos l’une après l’autre, avec flash et caméra avant, directement dans la Collection, et aucune autre application ne les voit, sauf si tu envoies des copies dehors (plus bas) ; une photo n’est jamais écrite nulle part, pas même un instant, et ne contient que son image. Là où le fabricant du téléphone les propose, comme sur un Pixel, **Nuit** et **Portrait** sont à côté de **Photo** : ils sont ceux du téléphone, faits sur lui, et rien ne sort. Un appui fait la mise au point et règle la lumière à cet endroit ; deux doigts zooment, et les boutons au-dessus du déclencheur passent au grand angle (**0.5×**), à **1×**, **2×** et **5×** là où le téléphone les a. **Fermer**, ou Retour, juste après une photo ou une vidéo attend qu’elle soit enregistrée, puis seulement ferme l’appareil photo : rien de ce qui est encore en train d’être pris n’est perdu, et si elle ne peut pas être enregistrée, l’appareil photo reste ouvert et dit pourquoi. Au bout de 15 secondes, l’appareil photo se ferme quand même, et ce qui est encore en cours d’enregistrement continue d’être enregistré. L’image remplit tout l’écran (la photo ou la vidéo garde exactement ce qui se voit, à la forme de l’écran), et des boutons ronds en verre se posent dessus : en haut **Fermer**, le flash et **Plus**, qui disent leur nom par un appui long ; entre eux, **Tout chiffré** dit, d’un appui, ce que devient ce que tu prends. **Plus** a des tuiles pour la grille, le HDR (**Vidéo HDR** pour les vidéos, là où le téléphone la filme), un retardateur de 3 ou 10 secondes, le **Son du déclencheur** (silencieux là où la loi le permet) et, pour les vidéos, HD, Full HD ou 4K, et dessous un curseur **Luminosité** ; le soleil à côté du carré de mise au point la règle aussi, glissé vers le haut ou le bas. Un glissement le long de l’image passe au mode suivant. Pendant qu’une vidéo s’enregistre, une horloge s’affiche en haut et la lumière peut rester allumée. En bas à gauche, **dans la Collection** compte ce qui vient d’être pris : jamais une vignette, pour qu’avec Erevos verrouillé rien ne se voie avant le mot de passe. **Depuis la galerie** fait entrer plusieurs photos et vidéos à la fois ; avec **Supprimer l’original de la galerie après l’importation** activé, Android demande une seule fois pour toutes. Les photos HEIC et AVIF apparaissent dans **Photos** (Android affiche HEIC dès 9 et AVIF dès 12) ; une que l’appareil ne peut pas afficher propose **Ouvrir avec une autre application**. Sous une photo, **Modifier** la fait pivoter d’un quart à la fois et la recadre avec un cadre que tu tires par ses coins : elle est gardée comme nouvelle photo, et l’originale reste telle quelle. **Informations** dit si une photo ou une vidéo dit où elle a été prise. Une photo JPEG, PNG, WebP ou GIF enregistrée dehors ou ouverte avec une autre application sort sans le lieu ni l’heure de la prise ni le téléphone, sauf si **Les photos sortent avec lieu et heure** est activé dans les réglages de la Collection ; une vidéo ou une photo HEIC sort telle quelle, et Erevos prévient avant si elle nomme un lieu. L’appareil photo, la galerie et **Modifier** sont sur Android ; dans l’app de bureau et dans un navigateur, les photos AVIF s’affichent aussi.
- **Macro, histogramme et photos d’autres appareils :** là où le téléphone a une caméra arrière à part qui fait la mise au point plus près que la principale, une tulipe au début des boutons du zoom est **Macro** : cette caméra, aussi près qu’elle peut (pas avec **Nuit** ni **Portrait**) ; là où il n’en a pas, la caméra principale ou son grand-angle (sous 1×) fait d’elle-même la mise au point de près. **Plus** → **Histogramme** montre en haut la luminosité de l’image, sombre à gauche et claire à droite, pour qu’un ciel trop blanc ou des ombres trop noires se voient avant la prise. Sur Android, tant que la Collection est activée, une autre app d’appareil photo (celle du téléphone, Open Camera…) peut montrer avec Erevos ce qu’elle vient de prendre : choisis Erevos quand elle demande quelle app l’affiche. Erevos montre alors seulement cette photo ou cette vidéo, même téléphone verrouillé, et rien d’autre du téléphone ni d’Erevos. **Garder dans Erevos, chiffré** demande de déverrouiller le téléphone, lui retire l’endroit où elle a été prise et le téléphone (une photo est redessinée et garde son Ultra HDR à partir d’Android 14 ; l’image et le son d’une vidéo sont copiés tels quels), la chiffre et propose la Collection, après le mot de passe d’Erevos si Erevos est verrouillé. Une fois dedans, Android demande s’il faut supprimer l’original de la galerie ; si tu dis non, il y reste. Certains appareils photo, comme celui de Google, ne montrent leurs prises qu’avec leur propre galerie. Seules les photos JPEG et les vidéos arrivent ainsi dans Erevos : les photos RAW et HEIC restent dans la galerie de l’appareil.
- **Ultra HDR, RAW et Pro :** en **Photo**, **Plus** → **Ultra HDR** (activé sauf si vous le coupez, là où l’appareil le produit) garde dans chaque photo la vraie luminosité de ses parties claires, pour les écrans qui affichent le HDR ; tout autre écran l’affiche comme d’habitude. **RAW** (là où l’appareil le fournit) garde aussi chaque photo telle que le capteur l’a vue, un fichier DNG à côté de la photo, chiffré de la même façon, pour un logiciel de retouche. L’appareil ne le fournit que sous forme de fichier, donc le DNG et sa photo passent un instant non chiffrés par le cache d’Erevos ; Erevos retire du DNG le nom du téléphone, l’heure et le lieu. **Pro** (photos et vidéos, là où l’appareil le permet) règle à la main **Sensibilité (ISO)**, **Vitesse d’obturation** et **Mise au point** avec − et + ; toucher une valeur la remet en automatique, et ce qui est réglé s’affiche en haut tant que **Plus** est fermé. RAW et Pro ne servent jamais avec **Nuit**, **Portrait** ou **HDR**, et Pro se coupe chaque fois que l’appareil se ferme. Là où le fabricant n’offre pas de **Nuit**, Erevos a sa propre **Nuit** : chaque photo est faite de six prises l’une après l’autre, réunies en une, avec moins de bruit et les parties sombres un peu plus claires. Tenez le téléphone immobile les quelques secondes que cela prend ; ce qui a bougé entre-temps apparaît tel qu’il était dans la plus nette des six. Elle est faite sur le téléphone, en mémoire, sans flash, et rien ne sort. Là où l’appareil prend plus de 16 mégapixels, une photo **Nuit** a la moitié de sa largeur et de sa hauteur.
- **Sur une télé :** sur Android, une photo, une vidéo ou une chanson ouverte dans la Collection a **Sur une télé** en bas. **Chercher des télés** trouve les télés du même Wi-Fi qui lisent depuis le réseau (DLNA, comme la plupart des télés connectées), sans Google, et celle que tu touches le lit, avec **Pause**, **Lire** et **Arrêter**. La télé reçoit le fichier déchiffré, par le Wi-Fi, et l’écran le dit d’abord : qui utilise la télé, ou peut voir ce réseau, peut le voir. Erevos ne le donne qu’à cette télé, sous un lien que personne ne peut deviner, et donne à la télé Erevos comme titre, jamais le nom du fichier. Cela s’arrête avec **Arrêter**, quand tu le fermes, et quand Erevos se verrouille. En cours de lecture, pour une station de radio ou une chanson, et une vidéo ou une chaîne de télé en lecture ont aussi **Sur une télé**, en haut ou en bas à droite. Une station ou une chaîne, ce téléphone la récupère directement sur internet et la transmet à la télé en un seul flux simple, que les télés lisent même sans HLS ni https ; la station voit l’adresse IP du Wi-Fi, la télé ne reçoit jamais son lien, et une qui passe par Tor n’est pas donnée. Une vidéo que la télé ne lit peut-être pas (HEVC ou HDR, comme filment les téléphones, ou pas en MP4) devient d’abord un MP4 ordinaire sur le téléphone, ce qui prend un moment : l’écran dit où on en est, avec **Annuler** ; pendant qu’elle se fait (des minutes, pour une longue vidéo), la vidéo entière est non chiffrée dans le cache propre d’Erevos, qu’aucune autre app ne peut lire, et si Android ferme Erevos entre-temps elle y reste jusqu’au prochain démarrage d’Erevos ; une fois faite, la copie est chiffrée aussitôt et supprimée à l’arrêt. Verrouiller Erevos ou fermer l’écran l’annule. Tout passe directement par le Wi-Fi, pas par Tor ni par le VPN d’Erevos, et Android peut l’arrêter quand Erevos est en arrière-plan.
- **Appareil photo avant le mot de passe :** quand Erevos est verrouillé, l’icône de l’appareil photo et **Appareil photo** sur l’icône d’Erevos ouvrent l’appareil photo tout de suite, sans mot de passe. Ce qu’il prend, photos et vidéos, est chiffré dès la prise, pour l’espace ouvert en dernier, et ne s’affiche qu’après le mot de passe de cet espace, dans sa Collection ; l’appareil photo dit combien il en a pris. Rien d’autre ne s’ouvre de là, pas même ce qu’il vient de prendre : l’appareil photo verrouillé ne détient aucune clé qui ouvre quoi que ce soit, si bien que celui qui tient le téléphone peut ajouter à ce qui attend, sans rien en voir. Ce qui a été pris pour un espace ne s’affiche jamais dans un autre, et ce qui attend n’est dans aucune sauvegarde : restaurer une sauvegarde l’efface. **Ouvrir l’appareil photo sans le mot de passe**, dans les réglages de la Collection, est activé sauf si tu le désactives, et vaut pour ce téléphone, le même dans chaque espace ; désactivé, l’icône de l’appareil photo attend le mot de passe. Activé, il peut montrer qu’un espace existe : tant que quelque chose attend un espace, cela reste sur le téléphone sous forme de fichiers qu’un autre espace, une fois ouvert, laisse là, et qui voit cet autre espace et lit le téléphone avec un outil d’analyse forensique les trouve. Là où un second mot de passe doit passer inaperçu, désactive-le. Ce qui attend encore les autres espaces est supprimé quand l’espace du premier mot de passe supprime son second mot de passe ou désactive son verrou. Cela marche une fois qu’un espace avec mot de passe a été ouvert sur le téléphone. Android seulement.
- **Copies hors d’Erevos :** sur Android, les réglages de la Collection ont d’autres interrupteurs pour ce que prend l’appareil photo d’Erevos, chacun désactivé tant que tu ne l’actives pas. **Les photos et vidéos de l’appareil photo vont aussi dans la galerie** met une copie de chaque photo et vidéo dans la galerie du téléphone, dans un dossier Erevos (Android 10 et plus récent) ; une copie pas encore écrite, comme quand Erevos a été fermé entre-temps, est écrite quand l’espace ou le lieu caché s’ouvre de nouveau. **Les photos et vidéos de l’appareil photo vont aussi sur Immich** envoie chacune, telle quelle, à ton propre serveur Immich (immich.app) : donne son adresse et une clé API créée dans Immich pour Erevos seul, puis touche **Connecter**. **Les photos et vidéos importées vont aussi sur Immich** fait de même pour chaque photo et vidéo qui entre dans la Collection depuis la galerie, les fichiers du téléphone ou une autre app. Elles partent une à une tant que l’espace ou le lieu caché est ouvert, et de nouveau plus tard quand le serveur ne répond pas ; la carte dit combien attendent. Une ligne en haut de la Collection dit quand l’une n’est pas partie, et pourquoi, ou qu’elles attendent le Wi-Fi ; touche-la pour ouvrir ces réglages. Elles attendent le Wi-Fi, car une vidéo peut consommer une bonne part d’un forfait de données, sauf si tu actives **Aussi avec les données mobiles** ; **Envoyer maintenant** les envoie aussitôt. Avec son propre **Par Tor** activé, ou avec l’espace en **INVISIBLE**, tout ce qui va vers Immich passe uniquement par Tor, sauf la page de connexion dans le navigateur pour **Verrouillées** (plus bas), et un fichier de plus de 64 Mo ne part pas. **Afficher Immich dans la Collection** ajoute un onglet **Immich** avec les photos et vidéos de ce serveur, les plus récentes d’abord : elles sont chargées à l’affichage et gardées en mémoire seulement, et une vidéo se lit depuis le serveur. Au-dessus, **Tout**, **Albums** et **Dossiers** choisissent ce qui s’affiche : tes albums sur le serveur, ceux partagés avec toi compris, ou les dossiers où se trouvent ses fichiers, comme dans les **Dossiers** d’Immich lui-même ; **Retour** ressort. La clé API a besoin pour cela de **album.read** et **folder.read**, ou de toutes les autorisations. **Verrouillées**, sur Android, montre les photos et vidéos que tu as verrouillées dans Immich : connecte-toi avec l’e-mail et le mot de passe de ton compte Immich (**Se connecter avec e-mail et mot de passe**), ou avec **Se connecter dans le navigateur** sur la page d’Immich (via Authentik, ou comme ton serveur te connecte), puis saisis ton code PIN Immich. Tu te connectes une fois : la connexion est gardée pour l’espace, chiffrée avec sa clé, et ensuite seul le code PIN est demandé. L’e-mail, le mot de passe et le code PIN vont seulement à ton serveur, par Tor là où tout ce qui concerne Immich passe par Tor ; le navigateur ne passe jamais par Tor, alors là Erevos demande d’abord. Pour le navigateur, ton service de connexion doit autoriser l’adresse app.erevos:/immich-callback (app.erevos.plus:/immich-callback dans Erevos+). Le code PIN n’est pas gardé ; quitter **Verrouillées**, ou le verrouillage de l’espace, les verrouille de nouveau aussitôt, et Immich le fait aussi après 15 minutes. **Se déconnecter d’Immich** met fin à la connexion, ici et sur le serveur, comme le bouton panique ; elle figure parmi les appareils des paramètres du compte Immich, où tu peux aussi la retirer. Pas dans la Collection d’un lieu caché. Ce que l’appareil photo a pris avant le mot de passe part dès qu’il entre dans la Collection. Ces copies ne sont pas chiffrées : dans la galerie, toute application qui peut voir tes photos les voit, et de même partout où la galerie les copie, comme Google Photos ; sur Immich, le serveur et qui le gère les voient. Dans la Collection, elles restent chiffrées, et supprimer l’une laisse l’autre. Dans un lieu caché, des copies hors d’Erevos peuvent montrer qu’il existe.
- **Dans l’application de bureau :** sous Linux, macOS et Windows la Collection marche aussi, ses fichiers chiffrés dans le dossier propre d’Erevos sur l’ordinateur. **+** apporte un fichier de l’ordinateur, chiffré morceau par morceau ; il n’y a pas d’appareil photo. Photos, textes, PDF (dans la visionneuse PDF intégrée), musique et vidéos s’ouvrent seulement dans la mémoire d’Erevos, jamais en copie non chiffrée sur le disque, jusqu’à 1 Go chacun, et musique et vidéos de toute taille, lues morceau par morceau depuis leurs morceaux chiffrés pendant la lecture ; le fichier se ferme, et la musique ou une vidéo s’arrête, quand l’espace se verrouille ou avec le bouton de panique. **Enregistrer sur l’ordinateur** demande d’abord, comme sur le téléphone ; **Ouvrir avec une autre application** n’y est pas.
- **Dans un navigateur et sur Sailfish OS :** l’app web, sur l’écran d’accueil d’un iPhone aussi, et {=Erevos} sur Sailfish OS ont aussi la Collection. **+** apporte un fichier avec le sélecteur du navigateur, lu et chiffré morceau par morceau, si bien qu’un gros fichier n’est jamais tenu en entier ; ses morceaux sont gardés dans le stockage du navigateur, ou sur Sailfish OS dans le dossier propre d’Erevos. Un navigateur ne donne à un site qu’une place limitée : quand elle manque, rien du fichier n’est gardé, et Erevos le dit. Photos, textes, musique et vidéos s’ouvrent seulement en mémoire, jusqu’à 256 Mo chacun, et se ferment quand l’espace se verrouille ; un PDF n’y est pas affiché : enregistre-le pour le lire avec une autre application. **Enregistrer sur cet appareil** (sur Sailfish OS **Enregistrer sur le téléphone**) demande d’abord ; dans un navigateur il prend jusqu’à 256 Mo, tandis que Sailfish OS écrit dans Téléchargements un fichier de toute taille morceau par morceau. Dans un navigateur, le serveur WebDAV doit laisser entrer l’app web, comme pour les sauvegardes ; Sailfish OS n’a pas de copie sur WebDAV.
- **Formats :** sur Android, MP3, AAC et M4A, FLAC, Ogg et Opus, WAV, AMR, MP4, MKV, WebM et 3GP se lisent, même un fichier arrivé sans type, reconnu à la fin de son nom, comme arrivent souvent les fichiers d’autres applis. Dans l’appli de bureau et dans un navigateur, ce que le navigateur en lit : ni 3GP ni AMR.
- **L’écran de lecture :** touchez la barre de la musique en cours en bas de la Collection, ou **En cours de lecture** sous un fichier de musique, pour sa pochette, son titre, son artiste et son album tels que le fichier les donne (sinon son nom), une barre à toucher ou faire glisser vers un autre point, précédent, lecture ou pause et suivant, **Aléatoire**, **Répéter** (la liste, ou le seul fichier) et la vitesse, de 0.5× à 2×, et la liste, celui en cours marqué : touchez-en un autre pour le lire. Une vidéo, ou une musique de 10 minutes ou plus, reprend là où vous l’avez laissée : le point est gardé dans le catalogue de la Collection, chiffré avec lui, nulle part ailleurs sur le téléphone, et pour cet appareil seulement. La notification et l’écran de verrouillage montrent le titre, l’artiste et la pochette seulement avec **Afficher le titre dans la notification** activé ; sinon seulement **Lecture en cours**.
- **Sous-titres :** un fichier .srt ou .vtt dans le même dossier qu’une vidéo, à son nom (film.mkv et film.srt, ou film.en.srt), s’affiche comme ses sous-titres, lu depuis ses morceaux chiffrés comme la vidéo ; **Sous-titres activés** en haut les masque, puis les réaffiche.
- **Playlists :** en haut de **Musique**, **Nouvelle playlist** en crée une ; les chansons y entrent depuis leur menu (**Ajouter à une playlist**) ou choisies ensemble (maintenez-en une appuyée, puis **Playlist**). Ouvrez-la pour la lire dans l’ordre ou en aléatoire, monter ou descendre une chanson, ou la retirer : elle reste dans la Collection. Les playlists sont gardées chiffrées avec la Collection, jamais en clair.
- **Radio :** l’onglet **Radio** contient des stations de radio par internet, chacune par son lien ; **+** y en ajoute une. Liens https uniquement : Erevos n’ouvre pas de http en clair, donc une station qui n’a qu’un lien http ne peut pas être ajoutée. Un lien de playlist (.m3u, .pls) est lu une fois, à l’ajout, pour le lien du flux lui-même ; un flux HLS (.m3u8) se lit sur le téléphone. Une station se lit comme la musique, avec la même notification, le même **Arrêter la lecture quand l’espace se verrouille** et le bouton de panique ; le titre qu’elle envoie s’affiche sur l’écran de lecture, et dans la notification seulement quand **Afficher le titre dans la notification** est activé. Sauf si **Lire par Tor** est activé, plus bas, la station, et qui gère son serveur, voit l’adresse IP de votre appareil pendant la lecture, comme tout site, et Erevos le dit avant que la première soit lue. Erevos n’envoie rien d’autre à une station, et seulement « Erevos » comme nom. Les stations sont gardées chiffrées avec la Collection.
- **Trouver une station :** **Ajouter une station** cherche aussi dans Radio Browser (radio-browser.info), un annuaire libre de stations auquel chacun peut ajouter : il ne reçoit que les mots que vous tapez, quand vous appuyez sur **Rechercher**, et voit l’adresse IP de votre appareil, comme la station. Seules les stations pour lesquelles il a un lien https sont affichées ; une touche en ajoute une. Avec **Par Tor** activé sous **Listes radio et TV**, plus bas, la recherche passe par Tor et Radio Browser ne voit pas ton adresse IP.
- **Une liste toute prête d’un pays :** **Ajouter une station** ajoute aussi, avec **Ajouter les stations de ce pays**, les stations les plus écoutées de Radio Browser dans le pays choisi, jusqu’à 100, chacune avec un lien https. Radio Browser est interrogé une fois, quand tu appuies, et voit l’adresse IP de ton appareil, sauf si **Par Tor** est activé dans **Listes radio et TV**.
- **Une playlist de plusieurs stations :** un lien de playlist (.m3u, .pls) qui nomme plusieurs stations les ajoute toutes, et **Importer un fichier de playlist** ajoute les stations d’un fichier .m3u ou .pls de ton appareil, lu là et envoyé nulle part. Seules les stations avec un lien https sont ajoutées (500 au plus d’une liste), et Erevos dit combien ont été laissées de côté.
- **Quand un flux coupe :** si le serveur d’une station, ou un proxy sur le chemin, termine le flux, ou que le réseau disparaît un instant, Erevos redemande la station tout seul après 1, 2, 4… secondes (30 au plus), tant que tu veux l’écouter, sur Android, sur un ordinateur et dans un navigateur. Après 12 essais de suite, il s’arrête et le dit.
- **TV :** l’onglet **TV** garde des chaînes de télé, chacune par son lien https, dans les groupes que leur donne leur liste, avec une rangée pour afficher un groupe et une recherche par nom. Un appui lit une chaîne en plein écran, comme une vidéo (sur Android, l’écran reste allumé pendant la lecture), avec le même **Arrêter la lecture quand l’espace se verrouille** et le bouton panique ; il n’y a pas de guide des programmes. Elle se lit sur Android, dans l’application de bureau et dans un navigateur ; là, un flux HLS se lit avec hls.js, et seulement si son serveur laisse l’application web le lire.
- **Ajouter des chaînes :** **+** dans **TV** ajoute une liste par son lien (.m3u), lue une fois à l’ajout, un fichier de liste de votre appareil (**Importer un fichier de liste (.m3u)**), lu là et envoyé nulle part, ou une chaîne par son lien. Seules les chaînes avec un lien https sont ajoutées, chaque lien une fois, jusqu’à 15 000 dans chaque Collection, et Erevos dit combien ont été laissées de côté. Appuyez longuement sur une chaîne pour la renommer, la supprimer ou supprimer tout son groupe, ou l’envoyer avec **Envoyer à une discussion**, plus bas ; le menu d’une station de radio a aussi **Envoyer à une discussion**.
- **Une station ou une chaîne dans une discussion :** **Envoyer à une discussion** l’envoie sous forme de carte, à un contact ou à un groupe, dès que la discussion s’ouvre. Un appui sur la carte lance la lecture : la station continue dans la discussion, avec **Pause** et **Arrêter** sur la carte, et la chaîne remplit l’écran. Rien ne se lance tout seul, et rien n’est demandé à son serveur avant l’appui. Ce serveur a été choisi par la personne qui l’a envoyé, et il voit l’adresse IP de votre appareil pendant la lecture ; avec **ANONYMOUS** ou **INVISIBLE**, Erevos le dit donc une fois pour chaque discussion. Avec **Lire par Tor** activé, plus bas, ou dans une discussion qui passe seulement par Tor, la lecture passe seulement par Tor. Ce qui vient des discussions cachées s’arrête dès qu’elles se ferment. Erevos Lite, un Erevos d’avant, un SMS et les discussions d’autres réseaux reçoivent son nom et son lien en texte.
- **iptv-org :** **Ajouter des chaînes** propose iptv-org (github.com/iptv-org/iptv), une liste publique de chaînes gratuites : **iptv-org par pays**, la région de votre appareil d’abord, ou **iptv-org : toutes les chaînes**, plus de 10 000. Son serveur voit l’adresse IP de votre appareil quand la liste est récupérée, et chaque chaîne pendant sa lecture, sauf si **Lire par Tor** est activé. Avec **Par Tor** activé sous **Listes radio et TV**, plus bas, la liste est récupérée par Tor, donc son serveur ne voit pas ton adresse IP ; chaque chaîne la voit toujours pendant sa lecture, sauf si **Lire par Tor** est activé aussi.
- **Ce que voit une chaîne :** sauf si **Lire par Tor** est activé, plus bas, la chaîne, et qui fait tourner son serveur, voit l’adresse IP de votre appareil pendant la lecture, comme tout site, et Erevos le dit avant que la première soit lue. Les logos ne s’affichent qu’avec **Afficher les logos des chaînes** activé dans les réglages de la Collection, car le serveur de chaque logo voit aussi votre adresse IP ; sinon, une icône de télé. Les chaînes sont gardées chiffrées avec la Collection.
- **Listes radio et TV par Tor :** dans les réglages de la Collection, la carte **Listes radio et TV** a **Par Tor**, désactivé tant que tu ne l’actives pas. Activé, Erevos demande uniquement par Tor, quel que soit le réglage Tor de l’espace, la recherche dans Radio Browser, une playlist ou une liste TV récupérée par son lien, la liste d’iptv-org et les logos des chaînes, donc leurs serveurs ne voient pas l’adresse IP de ton appareil. C’est plus lent, et cela attend pendant le démarrage de Tor. La lecture des stations et des chaînes elles-mêmes a son propre interrupteur, juste après.
- **Lire par Tor :** sur Android, les réglages de la Collection ont aussi **Lire par Tor**, désactivé tant que vous ne l’activez pas. Activé, les stations et les chaînes sont lues uniquement par Tor, donc ni elles ni qui gère leurs serveurs ne voient l’adresse IP de votre appareil ; si Tor ne démarre pas, rien n’est lu en direct à la place. C’est plus lent, cela attend pendant le démarrage de Tor, et une chaîne de télé peut tarder à démarrer ou se figer un instant. Tant que l’espace envoie tout par Tor, elles sont lues par Tor même s’il est désactivé. Désactivé, elles sont lues en direct : avant que la première soit lue, Erevos dit que son serveur voit votre adresse IP, avec un bouton **Lire par Tor** qui l’active et lit par Tor, et **Continuer**, qui lit en direct. Seul Android les lit par Tor : ailleurs, s’il est activé, elles ne sont pas lues, et Erevos dit pourquoi ; sur un ordinateur non plus tant que l’espace envoie tout par Tor.

**Pourquoi :** certaines photos et certains fichiers, un passeport, un contrat, une image, ne doivent ni rester dans la galerie pour que n’importe quelle app les lise, ni voyager dans une discussion. La Collection les garde avec le même chiffrement que les discussions, à part d’elles. Dès qu’un fichier est enregistré sur le téléphone ou ouvert avec une autre app, il est hors d’Erevos, non chiffré.

## Sauvegardes {#backup}

Une sauvegarde contient tout ce qu’Erevos garde sur ce téléphone : chaque espace, avec ses contacts, les clés de ses
conversations, ses messages, photos, fichiers, messages vocaux, discussions importées et discussions masquées, {+ses
comptes Matrix, XMPP et Nostr, }sa Discussion avec moi-même, le verrou et le mot de passe de panique, et les réglages qui
te suivent sur un autre téléphone. À l’intérieur, chaque espace reste scellé avec son propre mot de passe, et la
sauvegarde est scellée de nouveau avec un mot de passe à elle. Ses photos, fichiers et messages vocaux vont dans des
fichiers à part, à côté d’elle, de 4 Mo au plus chacun, dont le nom commence comme le sien ; une sauvegarde
automatique utilise aussi les fichiers de celles d’avant : garde tout le dossier ensemble. C’est
sous **Réglages** → **Données et appareils** → **Sauvegardes**.

**Pourquoi :** un téléphone se perd, se casse ou se remplace, et aucun serveur ne garde quoi que ce soit d’Erevos pour
le ramener : sans sauvegarde, les discussions, les photos et les clés qu’il contient partent avec lui. Une sauvegarde
est chiffrée avec un mot de passe à elle avant de quitter Erevos, si bien que l’endroit qui la garde n’en lit rien.

**Un rappel au bout de deux semaines :** sans sauvegarde depuis 14 jours, à la main ou automatique, l’écran d’accueil
dit **Créer une sauvegarde**, avec combien de jours ; un geste ouvre Sauvegardes, **Pas maintenant** le redit dans trois
jours. Pas sur un appareil lié.

**Une restauration interrompue :** si Erevos se ferme pendant qu’il restaure une sauvegarde (tué, ou le téléphone
éteint), le téléphone peut être en partie sauvegarde, en partie d’avant. Au démarrage suivant, l’écran d’accueil dit
**La restauration n’est pas allée au bout** : restaure à nouveau la même sauvegarde (un geste ouvre Sauvegardes).
**Pas maintenant** le redit au démarrage suivant. Une sauvegarde faite à la main l’arrête aussi.

1. **Créer une sauvegarde :** sous **Créer une sauvegarde**, appuie sur **Dans un dossier**, choisis un dossier (sur
   le téléphone, une carte mémoire, ou une app cloud qui y montre ses dossiers ; sur un ordinateur, n’importe quel
   dossier), tape deux fois un mot de passe pour la sauvegarde (au moins 12 caractères, ou quatre mots) et appuie sur
   **Enregistrer**. Dans un navigateur, le bouton est **Créer une sauvegarde**, et la sauvegarde et ses fichiers vont
   au menu de partage ou dans les téléchargements : le premier tout de suite, chacun des suivants après un appui sur
   **Enregistrer**. Pendant qu’elle se fait, sa carte dit ce qu’elle fait et où elle en est. Ensuite, elle dit sa
   taille en tout, avec les fichiers à côté, quand elle a commencé et quand elle a fini (l’heure dans son nom est
   celle de son début), et ce qui n’y est pas : Erevos lui-même et ce qu’il ne garde qu’un moment{~, ni les fichiers
   de la Collection qui sont entiers sur son serveur WebDAV, qu’une restauration va chercher là-bas, ni une Collection
   que tu gardes hors des sauvegardes}. Sur Android et dans l’app de bureau, Erevos la relit ensuite depuis le
   dossier, comme après chaque sauvegarde automatique (voir **Vérifier les sauvegardes** plus bas), et dit ce qu’il a
   trouvé. Une fois finie, une notification le dit.
   Pendant ce temps, sur Android, une notification silencieuse montre aussi où elle en est, avec une barre, comme pour toute sauvegarde qui dure plus de quelques secondes, automatique ou envoyée à un serveur ; elle part quand la sauvegarde se termine. À côté du pourcentage, dans Sauvegardes et dans la notification, elle dit à peu près combien de temps l’étape en cours prend encore. Une sauvegarde automatique, ou demandée avec **Sauvegarder et vérifier maintenant**, montre aussi sa barre dans Sauvegardes, même si tu quittes l’écran et y reviens.
2. **Sauvegardes automatiques :** choisis **Toutes les 6 heures**, **Chaque jour** ou **Chaque semaine**, puis un
   dossier et un mot de passe. Erevos en crée une tant qu’il est ouvert, dès que la dernière est plus ancienne que
   cela : quand un espace s’ouvre, toutes les 15 minutes, et quand il passe en arrière-plan, avant de se verrouiller ;
   jamais sans espace ouvert. Chacune n’écrit que les photos, fichiers et messages vocaux qui sont nouveaux depuis la
   précédente, et nomme de nouveau les fichiers de celles d’avant pour le reste, si bien qu’une toutes les 6 heures
   coûte peu. Le dossier garde les 3 plus récentes, avec tous les fichiers dont elles ont besoin, et supprime les
   fichiers dont aucune n’a besoin. Une qui a échoué est retentée quand un espace s’ouvre, ou une heure plus tard. En
   dessous se trouvent **Sauvegarder maintenant**, **Changer de dossier** et **Changer le mot de passe** ;
   **Désactivé** les arrête, et celles déjà faites restent dans le dossier. Elles peuvent aussi aller seulement vers un
   serveur, sans dossier ici : **WebDAV**, au premier démarrage, les règle ainsi, chaque jour, et leur carte indique
   alors **Seulement vers** et le nom du serveur, avec **Choisir un dossier** pour une copie de plus à portée de main.
   **Ne plus envoyer**, pour ce serveur, les arrête aussi.
3. **Aussi vers un serveur :** une sauvegarde peut aussi aller dans un dossier sur un serveur de ton choix qui parle
   WebDAV, comme ton propre Nextcloud. **Ajouter un serveur** sous **Aussi vers un serveur**, ou **Vers un serveur
   (WebDAV)** sous **Créer une sauvegarde**, demande l’adresse du dossier, un nom d’utilisateur et, mieux, un mot de
   passe d’application rien que pour Erevos : appuie sur **Connecter**, et la première sauvegarde y va. Avec les
   sauvegardes automatiques activées, sur Android et dans l’app de bureau, chacune y va aussi : le serveur garde les 3
   plus récentes, avec tous les fichiers dont elles ont besoin, et chacune n’envoie que ce qui est nouveau. Avant de
   reprendre une photo ou un fichier qu’une sauvegarde précédente a déjà envoyé, chacune le relit depuis le serveur
   pour s’assurer qu’il est toujours tel qu’il a été envoyé, et les télécharge donc aussi : avec beaucoup de photos,
   cela fait beaucoup de données, aussi en données mobiles ou par Tor. Sans elles, et dans l’app web, qui ne fait pas
   de sauvegardes d’elle-même, une sauvegarde y va quand tu l’envoies, avec un mot de passe que tu tapes à chaque fois
   : **Envoyer une sauvegarde maintenant**, sous **Aussi vers un serveur**. Sous **Créer une sauvegarde**, le bouton
   dit alors **Vers** et le nom du serveur, et en envoie une tout de suite ; avec les sauvegardes automatiques
   activées, il envoie l’une d’elles, avec leur mot de passe, et aucune dans le dossier. Erevos la vérifie ensuite sur
   le serveur (voir **Vérifier les sauvegardes** plus bas) et dit sa taille en tout et quand elle a commencé et fini.
   Une sauvegarde envoyée avec son propre mot de passe part en entier à chaque fois, avec chaque photo et fichier, et
   le serveur garde en entier les 3 plus récentes : Erevos le dit en demandant le mot de passe, et sur Android à peu
   près combien cela fait. Désactiver les sauvegardes automatiques garde le serveur, pour les sauvegardes que tu
   envoies ; **Ne plus envoyer** l’oublie, et celles qui y sont restent. Chaque serveur a un interrupteur **Par Tor**,
   dans sa carte et dans le formulaire qui en ajoute un, désactivé tant que tu ne l’actives pas (voir **Sur un
   serveur** plus bas). Sur Android, le formulaire a aussi **SSH (SFTP)**, pour tout serveur où tu te connectes en SSH,
   sans rien installer de plus là-bas : saisis **Serveur**, **Port** s’il n’est pas 22, **Nom d’utilisateur** et
   **Dossier**, qui doit déjà exister, et un **Mot de passe**, ou laisse-le vide et ajoute la ligne sous **La clé de ce
   téléphone** au \`.ssh/authorized_keys\` de cet utilisateur sur le serveur. Avant de se connecter la première fois,
   Erevos montre l’empreinte de la clé du serveur et demande **Est-ce bien ton serveur ?** ; il garde cette clé et
   n’envoie jamais rien, ni mot de passe ni sauvegarde, à un serveur qui en montre une autre. Il y va ce qui va par
   WebDAV : des sauvegardes chiffrées sur le téléphone, sous des noms aléatoires. Pour comparer l’empreinte, lance sur
   le serveur \`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub\` ; la clé que voit Erevos peut aussi être la clé
   ecdsa ou rsa, dans les fichiers d’à côté. Si tu te connectes avec la seule clé du téléphone, retiens qu’un nouveau
   téléphone a une nouvelle clé : les morceaux de sauvegarde donnés à des amis rendent le serveur et son empreinte,
   mais rien qui se connecte, donc Erevos montre alors la ligne du nouveau téléphone, à ajouter d’abord sur le serveur.
4. **Aussi vers Google Drive :** sur Android, les sauvegardes automatiques peuvent aussi aller vers ton Google Drive,
   dans un dossier nommé {=Erevos} qu’Erevos y crée, ou seulement là. **Se connecter avec Google**, sous **Aussi vers
   Google Drive**, dit d’abord ce que Google sait alors, comme le **Google Drive** du premier démarrage : les
   sauvegardes partent chiffrées et Google ne peut pas les lire, mais il sait qui tu es, voit quand l’une arrive et
   quelle taille elle a, et peut le transmettre si on le lui demande ; en INVISIBLE, il dit aussi que la connexion se
   fait dans ton navigateur, hors d’Erevos, pas par Tor. La page de Google te demande ensuite, dans le navigateur,
   d’autoriser Erevos à garder des fichiers dans ton Google Drive : Erevos n’accède qu’aux fichiers qu’il y a créés, à
   rien d’autre dans ton Google Drive. Chaque sauvegarde automatique y va alors aussi, envoyée et vérifiée comme sur un
   serveur, et le dossier garde les 3 plus récentes. Sans dossier sur le téléphone ni serveur, leur carte dit
   **Seulement vers Google Drive**. **Ne plus envoyer** retire l’accès d’Erevos chez Google, et les sauvegardes qui y
   sont restent. Les requêtes vers Google passent comme le dit le choix Tor de l’espace, comme les sauvegardes vers un
   serveur. Google Drive n’est pas dans l’Erevos de F-Droid : installé par-dessus un Erevos qui y envoyait des
   sauvegardes, il n’en envoie aucune, le dit sous **Aussi vers Google Drive**, et son **Ne plus envoyer** reprend
   toujours chez Google l’accès d’Erevos.
5. **Restaurer :** appuie sur **Restaurer une sauvegarde**, choisis le fichier et tape son mot de passe. Erevos
   demande encore une fois, trouve les fichiers de la sauvegarde à côté d’elle, ou te demande de les choisir, ou leur
   dossier (pour une sauvegarde automatique, choisis tous les fichiers du dossier, car certains de ses fichiers
   peuvent commencer par le nom d’une sauvegarde plus ancienne), puis met la sauvegarde à la place de tout ce qui est sur le téléphone, et s’ouvre tel qu’il était quand la
   sauvegarde a été faite, avec les mots de passe utilisés alors. Si l’un de ses fichiers manque, est abîmé ou appartient à une autre sauvegarde, Erevos dit lequel, et rien n’est changé, sauf si tu choisis de restaurer le reste sans lui : alors les photos, les fichiers et les messages vocaux du téléphone restent tels quels, et ceux qu’il contient ne reviennent pas. **Restaurer depuis un serveur** regarde dans le dossier où
   vont les sauvegardes automatiques, ou dans un dossier que tu donnes avec son nom d’utilisateur et son mot de passe,
   et montre les sauvegardes qui s’y trouvent, les plus récentes d’abord : choisis-en une, tape son mot de passe, et
   elle est restaurée de la même façon, avec ses fichiers venus de là-bas. **Restaurer depuis Google Drive** fait de
   même avec les sauvegardes de son dossier {=Erevos}, après une connexion avec Google quand les sauvegardes automatiques
   n’y vont pas.
   Pendant la restauration, une barre sous **Restaurer une sauvegarde** montre où elle en est, et sur Android une notification silencieuse avec une barre aussi, comme quand une sauvegarde se fait ; les deux partent quand Erevos se rouvre tel que la sauvegarde l’a.

- **Garde le mot de passe de la sauvegarde :** rien n’ouvre une sauvegarde sans lui, et personne ne peut le récupérer.
  Sans verrou par mot de passe, le mot de passe de la sauvegarde est tout ce qui la protège. Celui qui a le fichier peut
  y essayer des mots de passe aussi vite que va son ordinateur, sans téléphone pour le ralentir, donc un mot de passe
  court ne tient pas : Erevos n’en accepte aucun de moins de 12 caractères.
- **Les sauvegardes automatiques gardent leur mot de passe sur le téléphone,** pour ne pas demander de mot de passe à
  chaque fois. Celui qui ouvre leur dossier a quand même besoin des mots de passe des espaces pour lire les discussions.
- **Ce qui prend de la place :** sur Android, **Mesurer** sous **Ce qui prend de la place** montre la place qu’Erevos prend sur le téléphone, par type : {~la Collection avec |}les photos et fichiers des discussions, les messages vocaux, l’historique des discussions, Tor et les restes d’écritures inachevées. Chaque sauvegarde automatique contient tout cela, on voit ainsi pourquoi elle est grosse. Seuls les noms et tailles des fichiers sont regardés, sur le téléphone, et rien n’est envoyé.
- **Restes :** les photos et fichiers qu’aucune discussion{~, Collection|} ou importation ne nomme plus, comme ceux d’une importation interrompue, restent sur le téléphone et dans chaque sauvegarde. Sous **Restes**, tape un à un, ou plusieurs ensemble séparés par des virgules ou des espaces, le PIN de chacune de tes discussions cachées et le mot de passe de tout autre espace, puis touche **Chercher les restes** : Erevos lit quels fichiers chacun d’eux et cet espace nomment, et montre combien aucun ne nomme. **Les supprimer** les supprime, après une confirmation de plus. Un lieu que tu n’as pas ouvert là perd ses photos et fichiers : ouvre-les tous d’abord. Un fichier écrit le dernier jour n’est jamais pris{~, pas plus que ce que l’appareil photo a pris quand Erevos était verrouillé, tant que cela attend son espace}, et les sauvegardes déjà faites gardent tout. Avant de compter quoi que ce soit, il demande si vous avez saisi chaque PIN et mot de passe : il ne peut pas savoir si vous avez des discussions masquées ou un autre espace, donc il le demande à chaque fois, et ne compte rien avant que vous le disiez.
- **La dernière sauvegarde confirmée :** là où des sauvegardes automatiques peuvent se faire, la carte tout en haut de **Sauvegardes** dit quand la plus récente dont on sait qu’elle est là a été faite et où, ce que contient une sauvegarde, si elle est plus ancienne qu’elle ne devrait, et pourquoi la dernière a échoué, si c’est le cas. **Test de restauration** demande le mot de passe des sauvegardes automatiques, comme le ferait une restauration, vérifie que c’est le bon, puis relit la sauvegarde la plus récente à chaque endroit et l’ouvre, comme **Vérifier maintenant**. Rien de ce qu’Erevos garde ne change : tu sais ainsi que tu connais encore le mot de passe et que la sauvegarde s’ouvre, avant le jour où tu en auras besoin. La carte dit aussi si cette sauvegarde a été relue depuis sa création : une qui est là n’est pas encore une dont on sait qu’elle s’ouvre. **Sauvegarder et vérifier maintenant** en fait une et la relit ; ce que le dernier **Test de restauration** a trouvé reste affiché. Les autres lieux des sauvegardes et la place prise sont sous **Plus de choix**.
- **Un serveur qui ne dit rien :** Erevos attend environ trois minutes un signe de vie, plus longtemps pour un fichier en route et par Tor, puis le laisse, le dit dans la carte et réessaie plus tard. Une restauration n’attend pas une sauvegarde automatique en route vers un serveur : elle s’arrête là, et se refait une autre fois.
- **Vérifier les sauvegardes :** après chaque sauvegarde dans un dossier, automatique ou faite à la main, sur Android et dans l’app de bureau, Erevos la relit depuis le dossier : elle s’ouvre avec son mot de passe, chaque partie qu’elle nomme est là, à sa taille, et deux parties prises au hasard sont lues en entier. Dans le dossier d’une app cloud, cette app est peut-être encore en train d’envoyer la sauvegarde à son serveur pendant qu’Erevos la lit : une vérification qui ne la trouve pas entière regarde alors encore quelques fois pendant environ quatre minutes. Après une sauvegarde faite à la main, **Vérifier à nouveau** sous ce que sa vérification a trouvé regarde encore une fois, tant que son espace reste ouvert. D’un serveur, il ne regarde alors que la liste : la sauvegarde et chaque partie qu’elle nomme sont là, chacune à la taille avec laquelle elle a été envoyée, donc rien n’est téléchargé. **Vérifier maintenant** télécharge en plus la dernière sauvegarde du serveur et dix de ses parties. Une partie manquante ou endommagée s’affiche en rouge : fais une sauvegarde maintenant, puis vérifie à nouveau. **Vérification complète du dossier** lit en entier chaque partie qui s’y trouve et la compare avec le SHA-256 que la sauvegarde a noté pour elle : quelques minutes pour beaucoup de Go, et rien ne quitte le téléphone. Quand un fichier d’Erevos sur le téléphone est là et ne peut pas être lu, l’écran d’accueil dit **Une partie de ce qu’Erevos conserve est illisible** : rien n’est enregistré par-dessus et aucune sauvegarde automatique ne se fait tant que tu n’as pas restauré une sauvegarde ou appuyé sur **Repartir de zéro**, qui met le fichier abîmé de côté et ne supprime rien. Une page de messages abîmée n’est signalée que dans l’espace, ou les discussions masquées, auquel elle appartient.
- **Sur un serveur :** la sauvegarde envoyée là-bas est scellée avec son mot de passe comme les autres, et ce mot de
  passe ne quitte jamais le téléphone, donc le serveur ne peut pas l’ouvrir. Son nom est aléatoire et le fichier
  ressemble à des octets aléatoires, d’une taille parmi quelques-unes, donc ni l’un ni l’autre ne dit qu’il est
  d’Erevos ni combien il contient exactement. Ses photos, fichiers et messages vocaux partent en envois à part, tous
  de la même taille, chacun aussi sous un nom aléatoire et scellé avec le mot de passe de la sauvegarde, lié à cette
  sauvegarde et à sa place en elle, si bien qu’aucun ne peut être échangé, retiré ou pris d’une autre sauvegarde sans
  que cela se voie ; le serveur garde chacun tant qu’une des sauvegardes qu’il garde en a besoin, puis le supprime. Leurs noms sont aussi longs que celui de la sauvegarde, mais leur taille les distingue d’elle : le serveur peut donc les compter, et savoir ainsi à peu près ce que la sauvegarde contient. Ce qu’une sauvegarde coupée en route a laissé là-bas est supprimé avant que la suivante parte, si bien qu’un serveur qui n’avait plus de place en a de nouveau. Un fichier que le serveur garde verrouillé, comme Nextcloud peut le faire jusqu’à une heure après avoir coupé un envoi plus long qu’il ne le permet, part aussitôt sous un autre nom ; seul un dossier qui garde tous les noms verrouillés arrête la sauvegarde, et Erevos le dit. Le serveur voit quand même ton
  compte, quand une arrive et à peu près sa taille. Sur Android, les sauvegardes y vont comme le dit le choix de l’espace sous **Réglages** → **Serveur et
  réseaux** → **Tor**{+, comme Matrix} : avec **Tout** seulement par Tor, donc le serveur ne voit pas l’adresse du
  téléphone ; avec **Messages** par Tor dès que Tor est prêt, et en direct tant que Tor démarre ou quand il échoue ;
  avec **Rien** en direct, et le serveur voit l’adresse du téléphone. Une sauvegarde attend d’abord jusqu’à deux
  minutes que Tor démarre, et **Aussi vers un serveur** dit par où elle passe en ce moment. Dans l’app de bureau,
  c’est l’app elle-même qui les envoie, pas sa page, car une page ne peut pas joindre un tel serveur ; dans l’app web,
  c’est le navigateur, qui ne joint qu’un serveur réglé pour laisser entrer l’app web (CORS), ce que Nextcloud n’est
  pas de base. Aucune des deux n’a Tor pour cela : tant qu’un espace envoie **Tout** par Tor, aucune ne part de là.
  Dans l’app web, le mot de passe du serveur est gardé dans le navigateur, scellé avec une clé que le navigateur ne
  donne pas. **Restaurer depuis un serveur** télécharge celle que tu choisis de la même façon, par Tor comme le dit
  l’espace, et n’écrit rien là-bas ; un mot de passe tapé pour cela ne sert qu’à cette restauration et n’est pas
  gardé. Par Tor, aucun fichier d’une sauvegarde de plus de 64 Mo ne vient, et en direct aucun de plus de
  100 Mo, le maximum qu’Erevos accepte pour un téléchargement : télécharge alors la sauvegarde et ses fichiers depuis
  le serveur et appuie sur **Restaurer une sauvegarde**. Un Erevos d’avant cette version n’ouvre pas une telle
  sauvegarde. Google Drive n’est pas l’un de ces serveurs : il a sa propre place, **Aussi vers Google Drive** plus haut,
  car Google lie les sauvegardes à ton compte.
  L’interrupteur **Par Tor** de chaque serveur, désactivé tant que tu ne l’actives pas, passe avant le choix de
  l’espace pour ce serveur : activé, ses sauvegardes passent uniquement par Tor, quel que soit le réglage Tor de
  l’espace, et attendent le démarrage de Tor, donc le serveur ne voit pas l’adresse du téléphone. **Restaurer depuis
  un serveur** et le formulaire qui ajoute un serveur ont le même interrupteur, et la connexion avec Nextcloud suit
  l’interrupteur du serveur pour lequel elle se fait : la page du navigateur elle-même passe comme d’habitude. L’appli
  de bureau et l’appli web n’ont pas Tor : un serveur dont l’interrupteur est activé ne reçoit rien de là. Les
  morceaux de sauvegarde que tu donnes à des amis ([Morceaux de sauvegarde chez des amis](#backup-pieces)) ne portent
  pas l’interrupteur.
- **Ce que contient une sauvegarde :** une fois que son mot de passe ouvre une sauvegarde, et avant **Tout remplacer**,
  Erevos dit ce qu’il y a dedans : quand elle a été faite, sa taille avec ses photos, fichiers et messages vocaux{~, et
  combien de SMS et d’appels du téléphone elle contient|}. Une sauvegarde faite sur ce téléphone le dit, sauf si Erevos
  y a été réinstallé depuis, comme après un formatage du téléphone. Il dit aussi que ce qui a été écrit après n’y est
  pas, pour qu’une sauvegarde plus ancienne que tes discussions ne soit pas remise à ton insu. Rien n’est dit des
  espaces qu’elle contient : chacun reste chiffré avec son propre mot de passe, et rien ne dit combien il y en a. Une
  sauvegarde garde, chiffré avec le reste, le moment où elle a été faite ; une d’avant cette version ne le dit que si le
  nom de son fichier le dit (erevos-backup-2026-11-30-0501…), et un Erevos plus ancien n’en tient pas compte.
  Avant **Tout remplacer**, il dit aussi, en trois courtes listes, ce qui revient, ce qui recommence ou se reconnecte
  et ce qui ne revient pas, selon chaque partie d’Erevos et ce que contient cette sauvegarde.
- **Les discussions qui ont continué après la sauvegarde :** restaurer remet les clés de chaque conversation telles
  qu’elles étaient alors. Les messages arrivés après la sauvegarde et déjà lus n’y sont pas. Une conversation qui a
  continué après la sauvegarde n’ouvrirait plus les nouveaux messages, si bien que chaque discussion restaurée, celle de
  l’espace et celle de chaque lieu caché à son ouverture, ouvre d’elle-même et sans bruit une nouvelle conversation avec
  chaque contact, à partir des clés les plus récentes qu’il lui a données, et son {=Erevos} continue dedans. Tes messages
  qui n’ont encore qu’une marque (✓) repartent tout seuls : les deux téléphones renvoient, une fois, leurs propres
  messages des deux dernières semaines qui n’ont encore qu’un ✓, et l’autre téléphone montre chacun une seule fois, même
  s’il l’avait déjà. Ne repartent pas : les messages programmés pour plus tard, les messages de sécurité et les photos à
  voir une fois. La même chose arrive chaque fois que les messages d’un contact ne s’ouvrent plus sur ce téléphone, par
  exemple parce qu’il a remis une sauvegarde plus ancienne : Erevos ouvre de lui-même et sans bruit une nouvelle
  conversation chiffrée avec lui, au plus une fois par heure, et les messages déjà dans la discussion restent tels
  quels. Dans les discussions masquées, quand le serveur est injoignable, le premier message de la nouvelle conversation
  passe aussi par les serveurs Nostr du contact. Une discussion déplacée de l’espace dans ses discussions masquées ouvre
  sa nouvelle conversation avec la clé de l’espace, si bien que son numéro de sécurité reste le même.
  Là où les clés que chaque téléphone garde de l’autre sont trop anciennes pour commencer avec, comme après une
  sauvegarde plus ancienne que les clés les plus récentes d’un téléphone, ou dans une discussion déplacée il y a
  longtemps dans les discussions masquées, chaque téléphone donne aussi de lui-même à l’autre ses clés les plus
  récentes, hors de la conversation, dès qu’un message de l’autre ne s’ouvre pas, et la nouvelle conversation s’ouvre
  avec celles-ci, une fois que les deux téléphones ont un Erevos qui le fait. Les discussions masquées ne font tout cela
  que tant qu’elles sont ouvertes, sauf si **Recevoir une fois fermées** est activé.
  Tant qu’une discussion fait cela, ses **Détails** disent en une ligne où elle en est sur ce téléphone : ce qui reste
  à faire, ou à quelle heure elle a ouvert une conversation ou donné ses clés pour la dernière fois, pendant un jour
  ensuite.
  Avec un contact
  dont l’{=Erevos} est plus ancien, demande-lui de nouveau
  son lien de contact. Avant qu’une discussion restaurée écrive de nouveau, ses conversations sautent au-delà des clés
  qu’elles ont pu utiliser depuis la sauvegarde, si bien qu’aucune clé ne scelle jamais deux messages : une clé qui en
  scellerait deux permettrait à celui qui a gardé les deux paquets de les lire ensemble. Dans un groupe, un membre
  restauré demande à l’{=Erevos} de l’admin de le remettre dedans, ce qui marche tant que le groupe n’a avancé que de peu ;
  sinon demande à être ajouté de nouveau.
- [+] **Matrix, XMPP et Nostr :** les comptes de chaque espace et de ses discussions masquées sont dans la sauvegarde. Une
  clé **Nostr** revient avec ses discussions, telles qu’elles étaient. Un compte **XMPP** revient avec sa connexion, ses
  contacts, ses discussions et les clés qu’il connaît des autres, et continue comme un nouvel appareil du compte : il
  garde sa clé d’identité, si bien que les applis de tes contacts connaissent toujours sa clé, mais il prend un nouvel
  identifiant d’appareil, une nouvelle ressource et de nouvelles clés, chaque conversation recommence, et l’ancien
  appareil est retiré des listes d’appareils du compte dès qu’il se connecte. Il ne peut pas lire les messages chiffrés
  pour l’ancien appareil après la sauvegarde. Un compte **Matrix** est lâché sur ce téléphone, sans être déconnecté sur
  le serveur, ce qui mettrait fin à l’appareil du téléphone d’où vient la sauvegarde ; l’espace se reconnecte, comme un
  nouvel appareil, et sa clé de sécurité ouvre les messages d’avant. Remises telles qu’elles étaient, les conversations
  d’un tel appareil réutiliseraient des clés de message que les autres refusent, et le téléphone d’où vient la
  sauvegarde peut encore se servir de l’appareil.
- **Discussions fermées :** une sauvegarde garde aussi ce dont ont besoin **Faire sonner les appels quand elles sont
  fermées** et **Prévenir quand un message arrive** des discussions masquées, et **Aussi quand un autre espace est
  ouvert**. Ainsi, après une restauration, sur un autre téléphone aussi, ils continuent comme avant. Une sauvegarde
  d’avant cette version n’en a rien : la restaurer les laisse tels que le téléphone les a.
- **Réglages :** une sauvegarde garde les réglages qui sont les tiens et non ceux du téléphone : la langue,{~ les
  modules,} la vibration, les notifications en arrière-plan et le nombre sur l’icône, l’économie de batterie, la
  confidentialité de l’écran, la qualité des photos, si le Téléphone s’ouvre sans le mot de passe, et la façon dont
  Erevos joint les téléphones à proximité (en transportant leurs messages, sur le même Wi-Fi, par Wi-Fi Direct, Wi-Fi
  Aware et une radio LoRa, qui ne se rallume que là où ce téléphone la connaît). Sur Android, elle garde aussi les
  réponses rapides du Téléphone et les appels qu’il refuse, ceux d’un groupe de contacts seulement là où ce téléphone a
  un groupe de ce nom dans le même compte. Les sauvegardes automatiques et leur serveur reviennent avec leur mot de
  passe, mais pas avec leur dossier, où Android ne laisse écrire que le téléphone sur lequel il a été choisi : sur un
  autre téléphone, **Sauvegardes** dit d’en choisir un, et d’ici là elles vont seulement au serveur.
- **Un téléphone à la fois :** une sauvegarde restaurée sur un second téléphone lit les mêmes files d’attente sur le
  serveur que le premier, et chacun prend des messages que l’autre ne reçoit alors jamais. Utilise-la pour passer à un
  nouveau téléphone, pas pour en garder deux.
- **L’ancien téléphone est perdu :** un téléphone perdu ou volé qui est encore allumé continue de lire les files
  d’attente sur le serveur qu’il connaissait, donc des messages envoyés là peuvent lui arriver et jamais au nouveau
  téléphone. Après avoir restauré la sauvegarde sur le nouveau téléphone, appuie sur **L’ancien téléphone est perdu**
  sous **Sauvegardes** (après la restauration d’une sauvegarde venue d’un autre téléphone, Erevos le signale) et dis
  **Changer les files**. Chaque espace et ses discussions masquées passent alors à de nouvelles files d’attente sur le
  serveur, chacun la prochaine fois qu’il s’ouvre ici, et tes contacts et groupes sont prévenus sans bruit. Les
  anciennes files sont lues ici jusqu’à ce que chaque contact écrive dans les nouvelles, 14 jours au plus, et les
  liens de contact et codes QR que tu as donnés avant marchent 14 jours, puis plus. Ce qui passe par Nostr{+, XMPP ou
  Matrix} arrive toujours sur l’ancien téléphone. Après une autre restauration, appuie dessus de nouveau.
- **Discrétion :** chaque espace montre le même écran Sauvegardes, et une sauvegarde contient chaque espace, si bien que
  ni l’un ni l’autre ne dit combien il y a d’espaces ni si des discussions masquées sont définies. Le nom des fichiers dit
  que c’est une sauvegarde Erevos, et leur nombre et leur taille montrent à peu près combien est gardé.
- [~] **Les SMS du téléphone :** sur Android, **Inclure les SMS dans les sauvegardes** ajoute les SMS et MMS du téléphone à
  chaque sauvegarde à partir de là, avec jusqu’à 32 Mo de leurs images, tant qu’Erevos est l’app SMS. Ils sont scellés
  avec le mot de passe de la sauvegarde comme le reste. Restaurer la sauvegarde remet dans les SMS du téléphone chaque
  message qu’il n’a pas encore, et n’en supprime aucun ; Erevos doit alors aussi être l’app SMS, sinon le reste est
  restauré sans eux. Les SMS sont ceux du téléphone, les mêmes dans chaque espace. Un Erevos plus ancien n’ouvre pas une
  sauvegarde qui contient des SMS.
- [~] **Les appels du téléphone :** sur Android, **Inclure les appels dans les sauvegardes**, sous **Les appels du
  téléphone**, ajoute à chaque sauvegarde à partir de là l’historique des appels du téléphone (ses 10 000 appels les
  plus récents, sans la messagerie vocale) et la liste de numéros bloqués d’Android elle-même, tant qu’Android laisse
  Erevos lire l’historique des appels ; les numéros bloqués seulement tant qu’Erevos est l’app Téléphone ou SMS. C’est
  désactivé jusqu’à ce que tu l’actives, et le choix va dans les sauvegardes. Ils sont scellés avec le mot de passe de
  la sauvegarde comme le reste. Restaurer la sauvegarde ajoute au téléphone chaque appel et chaque numéro bloqué qu’il
  n’a pas encore, et n’en supprime aucun ; Erevos doit alors être l’app Téléphone (**Réglages** → **Téléphone et SMS**
  → **Téléphone**), sinon le reste est restauré sans eux. Android garde à peu près les 500 appels les plus récents de
  chaque SIM, donc les plus anciens restaurés peuvent partir à mesure que de nouveaux arrivent. Un Erevos plus ancien
  n’ouvre pas une sauvegarde qui contient des appels.
- [~] **Les SMS en ordre :** les épingles, conversations archivées, corbeille, brouillons, filtre anti-spam et marques de
  chaque espace, le délai pendant lequel un SMS peut encore être annulé, les SMS à envoyer plus tard (**SMS plus
  tard**), les invitations, les noms de tes contacts, si les messages aux contacts Erevos peuvent passer par SMS, et la
  SIM choisie pour chaque numéro sont dans chaque sauvegarde, scellés avec le mot de passe de l’espace comme le reste. La SIM choisie ne revient que sur le même téléphone, car chaque téléphone donne à ses SIM des identifiants à lui : sur un autre, les SMS et les appels passent par sa SIM par défaut jusqu’à ce que tu en choisisses une là-bas.
  Un SMS pour plus tard dont l’heure est venue avant la restauration ne part pas tout seul, car le téléphone d’où vient
  la sauvegarde l’a peut-être envoyé : il s’affiche comme non envoyé, et un appui dessus l’envoie ou le supprime. Celui
  dont l’heure est encore à venir part à son heure. Un Erevos plus ancien n’ouvre pas une sauvegarde qui les contient ;
  une sauvegarde faite par un {=Erevos} plus ancien se restaure comme toujours, sans eux.
- **Ce qui ne revient jamais :** ce qui appartient au téléphone lui-même ne vient avec aucune sauvegarde, donc une
  restauration sur un autre téléphone ne peut pas l’apporter : l’empreinte ou le visage, dont Android garde la clé dans
  la puce de ce téléphone ; les dossiers où Erevos peut écrire, comme celui des sauvegardes automatiques, où Android ne
  le laisse entrer que sur le téléphone où ils ont été choisis ; ce qu’Android permet à Erevos{~ et quelles apps passent
  les appels et envoient les SMS}, que toi seul peux autoriser sur chaque téléphone, c’est pourquoi après une
  restauration sur Android **Autorisations** s’ouvre{~ pour les modules activés} ; {~l’historique des appels et la liste de
  numéros bloqués d’Android elle-même, sauf si **Inclure les appels dans les sauvegardes** était activé, comme plus
  haut ; |}et le compte des mots de passe erronés.{+
  Un compte XMPP revient comme un nouvel appareil de lui-même et Matrix se reconnecte, comme plus haut, et les}{- Les}
  appareils associés s’associent de nouveau, comme plus bas.
- **Appareils associés :** une association reste avec le téléphone et l’ordinateur où elle a été faite, et aucune
  sauvegarde ne la garde, mais une sauvegarde garde de quoi laisser le téléphone où elle est restaurée demander à
  chacun de s’associer de nouveau. Après la restauration d’une sauvegarde sur un autre téléphone, ouvre là
  **Réglages** → **Données et appareils** → **Appareils associés** : sous **De la sauvegarde**, appuie sur **Demander
  une nouvelle association** pour chaque appareil qui est encore à toi, ou sur **Oublier** pour un qui ne l’est plus.
  L’appareil, qui doit être allumé, montre la demande : appuie là sur **Associer de nouveau** seulement si c’est toi
  qui as restauré la sauvegarde, sinon sur **Pas maintenant**. Il s’associe alors au nouveau téléphone sans code à
  scanner, garde ses discussions et reçoit ce qui est venu depuis ; les messages arrivés sur l’ancien téléphone après
  la sauvegarde restent sur lui seul. Une fois associé de nouveau, ni l’ancien téléphone ni quiconque a la même
  sauvegarde ne l’atteint. Une demande vaut 14 jours, et les appareils d’un lieu caché sont demandés depuis
  l’intérieur de ce lieu. Un appareil avec un {=Erevos} plus ancien ne montre aucune demande : appuie dessus sur
  **Dissocier cet appareil**, puis associe-le comme la première fois, voir [Appareils associés](#devices). Les
  contacts qui ont cette version cessent d’écrire à tes ordinateurs jusqu’à ce qu’ils soient associés de nouveau : le téléphone leur donne une nouvelle liste de ses appareils qui n’en nomme aucun. Si l’horloge de ce
  téléphone retarde sur celle du téléphone perdu, cette liste disparaît dès qu’ils lui écrivent, et les détails de leur
  discussion peuvent dire qu’elle a changé le lendemain de ta restauration. La propre sauvegarde d’un ordinateur associé
  contient les discussions du téléphone telles qu’elles étaient, mais pas l’association permettant d’y écrire :
  restaurées, elles peuvent y être lues mais pas écrites, et Erevos le dit une fois. Pour y écrire, associe de nouveau
  cet ordinateur au téléphone : les discussions que le téléphone a encore restent, avec ce qui est arrivé depuis, et les
  autres disparaissent. Sur le téléphone, dissocie l’appareil qu’il était avant. Fais les sauvegardes sur le téléphone.
- **Versions :** une sauvegarde ne s’ouvre que dans un Erevos aussi récent que celui qui l’a faite, ou plus. Une
  sauvegarde faite par un {=Erevos} plus récent est refusée, sans rien changer : mets d’abord Erevos à jour vers la
  dernière version. Un Erevos d’avant la 6.0.0 dit d’une sauvegarde de la 6.0.0 ou plus récente que ce n’est pas une
  sauvegarde Erevos : mets-le à jour aussi.

## Morceaux de sauvegarde chez des amis {#backup-pieces}

Le mot de passe de vos sauvegardes peut aller à des amis en morceaux, dans **Réglages** → **Données et appareils** →
**Morceaux de sauvegarde** : choisissez **2 sur 3**, **2 sur 4**, **3 sur 4** ou **3 sur 5**, puis autant de contacts,
et touchez **Donner les morceaux**. Avec les sauvegardes automatiques activées, Erevos vérifie que le mot de passe que
vous tapez est bien le leur. Avec un serveur dans **Aussi vers un serveur**, les morceaux peuvent contenir aussi son
adresse, son nom d’utilisateur et son mot de passe, pour qu’on puisse y trouver et ouvrir les sauvegardes avec eux.
Chaque contact reçoit un message qui dit ce que c’est, et son {=Erevos} garde le morceau à part de la conversation, dans
**Morceaux que vous gardez pour des amis**.

1. **Pour le récupérer :** demandez leurs morceaux à assez d’entre eux. Chacun touche **Afficher le code** à côté du
   vôtre, et vous touchez **Scanner un code** dans **Rassembler vos morceaux** ; ou ils touchent **Copier** et vous
   envoient le texte autrement, et vous le collez puis touchez **Ajouter** ; ou, tant que votre téléphone a encore le
   compte, ils touchent **Le rendre dans votre conversation**. Touchez ensuite **Rassembler** : Erevos affiche le mot
   de passe et, avec un serveur dans les morceaux, **Restaurer depuis ce serveur** liste les sauvegardes qui s’y
   trouvent.
2. **Un nouveau mot de passe :** dès que vos sauvegardes ont un nouveau mot de passe, les morceaux donnés avant ne
   servent plus : donnez-en de nouveaux.

- **Ce que montre un morceau :** rien. Moins de morceaux que nécessaire ne disent rien du mot de passe, quelle que
  soit la puissance de calcul employée : avec eux, chaque mot de passe est aussi probable qu’un autre. Chaque morceau
  a la même taille, quel que soit le mot de passe, et rien dedans ne vous nomme, ni les autres amis.
- **Sur votre téléphone :** le message reste dans la conversation, mais pas son morceau : une fois parti, rien sur
  votre téléphone ne garde les morceaux, seulement à qui ils sont allés. Qui ouvre l’un de vos espaces apprend à qui
  vous avez donné des morceaux, pas le mot de passe. Les morceaux ne vont qu’aux contacts de l’espace, pas aux
  discussions cachées.
- **Ce que cela ne peut empêcher :** assez d’amis ensemble peuvent ouvrir vos sauvegardes s’ils obtiennent aussi le
  fichier : choisissez des personnes qui ne se connaissent pas toutes. Quelqu’un peut se faire passer pour vous, depuis
  un nouveau numéro ou un nouveau compte, pour obtenir les morceaux : un ami ne devrait rendre le sien qu’à vous en
  personne, ou dans la conversation qu’il a déjà avec vous. Un ami dont l’{=Erevos} est plus ancien que cette version voit
  le message mais ne garde aucun morceau.

**Pourquoi :** une sauvegarde n’est pas plus sûre que son mot de passe, et un mot de passe fort se perd facilement.
Partagé ainsi (le partage de secret de Shamir), aucun ami seul, ni aucun serveur, ne détient de quoi l’ouvrir.

## Passer à un nouveau téléphone {#new-phone}

Tout ce qu’Erevos garde passe sur un nouveau téléphone dans une seule sauvegarde : chaque espace avec ses discussions
masquées, contacts, messages, photos{~, fichiers et Collection| et fichiers}, ses comptes et serveurs, le verrou, le mot de passe de
panique et tes réglages. Aucun serveur n’en garde une copie pour toi, donc rien ne passe tout seul : la sauvegarde le
porte, scellée avec son mot de passe.

1. **Sur le nouveau téléphone, installe {=Erevos} :** la même version que sur l’ancien, ou une plus récente, car un {=Erevos}
   plus ancien refuse une sauvegarde faite par un plus récent. Sans internet, l’ancien téléphone peut te le donner,
   voir [Erevos vers un téléphone proche](#give-app).
2. [~] **Sur l’ancien téléphone, prépare-le :** pour que les SMS du téléphone passent aussi, active **Inclure les SMS dans
   les sauvegardes** sous **Sauvegardes**, et pour son historique des appels **Inclure les appels dans les
   sauvegardes**. Une Collection laissée hors des sauvegardes reste derrière : remets-la, ou
   donne-lui un serveur WebDAV, voir [Collection](#collection).{+ Aie ta clé de sécurité Matrix sous la main, car Matrix
   se reconnecte sur le nouveau téléphone.}
3. **Sur l’ancien téléphone, fais la sauvegarde :** sous **Réglages** → **Données et appareils** → **Sauvegardes**,
   appuie sur **Créer une sauvegarde**, ou sur **Sauvegarder maintenant** avec les sauvegardes automatiques. Fais-la en
   dernier, juste avant de changer, et ensuite n’ouvre plus Erevos sur l’ancien téléphone : ce qui arrive après attend
   sur les serveurs pour le nouveau.
4. **Apporte-la :** copie la sauvegarde et chaque fichier dont le nom commence comme le sien, tous dans un dossier, sur
   le nouveau téléphone, par câble, carte mémoire ou app cloud. Une sauvegarde sur ton serveur n’a pas besoin d’être
   copiée.
5. **Sur le nouveau téléphone, restaure :** au premier démarrage, appuie sur **J’ai déjà {=Erevos} sur un autre téléphone**
   (ou passe le premier démarrage).{~ Sur Android, pour les SMS, laisse Erevos être aussi l’app SMS là-bas.} Puis, sous
   **Réglages** → **Données et appareils** → **Sauvegardes**, appuie sur **Restaurer une sauvegarde** et choisis le
   fichier, ou sur **Restaurer depuis un serveur** et donne l’adresse, le nom d’utilisateur et le mot de passe du
   serveur ; tape le mot de passe de la sauvegarde et dis oui. Erevos s’ouvre comme l’ancien téléphone était, avec les
   mêmes mots de passe. Dans l’app web, la ligne dit **Je viens d’un autre navigateur ou téléphone**, voir [Dans un autre navigateur](#another-browser).
6. **Sur le nouveau téléphone, remets ce qui est propre au téléphone :** **Autorisations** s’ouvre pour ce qu’Android
   doit permettre. Puis réactive l’empreinte ou le visage (voir [Verrou par mot de passe](#lock)), choisis de nouveau le
   dossier des sauvegardes automatiques sous **Sauvegardes**, et la SIM de chaque numéro{+, et connecte-toi à Matrix avec
   sa clé de sécurité}.
7. **Sur l’ancien téléphone, efface Erevos :** quand le nouveau téléphone montre tes discussions et que les nouveaux
   messages y arrivent, appuie sur **Tout effacer maintenant** sous **Réglages** → **Confidentialité et sécurité** →
   **Bouton de panique**. Pas sur **Me supprimer partout** : cela supprime les files d’attente des serveurs que lit le
   nouveau téléphone.

- **Un téléphone à la fois :** les deux téléphones lisent les mêmes files d’attente des serveurs, et un message va à celui
  qui le prend le premier, donc l’autre ne le reçoit jamais. Garde l’ancien fermé dès la sauvegarde et efface-le à la
  fin.{~ D’ici là, ne supprime aucun fichier de sa Collection : il partirait aussi du serveur de la Collection, et le nouveau téléphone ne l’a peut-être que là.}
- **Tes contacts :** chaque espace garde son serveur, son jeton et son serveur d’attache, donc rien à retaper et aucune
  invitation à demander. Tes contacts t’écrivent comme avant.
- **Discussions masquées :** chaque lieu caché vient avec la sauvegarde, chacun avec son code PIN, et rien sur le
  nouveau téléphone ne dit qu’il y en a, voir [Discussions masquées](#hidden).
- [+] **Matrix, XMPP et Nostr :** une clé Nostr continue comme avant, un compte XMPP comme un nouvel appareil de lui-même,
  et Matrix se reconnecte comme un nouvel appareil, sa clé de sécurité ouvrant les messages d’avant, voir
  [Sauvegardes](#backup).
- **Appareils associés :** sur le nouveau téléphone, sous **Réglages** → **Données et appareils** → **Appareils
  associés**, appuie sur **Demander une nouvelle association** pour chaque ordinateur ou navigateur qui est encore à
  toi, puis sur **Associer de nouveau** dessus : il garde ses discussions, sans code à scanner. Les appareils d’un
  lieu caché depuis l’intérieur de ce lieu. Un appareil avec un {=Erevos} plus ancien : appuie dessus sur **Dissocier cet
  appareil**, puis associe-le au nouveau téléphone comme la première fois. Voir [Sauvegardes](#backup).
- [~] **La Collection :** elle vient dans les fichiers de la sauvegarde. Une laissée hors des sauvegardes vient seulement de
  son serveur WebDAV, chaque fichier à son ouverture ; une sans l’un ni l’autre reste sur l’ancien téléphone, et
  l’effacement la supprime.
- **{~Modules et réglages :** les modules activés, la|Réglages :** la} langue et tes autres réglages viennent avec la sauvegarde. Ce
  qu’Android garde pour chaque téléphone y reste, comme ce qu’il permet à Erevos{~ ; l’historique des appels et ses
  numéros bloqués viennent aussi avec **Inclure les appels dans les sauvegardes** activé}.
- **Un fichier manque :** si un fichier de la sauvegarde manque ou est abîmé, Erevos dit lequel et ne change rien, sauf
  si tu choisis de restaurer le reste sans lui : les discussions montrent alors les photos qu’il contenait comme absentes de ce téléphone.
- **Si l’ancien téléphone est perdu :** restaure ta sauvegarde la plus récente sur le nouveau téléphone dès que tu
  peux, depuis ton serveur aussi, puis appuie sur **L’ancien téléphone est perdu** sous **Sauvegardes**, pour qu’il ne
  lise plus rien de toi sur les serveurs. Si tu as perdu le mot de passe de la sauvegarde, les amis qui en gardent les morceaux
  peuvent te le rendre, voir [Morceaux de sauvegarde chez des amis](#backup-pieces).

**Pourquoi :** Erevos ne garde rien de toi sur un serveur qui pourrait le rendre, donc aucun compte ne porte tes
discussions sur un nouveau téléphone. Une sauvegarde, scellée avec son mot de passe, porte tout, et toi seul peux
l’ouvrir.

## Dans un autre navigateur {#another-browser}

L’app web garde ton Erevos dans le seul navigateur où elle a été ouverte. Un autre navigateur, ou le même sur un
autre appareil, commence vide, et rien ne vient tout seul. La façon de le faire venir dépend de l’endroit où est ton
Erevos.

**Le navigateur est associé à ton téléphone.** Ton Erevos est sur le téléphone, et le navigateur est l’un de ses
appareils associés :

1. Dans le nouveau navigateur, ouvre l’adresse et appuie sur **Associer à mon téléphone**, à côté de **J’ai déjà
   Erevos sur mon téléphone**. Scanne le code avec le téléphone et, pour tout l’historique, choisis **Tout** et **Les
   photos et fichiers aussi**.
2. Sur le téléphone, sous **Réglages** → **Données et appareils** → **Appareils associés**, appuie sur **Dissocier**
   sous l’ancien navigateur.

**L’app web est ton Erevos lui-même**, comme sur un iPhone sans téléphone à côté. Une sauvegarde le transporte :

1. Dans l’ancien navigateur, sous **Réglages** → **Données et appareils** → **Sauvegardes**, appuie sur **Créer une
   sauvegarde**. Garde la sauvegarde et chaque fichier dont le nom commence comme le sien. Une sauvegarde sur ton
   serveur n’a pas besoin d’être copiée, si ce serveur laisse l’app web l’atteindre. À partir de là, n’ouvre plus
   Erevos dans l’ancien navigateur.
2. Dans le nouveau navigateur, ouvre l’adresse. Au premier démarrage, appuie sur **Le ramener ici**, à côté de **Je
   viens d’un autre navigateur ou téléphone**, puis sur **Ouvrir les sauvegardes** et **Restaurer une sauvegarde** :
   choisis la sauvegarde puis tous ses fichiers, ou appuie sur **Restaurer depuis un serveur**. Tape le mot de passe
   de la sauvegarde et dis oui. Erevos s’ouvre comme il était, avec les mêmes mots de passe.
3. Dans l’ancien navigateur, dès que le nouveau montre tes discussions et que les nouveaux messages y arrivent, appuie
   sur **Tout effacer maintenant** sous **Réglages** → **Confidentialité et sécurité** → **Bouton de panique**. Pas
   **Me supprimer partout** : cela supprime les files du serveur que lit le nouveau navigateur.

- **L’empreinte d’abord :** pour comparer l’empreinte de la clé de publication avant de taper le mot de passe de la
  sauvegarde, appuie plutôt sur **Commencer**, vérifie-la sous **Réglages** → **Confidentialité et sécurité** →
  **Cette app web** (voir [Sur un iPhone, depuis le navigateur](#iphone)), puis restaure sous **Sauvegardes**.
- **Un seul endroit à la fois :** l’ancien navigateur et le nouveau lisent les mêmes files du serveur, comme deux
  téléphones, voir [Passer à un nouveau téléphone](#new-phone).
- **Depuis un téléphone :** une sauvegarde faite sur un téléphone se restaure dans le navigateur de la même façon.

**Pourquoi :** ce qu’un navigateur garde n’appartient qu’à ce navigateur, et Erevos ne garde rien de toi sur un
serveur qui pourrait te le rendre. Donc soit le téléphone le donne au nouveau navigateur, soit une sauvegarde le
transporte.

## SOS {#sos}

Quand vous avez besoin d’aide, Erevos peut prévenir les contacts choisis à l’avance, dans **Réglages** →
**Confidentialité et sécurité** → **SOS** ; le même écran s’ouvre aussi depuis **SOS** dans le menu **⋯** de l’écran
d’accueil, juste sous le bouton de panique.

1. **Qui le reçoit :** touchez les contacts, jusqu’à 10. Seuls les contacts de cet espace apparaissent, jamais ceux
   d’une discussion cachée.
2. **Ce qu’il dit :** vos mots, ou **SOS : j’ai besoin d’aide.** si vous le laissez vide ; et **Avec ma position**, sur
   Android, envoie aussi où est le téléphone. Le choisir fait demander une fois par Android si Erevos peut voir où est
   le téléphone.
3. **Compte à rebours avant l’envoi :** 5, 10 ou 15 secondes.
4. **SOS :** touchez le bouton rouge. Le compte à rebours commence, avec **Annuler**, pendant que le téléphone cherche
   où vous êtes ; à la fin, vos mots partent vers chacun comme un message de sa discussion, chiffré de bout en bout, avec
   la position sur une carte et aussi en mots, pour un Erevos plus ancien ou LoRa{~ ou SMS}. Si la position n’est pas trouvée
   en quelques secondes de plus, il part sans elle, et le dit.

- **Là où aucune voie n’est ouverte :** il attend dans cette discussion, comme tout message, et part tout seul dès que
  le serveur, un téléphone proche ou LoRa{~ ou SMS} peut le prendre. L’écran dit pour combien il est parti, et pour
  combien il attend encore.
- **Jamais tout seul :** seul votre toucher l’envoie, et rien ne part vers d’autres. En danger, appelez d’abord le 112
  si vous le pouvez.
- **Seul Annuler l’arrête :** une fois touché, quitter l’écran n’arrête pas le compte ; si Erevos passe en arrière-plan
  ou se verrouille pendant celui-ci, le SOS part aussitôt, avec l’endroit où vous êtes si le téléphone l’a trouvé d’ici
  là. Le verrouillage attend jusqu’à 15 secondes qu’il parte d’abord, par le serveur aussi ; ce qui n’est pas parti
  d’ici là part au prochain déverrouillage.
- **Quand un SOS vous arrive :** sur Android, il sonne comme une alarme, même sonnerie coupée, et s’affiche par-dessus
  les autres apps ; verrouillé, l’écran dit seulement que quelqu’un a besoin de vous. Pour l’entendre aussi en mode Ne
  pas déranger, laissez-le passer une fois : **Paramètres** Android → **Applications** → **Erevos** →
  **Notifications** → **Erevos : quelqu’un a besoin de vous** → **Ignorer Ne pas déranger**. Celui d’un contact d’une
  discussion cachée ne sonne pas. Votre SOS ne sonne ainsi sur leur téléphone que si leur {=Erevos} est assez récent,
  et au plus une fois par minute pour le même contact.
- **Depuis le mot de passe de panique :** un [mot de passe de panique](#panic) défini pendant que cet espace est ouvert
  envoie aussi ce SOS, discrètement, avant qu’Erevos s’efface.

**Pourquoi :** en urgence, il n’y a pas le temps d’ouvrir chaque discussion et d’écrire. Les contacts sont choisis au
calme à l’avance, et un toucher fait le reste.

## Interrupteur de personne en danger {#dead-switch}

Des mots à vous partent tout seuls vers les contacts choisis si vous n’ouvrez pas Erevos pendant le temps choisi.
**Réglages** → **Confidentialité et sécurité** → **Interrupteur de personne en danger**.

1. **Qui le reçoit :** touchez les contacts, jusqu’à 10. Seuls les contacts de cet espace apparaissent, jamais ceux
   d’une discussion cachée.
2. **Ce qu’il dit :** vos mots, ou les mots habituels qui disent que vous n’avez pas pu ouvrir Erevos ; **Avec ma
   position actuelle** ajoute où est le téléphone au moment du réglage.
3. **Si je n’ouvre pas Erevos pendant :** 6 ou 12 heures, 1, 2 ou 3 jours, ou une semaine. Puis **Régler**.

- **Comment il part :** chacun reçoit un message de sécurité dans sa discussion (voir Envoyer plus tard), chiffré de
  bout en bout et gardé par le serveur, qui l’envoie tout seul à son heure, même si ce téléphone est perdu, cassé ou
  éteint. Chaque fois que vous ouvrez Erevos au-delà de son mot de passe, il est repoussé d’autant. Tant que le
  serveur ne le garde pas, il ne peut pas partir sans ce téléphone : l’écran le dit.
- **L’arrêter :** supprimez-le dans une discussion, ou touchez **Tout arrêter** sur cet écran.
- **Effacer aussi ce téléphone :** désactivé, sauf si vous choisissez 24, 48 ou 72 heures ou une semaine, après un
  avertissement. Alors, si Erevos n’est pas ouvert au-delà de son mot de passe pendant ce temps, quel que soit
  l’espace, il s’efface lui-même sur ce téléphone à son prochain démarrage, avant son mot de passe : chaque espace,
  chaque discussion{~, la Collection} et les clés. Seule une sauvegarde ramène quelque chose, et un téléphone éteint, un
  voyage sans ouvrir Erevos ou un mot de passe oublié l’effacent aussi. Ce n’est ni dans les sauvegardes ni sur un
  téléphone vers lequel vous passez. Qui lit le stockage de ce téléphone pourrait savoir qu’un tel délai est réglé,
  pas par quel espace.
- **Ce qui compte comme l’ouvrir :** Erevos ouvert après son mot de passe et son écran touché, même sans internet,
  dans n’importe quel espace. C’est aussi vérifié quand l’écran du mot de passe revient. Un téléphone dont l’horloge
  avance à tort peut s’effacer plus tôt.
- **Tout arrêter** arrête chaque message de sécurité en attente dans cet espace, ceux réglés dans un chat aussi.

**Pourquoi :** s’il vous arrive quelque chose, ou si l’on vous prend le téléphone, les personnes choisies l’apprennent
sans que personne ait à faire quoi que ce soit.

## Bouton de panique {#panic}

Quand vous êtes en danger, Erevos peut s’effacer d’un coup, dans **Réglages** → **Confidentialité et sécurité** →
**Bouton de panique** : touchez **Tout effacer maintenant** et dites **Effacer**. Sur Android, dans l’app web, sur un
ordinateur et sur Sailfish OS.

Pour le trouver vite en cas d’urgence, il est aussi en premier, en rouge, dans le menu **⋯** de l’écran d’accueil, et
maintenir appuyé le verrou en haut de l’écran d’accueil l’ouvre aussitôt. Un simple toucher sur le verrou verrouille
toujours ; seul le maintien ouvre le bouton de panique, et là **Tout effacer maintenant** demande encore une fois.

- **Ce qui part :** chaque espace avec ses discussions cachées, leurs contacts, messages, photos, fichiers et clés ; le
  verrou et ses mots de passe ; {+les comptes Matrix, XMPP et Nostr et }les jetons du serveur ; les réglages et le mot de
  passe des sauvegardes automatiques, et de leur serveur. Sur Android, Erevos se ferme ensuite et s’ouvre la fois
  suivante comme fraîchement installé. Avec **Aussi les sauvegardes automatiques de** choisi, les fichiers de
  sauvegarde qui s’y trouvent partent d’abord.
- **Ce qui reste :** ce qu’Erevos ne peut atteindre : les sauvegardes copiées ailleurs ou envoyées à un serveur (leur
  mot de passe les protège toujours), ce que le serveur garde pour vous jusqu’à expiration, et ce qu’ont vos contacts.
- **Aussi sur leurs téléphones :** choisissez-y les discussions dont les messages sont aussi supprimés de l’autre côté.
  Quand **Tout effacer maintenant** efface, Erevos demande d’abord aux téléphones de ces contacts de supprimer les
  messages de leur discussion avec vous, comme le fait **Supprimer les messages** → **Les deux téléphones**, et attend
  cela quelques secondes au plus. Un téléphone éteint les supprime la prochaine fois que son {=Erevos} consulte le
  serveur. Sans chemin vers le serveur à ce moment-là, la demande ne part pas et n’est pas retentée. Le mot de passe de
  panique le demande aussi, avec ce qui lui a été préparé (voir Mot de passe de panique plus bas) ; une app de panique
  non. Les discussions cachées ne peuvent pas être choisies.

1. **Depuis une app de panique :** sur Android, une app de panique comme Ripple efface les apps que vous choisissez
   d’un seul geste. Installez-en une et choisissez-y Erevos : Erevos ouvre cet écran, après son mot de passe, et
   demande. Touchez **Dire oui**.
2. **Seulement cette app :** seule l’app à laquelle vous avez dit oui peut effacer Erevos, et seulement tant que **Une
   app de panique peut effacer Erevos** est activé. Erevos vérifie le nom de l’app et sa signature : une autre app, ou
   le même nom réinstallé par quelqu’un d’autre, ne le peut pas. Une mise à jour de l’app qui passe à une nouvelle clé
   comme Android le permet (rotation de clé) reste de confiance. **Ne plus faire confiance** y met fin.
4. **Quand Erevos a refusé :** si l’app de confiance a demandé d’effacer alors que l’interrupteur était coupé, ou signée
   d’une autre clé, cet écran le dit en rouge, avec le jour et l’heure. Quand l’app est signée d’une autre clé, **Faire
   confiance à … tel qu’il est maintenant** lui fait de nouveau confiance : dites oui seulement si vous l’avez mise à
   jour vous-même.
3. **Après l’effacement :** l’app de panique est oubliée aussi : redites-lui oui quand vous configurez Erevos à
   nouveau.

- **Sur un ordinateur et sur Sailfish OS :** il n’y a pas d’app de panique, seulement **Tout effacer maintenant**, avec
  **Aussi les sauvegardes automatiques de** leur dossier si vous le choisissez. Sur un ordinateur, Erevos redémarre
  ensuite comme fraîchement installé ; sur Sailfish OS, il se ferme. L’élément du trousseau pour Erevos reste sur un
  ordinateur, mais ce qu’il scellait a disparu, il n’ouvre donc plus rien.
- **Ce qu’il ne peut cacher :** sur le téléphone, sans le mot de passe, on voit encore qu’Erevos est installé et
  qu’une app de panique peut l’effacer, mais pas ce qu’il contenait.
- **Prévenir d’autres applis (Android) :** sous **Prévenir d’autres applis**, choisis les applis qu’Erevos prévient
  quand il efface, comme une appli de panique, depuis le bouton, le mot de passe de panique ou une appli de panique.
  Chacune te demande d’abord si Erevos peut. Fasouli se verrouille alors : il se ferme, et redemande son verrou à
  l’ouverture.

**Pourquoi :** à une frontière ou lors d’une arrestation, il n’y a peut-être pas le temps d’ouvrir chaque discussion.
Un toucher, ou le geste d’une app de panique, ne laisse rien à ouvrir.

### Mot de passe de panique

Avec le verrou par mot de passe activé, le même écran propose un **Mot de passe de panique** : un mot de passe à part
qui, saisi sur l’écran de verrouillage, efface Erevos comme **Tout effacer maintenant**. Sur Android, dans l’app web,
sur un ordinateur et sur Sailfish OS.

1. Touchez **Définir le mot de passe de panique**, saisissez-le deux fois (au moins 4 caractères) et touchez
   **Enregistrer**. Il doit différer de chaque mot de passe de vos espaces : Erevos en refuse un qui ouvre un espace,
   et le mot de passe d’aucun espace ne peut le devenir plus tard.
2. Saisi sur l’écran de verrouillage, il affiche **Mot de passe incorrect**, comme tout mot de passe incorrect, et
   Erevos efface tout aussitôt. Sur Android, Erevos se ferme ensuite et s’ouvre la fois suivante comme fraîchement
   installé, et les sauvegardes automatiques de leur dossier partent aussi quand **Aussi les sauvegardes automatiques
   de** est activé sous **Depuis une app de panique** ; ailleurs, elles restent.
3. **Désactiver le mot de passe de panique** en refait seulement un mot de passe incorrect. Le définir de nouveau
   remplace le précédent. Désactiver le verrou par mot de passe le désactive aussi.

- **Rien ne le montre :** Erevos garde une place pour un mot de passe de panique dès son premier démarrage, au hasard
  tant qu’aucun n’est défini et de même forme ensuite, et la vérifie avec chaque mot de passe saisi sur l’écran de
  verrouillage, de la même façon et pendant la même durée. Ni ce que garde le téléphone ni le temps d’une vérification
  ne montrent donc s’il y en a un de défini, et cet écran ne peut pas vous le dire non plus : si vous n’êtes pas sûr,
  définissez-le de nouveau.
- **Seulement sur l’écran de verrouillage :** saisi partout ailleurs où Erevos demande un mot de passe, ce n’est qu’un
  mot de passe incorrect. Les sauvegardes le gardent tel qu’il était quand elles ont été faites.
  Tant que des essais incorrects font attendre l’écran de verrouillage (voir [Verrou par mot de passe](#lock)), il
  attend aussi.
- **Ce qu’il envoie d’abord :** avant d’effacer, il envoie discrètement, quelques secondes au plus, ce que l’espace
  ouvert quand vous l’avez défini lui a préparé pendant que vous l’utilisiez : votre [SOS](#sos), avec l’endroit où
  Erevos vous a trouvé pour la dernière fois au cours des 6 dernières heures, s’il l’a fait, et les demandes de
  supprimer les discussions choisies sous **Aussi sur leurs téléphones**. Un espace verrouillé ne peut rien envoyer,
  il les chiffre donc à l’avance, toutes les 12 heures pendant que vous l’utilisez et de nouveau quand vous les
  changez, en dépensant chaque fois une clé de message de chacune de ces discussions. Chaque espace fait de même, que
  le mot de passe de panique soit le sien ou non, donc cela non plus ne montre rien. Erevos verrouillé, Tor ne tourne
  pas : dans un espace qui passe par Tor, et pour les discussions réglées sur **Par Tor**, il n’envoie rien. Le SOS
  dit quand le téléphone était là où il le dit.

**Pourquoi :** quelqu’un peut vous forcer à ouvrir Erevos. Avec un mot de passe de panique, vous pouvez sembler lui
donner le vôtre, et ce qu’il verrait a disparu avant que l’écran ne change.

## Me supprimer partout {#forget}

Quand vous voulez que disparaisse ce que les serveurs gardent de vous, dans **Réglages** → **Confidentialité et sécurité** →
**Me supprimer partout** : touchez **Me supprimer partout** et dites oui deux fois. Votre téléphone garde tout ce qu'il a ; ce
n'est pas le [Bouton de panique](#panic), qui efface le téléphone.

- **Ce qui part :** chaque file que cet espace a sur les serveurs, avec les messages qui y attendent : la vôtre, celle que nomme
  votre lien de contact, celles de vos groupes, de vos contacts, de votre serveur d’attache, {+celles des notifications Matrix et XMPP,
  }les portes de vos groupes publics et celles de vos appareils liés. Aussi les messages qu'un serveur garde pour les envoyer plus
  tard, les fichiers arrivés qui y attendent, et les invitations que vous avez faites et que personne n'a utilisées. Les
  conversations cachées qui reçoivent même fermées partent avec l'espace ; les autres, quand vous les ouvrez alors que l'espace
  est arrêté. Les listes de l'écran laissent de côté les conversations cachées, pour ne jamais montrer qu'il y en a. Erevos
  demande aussi à chaque serveur Nostr d'oublier les clés sur lesquelles vos conversations lisent (une demande de
  disparition, NIP-62) : via Tor quand Tor est activé, en direct quand il est désactivé. Avec Tor activé mais pas encore
  prêt, Nostr n'est pas sollicité ; attendez qu'il le soit, puis supprimez à nouveau.
- [+] **Matrix, XMPP, Nostr :** avec **Aussi me déconnecter de Matrix et XMPP, et supprimer le compte Nostr créé ici**, ces comptes
  sont déconnectés ici. Les comptes restent sur leurs serveurs, qui sont les leurs, pas ceux d'Erevos. Un compte Nostr apporté
  d'une autre appli est laissé tel quel.
- **L'espace est arrêté :** il ne reçoit et n'envoie rien, pour qu'aucune file ne soit aussitôt refaite (Erevos refait seul une
  file perdue). **Relancer** y met fin : de nouvelles files sont créées, comme lorsqu'un serveur les a perdues, et vos contacts
  sont prévenus discrètement. Donnez-leur aussi un nouveau lien de contact, car les anciens nomment des files qui n'existent plus.
- **Ce que cela n'atteint pas :** les téléphones de vos contacts, les serveurs Nostr qui ne font pas ce qu'on leur demande,{- et} les
  fichiers envoyés via un serveur de fichiers{+, et les serveurs Matrix et XMPP}. L'écran liste ce qui a été supprimé, ce qui avait
  déjà disparu et ce qui n'a pas pu être atteint ; **Supprimer à nouveau** essaie le reste.

**Pourquoi :** un serveur, même de confiance, est un endroit qui garde quelque chose de vous. C'est le seul geste qui reprend tout
sans effacer le téléphone, pour quand vous quittez un serveur ou fermez un chapitre de votre vie.

## Discussions importées {#import}

Tes anciennes discussions de Telegram et de WhatsApp peuvent entrer dans Erevos, pour être lues, avec leurs photos,
vidéos, messages vocaux et fichiers, et celles de Viber avec leurs mots. Elles restent sur ce téléphone, scellées dans
l’espace où tu les fais entrer, et ne vont à personne, sauf si tu en partages une avec la personne avec qui elle a eu
lieu (plus bas).

Exporte d’abord la discussion depuis l’autre appli :

- **WhatsApp :** ouvre la discussion, puis **Plus**, **Exporter la discussion**, **Inclure les médias**, et enregistre
  le .zip sur le téléphone. **Sans médias** n’apporte que les mots.
- **Telegram Desktop :** **Exporter l’historique de la discussion**, format **JSON**, avec les photos, vidéos, messages
  vocaux et fichiers que tu veux. Ensuite, fais un .zip du dossier qu’il a créé (sous Windows : clic droit dessus,
  **Envoyer vers**, **Dossier compressé**) et copie le .zip sur le téléphone. **result.json** seul n’apporte que les
  mots.
- **Viber :** Viber lui-même n’exporte aucune discussion. Sur Android, l’appli **Backup Text for Viber** en enregistre
  une sous forme de fichier .html : copie-le sur le téléphone. Seuls les mots entrent, avec les émoticônes de Viber en
  emoji. Tes propres messages là-bas ne portent aucun nom, alors ils entrent comme **Moi**, déjà choisi comme étant toi.
  Les messages datés d’un jour d’avant l’existence de Viber, comme 1970, viennent d’un téléphone dont l’horloge était
  fausse : ils entrent sans heure.

Ensuite :

1. Dans Erevos, ouvre **Réglages** → **Données et appareils** → **Discussions importées** et appuie sur **Importer un
   fichier**, puis choisis le fichier.
2. Erevos dit ce qu’il a trouvé, avec combien de photos et de fichiers et quelle taille ils font ensemble. Appuie sur
   ton propre nom, pour que tes messages s’affichent à droite, et appuie sur **Garder**. Les fichiers entrent l’un après
   l’autre, et il dit combien et quelle part d’entre eux est entrée. **Annuler** l’arrête alors, et n’en garde aucun.
3. Supprime toi-même le fichier exporté du téléphone : Erevos garde sa propre copie scellée, mais le fichier que tu as
   enregistré n’est pas scellé.

Pour continuer la conversation dans Erevos, l’autre personne a aussi besoin d’{=Erevos} :

1. Avec **Ajouter un contact**, ajoute-la comme contact par le serveur, comme dans [Discuter par un serveur](#relay).
2. Ouvre la discussion importée, appuie sur **Continuer dans Erevos** et choisis-la.
3. Sa discussion montre maintenant les anciens messages avant les nouveaux, comme s’ils avaient toujours été dans
   Erevos : en bulles, par jour, avec leurs heures, et **Suite dans Erevos** entre eux et les nouveaux. **Ouvrir la
   discussion** t’y emmène, et un contact que tu n’as pas nommé prend le nom de la discussion importée.

**Depuis la discussion :** la discussion d’un contact a **Discussions importées** dans ses **Détails**, au-dessus de
**Confidentialité**. **Importer une discussion ici** fait entrer un fichier directement dans cette discussion, sans
passer par **Réglages** : quand le fichier contient plusieurs discussions, comme un export Telegram de toutes les
discussions, il demande laquelle continue ici, et propose la plus longue. Chaque discussion importée qui continue là est
listée avec trois boutons :

- **Seulement dans la discussion** la retire de **Réglages** → **Données et appareils** → **Discussions importées** :
  elle ne s’affiche que dans cette discussion, comme si elle y avait toujours été. Une discussion amenée depuis les
  détails de la discussion est gardée ainsi dès le départ. **Afficher aussi dans Discussions importées** la remet dans
  la liste, et la liste elle-même le fait aussi, quand ce contact n’est plus là.
- **Dissocier** cesse de l’afficher dans la discussion ; elle reste dans **Discussions importées**, pour la lire ou pour
  continuer avec quelqu’un d’autre.
- **Supprimer** la supprime du téléphone, avec ses photos et ses fichiers, après avoir demandé.

**Pourquoi :** une ancienne discussion va avec la personne avec qui elle a eu lieu, alors elle est amenée, gardée et
supprimée là où tu lui parles, et la liste dans **Réglages** ne garde que ce qui n’a nulle part ailleurs où aller. Rien
n’en quitte le téléphone, sauf si tu la partages.

- Les **photos, vidéos, messages vocaux et fichiers** entrent depuis un .zip, chacun scellé dans cet espace comme l’est
  un fichier dans une discussion. Les photos s’affichent dans la discussion à mesure que tu fais défiler jusqu’à elles,
  et les stickers comme des stickers ; appuie sur une photo ou un fichier pour le voir seul et l’**Enregistrer**. Les
  messages vocaux et les chansons se lisent directement dans la discussion d’un appui ; une vidéo se lit dans l’appli du
  téléphone une fois enregistrée. Maintiens un message importé pour le **Copier** ou **Ouvrir** son fichier.
  **Rechercher dans cette discussion** trouve aussi les messages importés. Les fichiers de plus de 4 Go, et ceux que
  l’export ne contient pas, restent en arrière, et la discussion dit où il y en avait un.
- **De la place sur le téléphone :** pendant qu’un .zip entre, le téléphone a besoin d’environ deux fois sa taille
  d’espace libre, car Erevos en lit une copie et garde les fichiers scellés. Les fichiers importés sont aussi
  dans les sauvegardes, comme les autres fichiers.
- **Seulement pour les lire :** les messages importés ne sont pas envoyés comme messages, donc l’autre téléphone ne les
  a que si tu partages la discussion avec lui. Erevos ne peut pas montrer qui les a vraiment écrits.
- Les **notifications et appels** de l’autre appli sont laissés de côté, et la discussion dit combien.
- **Dans les discussions masquées** aussi : dans les **Détails** d’une discussion masquée, **Importer une discussion
  ici** garde la discussion avec cet emplacement, chiffrée avec sa clé, et ne l’affiche que dans cette discussion,
  jamais dans **Réglages** → **Données et appareils** → **Discussions importées** ; là, elle ne peut qu’être supprimée.
  Une discussion déplacée dans les discussions masquées emporte avec elle les discussions qui y ont été importées,
  gardées là-bas seulement en elle, et les ramène si elle revient.
- **Supprimer les messages** dans une discussion laisse les messages importés : supprime-les dans les **Détails** de la
  discussion, sous **Discussions importées**, ou dans **Réglages** → **Données et appareils** → **Discussions
  importées**.

**Partage-la avec cette personne :** la personne avec qui continue une discussion importée peut l’avoir aussi. Dans les
**Détails** de sa discussion, sous **Discussions importées**, touche **Partager avec** et son nom ; dans **Réglages** →
**Données et appareils** → **Discussions importées**, une discussion qui continue avec quelqu’un a le même bouton, qui
ouvre sa discussion. Erevos dit combien de messages partent et quelle taille, et demande d’abord. Ensuite toutes les
discussions importées avec cette personne partent ensemble, quelle que soit leur taille, chaque message avec chaque
photo, vidéo, message vocal et fichier gardé, à elle seule, chiffrés de bout en bout par ton serveur, et la discussion
dit que tu l’as partagée.

- **De son côté**, il n’y a rien à faire : son {=Erevos} garde aussitôt les messages, dit dans la discussion qui les a
  partagés, d’où et combien, et les montre avant les nouveaux, en lecture seule, comme une discussion importée. Les
  photos et fichiers arrivent ensuite à mesure, et sous cette ligne s’affiche combien sont arrivés, **Fichiers : 3 sur
  10**. Les côtés sont inversés : ce que tu as écrit apparaît comme venant de toi, à sa gauche, et dans une discussion à
  deux ce que cette personne a écrit apparaît comme le sien, à droite ; dans un groupe, chacun garde son nom. Elle n’est
  gardée que dans votre discussion là-bas, et peut être supprimée dans ses **Détails**. Ses appareils associés ne
  gardent que les messages.
- **Partagée à nouveau**, elle prend la place de la copie qu’il y avait, donc elle n’y est jamais deux fois. Une
  discussion que quelqu’un a partagée avec toi n’est pas partagée plus loin.
- **Seulement avec elle :** seulement avec un contact Erevos avec qui la discussion continue, jamais avec un groupe, et
  elle ne peut pas être transférée. Dans les discussions masquées, c’est pareil, et de son côté elle reste là où est
  votre discussion, masquée aussi.
- **Par tours :** les photos et fichiers partent après les messages, quelques dizaines de Mo à la fois : chaque tour
  attend sur ton serveur que son téléphone le prenne et l’y supprime, puis le suivant part. Ainsi une discussion de
  n’importe quelle taille part, chaque fichier jusqu’à 4 Go, et prend peu de la place du serveur, que d’autres fichiers
  partagent ; quand le serveur est plein, Erevos attend et redemande, un peu plus tard à chaque fois. Ça continue dès
  qu’Erevos tourne sur les deux téléphones, aussi après que l’un a été éteint ou hors ligne un moment ; un tour pas pris
  en 12 jours est remis sur le serveur avant d’expirer. Un fichier supprimé de ce téléphone depuis est nommé comme resté
  en arrière.
- **Où il en est** s’affiche sous ta ligne dans la discussion, **Partage, 40 %**. Touche-la pour **Arrêter le partage**
  : ce qui attend sur le serveur en est retiré, et son {=Erevos} supprime ce qui est arrivé. Si cette personne supprime les
  discussions, ça s’arrête de la même façon.
- **Depuis un serveur où leur {=Erevos} ne prend pas de lui-même**, les discussions attendent de leur côté un appui sur leur
  ligne ; elle dit alors où elles en sont, **Réception, 40%**, et ta ligne dit **Partage · son téléphone le récupère**.
  Si elles n’ont pas pu être prises, les deux téléphones le disent et le leur vibre deux fois : ils appuient pour
  réessayer. Les prendre là-bas sans Tor montre à ce serveur leur adresse internet, et {=Erevos} le dit d’abord.
- **Un Erevos plus ancien** reçoit à la place un fichier, **Discussion depuis Telegram.json**, avec les messages dedans
  en texte, et aucune des photos ni aucun des fichiers.

> Le fichier des discussions importées grandit avec ce que tu y fais entrer, donc sa taille dit à peu près combien a été
> importé, mais pas dans quel espace.

## Apparence {#appearance}

L’**Apparence** suit Fasouli et le site LPHL. Elle se trouve sous **Réglages** → **Apparence**, en parties qui
s’ouvrent chacune seule : **Style et couleurs** (le rendu, le verre, le style, le thème, les couleurs et le texte sur
les zones colorées ci-dessous, avec l’**Aperçu**), **Fond d’écran**, **Messages**, et sur Android **Icônes du lanceur**
et **Widget**.

| Réglage | Choix |
| --- | --- |
| **Rendu** | **Plat**, ou **Glass** comme sur lphl.nekten.eu. Le verre se décline en deux sortes : **Vitres** (chaque carte est une vitre sur le fond d’écran) et **Une vitre** (chaque écran sur une seule vitre dépolie). |
| **Style** | **Classic** (le sombre et l’or d’Erevos), **Modernist** (Inter Tight), **Nocturne** (toujours sombre, avec ses propres couleurs), **Neon** (des LED cyan et magenta qui brillent, sur une grille qui file vers un soleil couchant), **Matrix** (vert sur noir en chasse fixe, avec du code qui pleut derrière), **Paper** (bleu de stylo-plume sur crème, avec empattements, sur des lignes réglées et une marge rouge), **Aurora** (violet sur un blanc presque pur, doux et arrondi, sur des flaques de lumière menthe, lilas et pêche), **Material You** (les couleurs du téléphone, sur Android 12 et plus récent) et **Personnalisé** (ton propre fond et ton propre accent). |
| **Thème** | **Système**, **Clair** ou **Sombre**. Nocturne, Neon et Matrix sont toujours sombres, Paper et Aurora toujours clairs, et Personnalisé est clair ou sombre selon son fond. Material You le suit. |
| **Couleurs** | Celles du style, l’une des douze palettes LPHL, ou **Ma couleur**. Choisir une palette sous un style qui a ses propres couleurs revient au style choisi avant. |
| **Personnalisé** | Avec **Personnalisé** choisi : son **fond** (huit clairs, huit sombres) et son **accent**. Le texte et les surfaces sont tirés du fond, et chaque couleur est vérifiée pour rester lisible dessus. **Prêts** montre chaque style et chaque aspect prêt comme une carte, avec ses couleurs et une ligne à son sujet, et s’il suit le Thème. Outre les styles : **Offset** (papier chaud à plat avec de l’orange ; il s’appelait Papier chaud), **Riso**, **Kraft** et **Papier journal**, à plat comme l’imprimé, chacun avec son propre papier sombre la nuit ; **Plan bleu** ; et quatre d’une seule couleur, comme des terminaux : **Amber**, **Frost**, **E-ink** et **Chambre rouge**. Un toucher met Personnalisé avec son fond et son accent, les lettres, les bulles et le fond d’écran ; tout peut être changé ensuite. **Visages des personnes** et **Visages des groupes** prennent chacun une forme : Cercle, Carré arrondi, Carré ou Feuille (au départ personnes rondes et groupes en carrés arrondis). Une discussion sur un autre réseau (Matrix, XMPP, Nostr{~, SMS}) a le même visage, aux mêmes couleurs et de la même forme, avec un petit signe du réseau dans le coin. Dans la liste des discussions, les heures et les titres de sections sont en petites lettres de machine à écrire, une discussion non lue a un fin trait de l’accent à sa gauche, et le cadenas de l’écran d’accueil prend la couleur de l’accent. |
| **Texte sur les zones colorées** | **Blanc**, **Comme la palette**, ou **Ma couleur**. |
| **Police** | Les lettres de chaque texte : **Celle du style**, **Celle du téléphone**, **Avec empattements** (petits traits au bout des lettres, comme dans les livres) ou **Chasse fixe** (chaque lettre aussi large, comme à la machine à écrire). **Étroites** met tout le texte en lettres étroites et **Rondes** en lettres rondes. Dessous, **Graisse des noms**, **Graisse des titres** et **Graisse du texte** choisissent chacune la graisse de ce genre de texte, ou la laissent comme le style l’a. |
| **Vue facile à lire** | En premier dans Apparence, quand l’écran est difficile à voir : lettres plus grandes, couleurs fortes où chaque texte a un contraste de 7:1 ou plus et chaque bord se voit, sans verre, fond d’écran, flou ni mouvement. Tant qu’elle est activée, elle passe avant les choix ci-dessous, gardés pour quand tu la désactives. À l’intérieur : ses propres lettres faciles à lire, trois tailles de lettres (le bouton choisi porte un ✓), « Contraste renforcé » pour des lettres en noir ou blanc pur, et « Sans effets de mouvement ni flou », activé dès le départ. Si ton téléphone affiche de grandes lettres, l’écran d’accueil la propose une fois. Avec elle, la barre du bas a {~quatre boutons (Messages, Appels, Contacts, Plus ; sous « Plus » la Collection, les Appareils, les Réglages et le guide)|trois boutons (Messages, Contacts, Plus ; sous « Plus » les Appareils, les Réglages et le guide)}, chaque bouton fait au moins 56 dp et aucun bouton n’est un signe seul : son mot est dessous. Comme le reste de l’apparence, elle va à tes appareils liés quand ils partagent les réglages. L’écran d’accueil montre alors en haut une plaque « Messages » avec ce qui est nouveau et de qui, les boutons « Écrire » et « Rechercher », dessous tes discussions épinglées comme « Personnes favorites » avec de grands visages ; une discussion avec du nouveau est dans un cadre avec son dernier message entier, et les lues suivent sans cadre. Dans une discussion, tous les messages commencent à gauche : ceux des autres dans un cadre, les tiens avec un trait à leur gauche, et au-dessus de chacun qui l’a écrit et quand, «Anna, 15:10», et pour les tiens où il en est, en mots : «Attend ici», «Envoyé», «Arrivé», «Lu». Un message vocal affiche «▶ Écouter» et sa durée. En haut, la discussion dit «Retour» et «Appeler» en mots ; les appels vidéo sont dans les détails de la discussion. «Demander avant d’appeler», activé dès le départ, demande «Appeler Anna ?» avant qu’un appel ne sonne. Quand rien ne prend les messages, une ligne au-dessus du champ le dit : tu écris comme toujours, et ils partent dès qu’il y a une connexion. {~Dans Appels, les appels manqués du jour sont à part en haut, chacun avec un grand «Rappeler Anna» ; chaque appel dit son type en un mot à côté de sa flèche, «Appel entrant», «Appel sortant», «Appel manqué», avec un bouton «Appeler» en mots.} Un appel qui sonne montre «Répondre» plein et grand, et loin en dessous «Refuser», seulement encadré ; un toucher chacun. Sur l’accueil, le cadenas est dans la plaque, à côté du nom : «Verrou». {~Sous la plaque, une rangée contient «Services» et, quand elle contient quelque chose, «Corbeille». }«Rappel», «Inviter quelqu’un», le bouton de panique et ce que contient le ⋯ de l’accueil sont sous «Plus». Les Voies et la ligne sur la réception ne s’affichent pas tant que tout va bien ; quand quelque chose ne va pas, une carte dit quoi, avec «Corriger». Ce qui est lu se range sous «Aujourd’hui», «Cette semaine» et «Plus anciens». Une discussion avec un contact se lit comme un fil : l’heure dans une colonne à gauche, une ligne vers le bas avec un point pour chaque message, plein pour les vôtres et vide pour ceux de l’autre, et au-dessus de chacun qui l’a écrit ; un message qui disparaît montre une barre qui se vide et «Disparaît dans 58 secondes» ; sous le nom d’un contact vérifié en personne, il est écrit «Contact vérifié». En haut d’une discussion, le nom et la façon dont elle est protégée ont toute la largeur, et les appels et **Détails** sont sur une ligne à eux en dessous ; en bas, le champ a toute la largeur, et **Joindre**, **Sticker**, **Éphémère** et le micro sont dessous. Un mot sous un bouton n’est jamais coupé au milieu : il rapetisse jusqu’à tenir. Tant qu’elle est activée, Apparence ne propose que ce qui change encore (le thème, les visages, la taille du texte des messages, la barre, les icônes, le widget et la vibration) et dit que le reste attend ; une discussion n’a alors pas d’apparence propre. |
| **Accueil et discussions** | Sous **Écran d’accueil**, **Liste** ou **Carte des personnes** ; sous **Discussions**, **Bulles** ou **Fil**, chacun une carte avec une petite image. La carte des personnes place ceux à qui tu as parlé récemment plus près de « Toi », au centre, sur trois anneaux, **Aujourd’hui**, **Cette semaine** et **Plus ancien** : jusqu’à 15 visages, les plus récents, chacun dans la forme choisie, son nom dessous, et un anneau de la couleur d’accent avec un nombre quand il y a du nouveau ; le reste est à un toucher sous « +N de plus ». Chaque visage garde sa place et ne saute pas quand un message arrive : seul son anneau change avec le temps. Un toucher sur un visage montre une carte avec son dernier message, « Ouvrir la discussion » et, pour un contact Erevos, « Appeler » ; un second toucher ouvre la discussion. **Liste / Carte** sous la salutation change aussitôt, et reste. Avec une recherche ou l’archive ouverte, la liste s’affiche. Un instant après l’affichage de l’accueil, en carte ou en liste, les lignes du haut (le résumé, Non lus et Voies, les visages épinglés) remontent d’elles-mêmes hors de vue, pour que plus de carte ou de discussions tienne ; tire vers le bas pour les faire revenir. Un lecteur d’écran lit la carte comme une liste, anneau par anneau. Le fil place les messages sur une ligne de temps : l’heure dans une colonne à gauche, une ligne avec un point par message, plein pour les tiens et vide pour ceux de l’autre, au-dessus « Toi » ou le nom, et dessous où en est le tien, en mots. Un message vocal a un ▶ rond ; un message qui disparaît montre une barre qui se vide et « Disparaît dans 58 secondes ». La vue facile à lire garde sa propre liste et son propre fil. L’apparence d’une discussion a **Cette discussion** : **Comme toute l’app**, **Bulles** ou **Fil**, pour elle seule, ainsi une discussion peut se lire en Fil tandis que les autres gardent leurs bulles. Dans le fil, garder le doigt sur l’heure ou le nom d’un message ouvre son menu, comme sur ses mots. |
| **Accueil en cartes** | Sous **Écran d’accueil**, **Pile de cartes** fait de l’accueil des cartes posées l’une sur l’autre, fermées sauf leur haut : le nom, combien de messages attendent et quelques mots. Un toucher en ouvre une à sa place : les discussions non lues, les derniers messages d’une discussion avec un champ pour répondre, la semaine de l’Agenda{~, tes photos}. Tu les choisis dans **Cartes de l’accueil**, aussi sous ⋯ : ce qui n’est pas lu en une carte ou en une par réseau, une discussion ou un groupe, un dossier, les messages avec étoile, l’Agenda, le mur ou un de ses canaux, tes notes, celle qui est épinglée ou celle que tu choisis, et tes rappels{~, chaque partie de la Collection, une carte de membre ou un billet et, sur Android, les appels manqués et les favoris}. Garde le doigt sur une carte pour la déplacer, lui donner une couleur, la laisser ouverte, masquer son texte ou la retirer. **Toutes les discussions** ouvre toute la liste, et Retour revient aux cartes. Les discussions masquées n’y apparaissent jamais. Une discussion ou une note avec son propre PIN ne montre que son nom{~, et là où la Collection demande un mot de passe ses cartes ne montrent que le leur, jusqu’à ce que tu actives **Montrer ce qu’il y a dans la Collection**. Tant qu’une carte de la Collection montre ce qu’elle contient, Android laisse l’écran d’accueil hors des captures d’écran et des apps récentes}. |
| **Fond d’écran** | Ce qui se trouve derrière chaque écran : **Selon le style** (la scène ou la lueur propre au style), **Uni**, ou un motif tracé légèrement dans l’accent : **Points**, **Grille**, **Rayures**, **Étoiles**, **Lumières** (de doux cercles de lumière) ou **Dégradé** ; ou **Photo**, une photo à toi, réduite, redessinée et scellée, sous un voile pour que le texte se lise (**Changer de photo** en choisit une autre). L’écran du mot de passe montre celui du style à la place. Avec une photo, **Flou de la photo** est une barre de nette à tout à fait floue : floue, les tuiles et les cadres ressortent mieux. |
| **Messages** | Comment une discussion dessine les messages : en bulles rondes (**Arrondi**) ou carrées (**Carré**), ou en **Ligne**, sans bulle mais avec un trait à côté du texte, comme un journal. En bulles, les messages de l'autre côté sont des tuiles comme les vôtres, dans une couleur à eux, lisible sur tout fond d'écran. **Couleur de tes messages** et **Couleur des messages reçus** : **Automatique**, comme l’apparence les fait, ou une couleur de ton choix ; elle n’est éclaircie ou assombrie que pour que les mots restent lisibles dessus. |
| **Taille du texte** | La taille du texte des messages : **Petit**, **Normal**, **Grand** ou **Plus grand**. Le reste de l’écran ne change pas. |

Erevos, tout juste installé, commence en **Glass** (**Vitres**), **Modernist**, **Système**, **Ma couleur** en bleu ciel, texte **Comme la palette**, police **Celle du téléphone** et messages **Carré**. Un aspect choisi avant reste tel qu’il était.

Neon, Matrix, Paper et Aurora dessinent leur propre scène derrière chaque écran, Personnalisé garde le fond que tu as
choisi et Material You les couleurs du téléphone. **Glass** fonctionne avec tous : une scène reste derrière le verre, en vitres, et pour Personnalisé, un style tout fait et Material You, **Derrière le verre** sous **Rendu** choisit **Son propre fond** ou **Le fond du verre**. **Style et couleurs** s’ouvre sur les styles tout faits ; tous les autres choix du tableau sont sous **Personnaliser**. L’écran du mot de passe montre l’apparence du premier espace, quel que soit celui qui était ouvert en dernier. La pluie reste
immobile quand le téléphone est réglé pour réduire les animations.

L’**Aperçu** montre quelques messages et boutons dans l’apparence que tu as choisie. Chaque combinaison est vérifiée
pour que le texte se lise toujours bien, sur le verre aussi.

- **Chaque espace garde sa propre apparence.**
- **L’écran du mot de passe** montre la dernière apparence utilisée. Pour cela, elle est gardée en dehors des données
  scellées : elle ne dit rien de tes discussions, mais quiconque ouvre le téléphone voit quelle apparence tu utilises.
- **Material You** prend les couleurs qu’Android tire de ton fond d’écran (Android 12 et plus récent), clair ou sombre
  selon ce que dit **Thème**, avec des boutons ronds et des cartes doucement arrondies, dans la police du téléphone. Un
  nouveau fond d’écran les change aussi dans Erevos, dès qu’il s’affiche de nouveau. Elles sont lues sur le téléphone et
  ne vont nulle part. Sur un Android plus ancien et sur un ordinateur, il n’est pas proposé.
- **Icônes du lanceur** (Android) : la couleur de chacune des icônes d’Erevos parmi les applis du téléphone, **Erevos**
  (rouge, elle ouvre les discussions d’Erevos, ou la discussion que tu as laissée ouverte){~, **Téléphone** (verte, elle
  ouvre le clavier), **SMS** (bleue, elle ouvre la liste des SMS)} et **Contacts** (violette) : rouge, orange, vert,
  bleu, violet ou sombre. Chaque appui ouvre ce que son icône nomme, même quand Erevos montrait une autre d’entre elles.
  La couleur est celle du téléphone, pas de chaque espace, car les icônes s’affichent avant qu’Erevos soit déverrouillé.
  Après un changement, certains lanceurs retirent l’icône de l’écran d’accueil : ajoute-la de nouveau depuis la liste
  des applis.
- **Forme** (Android, sous **Icônes du lanceur**) : {~l’icône du **Téléphone**, celle des **SMS**, celle de
  l’**Appareil photo** et }celle des **Contacts** existent chacune en onze formes : **Aujourd’hui** (le L d’Erevos
  avec une petite bulle sombre), **A · Sans noir** (le symbole blanc et plus grand à côté du L), **B · Symbole
  devant** (un grand symbole blanc et un petit L), **C · Bulle claire** (une bulle blanche avec le symbole dans la
  couleur de l’icône) et **D · L’app avec le L dedans** (la forme même de l’app, blanche, avec le L d’Erevos dedans).
  Six autres peignent leur propre fond : **E · Trait fin** (de fins traits clairs sur un ton profond de la couleur),
  **F · Verre** (un disque de verre sur du graphite, éclairé par la couleur), **G · Doux** (un ton clair et doux, les
  traits dans un ton profond), **H · Graphite** (le symbole en métal argenté sur du graphite, avec une touche de
  couleur), **I · Signal** (un fin trait blanc sur du noir, avec un point de couleur) et **J · Transparent** (le
  symbole en verre dépoli sur une boule de lumière de la couleur ; choisie, elle arrive dans la couleur où l’icône a
  été dessinée : {~Téléphone vert, SMS bleu, Appareil photo violet, }Contacts orange). Chaque icône a sa propre forme
  et sa propre couleur : une nouvelle couleur garde la forme, une nouvelle forme garde la couleur. Après une mise à
  jour, chaque icône reste comme elle était.
- **Couleur du thème** (Android, sous **Icônes du lanceur**) : l’icône d’Erevos{~, celle du **Téléphone**, celle des
  **SMS**, celle de l’**Appareil photo**} et celle des **Contacts** prennent la couleur la plus proche de celle du
  thème, comme l’écran de démarrage, et changent avec elle : avec la palette, le style, **Ma couleur** et, avec
  Material You, le fond d’écran du téléphone. Android n’affiche que les couleurs avec lesquelles l’app a été faite,
  une icône prend donc la plus proche de 37 (douze teintes, chacune profonde, vive ou douce, et la sombre).
  L’interrupteur l’active pour toutes les icônes ; **Du thème**, la première des couleurs d’une icône, pour elle
  seule, et une couleur à elle l’enlève de nouveau. Sur **H · Graphite** et **I · Signal**, seule la touche de couleur
  change. Sous **Couleurs**, **Les icônes suivent** les montre telles qu’elles seront.
- [~] **Appareil photo** (Android, sous **Icônes du lanceur**) : l’appareil photo d’Erevos d’un geste. **Mettre
  l’Appareil photo parmi les applications du téléphone** ajoute une icône à part (orange d’abord, de la couleur voulue),
  et un appui long sur l’icône d’Erevos propose aussi **Appareil photo**, qu’on peut glisser sur l’écran d’accueil. Les
  deux ouvrent l’appareil photo de la Collection, et ce qu’il prend va droit dans la Collection : avec Erevos
  verrouillé, tout de suite, et ce qu’il a pris ne s’affiche qu’après le mot de passe (**Ouvrir l’appareil photo sans
  le mot de passe**, dans les réglages de la Collection) ; si c’est désactivé, derrière le mot de passe d’Erevos et
  celui de la Collection. Aucun des deux ne s’affiche tant que la Collection est désactivée dans **Modules** ou que la
  calculatrice tient la place d’Erevos.
- **Points et nombres sur les icônes** (Android) : Android donne le point ou le nombre d’une notification à l’appli,
  pas à l’une de ses icônes ; sur la plupart des lanceurs, comme ceux des Pixel et de GrapheneOS, celui de Samsung,
  celui de Xiaomi et Kvaesitso, chaque notification d’Erevos (un message, {~un SMS, |}un appel, un anniversaire) s’affiche
  donc à l’identique sur les icônes Erevos{~, Téléphone, SMS et| et} Contacts, et Erevos n’y peut rien changer. Pour garder
  le point pour certaines notifications seulement, désactive-le pour les autres dans les réglages d’Android pour les
  notifications d’Erevos, où chaque type de notification a son propre interrupteur. Les lanceurs de Huawei et d’Honor
  acceptent un nombre pour chaque icône : là, avec **Réglages** → **Notifications** → **Nombre sur l’icône** →
  **Afficher le nombre**, l’icône d’Erevos elle-même montre les messages que compte sa notification, {~celle des SMS les
  SMS non lus, celle du Téléphone les appels manqués |}et celle des Contacts un anniversaire du jour, chaque nombre sur
  sa propre icône seulement.
- **Calculatrice à la place d’Erevos** (Android, sous **Icônes du lanceur**) : une calculatrice qui fonctionne
  apparaît parmi les applis du téléphone à la place de l’icône d’Erevos. Appuie sur **Mettre la calculatrice à sa
  place**, saisis deux fois un code de 4 à 12 chiffres et appuie sur **Enregistrer**. Ensuite, ouvre la calculatrice,
  tape le code, puis **=** : Erevos s’ouvre en demandant son mot de passe comme toujours. Tout autre calcul n’est
  qu’un calcul. **Changer le code** le change ; **Réafficher l’icône d’Erevos** ramène l’icône, dans sa couleur, et
  oublie le code. Seule l’icône est cachée : la liste des applis d’Android, les notifications, les applis récentes et
  {~les icônes Téléphone, SMS et Contacts montrent|l’icône Contacts montre} toujours Erevos. Le téléphone ne garde qu’un hash du code : c’est une
  porte, pas la serrure. Une fois Erevos effacé, par le mot de passe de panique ou par **Vider le stockage**
  d’Android, plus aucun code ne l’ouvre : la calculatrice ouvre alors Erevos, comme neuf, et l’icône d’Erevos reprend
  sa place.

  **Pourquoi :** celui qui jette un œil au téléphone voit une calculatrice, pas une messagerie ; le mot de passe garde
  toujours ce qu’il y a dedans.
- **Barre du bas** : l’apparence de la barre au pied des écrans principaux, dessinée telle qu’elle sera. **Jeu d’icônes** : **Contour**, comme avant, **Pleins**, **Tuiles Erevos** (une tuile de couleur avec un signe blanc, comme le Verrou de l’écran d’accueil), **Cercles**, **Anneaux**, **Verre** ou **Néon**. **Couleurs des icônes** : **Dans la couleur de l’apparence**, **Erevos** (les couleurs des tuiles) ou une palette qui donne à chaque onglet sa propre couleur. **Forme de la barre** : **Capsule au cadre lumineux**, comme avant, **Boutons flottants**, **Fixée en bas** ou **Petite capsule**. **Mots sous les icônes** : **Sous chaque icône**, **Seulement sous l’onglet choisi** ou **Aucun mot**. **Apparence initiale** la remet comme elle était. La barre ne change que si tu le choisis ici, la Vue facile à lire garde sa propre barre, et le widget a lui aussi le jeu **Tuiles Erevos** et les couleurs **Erevos**.
- **Widget** (Android) : l’apparence du widget, dessiné tel qu’il sera. **Jeu d’icônes** : la forme des icônes
  (**Pleins**, comme avant, **Cercles**, **Tuiles**, **Carrés arrondis**, **Bulles**, **Anneaux**, **Verre**,
  **Néon**, **Bicolores** ou **Contour**). **Couleurs des icônes** : une palette qui donne à chaque bouton sa propre
  couleur (**Arc-en-ciel**, **Pastel**, **Néon**, **Coucher de soleil**, **Mer**, **Forêt**, **Automne**, **Bonbon**,
  **Lavande**, **Feu**, **Glace** ou **Rétro 80s**), ou **Dans la couleur du widget**. **Couleur** : le fond du
  widget, **Comme l’app** (son clair ou sombre et ta couleur), ou sombre, clair, verre, sans fond, une de dix couleurs
  ou un de quatre dégradés. **Disposition** : **Barre**, **Grand** (le nom de l’app et combien sont nouveaux, jamais
  de qui ni quoi), **Grille**, **Icônes seules**, **Flottantes** (sans fond) ou **Capsule** ; pour **Grand** et
  **Grille**, rends le widget haut de deux rangées sur l’écran d’accueil. **Apparence initiale** le remet comme avant.
  Sous **Ordre des boutons**, l’ordre de ses {~cinq|deux} boutons, de gauche à droite : appuie sur ↑ ou ↓ pour
  déplacer un bouton ; **Ordre initial** les remet en place. Il est au téléphone, le même dans chaque espace.
- **Vibrer au toucher** (Android) : une brève vibration quand tu touches une touche du clavier, Envoyer, Entrée ou un interrupteur, et quand un menu s’ouvre ; jamais pendant le défilement. Activée, sauf si tu l’éteins ici. Elle est celle du téléphone, la même dans chaque espace.

- **Recherche en bas :** met la recherche à côté de **Ajouter un contact**, et son champ juste au-dessus du clavier, pour un grand
  téléphone tenu d’une main. Désactivé au départ.

## Sur un ordinateur {#desktop}

Erevos fonctionne aussi sur un ordinateur, sous Linux, macOS ou Windows, comme une appli à part entière. Il discute par
un serveur, chiffré de bout en bout comme sur le téléphone, et garde ses contacts, ses messages et ses réglages scellés
de la même façon.

Au clavier, **Tab** passe de bouton en bouton et de champ en champ, ici et dans le navigateur, et un contour à la couleur de ton apparence montre où tu es ; **Entrée** ou la barre d’espace appuie.

1. Installe-le. Sous Linux : le paquet pour les systèmes basés sur Arch (\`erevos-linux-x86_64.pacman\`, avec \`sudo
   pacman -U\`) ou l’AppImage. Sur un Mac : ouvre l’image disque et fais glisser Erevos dans Applications. Il n’a pas de
   signature Apple payante, alors la première fois, autorise-le sous **Réglages Système → Confidentialité et sécurité →
   Ouvrir quand même**. Sous Windows 10 ou 11 : lance \`erevos-windows-x64-setup.exe\`, qui installe Erevos pour toi
   seul, sans administrateur, et le met dans le menu Démarrer ; ou, pour l’emporter sur une clé USB, décompresse \`erevos-portable-x64.zip\` et lance \`Erevos.exe\` dans son dossier Erevos, sans rien installer (voir l’appli portable plus bas). Aucun des deux n’a de signature payante, alors la première fois Windows dit qu’il a
   protégé ton ordinateur : clique sur **Informations complémentaires**, puis sur **Exécuter quand même**.
2. Configure le serveur et ajoute des contacts comme sur le téléphone, voir [Discuter par un serveur](#relay). **Copier
   mon lien de contact** copie ton lien, à coller là où il doit aller.

- **Ce que seul le téléphone fait :** Bluetooth, Wi-Fi Aware et LoRa, et leurs tests. Les contacts sur le même Wi-Fi, il
  les joint comme le fait un téléphone, voir [Discuter avec un téléphone à proximité](#nearby). Le reste est pareil :
  les espaces et le second mot de passe, les discussions masquées, les messages vocaux, les discussions importées et les
  sauvegardes.
- **Où il garde les choses :** dans son propre dossier (sous Linux \`~/.config/Erevos\`, sur un Mac
  \`~/Library/Application Support/Erevos\`, sous Windows \`%APPDATA%\\Erevos\`), scellé comme sur le téléphone. Son
  magasin de clés est scellé avec le trousseau du système (sur un Mac le Trousseau, sous Windows la clé de ton compte
  Windows). Sur un système Linux sans trousseau (KWallet ou GNOME Keyring), ou avec un trousseau qu’Erevos ne trouve
  pas, Erevos s’ouvre avec une note et ne garde rien : démarre le trousseau, ou donne à Erevos
  \`--password-store=gnome-libsecret\`. Lancé avec \`--plain-secrets\`, il y garde son magasin de clés tel quel, lisible
  par ton utilisateur : configure alors un verrou par mot de passe. Dès qu’Erevos trouve un trousseau, le démarrage
  suivant scelle avec lui ce qui avait été gardé ainsi.
- **L’appli portable, pour Windows et Linux** garde tout dans le dossier \`data\` à côté d’elle, et rien sur l’ordinateur : emporte tout le dossier Erevos sur une clé USB. Dedans, \`Erevos.exe\` est pour Windows et \`Erevos.AppImage\` pour Linux, sur le même dossier \`data\` : sur l’un ou l’autre système, c’est le même Erevos, avec les mêmes discussions et le même appareil lié. Elle ne chiffre pas son trousseau avec la clé de ton compte sur l’ordinateur, qui ne s’ouvre que sur un seul ordinateur, mais avec une phrase secrète que tu choisis la première fois et tapes à chaque ouverture. Personne ne peut la réinitialiser, pas même les créateurs d’Erevos : sans elle, seule une sauvegarde rend tes discussions. Pour reprendre tes discussions d’un Erevos installé, fais-y une sauvegarde et restaure-la dans l’appli portable. Garde le fichier \`PORTABLE.txt\` dans le dossier : sans lui (et, sous Windows, sans le dossier \`data\`), elle fonctionne comme l’appli installée. Un Erevos plus ancien n’ouvre pas un dossier \`data\` qu’un plus récent a ouvert, pour ne pas l’abîmer : il le dit et ne change rien. Pour Linux, la clé doit être formatée en exFAT ou NTFS, que Windows lit aussi : en FAT32, le format de la plupart des clés, Linux ne lance aucun programme depuis la clé. Formater efface la clé, alors copie d’abord le dossier Erevos ailleurs, puis remets-le. Linux a aussi besoin de FUSE 2 pour un AppImage (le paquet \`libfuse2\`, sur certains systèmes \`fuse2\` ou \`libfuse2t64\`) ; sans lui, lance-la dans un terminal avec \`./Erevos.AppImage --appimage-extract-and-run\`, qui décompresse le programme, pas tes données, dans le dossier temporaire de l’ordinateur pendant qu’il tourne. Le système lui-même peut encore noter qu’un programme a tourné, comme pour tout programme, et Windows garde la règle du pare-feu si tu en as autorisé une ; rien de tes discussions ni de tes clés.

**Pourquoi :** sans trousseau, le magasin de clés resterait sur le disque tel quel, lisible par ton utilisateur, alors
Erevos n’y garde rien à moins que tu ne le choisisses avec \`--plain-secrets\` : aucun emplacement de mot de passe n’y
reste non scellé par surprise.

- **Le pare-feu de Windows** demande, la première fois qu’Erevos s’ouvre, s’il peut utiliser le réseau. Autorise-le sur
  les réseaux privés, sinon les téléphones et les ordinateurs sur le même Wi-Fi ne peuvent pas le joindre ; les serveurs
  fonctionnent dans les deux cas.
- Les **messages vocaux** enregistrés sur un ordinateur sont en Opus, sur un téléphone en AAC. Les deux se lisent sur
  les deux.
- Les **photos** viennent des fichiers de l’ordinateur ; il n’y a pas d’appareil photo. **Enregistrer** demande où
  mettre une photo ou un fichier.
- **Un ordinateur et un téléphone peuvent partager un compte :** associe l’ordinateur au téléphone, et les deux ont les
  mêmes discussions et les mêmes contacts, voir [Appareils associés](#devices). Ou bien une sauvegarde déplace tout de
  l’un à l’autre, voir [Sauvegardes](#backup), et à partir de là n’utilise que l’un des deux.
- **En arrière-plan :** fermer sa fenêtre laisse Erevos tourner dans la zone de notification (sur un Mac, dans le Dock),
  sauf si tu le désactives : **Réglages** → **Notifications** → **En arrière-plan** → **Quitter à la fermeture**. Il
  continue d’attendre sur le serveur : un appel sonne, avec une sonnerie à lui, et fait revenir la fenêtre, et une
  notification dit combien de messages ne sont pas lus, jamais de qui ni quoi, jusqu’à ce qu’Erevos s’affiche de
  nouveau. Tu l’ouvres depuis son icône dans la zone de notification, ou en relançant Erevos, et tu le quittes depuis le
  menu de cette icône (sur un Mac, depuis son menu). Là où le bureau n’affiche pas de zone de notification, comme GNOME
  sans extension pour cela, relancer Erevos fait revenir la fenêtre. Une fois quitté, il ne reçoit rien : les messages
  attendent sur le serveur, et un appel s’affiche comme appel manqué dès qu’il s’ouvre.
- Les **appels** sonnent tant qu’Erevos est à l’écran, avec une sonnerie à lui : deux courtes toutes les 3 secondes,
  jusqu’à ce que l’appel soit décroché ou se termine.
- **Testé jusqu’ici** sous Linux. Les versions Mac et Windows sont compilées et ouvertes sur les ordinateurs de GitHub,
  pas encore par une personne.
- **Au clavier :** Ctrl+K cherche dans les discussions, Alt+↓ et Alt+↑ vont à la suivante et à la précédente, ↑ dans un champ
  vide change ton dernier message, Maj+Entrée fait une nouvelle ligne et Ctrl+/ montre la liste. Sur un Mac, ⌘ fait comme Ctrl.

## Appareils associés {#devices}

Le même compte sur le téléphone et sur un ordinateur, ou dans un navigateur : les mêmes discussions, contacts et
messages sur les deux. Le téléphone reste le compte : lui seul ajoute des contacts, et associe et dissocie des
appareils. Chaque appareil associé a ses propres clés, que le téléphone signe dans une liste des appareils du compte et
donne à ses contacts. Les contacts sur cette version écrivent alors aussi à chaque appareil, chiffré de bout en bout, si
bien qu’il reçoit leurs messages même téléphone éteint ; pour ceux sur des versions plus anciennes, le téléphone
transmet à l’ordinateur ce qui arrive, et scelle pour eux ce que l’ordinateur écrit. Les contacts voient le même compte
et le même numéro de sécurité, quelle que soit la version d’{=Erevos} qu’ils ont.

**Pourquoi :** chaque appareil a ses propres clés, jamais une copie de celles du compte : Erevos n’a pas de serveur qui
pourrait couper un appareil perdu, donc un appareil n’est jamais plus qu’une entrée dans une liste que le téléphone
signe, et le dissocier suffit. La liste a toujours quatre places, celles qu’aucun appareil n’occupe contenant des clés
faites pour rien, pour que les contacts ne puissent pas savoir combien d’appareils tu as. Et avec le téléphone comme
compte, les contacts sur n’importe quel {=Erevos} plus ancien te joignent comme avant.

Pour associer un ordinateur :

1. Sur l’ordinateur, dans un espace sans discussions à lui (une nouvelle installation, un espace qu’ouvre un nouveau mot
   de passe, ou les discussions d’un ordinateur associé restaurées depuis sa sauvegarde), ouvre **Réglages** → **Données
   et appareils** → **Appareils associés**. Là, **Associer à mon téléphone** vient en premier et affiche aussitôt un
   petit code QR : rien à saisir.
2. Sur le téléphone, scanne le code avec l’appareil photo : Erevos demande **Associer … à ce téléphone ?** Choisis
   ce qui part de l’historique (**Tout**, **Le dernier mois**, **La dernière semaine** ou **Aucun**), si **Les photos et
   fichiers aussi**, puis appuie sur **Associer**. C’est tout : le téléphone donne à l’ordinateur ce qu’il lui faut via
   Nostr, chiffré de bout en bout, l’ordinateur montre au téléphone son propre code et les codes de sécurité se
   comparent d’eux-mêmes, donc tu ne saisis ni ne compares rien.
   Pour plus de sécurité, active **Vérifier avec un code de sécurité** avant **Associer** : les deux écrans montrent alors un
   code de quatre groupes de cinq chiffres, et l’ordinateur n’est lié qu’une fois que tu touches **Ils correspondent**
   dessus ; **Ils sont différents** crée un nouveau code. Un ordinateur avec un Erevos plus ancien attend : lie-le de
   l’autre façon, plus bas.
3. Si Nostr est injoignable, ou si l’ordinateur ne peut pas utiliser le serveur, il le dit. Appuie là-bas sur **Associer
   autrement** : s’il demande un serveur, celui de LPHL est déjà rempli, appuie donc sur **Se connecter avec LPHL** pour
   un jeton propre à l’ordinateur, ou tape un autre serveur et son jeton. Nomme l’appareil et appuie sur **Associer à mon
   téléphone** : il affiche alors un code QR plus grand. Scanne-le avec le téléphone, ou copie le code, colle-le sur le
   téléphone sous **Code de l’ordinateur** et appuie sur **Suivant**. Le téléphone affiche le nom de l’ordinateur et un
   code de quatre groupes de cinq chiffres ; choisis comme ci-dessus et appuie sur **Associer**.
4. Seulement ainsi, l’ordinateur affiche aussi un code : si c’est celui du téléphone, appuie sur **Ils correspondent**.
   Sinon, appuie sur **Ils sont différents** : quelqu’un d’autre a peut-être lu son code QR, et rien ne lui est
   parvenu. Les discussions masquées ne s’associent que de cette façon, de l’intérieur, avec le code complet.

Une tablette Android, ou un autre téléphone sous Android ou Sailfish OS, s’associe aussi par contact, avec le NFC sur les deux. Sur la tablette, appuie sur **Associer un nouvel appareil**, puis **Associer autrement** et **Associer à mon téléphone** ; sur le téléphone, appuie sur **Associer un nouvel appareil** puis sur **Toucher les téléphones** sous **Tablette ou autre téléphone : touchez-les**, et tiens les deux dos à dos. Le téléphone prend le code de la tablette comme s’il l’avait scanné, et la suite se passe comme en 3 et 4 : vous comparez sur les deux le code de quatre groupes de cinq chiffres. Un ordinateur ou un navigateur garde le code QR.

Les discussions arrivent alors sur l’ordinateur, et après elles les messages choisis.

**Mes appareils :** **Appareils associés** s’ouvre sur **Mes appareils** : d’abord ce téléphone, puis chaque appareil associé sur sa propre carte, ouvert maintenant ou fermé depuis quand, avec un mot sur ce qui y est pareil. Touchez une carte pour sa page : une ligne pour chaque chose qui lui va (discussions et groupes, contacts, photos et fichiers, réglages{~, SMS, la Collection}{+, comptes des réseaux}), les interrupteurs de ce qui va, et **Sécurité et avancé** pour transférer à nouveau les messages{+, envoyer les comptes} et le dissocier. Une ligne dit **Pareil · 14:05** seulement une fois que l’appareil lui-même a dit qu’il a tout ce que le téléphone lui a envoyé, sans rien d’envoyé depuis ; jusque-là elle dit **Envoyé, pas encore confirmé**, et un appareil fermé le dit dès qu’il est ouvert. Un Erevos plus ancien que celui-ci ne le dit jamais : il montre seulement ce qui est parti. Sur un appareil associé, **Mes appareils** montre la même chose de lui-même, et le téléphone qui détient le compte.

Pendant la lecture de **Appareils associés** ou des réglages de confidentialité et sécurité, une petite roue l’indique ; si la lecture échoue, c’est
dit, avec **Réessayer**, et jamais les mots de l’erreur elle-même, qui pourraient nommer un fichier ou un réglage.

- Les **messages** des contacts arrivent sur les deux, et chacun ne les garde qu’une fois : un message qui arrive de
  nouveau dans les 30 jours (jusqu’à 2000 d’un même contact) n’est pas gardé de nouveau, même après avoir disparu ou
  avoir été supprimé là. Pour cela, chacun garde, pendant 30 jours, quels messages sont arrivés et quel jour, pas ce
  qu’ils disaient, y compris une fois qu’ils ont disparu ou ont été supprimés, et dans une sauvegarde faite
  entre-temps ; le téléphone le garde aussi pour un contact qui a associé un appareil. Ce que tu écris sur l’ordinateur
  va directement de lui à un contact sur cette version, une fois que celui-ci a écrit à l’ordinateur, et par le
  téléphone sinon : le téléphone l’affiche comme venant de toi, et le contact le reçoit du compte. Ce que tu écris sur
  le téléphone s’affiche aussi sur l’ordinateur. Les marques de lecture, les réactions, les épingles, les votes, la
  suppression sur les deux téléphones, les noms, les minuteurs, les apparences et les images des discussions, le fait
  d’apparaître hors ligne et l’acceptation des demandes vont dans les deux sens. Une étoile, ou une suppression sur **Ce
  téléphone**, faite sur le téléphone va aussi sur l’ordinateur ; faite sur l’ordinateur, elle reste là.
- **Téléphone éteint**, les contacts sur cette version joignent toujours l’ordinateur, et l’ordinateur les joint : ce
  qu’ils écrivent, ce qu’ils lisent et ce à quoi ils réagissent arrive, et ce que tu écris part. Si le téléphone reste
  éteint si longtemps que sa file d’attente sur le serveur se remplit (1000 messages), ce qu’ils écrivent et lisent
  atteint toujours l’ordinateur, un long message vocal en entier ; ce à quoi ils réagissent, ce qu’ils épinglent, ce
  pour quoi ils votent ou ce qu’ils suppriment, et leurs appels, ne passent pas avant que le téléphone soit de nouveau
  allumé. Pour les contacts sur des versions plus anciennes (leur ajout aussi) et les groupes, **le téléphone doit être allumé** et joindre le serveur : ce que l’ordinateur écrit
  entre-temps attend sur le serveur, et part une fois le téléphone revenu. Quelqu’un de nouveau dont le lien de contact vient de cette version, l’ordinateur
  l’ajoute aussi téléphone éteint : il commence lui-même la discussion, la personne voit ton compte comme une demande, et
  le téléphone l’ajoute aussi une fois allumé. Deux appareils associés ou plus se joignent
  aussi directement : téléphone éteint, chacun montre toujours ce que les autres écrivent, lisent et ce à quoi ils
  réagissent, et les changements qu’ils font aux contacts ; celui qui a manqué le premier message d’un autre en reçoit
  un nouveau un jour ou plus après. Un ordinateur resté éteint plus longtemps que le serveur ne garde les messages (14
  jours), ou qui a manqué le premier message d’un contact pour lui, reçoit quand même ce que ce contact écrit ensuite :
  son {=Erevos} recommence avec lui un jour ou plus après, puis de moins en moins souvent, jusqu’à ce qu’il réponde. Après
  qu’un contact t’a supprimé et ajouté de nouveau, l’ordinateur recommence aussi avec ses appareils.
- Les **photos et fichiers** qui arrivent restent sur le serveur jusqu’à ce que le téléphone et l’ordinateur les aient
  pris tous les deux ; ensuite le téléphone les y supprime. Ceux que l’ordinateur ne prend jamais partent quand il est
  dissocié, ou après 14 jours, comme tout ce qui n’est pas pris.
- **Discussion avec moi-même** est la même sur chaque appareil : une note, une photo, un fichier ou un message vocal
  écrit sur l’un va aux autres, de même qu’un rappel défini, changé ou vu et une note supprimée ; de deux changements
  d’une même note, c’est le plus récent qui reste. Ce qui a été écrit avant l’association part une fois, dans les deux
  sens, dès que les deux ont cette version. Un rappel s’affiche sur chaque appareil à son heure, et vu sur l’un il
  disparaît des autres. La photo ou le fichier d’une note part en copie sur le serveur, supprimée de là une fois prise,
  ou, pour deux appareils ou plus, laissée là jusqu’à son expiration (14 jours). Les notes des discussions masquées ne
  partent que dans leur propre association, plus bas.
- **Réglages :** la langue, l’apparence (le style, les couleurs, la taille du texte) et **Vu pour la dernière fois**
  sont les mêmes sur chaque appareil de l’espace : changées sur l’un, elles changent aussi sur les autres. Une photo
  derrière les écrans reste sur l’appareil où elle a été choisie, comme tout ce qui ne concerne qu’un appareil : mots
  de passe, codes PIN et code de panique, le délai du verrouillage, la vibration, le serveur et Tor,{~ les modules,} le
  nom de l’appareil. Un appareil qui doit garder les siens : **Réglages** → **Données et appareils** → **Appareils
  associés** → **Mêmes réglages sur tous les appareils** désactivé. Réactivé, il prend aussitôt ceux des autres. Les
  discussions cachées gardent les leurs.
- **Par Tor pour une discussion :** le réglage **Par Tor** dans les **Détails** d’une discussion Erevos est le même sur
  chaque appareil : activé ou désactivé sur l’un, il l’est sur tous. Sur un appareil sans Tor, comme l’application web,
  cette discussion n’envoie rien tant qu’il est activé. Un appareil sur une version plus ancienne ne le désactive
  jamais pour les autres. Voir [Par Tor](#tor).
- **Sur le même Wi-Fi :** le téléphone et un ordinateur sur le même Wi-Fi ou point d’accès (avec **Trouver Erevos sur le même Wi-Fi** activé) se donnent ce qui change directement là, sans internet aussi ; le serveur reçoit quand même sa copie,
  qui ne change alors plus rien. Seulement ceux de l’espace : les associations des discussions cachées passent par le
  serveur.
- Les **appels** sonnent sur le téléphone et sur l’ordinateur. Réponds sur l’un ou l’autre : l’autre cesse de
  sonner, et dit qu’on a répondu sur un autre appareil. Refuser un appel sur l’un le refuse sur les deux. Avec un
  contact sur cette version, l’ordinateur appelle et reçoit les appels lui-même, téléphone éteint aussi ; avec un
  contact sur une version plus ancienne, il appelle par le téléphone, qui ne doit rester allumé que pour établir
  l’appel. Dans les deux cas, l’appel lui-même passe directement entre l’ordinateur et le contact, chiffré entre eux.
- L’**envoi pour plus tard** marche aussi sur l’ordinateur. À un contact sur cette version, l’ordinateur le remet
  lui-même au serveur, avec une copie pour chacun de ses appareils : il part à son heure ton téléphone éteint, et
  arrive sur les siens son téléphone éteint ; à un contact sur une version plus ancienne, il passe par le téléphone.
  Chacun de tes appareils le montre comme programmé, et le supprimer sur l’un d’eux avant son heure l’annule partout.
- Les **groupes** sont aussi sur l’ordinateur, avec leurs messages, photos, fichiers et messages vocaux. Écris-y,
  réponds, réagis, vote, épingle, supprime tes propres messages pour tout le monde, ajoute et retire des membres,
  renomme un groupe ou quitte-le, là comme sur le téléphone : le téléphone le fait pour l’ordinateur, comme si c’était
  lui. Une photo ou un fichier que le téléphone garde va à l’ordinateur en copie sur le serveur, supprimée là une fois
  que l’ordinateur l’a prise. Ce que les membres font ensuite à un message (y réagir, voter, l’épingler, le supprimer
  pour tout le monde) s’affiche aussi sur l’ordinateur, comme une étoile ou une suppression sur **Ce téléphone** faite
  sur le téléphone. Un message que le téléphone n’a pas pu envoyer au groupe (un groupe fermé entre-temps, par exemple)
  s’affiche sur l’ordinateur comme **Pas envoyé par le téléphone**. Créer un groupe, les groupes publics et les appels
  de groupe restent sur le téléphone pour l’instant.
- **Les groupes restent sur** l’appareil de ton choix : sur le téléphone, sous **Réglages** → **Données et appareils** →
  **Appareils associés** → **Les groupes restent sur**, choisis **Ce téléphone** ou un ordinateur associé. Les clés des
  groupes vont alors là, jamais copiées, si bien que les groupes y fonctionnent téléphone éteint, et qu’on peut y en
  créer de nouveaux ; le téléphone et les autres appareils y écrivent par lui, il doit donc être allumé. Les membres ne
  voient rien de nouveau : toi, comme avant, dont les messages de groupe arrivent dans une autre file d’attente. Le
  déplacement demande les deux allumés et le serveur, et les groupes publics restent sur le téléphone (quitte-les
  d’abord). Pour dissocier cet ordinateur, ramène d’abord les groupes sur le téléphone. S’il est perdu, dissocie-le quand même : les
  groupes apparaissent alors comme quittés sur le téléphone. Un ordinateur avec un {=Erevos} plus ancien ne peut pas les garder.
- **Les discussions masquées et les seconds mots de passe** ne partent jamais avec l’association de l’espace : chacun
  s’associe à part, depuis l’intérieur. Pour un emplacement de discussions masquées : sur l’ordinateur, ouvre cet
  emplacement avec son PIN, neuf et vide comme le laisse un nouveau PIN ; il reçoit tout seul sa propre file d’attente sur le serveur, sur le même serveur que tes discussions ; puis appuie sur **Appareils associés** sous sa liste, et sur
  **Associer à mon téléphone**. Sur le téléphone, ouvre le même emplacement avec son PIN, appuie sur **Appareils
  associés** sous sa liste, et scanne le code de l’ordinateur avec l’appareil photo tant que l’emplacement reste ouvert,
  ou colle-le là ; puis comme plus haut. Un code affiché dans un emplacement n’associe qu’un emplacement, et celui d’un
  espace qu’un espace : lu par l’autre, il disparaît simplement, et **Associer à mon téléphone** recommence sur l’ordinateur. L’emplacement a
  alors sa propre association, avec ses propres clés et sa propre liste d’appareils, signée par son propre compte, si
  bien que ses contacts sur cette version écrivent directement à l’emplacement de l’ordinateur. Ses messages, contacts,
  groupes, appels, photos et fichiers et sa Discussion avec moi-même vont entre les deux emplacements comme ceux de
  l’espace entre appareils associés{+, et de même ses propres comptes Matrix, XMPP et Nostr, toujours, et à nouveau quand ils changent}. Rien de cela ne se voit dans l’espace, sur ses écrans ou sur ses
  appareils associés, et l’association de l’espace n’emporte jamais rien d’un emplacement : ce qu’un emplacement garde
  de son association est chiffré avec sa propre clé, parmi des valeurs faites pour rien pour les autres emplacements,
  dans un fichier de même taille qu’un emplacement soit associé ou aucun. L’association fonctionne tant que
  l’emplacement est ouvert, et fermé aussi si **Recevoir une fois fermées** est activé ; fermé sans cela, rien de lui ne
  se synchronise, et ce qui arrive attend sur le serveur (14 jours) jusqu’à ce qu’il s’ouvre, des deux côtés. Sur
  l’ordinateur, les nouveaux groupes et les appels de groupe restent sur le téléphone, une discussion ne peut pas être
  déplacée dans l’emplacement ni en sortir (déplace-la sur le téléphone), et un appel pris là-bas n’arrête la sonnerie
  du téléphone que tant que l’emplacement est ouvert sur le téléphone. Les discussions masquées écrivent aux appareils
  d’un contact sur cette version comme le font tes autres discussions, si bien que ceux-ci les reçoivent même avec le
  téléphone du contact éteint, et pour le contact elles ressemblent aux discussions d’un téléphone qui n’a jamais
  associé d’appareil. Une discussion déplacée dans les discussions masquées sur le téléphone quitte l’ordinateur.
  Déplacée dans les discussions masquées, ou hors d’elles vers tes discussions, une discussion n’écrit qu’au téléphone
  du contact, comme le fait un {=Erevos} plus ancien, jusqu’à ce qu’elle retourne là où elle a été créée : son {=Erevos} est
  prévenu d’abord, pour que ses appareils cessent d’écrire aux tiens, et il peut en déduire que la discussion a cessé de
  connaître les appareils associés : si elle lui avait donné la liste de tes appareils, qu’elle est partie dans les
  discussions masquées. Un espace qu’ouvre un second mot de passe ne s’associe que de l’intérieur, à des appareils à
  lui.
- **Transférer de nouveau les messages**, sur le téléphone, renvoie une période de l’historique, avec ses réactions,
  épingles, votes et étoiles ; ce que l’ordinateur a déjà n’est pas gardé deux fois. Quand une partie
  de l’historique s’est perdue en route, l’ordinateur dit **Certains messages plus anciens ne sont pas arrivés**, et
  comment les récupérer.
- [+] **Matrix, XMPP et Nostr** : chaque appareil associé les reçoit, et ils suivent les changements du téléphone : un compte déconnecté là-bas, ou remplacé par un autre, part aussi des appareils. L’ordinateur se
  connecte aux comptes Matrix et XMPP de cet espace et prend la clé de ses discussions Nostr, chacun comme un nouvel
  appareil à lui : le téléphone garde le sien. Pour un ordinateur déjà associé, appuie sur **Envoyer les comptes**
  sous lui, sur le téléphone. XMPP et Nostr arrivent d’eux-mêmes. Un serveur Matrix laisse rarement le téléphone
  connecter un nouvel appareil : l’écran **Appareils associés** de l’ordinateur le dit alors, et **Se connecter à
  Matrix** y ouvre Matrix avec l’identifiant déjà rempli, pour son mot de passe, une seule fois. Les clés du compte
  viennent du téléphone, donc ni clé de sécurité ni vérification par emoji ne sont nécessaires, et les messages
  d’avant s’ouvrent depuis sa sauvegarde des clés. Un ordinateur qui a déjà un compte à lui sur l’un d’eux le garde,
  et ce qui n’a pas pu arriver (faute de connexion, par exemple) est réessayé à chaque ouverture. Une fois dissocié,
  l’ordinateur se déconnecte des comptes qu’il a reçus. Un emplacement de discussions masquées associé à part donne
  ses propres comptes de la même façon, depuis ses propres **Appareils associés**, au même emplacement sur
  l’ordinateur : jamais ceux de l’espace, et ceux de l’espace ne vont jamais à lui. Chaque appareil se connecte en son
  propre nom, jamais avec une copie des clés du téléphone, qui serviraient alors deux fois et casseraient le
  chiffrement ; ainsi chacun peut être déconnecté seul, depuis les appareils du compte.
- [~] **Sur un ordinateur un moment** (Android) : quelques discussions de ce téléphone dans le navigateur d’un
  ordinateur qui n’est pas à toi, ou sur lequel rien ne doit rester. Rien n’est associé. Dans **Appareils associés**,
  touche **Sur un ordinateur un moment**, ouvre dans le navigateur de l’ordinateur l’adresse affichée là, et touche
  **Scanner le code** pour lire le code de cette page. Coche ensuite les discussions à montrer, active **Lecture
  seule** si personne ne doit écrire de là-bas, et touche **Montrer 1 discussion**. La page montre ces discussions
  comme elles sont sur le téléphone, et ce que tu y écris, le téléphone l’envoie. Le téléphone doit rester allumé ; il
  peut être verrouillé. Sur le même Wi-Fi, les deux se parlent directement ; sinon, ils se retrouvent au serveur
  d’appels à côté de ton serveur, avec un chiffrement entre les deux, et le téléphone demande d’abord le nombre de
  deux chiffres que montre la page : continue donc seulement si cet ordinateur est devant toi. La page a alors l’accès
  du téléphone à ce serveur d’appels, qui se termine tout seul en 12 heures au plus. Les discussions cachées, celles
  qui ont leur propre code PIN ou dont les captures d’écran sont bloquées, les demandes de message et ce qui se voit
  ou s’écoute une seule fois ne s’y affichent jamais, et les messages vocaux et les fichiers s’ouvrent seulement sur
  le téléphone. Cela se ferme après 10 minutes sans rien faire là-bas, au bout d’une heure au plus, dès que tu changes
  d’espace ou utilises le code de panique, depuis la page, avec **Fermer maintenant** sur le téléphone, ou depuis sa
  notification. Erevos ne laisse ni messages ni clés sur l’ordinateur, mais un ordinateur infecté peut garder ce qu’il
  a montré : choisis seulement ce qu’il te faut.
- [~] **SMS** : les SMS du téléphone peuvent aussi s’afficher sur les appareils, et y recevoir une réponse par le
  téléphone, une fois que tu l’actives sous **Réglages** → **Téléphone et SMS** → **SMS** → **Aussi sur mes appareils
  associés**, voir [SMS](#sms).
- **Dissocier**, sur le téléphone, coupe un appareil sur-le-champ : plus rien ne lui est envoyé, et rien de ce qu’il
  envoie n’est pris. Les contacts sur cette version sont prévenus la prochaine fois que le téléphone joint le serveur :
  ils cessent de lui écrire, et ne prennent plus rien de lui. C’est ainsi qu’on coupe un ordinateur perdu. S’il est
  allumé, il est prévenu, et les discussions du compte le quittent. Sur l’ordinateur, **Dissocier cet appareil** fait la
  même chose de là-bas.
- **Jusqu’à quatre** appareils s’associent à un téléphone. Une sauvegarde n’emporte pas les associations, mais après
  en avoir restauré une sur un autre téléphone, ce téléphone demande à chaque appareil qui est encore à toi de
  s’associer de nouveau, d’un appui sur chacun, voir [Sauvegardes](#backup). Là où Erevos a un verrou par mot de passe, la liaison demande d’abord le mot de passe de l’espace, aussi par la voie rapide ; elle dit ce qu’elle remet, et n’apporte aucun message sauf si tu en choisis davantage.
- **Un mot pour chaque appareil :** dans **Appareils liés** sur le téléphone, chaque appareil montre **Détient le
  compte** (ce téléphone), **De confiance** (lié), **En attente** (Ils correspondent pas encore touché dessus) ou
  **Délié**, avec le jour. **J’ai perdu un appareil** dit, avant que tu touches **Délier maintenant**, ce qui se fait
  tout de suite et ce qui ne se fait pas : ce qu’avait un ordinateur perdu reste dessus, derrière son propre PIN,
  jusqu’à ce qu’il se connecte, et Erevos ne peut pas reprendre des clés qu’un appareil a déjà. Sur un ordinateur,
  **J’ai perdu mon téléphone** dit ce qui marche encore sans le téléphone et quoi faire : restaure ta sauvegarde sur un
  nouveau téléphone, et demande de relier seulement les appareils que tu as en main.
- **Ce qui leur parvient :** sous les appareils, le téléphone montre ce que reçoivent les appareils liés : discussions,
  groupes, contacts, fichiers et marques de lecture{~, et la **Collection** et les **SMS** quand tu les touches}. Les
  discussions cachées se lient à part, et le PIN, l’empreinte, les autorisations et LoRa restent sur chaque appareil. Pendant que les messages arrivent, **Appareils associés** sur l’ordinateur dit **Récupération de tes messages…** avec le nombre arrivé jusqu’ici, et tu peux l’utiliser en attendant ; là, **Pareil sur les deux** dit ce qui va dans les deux sens, et si le téléphone n’a pas donné signe de vie depuis 45 minutes, une carte dit ce qui marche encore sans lui.

## Sur un iPhone, depuis le navigateur {#iphone}

Erevos n’a pas d’appli dans l’App Store. Sur un iPhone, il fonctionne comme une app web, ajoutée à l’écran d’accueil
depuis Safari, sans compte Apple. Il discute par un serveur, chiffré de bout en bout comme sur le téléphone, et garde ses
contacts, ses messages et ses réglages scellés de la même façon, dans le stockage de Safari pour l’app.

1. Ouvre dans **Safari** l’adresse du serveur Erevos qu’on t’a donnée. Erevos montre comment l’ajouter : appuie sur
   **Partager** (sur iOS 26, sous **•••**), puis sur **Sur l’écran d’accueil**, puis ouvre Erevos depuis l’écran
   d’accueil. Il faut iOS 17 ou plus récent.
2. Dans Erevos, ouvre **Réglages** → **Confidentialité et sécurité** → **Cette app web** et compare l’empreinte de la
   clé de publication avec celle qu’on t’a donnée avec l’adresse, caractère par caractère. Si elle diffère, supprime
   l’app et préviens celui qui t’a donné l’adresse.
3. Configure un verrou par mot de passe (dans Erevos, **Réglages** → **Confidentialité et sécurité** → **Verrou et
   second mot de passe**). Sur le web, c’est ce qui compte le plus : voir plus bas.
4. Configure le serveur et ajoute des contacts comme sur le téléphone, voir [Discuter par un serveur](#relay).

> **Ne supprime jamais Erevos de l’écran d’accueil, ni ses données dans le navigateur, pour le mettre à jour : ses
> contacts, ses messages et ses réglages partent avec lui, et seule une sauvegarde les ramène.** Il se met à jour tout
> seul, voir [Mises à jour](#updates).

**Comment il se vérifie lui-même.** Une app web est du code qu’envoie le serveur, donc un serveur piraté, ou qui en
reçoit l’ordre, pourrait envoyer du code modifié. Erevos ne prend pas ce code sur parole :

- La première fois qu’il s’ouvre, il récupère son code avec une liste de chaque fichier et de son empreinte, signée avec
  la clé de publication, que seule la personne qui fait les versions détient ; le serveur ne l’a pas. Il vérifie la
  signature et chaque fichier, les garde sur l’iPhone, et à partir de là n’exécute que ceux-là. Le serveur ne peut pas
  les changer.
- Une mise à jour n’est prise que si elle est signée avec la même clé et plus récente que celle en usage ; elle démarre
  à la prochaine ouverture d’Erevos. Une mise à jour non signée ou plus ancienne est refusée, et Erevos le dit.
- Qui le veut peut vérifier le serveur : \`node pwa/release.mjs verify https://<address>\` vérifie la signature et
  chaque fichier que le serveur distribue, et \`scripts/reproduce-web.sh <version> https://<address>\` reconstruit cette
  version depuis son code source et vérifie que chaque fichier en ressort identique.

**Ce qui reste.** Ce sont de vraies limites ; connais-les :

- **La première fois** que tu l’ouvres, tu fais confiance au serveur : c’est lui qui envoie la partie de vérification.
  L’étape 2 est la façon d’en repérer une mauvaise.
- **La partie de vérification elle-même** (le service worker) est récupérée de nouveau par Safari au moins une fois par
  jour, et Safari peut la remplacer sans demander à Erevos. Erevos vérifie alors la nouvelle par rapport à la version
  signée et te prévient (**Erevos a été falsifié**), mais un serveur qui sait s’y prendre pourrait contourner cette
  vérification. Si tu vois l’avertissement, n’ouvre plus Erevos depuis ce serveur tant que ce n’est pas expliqué. Avec
  un verrou par mot de passe, tes discussions restent scellées.
- **Pas de Bluetooth ni de liaison à proximité**{~, et pas de SMS} : Safari ne les permet pas.
- **Seulement quand il est ouvert :** iOS arrête les apps web en arrière-plan, donc les messages arrivent quand tu
  ouvres Erevos ; ils attendent sur le serveur jusque-là.
- **Les appels** sonnent tant qu’Erevos est ouvert, avec une sonnerie à lui : deux courtes toutes les 3 secondes. Safari
  ne la laisse sonner qu’une fois que tu as touché Erevos depuis son ouverture, et pas avec l’iPhone en mode silencieux.
  Erevos fermé, un appel ne sonne pas : seule la notification « Appel » s’affiche, si les notifications sont activées.
  Apple ne permet rien de plus à une app web ; pour sonner comme un téléphone, il faudrait une app de l’App Store.
- Les **notifications** quand Erevos est fermé sont désactivées tant que tu ne les actives pas : dans Erevos,
  **Réglages** → **Notifications** → **Notifications quand l’app est fermée** → **Activer** (iOS 16.4 ou plus récent,
  depuis l’écran d’accueil). Quand des messages arrivent, ou qu’un appel sonne, ton serveur envoie un push par Apple, et
  Erevos affiche combien de messages sont arrivés depuis la dernière fois que tu l’as ouvert (**3 nouveaux messages**),
  ou **Appel** quand seul un appel a sonné, dans la langue de l’app, rien de plus. Le nombre est chiffré pour ton
  iPhone : Apple voit quand quelque chose arrive pour ton iPhone, et qu’il utilise {=Erevos}, jamais quoi ni de qui. Avec
  un serveur ou l’{=Erevos} d’un expéditeur antérieur à la version 2.0.0, ou un message que d’autres téléphones ont porté
  jusqu’au serveur, il n’y a pas de nombre : Erevos affiche **Nouveau message**, ou **Nouveaux messages** une fois que
  d’autres sont arrivés, jusqu’à ce que tu l’ouvres. Elles sont propres à chaque espace, jamais pour les discussions
  masquées, et ton serveur doit être configuré pour les envoyer. Elles arrivent aussi pour la file d’attente propre à
  chaque contact : ton serveur a alors une seule adresse de push pour toutes les files d’attente de tes contacts, et
  Apple reçoit un push pour chaque contact qui a écrit, à 15 secondes d’intervalle, donc d’une telle série il peut
  deviner combien ont écrit en même temps, jamais qui. L’icône d’Erevos sur l’écran d’accueil affiche alors aussi un
  nombre : les messages non lus de l’espace que tu avais ouvert, dont le nombre reste une fois Erevos fermé, et ceux
  arrivés depuis (ce qui est arrivé sans nombre compte pour un), jamais ceux d’une discussion masquée. **Réglages** →
  **Notifications** → **Nombre sur l’icône** le désactive. Les notifications passent par le service push d’Apple, celui
  de Google (Chrome, ainsi qu’Edge sur Android, Brave et Opera), celui de Mozilla (Firefox) et celui de Microsoft (Edge
  sur Windows) : un navigateur qui en utilise un autre ne peut pas les activer, sauf si la personne qui gère ton serveur
  autorise son service push. Chaque espace qui les active a sa propre adresse push, donc aucun serveur ne reçoit jamais
  celle d’un autre espace, et l’adresse ne relie pas tes espaces entre eux. Pour cela, chacun de ces espaces a son
  propre service worker dans le navigateur : qui peut voir les réglages du navigateur peut les compter, et donc combien
  d’espaces ont les notifications activées. Une demande de message de quelqu’un de nouveau, par ton lien de contact,
  peut ne s’afficher qu’à l’ouverture d’Erevos. Le nombre sur l’icône s’affiche aussi sur un Mac avec « Ajouter au Dock
  » de Safari, et dans l’app web installée depuis Chrome ou Edge sous Windows, macOS ou ChromeOS. Aucune bannière
  **Nouveau message** ne s’affiche par-dessus Erevos tant qu’il est ouvert à l’écran. L’écran **Notifications quand
  l’app est fermée** dit quand le navigateur ou le téléphone ne les autorise pas et, après que tu les as désactivées,
  quand ton serveur n’a pas encore pu être prévenu et peut encore en envoyer : Erevos le lui dit dès qu’il peut
  l’atteindre. Quand le navigateur change d’adresse push, ou que son service push la laisse tomber, Erevos donne tout
  seul la nouvelle à ton serveur quand il revient à l’écran.
- **Vérifier les notifications**, à côté de **Désactiver** une fois qu’elles sont activées, redonne à ton serveur
  l’adresse push pour l’espace, ses contacts et ses groupes, et dit si cet appareil autorise les notifications et a
  une adresse push, et pour combien d’entre eux ton serveur l’a prise, avec l’heure de la vérification ; jamais
  l’adresse elle-même. Quand une notification n’est pas venue, cela montre s’il manque quelque chose à l’iPhone ou au
  serveur, et répare ce qui peut l’être.
- **Autorisations :** dans Erevos, **Réglages** → **Général** → **Autorisations** montre ce que le navigateur permet à
  Erevos : s’il fonctionne depuis l’écran d’accueil, les notifications quand l’app est fermée (nécessaires une fois que
  cet espace les a activées), le micro pour les appels, l’appareil photo pour les appels vidéo, et si le navigateur
  garde les données d’Erevos pour de bon. Sans cela, Safari peut effacer les données quand l’iPhone manque de place,
  donc une sauvegarde est le filet de sécurité. Chacune dit pourquoi, avec un bouton qui pose la question propre au
  navigateur ; là où le navigateur ne demande plus, il dit où se trouve le réglage (**Réglages → Notifications →
  Erevos**, ou **Réglages → Apps → Safari → Micro**). Il ne fait que lire ce que dit le navigateur. Un navigateur ne
  laisse pas Erevos lire l’économie de batterie ni le mode Économie d’énergie, donc ils n’y sont pas. Après chaque
  nouvelle version signée, il s’ouvre de lui-même quand il manque quelque chose dont les messages, les appels ou les
  données ont besoin. Dans un autre navigateur (Chrome, Firefox), c’est pareil, avec les réglages de ce navigateur.
- Les **sauvegardes** se font à la main : **Créer une sauvegarde** enregistre la sauvegarde et ses fichiers par la feuille de partage
  (Fichiers, iCloud Drive ou une autre app). Un navigateur ne livre un fichier qu’après un appui, donc il n’y a pas de
  sauvegardes automatiques.
- Les **messages vocaux** enregistrés sur un iPhone sont en AAC ; ils se lisent partout.
- **Apple** fait Safari et pourrait le changer, comme pour n’importe quelle app sur un iPhone.

## Sur Sailfish OS {#sailfish}

Sur un téléphone Sailfish OS, Erevos est une appli à part entière : la même app que dans le navigateur, affichée par le
moteur de navigateur propre à Sailfish dans une fenêtre Sailfish, avec son code installé avec l’appli et non récupéré
depuis un serveur. Il discute par un serveur, chiffré de bout en bout comme sur le téléphone, et garde ses contacts, ses
messages et ses réglages scellés de la même façon.

1. Autorise les applis venant d’ailleurs que du Jolla Store : **Paramètres → Logiciels non fiables → Autoriser les
   logiciels non fiables**.
2. Copie \`erevos-sailfish-aarch64.rpm\` sur le téléphone (Téléchargements) et appuie dessus dans **Fichiers**, puis sur
   **Installer**. Depuis un terminal (mode développeur), c’est \`pkcon install-local erevos-sailfish-aarch64.rpm\`. Il
   faut Sailfish OS 5 dans sa version 64 bits (aarch64).
3. Configure un verrou par mot de passe (dans Erevos, **Réglages** → **Confidentialité et sécurité** → **Verrou et
   second mot de passe**). Voir plus bas pourquoi c’est important ici.
4. Configure le serveur et ajoute des contacts comme sur le téléphone, voir [Discuter par un serveur](#relay).

- **Ce que seul Android fait :** Bluetooth, Wi-Fi Aware, Wi-Fi Direct{~, LoRa et les SMS| et LoRa}. Le même Wi-Fi marche ici aussi,
  comme sur un ordinateur : voir [Discuter avec un téléphone à proximité](#nearby). Le pare-feu de Sailfish OS laisse
  déjà entrer son port, le 47905 : seul un pare-feu que vous avez durci vous-même demande une règle pour lui. Le reste
  est pareil : les espaces et le second mot de passe, les discussions masquées, les messages vocaux, les discussions
  importées et les sauvegardes.
- **Où il garde les choses :** dans \`~/.local/share/erevos\` sur le téléphone, scellé comme sur le téléphone. Sailfish
  n’a pas de trousseau pour les applis, donc le magasin de clés y est gardé tel quel, lisible par ton utilisateur, et
  donc par toute appli qui tourne en ton nom : c’est le verrou par mot de passe qui le scelle.
- Les **sauvegardes** vont dans \`Documents/Erevos\` sur le téléphone, à la main ou chaque jour ; copie-les de là sur
  une carte mémoire ou un autre appareil. **Enregistrer** met une photo ou un fichier dans Téléchargements.
- Les **appels** sonnent tant qu’Erevos est à l’écran, avec une sonnerie à lui : deux courtes toutes les 3 secondes,
  et le téléphone vibre là où il le peut, jusqu’à ce que l’appel soit décroché ou se termine. Un appel qui arrive avant
  que tu aies touché Erevos depuis son ouverture peut s’afficher sans son.
- **Pendant qu’il est fermé :** avec un espace ouvert, un petit assistant d’Erevos attend sur le serveur tant qu’Erevos
  n’est pas à l’écran ou est fermé, et ne prend rien. Une notification dit seulement combien de messages sont arrivés,
  jamais de qui ni quoi, et un appel sonne avec la sonnerie du téléphone, comme son profil la règle, 45 secondes au
  plus ; un appui sur l’une ou l’autre ouvre Erevos. Les discussions cachées ne disent rien alors. Verrouiller
  l’espace l’arrête, et après un redémarrage du téléphone il n’attend de nouveau qu’une fois qu’Erevos a ouvert
  l’espace. Comme le reste d’Erevos ici, il passe en direct, sans Tor. Chaque attente réveille le téléphone environ
  une fois par minute, comme sur Android.
- **Testé jusqu’ici** sur le moteur de navigateur de Sailfish (Gecko 91) sur un ordinateur, en discutant avec un
  navigateur par un serveur. Le même Wi-Fi a été vérifié face à celui de l’ordinateur, sur un ordinateur. Pas encore sur
  un téléphone Sailfish.

## Mises à jour {#updates}

Erevos ne demande les mises à jour à GitHub que quand tu appuies sur le bouton, comme dans Fasouli : une
vérification régulière dirait à GitHub, chaque jour, que ce téléphone ou cet ordinateur a {=Erevos}. Sur Android, il te
prévient aussi quand une nouvelle version sort, sans demander à GitHub, comme le dit **Prévenu quand une nouvelle
version sort** plus bas. Pour mettre à jour :

1. Ouvre **Réglages** → **Général** → **Mises à jour** (ou **Rechercher des mises à jour** en bas du premier écran de ce
   guide). Il montre la version que tu as, par exemple **Erevos 2.0.0**.
2. Appuie sur **Rechercher des mises à jour**. GitHub voit alors l’adresse internet de cet appareil, rien d’autre ; sur
   Android, le serveur de l’app web aussi, qui garde la signature de la mise à jour par l’ordinateur des versions. Tant
   que tout dans l’espace passe par Tor (**Tout** sous Tor), Erevos ne vérifie pas, puisque cela contournerait Tor.
   Avec **Par Tor** activé, sur cet écran (désactivé tant que tu ne l’actives pas), il interroge uniquement le serveur
   de l’appli web, par Tor, et non GitHub : GitHub n’est pas interrogé et rien ne voit l’adresse. C’est plus lent, et
   cela attend pendant le démarrage de Tor ; et cela marche aussi tant que tout dans l’espace passe par Tor.
3. Quand il y a une nouvelle version : sur Android, appuie sur **Installer**. Elle se télécharge, est vérifiée par
   rapport à la version publiée (sa taille et son SHA-256), et l’installateur d’Android s’ouvre : appuie sur
   **Installer** là aussi. À partir d’Android 14, Android demande seulement s’il faut l’installer, Erevos se ferme, et
   une notification dit quand la nouvelle version est là ; les appels sur l’écran de verrouillage restent comme tu les
   as réglés. Avec la calculatrice à la place d’Erevos, ou si les notifications d’Erevos sont désactivées, aucune ne
   vient : rouvre Erevos un peu plus tard. Si tu quittes Erevos avant qu’Android demande, il demande à ton retour. Erevos ne la propose qu’une fois que l’ordinateur des versions, qui garde sa clé hors
   ligne, a signé cette compilation et son SHA-256 : quelqu’un qui aurait pris le contrôle du compte GitHub ne
   pourrait pas, à lui seul, faire installer un APK à lui. D’ici là, il dit que la version est sortie mais pas encore
   signée. Quand le serveur de l’app web est injoignable, il le dit, avec la raison, et quand la signature là-bas ne
   correspond pas, il le dit : dans les deux cas, rien ne s’installe. Un téléchargement dont la connexion n’apporte
   plus rien pendant un moment reprend de lui-même depuis le début, trois fois en tout ; ensuite Erevos le dit, et
   rien ne s’installe. La première fois, Android demande d’autoriser l’installation d’applis depuis Erevos. Sur un
   ordinateur et sur Sailfish OS, **Ouvrir la page de téléchargement** ouvre la page des versions : prends le fichier
   qu’Erevos nomme, celui du paquet que tu as, et mets à jour comme dans le tableau ci-dessous.
   Par Tor, une nouvelle version est signalée, mais elle ne se télécharge pas ici, car son paquet est plus gros que ce
   que le Tor d’Erevos accepte : désactive **Par Tor** un instant pour l’installer, ou télécharge-la depuis la page
   des versions dans Tor Browser.

[~] **L’app web** (sur un iPhone, ou dans un navigateur) se met à jour toute seule : une nouvelle version signée
démarre la prochaine fois qu’Erevos s’ouvre, et **Réglages** → **Confidentialité et sécurité** → **Cette app web** →
**Chercher une mise à jour** cherche tout de suite. **Ne supprime jamais Erevos de l’écran d’accueil, ni ses données
dans le navigateur, pour le mettre à jour : ses contacts, ses messages et ses réglages partent avec lui, et seule une
sauvegarde les ramène.**

Une version comme **4.0.0-rc.1** est une version de test avant la 4.0.0 (une version candidate) : elle s’installe et
se met à jour comme les autres, et la 4.0.0 vient après elle.

### Erevos, Erevos+ ou Erevos Lite, et bêtas {#update-channel}

Sur Android, **Mises à jour** indique aussi quelles versions sont proposées à ce téléphone :

- **Prochaine mise à jour**: **Erevos Lite** (les discussions et appels propres à Erevos, rien d'autre ; versions
  3.2.x), **Erevos** (ses propres discussions, le Téléphone, les SMS et la Collection ; versions 3.0.x) ou **Erevos+**
  (tout cela, avec Telegram, Messenger, Signal, Session, Matrix, XMPP et Nostr ; versions 3.1.x). Au début, celle que
  tu as est choisie. Chacune est une app à part, avec ses propres données, donc en choisir une autre est un passage,
  pas une mise à jour : **Rechercher des mises à jour** la trouve et demande **Passer à …**. Cet Erevos fait alors une
  copie de tout, chiffrée, ici sur le téléphone (chaque espace, avec ses contacts, messages et réglages{~, et les fichiers de la Collection, même tenue hors des sauvegardes, sauf si son serveur WebDAV les a tous entiers}), et Android
  installe l'autre app à côté de celle-ci, si elle n'y est pas déjà. Ouvre-la dans la journée : elle demande s'il faut
  reprendre tes discussions, et les prend ; rien ne quitte le téléphone. Les espaces s'ouvrent ensuite avec leurs mots
  de passe, comme après toute restauration. Les SMS et appels du téléphone restent dans le téléphone : fais de la
  nouvelle app l'app SMS et téléphone, si tu t'en sers. Dès que le passage est fait, l'ancienne app ne reçoit et
  n'envoie plus rien et ne montre que le passage, pour qu'aucun message n'y reste que la nouvelle n'ait pas ;
  **Annuler le passage** la rouvre comme avant. Si la question d'Android ne s'est pas affichée ou si tu as dit non, **Installer** là redemande.
  Une fois repris par la nouvelle, l'ancienne propose **Tout supprimer
  ici** et **Désinstaller** ; un passage non repris dans la journée est supprimé, et l'ancienne app s'ouvre comme
  avant. Une nouvelle app déjà configurée demande aussi, et ce qu'elle reprend prend la place de tout ce qu'elle a. Le
  passage demande de la place libre sur le téléphone pour une copie de tout : Erevos le dit avant s'il n'y en a pas
  assez. La version F-Droid n'a pas **Rechercher des mises à jour** et ne peut donc pas commencer un passage : utilise
  plutôt les [Sauvegardes](#backup).
- **Versions bêta** : désactivé, seules les versions normales sont proposées. Activé, les bêtas aussi (comme
  **7.0.1-beta.1**) : elles sortent d’abord, pour essayer, et peuvent avoir des problèmes. Une bêta l’a activé au
  début. Désactivez-le pour quitter les bêtas : la prochaine version normale avec un numéro de build supérieur à la
  bêta que vous avez s’installe par-dessus et garde tout, sans désinstaller.

Erevos+ nécessite Android 8.0 ou plus récent : sur un téléphone plus ancien, il ne peut pas être choisi, et le
téléphone reste sur Erevos.

L’avis d’une nouvelle version suit le même choix. L’ordinateur des versions signe chaque édition et ses bêtas à part,
si bien que l’une ne s’installe jamais comme une autre.

### Nouveautés {#whats-new}

**Réglages** → **Général** → **Nouveautés** (aussi **Nouveautés** dans **Mises à jour**) dit en bref ce que chaque
version a changé, la plus récente d’abord, sous son seul numéro ; la version que tu as indique **Cette version**. Chaque
version ajoute la sienne. Le CHANGELOG du code source raconte chaque changement en entier.
Chaque version, là-bas comme ici, dit d’abord ce qui change **Pour toi**, ce que tu vois et utilises, puis ce qui a
changé **Sous le capot** : corrections, vitesse, batterie et sécurité à l’intérieur.

Après une mise à jour, la première fois qu’Erevos s’ouvre, une ligne d’Erevos au-dessus des discussions le dit : un
toucher ouvre **Nouveautés**, **✕** la ferme. **Après une mise à jour** → **Ne rien dire** dans **Nouveautés** la coupe.
Une nouvelle installation ne dit rien.

### Prévenu quand une nouvelle version sort {#release-notice}

Sur Android, une fois par jour, Erevos demande au serveur de LPHL si une nouvelle
version est sortie. Quand c’est le cas, **Erevos** s’affiche en haut des discussions, épinglé, avec son icône : **Erevos
3.3.0 est sorti. Touche pour voir les nouveautés et mettre à jour.**, marqué jusqu’à ce que tu l’ouvres, et une
notification dit aussi **Erevos 3.3.0 is out**. Appuie sur l’un ou l’autre pour **Mises à jour**, puis sur
**Rechercher des mises à jour**. Il disparaît une fois que tu as cette version.

- **Seulement une fois signée :** elle ne compte qu’une fois que l’ordinateur des versions a signé à la fois la
  compilation et son nom, la même signature qui permet à **Mises à jour** de l’installer. Elle arrive donc une fois que
  cette version peut être installée, et le serveur seul ne peut pas en inventer une.
- **Seulement sur le serveur de LPHL :** un espace ne demande que tant qu’il utilise le serveur de LPHL et n’envoie pas
  tout par Tor (**Tout** sous Tor) : le serveur ne voit alors rien qu’il ne voie déjà. Un espace sur un autre serveur, ou
  sans serveur, ne demande rien ; là, **Rechercher des mises à jour** te le dit.
  L’interrupteur **Par Tor** de **Mises à jour**, un pour cette notification et pour **Rechercher des mises à jour**,
  sur ce téléphone seulement, la fait demander par Tor : le serveur ne voit alors pas l’adresse du téléphone, et un
  espace qui envoie tout par Tor demande aussi. Une nouvelle version est signalée, mais ne s’installe qu’avec
  l’interrupteur désactivé.
- **Pour la désactiver :** **Réglages** → **Général** → **Mises à jour** → **Me prévenir quand une nouvelle version
  sort**.
- Elle fonctionne à partir de la version qui l’a : celle d’avant ne dit rien. Pas dans la compilation F-Droid, que
  F-Droid met à jour.

**Pourquoi :** pour que personne n’ait à regarder sur GitHub, une par une, chaque nouvelle version, et que GitHub
n’apprenne jamais quels téléphones ont Erevos : le serveur interrogé est celui auquel le téléphone parle déjà, et ce
qu’il dit ne compte qu’avec la signature de l’ordinateur des versions, gardée hors ligne.

La suite de cette section sert à mettre à jour à la main.

**Où sont les nouvelles versions :** sur la page des versions d’Erevos,
\`https://github.com/azzinder/erevos-releases/releases\`. La plus récente est en haut, par exemple **Erevos 2.0.0**,
avec un fichier pour chaque système. Les cinq plus récentes y restent.

**Vérifie le fichier** si tu peux, sur un ordinateur : chaque version a \`SHA256SUMS\`, et dans le dossier des fichiers
téléchargés, \`sha256sum -c --ignore-missing SHA256SUMS\` doit dire **OK** pour chacun.

**Fais d’abord une sauvegarde** (**Réglages** → **Données et appareils** → **Sauvegardes** → **Créer une sauvegarde**),
voir [Sauvegardes](#backup). Une mise à jour garde tout, mais une sauvegarde coûte une minute et couvre toute surprise.

| Sur | Comment mettre à jour |
| --- | --- |
| **Android** | **Réglages** → **Général** → **Mises à jour** → **Rechercher des mises à jour** → **Installer**, ou à la main : ouvre la page des versions sur le téléphone, appuie sur \`erevos-android.apk\`, puis sur **Installer**. Il s’installe par-dessus celui que tu as et garde tout. Autorise une fois l’installation depuis le navigateur, quand Android le demande. |
| **Linux, basé sur Arch** | \`sudo pacman -U erevos-linux-x86_64.pacman\` |
| **Linux, AppImage** | Remplace l’ancien \`erevos-linux-x86_64.AppImage\` par le nouveau et rends-le exécutable. |
| **macOS** | Ouvre \`erevos-macos.dmg\` et fais glisser Erevos dans Applications, **Remplacer**. Ensuite, autorise-le de nouveau sous **Réglages Système → Confidentialité et sécurité → Ouvrir quand même**. |
| **Windows, installé** | Ferme Erevos et lance le nouveau \`erevos-windows-x64-setup.exe\` : il s’installe par-dessus celui que tu as. Windows peut de nouveau avertir : **Informations complémentaires**, puis **Exécuter quand même**. |
| **Portable, Windows et Linux** | Dans Erevos : **Réglages** → **Général** → **Mises à jour** → **Rechercher des mises à jour** → **Mettre la clé à jour**. Elle télécharge la nouvelle version sur la clé, pour Windows et Linux ensemble, ne la prend que si la clé de publication l’a signée, et se rouvre en nouvelle version ; le dossier \`data\` reste tel quel. Ou à la main : ferme Erevos, décompresse le nouveau \`erevos-portable-x64.zip\` et déplace le dossier \`data\` de l’ancien dossier Erevos dans le nouveau. Le \`.exe\` portable des versions précédentes gardait ses données sur l’ordinateur, dans \`%APPDATA%\\Erevos\` : lance plutôt \`erevos-windows-x64-setup.exe\`, qui les y trouve, ou fais une sauvegarde et restaure-la dans la nouvelle appli portable. |
| **Sailfish OS** | Appuie sur \`erevos-sailfish-aarch64.rpm\` dans **Fichiers**, puis sur **Installer**, ou \`pkcon install-local erevos-sailfish-aarch64.rpm\`. |
| **iPhone, navigateur** | Rien à faire : l’app web prend d’elle-même une nouvelle version signée quand elle s’ouvre, voir [Sur un iPhone](#iphone). |

- **Les contacts, discussions et réglages restent** sur chaque système : ils vivent dans le dossier propre d’Erevos, pas
  dans l’appli.
- **Android, la première fois depuis la page des versions :** un Erevos compilé sur un ordinateur pour des tests est
  signé avec une autre clé, et Android refuse de s’installer par-dessus (**Application non installée**). Fais une
  sauvegarde, désinstalle {=Erevos}, installe celui de la page des versions et restaure la sauvegarde. Après cela, chaque
  mise à jour s’installe par-dessus.
- **{=Erevos} depuis F-Droid**, une fois qu’il y sera, est mis à jour par F-Droid : ses **Mises à jour** montrent la
  version et le disent, sans **Rechercher des mises à jour**. Il est signé avec la même clé que l’Erevos de la page
  des versions : F-Droid recompile chaque version depuis son code et ne distribue le fichier signé de la page des
  versions que si sa propre compilation en sort identique. Ainsi chacun s’installe par-dessus l’autre, et tout reste :
  pour passer de l’un à l’autre, installe l’autre, de la même version ou d’une plus récente. Celui de F-Droid n’a ni
  **Rechercher des mises à jour**, ni **Depuis un téléphone proche**, ni sauvegardes vers Google Drive : en passant à
  lui, cela s’arrête, et revient avec l’autre.
- **Jamais plus ancien :** n’installe pas une version plus ancienne par-dessus une plus récente. Ses données peuvent
  être sous une forme que l’ancienne ne sait pas lire. Restaure plutôt une sauvegarde faite avec cette version plus
  ancienne.
- **Une version à laquelle manque ton système** le dit dans ses notes : cette compilation a échoué, alors prends la
  version d’avant.

## Erevos vers un téléphone proche {#give-app}

Sans internet, un téléphone Android avec {=Erevos} peut le donner à un téléphone à côté, dans **Réglages** → **Général**
→ **Donner Erevos à un téléphone proche** (aussi dans **Mises à jour**). Les deux téléphones doivent être sur le même
Wi-Fi, ou l’autre sur le point d’accès de celui-ci : activez d’abord le point d’accès dans les réglages d’Android.

1. **Sur le téléphone qui donne :** touchez **Démarrer**. Un code QR s’affiche, avec la taille du paquet, et dessous
   les adresses à taper plutôt dans un navigateur.
2. **Sur un téléphone sans {=Erevos} :** scannez le code avec son appareil photo. Son navigateur ouvre une page, servie
   par le téléphone qui donne, avec **Télécharger Erevos** : téléchargez-le et ouvrez le fichier, et Android
   l’installe. La première fois, Android demande d’autoriser l’installation d’apps depuis ce navigateur. La page
   montre le SHA-256 du paquet et celui de son certificat : ils doivent être ceux que montre le téléphone qui donne
   sous **À comparer**.
3. **Sur un téléphone avec un {=Erevos} plus ancien :** ouvrez plutôt **Réglages** → **Général** → **Mises à jour** →
   **Depuis un téléphone proche** et photographiez le code. Erevos télécharge le paquet et n’ouvre l’installateur
   d’Android que si son SHA-256 est celui du code, que c’est Erevos, signé du même certificat que l’Erevos qui s’y
   trouve, et plus récent.

- **Combien de temps :** le téléphone qui donne le sert tant que son écran s’affiche, dix minutes au plus, et s’arrête
  plus tôt avec **Arrêter**. Il ne répond qu’à une adresse aléatoire que personne ne devine, qu’aux téléphones de son
  propre réseau, et rien d’autre que le paquet et sa page : aucune conversation, aucun contact ni réglage ne part avec.
- **Ce qu’il ne peut vérifier pour vous :** le navigateur ne fait que télécharger. Un téléphone avec un Erevos modifié
  montrerait son propre certificat ; dès que vous avez internet, comparez donc le certificat avec celui du site ou de
  la page des versions d’Erevos. Erevos lui-même, dans **Mises à jour**, refuse un paquet signé autrement.
- **Pas depuis un magasin :** un {=Erevos} installé en plusieurs parties, comme le font certains magasins, ne peut pas
  être donné en entier et le dit. L’{=Erevos} de F-Droid, signé avec la même clé, se donne comme n’importe quel autre,
  mais le dit sur son écran et sur la page : sur l’autre téléphone aussi, seul F-Droid le mettra ensuite à jour, et un
  Erevos là-bas qui ne vient pas de F-Droid demande avant de l’installer. L’Erevos de F-Droid ne prend rien dans
  **Mises à jour** : F-Droid le met à jour.
- Android seulement. Quiconque sur le même réseau voit le code peut aussi télécharger Erevos ; il n’y a rien d’autre à
  prendre.

**Pourquoi :** là où internet est coupé, ou surveillé, ou qu’un téléphone n’atteint même pas le site, Erevos peut
encore passer de main en main, et le téléphone qui le reçoit peut vérifier que c’est le vrai.

## Les écrans de test {#tests}

Trois écrans sous **Réglages** → **Pour les tests** servent à tester les connexions, étape par étape.

- **Test radio (Android) :** **Autorisations** demande à Android ce dont la radio a besoin, **Démarrer** et **Arrêter**
  activent et désactivent le Bluetooth et le Wi-Fi Aware, **Envoyer bonjour** envoie un simple message de test au Test
  radio du téléphone à proximité (une discussion ne l’affiche pas), et le **Journal** montre ce qui s’est passé.
- **Test du serveur (Wi-Fi) :** **Créer une file d’attente** crée une file d’attente sur un serveur et affiche deux
  identifiants. Donne l’**identifiant d’expéditeur** au téléphone qui t’écrit, et garde l’**identifiant de
  destinataire** pour toi. **Envoyer** et **Recevoir** déplacent des messages à la main.

> Avec un seul téléphone, tu peux quand même essayer une discussion par le serveur : tes discussions et tes **Discussions
> masquées** ont chacune leur propre file d’attente sur un serveur et leurs propres clés. Crée les deux files d’attente
> sur le même serveur, appuie sur **Partager mon lien de contact** dans l’une et copie-le, puis ajoute-le dans l’autre,
> et écris dans les deux sens. Le propre lien d’une discussion est refusé comme contact.

**Journal pour les tests** note, quand tu l’actives, ce que fait Erevos et les erreurs qu’il rencontre, pour qu’on
puisse trouver une panne : jamais ce que dit un message ou un fichier, ni noms, numéros, adresses ou clés. Il reste
seulement sur ce téléphone, chiffré dans l’espace où tu l’as activé, pendant 24 heures, et il note seulement pendant que
cet espace est ouvert, rien pendant que des discussions cachées sont ouvertes ; désactivé, tout est supprimé.
**Partager** l’envoie, en texte, à l’app que tu choisis, par exemple dans une discussion avec qui cherche la panne. Il note aussi chaque fois qu’Erevos, au premier plan, reste bloqué une demi-seconde ou plus, et après quoi, pour trouver un écran lent. Il dit ce qui l’a retenu, et combien de temps : le chiffrement, le stockage du téléphone, la lecture et l’écriture de ce qu’il garde, l’affichage ou autre chose, et rien de cela tant que des discussions cachées sont ouvertes. Et quand une photo ou un fichier commence à partir ou à arriver, et comment cela s’est terminé : le réseau, à peu près sa taille et le temps pris, jamais son nom ni à qui il est. Et la fluidité des discussions : combien de temps une discussion a mis à montrer ses messages et, pour chaque défilement au doigt, les images par seconde, l’image la plus lente et combien l’étaient, avec le nombre de messages de la discussion, jamais laquelle. Et la vitesse de l’ensemble : une fois par minute, pour ce qui a tourné pendant celle-ci, combien de fois et en combien de temps (un message envoyé, son trajet jusqu’à ce téléphone, l’avis que le tien est arrivé, une photo envoyée ou reçue, la réponse du serveur, l’ouverture d’une discussion), jamais pour qui.

## Ce qui est protégé aujourd’hui {#privacy}

Erevos dit clairement ce qu’il protège et ce qu’il ne protège pas, pour l’instant.

| Quoi | Aujourd’hui | À venir |
| --- | --- | --- |
| **Compte, numéro de téléphone, e-mail** | Aucun n’est nécessaire. Les contacts sont des paires de files d’attente à sens unique sur un serveur. | |
| **Les contacts et leurs noms, clés, réglages de serveur, apparence** | Scellés sur le téléphone avec la clé de chaque espace. | |
| **Messages par un serveur** | Chiffrés de bout en bout : PQXDH avec ML-KEM-768 pour commencer, puis le double ratchet. Le serveur ne peut pas les lire, et une fois que les deux téléphones ont reçu un message l’un de l’autre, il ne peut pas non plus les distinguer par conversation : chacun est scellé une fois de plus pour le téléphone auquel il va. Il voit lesquels sont des messages que quelqu’un lit, lesquels sont des échanges entre téléphones, et lesquels sont des appels qui sonnent, comme chacun le dit. Pas encore audité. | Un audit externe. |
| **Messages vers un téléphone à proximité** | Chiffrés de bout en bout, comme par le serveur. Qui écoute à proximité peut savoir que des téléphones {=Erevos} sont proches l’un de l’autre, et quand et combien ils envoient ; sur le même Wi-Fi, quiconque s’y trouve le peut aussi, et par Wi-Fi Direct, quiconque rejoint le Wi-Fi propre aux téléphones. Tant que le téléphone de ton contact n’est pas connu, les autres téléphones {=Erevos} reliés à proximité reçoivent tes messages courts, scellés. | |
| **Messages portés par d’autres téléphones** | Scellés deux fois : de bout en bout pour ton contact, et pour son serveur. Un téléphone qui en porte un voit vers quel serveur il va, quand, et sa taille ; pas de qui il vient ni pour qui il est. Son serveur voit vers quel serveur il va, et ce serveur voit le serveur du porteur, pas son téléphone. Gardés scellés sur le téléphone, trois jours au plus : ceux des autres dans un fichier du téléphone, dont la taille montre à peu près combien il y en a ; les tiens dans ton espace, scellés avec sa clé. Les discussions masquées ne sont jamais portées. | |
| **Messages par LoRa** | Chiffrés de bout en bout, comme par le serveur. Quiconque a une radio, à des kilomètres, peut savoir que la tienne émet, quand et combien, et son signal peut être suivi jusqu’à l’endroit où elle se trouve. Erevos empêche ta radio de dire son nom et où elle est (rôle Client hidden, GPS coupé, pas de position fixe) sauf si tu le permets ; elle répond quand même à une radio qui demande son nom. Chaque Erevos sur le mesh reçoit tes messages LoRa, scellés. | Régler le nom de la radio depuis Erevos. |
[~] | **Messages par SMS, quand rien d’autre ne marche** | Chiffrés de bout en bout, comme par le serveur, dans des SMS de données cachés. Désactivé sauf si tu l’actives. L’opérateur voit quel numéro a écrit à quel autre, quand, et combien de SMS ; jamais ce qui a été écrit. Chacun coûte ce que coûte un SMS. | |
| **Qui parle à qui** | Le serveur voit les adresses IP, les identifiants de file d’attente, et quand et combien. Avec un second serveur, ton serveur ne voit jamais ton adresse. Depuis une place prêtée sur le serveur d’un contact, chaque serveur auquel tu envoies la voit. [Par Tor](#tor), dès que tu l’actives, avec **Messages** aucun serveur ne la voit pour ce que tu écris, et avec **Tout** pour les images et les fichiers aussi ; avec des ponts, pour là où Tor est bloqué, le réseau ne voit qu’un pont. Le broker de Snowflake et les serveurs STUN voient ton adresse. | Tor sur un ordinateur. |
| **La connexion au serveur** | TLS, et à l’intérieur, une fois la clé du serveur connue, un canal vers cette clé : le serveur prouve qu’il la détient à chaque connexion, et le jeton et chaque requête lui parviennent chiffrés, si bien que quelqu’un entre les deux avec un certificat pour le nom du serveur ne peut pas se faire passer pour lui. Un serveur qui a prouvé sa clé une fois n’est plus jamais joint sans elle. Un serveur plus ancien que cette appli fonctionne comme avant, et **Comment tu te connectes maintenant** le dit. La première clé vient du serveur la première fois qu’on la lui demande, ou d’un lien de contact : quiconque est entre les deux cette toute première fois pourrait en donner une à lui. Avec un serveur aussi récent que cette app, il est aussi post-quantique : une nouvelle clé ML-KEM à chaque connexion. [La clé propre du serveur](#relay). Pas audité. | La clé de notre serveur intégrée à l’appli, et dans les invitations. |
| **Les textes par Nostr** | Chiffrés de bout en bout comme par un serveur, puis enveloppés une fois de plus pour une clé que ton contact a donnée à cette seule discussion, signés par une clé faite pour ce seul texte. Les serveurs Nostr voient quand et quelle taille, et qu’une clé qui ne nomme personne reçoit un texte ; ton téléphone lit toutes ses clés sur une seule connexion, par Tor quand Tor est activé, donc un serveur peut savoir qu’elles sont lues ensemble, et d’où seulement avec Tor désactivé. Ton serveur ne les voit que comme la sauvegarde, et une sonnette pour les discussions masquées. [Par Nostr](#nostr). | |
[~] | **SMS** | Un SMS ordinaire est lu par l’opérateur téléphonique, comme tout SMS. Vers un numéro lié à un contact Erevos, il passe plutôt par Erevos. Une invitation cachée est un SMS court de plus que l’opérateur téléphonique voit. | |
| **Les contacts du téléphone** | Dans les contacts propres d’Android, non scellés par Erevos, comme avec toute appli de contacts : chaque appli autorisée à les lire les voit, et un compte (Google) peut les synchroniser. Erevos ne les envoie nulle part. Un fichier .vcf enregistré à partir d’eux est hors d’Erevos, non scellé.{~ Les appels et SMS d’un contact sont lus dans l’historique des appels et les SMS propres du téléphone seulement pour afficher son historique, et ne sont gardés nulle part.} | |
| **Contacts gardés seulement dans Erevos** | Scellés avec la clé de l’espace, ou avec celle des discussions masquées pour les leurs, dans un seul fichier pour tous les espaces dont la taille montre à peu près combien il y en a en tout, pas à qui ils sont ; leurs photos chacune dans un fichier à elle. Jamais dans les contacts d’Android. Un fichier .vcf enregistré à partir d’eux, ceux des discussions masquées aussi, est hors d’Erevos, non chiffré. Les appels{~ et SMS} vers eux passent par le téléphone, et s’affichent dans son historique des appels{~ et ses SMS}. | |
[~] | **Appels téléphoniques** | Des appels téléphoniques ordinaires : l’opérateur téléphonique les achemine et peut écouter, comme avec toute appli de téléphone. Android garde l’historique des appels, non scellé par Erevos, comme pour toute appli de téléphone ; Erevos le lit, ainsi que les favoris, pour les afficher, n’en supprime que les appels que tu supprimes, et n’en garde aucune copie. La SIM choisie pour chaque numéro est scellée dans l’espace ; les réponses rapides, et ce qui est bloqué (préfixes, identifiants de groupe et horaires seulement, les mêmes pour tous les espaces), sont gardés sur le téléphone, non scellés. | |
| **Discussions importées** | Scellées dans l’espace où elles ont été amenées, leurs photos et fichiers aussi, chacun en morceaux comme l’est le fichier d’une discussion. La taille du fichier, et le nombre de morceaux, disent à peu près combien a été importé, pas où. | Les photos et fichiers de Viber, et les fichiers de plus de 4 Go. |
| **Historique des messages** | Gardé sur le téléphone, scellé dans son espace, sans limite, dans des pages de même taille mêlées pour tous les espaces. Seule la place que tout cela prend se voit, pas l’espace auquel il appartient. La suppression sur les deux téléphones, et les messages éphémères, reposent sur l’{=Erevos} de l’autre téléphone. | |
| **Messages à proximité** | Ouverts seulement dans l’espace qui a le contact. Un message pour un autre espace attend en mémoire, six heures au plus, jusqu’à ce que cet espace s’ouvre. Un message pour des discussions masquées ne s’ouvre que tant qu’elles sont ouvertes, ou reçoivent fermées, et l’espace n’apprend jamais qu’un de leurs contacts est à proximité. | |
| **Messages vocaux** | Chiffrés de bout en bout par le serveur ou à proximité, en morceaux : le serveur, ou qui écoute à proximité, peut savoir à peu près la durée de chacun. Chaque son est scellé dans un fichier à lui ; le nombre de fichiers, et leurs tailles, montrent à peu près combien il y en a de gardés, pas dans quel espace. Déscellé dans le cache seulement pendant sa lecture. | Des fichiers sonores tous de la même taille. |
| **Photos et fichiers** | Chiffrés de bout en bout, par le stockage de fichiers du serveur, en morceaux d’une même taille : le serveur voit combien et quand, donc à peu près quelle taille. Ton serveur voit ton adresse, comme pour les messages ; le contact les prend par son propre serveur. Les photos perdent leur lieu, leur téléphone et leur heure, sauf si elles sont envoyées comme fichier ; un fichier garde ce qu’il dit à l’intérieur. Scellés sur le téléphone dans leurs morceaux, affichés depuis la mémoire. Les copies enregistrées sont hors d’Erevos. Les sauvegardes les contiennent, scellés avec le mot de passe de la sauvegarde, dans des fichiers à part. Avec **SPEED**, ils peuvent aller directement au téléphone du contact, qui voit alors ton adresse ; aucun serveur n’a alors le fichier, sauf une copie qui attend sur le tien pour tes appareils associés, ou sur le sien pour les siens. | |
| **Sur un ordinateur** | Scellé comme sur le téléphone, dans le dossier propre de l’appli. Son magasin de clés est scellé avec le trousseau du système (sous Windows, la clé de ton compte) ; sur un système Linux sans trousseau, Erevos ne garde rien à moins d’être lancé avec \`--plain-secrets\`, et le garde alors tel quel. | |
| **Sauvegardes** | Scellées avec leur propre mot de passe, elles contiennent chaque espace tel qu’il est scellé sur le téléphone, avec ses photos, fichiers et messages vocaux dans des fichiers à part à côté de la sauvegarde. Leurs noms disent que c’est une sauvegarde Erevos, et leur nombre et leur taille montrent à peu près combien est gardé. Les sauvegardes automatiques gardent leur mot de passe sur le téléphone. Envoyées à un serveur seulement si tu en ajoutes un : des octets aléatoires sous des noms aléatoires, de tailles arrondies ; le serveur voit ton compte et quand, et ton adresse sauf si elles passent par Tor. | |
| **Marques ✓✓ et ✓✓✓** | Le téléphone du contact apprend quand le tien a reçu et lu ses messages, chiffré. Dans un groupe qui n’est pas public, le téléphone de qui a envoyé le message l’apprend aussi. Le serveur, ou qui écoute à proximité, voit un petit message de plus. | Un interrupteur pour cesser de dire quand tu lis. |
| **Empreinte digitale ou visage (Android)** | Désactivé sauf si tu l’actives. N’ouvre que l’espace du premier mot de passe : sa clé est scellée dans l’Android Keystore, utilisable seulement juste après une vérification forte de l’empreinte ou du visage, et abandonnée quand ils changent. Quelqu’un qui te retient peut utiliser ton doigt. | |
| **Notifications (Android)** | En arrière-plan : « Erevos – Ready for calls and messages » (pas sur l’écran de verrouillage), « Incoming call » ou « Incoming video call » – « Open Erevos to answer », et « New message » ou combien sont arrivés ; quand Android ou le mot de passe l’arrête, « Closed by Android » ou « Locked » – « Open it to receive calls and messages again » ; un rappel, « Reminder » ou combien ; une nouvelle version, « Erevos X is out », ou qu’elle est là, « Erevos est passé à la version X ». Jamais qui ni quoi. Sur un téléphone verrouillé, celle des messages dit seulement « Erevos ». Les discussions masquées qui ont le droit de le dire affichent la même notification, comptées avec le reste : qui la voit et ne trouve rien de nouveau peut deviner qu’il y en a d’autres. En tant qu’appli de téléphone, la notification d’un appel téléphonique nomme qui appelle, sur l’écran de verrouillage aussi, comme celle de toute appli de téléphone, mais jamais par un nom que seules les discussions masquées connaissent : un appel de l’un de leurs contacts affiche le numéro. | |
| **Widget{~ et Téléphone} (Android)** | Le widget, une fois ajouté, montre combien il y a {~d’appels manqués, de SMS non lus et |}de nouveaux messages, jamais qui ni quoi.{~ Le Téléphone s’ouvre sans le mot de passe seulement si tu le permets : alors quiconque tient le téléphone déverrouillé voit les appels et les favoris qu’Android garde, avec les noms des contacts du téléphone seulement.} | |
| **Appels** | Chiffrés de bout en bout (DTLS-SRTP, sa clé envoyée dans la discussion chiffrée). Entre deux {=Erevos} assez récents, ses images sont en plus chiffrées à nouveau avec une clé convenue dans la discussion : post-quantique. Avec **ANONYMOUS**, par le serveur d’appel : le téléphone de ton contact ne voit pas ton adresse IP ; le serveur qui le fait tourner voit celle des deux téléphones, quand et combien de temps, et combien passe. Avec **SPEED**, directement de téléphone à téléphone là où c’est possible, sinon par le serveur d’appel : le téléphone de ton contact voit ton adresse dans les deux cas, et les serveurs auxiliaires aussi. Sur le même Wi-Fi, chaque téléphone voit l’adresse de l’autre. Avec **INVISIBLE**, il n’y a pas d’appels. Les serveurs voient quand un appel commence à sonner. | La sonnerie dans l’app web fermée. Les appels par Bluetooth (le talkie-walkie y fonctionne). |
| **Discussions de groupe** | Chiffrées de bout en bout avec MLS (RFC 9420) ; les membres retirés ne lisent plus rien ensuite. La copie de chaque membre est scellée à part, donc les serveurs ne peuvent pas savoir qui est dans un groupe ; chaque serveur voit quand même un message atteindre une file d’attente. Les membres voient les clés et les adresses de serveur les uns des autres. Les photos, fichiers et messages vocaux passent par le stockage de fichiers du serveur de l’expéditeur, comme vers un contact, et y restent 14 jours. Pas audité. | |
| **Appels de groupe** | Voix et vidéo, chiffrées de bout en bout entre chaque paire de téléphones de l’appel (DTLS-SRTP, ses clés envoyées dans le chiffrement du groupe). Dans un groupe post-quantique, entre {=Erevos} assez récents, post-quantiques aussi. Par le serveur d’appel, aucun téléphone ne voit l’adresse IP d’un autre ; le serveur qui le fait tourner voit celle de chaque téléphone, quand et combien de temps, et combien passe. Chaque membre, dans l’appel ou non, apprend qui y est. Les serveurs voient quand un appel commence. | La vidéo à plus de quatre personnes, par un serveur ; plus de huit personnes. |
| **Groupes publics** | Comme les discussions de groupe, et quiconque a le lien peut demander à rejoindre et lire à partir du moment où il est admis. Les demandes arrivent au serveur du propriétaire scellées pour le téléphone du propriétaire : le serveur voit combien et quand, pas de qui. Les membres voient les noms choisis, les clés faites pour ce seul groupe, les adresses de serveur et les identifiants d’expéditeur de file d’attente les uns des autres. Pas audité. | |
| **Aperçus des liens** | Désactivés sauf si tu les actives. Alors, quand tu envoies un lien, ton téléphone récupère sa page directement depuis le site, qui voit ton adresse IP et quand, pas à qui le message est destiné. L’aperçu va dans le message chiffré ; le téléphone qui le reçoit ne récupère rien. Avec **Par Tor** activé, la page est récupérée uniquement par Tor, et le site ne voit pas ton adresse IP. Aucun tant que l’espace envoie tout par Tor, sauf si **Par Tor** est activé ; dans les discussions masquées, seulement avec l’interrupteur propre à leur emplacement. | |

## Transparence {#transparency}

Ce que garde le serveur derrière Erevos (lphl.nekten.eu), et ce qui lui a été demandé. Cette page est livrée dans chaque
version, donc elle est signée avec la version, comme l’appli.

**Demandes des autorités.** À la date de cette version : aucune. Aucune autorité, aucun tribunal ni aucune entreprise
n’a demandé de données sur quiconque utilise {=Erevos}, et personne n’a été prié de garder le silence sur une telle
demande. Si ce paragraphe disparaît un jour, ou ne dit plus « aucune », prends-le comme un signe. **Pourquoi :** une
demande accompagnée d’un ordre de garder le silence ne peut pas être dite, mais une phrase qui cesse d’être écrite peut
se remarquer. Cela ne fonctionne que tant qu’elle est renouvelée : chaque version la redit.

Ce que le serveur garde, et pendant combien de temps :

| Quoi | Pendant combien de temps |
| --- | --- |
| **Les messages qui attendent**, chiffrés de bout en bout | Jusqu’à ce qu’ils soient pris, 14 jours au plus. |
| **Photos et fichiers**, chiffrés, en morceaux | Comme les messages : jusqu’à ce qu’ils soient pris, 14 jours au plus. |
| **Messages envoyés pour plus tard**, chiffrés | Jusqu’à ce que leur heure vienne. |
| **Files d’attente**, des identifiants aléatoires sans nom | Jusqu’à ce que leur téléphone ne les ait pas utilisées pendant 180 jours. |
| **Lignes d’accès** : pour chaque téléphone, le SHA-256 de son jeton et un nom : des lettres et des chiffres au hasard pour un téléphone invité depuis Erevos 6.0.0 (avant, celui qu’a tapé la personne qui l’a invité), ou le nom d’utilisateur LPHL pour ceux qui se sont connectés avec LPHL | Jusqu’à ce que la ligne soit retirée. |
| **Adresses de push de l’app web**, pour les notifications quand l’app web est fermée | Jusqu’à leur désactivation dans l’app web. |

Ce qu’il ne garde pas :

- **Aucune liste des connexions.** Le serveur n’écrit aucun journal de qui s’est connecté ni quand, et le serveur web
  devant lui et l’app web ne garde aucun journal d’accès depuis le 24 octobre 2026. Les erreurs sont journalisées,
  et une erreur peut nommer une adresse.
- **Aucun contact, nom ou numéro de téléphone.** Il n’en a aucun à garder.

Ce qu’il voit quand même pendant qu’il fonctionne : les adresses IP qui se connectent, quand les messages arrivent et
partent, et leur taille, comme le dit [Ce qui est protégé aujourd’hui](#privacy). Pendant un appel par le serveur
d’appel, les adresses IP des téléphones qui y sont.

**Copies.** Le dossier du serveur est sauvegardé chaque jour, avec les messages en attente toujours chiffrés de bout en
bout. Les copies contiennent ce que liste le tableau ci-dessus, aussi longtemps qu’elles sont gardées.

**D’autres qui voient quelque chose :** l’hébergeur (netcup), qui fait tourner la machine et son réseau, et Hetzner, qui héberge
l’autre machine de LPHL, où les copies quotidiennes sont gardées chiffrées ; le service de
connexion de LPHL (Authentik), qui voit chaque connexion avec LPHL ; et pour l’app web avec les notifications quand elle
est fermée, le service push du navigateur (Apple, Google ou Mozilla), qui voit qu’une notification est arrivée, jamais
quoi.

**Chaque promesse et sa vérification :** la page [Ce que promet Erevos](https://github.com/azzinder/Erevos/blob/main/docs/promises.md) (en anglais) dit ce qu’Erevos promet sur tes messages, avec
le code qui tient chaque promesse et la vérification qui échoue si elle n’est plus tenue. Ce n’est pas un audit.

## Licence {#licence}

**Erevos, by azzinder.** Copyright © 2026 azzinder.

Erevos est un logiciel libre, sous la GNU Affero General Public License, version 3 ou toute version ultérieure
(AGPL-3.0-or-later) : chacun peut l’utiliser, l’étudier, le partager et le modifier. Quiconque partage Erevos, modifié
ou non, ou fait tourner un Erevos modifié pour d’autres à travers un réseau, doit respecter cette licence et partager
le code source de sa version avec ceux qui la reçoivent.

### Conditions supplémentaires

Selon la section 7 de la licence, ces conditions s’appliquent aussi à Erevos :

- **Le nom de l’auteur.** Les copies et les versions modifiées gardent la mention « Erevos, by azzinder » dans la partie
  À propos d’Erevos de l’app, [Ce qu’est Erevos](#about).
- **Une version modifiée le dit.** Elle dit clairement qu’elle est modifiée, et ne se présente pas comme l’Erevos
  d’origine.
- **Le nom et le logo.** La licence ne donne aucun droit sur le nom « Erevos » ni sur son logo : une version modifiée
  qui est donnée à d’autres prend un autre nom.

### Aucune garantie

Erevos est donné dans l’espoir qu’il sera utile, mais **sans aucune garantie** : pas même celle qu’il puisse être vendu
ou qu’il convienne à un usage particulier. La licence en dit plus.

### Qui l’a fait

Erevos est fait par **ingénierie agentique dirigée par l’humain (human-directed agentic engineering)** : azzinder fixe
la conception, les contraintes, ce que chaque changement doit faire et quand il est terminé ; les outils d’IA écrivent,
lancent les vérifications et corrigent.

Erevos est conçu, dirigé et maintenu par azzinder, qui a choisi ses fonctions et leur façon de marcher, son modèle de
sécurité et sa structure, le teste sur de vrais appareils et décide de ce qui entre dans chaque version. Des outils d’IA
ont été largement utilisés pour écrire le code et les textes, toujours sur les instructions et d’après la conception
d’azzinder.

Les parties faites par d’autres gardent leurs propres auteurs et leurs propres licences, voir
[Fait avec l’open source des autres](#about). Les textes complets viennent avec le code source d’{=Erevos} :
\`AUTHORS.md\`, \`CREDITS.md\` et le dossier \`LICENSES\`. Chaque copie d’Erevos contient aussi le fichier \`NOTICES.txt\`, avec la licence d’Erevos, \`AUTHORS.md\` et chaque paquet dont Erevos est fait, chacun avec le texte de sa licence : dans l’app Android, dans le dossier des apps pour ordinateur et Sailfish, et dans l’app web à l’adresse \`/NOTICES.txt\`. La licence elle-même est sur
[gnu.org](https://www.gnu.org/licenses/agpl-3.0.html).

**Pourquoi :** une licence libre ne te protège que si tu peux la lire. Elle dit ce que tu peux faire avec Erevos, et ce
que te doit quiconque le modifie.

Cette partie s’ouvre aussi depuis **Réglages** → **Général** → **Licence**.

## Ce qui arrive {#coming}

Le chiffrement de bout en bout est là, par le serveur et par la liaison à proximité, et la plupart de ce qui suit repose
dessus.

- **Plus de façons de rester en contact :** les ponts Tor, pour là où Tor est bloqué, sont là, voir [Par Tor](#tor).
  Ensuite : Tor sur un ordinateur.
  - **Radios LoRa (Meshtastic) :** c’est là, voir [Par une radio LoRa](#lora). Ensuite : régler le nom de la radio
    depuis Erevos.
  - [~] **SMS :** Erevos comme appli SMS est là, avec les photos MMS, les MMS de groupe et deux SIM, voir [SMS](#sms).
  - [~] **Téléphone :** Erevos comme appli de téléphone est là, avec son propre écran d’appel, voir [Téléphone](#phone).
  - **E-mail, codes QR, USB, NFC :** pour quand rien d’autre ne passe.
- **Appels :** les appels vocaux et vidéo sont là, et sur Android ils sonnent en arrière-plan, voir [Discuter par un
  serveur](#relay), et il y a aussi un talkie-walkie qui fonctionne même par Bluetooth.
- **Groupes :** les discussions de groupe, avec photos, fichiers et messages vocaux, et les appels vocaux et vidéo de
  groupe sont là, voir [Discussions de groupe](#groups). Ensuite : la vidéo à plus de quatre personnes, par un serveur
  vers lequel l’appel passe de lui-même, toujours chiffrée de bout en bout.
- **Amener tes discussions :** Telegram et WhatsApp entrent déjà, avec leurs photos et fichiers, et Viber avec ses mots,
  voir [Discussions importées](#import). Ensuite : les photos et fichiers de Viber.
- **Plus de systèmes :** les groupes publics et les appels de groupe sur les appareils associés aussi ; le compte, ses
  appels et ses groupes sont déjà sur un ordinateur, voir [Appareils associés](#devices). Linux, macOS et Windows sont
  là, voir [Sur un ordinateur](#desktop), l’iPhone depuis le navigateur, voir [Sur un iPhone](#iphone), et Sailfish OS,
  voir [Sur Sailfish OS](#sailfish) ; et les sauvegardes aussi, voir [Sauvegardes](#backup).

## Questions {#faq}

### J’ai oublié mon mot de passe.

Il n’y a aucun moyen de le récupérer. Erevos ne garde rien qui pourrait ouvrir tes données sans lui. Seulement si le
déverrouillage par [empreinte digitale ou visage](#lock) est activé, il ouvre encore le premier espace : définis-y un
nouveau mot de passe avec **Changer le mot de passe**.

### Un contact qui est à proximité n’affiche jamais « À proximité ».

- Écris-lui : les téléphones apprennent qui est qui grâce au premier message qui arrive à proximité. Seuls les contacts
  sont trouvés, alors ajoutez-vous d’abord l’un l’autre.
- Garde un espace ouvert sur les deux téléphones : Erevos à l’écran, ou en arrière-plan avec **En arrière-plan** sur
  **Recevoir et sonner**.
- Vérifie que le Bluetooth est activé (et, sur Android 12 et plus ancien, la localisation), et qu’Erevos a le droit de
  trouver les appareils à proximité (paramètres d’Android → Applications → Erevos → Autorisations).
- Rapproche les téléphones. Si l’un d’eux n’a pas de Wi-Fi Aware, ils se rencontrent par Bluetooth, qui est plus lent à
  démarrer.
- Ou connecte les deux au même Wi-Fi, ou au point d’accès d’un des téléphones, avec **Trouver Erevos sur le même Wi-Fi**
  activé. Certains Wi-Fi publics tiennent les appareils connectés à l’écart les uns des autres : là, cela ne peut pas
  fonctionner. Sans Wi-Fi en commun, **Créer un Wi-Fi avec les téléphones à proximité** les laisse en créer un (Android
  10 et plus récent) ; laisse-lui jusqu’à une minute ou deux.

### Rien n’arrive par LoRa.

- Les deux radios ont besoin de la même région et du même premier canal (son nom et sa clé) dans l’appli Meshtastic, et
  d’être à portée l’une de l’autre, ou de radios entre elles.
- **Radio LoRa**, sous **Réglages** → **Serveur et réseaux**, doit indiquer **Connecté**. Sinon, ferme l’appli
  Meshtastic : une radio ne se relie qu’à une appli à la fois.
- Seuls les textes passent, et seulement quand le serveur est injoignable et qu’aucun téléphone n’est proche.
- Dans l’UE, une radio ne peut émettre qu’une quantité limitée chaque heure : après beaucoup de messages, elle attend.

### Un code de contact n’a pas été ajouté.

Un contact sur un autre serveur a besoin d’un lien avec la clé de ce serveur, ce qu’ont les liens d’un {=Erevos} à jour : la
ligne sous la discussion nomme ce serveur. Un code d’un {=Erevos} plus ancien n’a pas de clés et est refusé : demandes-en un
nouveau.

### Le serveur peut-il lire mes messages ?

Non. Les messages par un serveur sont chiffrés de bout en bout, et seuls les deux téléphones ont les clés. Le serveur voit
quand même quelles files d’attente sont utilisées, et quand et combien arrive ([Faire tourner ton propre
serveur](#own-relay)). Compare le numéro de sécurité, comme dans [Discuter par un serveur](#relay), pour être sûr que
personne n’est entre les deux. Rien n’a encore été audité.

### Pourquoi Erevos ne demande-t-il pas mon numéro de téléphone ?

Parce que rien n’en a besoin. Chaque contact est une paire de files d’attente à sens unique sur un serveur, donc aucun
serveur ne détient une liste de qui connaît qui.

### Est-ce que ça marche sur un iPhone ou un ordinateur ?

Sur un ordinateur, oui : Linux, macOS et Windows, voir [Sur un ordinateur](#desktop). Sur un iPhone, oui, depuis le
navigateur, comme app web, voir [Sur un iPhone](#iphone).
`;
