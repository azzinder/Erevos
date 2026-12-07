// SPDX-FileCopyrightText: 2026 azzinder
// SPDX-License-Identifier: AGPL-3.0-or-later
// Additional terms under AGPL-3.0 section 7 apply: see AUTHORS.md.

// Brazilian Portuguese for notifications while closed through the UnifiedPush app on Android
// (lib/web-push.ts, components/push-app-card.tsx) (i18n/pt/index.ts).
export const unifiedPushText: Record<string, string> = {
  "No app for notifications is on this phone.":
    "Não há nenhum app de notificações neste celular.",
  "Notifications while closed are not in this version of Erevos.":
    "As notificações com o app fechado não estão nesta versão do Erevos.",
  "No app for notifications is on this phone. Install a UnifiedPush app, such as ntfy, then turn them on again.":
    "Não há nenhum app de notificações neste celular. Instale um app de UnifiedPush, como o ntfy, e ative-as de novo.",
  "No app was chosen, so notifications stay off.":
    "Nenhum app foi escolhido, então as notificações continuam desativadas.",
  "For a phone that closes Erevos in the background, or a space you leave locked: while no space is open, your server sends a push through your UnifiedPush app (such as ntfy), and Erevos shows how many messages came, such as \"3 new messages\", or \"Incoming call\", nothing more. Open Erevos to read them or to answer. While a space is open, Erevos waits at your server itself, as without them.":
    "Para um celular que fecha o Erevos em segundo plano, ou um espaço que você deixa bloqueado: enquanto nenhum espaço estiver aberto, seu servidor envia um push pelo seu app de UnifiedPush (como o ntfy), e o Erevos mostra quantas mensagens chegaram, como “3 novas mensagens”, ou “Chamada recebida”, nada mais. Abra o Erevos para lê-las ou atender. Enquanto um espaço está aberto, o Erevos espera no seu servidor por conta própria, como sem elas.",
  "The push carries no message and no sender, and what it says is encrypted for this phone, but your UnifiedPush app's server sees when something comes for this phone. You need a UnifiedPush app installed, and a server of Erevos that takes its addresses. Hidden chats never get notifications.":
    "O push não leva mensagem nem remetente, e o que ele diz é criptografado para este celular, mas o servidor do seu app de UnifiedPush vê quando chega algo para este celular. Você precisa de um app de UnifiedPush instalado e de um servidor do Erevos que aceite os endereços dele. Conversas ocultas nunca recebem notificações.",
  "Each space has a push address of its own, so the address does not tie two spaces together at their server. The UnifiedPush app lists Erevos as many times whether one space turns them on or several, so its list does not say how many spaces there are.":
    "Cada espaço tem seu próprio endereço push, então o endereço não liga dois espaços no servidor deles. O app de UnifiedPush mostra o Erevos o mesmo número de vezes, seja um espaço ou vários que as ativem, então a lista dele não diz quantos espaços existem.",
  "Whoever sees Erevos in that list can tell that some space on this phone turned them on, even one you do not show, and a space on another server registers with that server's key, which the UnifiedPush app sees. So leave them off in a space you do not show.":
    "Quem vê o Erevos nessa lista pode saber que algum espaço deste celular as ativou, mesmo um que você não mostra, e um espaço em outro servidor se registra com a chave desse servidor, que o app UnifiedPush vê. Então deixe-as desativadas em um espaço que você não mostra.",
  "In {mode}, Erevos goes through Tor, but your UnifiedPush app connects to its server by itself, outside Tor, so that server sees this phone's internet address.":
    "No {mode}, o Erevos passa pelo Tor, mas o seu app UnifiedPush se conecta sozinho ao servidor dele, fora do Tor, então esse servidor vê o endereço de internet deste celular.",
  "Turn on anyway":
    "Ativar mesmo assim",
  "They come through {app}.":
    "Elas chegam pelo {app}.",
  "To change the app, pick another: what was registered with the old one goes, and this space registers with the new one now. Another space with them on moves to it as it next opens.":
    "Para trocar de app, escolha outro: o que estava registrado no antigo some, e este espaço se registra agora no novo. Outro espaço que as tenha ativadas passa para ele quando abrir de novo.",
  "Change the app":
    "Trocar o app",
  "The new app did not give an address yet. Erevos asks it again as this space next opens.":
    "O novo app ainda não deu um endereço. O Erevos pede de novo quando este espaço abrir outra vez.",
};
